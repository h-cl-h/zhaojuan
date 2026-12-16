"""Build per-user Windows and Debian packages from the public checkout on macOS."""
import argparse
import hashlib
import io
from pathlib import Path
import plistlib
import shutil
import subprocess
import tarfile
import tempfile
import urllib.request
import zipfile

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
VERSION = plistlib.loads((ROOT / 'mac/Info.plist').read_bytes())['CFBundleShortVersionString']
DIST = ROOT / 'dist' / 'installers'
NODE = 'v24.24.0'
# https://nodejs.org/dist/v24.24.0/SHASUMS256.txt
SHAS = {
    'win-x64.zip': '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc',
    'linux-x64.tar.xz': 'e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17',
}
FILES = [
    'LICENSE', 'start.cjs', '照卷.html', 'integration/plugins/zhaojuan/data-dir.cjs',
    'server/cloud.cjs', 'server/credentials.cjs', 'server/ollama.cjs',
]


def runtime(suffix, cache, target):
    name = f'node-{NODE}-{suffix}'
    archive = cache / name
    if not archive.exists():
        cache.mkdir(exist_ok=True, parents=True)
        with urllib.request.urlopen(f'https://nodejs.org/dist/{NODE}/{name}', timeout=120) as src:
            archive.write_bytes(src.read())
    if hashlib.sha256(archive.read_bytes()).hexdigest() != SHAS[suffix]:
        raise ValueError(f'Unexpected SHA-256 for {archive}')
    if suffix.endswith('.zip'):
        with zipfile.ZipFile(archive) as z:
            prefix = name[:-4] + '/'
            (target / 'node.exe').write_bytes(z.read(prefix + 'node.exe'))
            (target / 'NODE-LICENSE').write_bytes(z.read(prefix + 'LICENSE'))
    else:
        with tarfile.open(archive, 'r:xz') as t:
            prefix = name[:-7] + '/'
            (target / 'NODE-LICENSE').write_bytes(t.extractfile(prefix + 'LICENSE').read())
            with t.extractfile(prefix + 'bin/node') as src, (target / 'node').open('wb') as dst:
                shutil.copyfileobj(src, dst)
            (target / 'node').chmod(0o755)


def payload(app):
    for name in FILES:
        (app / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, app / name)


def windows(tmp, icon, cache):
    app = tmp / 'app'
    payload(app)
    runtime('win-x64.zip', cache, app)
    with Image.open(icon) as img:
        img.save(app / 'ZhaoJuan.ico', bitmap_format='bmp',
                 sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
    # Uninstall only files shipped by the installer, keeping the user's library.
    lines = []
    for item in sorted(app.rglob('*'), reverse=True):
        command = 'RMDir' if item.is_dir() else 'Delete'
        path = str(item.relative_to(app)).replace('/', '\\')
        lines.append(f'{command} "$INSTDIR\\{path}"')
    (tmp / 'remove-files.nsh').write_text('\n'.join(lines) + '\n', encoding='utf-8-sig')
    shutil.copyfile(ROOT / 'packaging/windows.nsi', tmp / 'setup.nsi')
    out = DIST / f'ZhaoJuan-{VERSION}-Windows-x64-Setup.exe'
    subprocess.run(['makensis', '-INPUTCHARSET', 'UTF8', '-V3', f'-DVERSION={VERSION}',
                    f'-DOUTPUT={out}', 'setup.nsi'], cwd=tmp, check=True)


def tarball(root, mode):
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode=mode, format=tarfile.GNU_FORMAT) as tar:
        for path in sorted(root.rglob('*')):
            entry = tar.gettarinfo(str(path), './' + str(path.relative_to(root)))
            entry.uid = entry.gid = entry.mtime = 0
            entry.uname = entry.gname = 'root'
            entry.mode = 0o755 if path.is_dir() or path.name == 'node' else 0o644
            if path.is_file():
                with path.open('rb') as stream:
                    tar.addfile(entry, stream)
            else:
                tar.addfile(entry)
    return buffer.getvalue()


def linux(tmp, icon, cache):
    root = tmp / 'root'
    app = root / 'opt/zhaojuan'
    payload(app)
    runtime('linux-x64.tar.xz', cache, app)
    icons = root / 'usr/share/icons/hicolor/512x512/apps'
    icons.mkdir(parents=True)
    shutil.copyfile(icon, icons / 'zhaojuan.png')
    menus = root / 'usr/share/applications'
    menus.mkdir(parents=True)
    (menus / 'zhaojuan.desktop').write_text('''[Desktop Entry]
Type=Application
Name=照卷
Comment=小说上下文助手
Exec=/opt/zhaojuan/node /opt/zhaojuan/start.cjs
Icon=zhaojuan
Terminal=true
Categories=Office;Literature;
''', encoding='utf-8')
    control = tmp / 'control'
    control.mkdir()
    size = sum((p.stat().st_size + 1023) // 1024 for p in root.rglob('*') if p.is_file())
    (control / 'control').write_text(f'''Package: zhaojuan
Version: {VERSION}
Section: editors
Priority: optional
Architecture: amd64
Maintainer: h-cl-h <295267549+h-cl-h@users.noreply.github.com>
Installed-Size: {size}
Depends: libc6 (>= 2.28), libstdc++6, libgcc-s1, xdg-utils
Recommends: libsecret-tools
Homepage: https://github.com/h-cl-h/zhaojuan
Description: Chinese novel continuity editor with optional model review
 Local writing assistant for checking continuity across chapters.
''', encoding='utf-8')
    # Debian binary package, ar container with fixed-width fields.
    with (DIST / f'ZhaoJuan-{VERSION}-Linux-amd64.deb').open('wb') as deb:
        deb.write(b'!<arch>\n')
        for name, data in [('debian-binary', b'2.0\n'),
                           ('control.tar.gz', tarball(control, 'w:gz')),
                           ('data.tar.xz', tarball(root, 'w:xz'))]:
            header = f'{name:<16}{0:<12}{0:<6}{0:<6}{"100644":<8}{len(data):<10}' + chr(96) + '\n'
            deb.write(header.encode('ascii') + data)
            if len(data) % 2:
                deb.write(b'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=ROOT / 'dist/downloads')
    parser.add_argument('--only', choices=['windows', 'linux'])
    args = parser.parse_args()
    DIST.mkdir(parents=True, exist_ok=True)
    subprocess.run(['node', 'build.js'], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        icons = tmp / 'icons'
        icons.mkdir()
        subprocess.run(['swift', 'mac/icon.swift', icons], cwd=ROOT, check=True)
        for build in (windows, linux):
            if args.only in (None, build.__name__):
                build(tmp, icons / 'icon_512x512.png', args.cache.resolve())

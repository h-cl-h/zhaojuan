"""Package the private site without publishing it or collecting local application data."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import tarfile
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def manifest(folder):
    rows = []
    for item in sorted(folder.rglob('*')):
        if item.is_file() and item.name != 'SHA256SUMS.txt':
            sha = hashlib.sha256(item.read_bytes()).hexdigest()
            rows.append(f'{sha}  {item.relative_to(folder).as_posix()}\n')
    (folder / 'SHA256SUMS.txt').write_text(''.join(rows), encoding='utf-8')


def check_upload(archive):
    """Reject marketplace wrappers, extra plugins or missing local runtime files."""
    expected = {'.codex-plugin/plugin.json', '.mcp.json', 'skills/novel/SKILL.md',
                'server.cjs', 'edit.cjs', 'core.js', 'assistant.js', 'data-dir.cjs', 'LICENSE'}
    entries = [f.filename for f in archive.infolist() if not f.is_dir()]
    if set(entries) != expected or len(entries) != len(expected) or archive.testzip():
        raise SystemExit('Codex 上传包必须在根目录提供单个照卷插件，且仅含运行文件及许可证。')
    config = json.loads(archive.read('.codex-plugin/plugin.json'))
    server = json.loads(archive.read('.mcp.json'))['mcpServers']['zhaojuan']
    if (config.get('name') != 'zhaojuan' or config.get('mcpServers') != './.mcp.json'
            or config.get('skills') != './skills/' or server.get('command') != 'node'
            or server.get('args') != ['./server.cjs'] or server.get('cwd') != '.'):
        raise SystemExit('上传包中的插件入口和本机服务路径不一致。')


def package(with_mac):
    os.chdir(ROOT)
    if subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=no']):
        raise SystemExit('请先提交要打包的变更。')
    version = plistlib.loads(Path('mac/Info.plist').read_bytes())['CFBundleShortVersionString']
    plugin = json.loads(Path('integration/plugins/zhaojuan/.codex-plugin/plugin.json').read_text(encoding='utf-8'))['version']
    if with_mac:
        run('zsh', 'mac/package.sh')
    run('node', 'site/build.cjs', *(['--with-mac'] if with_mac else []))
    output = DIST / 'packages'
    output.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DIST) as tmp:
        root = Path(tmp) / '照卷网站'
        root.mkdir()
        public = root / 'public'
        downloads = {
            'plugin.zip': f'照卷插件-{plugin}.zip',
            'marketplace.zip': f'照卷命令行市场包-{plugin}.zip',
            'desktop.zip': f'照卷-{version}-本机浏览器版.zip',
            'offline.html': '照卷.html',
        }
        # Check the actual upload ZIP, including the manifest discovered by the installer.
        for suffix in ('plugin.zip', 'marketplace.zip', 'desktop.zip'):
            with zipfile.ZipFile(DIST / 'public/files' / ('zhaojuan-' + suffix)) as archive:
                manifests = [f for f in archive.namelist() if f.endswith('.codex-plugin/plugin.json')]
                if len(manifests) != 1 or json.loads(archive.read(manifests[0])).get('version') != plugin:
                    raise SystemExit(f'{suffix} 中的插件清单缺失、重复或版本不一致。')
                if suffix == 'plugin.zip':
                    check_upload(archive)
        if with_mac:
            downloads['mac.dmg'] = f'照卷-{version}-macOS通用版.dmg'
        # Copy only known files. Never recursively package unrelated dist contents.
        assets = ['index.html', 'downloads/index.html', 'favicon.svg']
        assets.extend('files/zhaojuan-' + name for name in downloads)
        for rel in assets:
            target = public / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(DIST / 'public' / rel, target)
        for suffix, name in downloads.items():
            shutil.copyfile(public / 'files' / ('zhaojuan-' + suffix), output / name)
        for ext in ('command', 'cmd'):
            template = Path(f'启动照卷.{ext}').read_bytes()
            assert b'node start.cjs' in template
            data = template.replace(b'node start.cjs', b'node preview.cjs')
            if ext == 'cmd':
                data = data.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')
            launcher = root / f'预览网站.{ext}'
            launcher.write_bytes(data)
            if ext == 'command':
                launcher.chmod(0o755)
        shutil.copyfile('site/preview.cjs', root / 'preview.cjs')
        shutil.copyfile('LICENSE', root / 'LICENSE')
        guide = Path('site/guide.md').read_text(encoding='utf-8')
        note = '另附 macOS 通用 DMG，可拖入「应用程序」。应用使用本地签名，未经 Apple 公证。' if with_mac else ''
        (root / '先读我.md').write_text(guide.replace('{{VERSION}}', version).replace('{{MAC_NOTE}}', note), encoding='utf-8')
        run('git', 'archive', '--format=zip', '--prefix=zhaojuan/', '-o', root / '源码.zip', 'HEAD')
        with tarfile.open(root / 'Sites部署包.tar', 'w', format=tarfile.USTAR_FORMAT) as tar:
            for filename in ('.openai/hosting.json', 'server/index.js'):
                file = DIST / filename
                entry = tarfile.TarInfo(filename if filename.startswith('.') else 'dist/' + filename)
                entry.size = file.stat().st_size
                with file.open('rb') as fp:
                    tar.addfile(entry, fp)
        manifest(root)
        bundle = output / f'照卷-{version}-网站.zip'
        with zipfile.ZipFile(bundle, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for file in sorted(root.rglob('*')):
                if file.is_file():
                    archive.write(file, file.relative_to(root.parent))
        print('已打包', bundle.relative_to(ROOT), hashlib.sha256(bundle.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--with-mac', action='store_true', help='build and include the universal macOS application')
    package(parser.parse_args().with_mac)

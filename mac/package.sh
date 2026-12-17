#!/bin/zsh
# Build in a disposable directory without replacing the running application.
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/build/integration/plugins/zhaojuan" "$work/disk" dist
cp -R mac src build-mac.sh build.js release.cjs "$work/build/"
cp -R integration/plugins/zhaojuan/.codex-plugin "$work/build/integration/plugins/zhaojuan/"
(cd "$work/build" && zsh build-mac.sh --universal)
app="$work/build/照卷.app"
cmp 照卷.html "$app/Contents/Resources/index.html"
lipo "$app/Contents/MacOS/ZhaoJuan" -verify_arch x86_64 arm64
codesign --verify --deep --strict "$app"
mv "$app" "$work/disk/"
ln -s /Applications "$work/disk/Applications"
hdiutil create -quiet -volname "照卷" -fs HFS+ -format UDZO -srcfolder "$work/disk" "$work/application.dmg"
hdiutil verify -quiet "$work/application.dmg"
mv "$work/application.dmg" "dist/zhaojuan-mac.dmg"
echo "Mac installer verified in dist/zhaojuan-mac.dmg"

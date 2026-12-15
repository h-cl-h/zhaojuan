#!/bin/zsh
set -eu
cd -- "$(dirname -- "$0")"
if ! command -v node >/dev/null && [[ -x /Applications/ChatGPT.app/Contents/Resources/node ]]; then
  export PATH="/Applications/ChatGPT.app/Contents/Resources:$PATH"
fi
node build.js
app='照卷.app/Contents'
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
mkdir -p "$app/MacOS" "$app/Resources" "$temp/AppIcon.iconset"
build_arch() {
  swiftc -swift-version 5 -parse-as-library -target "$1-apple-macosx13.0" mac/main.swift mac/Local.swift mac/Cloud.swift mac/Keys.swift -o "$2"
}
if [[ "${1:-}" == --universal ]]; then
  build_arch arm64 "$temp/arm64"
  build_arch x86_64 "$temp/x86_64"
  lipo -create "$temp/arm64" "$temp/x86_64" -output "$temp/ZhaoJuan"
else
  build_arch "$(uname -m)" "$temp/ZhaoJuan"
fi
swift mac/icon.swift "$temp/AppIcon.iconset"
iconutil -c icns "$temp/AppIcon.iconset" -o "$app/Resources/AppIcon.icns"
cp mac/Info.plist "$app/Info.plist"
cp 照卷.html "$app/Resources/index.html"
mv "$temp/ZhaoJuan" "$app/MacOS/ZhaoJuan"
codesign --force --sign - --identifier cn.zhaojuan.LocalNovel 照卷.app
codesign --verify --deep --strict 照卷.app

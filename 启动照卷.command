#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  PATH="/opt/homebrew/bin:/usr/local/bin:/Applications/ChatGPT.app/Contents/Resources:$PATH"
  export PATH
fi
command -v node >/dev/null 2>&1 || { echo "请先安装 Node.js 20 或更高版本（nodejs.org）"; exit 1; }
exec node start.cjs

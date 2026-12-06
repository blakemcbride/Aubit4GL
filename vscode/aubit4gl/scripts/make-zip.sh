#!/bin/sh
# Build the download zip: the .vsix (built here with vsce) + INSTALL.txt, CHANGELOG.md, LICENSE.
set -e
cd "$(dirname "$0")/.."
v=$(node -p "require('./package.json').version")
npx vsce package --allow-missing-repository >/dev/null
d=$(mktemp -d)
mkdir "$d/aubit4gl-vscode-$v"
cp "aubit4gl-$v.vsix" LICENSE CHANGELOG.md "$d/aubit4gl-vscode-$v/"
cp scripts/INSTALL.txt "$d/aubit4gl-vscode-$v/"
rm -f "aubit4gl-vscode-$v.zip"
(cd "$d" && zip -qr "$OLDPWD/aubit4gl-vscode-$v.zip" "aubit4gl-vscode-$v")
rm -rf "$d"
echo "aubit4gl-vscode-$v.zip"

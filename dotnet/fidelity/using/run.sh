#!/bin/sh
# Diffs USING output between the two runtimes. Padding is significant here, so
# values are bracketed and compared exactly.
set -e
here=$(cd "$(dirname "$0")" && pwd)
: "${AUBITDIR:?set AUBITDIR to the trunk root}"
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$DOTNET_ROOT:$PATH"

cd "$here"
aubit 4glpc using.4gl -o usingprobe >/dev/null 2>&1 || { echo "4GL compile failed"; exit 1; }
A4GL_UI=CONSOLE ./usingprobe </dev/null 2>/dev/null | grep -E '^[a-z]+\|' | sort > /tmp/u.c.$$
dotnet run --project cs -v q --nologo </dev/null 2>/dev/null | sort > /tmp/u.net.$$

if diff -u /tmp/u.c.$$ /tmp/u.net.$$ > /tmp/u.diff.$$; then
    echo "PASS  $(wc -l < /tmp/u.c.$$) USING formats identical across both runtimes"
    rc=0
else
    echo "FAIL  USING output differs:"
    cat /tmp/u.diff.$$
    rc=1
fi
rm -f /tmp/u.c.$$ /tmp/u.net.$$ /tmp/u.diff.$$
exit $rc

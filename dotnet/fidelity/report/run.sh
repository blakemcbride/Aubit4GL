#!/bin/sh
# Diffs report output between the two runtimes, line for line. A report is
# entirely about column positions, margins and page breaks, so nothing here is
# normalised away.
set -e
here=$(cd "$(dirname "$0")" && pwd)
: "${AUBITDIR:?set AUBITDIR to the trunk root}"
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$DOTNET_ROOT:$PATH"

cd "$here"
aubit 4glpc report.4gl -o reportprobe >/dev/null 2>&1 || { echo "4GL compile failed"; exit 1; }
rm -f rep.out
A4GL_UI=CONSOLE ./reportprobe </dev/null >/dev/null 2>&1
cp rep.out /tmp/r.c.$$
dotnet run --project cs -v q --nologo </dev/null 2>/dev/null > /tmp/r.net.$$

if diff -u /tmp/r.c.$$ /tmp/r.net.$$ > /tmp/r.diff.$$; then
    echo "PASS  report output identical ($(wc -l < /tmp/r.c.$$) lines)"
    rc=0
else
    echo "FAIL  report output differs:"
    head -30 /tmp/r.diff.$$
    rc=1
fi
rm -f /tmp/r.c.$$ /tmp/r.net.$$ /tmp/r.diff.$$
exit $rc

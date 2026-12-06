#!/bin/sh
# Runs the same probe through both runtimes and diffs the results.
# Any difference is a fidelity bug in the .NET runtime, not a formatting
# nicety - the probe deliberately emits trimmed values only.
set -e
here=$(cd "$(dirname "$0")" && pwd)
: "${AUBITDIR:?set AUBITDIR to the trunk root}"
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$DOTNET_ROOT:$PATH"

cd "$here"
aubit 4glpc fid.4gl -o fid >/dev/null 2>&1 || { echo "4GL compile failed; see fid.err"; exit 1; }
A4GL_UI=CONSOLE ./fid 2>/dev/null | sed 's/  *|/|/; s/|  */|/' | sort > /tmp/fid.c.$$
dotnet run --project cs -v q --nologo 2>/dev/null | sort > /tmp/fid.net.$$

if diff -u /tmp/fid.c.$$ /tmp/fid.net.$$ > /tmp/fid.diff.$$; then
    echo "PASS  $(wc -l < /tmp/fid.c.$$) probes agree across both runtimes"
    rc=0
else
    echo "FAIL  the runtimes disagree:"
    cat /tmp/fid.diff.$$
    rc=1
fi
rm -f /tmp/fid.c.$$ /tmp/fid.net.$$ /tmp/fid.diff.$$
exit $rc

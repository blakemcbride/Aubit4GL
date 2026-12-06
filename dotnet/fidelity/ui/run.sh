#!/bin/sh
# Diffs the UI message stream the two runtimes produce for the same program.
#
# Only the message bodies are compared. The C wraps its output in an envelope
# and opens with PROGRAMSTARTUP carrying the whole environment, none of which
# a .NET program reproduces or should - so those are filtered out rather than
# pretended away.
set -e
here=$(cd "$(dirname "$0")" && pwd)
: "${AUBITDIR:?set AUBITDIR to the trunk root}"
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$DOTNET_ROOT:$PATH"

# keep only the verbs both sides emit, and normalise whitespace
# The C spreads nested objects over several lines and pads its output; the
# .NET side writes one object per line. Comparing the text would only test
# formatting, so both streams are parsed and re-emitted canonically.
filter() {
    python3 "$here/normalise.py"
}

cd "$here"
aubit 4glpc ui.4gl -o uiprobe >/dev/null 2>&1 || { echo "4GL compile failed"; exit 1; }
A4GL_UI=JSON ./uiprobe 2>/dev/null | filter > /tmp/ui.c.$$
dotnet run --project cs -v q --nologo 2>/dev/null | filter > /tmp/ui.net.$$

if diff -u /tmp/ui.c.$$ /tmp/ui.net.$$ > /tmp/ui.diff.$$; then
    echo "PASS  $(wc -l < /tmp/ui.c.$$) UI messages identical across both runtimes"
    rc=0
else
    echo "FAIL  the message streams differ:"
    cat /tmp/ui.diff.$$
    rc=1
fi
rm -f /tmp/ui.c.$$ /tmp/ui.net.$$ /tmp/ui.diff.$$
exit $rc

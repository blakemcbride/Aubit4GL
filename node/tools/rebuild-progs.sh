#!/bin/sh
# Rebuild the baseProgs test programs against the CURRENT Aubit library.
# Compiled .4ae files embed the library version and refuse to run after the
# library is rebuilt ("Module/Library versions do not match"). Does NOT touch
# applications.json (it holds hand-maintained entries).
# Usage: tools/rebuild-progs.sh        (needs AUBITDIR, or run from node/tools)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
NODE=$(dirname "$HERE")
AUBITDIR=${AUBITDIR:-$(dirname "$NODE")}
export AUBITDIR
export PATH=$AUBITDIR/bin:$PATH
export LD_LIBRARY_PATH=$AUBITDIR/lib:$LD_LIBRARY_PATH

cd "$NODE/baseProgs"
fail=0

# Forms: the JSON UI reads <form>.json (fcompile -json) via DBPATH
for per in *.per fgldemo/*.per; do
    [ -f "$per" ] || continue
    dir=$(dirname "$per"); base=$(basename "$per")
    if (cd "$dir" && aubit fcompile -json "$base" >/tmp/rebuild-form-${base%.per}.log 2>&1); then
        echo "ok   form $per"
    else
        echo "FAIL form $per (see /tmp/rebuild-form-${base%.per}.log)"; fail=1
    fi
done

for src in *.4gl; do
    prog=${src%.4gl}
    if aubit 4glpc "$src" -o "$prog.4ae" >/tmp/rebuild-$prog.log 2>&1; then
        echo "ok   $prog"
    else
        echo "FAIL $prog (see /tmp/rebuild-$prog.log)"; fail=1
    fi
done

cd fgldemo
if aubit 4glpc -o fgldemo.4ae d4_cust.4gl d4_demo.4gl d4_globals.4gl d4_main.4gl d4_orders.4gl d4_report.4gl d4_stock.4gl >/tmp/rebuild-fgldemo.log 2>&1; then
    echo "ok   fgldemo/fgldemo"
else
    echo "FAIL fgldemo/fgldemo (see /tmp/rebuild-fgldemo.log)"; fail=1
fi
exit $fail

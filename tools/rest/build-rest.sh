#!/bin/sh
# Build a REST-exportable server from 4GL modules in one step.
#
#   tools/rest/build-rest.sh [--database NAME] [--outdir DIR] module1.4gl [module2.4gl ...]
#
# Exports every non-LOCAL function in the modules. Produces in DIR (default ./rest_build):
#   functions.so      the modules compiled with "4glpc --as-dll"
#   rest_api.json     names that library and describes every function (read by the program and the gateway)
#   rest_server.4ae   a tiny 4GL program:  main  call run_rest_server(<api file>)  end main
# --database NAME puts a DATABASE statement in that program: the module containing MAIN is the one that
# connects to the database at start-up, so leave it out only if your functions need no database.
# Needs AUBITDIR (or run from inside the tree), a built compiler, and node.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
AUBITDIR=${AUBITDIR:-$(cd "$HERE/../.." && pwd)}
export AUBITDIR
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
DB=""; OUT="./rest_build"
while [ $# -gt 0 ]; do
    case "$1" in
        --database) DB="$2"; shift 2;;
        --outdir) OUT="$2"; shift 2;;
        -*) echo "unknown option $1" >&2; exit 2;;
        *) break;;
    esac
done
[ $# -ge 1 ] || { sed -n '2,13p' "$0" >&2; exit 2; }

mkdir -p "$OUT"
for f in "$@"; do cp "$f" "$OUT/"; done
cd "$OUT"

MODS=""; SRCS=""
for f in "$@"; do
    b=$(basename "$f" .4gl)
    aubit 4glpc -t WRITE "$b.4gl" >/dev/null
    MODS="$MODS $b"; SRCS="$SRCS $b.4gl"
done
aubit fglproto -w $MODS >/dev/null
node "$HERE/gen-rest.js" prototypes.js . --dll functions.so
aubit 4glpc --as-dll -o functions.so $SRCS

if [ -n "$DB" ]; then printf 'database %s\n\n' "$DB" > rest_main.4gl; else : > rest_main.4gl; fi
cat >> rest_main.4gl <<'4GL'
main
    if num_args() > 0 then
        call run_rest_server(arg_val(1))
    else
        call run_rest_server("rest_api.json")
    end if
end main
4GL
aubit 4glpc -o rest_server.4ae rest_main.4gl
rm -f rest_main.4gl.bak
echo "built $OUT/rest_server.4ae, $OUT/functions.so and $OUT/rest_api.json"
echo "run:  node $HERE/gateway.js --program $OUT/rest_server.4ae --api $OUT/rest_api.json"

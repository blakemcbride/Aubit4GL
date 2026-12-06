#!/bin/sh
# Runs inside the container, against a clean export mounted at /w/src.
# Anything after -- is passed to ./configure.
#
# Two phases, because they fail in different ways and the second is the one
# nobody runs by hand:
#
#   in-tree   configure, make, then compile and run a program from the source
#             tree, which is what a developer does
#   installed make install to a prefix, then compile and run using ONLY the
#             installed tree - which is what everybody else does, and where
#             `make install` reporting success has repeatedly not meant the
#             result was usable
set -e
prefix=/opt/aubit4gl

cd /w/src
export AUBITDIR=$PWD

echo "== configure"
./configure --prefix="$prefix" "$@" > /w/configure.log 2>&1 || {
    echo "configure FAILED:"; tail -20 /w/configure.log; exit 1; }
grep -E "^  (Host|SQL|UI|PDF|Python)" /w/configure.log || true

echo "== make"
make > /w/make.log 2>&1 || {
    echo "make FAILED:"
    grep -B3 -A5 -iE "undefined reference|DSO missing|Error [0-9]+$" /w/make.log | tail -30
    exit 1; }

# A program with a REPORT, so the check covers more than DISPLAY.
mk_prog () {
    mkdir -p "$1" && cd "$1"
    cat > check.4gl <<'FGL'
MAIN
  DEFINE i INTEGER
  START REPORT rep
  FOR i = 1 TO 3
    OUTPUT TO REPORT rep(i)
  END FOR
  FINISH REPORT rep
END MAIN
REPORT rep(n)
  DEFINE n INTEGER
  OUTPUT PAGE LENGTH 6 TOP MARGIN 0 BOTTOM MARGIN 0 LEFT MARGIN 1
  FORMAT ON EVERY ROW
    PRINT "row ", n USING "<<"
END REPORT
FGL
}

expect_rows () {
    got=$(A4GL_UI=CONSOLE ./check 2>/dev/null | tr -s ' \n' ' ' | sed 's/^ //; s/ $//')
    if [ "$got" != "row 1 row 2 row 3" ]; then
        echo "FAILED - expected three report rows, got: [$got]"
        exit 1
    fi
    echo "    $1: compiled and ran correctly"
}

echo "== in-tree"
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
mk_prog /tmp/intree
aubit 4glpc check.4gl -o check > /tmp/intree/compile.log 2>&1 || {
    echo "FAILED to compile in-tree:"; cat /tmp/intree/check.err 2>/dev/null | head -10; exit 1; }
expect_rows "source tree"

echo "== make install"
cd /w/src
make install > /w/install.log 2>&1 || {
    echo "make install FAILED:"; tail -20 /w/install.log; exit 1; }

# make install has reported success while leaving the tree unusable, so check
# what actually landed rather than trusting the exit status.
echo "== what reached $prefix"
missing=0
for f in bin/4glc bin/aubit-config lib/libaubit4gl.so incl/a4gl_incl_4glhdr.h incl/json.h; do
    [ -e "$prefix/$f" ] || { echo "    MISSING: $f"; missing=1; }
done
napi=$(ls "$prefix"/incl/a4gl_API_*.h 2>/dev/null | wc -l)
[ "$napi" -ge 8 ] || { echo "    MISSING: only $napi of the generated a4gl_API_*.h headers"; missing=1; }
find "$prefix" -name aubitrc >/dev/null 2>&1 || { echo "    MISSING: aubitrc"; missing=1; }
echo "    headers: $(ls "$prefix"/incl 2>/dev/null | wc -l) ($napi generated), plug-ins: $(ls "$prefix"/plugins-*/ 2>/dev/null | wc -l)"
[ "$missing" = 0 ] || exit 1

# Every SQL plug-in that was built has to have been installed - libSQL_pg8 was
# built and then left behind, and nothing noticed until a program asked for it.
for so in $(ls plugins-*/ | grep '^libSQL'); do
    [ -e "$prefix"/plugins-*/"$so" ] || { echo "    BUILT BUT NOT INSTALLED: $so"; missing=1; }
done
[ "$missing" = 0 ] || exit 1

echo "== installed tree"
# Nothing from the source tree may be on the path here: that is the point.
export AUBITDIR="$prefix"
export PATH="$prefix/bin:/usr/bin:/bin"
export LD_LIBRARY_PATH="$prefix/lib"
"$prefix/bin/aubit-config" TARGET_OS >/dev/null 2>&1 || {
    echo "FAILED - aubit-config cannot read its own configuration:"
    "$prefix/bin/aubit-config" TARGET_OS 2>&1 | head -12
    exit 1; }
echo "    aubit-config: TARGET_OS=$("$prefix/bin/aubit-config" TARGET_OS 2>/dev/null) A4GL_SQLTYPE=$("$prefix/bin/aubit-config" A4GL_SQLTYPE 2>/dev/null)"
mk_prog /tmp/installed
aubit 4glpc check.4gl -o check > /tmp/installed/compile.log 2>&1 || {
    echo "FAILED to compile from the installed tree:"
    cat /tmp/installed/check.err 2>/dev/null | head -12
    tail -5 /tmp/installed/compile.log
    exit 1; }
expect_rows "installed tree"

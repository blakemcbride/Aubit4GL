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

# Wide-character TUI: report how configure found it, and whether the plug-in got built. Not a failure when absent (a
# platform with only narrow curses legitimately skips it), but the log should say which it was.
grep -E "wide-character support|checking for ncursesw" /w/configure.log | sed 's/^/    /' || true
ls plugins-*/libUI_TUI_wide.so >/dev/null 2>&1 && echo "    libUI_TUI_wide.so: built" || echo "    libUI_TUI_wide.so: not built"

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

# Every plug-in that was built has to have been installed - libSQL_pg8 and libUI_XMLJSON were each built and then left
# behind (they were not in ALL_PLUGINS), and nothing noticed until a program asked for one. Compare the two directories
# rather than a fixed list, so the next one is caught too.
# (libLEX_PCODEC is the legacy compile_c_sql lexer: built by lib/liblex/lex_esqlc, selected by nothing, never installed.)
for so in $(ls plugins-*/ | grep '^lib.*\.so$' | grep -v '^libLEX_PCODEC\.so$'); do
    [ -e "$prefix"/plugins-*/"$so" ] || { echo "    BUILT BUT NOT INSTALLED: $so"; missing=1; }
done

# --with-unixodbc has to produce the ODBC SQL plug-in. (bin/odbctest-unixODBC is an "extra" - make extra - not part of make.)
case " $* " in
    *" --with-unixodbc "*)
        [ -e "$prefix"/plugins-*/libSQL_unixodbc.so ] || { echo "    NOT INSTALLED (--with-unixodbc): libSQL_unixodbc.so"; missing=1; } ;;
esac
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

# The web UI and the VS Code extension compile forms with `fcompile -json`, which loads the FORMJSON packer plug-in.
printf 'database formonly\nscreen size 4 by 30\n{\n Name [f1        ]\n}\nend\nattributes\nf1 = formonly.name type char;\n' > /tmp/installed/j.per
cd /tmp/installed
"$prefix/bin/fcompile" -json j.per > fcompile.log 2>&1 && [ -s j.json ] && grep -q '"FormField"' j.json || {
    echo "FAILED - fcompile -json from the installed tree:"; head -8 fcompile.log; exit 1; }
echo "    installed tree: fcompile -json works"

# 4glpc -P: a program from an aubit4gl.json, with modules in two directories (a4gl_project is installed with 4glpc).
mkdir -p /tmp/installed/pj/app /tmp/installed/pj/shared
printf 'main\n  call hello()\nend main\n' > /tmp/installed/pj/app/main.4gl
printf 'function hello()\n  display "from project"\nend function\n' > /tmp/installed/pj/shared/hello.4gl
printf '{"programs":{"demo":{"main":"app/main.4gl","modules":["app/*.4gl","shared/hello.4gl"],"output":"out/demo"}}}\n' > /tmp/installed/pj/aubit4gl.json
cd /tmp/installed/pj/app
"$prefix/bin/aubit" 4glpc -P demo > /tmp/installed/pj/build.log 2>&1 && [ "$(A4GL_UI=CONSOLE /tmp/installed/pj/out/demo 2>/dev/null | tr -s ' \n' ' ' | sed 's/ $//')" = "from project" ] || {
    echo "FAILED - 4glpc -P from the installed tree:"; tail -8 /tmp/installed/pj/build.log; exit 1; }
echo "    installed tree: 4glpc -P builds a program from aubit4gl.json"

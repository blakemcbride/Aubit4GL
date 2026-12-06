#!/bin/sh
# Compiles one 4GL program through BOTH toolchains and diffs what they print.
#
#   prog.4gl --[ 4glc + C ]------------------> a native binary
#   prog.4gl --[ CSNEW generator + .NET ]----> a managed binary
#
# Generation is two-pass, as the C# backend requires: a WRITE pass produces the
# prototypes the second pass needs to resolve calls.
set -e
here=$(cd "$(dirname "$0")" && pwd)
: "${AUBITDIR:?set AUBITDIR to the trunk root}"
export PATH="$AUBITDIR/bin:$PATH"
export LD_LIBRARY_PATH="$AUBITDIR/lib:$LD_LIBRARY_PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$DOTNET_ROOT:$PATH"

cd "$here"

# Build the runtime once, before the loop. Otherwise the first program in it
# absorbs a cold restore, and if that restore is slow or noisy the program is
# reported as "the generated C# did not build" - a failure that has nothing to
# do with the program and vanishes on the next run.
dotnet build "$AUBITDIR/dotnet/src/Aubit4GL.Runtime/Aubit4GL.Runtime.csproj" \
    -v q --nologo >/dev/null 2>&1 || {
        echo "FAIL  the runtime itself does not build"; exit 1; }

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp ./*.4gl "$work/"
cd "$work"
failed=0
for src in *.4gl; do
  prog="${src%.4gl}"

# --- the C toolchain
  aubit 4glpc "$src" -o "${prog}_c" >/dev/null 2>&1 || { echo "C compile failed"; exit 1; }
  A4GL_UI=CONSOLE "./${prog}_c" </dev/null > c.out 2>/dev/null

# --- the C# generator, two passes
  aubit 4glpc -t WRITE "$src" >/dev/null 2>&1
  fglproto "$prog" >/dev/null 2>&1
  cp prototypes.unl funcs
A4GL_MARK_SCOPE_MODULE=Y A4GL_NOSQLCLOBBER=Y CFUNCSFILE=funcs \
      aubit 4glpc -e -t CSNEW "$src" >/dev/null 2>&1
  [ -f "${prog}.cs" ] || { echo "FAIL  $src produced no C#"; failed=1; continue; }

  rm -rf build && mkdir -p build && cp "${prog}.cs" build/
cat > build/prog.csproj <<PROJ
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <NoWarn>CS8618;CS0168;CS0219;CS8600;CS8604;CS8601;CS8602</NoWarn>
  </PropertyGroup>
  <ItemGroup>
    <ProjectReference Include="AUBITROOT/dotnet/src/Aubit4GL.Runtime/Aubit4GL.Runtime.csproj" />
  </ItemGroup>
</Project>
PROJ
sed -i "s|AUBITROOT|$AUBITDIR|" build/prog.csproj
# No hand-written entry point: the generator emits a static Main in whichever
# module holds the 4GL MAIN, so supplying one here would be a second entry
# point and the build would refuse to pick between them.
# Build and run separately: a build writes warnings to stdout, which would
# otherwise end up in the output being compared.
  dotnet build build -v q --nologo >/dev/null 2>&1 \
      || { echo "FAIL  $src - the generated C# did not build"; failed=1; continue; }
  dotnet run --project build -v q --nologo --no-build </dev/null > net.out 2>/dev/null \
      || { echo "FAIL  $src - the generated C# did not run"; failed=1; continue; }

  if diff -u c.out net.out > d.txt; then
    echo "PASS  $src - both toolchains print identically ($(wc -l < c.out) lines)"
  else
    echo "FAIL  $src - the two toolchains disagree:"
    cat d.txt
    failed=1
  fi
done
exit $failed

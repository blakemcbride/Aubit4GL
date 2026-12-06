# Build System Modernization Plan

## Goal
Replace the 11,514-line `configure.in` (plus hand-written `acinclude.m4`) with a modern, clean configure.ac targeting today's platforms, using autoconf 2.71 best practices. Aubit4GL should build cleanly on Linux (glibc + musl), macOS (Intel + ARM), WSL2, and Windows via MinGW-w64 (replacing the current cygwin kludge).

## Target platforms (IN)
- Linux x86_64, aarch64 (glibc and musl)
- macOS 12+ on Intel and Apple Silicon
- WSL2 (treated as Linux)
- Windows via MinGW-w64 / MSYS2 (replacing cygwin)
- FreeBSD 13+ (easy to get for free; keeps portability honest)

## Dropped (OUT) — aggressive removal
- AIX (all branches, incl. 64-bit option)
- HP-UX (hppa)
- Solaris / SunOS / SPARC specifics
- Cygwin (replaced by native MinGW-w64)
- AC_DEFINEs: `aix_build`, `hp_hpux_build`, `sol_build`, `sparc_build` etc.
- Dead subsystems: ORBit/CORBA, SAP DB, Ingres, Querix ESQL/C, WebSphere MQ, AutoPackage, CINT (C interpreter), Easysoft ODBC bridge, PDcurses (MinGW uses ncurses), 4J Hydra/Plexus fallbacks
- `config.cache` host-check voodoo (lines 103–117) — users who break this can `rm config.cache`
- `LD_LIBRARY_PATH` Informix-libpthread workaround (line 47)
- CVS merge-conflict detectors (lines 62–72) — SVN today, and these don't catch what they claim to

## Kept subsystems (live upstreams)
- PostgreSQL (libpq + ECPG)
- SQLite
- MySQL / MariaDB
- Informix ESQL/C (the compatibility reason Aubit exists)
- ODBC (unixODBC on Linux/macOS, native Windows ODBC on MinGW)
- ncurses
- GTK (GTK3 or GTK4 — drop GTK1/2)
- curl, zlib, PCRE2, libxml2, OpenSSL
- libHaru (PDF) and/or PDFlib
- libqrencode
- bison, flex, doxygen (build-time)
- Java JNI (optional)
- Perl generator (optional)

## File layout (target)

```
trunk/
  configure.ac          # new, ~500-1500 lines
  m4/                   # new directory, split macros
    aubit_platform.m4   # host-os dispatch + shared lib flags
    aubit_sql.m4        # postgres, informix, sqlite, mysql, odbc
    aubit_ui.m4         # curses, gtk
    aubit_pdf.m4        # haru, pdflib, qrencode
    aubit_rpc.m4        # sun_rpc, xml_rpc, no_rpc
    aubit_tools.m4      # bison/flex/doxygen
    aubit_java.m4       # optional JNI
    aubit_lists.m4      # the big AC_SUBST lists that drive Makefile-common.in
  acinclude.m4          # deleted (content moved to m4/)
  aclocal.m4            # regenerated via `aclocal -I m4`
  incl/a4gl_incl_config.h.in   # AC_CONFIG_HEADERS target, regenerated via autoheader
  incl/Makefile-common.in      # modernized, drops dead platform branches
  configure             # regenerated
```

## Rollback
- `BUILD_MODERNIZATION/archive/*.orig` holds pre-change copies of every file touched.
- Everything is in SVN, so `svn revert` is the undo button.
- The new files live alongside originals until Phase 4 verifies the Linux build. Then the `.in` → `.ac` switch is the single destructive step.

## Phases

### Phase 0 — audit (COMPLETE)
- Backed up originals.
- `defines_declared.txt`: 55 AC_DEFINE names emitted today.
- `subst_declared.txt`: 1,200 AC_SUBST names declared.
- `subst_used.txt`: 1,270 `@VAR@` references across .in files. (Some duplicates / overlaps.)
- Captured 64 `AC_ARG_ENABLE/WITH` user options — will be pruned to roughly 30.
- Section map of configure.in produced.

### Phase 1 — scaffold configure.ac
- AC_INIT with literal `[Aubit4GL], [VERSION]` reading version from file via `m4_esyscmd`.
- AC_CONFIG_AUX_DIR([build-aux]) + AC_CONFIG_MACRO_DIRS([m4]).
- AC_CONFIG_HEADERS([incl/a4gl_incl_config.h]).
- AC_CANONICAL_HOST only (drop AC_CANONICAL_TARGET — not cross-compiling toolchains here).
- LT_INIT([dlopen win32-dll disable-static]).
- Host OS dispatch:
  ```
  case $host_os in
    linux-gnu*|linux-musl*) AUBIT_HOST=linux ;;
    darwin*)                AUBIT_HOST=darwin ;;
    mingw*)                 AUBIT_HOST=mingw ;;
    freebsd*)               AUBIT_HOST=freebsd ;;
    *) AC_MSG_ERROR([Unsupported host OS $host_os]) ;;
  esac
  ```
- Host CPU dispatch for AC_DEFINE/AC_SUBST of arch tags.
- Compiler flags: gcc/clang both supported; `-fPIC` for shared libs; `-Wall -Wextra` base.
- AC_PROG_{CC,CXX,INSTALL,MAKE_SET} + PKG_PROG_PKG_CONFIG.

### Phase 2 — subsystem detection
Port each `## Checks for X ##` section from configure.in into a named macro in `m4/aubit_*.m4`. Strip dead branches as you go.

For each live dependency with a pkg-config file, use `PKG_CHECK_MODULES` first; fall back to `AC_CHECK_LIB/HEADER` only if needed.

Emit exactly the AC_SUBSTs and AC_DEFINEs that `subst_used.txt` and the consumers of `a4gl_incl_config.h` require.

### Phase 3 — Makefile-common.in
- Strip dead-platform variable blocks.
- Unify on `$(AUBIT_HOST)` for per-OS branches.
- Keep the existing variable names that downstream Makefile.in files reference (audited set).

### Phase 4 — regenerate and verify (Linux)
- `autoreconf -ivf` to regenerate aclocal.m4, configure, incl/a4gl_incl_config.h.in.
- `./configure --prefix=/tmp/aubit-test --with-minimal-set-of-options`.
- `make` in the root. Capture errors. Iterate until clean or logged.
- Compare set of AC_DEFINE/AC_SUBST in generated artifacts vs. baseline to catch anything dropped unintentionally.

### Phase 5 — cross-platform dispatch
- Darwin: `-dynamiclib`, `.dylib` suffix, `-install_name`, SDK detection via `xcrun --show-sdk-path`.
- MinGW: `.dll` / `dllexport`, `-Wl,--out-implib`, `pthread-w32` or native Win32, case-sensitive headers.
- FreeBSD: clang-by-default, `/usr/local` prefix for pkg-config.
- Linux musl: detect `__GLIBC__` absence, avoid `-ldl` when symbols are in libc.

### Phase 6 — cleanup
- `svn rm` old files: `configure.in`, `acinclude.m4`.
- `svn add` new files: `configure.ac`, `m4/*.m4`, `build-aux/*`.
- Write final summary section in LOG.md.

## Risk / open questions for the user
- **Root Makefile (3,042 lines, hand-written)**: not auto-generated today. Touching this is out of scope for the configure rewrite, but it may reference `@VAR@` that the new configure doesn't emit. I'll flag anything I find.
- **tools/fgldoc** has its own sub-configure.in — I'll modernize it in the same pass since it's tiny.
- **libltdl/** vendored copy — if we require system libtool/libltdl, we can delete this entirely. Will flag.
- **Packaging templates** (rpm, debian, InnoSetup): I'll emit the vars they need but won't redesign packaging in this pass.

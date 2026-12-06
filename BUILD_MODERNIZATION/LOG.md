# Build System Modernization Log

Started: 2026-04-20 by Claude (Opus 4.7)
Goal: Modernize configure.in and related build files so Aubit4GL can compile on more platforms.

## Baseline Inventory (before any changes)

- `configure.in`: 11,514 lines, ~362 KB. Uses `AC_PREREQ(2.50)`. Last CVS rev 1.447, 2014-08-05.
- `acinclude.m4`: 3,964 lines (hand-written project macros).
- `aclocal.m4`: 14,438 lines (largely generated, includes libtool m4).
- `incl/Makefile-common.in`: 1,639 lines (shared include).
- Root `Makefile`: 3,042 lines (NOT `Makefile.in` — checked-in as a regular Makefile).
- `configure` (generated): 1,163,476 bytes, present.
- `1,307` occurrences of `AC_DEFINE`/`AC_SUBST` in configure.in.
- Single `AC_OUTPUT([$GENERATED_FILES], [...])` call at line 11136 (dynamic file list).
- Platforms targeted today: Linux, mingw, cygwin, AIX (incl. 64-bit), HP-UX, Solaris, SPARC.
- autoconf available locally: 2.71.
- `bin/aubit` binary exists — current tree builds.

## Obsolete macros autoconf 2.71 currently flags (sample)

- `AC_INIT: not a literal: "$AUBIT_VERSION.$AUBIT_BUILD"` (line 57) — real bug, prevents 2.70+ tooling using the version.
- `AC_CONFIG_HEADER` → `AC_CONFIG_HEADERS`
- `AC_OUTPUT_COMMANDS` → use `AC_CONFIG_COMMANDS` instead
- `AC_CYGWIN`, `AC_MINGW32` → use `AC_CANONICAL_HOST` + `case $host_os`
- `AC_CANONICAL_SYSTEM` → `AC_CANONICAL_TARGET` (also called before `AC_ARG_PROGRAM`; order wrong)
- `AC_LIBLTDL_CONVENIENCE`, `AC_LIBTOOL_WIN32_DLL`, `AC_LIBTOOL_DLOPEN`, `AC_PROG_LIBTOOL`, `AM_PROG_LIBTOOL` → merge into a single `LT_INIT([win32-dll dlopen])`

## Planned Approach

See PLAN.md. Incremental modernization (not greenfield rewrite), in phases; each phase regenerates `configure`, runs `./configure`, attempts `make` if sandbox allows, and checks that expected `AC_DEFINE`/`AC_SUBST` outputs still land.

## Activity Log

### 2026-04-20 — Session start

- Read top of `configure.in`, located `AC_OUTPUT` at line 11136, confirmed `$GENERATED_FILES` is built up dynamically in several places (9387, 11055, 11098, 11128).
- Verified current `a4gl_incl_config.h` generated successfully from a previous run (1500+ HAVE_* defines present in config.log tail).
- Ran `autoconf` and captured warning list — see baseline section above.
- Created `BUILD_MODERNIZATION/` directory to hold log, plan, and any intermediate analyses.
- Did NOT modify any source file.

Awaiting user decision on approach before proceeding with edits.

### 2026-04-20 — Phase 1 scaffold complete

- User approved greenfield rewrite targeting Linux / macOS / WSL2 / MinGW-w64 / FreeBSD.
- Moved originals to `BUILD_MODERNIZATION/archive/` (configure.in.orig, aclocal.m4.active, acinclude.m4.active).
- Wrote new `configure.ac` (~382 lines) and split subsystem detection into `m4/aubit_*.m4`:
  tools, headers, sql, ui, pdf, rpc, lists.
- Vendored `m4/pkg.m4` (pkg-config macros) so `autoconf` succeeds on machines
  that don't have pkg-config installed at bootstrap time.
- Fixes discovered during bisect:
  - `$0` inside `AC_DEFUN` body is m4's self-reference, causing infinite macro
    re-expansion. Use `[$]0` to quote it. (Was hanging autoconf with 67MB traces.)
  - `AC_HEADER_STDC` / `AC_HEADER_TIME` are obsolete — removed.
  - Dropped `LT_INIT`: Aubit4GL does not actually use libtool at build time
    (Makefile-common references `$(LIBTOOL)` in commented rules only; link uses
    raw `$(CC)`). Replaced with empty `AC_SUBST([LIBTOOL], [])`.
- `autoconf` now generates `configure` (~300 KB, 10,791 lines) cleanly with
  a single harmless warning (AC_C_BIGENDIAN + AC_CONFIG_HEADERS, ignorable
  because we don't use config.h).
- `./configure` runs as far as the pkg-config probe, then fails with
  "pkg-config is required. Install pkgconf or pkg-config." — the host machine
  lacks it. This is a correct error: modern modernized build depends on
  pkg-config / pkgconf.

**Next step:** install `pkgconf` (`sudo apt install pkgconf` on Debian/Ubuntu,
`brew install pkgconf` on macOS, `pacman -S pkgconf` on MSYS2) then rerun
`./configure` to continue Phase 4 verification.

### 2026-04-21 — Phase 4 verification

- pkg-config installed on host.
- `./configure --prefix=$PWD/install-test` runs end-to-end. Detected:
  - libpq + ecpg 16.13, mysqlclient, ncursesw, libHaru, zlib, OpenSSL.
  - Missing (OK): sqlite3, odbc, libcurl, libxml2, pcre2, qrencode (not installed).
  - Default backends chosen: postgresql / ui_curses / haru / no_rpc.
- Fixed one shell-escape bug: `AC_SUBST([GREP_WORD], [grep -w])` produced
  `GREP_WORD=grep -w` at configure runtime (shell parsed `-w` as a command).
  Now set as `GREP_WORD="grep -w"; AC_SUBST([GREP_WORD])`.
- `make api.headers` — succeeds (generates .h from .spec files).
- `make -C compilers/xgen` — builds `bin/xgen` cleanly.
- `make -C common/dataio` — builds 8 plugin `.so` files cleanly
  (libDATA_struct_form.so, libDATA_report.so, libDATA_module.so, etc).
- `make corecompile` — reaches `lib/resource/Makefile` and fails in
  `tools/project/mkproject` with `cd: can't cd to $AUBITDIR/lib/libaubit4gl`.
  This is a **pre-existing script bug**, NOT a configure issue:
  `mkproject` sources `etc/aubitrc` which sets `$AUBITDIR` to the install
  prefix, then tries to `cd $AUBITDIR/lib/libaubit4gl` — but the source
  tree is `$CURRDIR/../..`, not the install prefix. Commented line 139
  shows the original correct version. Phase 2+ cleanup work.

**Phase 1 + 2 verification: PASSED.** configure.ac scaffold produces a
working build as far as the first pre-existing script bug.

### 2026-04-21 (cont) — Corecompile end-to-end works

Continued past the mkproject bug. Fixes required:

1. **`tools/project/mkproject`** — rewrote to use `$CURRDIR/../..` (source tree
   root) instead of `$AUBITDIR` (install prefix). Stopped sourcing `etc/aubitrc`
   which was overwriting `AUBITDIR`. Defaulted `$AWK` to `awk`.
2. **`configure.ac`**: `aubitdir` (substituted as `@aubitdir@` in
   Makefile-common's `AUBIT_SRC_ROOT`) now resolves to `pwd` (source tree),
   not `$prefix`. Keeps `AUBITDIR` as the runtime install root — they are two
   different concepts.
3. **`m4/aubit_lists.m4`** — populated previously-empty lists:
   - `COMP_LIBS="LEX_EC LEX_C LEX_CS"` (via `"…"` + separate `AC_SUBST` to
     avoid the inline-multi-word bug that bit `GREP_WORD` earlier);
   - `ALL_LIBS` = `HELP_std A4GL_string channel A4GL_file A4GL_HTML A4GL_pick
     A4GL_roman errhook_sample barcode` + `A4GL_memcache` if socket headers
     present;
   - `ALL_PLUGINS` = 23 runtime plugins (EXREPORT_NOPDF, SQL_nosql, UI_CONSOLE
     … LOGREPPROC_HTML);
   - `LIB_EXPORTLIB=aubit4gl`;
   - `SHORTNAME=aubit4gl` (was `aubit`, which made link commands use `-laubit`
     instead of `-laubit4gl`);
   - `COMP_FORM_EXT=.afr.dat`.
4. **`incl/Makefile-common.in`**: `MAJOR_VERSION` used bash `<<<` heredoc.
   `$(shell …)` runs under `/bin/sh` (dash on Ubuntu) which rejects it.
   Changed to `echo "…" | cut -d. -f1`. Side effect: SONAME was empty, so
   `libaubit4gl.so.` (trailing dot) was linked, breaking every dependent
   binary.

After all fixes:

- `make corecompile` runs to completion, ending with:
  *"Aubit 4gl compiler core is now compiled"*
- Artifacts: `bin/4glc`, `bin/4glpc`, `bin/a4gl`, `bin/fcompile`,
  `bin/aace`, `bin/aubit-config`, `bin/loadmap`, `bin/xgen`, `bin/adbload2`,
  + 60 `.so` plugins under `plugins-1.6.3/`.
- `bin/4glc --version` → `Version 1.6 Build Level 3` — working binary.

**Phase 4 is green on Linux x86_64.**

### Files delivered this phase

- `configure.ac` (382 lines, replaces 11,514-line configure.in)
- `m4/aubit_tools.m4` — bison, flex, gcc, build tools
- `m4/aubit_headers.m4` — libc headers/functions, -ldl probe
- `m4/aubit_sql.m4` — PostgreSQL, MySQL, SQLite, Informix, unixODBC, iODBC
- `m4/aubit_ui.m4` — ncursesw (preferred) + GTK3
- `m4/aubit_pdf.m4` — libHaru + libqrencode
- `m4/aubit_rpc.m4` — libtirpc (sun_rpc), xmlrpc-c; + curl/zlib/pcre2/openssl/libxml2/JNI
- `m4/aubit_lists.m4` — default driver selection + legacy AC_SUBST emit
- `m4/pkg.m4` — vendored pkg-config macros (0.29.2) for bootstrap portability

### 2026-04-21 — Phase 3 complete (Makefile-common.in modernized)

Rewrote `incl/Makefile-common.in` from 1,639 → 1,283 lines (22% smaller):

- Replaced the `@target@`/`@target_os@` + 8-level `findstring` cascade with
  direct `TARGET_OS=@AUBIT_HOST_OS@` plus `HOST_CPU`, `AUBIT_SHARED_EXT/EXE_EXT`,
  `AUBIT_SHARED_FLAG`, `AUBIT_PIC_FLAG`, `AUBIT_RPATH_FLAG`.
- Deleted all legacy-platform dispatch blocks: AIX (OBJECT_MODE, ranlib, PIC,
  SO_LDFLAGS), HP-UX, Solaris, cygwin COMSPEC, PDcurses, ORBit/CORBA, SAPDB,
  Ingres, Iksemel, Querix ESQLC, INNO/ISTOOL, RH_RPM_VER/PATH, GCC 3.2/3.3/3.4
  special cases, LCLINT section.
- New clean per-OS dispatch for darwin and mingw (SO_LDFLAGS, EXEEXT, etc.);
  linux/freebsd fall through to generic defaults.
- Kept stub `WINDOWS_DRIVE=`, `CYGWIN_PATH=`, `WIN_CYGPATH=` — still referenced
  by `Makefile-install.mki`; no-op on Linux/macOS.
- Changed `ifneq "${COMSPEC}" ""` → `ifeq "${TARGET_OS}" "mingw"` in two places.

Fixes discovered during verification:

1. **`m4/aubit_tools.m4`**: bison needs `-y` to emit `y.tab.c` (original
   configure.in set it at line 3381). Restored:
   `BISON="LANG=C LC_ALL=C $BISON_EXE -y"`.
2. **`m4/aubit_lists.m4`**: `A4GL_LEXDIALECT=c` (lowercase) didn't match
   uppercase `etc/convertsql/INFORMIX-*.cnv` filenames. Now derived from
   `$A4GL_SQLTYPE` → `POSTGRES`/`MYSQL`/`SQLITE`/`INFORMIX`.
3. **`m4/aubit_rpc.m4`**: `RPCLIB_LFLAGS` referenced in 6 Makefile.in files
   but never `AC_SUBST`'d. Added with sun_rpc path populating from
   `$TIRPC_LIBS`, empty otherwise.
4. **`m4/aubit_sql.m4`**: `IFMX_ESQLC=""` with `ifneq "${IFMX_ESQLC}" "no"`
   evaluated true for empty string → tried to build Informix asql without
   Informix. Default now `IFMX_ESQLC=no`.

After fixes: `make corecompile` completes with "Aubit 4gl compiler core is now
compiled". `bin/4glc --version` reports `Version 1.6 Build Level 3`.

**Phase 3 green on Linux x86_64.**

### 2026-04-21 — Phase 5 complete (cross-platform dispatch)

Most of Phase 5 was already scaffolded during Phases 1+3 (configure.ac case on
`$host_os`, Makefile-common.in `TARGET_OS` dispatch). Final audit + cleanup:

- Verified no sub-Makefile.in files still reference legacy `TARGET_OS` =
  aix/hpux/solaris/cygwin (all in archived `incl/old/` only).
- Verified no sub-Makefile.in uses raw `@target@` / `@target_os@` except
  `tools/fgldoc/Makefile.in` (dead tool; only cleaned, never built) and
  `compilers/helpcompile/Makefile-automake.in` (unused automake variant).
- Fixed `SO_EXT_LINKABLE` for mingw: dylib/so can link directly, but Windows
  needs the `.dll.a` import library. Now dispatched in `m4/aubit_lists.m4`.
- Confirmed m4/aubit_lists.m4 sets per-host: `LDFLAGS_SHARED` (dynamiclib on
  darwin, `-shared --enable-auto-import` on mingw, `-shared -soname` else),
  `RDYNAMIC_FLAG` (empty on darwin/mingw), `APIC`/`PIC` from `AUBIT_PIC_FLAG`.
- Confirmed Makefile-common.in per-`TARGET_OS` blocks for darwin and mingw set
  `SO_LDFLAGS`, `SOEXP_EXT`, `DIRSEP`, `EXEEXT`, `DLL_CFLAGS`, `LN`, `CPEXE`.

Linux build still green after all Phase 5 changes. macOS/MinGW/FreeBSD
verification requires access to those hosts — scaffolding is complete but
empirical validation deferred.

**Phase 5 scaffolding complete on Linux x86_64. Cross-host verification pending
access to other platforms.**

### 2026-04-22 — Full `make` green on Linux x86_64

One pre-existing link bug fixed:

- `lib/liblogical/processor/Makefile` compiles with `-DALLOW_ZLIB` so the code
  calls `gzread`/`gzwrite`, but the link line only added `-lz` on darwin.
  Modern binutils default `--as-needed` doesn't pull libz transitively, so the
  Linux link failed with `undefined reference to 'gzread'`. Added `-lz` to the
  default and mingw `LD_EXE_FLAGS`.

After fix: full `make` from the root runs to completion with the standard
"Thank you for using Aubit 4gl compiler" install banner. All binaries and
plugins produced.

**Full Aubit4GL builds green on Linux x86_64.**


### 2026-12-06 — Build fixes for GCC 16 and fresh git checkouts

Host: Fedora, GCC 16.2.1 (C23 by default), autoconf 2.72.

- **C23**: `int (*f)()` now means "no arguments", so calls through such
  pointers (e.g. `lib/libsql/odbc/sqlite3odbc.c`) failed. `configure.ac`
  probes for and adds `-std=gnu17` to `AUBIT_BASE_CFLAGS`. `configure`
  regenerated.
- **ODBC 64-bit lengths** (GCC 14+ makes incompatible pointer types an
  error): `lib/libsql/odbc/sql.c` had `#ifndef SQLLEN / #define SQLLEN
  SQLINTEGER`, but SQLLEN is a typedef, so the guard always fired and every
  indicator was 4 bytes where unixODBC writes 8. Removed it; widened the
  variables passed to SQLRowCount/SQLBindCol/SQLBindParameter/SQLGetData/
  SQLDescribeCol in `sql.c`, `sqlex.c`, `array.c` to SQLLEN/SQLULEN. The old
  bundled `tools/odbctest/incl/sqltypes.h` (used for the sqlite3 plug-in) now
  typedefs SQLLEN/SQLULEN itself.
- **Empty directories**: git does not track them, so a fresh clone lacks
  `incl/dataio/` and `compilers/4glc/rules/generated/`. The rules that write
  there now create them. `rules` `clean.generated` used `cd generated; rm
  *.c *.h *.rule …`, which on a missing directory deleted the tracked grammar
  sources - now `cd generated && …`.
- `lib/bin/mkerrors2_alt`: `SOURCES_EC=\`find *.ec\` \`find *.cpc\`` executed
  the found `.cpc` file as a shell command. Now a single `find`.

Result: from a `git clean -fdx` tree, `./configure && make` completes in
~40 s with no errors (51 binaries, 51 plug-ins). A 4GL program compiles and
runs; SQL through `A4GL_SQLTYPE=unixodbc` + SQLite ODBC returns correct row
counts. Cursors fail there only because the SQLite ODBC driver lacks
SQLSetCursorName.

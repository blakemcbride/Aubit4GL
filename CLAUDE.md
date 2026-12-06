# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Aubit4GL: an open-source compiler and runtime for Informix-4GL, written mostly in C. It compiles `.4gl` programs (and `.per` forms, `.ace` reports, help files) to C or ESQL/C, which are then built with the system C compiler. It also has an experimental C#/.NET back end (`dotnet/`) and a Node.js web UI (`node/`).

The project history is CVS, then SVN, now git. Old docs and scripts that mention `cvs`/`svn` are out of date.

## Build

The build happens in the source tree. `.gitignore` lists the build output: `bin/*` (the tracked wrapper scripts in `bin/` are unaffected), `plugins-<version>/`, objects, generated C and headers, and the files configure writes. If a build change produces a new generated file, add it to `.gitignore`. Name generated C files by path rather than with `*.c`, because generated and hand-written C often sit in the same directory.

```sh
export AUBITDIR=$PWD
./configure            # needs pkg-config/pkgconf; writes incl/Makefile-common, etc/aubitrc, incl/a4gl_incl_config.h
make                   # goal "default": core compilers, runtime, plugins (does not install)
make corecompile       # core only: xgen, dataio, lib, 4glc, fcompile, 4glpc, tools
make -C compilers/4glc # rebuild one component; any dir with a Makefile works this way
make api.headers       # regenerate the plugin API headers from the .spec files (run this first after editing a .spec)
make install           # installs to --prefix
```

- `configure.ac` and `m4/aubit_*.m4` replaced the old 11.5k-line `configure.in`. After editing either, run plain `autoconf` to regenerate `configure`. Don't use `autoreconf -ivf`: `-f` overwrites `etc/config/config.guess`, `config.sub` and `install-sh`. Every `m4/*.m4` file must be `m4_include`d from `configure.ac`; plain `autoconf` does not pick them up otherwise. Run `autoconf -f` after changing `tools/project/version` or `build`, which autoconf does not track; `make bump` changes the version and does this. `configure` asks on a terminal whether to send a one-line build report (`m4/aubit_usage_report.m4`): pass `--disable-usage-report` or set `DO_NOT_TRACK=1` in scripted runs. `BUILD_MODERNIZATION/PLAN.md` and `LOG.md` record the rewrite: Linux, macOS, MinGW-w64 and FreeBSD are supported, and AIX, HP-UX, Solaris, Cygwin, CORBA, SAP DB and Ingres were dropped. Only Linux x86_64 has been tested.
- The C is pre-C23 (it uses `int (*f)()` prototypes, for example), so configure adds `-std=gnu17` to every compile. GCC 14+ turns incompatible pointer types into errors; fix the types rather than suppressing the error. In the ODBC code, lengths and indicators must be `SQLLEN`/`SQLULEN` (8 bytes on LP64), not `SQLINTEGER`/`SDWORD`.
- git doesn't keep empty directories, so any rule that writes into a generated directory has to `mkdir -p` it first.
- The root `Makefile` is written by hand, not generated. It includes `incl/Makefile-common`, which `configure` generates from `incl/Makefile-common.in`. Subdirectories have their own `Makefile` or `Makefile.in`.
- `aubitdir` (the source root, `@aubitdir@` → `AUBIT_SRC_ROOT`) and `AUBITDIR` (the runtime/install root) are different things. Build scripts that mix them up have caused real bugs.
- Don't run `remake.mja` or `remake.win32`. They are personal scripts from the original author, with hard-coded paths, `rm /usr/lib/libaubit4gl.so` and `make cleanall`.
- `make docker` and `make dockerrun` call `sudo docker`.
- The build compiles Aubit's own 4GL tools with `4glpc`, which writes the C compiler's output for the generated C to `<module>.warn` and only prints "Error file is not empty - but I got no error" in the make log. To find every warning, check `find . -name '*.warn' -size +0` as well as the log.

## Running / testing

The C side has no unit-test suite. To check a change, compile and run 4GL programs:

```sh
export AUBITDIR=$PWD PATH=$AUBITDIR/bin:$PATH LD_LIBRARY_PATH=$AUBITDIR/lib:$LD_LIBRARY_PATH
aubit 4glpc hello.4gl -o hello   # `aubit` is the wrapper for every Aubit tool
```

The REST and VS Code parts do have tests, which need a built tree and `AUBITDIR` (tests that need a database are skipped unless it is named in the environment):

```sh
node --test tools/rest/test/rest.test.js
(cd vscode/aubit4gl && npm ci && npm test)
(cd node && npm ci && npm test)            # also needs the Angular app built, Chrome and setuid_runner
```

There are sample programs in `tools/test/`, including `hello.4gl` and `regression/`. `make test.install` builds and runs the installed examples. Runtime behaviour comes from `etc/aubitrc`, read from `/etc/opt/aubit4gl` and then from `$AUBITDIR/etc`, and environment variables override it: `A4GL_UI` (TUI/CONSOLE/JSON/…), `A4GL_SQLTYPE` (pg8, nosql, …), `A4GL_LEXTYPE`, `A4GL_DBDATE`.

.NET back end (see `dotnet/README.md`):

```sh
dotnet build dotnet/src/Aubit4GL.Runtime/Aubit4GL.Runtime.csproj
dotnet test  dotnet/tests/Aubit4GL.Runtime.Tests                       # add --filter <Name> for one test
AUBITDIR=$PWD dotnet/fidelity/using/run.sh                            # one fidelity probe (also ui/, report/, endtoend/)
make -C lib/liblex/lex_cs                                             # C# generator plugin; NOT built by top-level make
```

## Architecture

**Everything pluggable is a dlopen'd plugin chosen by an environment variable.** The core runtime is `lib/libaubit4gl` (`libaubit4gl.so`). Each subsystem has an `API_<name>.spec` file (in `lib/libaubit4gl/` and `compilers/4glc/`). The `lib/bin/dlmagic` script turns each spec into dispatch stubs (`API_*.c`) and headers (`incl/a4gl_API_*.h`). The spec's `VARIABLE` line names the variable that picks the plugin. At runtime `A4GL_dl_openlibrary()` (`lib/libaubit4gl/ltcalldll.c`) loads `lib<LIBRARY>_<value>.so` from `plugins-<version>/`, for example `A4GL_UI=TUI` → `libUI_TUI.so`. The value is the plugin name, which is not always the source directory name: `lib/libui/ui_curses` builds `libUI_TUI.so`. Plugins implement the spec's functions under its `LIB_PREFIX` (for example `UILIB_`). The default plugin values and the `ALL_PLUGINS` build list are set in `m4/aubit_lists.m4`, and they end up in `etc/aubitrc` unchanged.

Plugin families, each a subdirectory per implementation:
- `lib/libui/`: screen I/O. `ui_curses` (TUI), `ui_console`, `ui_highlevel`, `ui_xml`, and `ui_json`. `ui_json` speaks the wire protocol used by the `node/` web clients and by the .NET runtime.
- `lib/libsql/`: database drivers (postgresql, mysql, odbc, esqlc/Informix, nosql, schema_in_file).
- `lib/liblex/`: compiler code generators, chosen by `A4GL_LEXTYPE`. `lex_c` emits C, `lex_esqlc` emits ESQL/C (`EC`), `lex_cs` emits C# (`CSNEW`), `lex_write` (`WRITE`) dumps the parsed module to a `.dat` file, and `lex_null` (`NULL`) checks the source and writes nothing (used by editors, see `docs/check_only_compile.txt`).
- `lib/libform`, `libmenu`, `libpacker`, `libmsg`, `librpc`, `libexdata`, `liblogical` (logical reports → TXT/CSV/PDF/HTML).
- `lib/extra_libs/`: optional libraries callable from 4GL (string, file, channel, pcre, smtp, …).

**Compiler pipeline.** `compilers/4glc` holds the parser. Its bison grammar is put together from the `compilers/4glc/rules/*.rule` and `*.reqd` fragments by `make -C compilers/4glc/rules`, which writes `rules/generated/y.tab.c`. Edit the `.rule` files, never the generated grammar. The parser builds a module tree whose types are defined as XDR specs in `common/dataio/*.x` (`fgl.x`, `form_x.x`, `report.x`, …). `compilers/xgen` generates the C structs and serialisers for those trees, and `common/dataio` builds them into `libDATA_*.so`. The tree is then passed to the `A4GL_LEXTYPE` generator plugin. `4glpc` (`tools/4glpc`, itself written in 4GL) drives the whole chain: 4GL → C/EC → C compiler → link against `libaubit4gl`. Other compilers in `compilers/`: `fcompile` (forms), `ace` (ACE reports), `helpcompile`, `menus`, `pcode`.

**Editor and service tooling.** `vscode/aubit4gl` (extension and language server, plain JavaScript) gets its information from the compilers: `A4GL_COMPLETE_FILE` and `A4GL_EXPECTED_TOKENS` (`compilers/4glc/lexer.c`), `A4GL_ERRFILE` (`lib/libaubit4gl/errfile.c`), `fgllint`, `fglcalltree`, `adbschema -json` and `fcompile -json`. Its debugger reads the runtime's `fgldecimal` and `struct_dtime` from memory (`src/vartypes.js`), so a change to those structs has to be made there too. `tools/4glpc/a4gl_project.c` implements `4glpc -P` (`aubit4gl.json`); it is hand-written C in a directory of generated C. `tools/rest` and `lib/libaubit4gl/rest_server.c` serve 4GL functions over HTTP.

**Upstream.** Mike Aubury still develops Aubit4GL in SVN (`https://svn.code.sf.net/p/aubit4gl/aubit4gl_code/aubit4glsrc/trunk`). This repository began at r13105 and has been merged up to r13223. To merge later work, do a 3-way merge with r13223 as the base, converting CRLF to LF.

**.NET back end.** Compiling to C# takes two passes. `4glpc -t WRITE` writes the module definitions, `fglproto` collects them into `prototypes.unl`, and then `4glpc -t CSNEW` with `CFUNCSFILE=funcs` generates the code. The runtime (`dotnet/src/Aubit4GL.Runtime`) must keep zero package references, and a test enforces this. Its first priority is behaving exactly like the C runtime. The fidelity probes in `dotnet/fidelity/` run the same program through both runtimes and diff the results. When the two disagree, the C runtime is the reference.

# Aubit4GL

Aubit4GL is an open-source compiler and runtime for Informix-4GL. It compiles
4GL programs, `.per` screen forms, ACE reports, help files and menus to C or
Informix ESQL/C, and the system C compiler then builds native programs.
Programs can use PostgreSQL, SQLite, MySQL/MariaDB, ODBC or Informix databases,
and run in a curses text UI, on a plain console, or in a web browser.

Aubit4GL was created by **Mike Aubury**, who wrote most of it, with
**Andrej Falout** and the Aubit Development Team. See [Authors](#authors).

Version 1.9.0. Only Linux x86_64 has been tested. The build also supports
macOS, FreeBSD and Windows (MinGW-w64).

## Which Informix version does it match?

**In short:** the 4GL language matches **IBM Informix-4GL 7.3x, about 7.32**.
The SQL that can be written directly in 4GL code is at about the level of
**Informix Dynamic Server 9.x**, plus the `BIGINT` and `BIGSERIAL` types from
11.50. Newer SQL can be passed to the server with `PREPARE`.

Neither the code nor its old documentation names a target release, so this
comes from tests. One small 4GL program per feature was compiled with
Aubit4GL 1.9.0 in December 2026, and each result was matched to the Informix
release that introduced the feature. "Yes" means the compiler accepts the
syntax. The programs were not run against an Informix server.

### 4GL language

Most of what Informix-4GL 7.30 added is supported, and so are the dynamic
arrays added in 7.32.

| Feature | Added in Informix-4GL | Aubit4GL |
| --- | --- | --- |
| `SQL ... END SQL` blocks | 7.30 | Yes |
| `\|\|` string concatenation | 7.30 | Yes |
| `INSERT ROW` and `DELETE ROW` attributes, and `CANCEL INSERT` and `CANCEL DELETE`, in `INPUT ARRAY` | 7.30 | Yes |
| `COUNT` and `MAXCOUNT` attributes in `INPUT ARRAY` | 7.30 | Yes |
| `CURRENT ROW DISPLAY` attribute | 7.30 | Yes |
| `FGL_SCR_SIZE()` and `FGL_GETKEY()` | 7.30 | Yes |
| `COMMENT LINE OFF` | 7.30 | Yes |
| Report page size set at run time: `START REPORT ... WITH PAGE LENGTH = n, ...` | 7.30 | Yes |
| `START REPORT ... TO OUTPUT ... DESTINATION ...` | 7.30 | No. Use `TO FILE`, `TO PIPE` or `TO PRINTER` |
| `CENTURY` attribute, in forms and in `PROMPT` | 7.30 | No |
| `OPEN ... WITH REOPTIMIZATION` and `FOREACH ... WITH REOPTIMIZATION` | 7.30 | No |
| `CONNECT TO`, `SET CONNECTION`, `DISCONNECT` | 7.30 | Partly. `CONNECT TO` and `DISCONNECT` work only when database and connection names are identifiers or variables, not quoted strings. `SET CONNECTION` isn't accepted; Aubit4GL's own `SET SESSION TO` switches connections |
| Dynamic arrays: `DYNAMIC ARRAY`, `ALLOCATE ARRAY`, `RESIZE ARRAY`, `DEALLOCATE ARRAY`, `FGL_ISDYNARR_ALLOCATED()` | 7.32 | Yes |
| Publishing 4GL functions as web services | 7.50 | Aubit4GL has its own, based on gSOAP (see [`docs/web_services.txt`](docs/web_services.txt)); it was not compared with the Informix version |
| `LVARCHAR` program variables | 7.51.FC5 | Yes |

### SQL

| SQL | Added in Informix server | Accepted directly in 4GL code |
| --- | --- | --- |
| `SELECT FIRST n`, `INT8`, `SERIAL8`, `LVARCHAR`, `OUTER` and ANSI outer joins, `CASE`, `NVL`, `UNION ALL`, SPL `CREATE PROCEDURE` | 9.x and earlier | Yes |
| `BOOLEAN` | 9.x | No, but it works inside `SQL ... END SQL` |
| `SELECT SKIP n`, `LIMIT` | 10.00 and later | No; use `PREPARE` |
| `CREATE SEQUENCE`, `TRUNCATE` | 10.00 | No, but both work inside `SQL ... END SQL` |
| `BIGINT`, `BIGSERIAL` | 11.50 | Yes |
| `MERGE` | 11.50 | No, not even inside `SQL ... END SQL`; use `PREPARE` |
| OLAP window functions (`ROW_NUMBER() OVER (...)`) | 12.10 | No; use `PREPARE` |

The Informix database driver handles column types up to `BIGINT` and
`BIGSERIAL`, including `INT8`, `SERIAL8`, `LVARCHAR` and `BOOLEAN`.

Aubit4GL also has features Informix-4GL never had. For example, reports can
be sent by email (`START REPORT ... TO EMAIL`) or saved as logical reports and
converted to text, CSV, HTML or PDF, and there is a C# back end.

Sources for the Informix release of each feature:

- IBM, [*A Guide to the Version 7.20 and 7.30 Informix 4GL and Informix SQL*](https://public.dhe.ibm.com/software/data/informix/pubs/pdfs/4glsql_tb.pdf) (the 7.30 features)
- Four Js, [*Dynamic arrays*](https://4js.com/online_documentation/fjs-fgl-4.00.07-manual-html/fgl-topics/c_fgl_MigI4GL_023.html) and [*Web Services support*](https://4js.com/techdocs/fjs-fgl-manual/fgl-topics/c_fgl_MigI4GL_029.html) (7.32 and 7.50)
- HCL, [*What's new in HCL Informix 4GL*](https://help.hcl-software.com/hclinformix/15.0/4gl/4gl_new_features.html) (7.51)
- IBM, [*Informix Cheetah 2 Overview*](https://public.dhe.ibm.com/software/emea/se/ibm-data-server-day/Informix_Cheetah_2_Overview_Fred_Ho.pdf) (IDS 11.50)
- IBM, [*OLAP window expressions*](https://www.ibm.com/support/knowledgecenter/en/SSGU8G_12.1.0/com.ibm.sqls.doc/ids_sqs_2583.htm) (IDS 12.10)

## Building

You need a C compiler, `make`, `bison`, `flex`, `pkg-config` (or `pkgconf`)
and the ncurses development files. For each database you want to use, you
also need its client library. `configure` builds a driver for every one it
finds:

| Database | Package (Fedora / Debian) |
| --- | --- |
| PostgreSQL | `libpq-devel` / `libpq-dev` |
| SQLite | `sqlite-devel` / `libsqlite3-dev` |
| MySQL / MariaDB | `mariadb-connector-c-devel` / `libmariadb-dev` |
| ODBC | `unixODBC-devel` / `unixodbc-dev` |
| Informix | IBM or HCL Informix Client SDK, found through `$INFORMIXDIR` or `esql` on the `PATH` |

`configure` also uses libcurl, zlib, PCRE2, libxml2 and libHaru (PDF
reports) when they are installed, and GTK 3 for the logical report layout
tools (`layout_engine`, `report_viewer`). GTK 2 is no longer used. Run `./configure --help` for all the
options, including `--with-postgresql=PATH` and the like for libraries in
non-standard places.

Then, from the top of the source tree:

```sh
export AUBITDIR=$PWD
./configure
make
```

On a terminal, `configure` asks whether to send a one-line report of the
version, operating system and database back ends it found. To skip the
question, pass `--disable-usage-report` or set `DO_NOT_TRACK=1`.

`make` builds everything in place. `make install` copies it to the
`--prefix` directory.

## Hello, world

To use the compiler straight from the source tree:

```sh
export AUBITDIR=/path/to/aubit4gl
export PATH=$AUBITDIR/bin:$PATH
export LD_LIBRARY_PATH=$AUBITDIR/lib:$LD_LIBRARY_PATH
```

Create `hello.4gl`:

```4gl
MAIN
  DISPLAY "Hello, world"
END MAIN
```

Then compile and run it:

```sh
aubit 4glpc hello.4gl -o hello
./hello
```

`aubit` runs any of the Aubit4GL tools. `4glpc` takes a 4GL program through
to an executable. There are more sample programs in [`tools/test`](tools/test).

A program with several modules can be described in an `aubit4gl.json` file and
built with `aubit 4glpc -P name` (see
[`docs/aubit4gl_json.txt`](docs/aubit4gl_json.txt)).

## Configuration

Runtime settings come from `etc/aubitrc`, read first from
`/etc/opt/aubit4gl` and then from `$AUBITDIR/etc`. Environment variables
override it. The most useful ones are:

- `A4GL_SQLTYPE`: the database driver, such as `pg8` (PostgreSQL), `sqlite3`,
  `mysql`, `unixodbc`, `esql` (Informix) or `nosql`.
- `A4GL_UI`: the user interface, such as `TUI` (curses), `CONSOLE` or `JSON`
  (for the web client in [`node/`](node)).
- `A4GL_DBDATE`: the date format, as in Informix's `DBDATE`.

Each driver, user interface and code generator is a plug-in, which is loaded
at run time from `plugins-<version>/`.

## Tools

| Tool | Does |
| --- | --- |
| `4glpc` | Compiles 4GL programs to executables |
| `4glc` | Compiles 4GL to C, ESQL/C or C# |
| `fcompile` | Compiles `.per` screen forms |
| `aace` | Compiles ACE reports |
| `mcompile` | Compiles menus |
| `asql`, `adbaccess` | Interactive SQL, like Informix `isql` and `dbaccess` |
| `adbschema` | Writes the schema of a database as SQL, like `dbschema`, or as JSON |
| `fgllint` | Reports likely mistakes in 4GL code (see [`docs/fgllint_codes.txt`](docs/fgllint_codes.txt)) |
| `fglcalltree` | Writes the call tree of a program |
| `afinderr` | Looks up error messages, like `finderr` |

## Editor support

[`vscode/aubit4gl`](vscode/aubit4gl) is a Visual Studio Code extension for 4GL,
with compiler errors as you type, completion, lint, a formatter, form preview
and a debugger. Its language server also works with Neovim, Emacs and other
editors. See its [README](vscode/aubit4gl/README.md).

## REST services

4GL functions can be called over HTTP as JSON services, using the tools in
[`tools/rest`](tools/rest), which need Node.js. See
[`docs/rest_services.txt`](docs/rest_services.txt).

## Documentation

The manuals from the original project are in [`manuals/`](manuals). They
date mostly from 2002 to 2006, so some details are out of date, such as
getting the source from CVS. Most of what they say about the language, the
tools and configuration still applies.

- [`manuals/aubman-0.59-21.pdf`](manuals/aubman-0.59-21.pdf): the Aubit4GL
  manual, 124 pages, from 2006. It covers installation, compiling programs
  and forms, configuration, the help system, SQL conversion, the utilities,
  the extension libraries, Aubit4GL's extensions to 4GL, ACE, logical and
  PDF reports, the GUI, and debugging.
- [`manuals/aubitqref-0.59-21.pdf`](manuals/aubitqref-0.59-21.pdf): a
  six-page quick reference.
- [`manuals/aubit4gldoc/`](manuals/aubit4gldoc): the documentation section of
  the old web site, aubit4gl.sourceforge.net, as saved by the Internet
  Archive. Open `index.html` in a browser, or `manual/index.html` for the HTML
  manual. It also has manuals for the companion libraries and tools the site
  hosted: POWER-4GL (`lib4gl-manual`), a C function library
  (`lib4glc-manual`), Doc4GL, FGLBLD and 4glWorks. The site's copy of
  Informix's own 4GL Reference Manual is not included.

## Repository layout

| Directory | Contents |
| --- | --- |
| `compilers/` | The 4GL compiler (`4glc`), and the form, ACE report, help, menu and SQL compilers |
| `lib/` | The runtime library and its plug-ins: databases, user interfaces, code generators, reports |
| `tools/` | `4glpc`, the database tools, and sample and test programs |
| `common/dataio/` | Definitions of the parsed-program data structures |
| `dotnet/` | The C# back end and .NET runtime (see [`dotnet/README.md`](dotnet/README.md)) |
| `node/` | The web user interface (see [`node/README.md`](node/README.md)) |
| `manuals/` | The original project's manuals (see [Documentation](#documentation)) |
| `vscode/` | The Visual Studio Code extension and language server |
| `docs/` | Notes on newer features, credits, icons and older notes |

## Authors

Aubit4GL was begun in 2000 by the Aubit Development Team and developed on
[SourceForge](https://aubit4gl.sourceforge.net/).

- **Mike Aubury** created Aubit4GL. He designed and wrote the original
  language implementation and most of the rest, including the GTK user
  interface, and has led its development ever since. His revisions in this
  tree date from 2002 to 2026.
- **Andrej Falout** was the other core developer. He managed the project and
  wrote the manual and documentation. He also ran the CVS development
  environment, the binary distributions and the web site, and wrote the Jabber
  and HTML library extensions, CGI compilation and the `amake` build front end.

Major contributors:

- **Sergio Alexandre Ferreira**: the autoconf build, compiler warning fixes and
  the Doxygen source documentation.
- **Jonathan Leffler**: mentoring and advice, the Solaris port, IDE 4GL code,
  and makefile templates for Four Js and Informix 4GL.
- **Brett Geer**: the AIX port.
- **Carlos Alberto Correa Fayad**: the Spanish translation of the manual.

**Chad Lemmen** maintained the Fedora RPM packaging. The full list is in
[`docs/CREDITS`](docs/CREDITS).

## License

Aubit4GL is dual-licensed. You may use it under either:

- the GNU General Public License, version 2 or (at your option) any later
  version: see [`COPYING`](COPYING); or
- the Aubit License: see [`LICENSE`](LICENSE).

Code from other projects included here keeps its own license.

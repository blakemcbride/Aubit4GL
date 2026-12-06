# Aubit 4GL for VS Code

Editor support for Aubit4GL (Informix 4GL compatible) `.4gl` and `.per` files.

## Features
- **Syntax highlighting** for `.4gl` and `.per`. Generated from the compiler's own keyword lists
  (`npm run gen-grammar`), so it follows the language.
- **Compiler diagnostics.** The file is checked with the real compiler, **in place** (so relative
  `GLOBALS "../common/x.4gl"` paths, includes and `DBPATH` resolve exactly as in a build) using the `NULL`
  lextype - it parses and checks everything but writes no output - and `A4GL_ERRFILE=-`, which sends the error
  report to stdout instead of a `.err` file. Nothing is created next to your source. Two exceptions:
  unsaved edits go through a hidden `.a4glcheck-*` file in the same directory for the length of the check
  (the compiler cannot read stdin), and the compiler caches each `GLOBALS` module as `<name>.glb.dat` beside it,
  as any real build does. The compiler reports "undefined variable" errors at the end of the module; the
  extension moves them to the first use. Errors appear in the Problems panel. `.per` forms are checked with
  `fcompile` in a temporary directory.
- **IntelliSense**
  - *Completion* of variables visible at the cursor (parameters, locals, module variables, `GLOBALS` blocks and the
    variables of `GLOBALS "file.4gl"` files, found next to the module, in `aubit4gl.dbpath`, then `$DBPATH`), record
    fields after a `.` (nested records and arrays of records, `rows[i].name`), functions and reports from the whole
    workspace (inserted with their parameters as a snippet), built-in functions, types after `DEFINE x `, and keywords.
    Nothing is offered inside comments and strings.
  - *Signature help* while typing a call, with the parameter you are on highlighted (workspace functions show the
    types from their `DEFINE`s; built-ins have a description).
  - *Hover* shows a variable's type and scope, a field's type, a function's signature.
  - *Go to definition* for variables (including those in a `GLOBALS` file), record fields and functions.
  - *Find all references* and *Rename symbol* (F2) for variables (within their function, or the file for module
    variables, skipping functions that declare their own), record fields (matched by the whole chain, so
    `a.n` and `b.n` are different; `arr[i].n` works) and functions / reports (across the workspace). Not renamed:
    built-ins and fields that come from `like table.*`. A variable or record field declared in a `GLOBALS` file is
    renamed in that file and in every workspace module that includes it (directly or through another `GLOBALS`
    file), except in functions that declare their own variable of the same name.
    The new name is checked against identifier syntax and reserved words. An SQL column that has the same name as a
    variable is left alone when the schema is known.
  - *Form fields*: the forms a module opens (`open form f from "x"`, `with form "x"`) are read (`x.per` next to the
    module, in `aubit4gl.dbpath`, or `$DBPATH`) and their field tags and screen records are completed after
    `DISPLAY ... TO`, `NEXT FIELD`, `BEFORE/AFTER FIELD`, `CLEAR`, `INPUT/CONSTRUCT ... FROM`, `field_touched(`;
    form file names are completed inside the string of `open form ... from "`.
  - *Outline* and *workspace symbol search* for `FUNCTION`, `REPORT` and `MAIN`.
- **Lint (fgllint).** When a file is opened and on every save the module (together with the modules it calls into, so cross-module checks are right) is checked by the project's own linter: unused or never-assigned variables
  (shown faded), use before assignment, calls with the wrong number of parameters, functions returning more values than the
  caller takes, reports never started / output / finished, `SELECT *`, duplicate cursors and many more (about 100 rules;
  the lint code is shown in the Problems panel). The command **Aubit 4GL: Lint Workspace (fgllint)** lints every module
  together, which is what makes the cross-module checks (parameter counts, reports) work. Severities 1-3 are hints,
  4-7 warnings, 8+ errors; `aubit4gl.lintMinSeverity` sets the lowest shown, `aubit4gl.lint` = `off` disables it, and `aubit4gl.lintRules` sets a level (or `off`) per lint code (every code is explained in `docs/fgllint_codes.txt`), e.g. `{"SELECTSTAR": "off", "VARUSED": "error"}`.
  The workspace run also hints at functions that nothing in the workspace calls (faded, code `FUNCNOTUSED`; a function the program
  loads by name at run time cannot be seen, so it is only a hint).
- **Debugger.** Press F5 (or run **Aubit 4GL: Debug Program**) on a `.4gl` file: it is compiled with debug info and run
  under gdb, and you set breakpoints on `.4gl` lines, step, inspect variables and see the call stack in 4GL terms
  (`MAIN`, `show` - not `aclfgl_show`; compiler-internal variables and registers hidden; CHAR padding trimmed). It works
  because the compiler can write `#line` directives into the generated C (`INCLINES=yes`), so gdb sees the `.4gl` file.
  Needs **gdb 14 or later** (its built-in DAP server). `launch.json` options: `source` (main module, default the active file),
  `sources` (more modules; by default the modules the program needs are found from the functions it calls - `aubit4gl.autoModules`), `args`, `cwd`, `env`, `build` (default true), `program` (a prebuilt program), `stopOnEntry`, and
  `console`: `internal` (output in the Debug Console; fine for the web UI and console programs) or `terminal` (runs under
  `gdbserver` in an integrated terminal, for curses programs; needs gdbserver). Variables are shown by their declared 4GL type
  (read from the DEFINE): a DATE as a date, a DECIMAL/MONEY as a number, a DATETIME as text, an INTERVAL by its qualifier
  (`3 04:05`), the 4GL type on hover. In the Breakpoints view, **4GL runtime errors** stops where the runtime raises an error (the statement shown is the 4GL one that made the call), even under `WHENEVER ERROR CONTINUE`. Watch and hover expressions are written in 4GL (`n = 42 and m <> 0`, `x mod 3`); the Debug Console
  keeps gdb syntax. The members of a record get the same treatment (looked up in the record's DEFINE, nested records too); arrays are shown element by element, as gdb shows them.
- **Syntax errors say what was expected**: `syntax error (5) - expected: to, using, and, clipped, ...` (the compiler lists
  what the parser would have accepted; structural words such as `end`, `else`, `then` come first, with a count of the rest).
  The extension asks for this with `A4GL_EXPECTED_TOKENS=Y`; the compiler does not print it otherwise.
- **Quick fixes** (light bulb / Ctrl+.): create a stub for a function that is called but defined nowhere (fgllint FUNCNOTDEF; parameters and RETURN taken from the call), define an undefined variable (the type is guessed from `let x = ...`, other types are
  offered), remove an unused variable (fgllint), `LINT EXPECT <code>` on a statement that fgllint flags (it covers that one statement),
  and "Hide <code> findings" (the `aubit4gl.lintRules` setting). `LINT IGNORE` is deliberately not offered: it is global state that stays
  on for the rest of the lint run and also hides the code in functions BEFORE it (see `docs/fgllint_codes.txt`).
- **Form preview.** **Aubit 4GL: Preview Form** (also the button in the editor title of a `.per` file) opens a live rendering of the
  form beside the editor, from `fcompile -json`: labels, lines and fields at their character positions, required fields marked, the
  field's type / default / INCLUDE / picture / comment in the tooltip. It updates as you type; a form that does not compile shows the
  compiler's message. Click a field to jump to its definition in the ATTRIBUTES section. **Drag a field** to move it (whole character cells) or drag its right edge to resize it: the layout text in the `.per` is edited (undo with Ctrl+Z); a move onto non-blank cells or outside `screen size` is refused with a message. **Aubit 4GL: Add Field at Cursor** (right-click in a `.per`) puts a new `[tag      ]` at the cursor cell and its `tag = source;` entry in ATTRIBUTES.
- **Database view.** An Explorer view "Aubit 4GL Database" lists the tables and views of the file's `DATABASE` (and their columns with
  types and `not null`), from the same cached `adbschema -json` as SQL completion. Inline button: insert the name at the cursor;
  right-click a table: copy its `CREATE TABLE`, or insert `define t record like t.*`. The view appears once a schema is loaded.
- **Folding** of functions, reports, MAIN, IF/FOR/FOREACH/WHILE/CASE/MENU/INPUT blocks, RECORD ... END RECORD, GLOBALS and multi-line
  `{comments}` (forgiving: an unclosed block while you type simply does not fold). **Code lenses**: `Run | Debug` above MAIN and
  `N references` above each function (click to list the callers across the workspace).
- **Run SQL.** Select SQL (or put the cursor in a statement, a quoted SQL string, or a paragraph) and run **Aubit 4GL: Run SQL**
  (also in the right-click menu): it runs with `adbaccess` against the file's `DATABASE` (or `aubit4gl.database`, or asks) and shows the rows
  in a panel beside the editor, with errors in red. Embedded `SELECT ... INTO vars` runs without the INTO; statements with host variables
  (`$x`, `?`) are refused. Anything that changes data or the schema (INSERT, UPDATE, DELETE, DROP, ...) asks for confirmation first, naming
  the database. A schema-changing statement refreshes the database view. Right-click a table in the database view and choose **Browse Rows** for its first 200 rows; **Aubit 4GL: Run SQL from History** re-runs one of the last 30 queries.
- **Extract to function** (select whole statements in a function body, light bulb / Refactor): the variables the selection reads become
  parameters (with their declared types), the ones it assigns are returned (`call f(a) returning a`); module and GLOBALS variables
  stay as they are. Refused with a reason when it would change meaning: RETURN/GOTO/EXIT/CONTINUE in the selection, DEFINE lines, record
  or array variables (a 4GL function cannot take them whole), a name already used.
- **Formatter** (Format Document / Format Selection): re-indents by block structure - bodies one level in, ELSE with its IF, WHEN / COMMAND /
  BEFORE / AFTER blocks one level inside CASE / MENU / INPUT, continuation lines keeping their relative indent. It changes only leading
  whitespace and trailing blanks; `{comments}`, multi-line strings and CODE ... ENDCODE are left alone. Checked on 218 of this repository's
  own `.4gl` files: idempotent on all of them, and each still compiles the same way. Honours the editor's tab size / spaces setting. Optional: `aubit4gl.format.keywordCase` (`upper`/`lower`: the core statement keywords, never a name your module defines) and `aubit4gl.format.alignDefine` (line up the types of consecutive one-variable DEFINEs); both checked on the same files.
- **Call hierarchy** (right-click a function > Show Call Hierarchy): who calls it and what it calls, across the workspace.
  **Aubit 4GL: Show Call Graph** draws the whole program's call graph (from `fglcalltree`, a static analysis of the compiled modules) in a
  panel: functions in columns by call depth, `MAIN` highlighted, library calls dashed; click a function to open it.
- **Semantic highlighting**: identifiers are coloured by what they are - parameters, local and module/global variables (module/global marked
  `static`), record members, your functions, built-in functions (`defaultLibrary`) - so a theme can tell them apart.
- **Forms and code together**: the outline of a `.per` lists its fields and screen records; Go to Definition on a field or screen record
  named in the 4GL code (`display x to custname`, `next field custname`) jumps to its line in the form.
- **Run in Web UI** (button in the editor title, or **Aubit 4GL: Run in Web UI**): builds the program and opens it in the browser UI
  - no login - through a private **developer web server** (`node/server-dev.js`; see `docs/web_ui_dev_server.txt`). It is started by the
  extension on free loopback ports with a random per-run secret, runs the program as *you* (no PAM, no setuid), and only answers to
  the editor's signed-in URL. It is deliberately not the production server and refuses to run as one. Opens in VS Code's Simple Browser
  (`aubit4gl.webUiBrowser`: `external` for your own browser). **Aubit 4GL: Stop the Web UI server** (or the status bar item) stops it. Like the debugger it builds every workspace module the program calls into.
- **Rename a form field** (F2 on a field tag in the `.per`, or on a field named in the code): renames it in the form's layout, its
  ATTRIBUTES entry and the screen record lists, and in every module that opens the form - but only in field positions (`NEXT FIELD x`,
  `DISPLAY ... TO x`, `CLEAR x`, `INPUT ... FROM x`, `INFIELD(x)`, `s_rec.x` ...), never a variable that happens to have the same name.
- **Snippets**: `main`, `func`, `report`, `if`, `for`, `foreach`, `case`, `cursor`, `menu`, `input`, ...
- **Build / Build and Run** commands (`aubit 4glpc file -o file.4ae`) in an integrated terminal.

## Other editors
A language server (`lsp/server.js`, LSP over stdio) offers the same analysis to Neovim, Emacs, Helix, Sublime, JetBrains and anything
else with an LSP client: see `lsp/README.md` for the configuration.

## Requirements
The extension runs wherever the **Aubit tree** is (with Remote-SSH it is installed on the remote machine, because it declares itself a
workspace extension), and everything it does is done by tools from that tree. Nothing needs installing on the client but VS Code 1.80+.
Run **Aubit 4GL: Check Setup** to see what was found and what each missing item disables.

| you want | the server needs |
|---|---|
| diagnostics, completion, outline, rename ... | a built Aubit tree: `bin/4glc` and `plugins-<version>/libLEX_NULL.so` (set `aubit4gl.aubitDir` or `$AUBITDIR`) |
| form diagnostics, form preview | `bin/fcompile` |
| call graph | `bin/fglcalltree`, `libLEX_WRITE.so`, `libPACKER_PACKED.so` |
| lint, workspace lint | `bin/fgllint`, `libLEX_WRITE.so`, `libPACKER_PACKED.so` |
| `record like table.*` column types | `libLEX_WRITE.so`, `libPACKER_XML.so` and a reachable database |
| SQL completion, database view | `bin/adbschema` and a reachable database |
| Run SQL | `bin/adbaccess` and a reachable database |
| Build / Run / Debug | `bin/aubit`, `gcc`, and for the debugger **gdb 14 or later** (with Python: its built-in DAP server); optionally `gdbserver` for curses programs |
| Run in Web UI | `node/server-dev.js` with its Node modules (`npm install` in `node/`) and the Angular app built (`npx ng build` in `node/Aubit4GLWebAngular`); Node.js is optional (VS Code's own runtime is used unless `aubit4gl.nodePath` is set) |
| a database | its client environment in `aubit4gl.env`, e.g. `INFORMIXDIR`, `INFORMIXSERVER`, `A4GL_SQLTYPE` (the Informix library directories are added to `LD_LIBRARY_PATH` automatically) |

Without a database everything else still works; without the lint/form/SQL tools only those features are missing. The language server
(`lsp/`) additionally needs Node.js.

## Setup
Set `aubit4gl.aubitDir` to your Aubit tree (the directory containing `bin/aubit`), or export `AUBITDIR`.
`aubit4gl.dbpath` adds directories to the compiler's `DBPATH` (shared GLOBALS files); the checked file's own
directory is always searched first. Needs a compiler with the `NULL` lextype (plugins/libLEX_NULL.so) and `A4GL_ERRFILE` support.
Use `aubit4gl.env` for things like `{"A4GL_SQLTYPE": "esql", "INFORMIXSERVER": "..."}`.
`aubit4gl.checkOn`: `save` (default), `type` (re-check shortly after you stop typing) or `off`.

## Projects: `aubit4gl.json`
By default the modules of a program are found from the calls it makes (`aubit4gl.autoModules`). When a folder holds several programs, or a
program uses modules from several directories, say so once in an `aubit4gl.json` (the nearest one above a file is used; **Aubit 4GL: Create
Project File** asks where to put it - the active file's directory, a directory above it, or the workspace root - and writes a first version from the MAIN modules below that directory; a project file may sit in any sub-directory):

```json
{
  "sets": { "common": ["../shared/*.4gl"] },
  "programs": {
    "payroll": { "main": "pay/main.4gl", "modules": ["pay/*.4gl", "@common", "!pay/old_*.4gl"], "forms": ["pay/forms/*.per"], "args": ["-v"], "env": {"MODE": "test"} },
    "hr":      { "main": "hr/main.4gl",  "modules": ["hr/*.4gl", "../shared/util.4gl"], "output": "bin/hr" }
  }
}
```

* Paths are relative to the file; `..` is fine. Globs: `*`/`?` within a name, `**` across directories, `{a,b}`; `@name` includes a set; `!pattern` removes
  what the patterns before it matched. Omit `modules` to find them from the calls. `forms` lists the `.per` files compiled with the program (Build, Debug and Run in Web UI; the web UI also writes their `.json`). `c` lists C files and objects, `libs` libraries (`"m"`, `"-L../lib"`, `"../lib/libfoo.a"`), `embedForms` forms built into the program (`fcompile -c`). `output`, `cwd`, `args`, `env`, `dbpath` are optional.
  VS Code validates the file against `schemas/aubit4gl.schema.json`, and shows problems (missing main, two modules with one name ...) on it.
* **Build, Run, Debug, Run in Web UI** work on the program the current module belongs to - from any of its modules, not only the main one -
  linking exactly its modules, using its `args`, `env` and `cwd`. A module in several programs asks which one (**Select Program** changes the answer).
* To fill the file in: **Create Project File** (a first version from the MAIN modules it finds), **Add This Module or Form to a Program**,
  **Add This MAIN as a Program**. The file is also usable without VS Code: `4glpc -P payroll` compiles and links the program
  (see `docs/aubit4gl_json.txt` in the Aubit tree).
* **Lint** (on save and **Lint Workspace**) lints each program with its own module set, so cross-module checks are right even when two programs
  have functions with the same name; **Show Call Graph** draws the program. The language server (`lsp/`) lints the same way.

## Develop / install
    npm install
    npm test                  # parser, symbol, grammar and real-compiler tests
    npx @vscode/vsce package  # builds aubit4gl-<version>.vsix
    code --install-extension aubit4gl-<version>.vsix
To try it without installing: open this folder in VS Code and press F5.

### SQL: table and column completion
Inside an SQL statement the extension completes from the database schema:
 * table names after `FROM`, `JOIN`, `UPDATE`, `INSERT INTO`, `DELETE FROM`, and after `like` in a `DEFINE`;
 * the columns of the tables in the statement (aliases and joins understood, several lines, `declare ... cursor for
   select ...`, `INSERT INTO t (...)`, `UPDATE ... SET`), `alias.` / `table.` for one table's columns plus `*`, with the
   column type and `not null` shown; your 4GL variables are offered next to the columns as host variables;
 * derived tables: `from (select a, b as c, t.* from ...) x` - `x.` and unqualified columns offer what the
   subselect exposes (`*` and `t.*` expanded from the schema);
 * DDL: column types after a column name in `CREATE TABLE` / `ALTER TABLE ... ADD|MODIFY`, `NOT NULL`, `DEFAULT`,
   `REFERENCES` ... after the type, tables after `REFERENCES`, `CREATE INDEX .. ON`, `ALTER TABLE`, `DROP TABLE`;
   columns inside `REFERENCES t (`, `CREATE INDEX ... ON t (`, `ALTER TABLE t MODIFY|DROP`, and the columns being
   created inside `PRIMARY KEY (` / `UNIQUE (`; nothing while you type a new name;
 * SQL keywords after a complete operand (`select * from customer |` offers `where`, `order by`, ...);
 * SQL held in a string (`let sql = "select * from |"`, `prepare ... from "..."`) completes as well;
 * hover shows a table's columns or a column's type.
The schema is read with `adbschema -json` (see `docs/adbschema_json.txt`; older builds without `-json` are handled by
parsing the DDL), once per database, cached, and refreshed in the background every 10 minutes or with the command
**Aubit 4GL: Refresh Database Schema**. The database is the one in the file's `DATABASE` statement, else in an
included `GLOBALS` file, else the setting `aubit4gl.database`. It needs the same environment as a real build
(`aubit4gl.env`: `A4GL_SQLTYPE`, `INFORMIXSERVER` ...). `aubit4gl.schemaCompletion` switches it off.

### Grammar-aware completion (what the parser accepts next)
The compiler's own parser knows exactly which tokens may follow the code before the cursor. `4glc` has a hook for
that: with `A4GL_COMPLETE_FILE=<file>` set and input that ends at the cursor, it stops when the parser asks for the
next token and writes the tokens acceptable in that parser state (the same per-state table the lexer uses to decide
keyword or identifier) as JSON lines. The extension cuts the text at the start of the word being typed, compiles it
in place through a hidden `.a4glexpect-*` file (so `GLOBALS` and `DBPATH` resolve) and uses the answer:
 * at the start of a statement only the statement keywords are offered; after `let x =` an expression start;
   after `define x` the data types (`integer`, `record`, `like`, `array` ...); after `open window ... with` `form`;
 * variables and functions are offered only where the grammar has room for an operand;
 * code after the cursor is ignored, so a broken tail of the file does not matter.
If the code *before* the cursor has an error (the parser recovers and the state is no longer reliable, which the hook
reports) or the compiler is too old to have the hook, completion falls back to the static lists described above; the
reason is written to the "Aubit 4GL" output channel. `aubit4gl.grammarCompletion` switches it off.

**Forms (`.per`)** get the same treatment from `fcompile`'s parser: the sections in order (`database`, `screen`, `tables`,
`attributes`, `instructions`), the field kinds after `attributes` (`edit`, `checkbox`, `combobox` ...), and after a field's
source the attributes that are valid there (`upshift`, `required`, `picture`, `default`, `include` ...). Table names
and, after `table.`, column names come from the database schema when the form's `DATABASE` is known.

### `record like table.*` and `like table.column`
The real columns and types come from the compiler itself. Only the compiler, connected to your database, can know
what `like customer.*` means, so the extension asks it: it compiles a **declarations-only copy** of the module
(`DATABASE`, `GLOBALS`, `DEFINE`s and empty function shells - so half-typed code such as `let r.` does not stop
it) with the `WRITE` backend (`A4GL_LEXTYPE=WRITE A4GL_PACKER=XML OVERRIDE_PACKER_OUTPUT=<temp file>`) and reads
the variables, with their resolved types, out of the XML it writes. This happens in the background when a file that
uses `LIKE` is opened or saved (about 30 ms) and is cached; pressing `.` before the first result exists waits up to
5 seconds. An out-of-date result is used while a new one is computed. It needs the same environment as a real
compile (`aubit4gl.env`: `A4GL_SQLTYPE`, `INFORMIXSERVER` ...). Set `aubit4gl.resolveLike` to `false` to switch it off.
The hidden `.a4glresolve-*` skeleton file exists only for the length of that compile.

## Limits of the IntelliSense
It is a fast, forgiving text analysis, not the compiler: it works on code that does not compile yet.
 * `LIKE` columns need a working database connection for the compiler (see above); without one you still get all
   other completions, and the reason is written to the "Aubit 4GL" output channel.
 * Built-in functions have hand-written signatures for the common ones (`arr_curr`, `length`, `mdy`, ...); the
   rest of the runtime's exported names (`std_funcs.c`) complete without a signature.
 * No type checking. Rename and find-references are text based: a variable and a column of the same name in an
   embedded SQL statement are told apart only when the schema is available.
 * Regenerate the keyword/built-in lists after the compiler changes: `npm run gen-grammar` and
   `node scripts/gen-builtins.js`.

## Not done yet
A debugger and type checking.

# Changelog

## Unreleased
- Debugger: works with gdb 14 and with gdb 16 and later (tested with 18.1), where Debug hung before the program started. DECIMAL, MONEY and DATETIME values are read from memory
  instead of by calling the runtime, which made gdb 18 lose the current frame. Module variables are listed in their own scope when gdb provides them.

## 0.5.0
- **`aubit4gl.json` can describe non-4GL parts of a program**: `c` (C sources and objects), `libs` (`m`, `-L../lib`, `../lib/libfoo.a`, `bar.dll`) and `embedForms`
  (forms compiled into the program). Build, Debug, Run in Web UI and `4glpc -P` all use them.

## 0.4.5
- A failed build (Run in Web UI, Debug) now shows why: 4glpc only says "Error compiling", the linker's messages (multiple or undefined functions) are in `<program>.err`; they are now added to the "Aubit 4GL" output, which opens on failure.

## 0.4.4
- **Create Project File in the Explorer**: right-click a folder -> *Aubit 4GL: Create Project File* writes `aubit4gl.json` in that folder (programs below it), no question asked.

## 0.4.3
- **Create Project File asks where**: the directory of the active file, any directory above it, or the workspace root. A sub-directory's file lists only the programs below it
  (e.g. `asql/aubit4gl.json`); files nearest the module win, and all files in the workspace are loaded.

## 0.4.2
- **Forms in `aubit4gl.json`**: a program may list `"forms": ["forms/*.per"]` (globs, sets and exclusions as for modules). Build, Debug and Run in Web UI compile
  them with the program (the web UI also runs `fcompile -json`), and `4glpc -P` does the same. **Add This Module or Form to a Program** takes a `.per` too.

## 0.4.1
- **Add This Module to a Program** and **Add This MAIN as a Program** edit `aubit4gl.json` for you. `4glpc -P program` (new in Aubit, trunk r13196 and later)
  compiles a program straight from the same file.

## 0.4.0
- **Project file `aubit4gl.json`**: programs and the modules that make them (globs, shared sets, exclusions, modules from several directories, a
  module in several programs). Build, Run, Debug, Run in Web UI, lint, workspace lint, the call graph and the language server use the program
  a module belongs to; arguments, environment, cwd and output name come from the file. **Select Program**, **Create Project File** (scaffolds one from the
  MAIN modules), a JSON schema and problem diagnostics for the file itself.

## 0.3.0
- Run in Web UI: runs the program in the Angular web UI on a developer-only server (loopback, secret required); status bar item to stop it.
- Toolbar buttons (run, debug, lint this file, web UI, menu), an overflow menu, a status bar menu and a right-click group; no more Ctrl+Shift+P for everything.
- Lint Workspace shows progress and can be cancelled; Lint This File; a file is linted together with the modules it calls (no false "function not defined").
- Call graph (fglcalltree): shows the active file's program (its call closure) rather than every module in the workspace.
- Debugger: "4GL runtime errors" exception filter, record members and DATETIME/INTERVAL formatted by type, 4GL watch expressions, builds reused when nothing changed, programs in several modules/directories.
- Form preview: drag to move/resize fields, add a field at the cursor, rename a field across the form and the modules that open it.
- Language server (`lsp/`) for other editors; semantic highlighting; call hierarchy; per-code lint settings (`aubit4gl.lintRules`); `LINT EXPECT` quick fix.
- Check Setup command and a Requirements section in the README.
- Compiler: no false DIFFCOMP warning for FLOAT compared with an integer (needs the matching 4glc from trunk).

## 0.2.0
- Debugger: F5 builds with debug info and runs under gdb (>= 14); breakpoints and stepping on `.4gl` lines, 4GL frame names, variables by
  declared type (DATE as a date, DECIMAL/MONEY as a number); optional `gdbserver` terminal mode for curses programs.
- Lint: fgllint findings in the Problems panel (on open and save), workspace lint with cross-module checks and unused-function hints.
- Syntax errors say what the parser expected; grammar-aware completion (keywords valid at the cursor) for `.4gl` and `.per`.
- Quick fixes (define variable, remove unused variable, LINT IGNORE), extract to function, formatter, folding, code lenses.
- Form preview, database view (tables/columns), Run SQL with a results panel.

## 0.1.0
- Highlighting, compiler diagnostics (compiled in place), outline, go to definition, hover, signature help, find references and rename,
  completion of variables / record fields / `like table.*` columns / SQL tables and columns / form fields.

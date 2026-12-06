# VS Code extension: roadmap

Started 2026-10-04. `[x]` = done, `[~]` = in progress, `[ ]` = not started. Everything is uncommitted in the SVN working copy.

## In flight
(nothing)

## Done
- [x] **Project file aubit4gl.json** (programs and their modules; build/run/debug/web UI/lint/call graph/LSP use it) (2026-10-07). `forms` (compiled with the program) added 2026-10-07. Not yet: a status-bar item with the current program, a code lens on MAIN per program.
- [x] **Form preview: drag to move/resize fields**, writing the layout text back (src/formlayout.js; verified in a real browser) (2026-10-04).
- [x] **Lint a file together with the modules it calls into** (fgllint reported FUNCNOTDEF for every function defined in another module) and a **create-stub quick fix** for FUNCNOTDEF (2026-10-04).
- [x] **Call graph** of the whole program from fglcalltree (now in the default build), drawn as clickable SVG (2026-10-04).
- [x] **Debugger: "4GL runtime errors" exception filter** (function breakpoint on A4GL_exitwith, top frame trimmed to the 4GL statement) (2026-10-04).
- [x] **docs/fgllint_codes.txt**: 114 lint codes with severity and trigger, LINT IGNORE/EXPECT scope verified (2026-10-04). Quick fixes now use LINT EXPECT and the lintRules setting instead of LINT IGNORE.
- [x] **Debug builds are reused when nothing changed** (fingerprint of the modules, their GLOBALS files, the compiler and the settings) (2026-10-04).
- [x] **Programs in several modules/folders**: Debug and Run in Web UI build the modules the program calls into (src/closure.js, `aubit4gl.autoModules`) (2026-10-04).
- [x] **Formatter options: keyword case, DEFINE alignment** (2026-10-04); checked on 117 repo files (idempotent, compile-neutral).
- [x] **LSP: call hierarchy, workspace/didChangeConfiguration** (2026-10-04).
- [x] **Per-code lint settings** (`aubit4gl.lintRules`) (2026-10-04).
- [x] **Browse rows from the database view and SQL history** (2026-10-04).
- [x] **Debugger: members of RECORD variables formatted by their declared types** (incl. nested records), via src/enrich.js (2026-10-04).
- [x] **Debugger: stepping off the last statement lands on `end main` / `end function`** (2026-10-04; lex_esqlc/compile_c.c attributes the epilogue to the END line).
- [x] **Rename a form field across the .per and the modules that open it** (2026-10-04).
- [x] **Run in Web UI** (2026-10-04): node/server-dev.js (separate developer server: secret required, loopback-only, runs programs as the user, registry file), Angular auto sign-in, extension command + status bar, tests (dev-server-test.js with a real browser, webui.test.js, mocked command test). The production server is untouched.
- [x] **Check Setup command, Requirements section in the README, extensionKind workspace** (2026-10-04); 27 more built-ins documented from the source.
- [x] configure regenerated (r13142).
- [x] **Language server** (2026-10-04): `lsp/server.js` (LSP over stdio) with diagnostics, completion, hover, signature help, definition, references, rename, symbols, folding, formatting, semantic tokens, quick fixes; configs for Neovim, Emacs, Helix, Sublime in lsp/README.md. Tested with a JSON-RPC client.
- [x] **Semantic highlighting** (2026-10-04).
- [x] **Call hierarchy** (2026-10-04): incoming/outgoing calls across the workspace.
- [x] **Debugger: DATETIME/INTERVAL, 4GL watch expressions** (2026-10-04). Stepping into runtime library code needs nothing: gdb already skips code without line info.
- [x] **Formatter** (2026-10-04): block re-indent, document and range; 218 repo files idempotent and compile-neutral.
- [x] **Extract to function** (2026-10-04) and 12 more documented built-ins.
- [x] **Unused functions** (2026-10-04): Lint Workspace hints at functions nothing in the workspace calls (FUNCNOTUSED).
- [x] **Run SQL** (2026-10-04): selection / statement / quoted string at the cursor via adbaccess, results in a panel, confirmation for writes.
- [x] **Folding ranges and code lenses** (2026-10-04): block folding; Run/Debug lenses on MAIN; reference counts on functions.
- [x] **Database view** (2026-10-04): Explorer tree of tables/views/columns with insert name, copy CREATE TABLE, insert `define t record like t.*`.
- [x] **Debugger variable formatting** (2026-10-04): the declared 4GL type (from the DEFINE) is shown on hover; DATE shown as a date, DECIMAL/MONEY as a number
      (the proxy calls A4GL_dec_to_str in the debuggee through a gdb `evaluate`).
- [x] **Form preview** (2026-10-04): webview beside the editor, live, from `fcompile -json`; click a field to jump to its ATTRIBUTES line. Not rendered yet:
      tables/screen records as grids, multiple screens/pages, graphics characters, colours.
- [x] **Better syntax error messages** (2026-10-04): `syntax error (x) - expected: ...` from the parser state (opt-in A4GL_EXPECTED_TOKENS=Y, set by the extension).
- [x] **Quick fixes** (2026-10-04): define undefined variable (type guessed), remove unused variable, LINT EXPECT <code> (not LINT IGNORE: it is global), hide a code in settings. Not done: create a
      stub for an undefined function (not a compile error - it is found at link time), add a missing `end if` (the expected-token list could drive it).
- [x] Clean `svn export` build verified (r13125): builds; found libLEX_NULL.so missing from the default make (stale committed `configure` does not
      list LEX_NULL; lib/Makefile now makes 4glc depend on libLEX_NULL and libLEX_WRITE).
- [x] **Real VS Code test run** (2026-10-04): `npm run test:vscode` (xvfb-run + @vscode/test-electron, VS Code 1.140 downloaded to .vscode-test/) -
      10 in-editor tests: activation, outline, completion, hover, definition, references, rename, compiler diagnostics, fgllint diagnostics,
      and a real debug session stopping on a .4gl breakpoint. It found a real bug (lint only ran on save, and VS Code sends no save event for an
      unchanged file): lint now also runs when a file is opened.
- [x] **fgllint in the default build** (2026-10-04): compilers/4glc/Makefile `ALL += ${ROOT}/bin/4glc ${ROOT}/bin/fgllint`. Verified by relinking
      in the working tree only; NOT verified from a clean `svn export` or a top-level `make`.
- [x] **Debugger** (2026-10-04): F5 / "Aubit 4GL: Debug Program" builds with `4glpc -g` + INCLINES=yes and runs under gdb's built-in DAP
      server (gdb >= 14) behind src/dap-proxy.js. Breakpoints and stepping on .4gl lines, call stack (MAIN / function names), variables
      without compiler internals, CHAR padding trimmed. The proxy also fixes gdb's start-up race (the program ran to completion before
      breakpoints arrived) by stopping at MAIN and resuming after configurationDone. Two compiler fixes were needed:
      (1) `print_global_variable_init` leaked suppress_lines so INCLINES never emitted anything for programs without GLOBALS;
      (2) multi-line generated declarations sat under one `#line`, so their later lines were numbered N+1, N+2... and a breakpoint on
      line 13 landed in the function prologue - the final merge in lex_esqlc/compile_c.c now repeats the `#line` before continuation lines.
- [x] Highlighting, diagnostics (compiled in place, NULL lextype), outline, go to definition, hover, signature help
- [x] Completion: variables, record fields, `like table.*` columns from the compiler, SQL tables/columns, derived tables, DDL
- [x] Find references, rename (incl. variables declared in GLOBALS files), form field completion
- [x] Grammar-aware completion from the parser state (4glc and fcompile hooks, A4GL_COMPLETE_FILE)
- [x] fgllint diagnostics on save + "Lint Workspace" command
- [x] adbschema -json and complete type names (nested collections)
- [x] `#line` generation fixed (INCLINES was silently disabled when a program had no GLOBALS)

## Debugger follow-ups
- [ ] Format NULL values and the elements of arrays by their declared types (record members are done).
- [ ] 4GL function calls in watch expressions (`length(name)`), which gdb cannot evaluate: call the runtime's C functions through the proxy.
- [ ] Runtime-error stops: show the error text/status in the exception widget; also stop on SQL errors (they do not go through A4GL_exitwith); log points work already (gdb).
- [ ] Windows/macOS: gdb DAP availability; lldb-dap as an alternative adapter.

## Next (suggested order)
- [ ] **Web UI follow-ups**: show the program's stdout/stderr in an output channel; restart the program from the editor; debug the web-UI program (attach gdb to the spawned process); keep server-dev.js in step with server-angular.js (it is a copy).
- [ ] **Form designer, part 3**: delete fields, add/move labels and lines, edit attributes in the preview (move, resize and add field are done).
- [ ] **Database tools, part 4**: SQL validation by preparing the statement (needs a PREPARE-only mode in adbaccess); paging in the row browser.
- [ ] **Editor features, part 3**: format on type; SQL keyword case inside embedded SQL.
- [ ] **More lint**: link each code in the Problems panel to docs/fgllint_codes.txt (needs a URL once the docs are published).
- [ ] **Refactors, part 2**: inline variable; extract with records/arrays (by module variable).
- [ ] **Built-in docs**: about 70 of the ~150 runtime functions are documented from their source; the rest are GUI/UI-plug-in, 4Js-compatibility stubs or internal. Unverified candidates: split_on_delimiter, function_in_library, read_pipe, fgl_compare, time, fgl_getkey_wait, get_curr_width/height.
- [ ] **LSP, part 3**: code lenses, workspace-wide GLOBALS rename and form-field rename, publish `aubit4gl-lsp` to npm.
- [ ] **Publish**: Marketplace and Open VSX, with CI.

## Known issues
- [x] runner.test.js "a missing GLOBALS file..." was environment-dependent: with INFORMIXDIR/INFORMIXSERVER set, `database test1` makes the
      compiler try the ESQL plugin, which fails to load libifsql.so ("Cannot open DLL", no line number) before the GLOBALS error. The test
      no longer uses a DATABASE line. Cause of the DLL error: libifsql.so is in $INFORMIXDIR/lib/esql, which was not on LD_LIBRARY_PATH; aubitEnv now adds $INFORMIXDIR/lib and lib/esql automatically.
- [x] configure regenerated and committed (autoconf 2.71, one-line diff: LEX_NULL in the default plug-in list).

# Aubit 4GL language server

The same analysis as the VS Code extension, for any editor that speaks the Language Server Protocol.

```
cd vscode/aubit4gl && npm install        # once
node lsp/server.js --stdio               # or: npx aubit4gl-lsp --stdio   (bin: aubit4gl-lsp)
```

It needs a built Aubit tree for diagnostics, `like table.*` columns, grammar-aware completion and linting (`bin/4glc`, `bin/fgllint`,
`bin/adbschema`); everything else (symbols, folding, formatting, rename, hover, semantic tokens ...) works on the source alone.

## Options

Passed as LSP `initializationOptions`:

| option | meaning |
|---|---|
| `aubitDir` | the Aubit tree (default `$AUBITDIR`) |
| `env` | extra environment for the compiler tools, e.g. `{"A4GL_SQLTYPE": "esql", "INFORMIXSERVER": "ol_x"}` |
| `dbpath` | extra directories searched for GLOBALS files and forms |
| `database` | database for SQL completion when the file has no `DATABASE` statement |
| `lint` | run fgllint (default `true`) |
| `checkOnType` | recompile while typing (default: on open and save only) |
| `grammarCompletion` | ask the parser which keywords are valid at the cursor (default `true`) |

## Editors

**Neovim** (0.11+):
```lua
vim.lsp.config('aubit4gl', {
  cmd = { 'node', '/path/to/vscode/aubit4gl/lsp/server.js', '--stdio' },
  filetypes = { '4gl' },
  root_markers = { '.git', 'Makefile' },
  init_options = { aubitDir = '/path/to/aubit4gl' },
})
vim.lsp.enable('aubit4gl')
vim.filetype.add({ extension = { ['4gl'] = '4gl' } })
```

**Emacs** (eglot):
```elisp
(add-to-list 'auto-mode-alist '("\\.4gl\\'" . prog-mode))
(add-to-list 'eglot-server-programs
  '(prog-mode . ("node" "/path/to/vscode/aubit4gl/lsp/server.js" "--stdio"
                 :initializationOptions (:aubitDir "/path/to/aubit4gl"))))
```
(restrict the entry to your 4GL mode if you have one.)

**Helix** (`languages.toml`):
```toml
[language-server.aubit4gl]
command = "node"
args = ["/path/to/vscode/aubit4gl/lsp/server.js", "--stdio"]
config = { aubitDir = "/path/to/aubit4gl" }

[[language]]
name = "4gl"
scope = "source.4gl"
file-types = ["4gl"]
language-servers = ["aubit4gl"]
```
(Helix passes `config` as initialization options.)

**Sublime Text** (LSP package): add a client with `command: ["node", ".../server.js", "--stdio"]`, `selector: "source.4gl"`,
`initializationOptions: {"aubitDir": "..."}`.

## Differences from the VS Code extension

The language server provides call hierarchy; it has no debugger, form preview, database view, Run SQL, extract-to-function or code lenses (those are editor UI),
and renaming a variable declared in a GLOBALS file is refused (use the VS Code extension, which edits every including module).

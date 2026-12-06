// Drives the language server over stdio like an editor would (vscode-jsonrpc as the client).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const rpc = require('vscode-jsonrpc/node');
const { pathToFileURL } = require('url');

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const hasNullLex = dir => { try { return fs.readdirSync(dir).some(d => /^plugins-/.test(d) && fs.existsSync(path.join(dir, d, 'libLEX_NULL.so'))); } catch (e) { return false; } };
const haveCompiler = fs.existsSync(path.join(AUBITDIR, 'bin', '4glc')) && hasNullLex(AUBITDIR);

async function withServer(files, fn, initOptions = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-lsp-'));
    for (const [n, t] of Object.entries(files)) fs.writeFileSync(path.join(root, n), t);
    const proc = spawn(process.execPath, [path.join(__dirname, '..', 'lsp', 'server.js'), '--stdio'], { stdio: ['pipe', 'pipe', 'inherit'] });
    const conn = rpc.createMessageConnection(new rpc.StreamMessageReader(proc.stdout), new rpc.StreamMessageWriter(proc.stdin));
    const diagnostics = new Map();
    const waiters = [];
    conn.onNotification('textDocument/publishDiagnostics', p => { diagnostics.set(p.uri, p.diagnostics); waiters.slice().forEach(w => w()); });
    conn.onNotification('window/logMessage', () => {});
    conn.onError(() => {});                                  // writes racing the shutdown of the server are not interesting
    proc.stdin.on('error', () => {});
    conn.onRequest('client/registerCapability', () => {});
    conn.onRequest('workspace/configuration', () => []);
    conn.listen();
    const rootUri = pathToFileURL(root).toString();
    const init = await conn.sendRequest('initialize', { processId: process.pid, rootUri, workspaceFolders: [{ uri: rootUri, name: 'w' }], capabilities: {}, initializationOptions: { aubitDir: AUBITDIR, lint: true, ...initOptions } });
    conn.sendNotification('initialized', {}).catch(() => {});
    const uriOf = n => pathToFileURL(path.join(root, n)).toString();
    const open = n => conn.sendNotification('textDocument/didOpen', { textDocument: { uri: uriOf(n), languageId: 'aubit4gl', version: 1, text: fs.readFileSync(path.join(root, n), 'utf8') } }).catch(() => {});
    const waitDiag = (n, pred, ms = 30000) => new Promise((res, rej) => {
        const t0 = setTimeout(() => rej(new Error('no diagnostics: ' + JSON.stringify(diagnostics.get(uriOf(n))))), ms);
        const check = () => { const d = diagnostics.get(uriOf(n)); if (d && pred(d)) { clearTimeout(t0); res(d); } };
        waiters.push(check); check();
    });
    try { return await fn({ conn, init, root, uriOf, open, waitDiag }); }
    finally { try { conn.dispose(); } catch (e) { /* closing */ } proc.kill('SIGKILL'); fs.rmSync(root, { recursive: true, force: true }); }
}

const A = ['main', '  define total integer', '  define r record', '    qty integer', '  end record', '  let total = 1', '  call show(total)', 'end main', '',
    'function show(p)', '  define p integer', '  display p', 'end function', ''].join('\n');
const B = ['function other()', '  call show(2)', 'end function', ''].join('\n');
const pos = (line, character) => ({ line, character });

test('initialize advertises the features', async () => {
    await withServer({ 'a.4gl': A }, async ({ init }) => {
        const c = init.capabilities;
        for (const k of ['completionProvider', 'hoverProvider', 'definitionProvider', 'referencesProvider', 'renameProvider', 'documentSymbolProvider', 'foldingRangeProvider', 'documentFormattingProvider', 'semanticTokensProvider', 'codeActionProvider', 'workspaceSymbolProvider', 'signatureHelpProvider']) assert.ok(c[k], k);
        assert.deepStrictEqual(c.completionProvider.triggerCharacters, ['.', '"']);
    });
});

test('symbols, folding, hover, definition, references, rename, completion, signature help', async () => {
    await withServer({ 'a.4gl': A, 'b.4gl': B }, async ({ conn, open, uriOf }) => {
        open('a.4gl');
        const td = { uri: uriOf('a.4gl') };
        const syms = await conn.sendRequest('textDocument/documentSymbol', { textDocument: td });
        assert.deepStrictEqual(syms.map(s => s.name), ['main', 'show(p)']);
        const folds = await conn.sendRequest('textDocument/foldingRange', { textDocument: td });
        assert.deepStrictEqual(folds.map(f => [f.startLine, f.endLine]).sort((a, b) => a[0] - b[0]), [[0, 7], [2, 4], [9, 12]]);
        const hover = await conn.sendRequest('textDocument/hover', { textDocument: td, position: pos(5, 7) });
        assert.match(hover.contents.value, /total integer/);
        const def = await conn.sendRequest('textDocument/definition', { textDocument: td, position: pos(6, 9) });
        assert.deepStrictEqual([def[0].uri, def[0].range.start.line], [uriOf('a.4gl'), 9]);
        const refs = await conn.sendRequest('textDocument/references', { textDocument: td, position: pos(6, 9), context: { includeDeclaration: true } });
        assert.deepStrictEqual(refs.map(r => path.basename(r.uri) + ':' + r.range.start.line).sort(), ['a.4gl:6', 'a.4gl:9', 'b.4gl:1']);
        const prep = await conn.sendRequest('textDocument/prepareRename', { textDocument: td, position: pos(6, 9) });
        assert.strictEqual(prep.placeholder, 'show');
        const edit = await conn.sendRequest('textDocument/rename', { textDocument: td, position: pos(6, 9), newName: 'display_it' });
        assert.deepStrictEqual(Object.keys(edit.changes).map(u => path.basename(u)).sort(), ['a.4gl', 'b.4gl']);
        await assert.rejects(conn.sendRequest('textDocument/rename', { textDocument: td, position: pos(6, 9), newName: 'end' }), /reserved/);
        const comp = await conn.sendRequest('textDocument/completion', { textDocument: td, position: pos(5, 13) });
        const labels = (comp.items || comp).map(i => i.label);
        assert.ok(labels.includes('total') && labels.includes('show'), labels.slice(0, 10).join());
        const rec = await conn.sendRequest('textDocument/completion', { textDocument: { uri: uriOf('a.4gl') }, position: pos(5, 7) });
        assert.ok(Array.isArray(rec.items || rec));
        const sig = await conn.sendRequest('textDocument/signatureHelp', { textDocument: td, position: pos(6, 13) });
        assert.match(sig.signatures[0].label, /^show\(p integer\)$/);
        const ws = await conn.sendRequest('workspace/symbol', { query: 'oth' });
        assert.deepStrictEqual(ws.map(s => s.name), ['other']);
    });
});

test('lint covers the modules a file calls into: no false FUNCNOTDEF for a function defined elsewhere', { skip: !haveCompiler && 'needs a built 4glc' }, async () => {
    const a = 'main\n  define unused integer\n  call other_module_fn()\n  call truly_missing()\nend main\n';
    const b = 'function other_module_fn()\nend function\n';
    await withServer({ 'a.4gl': a, 'b.4gl': b }, async ({ open, waitDiag }) => {
        open('a.4gl');
        const d = await waitDiag('a.4gl', ds => ds.some(x => x.source === 'fgllint'));
        const notdef = d.filter(x => x.code === 'FUNCNOTDEF');
        assert.strictEqual(notdef.length, 1, JSON.stringify(notdef));
        assert.match(notdef[0].message, /truly_missing/);
    });
});

test('call hierarchy', async () => {
    await withServer({ 'a.4gl': A, 'b.4gl': B }, async ({ conn, open, uriOf }) => {
        open('a.4gl');
        const items = await conn.sendRequest('textDocument/prepareCallHierarchy', { textDocument: { uri: uriOf('a.4gl') }, position: pos(6, 9) });
        assert.strictEqual(items[0].name, 'show');
        const inc = await conn.sendRequest('callHierarchy/incomingCalls', { item: items[0] });
        assert.deepStrictEqual(inc.map(c => c.from.name).sort(), ['main', 'other']);
        const main = await conn.sendRequest('textDocument/prepareCallHierarchy', { textDocument: { uri: uriOf('a.4gl') }, position: pos(9, 11) });
        const out = await conn.sendRequest('callHierarchy/outgoingCalls', { item: main[0] });
        assert.deepStrictEqual(out, [], 'show calls nothing');
    });
});

test('formatting and semantic tokens and quick fixes', async () => {
    const src = 'main\ndefine n integer\nlet n = 1\nlet m = 2\nend main\n';
    await withServer({ 'f.4gl': src }, async ({ conn, open, uriOf }) => {
        open('f.4gl');
        const td = { uri: uriOf('f.4gl') };
        const edits = await conn.sendRequest('textDocument/formatting', { textDocument: td, options: { tabSize: 2, insertSpaces: true } });
        assert.strictEqual(edits[0].newText, 'main\n  define n integer\n  let n = 1\n  let m = 2\nend main\n');
        const toks = await conn.sendRequest('textDocument/semanticTokens/full', { textDocument: td });
        assert.ok(toks.data.length >= 5 * 2, 'two tokens for n');
        const fixes = await conn.sendRequest('textDocument/codeAction', { textDocument: td, range: { start: pos(3, 0), end: pos(3, 3) }, context: { diagnostics: [{ range: { start: pos(3, 0), end: pos(3, 10) }, message: "'m' does not represent a defined variable", source: 'aubit4gl' }] } });
        assert.ok(fixes.some(f => f.title === "Define 'm' as integer"), fixes.map(f => f.title).join());
        const fx = fixes.find(f => f.title === "Define 'm' as integer");
        assert.strictEqual(fx.edit.changes[td.uri][0].newText, 'define m integer\n', 'indentation follows the existing DEFINE');
    });
});

test('diagnostics from the real compiler and fgllint', { skip: !haveCompiler && 'needs a built 4glc' }, async () => {
    const bad = 'main\n  define x integer\n  define unused integer\n  let x = ) 3\nend main\n';
    await withServer({ 'bad.4gl': bad }, async ({ open, waitDiag }) => {
        open('bad.4gl');
        const d = await waitDiag('bad.4gl', ds => ds.some(x => x.source === 'aubit4gl'));
        assert.ok(d.some(x => x.severity === 1 && x.range.start.line >= 1));
    });
    const lintable = 'main\n  define name char(10)\n  display name\nend main\n';
    const haveLint = fs.existsSync(path.join(AUBITDIR, 'bin', 'fgllint'));
    if (haveLint) await withServer({ 'l.4gl': lintable }, async ({ open, waitDiag }) => {
        open('l.4gl');
        const d = await waitDiag('l.4gl', ds => ds.some(x => x.source === 'fgllint'));
        assert.ok(d.some(x => x.code === 'VARUSED'));
    });
});

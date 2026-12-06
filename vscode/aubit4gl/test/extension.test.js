// Loads extension.js against a small mock of the VS Code API and drives the registered providers, to catch
// wiring mistakes (typos, wrong argument shapes) that the pure-logic tests cannot see. It is NOT a
// substitute for trying the extension in VS Code.
const test = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');
const fs = require('fs');
const os = require('os');
const path = require('path');

function makeVscode(state) {
    class Position { constructor(line, character) { this.line = line; this.character = character; } }
    class Range { constructor(a, b, c, d) { this.start = b === undefined ? a.start : new Position(a, b); this.end = c === undefined ? a.end : new Position(c, d); } }
    class Uri { constructor(f) { this.fsPath = f; this.scheme = 'file'; } static file(f) { return new Uri(f); } static parse(u) { const x = new Uri(u); x.scheme = 'http'; x.raw = u; return x; } toString() { return 'file://' + this.fsPath; } }
    class Location { constructor(uri, pos) { this.uri = uri; this.range = pos; } }
    class MarkdownString { constructor(v) { this.value = v || ''; } appendCodeblock(c) { this.value += c; return this; } appendText(t) { this.value += t; return this; } }
    class SnippetString { constructor(v) { this.value = v; } }
    class CompletionItem { constructor(label, kind) { this.label = label; this.kind = kind; } }
    class ParameterInformation { constructor(label) { this.label = label; } }
    class SignatureInformation { constructor(label, doc) { this.label = label; this.documentation = doc; } }
    class SignatureHelp {}
    class Hover { constructor(c) { this.contents = c; } }
    class DocumentSymbol { constructor(name, detail, kind, range, sel) { Object.assign(this, { name, detail, kind, range, sel }); } }
    class SymbolInformation { constructor(name, kind, container, loc) { Object.assign(this, { name, kind, container, loc }); } }
    class WorkspaceEdit { constructor() { this.edits = []; } replace(uri, range, text) { this.edits.push({ uri, range, text }); } insert(uri, pos, text) { this.edits.push({ uri, pos, text }); } }
    class TextEdit { static replace(range, text) { return { range, newText: text }; } }
    class CallHierarchyItem { constructor(kind, name, detail, uri, range, sel) { Object.assign(this, { kind, name, detail, uri, range, selectionRange: sel }); } }
    class CallHierarchyIncomingCall { constructor(from, ranges) { this.from = from; this.fromRanges = ranges; } }
    class CallHierarchyOutgoingCall { constructor(to, ranges) { this.to = to; this.fromRanges = ranges; } }
    class SemanticTokensLegend { constructor(types, mods) { this.types = types; this.mods = mods; } }
    class SemanticTokensBuilder { constructor() { this.data = []; } push(...a) { this.data.push(a); } build() { return { data: this.data }; } }
    class FoldingRange { constructor(start, end, kind) { Object.assign(this, { start, end, kind }); } }
    class CodeLens { constructor(range, command) { this.range = range; this.command = command; } }
    class CodeAction { constructor(title, kind) { this.title = title; this.kind = kind; } }
    class Diagnostic { constructor(range, message, severity) { Object.assign(this, { range, message, severity }); } }
    const providers = {};
    const reg = kind => (sel, impl, ...triggers) => { providers[kind] = { impl, triggers }; return { dispose() {} }; };
    return {
        providers, Position, Range, Uri, Location, MarkdownString, SnippetString, CompletionItem, ParameterInformation, SignatureInformation, SignatureHelp, Hover,
        DocumentSymbol, SymbolInformation, Diagnostic, WorkspaceEdit, CodeAction, FoldingRange, CodeLens, TextEdit, SemanticTokensLegend, SemanticTokensBuilder, CallHierarchyItem, CallHierarchyIncomingCall, CallHierarchyOutgoingCall, FoldingRangeKind: { Comment: 1 }, CodeActionKind: { QuickFix: 'quickfix', RefactorExtract: 'refactor.extract' },
        DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 }, DiagnosticTag: { Unnecessary: 1 },
        CompletionItemKind: { Variable: 5, Field: 4, Function: 2, Keyword: 13, Constant: 20, TypeParameter: 24, File: 16, Struct: 21 },
        SymbolKind: { Function: 11, Event: 23, Module: 1 },
        languages: {
            createDiagnosticCollection: (name) => { const m = new Map(); state.collections = state.collections || {}; state.collections[name] = m; return { set: (u, d) => m.set(u.toString(), d), delete: u => m.delete(u.toString()), clear: () => m.clear(), dispose() {} }; },
            registerCompletionItemProvider: (sel, impl, ...t) => reg(sel === 'aubit4gl-form' ? 'formCompletion' : 'completion')(sel, impl, ...t), registerSignatureHelpProvider: reg('signature'),
            registerDefinitionProvider: reg('definition'), registerHoverProvider: reg('hover'),
            registerDocumentSymbolProvider: (sel, impl) => reg(sel === 'aubit4gl-form' ? 'formSymbols' : 'documentSymbol')(sel, impl), registerReferenceProvider: reg('references'), registerCodeActionsProvider: reg('codeActions'), registerFoldingRangeProvider: reg('folding'), registerDocumentSemanticTokensProvider: reg('semantic'), registerCallHierarchyProvider: reg('callHierarchy'), registerDocumentFormattingEditProvider: reg('format'), registerDocumentRangeFormattingEditProvider: reg('formatRange'), registerCodeLensProvider: reg('codeLens'), registerRenameProvider: (sel, impl) => reg(sel === 'aubit4gl-form' ? 'formRename' : 'rename')(sel, impl), registerWorkspaceSymbolProvider: reg('workspaceSymbol'),
        },
        window: { createStatusBarItem: () => ({ show() {}, hide() {}, dispose() {} }), withProgress: async (o, f) => f(), createTreeView: (id, o) => ({ id, o, dispose() {} }), onDidChangeActiveTextEditor: () => ({ dispose() {} }), visibleTextEditors: [], showTextDocument() {}, createWebviewPanel: (type, title, col, opts) => { const w = { type, title, webview: { html: '', onDidReceiveMessage(fn) { this._receive = fn; return { dispose() {} }; } }, onDidDispose: () => ({ dispose() {} }) }; state.panels = (state.panels || []).concat(w); return w; }, createOutputChannel: () => ({ appendLine() {}, show() {}, dispose() {} }), terminals: [], createTerminal: () => ({ show() {}, sendText() {} }), get activeTextEditor() { return state.active || null; }, showInformationMessage() {}, showWarningMessage: async (...a) => { (state.warnings = state.warnings || []).push(a[0]); return state.confirm; }, showErrorMessage() {}, showInputBox: async () => state.input, showQuickPick: async items => (state.pick ? items.find(i => i.label.includes(state.pick)) : undefined) },
        commands: { executeCommand: async (...a) => { (state.executed = state.executed || []).push(a); }, registerCommand: (name, fn) => { state.commands = state.commands || {}; state.commands[name] = fn; return { dispose() {} }; } },
        ViewColumn: { Beside: -2 }, StatusBarAlignment: { Left: 1 }, ProgressLocation: { Notification: 15 },
        TreeItem: class { constructor(label, state) { this.label = label; this.collapsibleState = state; } },
        TreeItemCollapsibleState: { None: 0, Collapsed: 1 },
        ThemeIcon: class { constructor(id) { this.id = id; } },
        EventEmitter: class { constructor() { this.event = () => ({ dispose() {} }); } fire() {} dispose() {} },
        env: { clipboard: { writeText: async t => { state.clipboard = t; } }, asExternalUri: async u => u, openExternal: async u => { state.external = u; return true; } },
        debug: { startDebugging: async () => true, registerDebugConfigurationProvider: (t, impl) => { providers.debugConfig = { type: t, impl }; return { dispose() {} }; },
            registerDebugAdapterDescriptorFactory: (t, impl) => { providers.debugAdapter = { type: t, impl }; return { dispose() {} }; } },
        DebugAdapterExecutable: class { constructor(command, args, options) { Object.assign(this, { command, args, options }); } },
        workspace: {
            applyEdit: async e => { state.applied = e; return true; },
            openTextDocument: async u => state.docs.find(d => d.uri.toString() === u.toString()),
            textDocuments: state.docs,
            findFiles: async () => state.docs.map(d => d.uri),
            asRelativePath: p => String(p),
            get workspaceFolders() { return state.folders; },
            getConfiguration: () => ({ get: (k) => (k === 'lint' ? (state.lint || 'off') : k === 'dbpath' ? state.dbpath || [] : k === 'checkOn' ? 'off' : k === 'grammarCompletion' ? !!state.grammar : undefined) }),
            onDidOpenTextDocument: () => ({ dispose() {} }), onDidSaveTextDocument: () => ({ dispose() {} }), onDidChangeTextDocument: () => ({ dispose() {} }),
            onDidCloseTextDocument: () => ({ dispose() {} }),
        },
    };
}

function doc(file, text) {
    const lines = text.split('\n');
    return { uri: { fsPath: file, scheme: 'file', toString: () => 'file://' + file }, languageId: 'aubit4gl', lineCount: lines.length,
        getText: () => text, lineAt: n => ({ text: lines[n], range: { start: { line: n, character: 0 }, end: { line: n, character: lines[n].length } } }) };
}

test('providers are registered and answer through the mocked VS Code API', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-ext-'));
    try {
        fs.mkdirSync(path.join(root, 'common'));
        fs.writeFileSync(path.join(root, 'common', 'g.4gl'), 'globals\ndefine g_flag char(1)\nend globals\n');
        const mainText = [
            'globals "common/g.4gl"',                         // 0
            'function total(a, b)',                           // 1
            'define a integer, b integer',                    // 2
            'define r record',                                // 3
            '  qty integer,',                                 // 4
            '  note char(10)',                                // 5
            'end record',                                     // 6
            '  let r.qty = a + b',                            // 7
            '  display g_flag',                               // 8
            '  call total(1, 2)',                             // 9
            'end function', ''].join('\n');
        const state = { docs: [], dbpath: [] };
        const file = path.join(root, 'main.4gl');
        fs.writeFileSync(file, mainText);
        const d = doc(file, mainText);
        state.docs.push(d);
        const vs = makeVscode(state);
        const orig = Module._load;
        Module._load = function (request, ...rest) { return request === 'vscode' ? vs : orig.call(this, request, ...rest); };
        let ext;
        try { ext = require('../extension.js'); } finally { Module._load = orig; }
        const ctx = { subscriptions: [] };
        ext.activate(ctx);
        for (const k of ['completion', 'signature', 'definition', 'hover', 'documentSymbol', 'workspaceSymbol']) assert.ok(vs.providers[k], k + ' provider registered');
        assert.deepStrictEqual(vs.providers.completion.triggers, ['.']);
        assert.deepStrictEqual(vs.providers.signature.triggers, ['(', ',']);

        // completion: record fields after the dot
        let items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(7, 8));
        assert.deepStrictEqual(items.map(i => i.label).sort(), ['note', 'qty']);
        // completion: variables incl. GLOBALS-file variable and snippet for the function
        items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(8, 9));
        const byLabel = Object.fromEntries(items.map(i => [i.label, i]));
        assert.ok(byLabel.g_flag && byLabel.r && byLabel.a, 'locals, params and GLOBALS-file variables');
        assert.ok(byLabel.total.insertText instanceof vs.SnippetString);
        assert.strictEqual(byLabel.total.insertText.value, 'total(${1:a}, ${2:b})');
        assert.match(byLabel.g_flag.detail, /global char\(1\)/);

        // signature help inside call total(1, |2)
        const sig = await vs.providers.signature.impl.provideSignatureHelp(d, new vs.Position(9, 16));
        assert.strictEqual(sig.signatures[0].label, 'total(a integer, b integer)');
        assert.strictEqual(sig.activeParameter, 1);

        // hover on a, definition of g_flag (in the other file), definition of the function
        const hover = await vs.providers.hover.impl.provideHover(d, new vs.Position(7, 15));
        assert.match(hover.contents.value, /a integer/);
        const defGlobal = await vs.providers.definition.impl.provideDefinition(d, new vs.Position(8, 12));
        assert.ok(defGlobal.uri.fsPath.endsWith(path.join('common', 'g.4gl')));
        assert.strictEqual(defGlobal.range.line, 1);
        const defFn = await vs.providers.definition.impl.provideDefinition(d, new vs.Position(9, 9));
        assert.strictEqual(defFn[0].range.line, 1);
        assert.deepStrictEqual(await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(0, 12)), [], 'no completion inside a string');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

// ---- LIKE records: completion through the extension with a fake (instant / slow / failing) resolver
const { extractVariables } = require('../src/writexml');
function loadExtension(state) {
    const vs = makeVscode(state);
    const orig = Module._load;
    Module._load = function (request, ...rest) { return request === 'vscode' ? vs : orig.call(this, request, ...rest); };
    let ext;
    try { delete require.cache[require.resolve('../extension.js')]; ext = require('../extension.js'); } finally { Module._load = orig; }
    state.store = state.store || new Map();
    ext.activate({ subscriptions: [], workspaceState: { get: (k) => state.store.get(k), update: (k, v) => { state.store.set(k, v); } } });
    return { vs, ext };
}
const LIKE_SRC = ['database test1', 'function show()', 'define r record like customer.*', 'define one like customer.fname', '  let r.', '  let r.fname = one', 'end function', ''].join('\n');
const RESOLVED = {
    module: [], imported: [], functions: {
        show: [
            { name: 'r', type: 'record like customer.*', fields: [{ name: 'fname', type: 'char(15)' }, { name: 'lname', type: 'char(15)' }, { name: 'created', type: 'datetime year to second' }] },
            { name: 'one', type: 'char(15)', defsrc: 'customer.fname' },
        ],
    },
};

test('LIKE record: fields after the dot come from the compiler, waiting for it when nothing is cached yet', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/likeproj/a.4gl', LIKE_SRC);
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    let calls = 0;
    ext._setResolver(async () => { calls++; await new Promise(r => setTimeout(r, 150)); return { ok: true, vars: RESOLVED }; });
    const items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 8));
    assert.deepStrictEqual(items.map(i => i.label).sort(), ['created', 'fname', 'lname']);
    assert.strictEqual(items.find(i => i.label === 'created').detail, 'datetime year to second');
    await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 8));
    assert.strictEqual(calls, 1, 'second request is served from the cache');
    // hover shows the resolved type of a LIKE scalar
    const hover = await vs.providers.hover.impl.provideHover(d, new vs.Position(5, 22));     // "one" in: let r.fname = one
    assert.match(hover.contents.value, /char\(15\)/);
});

test('LIKE record: a failing resolver means no fields, never an error; a later success is used', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/likeproj/b.4gl', LIKE_SRC);
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    ext._setResolver(async () => ({ ok: false, reason: 'database not reachable' }));
    assert.deepStrictEqual(await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 8)), []);
    ext._setResolver(async () => ({ ok: true, vars: RESOLVED }));
    assert.strictEqual((await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 8))).length, 3);
});

test('LIKE record: results from before an edit are still used while the new one resolves', async () => {
    const state = { docs: [], dbpath: [] };
    const file = '/tmp/likeproj/c.4gl';
    let d = doc(file, LIKE_SRC);
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    let n = 0;
    ext._setResolver(async () => { n++; if (n > 1) await new Promise(r => setTimeout(r, 400)); return { ok: true, vars: RESOLVED }; });
    await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 8));         // primes the cache
    d = doc(file, LIKE_SRC + '\n');                                                               // edited text, resolver now slow
    state.docs[0] = d;
    const t0 = Date.now();
    const items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 8));
    assert.strictEqual(items.length, 3, 'stale result served');
    assert.ok(Date.now() - t0 < 300, 'did not wait for the refresh');
});

test('programs without LIKE never run the resolver', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/likeproj/d.4gl', 'function f()\ndefine r record\n a integer\nend record\nlet r.\nend function\n');
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    let calls = 0;
    ext._setResolver(async () => { calls++; return { ok: true, vars: RESOLVED }; });
    const items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(4, 6));
    assert.deepStrictEqual(items.map(i => i.label), ['a']);
    assert.strictEqual(calls, 0);
});

// ---- SQL completion through the extension, with a fake schema loader
const { parseSchemaJson } = require('../src/schema');
const SCHEMA = parseSchemaJson(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.json'), 'utf8'), 'stores7');
const SQL_SRC = ['database stores7', 'function f()', 'define lv_num integer', '  select * from customer c where c.', '  select * from ', '  select fname from customer where customer_num = ', 'end function', ''].join('\n');

test('SQL: tables after FROM, columns after "alias.", host variables with columns; loaded once and cached', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/sqlproj/a.4gl', SQL_SRC);
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    let loads = 0, asked = null;
    ext._setSchemaLoader(async db => { loads++; asked = db; await new Promise(r => setTimeout(r, 100)); return { ok: true, schema: SCHEMA }; });
    const complete = (line, col) => vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(line, col));

    let items = await complete(4, 16);                                   // "  select * from |"
    assert.strictEqual(asked, 'stores7', 'the database comes from the DATABASE statement');
    assert.ok(items.some(i => i.label === 'customer') && items.every(i => i.kind === 'table' || true));
    assert.strictEqual(items.find(i => i.label === 'customer').kind, vs.CompletionItemKind.Struct);

    items = await complete(3, 36);                                       // "... where c.|"
    const cols = items.map(i => i.label);
    assert.ok(cols.includes('fname') && cols.includes('*') && !cols.includes('order_num'));
    assert.strictEqual(items.find(i => i.label === 'fname').kind, vs.CompletionItemKind.Field);
    assert.strictEqual(items.find(i => i.label === 'fname').detail, 'char(15)');

    items = await complete(5, 54);                                       // "... where customer_num = |"
    assert.ok(items.some(i => i.label === 'lv_num' && /host variable/.test(i.detail)) && items.some(i => i.label === 'zipcode'));
    assert.strictEqual(loads, 1, 'one schema load for the three requests');
});

test('SQL: a failing schema load never breaks completion', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/sqlproj/b.4gl', SQL_SRC);
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    ext._setSchemaLoader(async () => ({ ok: false, reason: 'Database not found' }));
    const items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(5, 54));
    assert.ok(items.some(i => i.label === 'lv_num'), 'ordinary completion still works');
});

test('SQL: files without a DATABASE statement use the aubit4gl.database setting; no database = no load', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/sqlproj/c.4gl', 'function f()\n  select * from \nend function\n');
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    let loads = 0;
    ext._setSchemaLoader(async () => { loads++; return { ok: true, schema: SCHEMA }; });
    await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(1, 16));
    assert.strictEqual(loads, 0, 'nothing to load without a database name');
});

test('SQL: hover on a table and a column', async () => {
    const state = { docs: [], dbpath: [] };
    const d = doc('/tmp/sqlproj/d.4gl', 'database stores7\nfunction f()\n  select c.fname from customer c\nend function\n');
    state.docs.push(d);
    const { vs, ext } = loadExtension(state);
    ext._setSchemaLoader(async () => ({ ok: true, schema: SCHEMA }));
    const col = await vs.providers.hover.impl.provideHover(d, new vs.Position(2, 12));
    assert.match(col.contents.value, /customer\.fname char\(15\)/);
    const tab = await vs.providers.hover.impl.provideHover(d, new vs.Position(2, 24));
    assert.match(tab.contents.value, /customer/);
    assert.match(tab.contents.value, /10 columns/);
});

test('references, rename and form completion through the mocked VS Code API', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-ext2-'));
    try {
        fs.writeFileSync(path.join(root, 'cust.per'), 'database formonly\nscreen\n{\n[f1] [f2]\n}\nend\nattributes\nf1 = formonly.name;\nf2 = formonly.city;\ninstructions\nscreen record s_c (f1, f2)\n');
        const aText = ['function show(v)', 'define v integer', '  open form f from "cust"', '  display v to ', '  call show(v)', 'end function', ''].join('\n');
        const bText = ['function other()', '  call show(1)', 'end function', ''].join('\n');
        const fa = path.join(root, 'a.4gl'), fb = path.join(root, 'b.4gl');
        fs.writeFileSync(fa, aText); fs.writeFileSync(fb, bText);
        const da = doc(fa, aText), db = doc(fb, bText);
        const { vs } = loadExtension({ docs: [da, db], dbpath: [] });
        for (const k of ['references', 'rename']) assert.ok(vs.providers[k], k + ' provider registered');

        // references of the parameter v: header, define, display, call argument
        const refs = await vs.providers.references.impl.provideReferences(da, new vs.Position(3, 10));
        assert.deepStrictEqual(refs.map(l => l.range.start.line + ':' + l.range.start.character), ['0:14', '1:7', '3:10', '4:12']);
        // references of the function: both files
        const fn = await vs.providers.references.impl.provideReferences(da, new vs.Position(4, 10));
        assert.deepStrictEqual(fn.map(l => path.basename(l.uri.fsPath)).sort(), ['a.4gl', 'a.4gl', 'b.4gl']);

        // rename the function across files
        const prep = await vs.providers.rename.impl.prepareRename(da, new vs.Position(4, 10));
        assert.strictEqual(prep.placeholder, 'show');
        const edit = await vs.providers.rename.impl.provideRenameEdits(da, new vs.Position(4, 10), 'display_it');
        assert.strictEqual(edit.edits.length, 3);
        assert.ok(edit.edits.every(e => e.text === 'display_it'));
        await assert.rejects(vs.providers.rename.impl.provideRenameEdits(da, new vs.Position(4, 10), 'end'), /reserved/);
        await assert.rejects(vs.providers.rename.impl.provideRenameEdits(da, new vs.Position(4, 10), '1x'), /valid/);
        await assert.rejects(vs.providers.rename.impl.prepareRename(da, new vs.Position(0, 1)), /nothing renameable|Cannot/);

        // form fields after "display v to "
        const items = await vs.providers.completion.impl.provideCompletionItems(da, new vs.Position(3, 15));
        const labels = items.map(i => i.label);
        assert.ok(labels.includes('f1') && labels.includes('f2') && labels.includes('s_c'), labels.join());
        assert.match(items.find(i => i.label === 'f1').detail, /formonly\.name \(cust\)/);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('rename of a GLOBALS-file variable and field edits the globals file and every including module', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-ext3-'));
    try {
        const gText = ['globals', 'define g_cust record', '  city char(10)', 'end record', 'define g_flag char(1)', 'end globals', ''].join('\n');
        const aText = ['globals "g.4gl"', 'function a()', '  let g_flag = "y"', '  let g_cust.city = "x"', 'end function', ''].join('\n');
        const bText = ['globals "g.4gl"', 'function b()', 'define g_flag integer', '  let g_flag = 1', 'end function', ''].join('\n');   // shadows
        const cText = ['function c()', '  let g_flag = 1', 'end function', ''].join('\n');                                                 // does not include g.4gl
        const files = { 'g.4gl': gText, 'a.4gl': aText, 'b.4gl': bText, 'c.4gl': cText };
        const docs = {};
        for (const [n, t] of Object.entries(files)) { fs.writeFileSync(path.join(root, n), t); docs[n] = doc(path.join(root, n), t); }
        const { vs } = loadExtension({ docs: [docs['a.4gl'], docs['b.4gl'], docs['c.4gl']], dbpath: [] });   // g.4gl is found on disk even though not "open"
        const rename = vs.providers.rename.impl;
        const prep = await rename.prepareRename(docs['a.4gl'], new vs.Position(2, 8));
        assert.strictEqual(prep.placeholder, 'g_flag');
        let edit = await rename.provideRenameEdits(docs['a.4gl'], new vs.Position(2, 8), 'g_ok');
        const by = e => e.edits.map(x => `${path.basename(x.uri.fsPath)}@${x.range.start.line}`).sort();
        assert.deepStrictEqual(by(edit), ['a.4gl@2', 'g.4gl@4'], 'declaration + user; b shadows it, c does not include the globals');
        // a record field: declaration inside the globals file and the use in a.4gl
        edit = await rename.provideRenameEdits(docs['a.4gl'], new vs.Position(3, 15), 'town');
        assert.deepStrictEqual(by(edit), ['a.4gl@3', 'g.4gl@2']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('grammar completion: keywords valid at the cursor from the parser; falls back when it cannot answer', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-gram.4gl');
    const text = 'main\n  define x integer\n  \nend main\n';
    const d = doc(file, text);
    const { vs, ext } = loadExtension({ docs: [d], dbpath: [], grammar: true });
    let asked = null;
    ext._setExpected(async (f, t, line, col) => { asked = { line, col }; return { ok: true, prefix: '', expected: { state: 1, classes: new Set(['identifier']), keywords: ['call', 'display', 'let'] } }; });
    let items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(2, 2));
    const labels = items.map(i => i.label);
    assert.deepStrictEqual(asked, { line: 2, col: 2 });
    assert.ok(labels.includes('let') && labels.includes('x'), 'valid keywords and, since an operand fits, the variable');
    assert.ok(!labels.includes('foreach') && !labels.includes('arr_count'.toUpperCase()), 'keywords the grammar does not allow here are not offered');
    ext._setExpected(async () => ({ ok: false, reason: 'error earlier in the file' }));
    items = await vs.providers.completion.impl.provideCompletionItems(d, new vs.Position(2, 2));
    assert.ok(items.map(i => i.label).includes('foreach'), 'fallback to the static keyword list');
});

test('form completion provider uses the form parser answer', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-form.per');
    const d = { ...doc(file, 'database formonly\n'), languageId: 'aubit4gl-form' };
    const { vs, ext } = loadExtension({ docs: [d], dbpath: [], grammar: true });
    assert.ok(vs.providers.formCompletion, 'registered for forms');
    ext._setExpectedForm(async () => ({ ok: true, prefix: '', expected: { state: 6, errors: 0, classes: new Set(), keywords: ['screen', 'layout'] } }));
    const items = await vs.providers.formCompletion.impl.provideCompletionItems(d, new vs.Position(1, 0));
    assert.deepStrictEqual(items.map(i => i.label), ['screen', 'layout']);
});

test('lint on save: fgllint findings become diagnostics with source, code, severity and faded tags', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-lintx.4gl');
    const text = 'main\n  define unused integer\n  call helper(1, 2)\nend main\n';
    const d = doc(file, text);
    const state = { docs: [d], dbpath: [], lint: 'save' };
    const { vs, ext } = loadExtension(state);
    let got = null;
    ext._setLinter(async (mods) => { got = mods; return { ok: true, skipped: [], findings: [
        { module: 'a4gl-lintx.4gl', line: 1, severity: 1, code: 'VARNOTUSED', message: 'Local variable is defined but not used (unused)' },
        { module: 'a4gl-lintx.4gl', line: 2, severity: 5, code: 'FUNCPARMCNT', message: 'wrong number of parameters' },
        { module: 'other.4gl', line: 0, severity: 9, code: 'X', message: 'belongs to another module' } ] }; });
    await ext._lintDocument(d);
    assert.strictEqual(got.length, 1);
    const ds = state.collections['aubit4gl-lint'].get(d.uri.toString());
    assert.strictEqual(ds.length, 2, 'only this module\'s findings');
    assert.strictEqual(ds[0].source, 'fgllint');
    assert.strictEqual(ds[0].code, 'VARNOTUSED');
    assert.strictEqual(ds[0].severity, 3);
    assert.deepStrictEqual(ds[0].tags, [1]);
    assert.strictEqual(ds[1].severity, 1);
    assert.strictEqual(ds[1].tags, undefined);
    assert.strictEqual(ds[1].range.start.character, 2, 'the squiggle starts at the first non-blank character');
    // a module that does not compile: the compiler's diagnostics explain, lint stays quiet
    ext._setLinter(async () => ({ ok: true, skipped: [file], findings: [] }));
    await ext._lintDocument(d);
    assert.strictEqual(state.collections['aubit4gl-lint'].get(d.uri.toString()).length, 0);
});

test('lint can be switched off', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-lintoff.4gl');
    const d = doc(file, 'main\nend main\n');
    const { ext } = loadExtension({ docs: [d], dbpath: [], lint: 'off' });
    let called = false;
    ext._setLinter(async () => { called = true; return { ok: true, findings: [] }; });
    await ext._lintDocument(d);
    assert.strictEqual(called, false);
});

test('debugging: adapter is the 4GL proxy; the configuration provider builds and fills in gdb\'s launch arguments', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-dbgx.4gl');
    const d = doc(file, 'main\nend main\n');
    const { vs, ext } = loadExtension({ docs: [d], dbpath: [], active: { document: d } });
    assert.strictEqual(vs.providers.debugConfig.type, 'aubit4gl');
    const desc = vs.providers.debugAdapter.impl.createDebugAdapterDescriptor();
    assert.ok(desc.args[0].endsWith(path.join('src', 'dap-proxy.js')));
    assert.strictEqual(desc.options.env.ELECTRON_RUN_AS_NODE, '1');
    let built = null;
    ext._setDebugBuilder(async (src, out) => { built = { src, out }; return { ok: true, output: '' }; });
    const c = await vs.providers.debugConfig.impl.resolveDebugConfiguration(undefined, {});
    assert.deepStrictEqual(built.src, [file]);
    assert.strictEqual(c.type, 'aubit4gl');
    assert.strictEqual(c.program, built.out);
    assert.strictEqual(c.request, 'launch');
    ext._setDebugBuilder(async () => ({ ok: false, output: 'boom' }));
    assert.strictEqual(await vs.providers.debugConfig.impl.resolveDebugConfiguration(undefined, {}), undefined, 'a failed build cancels the session');
});

test('quick fixes are offered for a compiler diagnostic and a lint finding', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-qf.4gl');
    const text = 'main\n  define b char(3)\n  let n = 5\nend main\n';
    const d = doc(file, text);
    const { vs } = loadExtension({ docs: [d], dbpath: [] });
    const diag = (line, message, extra = {}) => ({ range: { start: { line } }, message, ...extra });
    const acts = vs.providers.codeActions.impl.provideCodeActions(d, null, { diagnostics: [diag(2, "'n' does not represent a defined variable", { source: 'aubit4gl' }), diag(1, 'Local variable is defined but not used (b)', { source: 'fgllint', code: 'VARNOTUSED' })] });
    const titles = acts.map(a => a.title);
    assert.ok(titles.includes("Define 'n' as integer"), titles.join(' | '));
    assert.ok(titles.some(t => /Remove unused variable 'b'/.test(t)));
    assert.ok(titles.some(t => /Hide VARNOTUSED/.test(t)), titles.join(' | '));
    const def = acts.find(a => a.title === "Define 'n' as integer");
    assert.strictEqual(def.kind, 'quickfix');
    assert.strictEqual(def.isPreferred, true);
    assert.strictEqual(def.edit.edits[0].pos.line, 2);
    assert.strictEqual(def.edit.edits[0].pos.character, 0);
    assert.strictEqual(def.edit.edits[0].text, '  define n integer\n');
});

test('form preview: the command opens a panel and renders what fcompile -json produced; compile errors are shown, escaped', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-prev.per');
    const d = { ...doc(file, 'database formonly\n'), languageId: 'aubit4gl-form' };
    const state = { docs: [d], dbpath: [], active: { document: d } };
    const { ext } = loadExtension(state);
    ext._setFormCompiler(async () => ({ ok: true, form: { width: 10, height: 2, layout: [{ type: 'Screen', items: [{ type: 'Label', text: 'Hi', posX: 1, posY: 0 }] }] } }));
    ext._showFormPreview();
    await new Promise(r => setTimeout(r, 20));
    assert.strictEqual(state.panels.length, 1);
    assert.match(state.panels[0].webview.html, /<span class="lbl" style="left:1ch;top:0em">Hi<\/span>/);
    ext._setFormCompiler(async () => ({ ok: false, output: 'line 3: <bad>' }));
    ext._showFormPreview();                                   // same panel is reused
    await new Promise(r => setTimeout(r, 20));
    assert.strictEqual(state.panels.length, 1);
    assert.match(state.panels[0].webview.html, /does not compile[\s\S]*line 3: &lt;bad&gt;/);
});

test('database view: tables then columns from the cached schema, commands insert and copy', async () => {
    const fs2 = require('fs');
    const file = path.join(os.tmpdir(), 'a4gl-dbview.4gl');
    const d = doc(file, 'database stores7\nmain\nend main\n');
    const state = { docs: [d], dbpath: [], active: { document: d } };
    const { ext } = loadExtension(state);
    const { parseSchema } = require('../src/schema');
    const schema = parseSchema(fs2.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8'), 'stores7');
    ext._setSchemaLoader(async () => ({ ok: true, schema }));
    const roots = await ext._schemaProvider.getChildren();
    assert.ok(roots.length >= 5 && roots.some(n => n.label === 'customer'), roots.map(n => n.label).join());
    const cust = roots.find(n => n.label === 'customer');
    const item = ext._schemaProvider.getTreeItem(cust);
    assert.strictEqual(item.contextValue, 'table');
    assert.match(item.description, /10 columns/);
    const cols = await ext._schemaProvider.getChildren(cust);
    assert.strictEqual(cols[1].label, 'fname');
    assert.strictEqual(ext._schemaProvider.getTreeItem(cols[1]).collapsibleState, 0);
    assert.deepStrictEqual(await ext._schemaProvider.getChildren(cols[1]), []);
});

test('folding ranges and code lenses (reference counts, run/debug on MAIN)', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-lens-'));
    try {
        const a = ['main', '  call helper(1)', '  call helper(2)', 'end main', '', 'function helper(x)', '  define x integer', 'end function', 'function unused()', 'end function', ''].join('\n');
        const b = ['function other()', '  call helper(3)', 'end function', ''].join('\n');
        const fa = path.join(root, 'a.4gl'), fb = path.join(root, 'b.4gl');
        fs.writeFileSync(fa, a); fs.writeFileSync(fb, b);
        const da = doc(fa, a), db = doc(fb, b);
        const { vs } = loadExtension({ docs: [da, db], dbpath: [] });
        const folds = vs.providers.folding.impl.provideFoldingRanges(da);
        assert.deepStrictEqual(folds.map(f => [f.start, f.end]), [[0, 3], [5, 7], [8, 9]]);
        const lenses = await vs.providers.codeLens.impl.provideCodeLenses(da);
        const titles = lenses.map(l => `${l.range.start.line}:${l.command.title}`);
        assert.deepStrictEqual(titles, ['0:$(play) Run', '0:$(debug-alt) Debug', '5:3 references', '8:0 references']);
        const refs = lenses.find(l => l.command.title === '3 references');
        assert.strictEqual(refs.command.command, 'editor.action.showReferences');
        assert.deepStrictEqual(refs.command.arguments[2].map(l => path.basename(l.uri.fsPath)).sort(), ['a.4gl', 'a.4gl', 'b.4gl']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('run SQL: runs the selection against the DATABASE of the file, confirms writes, shows results', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-runsql.4gl');
    const text = 'database test1\nmain\n  let s = "select tabid from systables"\nend main\n';
    const d = doc(file, text);
    let body = text;
    d.getText = range => (range ? '' : body);                       // an empty selection: VS Code returns ''
    const state = { docs: [d], dbpath: [], active: { document: d, selection: { active: { line: 2 } } } };
    const { vs, ext } = loadExtension(state);
    const calls = [];
    ext._setSqlRunner(async (db, sql) => { calls.push({ db, sql }); return { ok: true, output: '\n\ntabid    1\nQ:0 1 - ( 1 Rows found )\n' }; });
    await ext._runSql();
    assert.deepStrictEqual(calls, [{ db: 'test1', sql: 'select tabid from systables;' }]);
    assert.match(state.panels[0].webview.html, /<th>tabid<\/th>[\s\S]*<td>1<\/td>/);
    // a write needs the user's OK
    const t2 = 'database test1\ndelete from t\n';
    body = t2; state.active.selection = { active: { line: 1 } };
    state.confirm = undefined;
    await ext._runSql();
    assert.strictEqual(calls.length, 1, 'declined: nothing ran');
    assert.match(state.warnings[state.warnings.length - 1], /changes data.*"test1"/s);
    state.confirm = 'Run';
    await ext._runSql();
    assert.strictEqual(calls.length, 2);
});

test('extract function: offered for a selection, asks for a name, applies one edit', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-extract.4gl');
    const text = 'main\n  define n integer\n  let n = n + 1\n  display n\nend main\n';
    const d = doc(file, text);
    const state = { docs: [d], dbpath: [], input: 'bump' };
    const { vs, ext } = loadExtension(state);
    const range = { isEmpty: false, start: { line: 2, character: 0 }, end: { line: 2, character: 14 } };
    const acts = vs.providers.codeActions.impl.provideCodeActions(d, range, { diagnostics: [] });
    const a = acts.find(x => x.title === 'Extract to function...');
    assert.ok(a, acts.map(x => x.title).join());
    assert.deepStrictEqual(a.command.arguments.slice(1), [2, 2]);
    await ext._extract(d.uri, 2, 2);
    assert.strictEqual(state.applied.edits.length, 2);
    assert.match(state.applied.edits[0].text, /call bump\(n\) returning n/);
    assert.match(state.applied.edits[1].text, /function bump\(n\)[\s\S]*return n\nend function/);
    state.input = 'end';                                      // refused: reserved word; nothing applied
    state.applied = null;
    await ext._extract(d.uri, 2, 2);
    assert.strictEqual(state.applied, null);
});

test('formatting: whole document and a range', async () => {
    const text = 'main\ndisplay 1\nif x then\ndisplay 2\nend if\nend main\n';
    const d = doc(path.join(os.tmpdir(), 'a4gl-fmt.4gl'), text);
    const { vs } = loadExtension({ docs: [d], dbpath: [] });
    const full = vs.providers.format.impl.provideDocumentFormattingEdits(d, { tabSize: 2, insertSpaces: true });
    assert.strictEqual(full.length, 1);
    assert.strictEqual(full[0].newText, 'main\n  display 1\n  if x then\n    display 2\n  end if\nend main\n');
    const part = vs.providers.formatRange.impl.provideDocumentRangeFormattingEdits(d, { start: { line: 3 }, end: { line: 3 } }, { tabSize: 2, insertSpaces: true });
    assert.deepStrictEqual(part.map(e => e.newText), ['    display 2'], 'only the selected line changes, but at its real depth');
    const already = doc(path.join(os.tmpdir(), 'a4gl-fmt2.4gl'), 'main\n  display 1\nend main\n');
    assert.deepStrictEqual(vs.providers.format.impl.provideDocumentFormattingEdits(already, { tabSize: 2, insertSpaces: true }), []);
});

test('call hierarchy: prepare on a name, incoming and outgoing calls across modules', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-ch-'));
    try {
        const a = ['main', '  call top()', 'end main', 'function top()', '  call leaf()', 'end function', ''].join('\n');
        const b = ['function leaf()', 'end function', ''].join('\n');
        const fa = path.join(root, 'a.4gl'), fb = path.join(root, 'b.4gl');
        fs.writeFileSync(fa, a); fs.writeFileSync(fb, b);
        const da = doc(fa, a), db = doc(fb, b);
        const { vs } = loadExtension({ docs: [da, db], dbpath: [] });
        const p = vs.providers.callHierarchy.impl;
        const item = await p.prepareCallHierarchy(da, new vs.Position(4, 9));
        assert.strictEqual(item.name, 'leaf');
        assert.strictEqual(path.basename(item.uri.fsPath), 'b.4gl');
        assert.strictEqual(await p.prepareCallHierarchy(da, new vs.Position(0, 1)), null, 'MAIN is not a call target');
        const inc = await p.provideCallHierarchyIncomingCalls(item);
        assert.deepStrictEqual(inc.map(c => c.from.name), ['top']);
        const top = await p.prepareCallHierarchy(da, new vs.Position(1, 9));
        assert.deepStrictEqual((await p.provideCallHierarchyIncomingCalls(top)).map(c => c.from.name), ['main']);
        assert.deepStrictEqual((await p.provideCallHierarchyOutgoingCalls(top)).map(c => c.to.name), ['leaf']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('semantic tokens are built against a legend', async () => {
    const d = doc(path.join(os.tmpdir(), 'a4gl-sem.4gl'), 'main\n  define n integer\n  let n = 1\nend main\n');
    const { vs } = loadExtension({ docs: [d], dbpath: [] });
    const res = await vs.providers.semantic.impl.provideDocumentSemanticTokens(d);
    assert.deepStrictEqual(res.data.map(x => x.slice(0, 4)), [[1, 9, 1, 0], [2, 6, 1, 0]]);
    assert.strictEqual(res.data[0][4], 1, 'the declaration modifier bit');
    assert.deepStrictEqual(vs.providers.semantic.triggers[0].types.slice(0, 3), ['variable', 'parameter', 'function']);
});

test('forms: outline of a .per, and go to a form field from the 4GL code', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-formdef-'));
    try {
        const per = 'database formonly\nscreen\n{\n[cname]\n}\nend\nattributes\ncname = formonly.customer_name;\ninstructions\nscreen record s_c (cname)\n';
        fs.writeFileSync(path.join(root, 'cust.per'), per);
        const code = 'main\n  open form f from "cust"\n  display "x" to cname\nend main\n';
        const fc = path.join(root, 'a.4gl'), fp = path.join(root, 'cust.per');
        fs.writeFileSync(fc, code);
        const dc = doc(fc, code);
        const dp = { ...doc(fp, per), languageId: 'aubit4gl-form' };
        const { vs } = loadExtension({ docs: [dc, dp], dbpath: [] });
        const syms = vs.providers.formSymbols ? vs.providers.formSymbols.impl.provideDocumentSymbols(dp) : null;
        assert.ok(syms, 'provider registered for forms');
        assert.deepStrictEqual(syms.map(s => [s.name, s.detail]), [['cname', 'formonly.customer_name'], ['s_c', 'screen record (1)']]);
        const def = await vs.providers.definition.impl.provideDefinition(dc, new vs.Position(2, 20));
        assert.strictEqual(path.basename(def.uri.fsPath), 'cust.per');
        assert.strictEqual(def.range.line, 7, 'the ATTRIBUTES line of the field');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('check setup: reports to the output and summarises what is missing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-cs-'));
    try {
        const { ext, vs } = loadExtension({ docs: [], dbpath: [] });
        const items = ext._checkSetup();
        assert.ok(items.some(i => i.name === 'bin/4glc'));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('run in web ui: builds, starts the developer server once, registers the program and opens the signed-in URL', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-webui-prog.4gl');
    const d = { ...doc(file, 'main\nend main\n'), save: async () => true };
    const state = { docs: [d], dbpath: [], active: { document: d } };
    const { ext } = loadExtension(state);
    const started = [], registered = [];
    class FakeUi { constructor(o) { this.o = o; this.running = false; this.port = 4242; }
        async start() { this.running = true; started.push(this.o.aubitDir); }
        register(e) { registered.push(e); return `http://127.0.0.1:4242/login?autologin=1&program=${e.name}&secret=s`; }
        stop() { this.running = false; } }
    ext._setWebUi(o => new FakeUi(o), async (src, out) => ({ ok: true, output: '' }));
    await ext._runInWebUi();
    await ext._runInWebUi();
    assert.strictEqual(started.length, 1, 'one server for several runs');
    assert.strictEqual(registered.length, 2);
    assert.strictEqual(registered[0].name, 'a4gl-webui-prog');
    assert.strictEqual(registered[0].cwd, os.tmpdir());
    assert.ok(!('A4GL_UI' in registered[0].env));
    const open = state.executed.filter(x => x[0] === 'simpleBrowser.show');
    assert.strictEqual(open.length, 2);
    assert.match(open[0][1], /autologin=1&program=a4gl-webui-prog/);
    ext._stopWebUi();
    // a failed build opens nothing
    const before = state.executed.length;
    ext._setWebUi(o => new FakeUi(o), async () => ({ ok: false, output: 'boom' }));
    await ext._runInWebUi();
    assert.strictEqual(state.executed.length, before);
});

test('rename a form field from the form or from the code: layout, attributes, screen records and the modules that open the form', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-fieldren-'));
    try {
        const per = ['database formonly', 'screen', '{', ' Name [cname      ]', '}', 'end', 'attributes', 'cname = formonly.cname;', 'instructions', 'screen record s_c (cname)', ''].join('\n');
        const a = ['main', '  define cname char(10)', '  open form f from "cust"', '  input by name cname', '  next field cname', '  display cname to cname', 'end main', ''].join('\n');
        const b = ['main', '  next field cname', 'end main', ''].join('\n');           // does not open the form
        const fp = path.join(root, 'cust.per'), fa = path.join(root, 'a.4gl'), fb = path.join(root, 'b.4gl');
        fs.writeFileSync(fp, per); fs.writeFileSync(fa, a); fs.writeFileSync(fb, b);
        const dp = { ...doc(fp, per), languageId: 'aubit4gl-form' }, da = doc(fa, a), db = doc(fb, b);
        const state = { docs: [dp, da, db], dbpath: [] };
        const { vs } = loadExtension(state);
        const summarize = e => e.edits.map(x => `${path.basename(x.uri.fsPath)}:${x.range.start.line}:${x.range.start.character}`).sort();
        // from the form: on the layout tag
        const prep = await vs.providers.formRename.impl.prepareRename(dp, new vs.Position(3, 9));
        assert.strictEqual(prep.placeholder, 'cname');
        const e1 = await vs.providers.formRename.impl.provideRenameEdits(dp, new vs.Position(3, 9), 'custname');
        assert.deepStrictEqual(summarize(e1), ['a.4gl:4:13', 'a.4gl:5:19', 'cust.per:3:7', 'cust.per:7:0', 'cust.per:9:19']);
        assert.ok(e1.edits.every(x => x.text === 'custname'));
        // from the code: the field after TO (not the variable of the same name)
        const e2 = await vs.providers.rename.impl.provideRenameEdits(da, new vs.Position(5, 23), 'custname');
        assert.deepStrictEqual(summarize(e2), summarize(e1));
        // the variable named cname is not a field position: the ordinary rename handles it (and leaves form text alone)
        const e3 = await vs.providers.rename.impl.provideRenameEdits(da, new vs.Position(1, 10), 'amount');
        assert.ok(e3.edits.every(x => path.basename(x.uri.fsPath) === 'a.4gl'));
        await assert.rejects(vs.providers.formRename.impl.prepareRename(dp, new vs.Position(0, 2)), /nothing renameable/);
        await assert.rejects(vs.providers.formRename.impl.provideRenameEdits(dp, new vs.Position(3, 9), 'end'), /reserved/);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('database view: browse a table; SQL history remembers queries and runs one again', async () => {
    const fs2 = require('fs');
    const file = path.join(os.tmpdir(), 'a4gl-browse.4gl');
    const text = 'database test1\nmain\nend main\n';
    const d = doc(file, text);
    const state = { docs: [d], dbpath: [], active: { document: d, selection: { active: { line: 0 } } } };
    const { ext } = loadExtension(state);
    const { parseSchema } = require('../src/schema');
    ext._setSchemaLoader(async () => ({ ok: true, schema: parseSchema(fs2.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8'), 'stores7') }));
    const calls = [];
    ext._setSqlRunner(async (db, sql) => { calls.push([db, sql]); return { ok: true, output: '\ntabid    1\nQ:0 1 - ( 1 Rows found )\n' }; });
    const roots = await ext._schemaProvider.getChildren();
    await ext._browseTable(roots.find(n => n.label === 'customer'));
    assert.deepStrictEqual(calls, [['test1', 'select first 200 * from customer;']]);
    // history: newest first, de-duplicated, picked from a quick pick
    await ext._browseTable(roots.find(n => n.label === 'orders'));
    await ext._browseTable(roots.find(n => n.label === 'customer'));
    const hist = state.store.get('aubit4gl.sqlHistory');
    assert.deepStrictEqual(hist.map(h => h.sql), ['select first 200 * from customer;', 'select first 200 * from orders;']);
    state.pick = 'orders';
    await ext._runSqlHistory();
    assert.deepStrictEqual(calls[calls.length - 1], ['test1', 'select first 200 * from orders;']);
    assert.strictEqual(state.store.get('aubit4gl.sqlHistory')[0].sql, 'select first 200 * from orders;', 'the one just run moves to the top');
});

test('build fingerprint: changes with a module, its GLOBALS file and open edits', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-fp-'));
    try {
        const g = path.join(root, 'g.4gl'), m = path.join(root, 'm.4gl');
        fs.writeFileSync(g, 'globals\ndefine gx integer\nend globals\n');
        fs.writeFileSync(m, 'globals "g.4gl"\nmain\nend main\n');
        const state = { docs: [], dbpath: [] };
        const { ext } = loadExtension(state);
        const a = ext._buildFingerprint([m]);
        assert.strictEqual(ext._buildFingerprint([m]), a, 'stable');
        fs.writeFileSync(g, 'globals\ndefine gx smallint\nend globals\n');
        const b = ext._buildFingerprint([m]);
        assert.notStrictEqual(b, a, 'the GLOBALS file is part of the build');
        state.docs.push(doc(m, 'globals "g.4gl"\nmain\n  display 1\nend main\n'));
        assert.notStrictEqual(ext._buildFingerprint([m]), b, 'unsaved edits count');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('call graph: analyses the workspace modules and draws them; clicking a node opens the function', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-cg-'));
    try {
        const a = 'main\n  call f()\nend main\nfunction f()\nend function\n';
        const fa = path.join(root, 'prog.4gl');
        fs.writeFileSync(fa, a);
        const da = doc(fa, a);
        const state = { docs: [da], dbpath: [] };
        const { ext } = loadExtension(state);
        let got = null;
        ext._setGraphRunner(async mods => { got = mods; return { ok: true, skipped: [], dot: '"MAIN" [ shape=record, label=< <table><tr><td colspan="2" bgcolor="#fff">MAIN</td></tr><tr><td>prog</td><td>1</td></tr></table> > ]\n;\n"f" [ shape=record, label=< <table><tr><td colspan="2" bgcolor="#fff">f</td></tr><tr><td>prog</td><td>4</td></tr></table> > ]\n;\n"MAIN" -> "f"\n' }; });
        await ext._showCallGraph();
        assert.deepStrictEqual(got.map(m => path.basename(m.file)), ['prog.4gl']);
        assert.match(state.panels[0].webview.html, /2 functions, 1 calls/);
        assert.match(state.panels[0].webview.html, /data-module="prog" data-line="4" data-name="f"/);
        ext._setGraphRunner(async () => ({ ok: false, reason: 'no tool' }));
        await ext._showCallGraph();                              // a failure is reported, the panel is kept
        assert.strictEqual(state.panels.length, 1);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('call graph: only the active file\'s program is analysed (its call closure), not every module in the workspace', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-cg2-'));
    try {
        const mk = (dir, name, text) => { fs.mkdirSync(path.join(root, dir), { recursive: true }); const f = path.join(root, dir, name); fs.writeFileSync(f, text); return doc(f, text); };
        const a1 = mk('a', 'main_a.4gl', 'main\n  call fa()\nend main\n');
        const a2 = mk('a', 'lib_a.4gl', 'function fa()\n  call common()\nend function\nfunction common()\nend function\n');
        const b1 = mk('b', 'main_b.4gl', 'main\n  call fb()\nend main\n');
        const b2 = mk('b', 'lib_b.4gl', 'function fb()\nend function\n');
        const state = { docs: [a1, a2, b1, b2], dbpath: [], active: { document: b1 } };
        const { ext } = loadExtension(state);
        let got = null;
        ext._setGraphRunner(async mods => { got = mods; return { ok: false, reason: 'stop' }; });
        await ext._showCallGraph();
        assert.deepStrictEqual(got.map(m => path.basename(m.file)).sort(), ['lib_b.4gl', 'main_b.4gl']);
        state.active.document = a2;                          // a library module: the program that uses it
        await ext._showCallGraph();
        assert.deepStrictEqual(got.map(m => path.basename(m.file)).sort(), ['lib_a.4gl', 'main_a.4gl']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('form preview drag: a move or resize message edits the layout; a blocked move warns and leaves the text alone', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-drag.per');
    const per = ['database formonly', 'screen size 6 by 40', '{', ' Name  [f1        ]  Id [f2 ]', '', '}', 'end', 'attributes', 'f1 = formonly.name;', ''].join('\n');
    const lines = per.split('\n');
    const d = { ...doc(file, per), languageId: 'aubit4gl-form', lineAt: n => ({ text: lines[n], range: { start: { line: n, character: 0 }, end: { line: n, character: lines[n].length } } }) };
    const state = { docs: [d], dbpath: [], active: { document: d } };
    const { ext } = loadExtension(state);
    ext._setFormCompiler(async () => ({ ok: true, form: { width: 40, height: 6, layout: [] } }));
    ext._showFormPreview();
    await new Promise(r => setTimeout(r, 20));
    await state.panels[0].webview._receive({ move: { row: 0, col: 7, dx: 0, dy: 1 } });
    assert.strictEqual(state.applied.edits.length, 2);
    assert.deepStrictEqual(state.applied.edits.map(e => e.text), [' Name              Id [f2 ]'.replace(/^ Name {14}/, ' Name' + ' '.repeat(16)), '       [f1        ]']);
    state.applied = null;
    await state.panels[0].webview._receive({ move: { row: 0, col: 7, dx: 40, dy: 0 } });
    assert.strictEqual(state.applied, null, 'outside the screen: nothing applied');
    assert.match(state.warnings[state.warnings.length - 1], /outside the screen/);
    await state.panels[0].webview._receive({ resize: { row: 0, col: 7, dw: -4 } });
    assert.match(state.applied.edits[0].text, /\[f1    \]/);
});

test('form: Add Field at the cursor writes the layout cell and the ATTRIBUTES entry', async () => {
    const file = path.join(os.tmpdir(), 'a4gl-addfield.per');
    const per = ['database formonly', 'screen size 6 by 40', '{', ' Name  [f1  ]', '', '}', 'end', 'attributes', 'f1 = formonly.name;', ''].join('\n');
    const lines = per.split('\n');
    const d = { ...doc(file, per), languageId: 'aubit4gl-form', lineAt: n => ({ text: lines[n], range: { start: { line: n, character: 0 }, end: { line: n, character: lines[n].length } } }) };
    const answers = ['notes', '8', 'formonly.notes'];
    const state = { docs: [d], dbpath: [], active: { document: d, selection: { active: { line: 4, character: 2 } } } };
    const { ext, vs } = loadExtension(state);
    vs.window.showInputBox = async () => answers.shift();
    state.active.document = d;
    await ext._addFormField();
    assert.ok(state.applied, state.warnings && state.warnings.join());
    const texts = state.applied.edits.map(e => e.text);
    assert.ok(texts.includes('  [notes   ]'), texts.join('|'));
    assert.ok(texts.includes('notes = formonly.notes;\n'));
});

// ---- the project file (aubit4gl.json)
function projectWorld(files) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-pj-'));
    const docs = {};
    for (const [rel, text] of Object.entries(files)) {
        const f = path.join(root, rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, text);
        docs[rel] = doc(f, text);
        if (rel.endsWith('.json')) docs[rel].languageId = 'json';
    }
    return { root, docs };
}
const PROJECT = JSON.stringify({
    sets: { common: ['common/*.4gl'] },
    programs: {
        payroll: { main: 'pay/main.4gl', modules: ['pay/*.4gl', '@common'], args: ['-v'], env: { MODE: 'x' } },
        hr: { main: 'hr/main.4gl', modules: ['hr/*.4gl', 'common/util.4gl'], output: 'out/hr' }
    }
});
const PFILES = {
    'aubit4gl.json': PROJECT,
    'pay/main.4gl': 'main\n  call calc()\nend main\n', 'pay/calc.4gl': 'function calc()\nend function\n',
    'hr/main.4gl': 'main\n  call people()\nend main\n', 'hr/people.4gl': 'function people()\nend function\n',
    'common/util.4gl': 'function util()\nend function\n', 'common/db.4gl': 'function db()\nend function\n'
};

test('project file: the program a module belongs to is what is built, run and linted; a shared module asks which', async () => {
    const { root, docs } = projectWorld(PFILES);
    try {
        const d = n => docs[n];
        const state = { docs: Object.values(docs), dbpath: [], active: { document: d('pay/calc.4gl') } };
        const { ext } = loadExtension(state);
        const rel = fs_ => fs_.map(f => path.relative(root, f).split(path.sep).join('/'));
        // a module of one program -> that program, main first
        let t = await ext._runTarget(path.join(root, 'pay/calc.4gl'));
        assert.strictEqual(t.program.name, 'payroll');
        assert.deepStrictEqual(rel(t.modules), ['pay/main.4gl', 'pay/calc.4gl', 'common/db.4gl', 'common/util.4gl']);
        assert.strictEqual(path.relative(root, t.main), 'pay/main.4gl', 'running from a library module runs the program\'s main');
        // outside every program -> itself
        t = await ext._runTarget(path.join(root, 'elsewhere.4gl'));
        assert.strictEqual(t.program, null);
        // a module in two programs: asks, and remembers
        state.pick = 'hr';
        t = await ext._runTarget(path.join(root, 'common/util.4gl'));
        assert.strictEqual(t.program.name, 'hr');
        state.pick = undefined;                                        // would cancel if asked again
        t = await ext._runTarget(path.join(root, 'common/util.4gl'));
        assert.strictEqual(t.program.name, 'hr', 'the answer is remembered');
        // the build command links every module of the program into the program's output name
        const t2 = await ext._runTarget(path.join(root, 'hr/people.4gl'));
        const b = ext._buildCommand(path.join(root, 'hr/people.4gl'), t2);
        assert.strictEqual(b.out, path.join(root, 'out/hr'));
        assert.match(b.cmd, /4glpc "[^"]*hr\/main\.4gl" "[^"]*hr\/people\.4gl" "[^"]*common\/util\.4gl" -o "[^"]*out\/hr"/);
        // a plain module without a program builds just itself
        assert.match(ext._buildCommand(path.join(root, 'elsewhere.4gl'), { program: null }).cmd, /4glpc "[^"]*elsewhere\.4gl" -o "[^"]*elsewhere\.4ae"/);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('project file: lint sets (one per program a module is in) and the call graph use the program\'s modules', async () => {
    const { root, docs } = projectWorld(PFILES);
    try {
        const d = n => docs[n];
        const state = { docs: Object.values(docs), dbpath: [], active: { document: d('common/util.4gl') } };
        const { ext } = loadExtension(state);
        const sets = await ext._lintSets(d('common/util.4gl'));
        assert.strictEqual(sets.length, 2, 'util.4gl is in payroll and in hr');
        const names = sets.map(s => s.mods.map(m => path.relative(root, m.file).split(path.sep).join('/')).sort());
        assert.deepStrictEqual(names[0], ['common/db.4gl', 'common/util.4gl', 'pay/calc.4gl', 'pay/main.4gl']);
        assert.deepStrictEqual(names[1], ['common/util.4gl', 'hr/main.4gl', 'hr/people.4gl']);
        assert.ok(sets.every(s => s.partial === false));
        assert.strictEqual(sets[0].mods[0].file, d('common/util.4gl').uri.fsPath, 'the document itself comes first, with its editor text');
        // call graph for a module in one program: exactly that program
        let got = null;
        ext._setGraphRunner(async mods => { got = mods; return { ok: false, reason: 'stop' }; });
        state.active.document = d('hr/people.4gl');
        await ext._showCallGraph();
        assert.deepStrictEqual(got.map(m => path.basename(m.file)).sort(), ['main.4gl', 'people.4gl', 'util.4gl']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('project file: problems are shown on the file, and Create Project File writes one from the MAIN modules', async () => {
    const files = { ...PFILES, 'aubit4gl.json': JSON.stringify({ programs: { bad: { main: 'nope/main.4gl' }, worse: { main: 'pay/main.4gl', modules: ['@gone'] } } }) };
    const { root, docs } = projectWorld(files);
    try {
        const state = { docs: Object.values(docs), dbpath: [], active: { document: docs['pay/main.4gl'] } };
        const { ext } = loadExtension(state);
        await ext._projectPrograms();
        const shown = [...state.collections['aubit4gl-project'].values()].flat().map(x => x.message);
        assert.ok(shown.some(m => /program bad: main module nope\/main\.4gl does not exist/.test(m)), shown.join('|'));
        assert.ok(shown.some(m => /program worse: set @gone is not defined/.test(m)));
        // scaffold: no project file yet
        fs.unlinkSync(path.join(root, 'aubit4gl.json'));
        state.docs = state.docs.filter(x => !x.uri.fsPath.endsWith('aubit4gl.json'));
        state.folders = [{ uri: { fsPath: root } }];
        ext._setProjectFile();
        // asked where: a sub-directory describes only the programs below it ("../" paths for what it calls outside)
        state.pick = undefined;
        await ext._createProjectFile();
        assert.ok(!fs.existsSync(path.join(root, 'aubit4gl.json')) && !fs.existsSync(path.join(root, 'pay', 'aubit4gl.json')), 'cancelled: nothing written');
        state.pick = 'pay';
        await ext._createProjectFile();
        const sub = JSON.parse(fs.readFileSync(path.join(root, 'pay', 'aubit4gl.json'), 'utf8'));
        assert.deepStrictEqual(Object.keys(sub.programs), ['main']);
        assert.deepStrictEqual(sub.programs.main.modules.sort(), ['calc.4gl', 'main.4gl']);
        fs.unlinkSync(path.join(root, 'pay', 'aubit4gl.json'));
        ext._setProjectFile();
        // right-click on a folder: that folder, without a question
        state.pick = undefined; state.active = null;
        await ext._createProjectFile({ fsPath: path.join(root, 'hr') });
        assert.deepStrictEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'hr', 'aubit4gl.json'), 'utf8')).programs), ['main']);
        fs.unlinkSync(path.join(root, 'hr', 'aubit4gl.json'));
        state.active = { document: docs['pay/main.4gl'] };
        ext._setProjectFile();
        state.pick = 'workspace root';
        await ext._createProjectFile();
        const made = JSON.parse(fs.readFileSync(path.join(root, 'aubit4gl.json'), 'utf8'));
        assert.deepStrictEqual(Object.keys(made.programs).sort(), ['main', 'hr_main'].sort(), Object.keys(made.programs).join());
        assert.deepStrictEqual(made.programs.main.modules.sort(), ['pay/calc.4gl', 'pay/main.4gl']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('project file: Add Module to Program and Add MAIN as a Program edit the file through the editor', async () => {
    const { root, docs } = projectWorld({ ...PFILES, 'extra/more.4gl': 'function more()\nend function\n', 'extra/tool.4gl': 'main\n  call more()\nend main\n' });
    try {
        const state = { docs: Object.values(docs), dbpath: [], active: { document: docs['extra/more.4gl'] } };
        const { ext } = loadExtension(state);
        state.pick = 'hr';
        await ext._addToProgram();
        assert.ok(state.applied, 'edited through the open project file');
        const edits = [...state.applied.entries ? state.applied.entries() : []];
        const written = JSON.parse((state.applied.edits ? state.applied.edits[0] : edits[0][1][0]).text);
        assert.deepStrictEqual(written.programs.hr.modules, ['hr/*.4gl', 'common/util.4gl', 'extra/more.4gl']);
        assert.deepStrictEqual(written.programs.payroll.modules, ['pay/*.4gl', '@common'], 'the other program is untouched');
        // MAIN as a program: asks the name, uses the modules found from its calls
        state.applied = null;
        state.active = { document: docs['extra/tool.4gl'] };
        state.input = 'tool';
        await ext._addProgram();
        const made = JSON.parse((state.applied.edits ? state.applied.edits[0] : [...state.applied.entries()][0][1][0]).text);
        assert.deepStrictEqual(made.programs.tool, { main: 'extra/tool.4gl', modules: ['extra/tool.4gl', 'extra/more.4gl'] });
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('project file forms: Build, Debug and Run in Web UI compile them with the program; Add to Program takes a .per', async () => {
    const { root, docs } = projectWorld({
        'aubit4gl.json': JSON.stringify({ programs: { app: { main: 'a/main.4gl', modules: ['a/*.4gl'], forms: ['a/forms/*.per'], output: 'out/app' }, other: { main: 'b/main.4gl', modules: ['b/*.4gl'] } } }),
        'a/main.4gl': 'main\nend main\n', 'a/forms/f1.per': 'database formonly\nend\n', 'a/forms/f2.per': 'database formonly\nend\n',
        'b/main.4gl': 'main\nend main\n', 'b/forms/g.per': 'database formonly\nend\n'
    });
    try {
        const state = { docs: Object.values(docs), dbpath: [], active: { document: docs['a/main.4gl'] } };
        const { ext } = loadExtension(state);
        ext._setProjectFile();
        const t = await ext._runTarget(path.join(root, 'a/main.4gl'));
        assert.deepStrictEqual(t.program.forms.map(f => path.relative(root, f)), ['a/forms/f1.per', 'a/forms/f2.per']);
        assert.match(ext._buildCommand(path.join(root, 'a/main.4gl'), t).cmd, /4glpc "[^"]*a\/main\.4gl" "[^"]*a\/forms\/f1\.per" "[^"]*a\/forms\/f2\.per" -o "[^"]*out\/app"/);
        // C files, embedded forms and libraries
        const fx = path.join(root, 'aubit4gl.json');
        const setProj = o => { const t = JSON.stringify(o); fs.writeFileSync(fx, t); docs['aubit4gl.json'].getText = () => t; ext._setProjectFile(); };
        setProj({ programs: { app: { main: 'a/main.4gl', modules: ['a/*.4gl'], c: ['a/x.c'], embedForms: ['a/forms/f1.per'], libs: ['m', '-L../lib', 'a/libz.a'], output: 'out/app' } } });
        fs.writeFileSync(path.join(root, 'a/x.c'), 'int x;'); fs.writeFileSync(path.join(root, 'a/libz.a'), '');
        const t3 = await ext._runTarget(path.join(root, 'a/main.4gl'));
        const cmd3 = ext._buildCommand(path.join(root, 'a/main.4gl'), t3).cmd;
        assert.match(cmd3, /^"[^"]*" fcompile -c "[^"]*a\/forms\/f1\.per" && "[^"]*" 4glpc -t C -c -o "[^"]*f1\.afr\.o" "[^"]*f1\.afr\.c" && "[^"]*" 4glpc "[^"]*a\/main\.4gl" "[^"]*a\/x\.c" "[^"]*f1\.afr\.o" -lm -L\.\.\/lib "[^"]*a\/libz\.a" -o "[^"]*out\/app"$/, cmd3);
        setProj({ programs: { app: { main: 'a/main.4gl', modules: ['a/*.4gl'], forms: ['a/forms/*.per'], output: 'out/app' }, other: { main: 'b/main.4gl', modules: ['b/*.4gl'] } } });
        // Run in Web UI: forms go to the build, then to the JSON compile
        const built = [], json = [];
        class FakeUi { constructor() { this.running = false; this.port = 1; } async start() { this.running = true; } register(e) { return `http://x/${e.name}`; } stop() { this.running = false; } }
        const ed = { ...docs['a/main.4gl'], save: async () => true };
        state.active = { document: ed };
        ext._setWebUi(o => new FakeUi(o), async (src, out) => { built.push(src.map(f => path.relative(root, f))); return { ok: true, output: '' }; }, async (forms) => { json.push(forms.map(f => path.relative(root, f))); return { ok: true, output: '' }; });
        await ext._runInWebUi();
        assert.deepStrictEqual(built[0], ['a/main.4gl', 'a/forms/f1.per', 'a/forms/f2.per']);
        assert.deepStrictEqual(json[0], ['a/forms/f1.per', 'a/forms/f2.per']);
        ext._stopWebUi();
        // a .per file is added to the chosen program's forms list
        const per = { ...docs['b/forms/g.per'], languageId: 'aubit4gl-form' };
        state.active = { document: per };
        state.pick = 'other';
        await ext._addToProgram();
        const written = JSON.parse((state.applied.edits ? state.applied.edits[0] : [...state.applied.entries()][0][1][0]).text);
        assert.deepStrictEqual(written.programs.other.forms, ['b/forms/g.per']);
        assert.deepStrictEqual(written.programs.app.forms, ['a/forms/*.per'], 'the other program is untouched');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

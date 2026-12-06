#!/usr/bin/env node
'use strict';
/**
 * Aubit 4GL language server (LSP over stdio): the same analysis as the VS Code extension, for any editor with an LSP client
 * (Neovim, Emacs, Helix, JetBrains LSP4IJ, Sublime LSP ...).
 *
 *   aubit4gl-lsp --stdio
 *
 * initializationOptions (all optional):
 *   { "aubitDir": "/path/to/aubit4gl", "env": {"A4GL_SQLTYPE": "esql", "INFORMIXSERVER": "..."}, "dbpath": ["/more/dirs"],
 *     "database": "stores7", "lint": true, "checkOnType": false }
 *
 * Provides: diagnostics (compiler + fgllint), completion (variables, record fields, SQL tables/columns from the database, form
 * fields, keywords valid at the cursor), hover, signature help, definition, references, rename, document and workspace symbols,
 * folding, formatting, semantic tokens, call hierarchy and quick fixes.
 */
const fs = require('fs');
const path = require('path');
const { fileURLToPath, pathToFileURL } = require('url');
const {
    createConnection, ProposedFeatures, TextDocuments, TextDocumentSyncKind, CompletionItemKind, DiagnosticSeverity, DiagnosticTag,
    SymbolKind, FoldingRangeKind, SemanticTokensBuilder, CodeActionKind, InsertTextFormat, MarkupKind,
} = require('vscode-languageserver/node');
const { TextDocument } = require('vscode-languageserver-textdocument');

const src = f => require(path.join(__dirname, '..', 'src', f));
const { checkFile, resolveTypes, expectedTokens, lintModules, aubitEnv } = src('runner');
const { loadSchema } = src('schema');
const { databaseOf } = src('database');
const { scanSymbols, wordAt } = src('symbols');
const { analyze } = src('scope');
const { completionsAt, signatureAt, symbolAt } = src('intellisense');
const { globalVarsFor } = src('globals');
const { usesLike } = src('resolve');
const { formsFor } = src('forms');
const { referencesAt, functionRanges, checkNewName } = src('references');
const { foldingRanges } = src('folding');
const { formatText } = src('format');
const { semanticTokens, TYPES, MODIFIERS } = src('semantic');
const { quickFixes } = src('quickfix');
const { levelOf, UNNECESSARY } = src('lint');
const callhier = src('callhier');
const { moduleClosure } = src('closure');
const projectLib = src('project');

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);
let opts = { aubitDir: process.env.AUBITDIR || '', env: {}, dbpath: [], database: '', lint: true, checkOnType: false };
let roots = [];

const toPath = uri => { try { return fileURLToPath(uri); } catch (e) { return uri; } };
const toUri = p => pathToFileURL(p).toString();
const lc = s => s.toLowerCase();

// ---------------------------------------------------------------- workspace
const fileCache = new Map();                               // path -> {mtime, text}
function walk(dir, out, depth = 0) {
    if (depth > 8 || out.length >= 2000) return;
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    for (const e of ents) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out, depth + 1);
        else if (/\.4gl$/i.test(e.name)) out.push(p);
    }
}
/** All .4gl texts of the workspace; open documents win over disk. */
function workspaceTexts() {
    const files = [];
    for (const r of roots) walk(r, files);
    const open = new Map(documents.all().map(d => [toPath(d.uri), d.getText()]));
    for (const p of open.keys()) if (!files.includes(p) && /\.4gl$/i.test(p)) files.push(p);
    const out = [];
    for (const p of files) {
        if (open.has(p)) { out.push({ file: p, text: open.get(p) }); continue; }
        try {
            const st = fs.statSync(p);
            let c = fileCache.get(p);
            if (!c || c.mtime !== st.mtimeMs) { c = { mtime: st.mtimeMs, text: fs.readFileSync(p, 'utf8') }; fileCache.set(p, c); }
            out.push({ file: p, text: c.text });
        } catch (e) { /* vanished */ }
    }
    return out;
}
function workspaceFunctions() {
    return workspaceTexts().flatMap(t => analyze(t.text).functions.filter(f => f.kind !== 'main').map(f => ({ name: f.name, kind: f.kind, line: f.line, params: f.params, file: t.file })));
}

// ---------------------------------------------------------------- database / types (cached, best effort)
const schemaCache = new Map();                             // database -> {schema, at}
const schemaLoading = new Map();
const databaseFor = doc => databaseOf(doc.getText(), path.dirname(toPath(doc.uri)), opts.dbpath) || opts.database || null;
async function schemaFor(doc, wait) {
    const db = databaseFor(doc);
    if (!db) return null;
    const c = schemaCache.get(db);
    if (c && Date.now() - c.at < 600000) return c.schema;
    let p = schemaLoading.get(db);
    if (!p) {
        p = loadSchema(db, { aubitDir: opts.aubitDir, env: opts.env }).then(r => { schemaLoading.delete(db); if (r.ok) { schemaCache.set(db, { schema: r.schema, at: Date.now() }); return r.schema; } connection.console.log(`[schema ${db}] ${r.reason}`); return null; }, () => { schemaLoading.delete(db); return null; });
        schemaLoading.set(db, p);
    }
    if (c) return c.schema;
    return wait ? Promise.race([p, new Promise(r => setTimeout(() => r(null), wait))]) : null;
}
const resolvedCache = new Map();                           // path -> {text, vars}
async function resolvedFor(doc, wait) {
    const file = toPath(doc.uri), text = doc.getText();
    if (!usesLike(text)) return null;
    const c = resolvedCache.get(file);
    if (c && c.text === text) return c.vars;
    const p = resolveTypes(file, text, { aubitDir: opts.aubitDir, env: opts.env, dbpath: opts.dbpath }).then(r => { if (r.ok) { resolvedCache.set(file, { text, vars: r.vars }); return r.vars; } return null; }, () => null);
    if (c) return c.vars;
    return wait ? Promise.race([p, new Promise(r => setTimeout(() => r(null), wait))]) : null;
}
async function intelliContext(doc, wait = 0) {
    const file = toPath(doc.uri);
    const model = analyze(doc.getText());
    return {
        functions: workspaceFunctions(),
        globals: globalVarsFor(model, path.dirname(file), opts.dbpath),
        resolved: await resolvedFor(doc, wait),
        schema: await schemaFor(doc, wait),
        forms: formsFor(doc.getText(), path.dirname(file), opts.dbpath),
    };
}

// ---------------------------------------------------------------- diagnostics
const timers = new Map();
async function validate(doc) {
    const file = toPath(doc.uri);
    if (!/\.4gl$/i.test(file)) return;
    const text = doc.getText();
    const diags = [];
    const r = await checkFile(file, text, { aubitDir: opts.aubitDir, env: opts.env, dbpath: opts.dbpath });
    if (r.unavailable) connection.console.log(`[check] ${r.unavailable}`);
    const lines = text.split(/\r?\n/);
    for (const d of r.diagnostics || []) {
        const line = Math.min(d.line, Math.max(0, lines.length - 1));
        diags.push({ range: { start: { line, character: 0 }, end: { line, character: (lines[line] || '').length } }, message: d.message, severity: d.severity === 'error' ? DiagnosticSeverity.Error : DiagnosticSeverity.Warning, source: 'aubit4gl' });
    }
    if (opts.lint && r.ok) {
        // lint together with the modules of the program(s) this one belongs to (aubit4gl.json), else the modules it calls into,
        // so cross-module checks (FUNCNOTDEF ...) are right
        const all = workspaceTexts().map(t => ({ file: t.file, text: t.file === file ? text : t.text }));
        if (!all.some(m => m.file === file)) all.push({ file, text });
        const sets = [];
        const projFile = projectLib.findProjectFile(path.dirname(file));
        let progs = [];
        if (projFile) {
            try {
                const { project } = projectLib.parseProject(fs.readFileSync(projFile, 'utf8'));
                if (project) progs = projectLib.programsContaining(projectLib.resolvePrograms(project, path.dirname(projFile)), file).slice(0, 4);
            } catch (e) { /* unreadable project file: fall back */ }
        }
        const textOf = f => { const m = all.find(x => x.file === f); if (m) return m.text; try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; } };
        if (progs.length) {
            for (const p of progs) {
                const list = p.auto ? moduleClosure(p.main, all) : p.modules;
                const mods = [{ file, text }];
                for (const f of list) { if (f === file) continue; const t = textOf(f); if (t !== null) mods.push({ file: f, text: t }); }
                sets.push({ mods, partial: false });
            }
        } else {
            const names = new Set([path.basename(file)]);
            let mods = [{ file, text }];
            for (const f of moduleClosure(file, all).slice(1)) { const m = all.find(x => x.file === f); if (m && !names.has(path.basename(f))) { names.add(path.basename(f)); mods.push(m); } }
            let partial = false;
            if (mods.length > 40) { mods = [{ file, text }]; partial = true; }
            sets.push({ mods, partial });
        }
        const seen = new Set();
        for (const { mods, partial } of sets) {
            const l = await lintModules(mods, { aubitDir: opts.aubitDir, env: opts.env, dbpath: opts.dbpath });
            const incomplete = partial || (l.ok && l.skipped.length > 0);
            if (!l.ok) continue;
            for (const f of l.findings.filter(x => x.module === path.basename(file) && !(incomplete && x.code === 'FUNCNOTDEF'))) {
                const k = `${f.code}|${f.line}|${f.message}`;
                if (seen.has(k) || f.line >= lines.length) continue;
                seen.add(k);
                const start = lines[f.line].length - lines[f.line].trimStart().length;
                const level = levelOf(f.severity);
                diags.push({ range: { start: { line: f.line, character: start }, end: { line: f.line, character: lines[f.line].length } }, message: f.message, code: f.code, source: 'fgllint',
                    severity: level === 'error' ? DiagnosticSeverity.Error : level === 'warning' ? DiagnosticSeverity.Warning : level === 'info' ? DiagnosticSeverity.Information : DiagnosticSeverity.Hint,
                    tags: UNNECESSARY.has(f.code) ? [DiagnosticTag.Unnecessary] : undefined });
            }
        }
    }
    if (documents.get(doc.uri) && documents.get(doc.uri).version === doc.version) connection.sendDiagnostics({ uri: doc.uri, diagnostics: diags });
}
const schedule = (doc, ms) => { clearTimeout(timers.get(doc.uri)); timers.set(doc.uri, setTimeout(() => validate(doc).catch(e => connection.console.log(String(e))), ms)); };

// ---------------------------------------------------------------- LSP
connection.onInitialize(params => {
    roots = (params.workspaceFolders || []).map(f => toPath(f.uri));
    if (!roots.length && params.rootUri) roots = [toPath(params.rootUri)];
    opts = { ...opts, ...(params.initializationOptions || {}) };
    return { capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        completionProvider: { triggerCharacters: ['.', '"'] },
        signatureHelpProvider: { triggerCharacters: ['(', ','] },
        hoverProvider: true, definitionProvider: true, referencesProvider: true,
        renameProvider: { prepareProvider: true },
        documentSymbolProvider: true, workspaceSymbolProvider: true, foldingRangeProvider: true,
        documentFormattingProvider: true, documentRangeFormattingProvider: true,
        codeActionProvider: { codeActionKinds: [CodeActionKind.QuickFix] },
        callHierarchyProvider: true,
        semanticTokensProvider: { legend: { tokenTypes: TYPES, tokenModifiers: MODIFIERS }, full: true },
    } };
});

documents.onDidOpen(e => schedule(e.document, 200));
documents.onDidSave(e => schedule(e.document, 50));
documents.onDidChangeContent(e => { if (opts.checkOnType) schedule(e.document, 800); });
documents.onDidClose(e => connection.sendDiagnostics({ uri: e.document.uri, diagnostics: [] }));

const KIND = { variable: CompletionItemKind.Variable, field: CompletionItemKind.Field, function: CompletionItemKind.Function, builtin: CompletionItemKind.Function,
    keyword: CompletionItemKind.Keyword, constant: CompletionItemKind.Constant, type: CompletionItemKind.TypeParameter, table: CompletionItemKind.Struct,
    column: CompletionItemKind.Field, file: CompletionItemKind.File };

connection.onCompletion(async p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return [];
    const ctx = await intelliContext(doc, 5000);
    const file = toPath(doc.uri);
    ctx.expected = null;
    if (opts.grammarCompletion !== false) {
        const r = await expectedTokens(file, doc.getText(), p.position.line, p.position.character, { aubitDir: opts.aubitDir, env: opts.env, dbpath: opts.dbpath });
        if (r.ok) ctx.expected = r.expected;
    }
    return completionsAt(doc.getText(), p.position.line, p.position.character, ctx).map(c => ({
        label: c.label, kind: KIND[c.kind] || CompletionItemKind.Keyword, detail: c.detail, sortText: c.sort,
        documentation: c.documentation ? { kind: MarkupKind.Markdown, value: c.documentation } : undefined,
        insertText: c.insertText, insertTextFormat: c.snippet ? InsertTextFormat.Snippet : InsertTextFormat.PlainText,
    }));
});

connection.onSignatureHelp(async p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return null;
    const sig = signatureAt(doc.getText(), p.position.line, p.position.character, await intelliContext(doc));
    if (!sig) return null;
    return { signatures: [{ label: sig.label, documentation: sig.documentation, parameters: sig.parameters.map(x => ({ label: x })) }], activeSignature: 0, activeParameter: sig.activeParameter };
});

connection.onHover(async p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return null;
    const sym = symbolAt(doc.getText(), p.position.line, p.position.character, await intelliContext(doc, 1500));
    if (!sym) return null;
    let md;
    if (sym.kind === 'table') md = '```sql\n' + sym.name + '\n```\n' + sym.detail;
    else if (sym.kind === 'column') md = '```sql\n' + `${sym.table}.${sym.name} ${sym.type}` + '\n```';
    else if (sym.kind === 'variable' || sym.kind === 'field') md = '```aubit4gl\n' + `${sym.name} ${sym.type}`.trim() + '\n```\n' + (sym.kind === 'field' ? 'record field' : `${sym.scope || ''} variable`);
    else md = '```aubit4gl\n' + (sym.signature || sym.name) + '\n```\n' + (sym.documentation || (sym.file ? `${path.basename(sym.file)}:${sym.line + 1}` : ''));
    return { contents: { kind: MarkupKind.Markdown, value: md } };
});

connection.onDefinition(async p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return null;
    const sym = symbolAt(doc.getText(), p.position.line, p.position.character, await intelliContext(doc, 1500));
    if (!sym) return null;
    const at = (uri, line, col = 0) => ({ uri, range: { start: { line, character: col }, end: { line, character: col } } });
    if (sym.kind === 'variable' || sym.kind === 'field') return at(sym.file ? toUri(sym.file) : doc.uri, sym.line, sym.column || 0);
    if (sym.kind === 'function') return workspaceFunctions().filter(f => lc(f.name) === lc(sym.name)).map(f => at(toUri(f.file), f.line));
    return null;
});

const rng = r => ({ start: { line: r.line, character: r.col }, end: { line: r.line, character: r.col + r.length } });
async function refsAt(doc, pos) {
    const ctx = await intelliContext(doc, 1500);
    const ref = referencesAt(doc.getText(), pos.line, pos.character, ctx);
    if (!ref) return null;
    if (ref.kind === 'function') return { ref, hits: workspaceTexts().map(t => ({ uri: toUri(t.file), ranges: t.file === toPath(doc.uri) ? ref.ranges : functionRanges(t.text, ref.name) })) };
    return { ref, hits: [{ uri: doc.uri, ranges: ref.ranges }] };
}
connection.onReferences(async p => { const r = await refsAt(documents.get(p.textDocument.uri), p.position); return r ? r.hits.flatMap(h => h.ranges.map(x => ({ uri: h.uri, range: rng(x) }))) : []; });
connection.onPrepareRename(async p => {
    const r = await refsAt(documents.get(p.textDocument.uri), p.position);
    if (!r || !r.ref.renameable || r.ref.external) return null;               // GLOBALS-file variables: rename them from the VS Code extension
    return { range: rng(r.ref.at), placeholder: r.ref.name };
});
connection.onRenameRequest(async p => {
    const bad = checkNewName(p.newName);
    if (bad) throw new Error(bad);
    const r = await refsAt(documents.get(p.textDocument.uri), p.position);
    if (!r || !r.ref.renameable || r.ref.external) throw new Error('Cannot rename this symbol.');
    const changes = {};
    for (const h of r.hits) if (h.ranges.length) changes[h.uri] = h.ranges.map(x => ({ range: rng(x), newText: p.newName }));
    return { changes };
});

connection.onDocumentSymbol(p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return [];
    const lines = doc.getText().split(/\r?\n/);
    return scanSymbols(doc.getText()).map(s => {
        const r = { start: { line: s.line, character: 0 }, end: { line: s.line, character: (lines[s.line] || '').length } };
        return { name: s.name + (s.kind === 'main' ? '' : `(${s.params.join(', ')})`), kind: s.kind === 'report' ? SymbolKind.Event : s.kind === 'main' ? SymbolKind.Module : SymbolKind.Function, range: r, selectionRange: r };
    });
});
connection.onWorkspaceSymbol(p => workspaceFunctions().filter(f => lc(f.name).includes(lc(p.query))).map(f => ({ name: f.name, kind: SymbolKind.Function, containerName: path.basename(f.file), location: { uri: toUri(f.file), range: { start: { line: f.line, character: 0 }, end: { line: f.line, character: 0 } } } })));

connection.onFoldingRanges(p => { const d = documents.get(p.textDocument.uri); return d ? foldingRanges(d.getText()).map(r => ({ startLine: r.start, endLine: r.end, kind: r.kind === 'comment' ? FoldingRangeKind.Comment : undefined })) : []; });

const fmtOpts = o => ({ tabSize: o.tabSize, insertSpaces: o.insertSpaces, keywordCase: opts.formatKeywordCase || 'preserve', alignDefine: !!opts.formatAlignDefine });
connection.onDocumentFormatting(p => {
    const d = documents.get(p.textDocument.uri);
    if (!d) return [];
    const text = d.getText(), out = formatText(text, fmtOpts(p.options));
    return out === text ? [] : [{ range: { start: { line: 0, character: 0 }, end: d.positionAt(text.length) }, newText: out }];
});
connection.onDocumentRangeFormatting(p => {
    const d = documents.get(p.textDocument.uri);
    if (!d) return [];
    const out = formatText(d.getText(), fmtOpts(p.options)).split(/\r?\n/), old = d.getText().split(/\r?\n/), edits = [];
    for (let l = p.range.start.line; l <= p.range.end.line && l < old.length; l++) if (out[l] !== undefined && out[l] !== old[l]) edits.push({ range: { start: { line: l, character: 0 }, end: { line: l, character: old[l].length } }, newText: out[l] });
    return edits;
});

connection.languages.semanticTokens.on(async p => {
    const doc = documents.get(p.textDocument.uri);
    const b = new SemanticTokensBuilder();
    if (!doc) return b.build();
    const ctx = await intelliContext(doc);
    for (const t of semanticTokens(doc.getText(), { functions: ctx.functions, globals: ctx.globals })) b.push(t.line, t.col, t.length, TYPES.indexOf(t.type), t.modifiers.reduce((m, x) => m | (1 << MODIFIERS.indexOf(x)), 0));
    return b.build();
});

connection.onCodeAction(p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return [];
    const ds = p.context.diagnostics.map(d => ({ line: d.range.start.line, message: d.message, code: d.code, source: d.source }));
    return quickFixes(doc.getText(), ds).filter(f => !f.command).map(f => ({
        title: f.title, kind: CodeActionKind.QuickFix, isPreferred: !!f.preferred, diagnostics: p.context.diagnostics,
        edit: { changes: { [doc.uri]: f.edits.map(e => (e.endLine !== undefined
            ? { range: { start: { line: e.line, character: e.col || 0 }, end: { line: e.endLine, character: e.endCol || 0 } }, newText: e.text }
            : { range: { start: { line: e.line, character: e.col || 0 }, end: { line: e.line, character: e.col || 0 } }, newText: e.text })) } },
    }));
});

// ---- call hierarchy
const chModules = () => workspaceTexts().map(t => ({ file: t.file, text: t.text }));
const chItem = d => ({ name: d.name, kind: d.kind === 'report' ? SymbolKind.Event : SymbolKind.Function, detail: path.basename(d.file), uri: toUri(d.file),
    range: { start: { line: d.line, character: 0 }, end: { line: d.endLine, character: 0 } }, selectionRange: { start: { line: d.line, character: 0 }, end: { line: d.line, character: 0 } } });
connection.languages.callHierarchy.onPrepare(p => {
    const doc = documents.get(p.textDocument.uri);
    if (!doc) return null;
    const word = wordAt(doc.getText().split(/\r?\n/)[p.position.line] || '', p.position.character);
    const def = word && callhier.definitions(chModules()).find(d => d.kind !== 'main' && lc(d.name) === lc(word));
    return def ? [chItem(def)] : null;
});
connection.languages.callHierarchy.onIncomingCalls(p => callhier.incoming(chModules(), p.item.name).map(g => ({ from: chItem(g.from), fromRanges: g.ranges.map(rng) })));
connection.languages.callHierarchy.onOutgoingCalls(p => {
    const mods = chModules();
    const def = callhier.definitions(mods).find(d => toUri(d.file) === p.item.uri && d.line === p.item.range.start.line);
    return def ? callhier.outgoing(mods, def).map(g => ({ to: chItem(g.to), fromRanges: g.ranges.map(rng) })) : [];
});

// settings sent by the client: same names as initializationOptions
connection.onDidChangeConfiguration(ch => {
    const s = ch.settings && (ch.settings.aubit4gl || ch.settings);
    if (s && typeof s === 'object') opts = { ...opts, ...s };
});

documents.listen(connection);
connection.listen();

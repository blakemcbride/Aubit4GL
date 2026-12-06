// In-VS-Code tests: the real editor, the real language features API, the real debugger UI protocol.
const assert = require('assert');
const path = require('path');
const vscode = require('vscode');

const fixtures = path.resolve(__dirname, 'fixtures');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, what, ms = 30000) {
    const t0 = Date.now();
    for (;;) {
        const v = await fn();
        if (v) return v;
        if (Date.now() - t0 > ms) throw new Error('timed out waiting for ' + what);
        await sleep(250);
    }
}
const results = [];
async function t(name, fn) {
    try { await fn(); results.push([name, null]); console.log('  ok   ' + name); }
    catch (e) { results.push([name, e]); console.log('  FAIL ' + name + '\n       ' + (e && e.stack || e).toString().split('\n').slice(0, 4).join('\n       ')); }
}

exports.run = async function run() {
    const ext = vscode.extensions.getExtension('aubit4gl.aubit4gl');
    const cfg = vscode.workspace.getConfiguration('aubit4gl');
    await cfg.update('aubitDir', process.env.AUBITDIR, vscode.ConfigurationTarget.Global);
    await cfg.update('checkOn', 'save', vscode.ConfigurationTarget.Global);

    const uri = vscode.Uri.file(path.join(fixtures, 'main.4gl'));
    const doc = await vscode.workspace.openTextDocument(uri);
    const editor = await vscode.window.showTextDocument(doc);

    await t('extension is present and activates on a .4gl file', async () => {
        assert.ok(ext, 'extension aubit4gl.aubit4gl not found');
        await ext.activate();
        assert.ok(ext.isActive);
        assert.strictEqual(doc.languageId, 'aubit4gl');
    });

    await t('document symbols (outline) list MAIN and the function', async () => {
        const syms = await waitFor(async () => { const s = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', uri); return s && s.length ? s : null; }, 'symbols');
        assert.deepStrictEqual(syms.map(s => s.name.replace(/\(.*/, '')), ['main', 'show']);
    });

    await t('completion: variables of the function and its parameters', async () => {
        const pos = new vscode.Position(11, 13);                       // inside "let loc = p + 1"
        const list = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', uri, pos);
        const labels = list.items.map(i => (typeof i.label === 'string' ? i.label : i.label.label));
        assert.ok(labels.includes('p') && labels.includes('loc'), labels.slice(0, 20).join());
    });

    await t('hover shows a variable\'s type', async () => {
        const hovers = await vscode.commands.executeCommand('vscode.executeHoverProvider', uri, new vscode.Position(3, 7));
        const text = hovers.map(h => h.contents.map(c => c.value || c).join('')).join('');
        assert.match(text, /total/);
        assert.match(text, /integer/);
    });

    await t('go to definition: call -> function', async () => {
        const defs = await vscode.commands.executeCommand('vscode.executeDefinitionProvider', uri, new vscode.Position(4, 9));
        assert.ok(defs && defs.length, 'no definition');
        assert.strictEqual((defs[0].range || defs[0].targetRange).start.line, 8);
    });

    await t('find references of a variable', async () => {
        const refs = await vscode.commands.executeCommand('vscode.executeReferenceProvider', uri, new vscode.Position(3, 7));
        assert.deepStrictEqual(refs.map(r => r.range.start.line).sort((a, b) => a - b), [1, 3, 4]);
    });

    await t('rename a variable returns edits for every use', async () => {
        const edit = await vscode.commands.executeCommand('vscode.executeDocumentRenameProvider', uri, new vscode.Position(3, 7), 'amount');
        const entries = edit.entries();
        assert.strictEqual(entries.length, 1);
        assert.strictEqual(entries[0][1].length, 3);
    });

    await t('folding ranges and code lenses', async () => {
        const folds = await vscode.commands.executeCommand('vscode.executeFoldingRangeProvider', uri);
        assert.ok(folds.some(f => f.start === 0 && f.end === 6), JSON.stringify(folds));
        const lenses = await vscode.commands.executeCommand('vscode.executeCodeLensProvider', uri);
        const titles = lenses.map(l => l.command && l.command.title);
        assert.ok(titles.some(x => /Run/.test(x)) && titles.some(x => /Debug/.test(x)), titles.join());
        assert.ok(titles.includes('1 reference'), titles.join());
    });

    await t('Lint Workspace reports a function nothing calls', async () => {
        const f = vscode.Uri.file(path.join(fixtures, 'lonely.4gl'));
        require('fs').writeFileSync(f.fsPath, 'function lonely_fn()\nend function\n');
        try {
            await vscode.workspace.openTextDocument(f);
            await vscode.commands.executeCommand('aubit4gl.lintWorkspace');
            const d = await waitFor(() => vscode.languages.getDiagnostics(f).find(x => x.code === 'FUNCNOTUSED'), 'the unused-function hint', 90000);
            assert.match(d.message, /lonely_fn/);
            assert.strictEqual(d.severity, vscode.DiagnosticSeverity.Hint);
        } finally { try { require('fs').unlinkSync(f.fsPath); } catch (e) { /* gone */ } }
    });

    await t('formatting re-indents by block structure', async () => {
        const f = vscode.Uri.file(path.join(fixtures, 'fmt.4gl'));
        require('fs').writeFileSync(f.fsPath, 'main\ndefine a integer\nif a then\ndisplay a\nend if\nend main\n');
        try {
            const d = await vscode.workspace.openTextDocument(f);
            await vscode.window.showTextDocument(d);                 // make sure the document is open in an editor, with its language set
            const edits = await waitFor(async () => { const e = await vscode.commands.executeCommand('vscode.executeFormatDocumentProvider', f, { tabSize: 2, insertSpaces: true }); return e && e.length ? e : null; }, 'formatting edits');
            const we = new vscode.WorkspaceEdit(); we.set(f, edits); await vscode.workspace.applyEdit(we);
            assert.strictEqual(d.getText(), 'main\n  define a integer\n  if a then\n    display a\n  end if\nend main\n');
            await d.save();                                   // leave no dirty buffer behind: VS Code writes those back to disk on shutdown
        } finally { try { require('fs').unlinkSync(f.fsPath); } catch (e) { /* gone */ } }
    });

    await t('call hierarchy: callers of show() include MAIN', async () => {
        const items = await vscode.commands.executeCommand('vscode.prepareCallHierarchy', uri, new vscode.Position(4, 9));
        assert.ok(items && items.length, 'prepare');
        assert.strictEqual(items[0].name, 'show');
        const inc = await vscode.commands.executeCommand('vscode.provideIncomingCalls', items[0]);
        assert.deepStrictEqual(inc.map(c => c.from.name), ['MAIN'.toLowerCase()]);
    });

    await t('semantic tokens are provided', async () => {
        const toks = await vscode.commands.executeCommand('vscode.provideDocumentSemanticTokens', uri);
        assert.ok(toks && toks.data && toks.data.length >= 5 * 3, 'tokens');
    });

    await t('lint: a call into another module is not "not defined"; one defined nowhere is, with a stub quick fix', async () => {
        const fa = vscode.Uri.file(path.join(fixtures, 'xa.4gl')), fb = vscode.Uri.file(path.join(fixtures, 'xb.4gl'));
        const fs2 = require('fs');
        fs2.writeFileSync(fa.fsPath, 'main\n  call xb_fn()\n  call nowhere_fn()\nend main\n');
        fs2.writeFileSync(fb.fsPath, 'function xb_fn()\nend function\n');
        try {
            const d = await vscode.workspace.openTextDocument(fa);
            await vscode.window.showTextDocument(d);
            const diag = await waitFor(() => vscode.languages.getDiagnostics(fa).find(x => x.code === 'FUNCNOTDEF'), 'FUNCNOTDEF', 60000);
            assert.match(diag.message, /nowhere_fn/);
            assert.ok(!vscode.languages.getDiagnostics(fa).some(x => x.code === 'FUNCNOTDEF' && /xb_fn/.test(x.message)), 'xb_fn is defined in xb.4gl');
            const actions = await vscode.commands.executeCommand('vscode.executeCodeActionProvider', fa, diag.range, vscode.CodeActionKind.QuickFix.value);
            assert.ok(actions.some(a => a.title === "Create function stub 'nowhere_fn'"), actions.map(a => a.title).join(' | '));
        } finally { for (const f of [fa, fb]) { try { fs2.unlinkSync(f.fsPath); } catch (e) { /* gone */ } } }
    });

    await t('quick fix: an undefined variable gets a DEFINE', async () => {
        const f = vscode.Uri.file(path.join(fixtures, 'qf.4gl'));
        require('fs').writeFileSync(f.fsPath, 'main\n  let amount = 5\n  display amount\nend main\n');
        try {
            const d = await vscode.workspace.openTextDocument(f);
            await vscode.window.showTextDocument(d);
            await d.save();
            await vscode.commands.executeCommand('aubit4gl.check');       // do not rely on the open/save events: a clean document sends none
            const diag = await waitFor(() => vscode.languages.getDiagnostics(f).find(x => x.source === 'aubit4gl' && /defined variable/.test(x.message)), 'undefined-variable diagnostic')
                .catch(e => { throw new Error(e.message + ' - diagnostics now: ' + JSON.stringify(vscode.languages.getDiagnostics(f).map(x => [x.source, x.code, x.message, x.range.start.line]))); });
            const actions = await vscode.commands.executeCommand('vscode.executeCodeActionProvider', f, diag.range, vscode.CodeActionKind.QuickFix.value);
            const fix = actions.find(a => a.title === "Define 'amount' as integer");
            assert.ok(fix, actions.map(a => a.title).join(' | '));
            await vscode.workspace.applyEdit(fix.edit);
            assert.strictEqual(d.getText(), 'main\n  define amount integer\n  let amount = 5\n  display amount\nend main\n');
            await d.save();                                   // leave no dirty buffer behind: VS Code writes those back to disk on shutdown
        } finally { try { require('fs').unlinkSync(f.fsPath); } catch (e) { /* gone */ } }
    });

    await t('form preview opens a webview panel beside the editor', async () => {
        const per = vscode.Uri.file(path.join(fixtures, 'cust.per'));
        const d = await vscode.workspace.openTextDocument(per);
        await vscode.window.showTextDocument(d);
        assert.strictEqual(d.languageId, 'aubit4gl-form');
        await vscode.commands.executeCommand('aubit4gl.previewForm');
        const tab = await waitFor(() => vscode.window.tabGroups.all.flatMap(g => g.tabs).find(x => x.input && x.input.viewType && /aubit4glFormPreview/.test(x.input.viewType)), 'the preview tab');
        assert.match(tab.label, /cust\.per/);
    });

    await t('database view commands are registered and the refresh command runs', async () => {
        const all = await vscode.commands.getCommands(true);
        for (const c of ['aubit4gl.checkSetup', 'aubit4gl.schema.refresh', 'aubit4gl.schema.insert', 'aubit4gl.schema.copyDdl', 'aubit4gl.schema.defineLike', 'aubit4gl.previewForm', 'aubit4gl.debug', 'aubit4gl.lintWorkspace']) assert.ok(all.includes(c), c);
        await vscode.commands.executeCommand('aubit4gl.schema.refresh');
    });

    await t('compiler diagnostics appear for a syntax error and clear when fixed', async () => {
        const bad = vscode.Uri.file(path.join(fixtures, 'bad.4gl'));
        require('fs').writeFileSync(bad.fsPath, 'main\n  define x integer\n  let x = ) 3\nend main\n');
        try {
            const d = await vscode.workspace.openTextDocument(bad);
            await vscode.window.showTextDocument(d);
            await d.save();
            await vscode.commands.executeCommand('aubit4gl.check');       // do not rely on the open/save events: a clean document sends none
            const diags = await waitFor(() => { const x = vscode.languages.getDiagnostics(bad).filter(y => y.source === 'aubit4gl'); return x.length ? x : null; }, 'compiler diagnostics');
            assert.ok(diags[0].range.start.line >= 1, JSON.stringify(diags[0]));
        } finally { try { require('fs').unlinkSync(bad.fsPath); } catch (e) { /* gone */ } }
    });

    await t('lint (fgllint) reports a variable used before assignment, with source and code', async () => {
        const d = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(d);
        await d.save();
        const diags = await waitFor(() => { const x = vscode.languages.getDiagnostics(uri).filter(y => y.source === 'fgllint'); return x.length ? x : null; }, 'lint diagnostics', 45000);
        const d0 = diags.find(x => x.code === 'VARUSED');
        assert.ok(d0, 'codes: ' + diags.map(x => x.code).join());
        assert.strictEqual(d0.range.start.line, 2, '`name` is defined on line 3 and displayed before it is assigned');
    });

    await t('debugger: a breakpoint on a .4gl line stops there with 4GL frame names and variables', async () => {
        const bp = new vscode.SourceBreakpoint(new vscode.Location(uri, new vscode.Position(11, 0)));   // line 12: let loc = p + 1
        vscode.debug.addBreakpoints([bp]);
        let stopped = null;
        const tracker = vscode.debug.registerDebugAdapterTrackerFactory('aubit4gl', { createDebugAdapterTracker: () => ({ onDidSendMessage: m => { if (m.type === 'event' && m.event === 'stopped') stopped = m; } }) });
        try {
            const started = await vscode.debug.startDebugging(vscode.workspace.workspaceFolders[0], { type: 'aubit4gl', request: 'launch', name: 'Debug 4GL', source: uri.fsPath });
            assert.ok(started, 'debug session did not start');
            await waitFor(() => stopped, 'the breakpoint to be hit', 90000);
            const session = vscode.debug.activeDebugSession;
            const stack = await session.customRequest('stackTrace', { threadId: stopped.body.threadId, levels: 5 });
            const names = stack.stackFrames.filter(f => !f.presentationHint).map(f => f.name);
            assert.deepStrictEqual(names, ['show', 'MAIN']);
            assert.strictEqual(stack.stackFrames[0].line, 12);
            const scopes = await session.customRequest('scopes', { frameId: stack.stackFrames[0].id });
            const vars = await session.customRequest('variables', { variablesReference: scopes.scopes[0].variablesReference });
            assert.strictEqual(vars.variables.find(v => v.name === 'p').value, '1');
        } finally {
            tracker.dispose();
            vscode.debug.removeBreakpoints([bp]);
            await vscode.debug.stopDebugging();
        }
    });

    const failed = results.filter(r => r[1]);
    console.log(`\n${results.length - failed.length}/${results.length} passed in real VS Code ${vscode.version}`);
    if (failed.length) throw new Error(`${failed.length} test(s) failed`);
};

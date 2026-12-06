'use strict';
const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const { checkFile, resolveTypes, expectedTokens, expectedFormTokens, lintModules, callGraphModules, buildDebug, compileFormsJson, formToJson, runSql, aubitEnv } = require('./src/runner');
const { levelOf, applyRules, UNNECESSARY } = require('./src/lint');
const { resolveLaunch } = require('./src/debugconfig');
const { quickFixes } = require('./src/quickfix');
const { foldingRanges } = require('./src/folding');
const { extractFunction } = require('./src/extract');
const { formatText } = require('./src/format');
const { moduleClosure } = require('./src/closure');
const projectLib = require('./src/project');
const crypto = require('crypto');
const callhier = require('./src/callhier');
const setup = require('./src/setup');
const callgraph = require('./src/callgraph');
const webui = require('./src/webui');
const { semanticTokens, TYPES: SEM_TYPES, MODIFIERS: SEM_MODS } = require('./src/semantic');
const sqlrun = require('./src/sqlrun');
const { unusedFunctions } = require('./src/unused');
const { tableNodes, columnNodes, ddlOf, defineLike } = require('./src/schematree');
const { renderForm, pageHtml, errorBody, fieldLine } = require('./src/formpreview');
const os = require('os');
const net = require('net');
const { loadSchema } = require('./src/schema');
const { databaseOf } = require('./src/database');
const { scanSymbols, wordAt } = require('./src/symbols');
const { analyze } = require('./src/scope');
const { completionsAt, formCompletionsAt, signatureAt, symbolAt } = require('./src/intellisense');
const { globalVarsFor } = require('./src/globals');
const { usesLike } = require('./src/resolve');
const { formsFor, parseForm, formNamesIn, findForm } = require('./src/forms');
const { formFieldRanges, codeFieldRefs } = require('./src/formrename');
const formlayout = require('./src/formlayout');
const { referencesAt, variableRanges, functionRanges, checkNewName } = require('./src/references');
const { resolveGlobalsFile } = require('./src/globals');

const LANGS = ['aubit4gl', 'aubit4gl-form'];
const lc = s => String(s).toLowerCase();
let diagnostics;
/** Developer aid: AUBIT4GL_DEBUG_LOG=<file> appends a line per compile/lint/check event (not shown to users). */
const dbg = m => { if (process.env.AUBIT4GL_DEBUG_LOG) { try { fs.appendFileSync(process.env.AUBIT4GL_DEBUG_LOG, `${new Date().toISOString()} ${m}\n`); } catch (e) { /* ignore */ } } };
let lintDiagnostics;
let projectDiagnostics;
let linter = lintModules;
const lintRunning = new Map();   // uri -> generation
const timers = new Map();
const running = new Map();   // uri -> generation, so a slow old check can't overwrite a newer one
let output;

function cfg() {
    const c = vscode.workspace.getConfiguration('aubit4gl');
    return {
        aubitDir: c.get('aubitDir') || process.env.AUBITDIR || '',
        env: c.get('env') || {},
        checkOn: c.get('checkOn') || 'save',
        dbpath: c.get('dbpath') || [],
        resolveLike: c.get('resolveLike') !== false,
        schemaCompletion: c.get('schemaCompletion') !== false,
        grammarCompletion: c.get('grammarCompletion') !== false,
        lint: c.get('lint') || 'save',
        autoModules: c.get('autoModules') !== false,
        formatKeywordCase: c.get('format.keywordCase') || 'preserve',
        formatAlignDefine: c.get('format.alignDefine') === true,
        lintRules: c.get('lintRules') || {},
        nodePath: c.get('nodePath') || '',
        webUiBrowser: c.get('webUiBrowser') || 'simpleBrowser',
        lintMinSeverity: c.get('lintMinSeverity') || 1,
        database: c.get('database') || '',
    };
}

async function check(doc) {
    if (!LANGS.includes(doc.languageId) || doc.uri.scheme !== 'file') return;
    const key = doc.uri.toString();
    const gen = (running.get(key) || 0) + 1;
    running.set(key, gen);
    const c = cfg();
    dbg(`check start ${path.basename(doc.uri.fsPath)} gen=${gen} len=${doc.getText().length} head=${JSON.stringify(doc.getText().slice(0, 70))}`);
    const r = await checkFile(doc.uri.fsPath, doc.getText(), { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath });
    dbg(`check done ${path.basename(doc.uri.fsPath)} gen=${gen} current=${running.get(key)} ok=${r.ok} diags=${r.diagnostics.length} unavailable=${r.unavailable || ''} raw=${JSON.stringify((r.raw || '').slice(0, 160))}`);
    if (running.get(key) !== gen) return;                 // superseded
    if (r.unavailable) {
        diagnostics.set(doc.uri, []);
        output.appendLine(`[check ${path.basename(doc.uri.fsPath)}] ${r.unavailable}`);
        return;
    }
    diagnostics.set(doc.uri, r.diagnostics.map(d => {
        const line = Math.min(d.line, Math.max(0, doc.lineCount - 1));
        const range = doc.lineAt(line).range;            // the compiler's column is unreliable: mark the line
        const diag = new vscode.Diagnostic(range, d.message,
            d.severity === 'error' ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning);
        diag.source = 'aubit4gl';
        return diag;
    }));
}

/**
 * fgllint findings as warnings (source "fgllint", code = the lint code). Run on save for the saved module, or for the
 * whole workspace with the command: the linter checks calls across the modules it is given, so the workspace run also
 * finds wrong parameter counts and reports started in one module and defined in another.
 */
function lintDiagnosticsFor(doc, findings) {
    return applyRules(findings, cfg().lintRules).filter(f => f.line < doc.lineCount).map(f => {
        const ln = doc.lineAt(f.line);
        const start = ln.text ? ln.text.length - ln.text.trimStart().length : 0;
        const level = f.level;
        const sev = level === 'error' ? vscode.DiagnosticSeverity.Error : level === 'warning' ? vscode.DiagnosticSeverity.Warning
            : level === 'info' ? vscode.DiagnosticSeverity.Information : vscode.DiagnosticSeverity.Hint;
        const d = new vscode.Diagnostic(new vscode.Range(f.line, start, f.line, Math.max(start, ln.text ? ln.text.length : 0)), f.message, sev);
        d.source = 'fgllint';
        d.code = f.code;
        if (UNNECESSARY.has(f.code) && vscode.DiagnosticTag) d.tags = [vscode.DiagnosticTag.Unnecessary];
        return d;
    });
}

/**
 * The modules to lint together with this one: the ones it needs (its calls found in other workspace modules), so cross-module checks
 * (undefined function, parameter counts) are right. fgllint refuses two modules with the same name, and a very large closure is not
 * worth compiling on every save: then only this module is linted and the cross-module "not defined" finding is dropped (`partial`).
 */
async function lintSet(doc) {
    const self = { file: doc.uri.fsPath, text: doc.getText() };
    if (!cfg().autoModules) return { mods: [self], partial: true };
    const files = await neededModules(self.file);
    const texts = new Map((await workspaceTexts()).map(t => [t.uri.fsPath, t.text]));
    const mods = [self], names = new Set([path.basename(self.file)]);
    for (const f of files.slice(1)) {
        if (names.has(path.basename(f)) || !texts.has(f)) continue;
        const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === f);
        mods.push({ file: f, text: open ? open.getText() : texts.get(f) });
        names.add(path.basename(f));
    }
    if (mods.length > 40) return { mods: [self], partial: true };
    return { mods, partial: false };
}

/** The module sets to lint a document with: one per project program it belongs to, else the set found from its calls. */
async function lintSets(doc) {
    const file = doc.uri.fsPath;
    const progs = projectLib.programsContaining(await projectPrograms(), file).slice(0, 4);
    if (!progs.length) return [await lintSet(doc)];
    const sets = [];
    for (const p of progs) {
        const mods = [{ file, text: doc.getText() }];
        for (const f of await programModules(p)) {
            if (f === file) continue;
            const text = readModuleText(f);
            if (text !== null) mods.push({ file: f, text });
        }
        sets.push({ mods, partial: false });
    }
    return sets;
}

async function lintDocument(doc) {
    if (doc.languageId !== 'aubit4gl' || doc.uri.scheme !== 'file' || cfg().lint === 'off') return;
    const key = doc.uri.toString();
    const gen = (lintRunning.get(key) || 0) + 1;
    lintRunning.set(key, gen);
    const c = cfg();
    const base = path.basename(doc.uri.fsPath);
    const findings = [], seen = new Set();
    let anyOk = false;
    for (const { mods, partial } of await lintSets(doc)) {
        const r = await linter(mods, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, minSeverity: c.lintMinSeverity });
        if (lintRunning.get(key) !== gen) return;
        if (!r.ok) { output.appendLine(`[lint ${base}] ${r.reason}`); continue; }
        anyOk = true;
        if (r.skipped && r.skipped.includes(doc.uri.fsPath)) { lintDiagnostics.set(doc.uri, []); return; }          // does not compile: the compiler's errors say why
        // a function defined in a module that was not part of this run would be reported as "not defined": only trust that code with the whole set
        const incomplete = partial || (r.skipped && r.skipped.length > 0);
        for (const f of r.findings.filter(f => f.module === base && !(incomplete && f.code === 'FUNCNOTDEF'))) {
            const k = `${f.code}|${f.line}|${f.message}`;
            if (!seen.has(k)) { seen.add(k); findings.push(f); }
        }
    }
    lintDiagnostics.set(doc.uri, anyOk ? lintDiagnosticsFor(doc, findings) : []);
}

/** Lint every program of the project file(s) with its own module set; a module in several programs gets the findings of each. */
async function lintPrograms(progs) {
    const c = cfg();
    const perFile = new Map();               // file -> {findings, seen}
    const unusedIn = new Map();              // file -> Map(name -> in how many of its programs the function is unused)
    const inPrograms = new Map();            // file -> number of programs it is in
    const skippedAll = new Set();
    const cancelled = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Aubit 4GL: linting programs', cancellable: true }, async (progress, token) => {
        const cancel = { cancelled: false, proc: null };
        token.onCancellationRequested(() => { cancel.cancelled = true; if (cancel.proc) { try { cancel.proc.kill('SIGKILL'); } catch (e) { /* gone */ } } });
        for (let i = 0; i < progs.length; i++) {
            const p = progs[i];
            const mods = [];
            for (const f of await programModules(p)) { const text = readModuleText(f); if (text !== null) mods.push({ file: f, text }); }
            const r = await linter(mods, {
                aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, minSeverity: c.lintMinSeverity, timeoutMs: 120000, cancel,
                onProgress: (n, total, file) => progress.report({ message: `${p.name} (${i + 1}/${progs.length}): ${n + 1}/${total} ${path.basename(file)}` })
            });
            if (r.cancelled) return true;
            if (!r.ok) { output.appendLine(`[lint ${p.name}] ${r.reason}`); continue; }
            for (const f of r.skipped || []) skippedAll.add(f);
            const unused = unusedFunctions(mods);
            for (const m of mods) {
                inPrograms.set(m.file, (inPrograms.get(m.file) || 0) + 1);
                const e = perFile.get(m.file) || { findings: [], seen: new Set() };
                perFile.set(m.file, e);
                for (const f of r.findings.filter(f => f.module === path.basename(m.file))) {
                    const k = `${f.code}|${f.line}|${f.message}`;
                    if (!e.seen.has(k)) { e.seen.add(k); e.findings.push(f); }
                }
                const um = unusedIn.get(m.file) || new Map();
                unusedIn.set(m.file, um);
                for (const un of unused.filter(x => x.file === m.file)) um.set(un.name, { n: ((um.get(un.name) || {}).n || 0) + 1, line: un.line });
            }
        }
        return false;
    });
    if (cancelled) { vscode.window.showInformationMessage('Lint cancelled.'); return; }
    lintDiagnostics.clear();
    let total = 0;
    for (const [file, e] of perFile) {
        const uri = vscode.Uri.file(file);
        const doc = vscode.workspace.textDocuments.find(d => d.uri.fsPath === file) || await vscode.workspace.openTextDocument(uri);
        const ds = lintDiagnosticsFor(doc, e.findings);
        for (const [name, u] of unusedIn.get(file) || []) {
            if (u.n !== inPrograms.get(file) || u.line >= doc.lineCount) continue;            // unused in every program the module is part of
            const d = new vscode.Diagnostic(doc.lineAt(u.line).range, `Function '${name}' is never called in ${inPrograms.get(file) > 1 ? 'any program that includes this module' : 'its program'} (it may be called dynamically)`, vscode.DiagnosticSeverity.Hint);
            d.source = 'aubit4gl'; d.code = 'FUNCNOTUSED';
            if (vscode.DiagnosticTag) d.tags = [vscode.DiagnosticTag.Unnecessary];
            ds.push(d);
        }
        total += ds.length;
        lintDiagnostics.set(uri, ds);
    }
    const note = skippedAll.size ? ` ${skippedAll.size} module(s) did not compile and were skipped.` : '';
    vscode.window.showInformationMessage(`fgllint: ${total} finding(s) in ${perFile.size} module(s) of ${progs.length} program(s).${note}`);
}

async function lintWorkspace() {
    const progs = await projectPrograms();
    if (progs.length) return lintPrograms(progs);
    const c = cfg();
    const uris = (await vscode.workspace.findFiles('**/*.4gl', '**/node_modules/**', 2000)).filter(u => !/^\.a4gl(check|resolve|lint)-/.test(path.basename(u.fsPath)));
    const texts = await workspaceTexts();
    const mods = uris.map(u => ({ file: u.fsPath, text: (texts.find(t => t.uri.fsPath === u.fsPath) || {}).text || '' }));
    const r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Aubit 4GL: linting', cancellable: true }, (progress, token) => {
        const cancel = { cancelled: false, proc: null };
        token.onCancellationRequested(() => { cancel.cancelled = true; if (cancel.proc) { try { cancel.proc.kill('SIGKILL'); } catch (e) { /* gone */ } } });
        let last = 0;
        return linter(mods, {
            aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, minSeverity: c.lintMinSeverity, timeoutMs: 120000, cancel,
            onProgress: (n, total, file) => { progress.report({ increment: 100 / total, message: `${n + 1}/${total} ${path.basename(file)}` }); last = n; }
        });
    });
    if (r.cancelled) { vscode.window.showInformationMessage('Lint cancelled.'); return; }
    if (!r.ok) { vscode.window.showWarningMessage(`Lint failed: ${r.reason}`); return; }
    lintDiagnostics.clear();
    const unused = unusedFunctions(mods);
    let total = 0;
    for (const u of uris) {
        const doc = vscode.workspace.textDocuments.find(d => d.uri.fsPath === u.fsPath) || await vscode.workspace.openTextDocument(u);
        const ds = lintDiagnosticsFor(doc, r.findings.filter(f => f.module === path.basename(u.fsPath)));
        for (const un of unused.filter(x => x.file === u.fsPath)) {
            if (un.line >= doc.lineCount) continue;
            const d = new vscode.Diagnostic(doc.lineAt(un.line).range, `Function '${un.name}' is never called in the workspace (it may be called dynamically)`, vscode.DiagnosticSeverity.Hint);
            d.source = 'aubit4gl'; d.code = 'FUNCNOTUSED';
            if (vscode.DiagnosticTag) d.tags = [vscode.DiagnosticTag.Unnecessary];
            ds.push(d);
        }
        total += ds.length;
        lintDiagnostics.set(u, ds);
    }
    const note = r.skipped && r.skipped.length ? ` ${r.skipped.length} module(s) did not compile and were skipped.` : '';
    vscode.window.showInformationMessage(`fgllint: ${total} finding(s) in ${mods.length - (r.skipped || []).length} module(s).${note}`);
}

// ---- the project file (aubit4gl.json): which modules make up which program (src/project.js)
let projectCache = null;
const chosenProgram = new Map();                 // module path -> "projectfile|program" the user picked for it
function invalidateProjects() { projectCache = null; }
function readModuleText(f) {
    const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === f);
    if (open) return open.getText();
    try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; }
}
/** Every program of every aubit4gl.json in the workspace (problems in the files are shown on them as warnings). */
async function projectPrograms() {
    if (projectCache && Date.now() - projectCache.at < 30000) return projectCache.programs;
    const uris = (await vscode.workspace.findFiles('**/' + projectLib.FILE, '**/node_modules/**', 50)).filter(u => path.basename(u.fsPath) === projectLib.FILE);
    const programs = [];
    if (projectDiagnostics) projectDiagnostics.clear();
    for (const u of uris) {
        const text = readModuleText(u.fsPath);
        if (text === null) continue;
        const { project, errors } = projectLib.parseProject(text);
        const problems = [...errors];
        if (project) for (const p of projectLib.resolvePrograms(project, path.dirname(u.fsPath))) {
            for (const m of p.problems) problems.push(`program ${p.name}: ${m}`);
            programs.push({ ...p, projectFile: u.fsPath });
        }
        if (projectDiagnostics) projectDiagnostics.set(u, problems.map(m => { const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), m, vscode.DiagnosticSeverity.Warning); d.source = 'aubit4gl'; return d; }));
    }
    projectCache = { at: Date.now(), programs };
    return programs;
}
/** A program's modules, main first: the listed ones, or (no "modules" in the file) the ones found from the calls. */
/** What a program adds to its .4gl modules: files given to 4glpc as they are (forms, C), forms built into it, and link arguments. */
function programExtras(p) {
    if (!p) return { files: [], embedForms: [], libs: [] };
    return { files: [...(p.forms || []), ...(p.cfiles || [])], embedForms: p.embedForms || [], libs: p.libs || [] };
}
async function programModules(p) { return p.auto ? closureModules(p.main) : p.modules.slice(); }

/**
 * What to build / run / debug for a module: with a project file, the program it belongs to (asking which when it belongs to several,
 * and remembering the answer); without one, the module itself. Returns null when the user cancels the question.
 */
async function runTarget(file) {
    const f = path.resolve(file);
    const progs = projectLib.programsContaining(await projectPrograms(), f);
    if (!progs.length) return { main: file, program: null };
    let p = progs[0];
    if (progs.length > 1) {
        const key = x => `${x.projectFile}|${x.name}`;
        p = progs.find(x => key(x) === chosenProgram.get(f));
        if (!p) {
            const pick = await vscode.window.showQuickPick(progs.map(x => ({ label: x.name, description: vscode.workspace.asRelativePath(x.main), x })), { placeHolder: `${path.basename(f)} is part of several programs - which one?` });
            if (!pick) return null;
            p = pick.x;
            chosenProgram.set(f, key(p));
        }
    }
    return { main: p.main, program: p, modules: await programModules(p) };
}

/** The modules a program needs, from the calls it makes (see src/closure.js); the main module first. */
async function closureModules(mainFile) {
    const texts = await workspaceTexts();
    const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === mainFile);
    const mods = texts.map(t => ({ file: t.uri.fsPath, text: open && t.uri.fsPath === mainFile ? open.getText() : t.text }));
    if (!mods.some(m => m.file === mainFile)) mods.push({ file: mainFile, text: open ? open.getText() : '' });
    return moduleClosure(mainFile, mods);
}
/** The modules of the program whose main module is this one (project file), else found from the calls. */
async function neededModules(mainFile) {
    const prog = (await projectPrograms()).find(p => p.main === path.resolve(mainFile));
    return prog ? programModules(prog) : closureModules(mainFile);
}

/**
 * Fingerprint of everything a debug build depends on: the text of each module (open editors count), the GLOBALS files they include,
 * and the compiler binary. Equal fingerprint + the program still on disk = no need to rebuild.
 */
function buildFingerprint(sources) {
    const h = crypto.createHash('sha1');
    const c = cfg();
    const readText = f => { const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === f); if (open) return open.getText(); try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
    const seen = new Set();
    const add = (f, depth = 0) => {
        if (seen.has(f) || depth > 4) return;
        seen.add(f);
        const text = readText(f);
        h.update(f + '\0' + text + '\0');
        for (const g of analyze(text).globalFiles) { const gf = resolveGlobalsFile(g.file, path.dirname(f), c.dbpath); if (gf) add(gf, depth + 1); }
    };
    sources.forEach(f => add(f));
    try { h.update(String(fs.statSync(path.join(c.aubitDir || '', 'bin', '4glc')).mtimeMs)); } catch (e) { /* no compiler: the build will say so */ }
    h.update(JSON.stringify(c.env || {}) + (c.dbpath || []).join(':'));
    return h.digest('hex');
}
const stampOf = program => `${program}.stamp`;

// ---- debugging: gdb's DAP server behind a filter that speaks 4GL (src/dap-proxy.js)
let debugBuilder = buildDebug;
function onPath(cmd) {
    return (process.env.PATH || '').split(path.delimiter).some(d => { try { return fs.statSync(path.join(d, cmd)).isFile(); } catch (e) { return false; } });
}
function freePort() {
    return new Promise((resolve, reject) => { const srv = net.createServer(); srv.listen(0, '127.0.0.1', () => { const p = srv.address().port; srv.close(() => resolve(p)); }); srv.on('error', reject); });
}
async function resolveDebugConfig(folder, config) {
    const c = cfg();
    const active = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
    // with a project file: the program the active module belongs to (its main, modules, arguments and environment); launch.json still wins
    const target = active && active.languageId === 'aubit4gl' ? await runTarget(active.uri.fsPath) : { main: null, program: null };
    if (target === null) return undefined;
    if (target.program) {
        const p = target.program;
        config = { source: p.main, sources: [...target.modules.filter(f => f !== p.main), ...programExtras(p).files], cwd: p.cwd, args: p.args, env: p.env, ...config };
    }
    const extras = programExtras(target.program);
    const r = await resolveLaunch(config, {
        activeFile: target.main || (active && active.languageId === 'aubit4gl' ? active.uri.fsPath : null),
        closure: c.autoModules ? neededModules : null,
        upToDate: (program, sources) => { try { return fs.existsSync(program) && fs.readFileSync(stampOf(program), 'utf8') === buildFingerprint([...sources, ...extras.embedForms, ...extras.libs]); } catch (e) { return false; } },
        markBuilt: (program, sources) => { try { fs.writeFileSync(stampOf(program), buildFingerprint([...sources, ...extras.embedForms, ...extras.libs])); } catch (e) { /* not fatal */ } },
        tmpdir: os.tmpdir(),
        env: aubitEnv(c.aubitDir, c.env),
        build: (sources, out, o) => { output.appendLine(`[debug] building ${sources.map(f => path.basename(f)).join(' ')} with debug info`); return debugBuilder(sources, out, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, embedForms: extras.embedForms, extra: extras.libs, ...o }); },
        which: onPath,
        freePort,
        startTerminal: (cmd, o) => { const t = vscode.window.createTerminal({ name: 'Aubit 4GL Debug', cwd: o.cwd, env: o.env }); t.show(true); t.sendText(cmd); },
    });
    for (const w of r.warnings) vscode.window.showWarningMessage(w);
    if (r.error) { output.appendLine(`[debug] ${r.error}`); vscode.window.showErrorMessage(r.error.split('\n')[0]); return undefined; }
    return r.config;
}

// ---- renaming a form field: the form (layout, attributes, screen records) and every module that opens the form
/** All the places a field tag is written: the form itself and the field positions in the modules that open it. */
async function fieldHits(perFile, name) {
    const hits = [];
    const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === perFile);
    let perText = open ? open.getText() : null;
    if (perText === null) { try { perText = fs.readFileSync(perFile, 'utf8'); } catch (e) { return hits; } }
    const form = parseForm(perText);
    hits.push({ uri: vscode.Uri.file(perFile), ranges: formFieldRanges(perText, name) });
    const base = path.basename(perFile).replace(/\.per$/i, '');
    for (const t of await workspaceTexts()) {
        if (!formNamesIn(t.text).some(n => path.basename(n) === base)) continue;
        const refs = codeFieldRefs(t.text, [name], form.screenRecords.map(r => r.name)).map(r => ({ line: r.line, col: r.col, length: r.length }));
        if (refs.length) hits.push({ uri: t.uri, ranges: refs });
    }
    return hits;
}
async function fieldRenameTarget(doc, pos) {
    const word = wordAt(doc.lineAt(pos.line).text, pos.character);
    if (!word) return null;
    if (doc.languageId === 'aubit4gl-form') {
        const f = parseForm(doc.getText()).fields.find(x => lc(x.name) === lc(word));
        const here = f && formFieldRanges(doc.getText(), f.name).find(r => r.line === pos.line && pos.character >= r.col && pos.character <= r.col + r.length);
        return here ? { perFile: doc.uri.fsPath, name: f.name, range: here } : null;
    }
    const forms = formsFor(doc.getText(), path.dirname(doc.uri.fsPath), cfg().dbpath);
    const names = forms.fields.map(f => f.name);
    const ref = codeFieldRefs(doc.getText(), names, forms.screenRecords.map(r => r.name)).find(r => r.line === pos.line && pos.character >= r.col && pos.character <= r.col + r.length);
    const def = ref && forms.fields.find(f => lc(f.name) === ref.name && f.file);
    return def ? { perFile: def.file, name: def.name, range: ref } : null;
}
const fieldRenameProvider = {
    async prepareRename(doc, pos) {
        const t = await fieldRenameTarget(doc, pos);
        if (!t) throw new Error('There is nothing renameable here.');
        return { range: new vscode.Range(t.range.line, t.range.col, t.range.line, t.range.col + t.range.length), placeholder: t.name };
    },
    async provideRenameEdits(doc, pos, newName) {
        const bad = checkNewName(newName);
        if (bad) throw new Error(bad);
        const t = await fieldRenameTarget(doc, pos);
        if (!t) throw new Error('Cannot rename this symbol.');
        const edit = new vscode.WorkspaceEdit();
        for (const h of await fieldHits(t.perFile, t.name)) for (const r of h.ranges) edit.replace(h.uri, new vscode.Range(r.line, r.col, r.line, r.col + r.length), newName);
        return edit;
    },
};

// ---- Explorer view of the database schema (tables, views, columns) for the file being edited
let schemaView = null;
const schemaChanged = () => { if (schemaView) schemaView.emitter.fire(undefined); };
let schemaDb = null;                 // database shown (from the active .4gl file's DATABASE statement or aubit4gl.database)
const schemaProvider = {
    getTreeItem: n => {
        const collapsible = n.kind === 'column' ? vscode.TreeItemCollapsibleState.None : vscode.TreeItemCollapsibleState.Collapsed;
        const item = new vscode.TreeItem(n.label, collapsible);
        item.description = n.description;
        item.tooltip = n.tooltip;
        item.contextValue = n.kind;
        item.iconPath = new vscode.ThemeIcon(n.kind === 'column' ? 'symbol-field' : n.kind === 'view' ? 'eye' : 'table');
        return item;
    },
    async getChildren(n) {
        if (n) return n.kind === 'column' ? [] : columnNodes(n);
        const c = cfg();
        const ed = vscode.window.activeTextEditor;
        if (ed && ed.document.languageId === 'aubit4gl') schemaDb = schemaDatabase(ed.document) || schemaDb;
        schemaDb = schemaDb || c.database || null;
        if (!schemaDb) return [];
        const cached = schemaCache.get(schemaDb);
        const schema = cached ? cached.schema : await loadSchemaFor(schemaDb);
        vscode.commands.executeCommand('setContext', 'aubit4gl.hasSchema', !!schema);
        if (schemaView && schemaView.view) schemaView.view.description = schemaDb;
        return tableNodes(schema);
    },
};
function insertText(text) {
    const ed = vscode.window.activeTextEditor;
    if (ed) ed.edit(b => b.replace(ed.selection, text));
}
function schemaTable(n) { const cached = schemaCache.get(schemaDb); return cached && cached.schema.tables.get(String(n.name).toLowerCase()); }

// ---- run SQL (selection, or the paragraph at the cursor) with adbaccess; results in a panel beside the editor
let sqlPanel = null;
let sqlRunner = runSql;
async function runSqlCommand() {
    const ed = vscode.window.activeTextEditor;
    if (!ed) { vscode.window.showWarningMessage('Open a file and select the SQL to run.'); return; }
    const doc = ed.document;
    const pick = sqlrun.sqlToRun(doc.getText(), doc.getText(ed.selection), ed.selection.active.line, { fourgl: doc.languageId === 'aubit4gl' });
    if (pick.error) { vscode.window.showWarningMessage(pick.error); return; }
    let database = (doc.languageId === 'aubit4gl' ? schemaDatabase(doc) : databaseOf(doc.getText(), path.dirname(doc.uri.fsPath), cfg().dbpath)) || cfg().database;
    if (!database) database = await vscode.window.showInputBox({ prompt: 'Database to run the SQL against' });
    if (!database) return;
    if (sqlrun.needsConfirmation(pick.sql)) {
        const ok = await vscode.window.showWarningMessage(`This statement changes data or the schema. Run it against "${database}"?\n\n${pick.sql.slice(0, 300)}`, { modal: true }, 'Run');
        if (ok !== 'Run') return;
    }
    await executeSql(database, pick.sql);
}

/** Run SQL and show the rows in the result panel; remembered in the history. */
async function executeSql(database, sql) {
    const c = cfg();
    rememberQuery(database, sql);
    const r = await sqlRunner(database, sql, { aubitDir: c.aubitDir, env: c.env });
    if (!sqlPanel) {
        sqlPanel = vscode.window.createWebviewPanel('aubit4glSqlResult', 'SQL result', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, {});
        sqlPanel.onDidDispose(() => { sqlPanel = null; });
    }
    sqlPanel.title = `SQL: ${database}`;
    const escape = x => x.replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
    sqlPanel.webview.html = sqlrun.pageHtml(r.ok ? sqlrun.resultsHtml(sqlrun.parseAdbaccess(r.output), { sql, database }) : `<div class="err">${escape(r.output)}</div>`);
    if (/\b(create|drop|alter|rename)\b/i.test(sql)) { schemaCache.delete(database); schemaChanged(); }       // the schema may have changed
}

/** The last queries run (per workspace), newest first, for "Run SQL from History". */
let extensionState = null;
function rememberQuery(database, sql) {
    if (!extensionState) return;
    const list = (extensionState.get('aubit4gl.sqlHistory') || []).filter(q => !(q.database === database && q.sql === sql));
    list.unshift({ database, sql, at: Date.now() });
    extensionState.update('aubit4gl.sqlHistory', list.slice(0, 30));
}
async function runFromHistory() {
    const list = extensionState ? extensionState.get('aubit4gl.sqlHistory') || [] : [];
    if (!list.length) { vscode.window.showInformationMessage('No SQL has been run yet.'); return; }
    const pick = await vscode.window.showQuickPick(list.map(q => ({ label: q.sql.replace(/\s+/g, ' ').slice(0, 100), description: q.database, q })), { placeHolder: 'Run again' });
    if (!pick) return;
    if (sqlrun.needsConfirmation(pick.q.sql)) {
        const ok = await vscode.window.showWarningMessage(`This statement changes data or the schema. Run it against "${pick.q.database}"?\n\n${pick.q.sql.slice(0, 300)}`, { modal: true }, 'Run');
        if (ok !== 'Run') return;
    }
    await executeSql(pick.q.database, pick.q.sql);
}

/** Browse a table from the database view: its first rows. */
async function browseTable(n) {
    if (!n || !schemaDb) return;
    const t = schemaTable(n);
    if (!t) return;
    await executeSql(schemaDb, `select first 200 * from ${t.name};`);
}

// ---- refactor: extract the selected statements into a new function
async function extractCommand(uri, startLine, endLine) {
    const doc = vscode.workspace.textDocuments.find(d => d.uri.toString() === uri.toString()) || await vscode.workspace.openTextDocument(uri);
    const name = await vscode.window.showInputBox({ prompt: 'Name of the new function', value: 'extracted' });
    if (!name) return;
    const r = extractFunction(doc.getText(), startLine, endLine, name.trim());
    if (r.error) { vscode.window.showWarningMessage(`Cannot extract: ${r.error}`); return; }
    const edit = new vscode.WorkspaceEdit();
    for (const e of r.edits) {
        if (e.endLine !== undefined) edit.replace(uri, new vscode.Range(e.line, 0, e.endLine, 0), e.text);
        else edit.insert(uri, new vscode.Position(e.line, 0), e.text);
    }
    await vscode.workspace.applyEdit(edit);
}

// ---- Run in Web UI: build the program, serve it from the developer web server (node/server-dev.js), open it signed in
let webUi = null;
let webUiStatus = null;
let webUiFactory = o => new webui.WebUi(o);
let webUiBuilder = buildDebug;
let webUiForms = compileFormsJson;
async function runInWebUi() {
    const ed = vscode.window.activeTextEditor;
    if (!ed || ed.document.languageId !== 'aubit4gl') { vscode.window.showWarningMessage('Open the main .4gl file of the program first.'); return; }
    await ed.document.save();
    const c = cfg();
    const target = await runTarget(ed.document.uri.fsPath);
    if (target === null) return;
    const file = target.main;
    const name = target.program ? webui.programName(path.join(path.dirname(file), target.program.name + '.4gl')) : webui.programName(file);
    const dir = target.program ? target.program.cwd : path.dirname(file);
    const out = path.join(os.tmpdir(), `a4gl-webui-${process.pid}`, name);
    const sources = target.program ? target.modules : (c.autoModules ? await neededModules(file) : [file]);
    const x = programExtras(target.program);
    const forms = [...(target.program ? target.program.forms : []), ...x.embedForms];
    const built = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Building ${name} for the web UI` }, async () => {
        const r = await webUiBuilder([...sources, ...x.files], out, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, cwd: dir, embedForms: x.embedForms, extra: x.libs });
        if (!r.ok || !forms.length) return r;
        const j = await webUiForms(forms, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, cwd: dir });   // the browser reads <form>.json
        return j.ok ? r : j;
    });
    if (!built.ok) { output.appendLine(`[web ui] build failed:\n${built.output}`); output.show(true); vscode.window.showErrorMessage(`Build failed - details in the "Aubit 4GL" output. ${built.output.trim().split('\n').filter(l => /error|multiple|undefined/i.test(l)).slice(0, 1).join('').trim().slice(0, 160)}`); return; }
    try {
        if (!webUi || !webUi.running) {
            webUi = webUiFactory({ aubitDir: c.aubitDir, env: c.env, nodePath: c.nodePath, log: m => output.append(m), onExit: () => { if (webUiStatus) webUiStatus.hide(); webUi = null; } });
            await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Starting the developer web server' }, () => webUi.start());
            if (webUiStatus) { webUiStatus.text = `$(globe) 4GL Web UI :${webUi.port}`; webUiStatus.tooltip = 'Developer web server (loopback only). Click to stop.'; webUiStatus.show(); }
        }
        const env = { ...webui.registryEntry(name, out, dir, aubitEnv(c.aubitDir, c.env)).env, DBPATH: [dir, ...(c.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter) };
        const url = webUi.register(webui.registryEntry(name, out, dir, env));
        const target = await vscode.env.asExternalUri(vscode.Uri.parse(url));
        if (c.webUiBrowser === 'external') await vscode.env.openExternal(target);
        else await vscode.commands.executeCommand('simpleBrowser.show', target.toString());
    } catch (e) {
        output.appendLine(`[web ui] ${e.message}`);
        vscode.window.showErrorMessage(`Web UI: ${String(e.message).split('\n')[0]}`);
        if (webUi && !webUi.running) webUi = null;
    }
}
function stopWebUi() { if (webUi) { webUi.stop(); webUi = null; } if (webUiStatus) webUiStatus.hide(); }

// ---- Call graph of the whole program (fglcalltree), drawn in a panel; click a node to open its function
let graphPanel = null;
let graphRunner = callGraphModules;
/**
 * Which modules make up "the program" for the call graph: the program of the active file. If the file has MAIN it is the main module;
 * otherwise the programs (modules with MAIN) whose call closure includes it - one is used, several are offered; with none the file
 * itself is the root. "Whole workspace" is always an option when asked for (mains is empty or the user picks it).
 */
async function pickProgramModules(all) {
    const progs = await projectPrograms();
    if (progs.length) {
        const active = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        const inActive = active ? projectLib.programsContaining(progs, active.uri.fsPath) : [];
        let p;
        if (inActive.length === 1 || (!inActive.length && progs.length === 1)) p = inActive[0] || progs[0];
        else {
            const list = inActive.length ? inActive : progs;
            const items = list.map(x => ({ label: x.name, description: vscode.workspace.asRelativePath(x.main), x }));
            if (!inActive.length) items.push({ label: '$(root-folder) Whole workspace', description: `${all.length} modules`, x: null });
            const pick = await vscode.window.showQuickPick(items, { placeHolder: 'Which program?' });
            if (!pick) return null;
            if (!pick.x) return all;
            p = pick.x;
        }
        return (await programModules(p)).map(f => all.find(m => m.file === f) || { file: f, text: readModuleText(f) || '' });
    }
    const hasMain = m => analyze(m.text).functions.some(f => f.kind === 'main');
    const mains = all.filter(hasMain);
    const active = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
    const act = active && all.find(m => m.file === active.uri.fsPath);
    const programOf = main => { const set = new Set(moduleClosure(main.file, all)); return all.filter(m => set.has(m.file)); };
    let root = null;
    if (act && hasMain(act)) root = act;
    else if (act) {
        const using = mains.filter(m => moduleClosure(m.file, all).includes(act.file));
        if (using.length === 1) root = using[0];
        else if (using.length > 1) {
            const pick = await vscode.window.showQuickPick(using.map(m => ({ label: path.basename(m.file), description: vscode.workspace.asRelativePath(m.file), m })), { placeHolder: 'Which program?' });
            if (!pick) return null;
            root = pick.m;
        } else return [act].concat(programOf(act).filter(m => m !== act));
    } else if (mains.length === 1) root = mains[0];
    else if (mains.length) {
        const items = mains.map(m => ({ label: path.basename(m.file), description: vscode.workspace.asRelativePath(m.file), m }));
        items.push({ label: '$(root-folder) Whole workspace', description: `${all.length} modules`, m: null });
        const pick = await vscode.window.showQuickPick(items, { placeHolder: 'Which program?' });
        if (!pick) return null;
        if (!pick.m) return all;
        root = pick.m;
    }
    return root ? programOf(root) : all;
}

async function showCallGraph() {
    const c = cfg();
    const texts = await workspaceTexts();
    const all = texts.map(t => ({ file: t.uri.fsPath, text: (vscode.workspace.textDocuments.find(d => d.uri.fsPath === t.uri.fsPath) || { getText: () => t.text }).getText() }));
    if (!all.length) { vscode.window.showWarningMessage('No .4gl files in the workspace.'); return; }
    const mods = await pickProgramModules(all);
    if (!mods) return;
    const r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Analysing the call graph (${mods.length} module${mods.length === 1 ? '' : 's'})` }, () => graphRunner(mods, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath, timeoutMs: 120000 }));
    if (!r.ok) { vscode.window.showWarningMessage(`Call graph: ${String(r.reason).split('\n')[0]}`); return; }
    const graph = callgraph.parseDot(r.dot);
    if (!graphPanel) {
        graphPanel = vscode.window.createWebviewPanel('aubit4glCallGraph', 'Call graph', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true });
        graphPanel.onDidDispose(() => { graphPanel = null; });
        graphPanel.webview.onDidReceiveMessage(async m => {
            const t = m && (await workspaceTexts()).find(x => path.basename(x.uri.fsPath).replace(/\.\w+$/, '') === m.module);
            if (!t) return;
            const doc = await vscode.workspace.openTextDocument(t.uri);
            const line = Math.max(0, (m.line || 1) - 1);
            await vscode.window.showTextDocument(doc, { selection: new vscode.Range(line, 0, line, 0) });
        });
    }
    const skipped = r.skipped && r.skipped.length ? `<div class="bar">${r.skipped.length} module(s) did not compile and are not in the graph.</div>` : '';
    graphPanel.webview.html = callgraph.pageHtml(`<div class="bar">${graph.nodes.length} functions, ${graph.edges.length} calls (static analysis by fglcalltree). Click a function to open it.</div>${skipped}${callgraph.renderSvg(graph)}`, { nonce: Math.random().toString(36).slice(2) });
}

// ---- project file commands
/** Pick which program a module belongs to when it is part of several (used by Run, Debug, Build and the call graph). */
async function selectProgram() {
    const ed = vscode.window.activeTextEditor;
    if (!ed || ed.document.languageId !== 'aubit4gl') { vscode.window.showWarningMessage('Open a .4gl file first.'); return; }
    const f = path.resolve(ed.document.uri.fsPath);
    const progs = projectLib.programsContaining(await projectPrograms(), f);
    if (!progs.length) { vscode.window.showInformationMessage(`${path.basename(f)} is not part of any program in an ${projectLib.FILE} (Aubit 4GL: Create Project File makes one).`); return; }
    const pick = await vscode.window.showQuickPick(progs.map(x => ({ label: x.name, description: vscode.workspace.asRelativePath(x.main), x })), { placeHolder: `Program for ${path.basename(f)}` });
    if (!pick) return;
    chosenProgram.set(f, `${pick.x.projectFile}|${pick.x.name}`);
    vscode.window.showInformationMessage(`Run, Debug, Build and Run in Web UI now use the program "${pick.x.name}" for ${path.basename(f)}.`);
}

/** Write a project file: through the editor when it is open (its unsaved text is the truth), else on disk. */
async function writeProjectText(file, text) {
    const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === file);
    if (open) {
        const edit = new vscode.WorkspaceEdit();
        edit.replace(open.uri, new vscode.Range(0, 0, open.lineCount, 0), text);
        await vscode.workspace.applyEdit(edit);
    } else fs.writeFileSync(file, text);
    invalidateProjects();
}

/** Add the active module to a program of the project file (a program with no module list gets the modules found from its calls first). */
async function addToProgram() {
    const ed = vscode.window.activeTextEditor;
    const isForm = !!ed && ed.document.languageId === 'aubit4gl-form';
    if (!ed || (ed.document.languageId !== 'aubit4gl' && !isForm)) { vscode.window.showWarningMessage('Open a .4gl or .per file first.'); return; }
    const file = path.resolve(ed.document.uri.fsPath);
    const progs = await projectPrograms();
    if (!progs.length) { vscode.window.showInformationMessage(`There is no ${projectLib.FILE} yet - Aubit 4GL: Create Project File makes one.`); return; }
    const has = x => (isForm ? x.forms : x.modules).includes(file);
    const items = progs.map(x => ({ label: x.name, description: `${vscode.workspace.asRelativePath(x.main)}${has(x) ? `  (already includes this ${isForm ? 'form' : 'module'})` : ''}`, x }));
    const pick = await vscode.window.showQuickPick(items, { placeHolder: `Add ${path.basename(file)} to which program?` });
    if (!pick) return;
    const p = pick.x;
    if (has(p)) { vscode.window.showInformationMessage(`${p.name} already includes ${path.basename(file)}.`); return; }
    const text = readModuleText(p.projectFile);
    const next = isForm ? projectLib.addForm(text, p.name, file, path.dirname(p.projectFile))
        : projectLib.addModule(text, p.name, file, path.dirname(p.projectFile), p.auto ? await programModules(p) : []);
    if (next === null) { vscode.window.showWarningMessage(`${path.basename(p.projectFile)} could not be edited (is it valid JSON?).`); return; }
    await writeProjectText(p.projectFile, next);
    vscode.window.showInformationMessage(`${path.basename(file)} added to ${p.name}.`);
}

/** Add the active module (it has MAIN) as a new program, with the modules found from its calls. */
async function addProgram() {
    const ed = vscode.window.activeTextEditor;
    if (!ed || ed.document.languageId !== 'aubit4gl') { vscode.window.showWarningMessage('Open the .4gl file with MAIN first.'); return; }
    const file = path.resolve(ed.document.uri.fsPath);
    if (!analyze(ed.document.getText()).functions.some(f => f.kind === 'main')) { vscode.window.showWarningMessage(`${path.basename(file)} has no MAIN - open the main module of the program.`); return; }
    const progs = await projectPrograms();
    const files = [...new Set(progs.map(x => x.projectFile))];
    if (!files.length) { vscode.window.showInformationMessage(`There is no ${projectLib.FILE} yet - Aubit 4GL: Create Project File makes one (with this program in it).`); return; }
    let target = files[0];
    if (files.length > 1) {
        const pick = await vscode.window.showQuickPick(files.map(f => ({ label: vscode.workspace.asRelativePath(f), f })), { placeHolder: 'Which project file?' });
        if (!pick) return;
        target = pick.f;
    }
    const name = await vscode.window.showInputBox({ prompt: 'Program name', value: path.basename(file).replace(/\.4gl$/i, '') });
    if (!name) return;
    const modules = await closureModules(file);
    const next = projectLib.addProgram(readModuleText(target), name, file, modules, path.dirname(target));
    if (next === null) { vscode.window.showWarningMessage(`${path.basename(target)} could not be edited, or already has a program called "${name}".`); return; }
    await writeProjectText(target, next);
    vscode.window.showInformationMessage(`Program "${name}" added: ${modules.length} module(s) found from the calls. Edit ${path.basename(target)} to list them exactly.`);
}

/** Write an aubit4gl.json listing every program found in the workspace (each MAIN module with the modules it calls into). */
async function createProjectFile(uri) {
    const folders = vscode.workspace.workspaceFolders || [];
    const active = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
    const root = folders.length ? folders[0].uri.fsPath : (active ? path.dirname(active.uri.fsPath) : null);
    if (!root) { vscode.window.showWarningMessage('Open a folder first.'); return; }
    // where: the active file's directory or any directory above it, up to the workspace folder (a file in asql/ can describe just asql)
    let baseDir = root;
    let chosen = null;                                  // right-click on a folder in the Explorer: that folder, no question
    if (uri && uri.fsPath) { try { chosen = fs.statSync(uri.fsPath).isDirectory() ? uri.fsPath : path.dirname(uri.fsPath); } catch (e) { chosen = null; } }
    if (chosen) baseDir = chosen;
    const here = chosen ? null : active && active.uri.scheme === 'file' ? path.dirname(active.uri.fsPath) : null;
    if (here && here !== root && !path.relative(root, here).startsWith('..') && !path.isAbsolute(path.relative(root, here))) {
        const dirs = [];
        for (let d = here; ; d = path.dirname(d)) { dirs.push(d); if (d === root || d === path.dirname(d)) break; }
        const pick = await vscode.window.showQuickPick(dirs.map(d => ({
            label: d === root ? `$(root-folder) ${path.basename(root)} (workspace root)` : `$(folder) ${path.relative(root, d)}`,
            description: fs.existsSync(path.join(d, projectLib.FILE)) ? `${projectLib.FILE} exists` : 'only the programs in this directory and below', d
        })), { placeHolder: `Where should ${projectLib.FILE} go?` });
        if (!pick) return;
        baseDir = pick.d;
    }
    const target = path.join(baseDir, projectLib.FILE);
    if (fs.existsSync(target)) {
        vscode.window.showInformationMessage(`${projectLib.FILE} already exists.`);
        await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(vscode.Uri.file(target)));
        return;
    }
    const mods = (await workspaceTexts()).map(t => ({ file: t.uri.fsPath, text: t.text }));
    const inside = f => { const r = path.relative(baseDir, f); return !r.startsWith('..') && !path.isAbsolute(r); };
    const mains = mods.filter(m => inside(m.file) && analyze(m.text).functions.some(f => f.kind === 'main'));
    if (!mains.length) { vscode.window.showWarningMessage(`No module with MAIN was found ${baseDir === root ? 'in the workspace' : 'under ' + path.basename(baseDir)}.`); return; }
    const used = new Set();
    const programs = mains.map(m => {
        let name = path.basename(m.file).replace(/\.4gl$/i, '');
        if (used.has(name)) name = `${path.basename(path.dirname(m.file))}_${name}`;
        used.add(name);
        return { name, main: m.file, modules: moduleClosure(m.file, mods) };
    });
    fs.writeFileSync(target, projectLib.scaffold(programs, baseDir));
    invalidateProjects();
    await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(vscode.Uri.file(target)));
    vscode.window.showInformationMessage(`${projectLib.FILE}: ${programs.length} program(s) found from the calls the modules make. Edit it to list each program's modules exactly (globs, "@sets" and "!exclusions" are allowed).`);
}

// ---- "Check Setup": what is installed and which features it enables
function checkSetupCommand() {
    const c = cfg();
    const items = setup.checkSetup({ aubitDir: c.aubitDir, env: c.env });
    output.appendLine('\n=== Aubit 4GL setup check ===\n' + setup.report(items));
    output.show(true);
    const missing = items.filter(i => !i.ok && !/optional/.test(i.name));
    if (!missing.length) vscode.window.showInformationMessage('Aubit 4GL: everything the extension uses was found (see the "Aubit 4GL" output).');
    else vscode.window.showWarningMessage(`Aubit 4GL: ${missing.length} item(s) missing: ${missing.map(i => i.name).join(', ')}. Details in the "Aubit 4GL" output.`);
    return items;
}

// ---- form preview: a live rendering of the .per beside the editor, from `fcompile -json`
let formPreview = null;       // {panel, uri}
let formCompiler = formToJson;
let previewTimer;
async function updateFormPreview(doc) {
    if (!formPreview || formPreview.uri !== doc.uri.toString()) return;
    const c = cfg();
    const r = await formCompiler(doc.uri.fsPath, doc.getText(), { aubitDir: c.aubitDir, env: c.env });
    if (!formPreview) return;
    const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
    formPreview.panel.title = `Preview: ${path.basename(doc.uri.fsPath)}`;
    formPreview.panel.webview.html = pageHtml(r.ok ? renderForm(r.form).html : errorBody(r.output), { nonce, title: path.basename(doc.uri.fsPath) });
}
/** Apply a drag from the preview to the form's layout text, if the target cells allow it. */
async function editFormLayout(m) {
    if (!formPreview) return;
    const doc = vscode.workspace.textDocuments.find(d => d.uri.toString() === formPreview.uri);
    if (!doc) return;
    const r = m.move ? formlayout.moveField(doc.getText(), m.move.row, m.move.col, m.move.dx, m.move.dy) : formlayout.resizeField(doc.getText(), m.resize.row, m.resize.col, m.resize.dw);
    if (r.error) { vscode.window.showWarningMessage(`Form layout: ${r.error}`); updateFormPreview(doc); return; }      // snap the preview back
    const edit = new vscode.WorkspaceEdit();
    for (const e of r.edits) edit.replace(doc.uri, doc.lineAt(e.line).range, e.text);
    await vscode.workspace.applyEdit(edit);
}

/** "Add Field": put a new field at the cursor (a layout cell) and its ATTRIBUTES entry. */
async function addFormField() {
    const ed = vscode.window.activeTextEditor;
    if (!ed || ed.document.languageId !== 'aubit4gl-form') { vscode.window.showWarningMessage('Open a .per form and put the cursor where the field goes.'); return; }
    const doc = ed.document;
    const start = formlayout.layoutStart(doc.getText().split(/\r?\n/));
    if (start < 0) { vscode.window.showWarningMessage('This form has no SCREEN layout.'); return; }
    const pos = ed.selection.active;
    const tag = await vscode.window.showInputBox({ prompt: 'Field tag (the name shown in the layout and used in ATTRIBUTES)', validateInput: v => (/^[A-Za-z_]\w*$/.test(v) ? null : 'letters, digits and underscore; not starting with a digit') });
    if (!tag) return;
    const width = parseInt(await vscode.window.showInputBox({ prompt: 'Width in characters', value: '10' }) || '10', 10) || 10;
    const source = await vscode.window.showInputBox({ prompt: 'table.column or formonly.name', value: `formonly.${tag}` });
    if (source === undefined) return;
    const r = formlayout.addField(doc.getText(), pos.line - start, pos.character, tag, width, source);
    if (r.error) { vscode.window.showWarningMessage(`Add field: ${r.error}`); return; }
    const edit = new vscode.WorkspaceEdit();
    for (const e of r.edits) {
        if (e.insert) edit.insert(doc.uri, new vscode.Position(e.line, 0), e.text + '\n');
        else edit.replace(doc.uri, doc.lineAt(e.line).range, e.text);
    }
    await vscode.workspace.applyEdit(edit);
}

function showFormPreview() {
    const ed = vscode.window.activeTextEditor;
    if (!ed || ed.document.languageId !== 'aubit4gl-form') { vscode.window.showWarningMessage('Open a .per form first.'); return; }
    if (!formPreview) {
        const panel = vscode.window.createWebviewPanel('aubit4glFormPreview', 'Form preview', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true });
        formPreview = { panel, uri: ed.document.uri.toString() };
        panel.onDidDispose(() => { formPreview = null; });
        panel.webview.onDidReceiveMessage(async m => {                 // click a field: jump to its definition; drag: move / resize it in the layout
            if (m && (m.move || m.resize)) { await editFormLayout(m); return; }
            const e = vscode.window.visibleTextEditors.find(x => x.document.uri.toString() === formPreview.uri);
            if (!e || !m || !m.field) return;
            const line = fieldLine(e.document.getText(), m.field);
            if (line >= 0) { const pos = new vscode.Position(line, 0); e.selection = new vscode.Selection(pos, pos); e.revealRange(new vscode.Range(pos, pos)); vscode.window.showTextDocument(e.document, e.viewColumn); }
        });
    }
    formPreview.uri = ed.document.uri.toString();
    updateFormPreview(ed.document);
}

function schedule(doc, delay) {
    const key = doc.uri.toString();
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => check(doc), delay));
}

/** Terminal that runs commands with the Aubit environment set up. */
function terminal() {
    const c = cfg();
    const existing = vscode.window.terminals.find(t => t.name === 'Aubit 4GL');
    if (existing) return existing;
    return vscode.window.createTerminal({ name: 'Aubit 4GL', env: aubitEnv(c.aubitDir, c.env) });
}

function buildCommand(file, target) {
    const c = cfg();
    const aubit = c.aubitDir ? path.join(c.aubitDir, 'bin', 'aubit') : 'aubit';
    if (target && target.program) {                                  // a project program: all its modules, its output name
        const p = target.program;
        const out = p.output || path.join(path.dirname(p.main), `${p.name}.4ae`);
        const x = programExtras(p);
        const q = f => `"${f}"`;
        const embed = x.embedForms.map(f => `"${aubit}" fcompile -c ${q(f)} && "${aubit}" 4glpc -t C -c -o ${q(f.replace(/\.per$/i, '.afr.o'))} ${q(f.replace(/\.per$/i, '.afr.c'))} && `).join('');
        const args = [...target.modules, ...x.files].map(q).concat(x.embedForms.map(f => q(f.replace(/\.per$/i, '.afr.o'))), x.libs.map(l => (l.startsWith('-') ? l : q(l))));
        return { cmd: `${embed}"${aubit}" 4glpc ${args.join(' ')} -o "${out}"`, out, aubit };
    }
    const out = path.join(path.dirname(file), path.basename(file).replace(/\.\w+$/, '.4ae'));
    return { cmd: `"${aubit}" 4glpc "${file}" -o "${out}"`, out, aubit };
}

async function build(run) {
    const ed = vscode.window.activeTextEditor;
    if (!ed || ed.document.languageId !== 'aubit4gl') { vscode.window.showWarningMessage('Open a .4gl file first.'); return; }
    await ed.document.save();
    const target = await runTarget(ed.document.uri.fsPath);
    if (target === null) return;
    const { cmd, out } = buildCommand(ed.document.uri.fsPath, target);
    const p = target.program;
    const dir = p ? p.cwd : path.dirname(ed.document.uri.fsPath);
    const args = p ? p.args.map(a => ` "${a}"`).join('') : '';
    const t = terminal();
    t.show(true);
    t.sendText(`cd "${dir}" && ${cmd}` + (run ? ` && "${out}"${args}` : ''));
}

/** Workspace index of function definitions (with typed parameters), rebuilt lazily per file. */
const indexCache = new Map();   // fsPath -> {mtime, functions}
function indexFile(fsPath, text, mtime) {
    const functions = analyze(text).functions.filter(f => f.kind !== 'main').map(f => ({ name: f.name, kind: f.kind, line: f.line, params: f.params, file: fsPath }));
    if (mtime !== undefined) indexCache.set(fsPath, { mtime, functions });
    return functions;
}
async function workspaceFunctions() {
    const files = (await vscode.workspace.findFiles('**/*.4gl', '**/node_modules/**', 2000))
        .filter(u => !/^\.a4gl(check|resolve)-/.test(path.basename(u.fsPath)));     // our own short-lived hidden files
    const all = [];
    for (const uri of files) {
        const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === uri.fsPath);
        if (open) { all.push(...indexFile(uri.fsPath, open.getText())); continue; }
        let ent = indexCache.get(uri.fsPath);
        const mtime = fs.statSync(uri.fsPath).mtimeMs;
        if (!ent || ent.mtime !== mtime) { indexFile(uri.fsPath, fs.readFileSync(uri.fsPath, 'utf8'), mtime); ent = indexCache.get(uri.fsPath); }
        all.push(...ent.functions);
    }
    return all;
}
async function workspaceSymbols() {
    return (await workspaceFunctions()).map(f => ({ ...f, uri: vscode.Uri.file(f.file) }));
}

/**
 * Compiler-resolved types for `like` variables (see src/writexml.js). The compiler needs the database, so this
 * runs in the background after open/save and is cached per file by text; an out-of-date result is still
 * better than none (matching is by function + variable name). `wait` bounds how long a request that has no
 * result at all may block (completion after a '.').
 */
let resolver = resolveTypes;
const resolvedCache = new Map();      // fsPath -> {text, vars}
const resolving = new Map();          // fsPath -> {text, promise}
async function ensureResolved(doc, wait) {
    const c = cfg();
    if (!c.resolveLike || doc.uri.scheme !== 'file') return null;
    const text = doc.getText();
    if (!usesLike(text)) return null;
    const key = doc.uri.fsPath;
    const cached = resolvedCache.get(key);
    if (cached && cached.text === text) return cached.vars;
    let job = resolving.get(key);
    if (!job || job.text !== text) {
        const promise = resolver(key, text, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath }).then(r => {
            if (resolving.get(key) === job) resolving.delete(key);
            if (r.ok) { resolvedCache.set(key, { text, vars: r.vars }); return r.vars; }
            output.appendLine(`[resolve ${path.basename(key)}] ${r.reason || 'failed'}`);
            return null;
        }, () => null);
        job = { text, promise };
        resolving.set(key, job);
    }
    if (cached) return cached.vars;                                         // stale but useful; refresh continues
    if (!wait) return null;
    return Promise.race([job.promise, new Promise(r => setTimeout(() => r(null), wait))]);
}

/**
 * Database schema for SQL completion (tables, columns): `adbschema -json`, cached per database and refreshed in the
 * background when older than SCHEMA_TTL_MS. `wait` bounds how long a request that has nothing cached may block.
 */
const SCHEMA_TTL_MS = 10 * 60 * 1000;
let schemaLoader = loadSchema;
const schemaCache = new Map();        // database -> {schema, at}
const schemaLoading = new Map();      // database -> Promise
function schemaDatabase(doc) {
    const c = cfg();
    return databaseOf(doc.getText(), path.dirname(doc.uri.fsPath), c.dbpath) || c.database || null;
}
function loadSchemaFor(database) {
    let p = schemaLoading.get(database);
    if (p) return p;
    const c = cfg();
    p = schemaLoader(database, { aubitDir: c.aubitDir, env: c.env }).then(r => {
        schemaLoading.delete(database);
        if (r.ok) { schemaCache.set(database, { schema: r.schema, at: Date.now() }); return r.schema; }
        output.appendLine(`[schema ${database}] ${r.reason}`);
        return null;
    }, () => { schemaLoading.delete(database); return null; });
    schemaLoading.set(database, p);
    return p;
}
async function ensureSchema(doc, wait) {
    const c = cfg();
    if (!c.schemaCompletion || doc.uri.scheme !== 'file') return null;
    const database = schemaDatabase(doc);
    if (!database) return null;
    const cached = schemaCache.get(database);
    if (cached) {
        if (Date.now() - cached.at > SCHEMA_TTL_MS) loadSchemaFor(database);          // refresh, keep serving the old one
        return cached.schema;
    }
    const p = loadSchemaFor(database);
    if (!wait) return null;
    return Promise.race([p, new Promise(r => setTimeout(() => r(null), wait))]);
}

/** All .4gl texts of the workspace (open editors win over disk), for references and rename of functions. */
async function workspaceTexts() {
    const files = (await vscode.workspace.findFiles('**/*.4gl', '**/node_modules/**', 2000))
        .filter(u => !/^\.a4gl(check|resolve)-/.test(path.basename(u.fsPath)));
    const out = [];
    for (const uri of files) {
        const open = vscode.workspace.textDocuments.find(d => d.uri.fsPath === uri.fsPath);
        let text = open ? open.getText() : null;
        if (text === null) { try { text = fs.readFileSync(uri.fsPath, 'utf8'); } catch (e) { continue; } }
        out.push({ uri, text });
    }
    return out;
}

/** The symbol under the cursor with its occurrences; for a function, those in every workspace file. */
async function referencesFor(doc, pos) {
    const ctx = await intelliContext(doc, 1500);
    const ref = referencesAt(doc.getText(), pos.line, pos.character, ctx);
    if (!ref) return null;
    let hits;
    if (ref.kind === 'function') {
        hits = (await workspaceTexts()).map(f => ({ uri: f.uri, ranges: f.uri.fsPath === doc.uri.fsPath ? ref.ranges : functionRanges(f.text, ref.name) }));
    } else if (ref.external) {
        hits = await globalsHits(doc, ref, ctx);
    } else hits = [{ uri: doc.uri, ranges: ref.ranges }];
    return { ref, hits };
}
/** Does the module (transitively, through GLOBALS files that include others) include `target`? */
function includesGlobals(text, dir, target, dbpath, seen = new Set(), depth = 0) {
    if (depth > 4) return false;
    for (const g of analyze(text).globalFiles) {
        const f = resolveGlobalsFile(g.file, dir, dbpath);
        if (!f || seen.has(f)) continue;
        seen.add(f);
        if (path.resolve(f) === path.resolve(target)) return true;
        let t; try { t = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
        if (includesGlobals(t, path.dirname(f), target, dbpath, seen, depth + 1)) return true;
    }
    return false;
}

/** A variable declared in a GLOBALS file: its declaration file plus every workspace module that includes it. */
async function globalsHits(doc, ref, ctx) {
    const { file, target, decl } = ref.external;
    const dbpath = cfg().dbpath;
    const hits = [];
    const seen = new Set();
    const texts = await workspaceTexts();
    if (!texts.some(t => path.resolve(t.uri.fsPath) === path.resolve(file))) {
        try { texts.push({ uri: vscode.Uri.file(file), text: fs.readFileSync(file, 'utf8') }); } catch (e) { /* unreadable: skip */ }
    }
    if (!texts.some(t => path.resolve(t.uri.fsPath) === path.resolve(doc.uri.fsPath))) texts.push({ uri: doc.uri, text: doc.getText() });
    for (const f of texts) {
        const key = path.resolve(f.uri.fsPath);
        if (seen.has(key)) continue;
        seen.add(key);
        const isDecl = key === path.resolve(file);
        if (!isDecl && !includesGlobals(f.text, path.dirname(f.uri.fsPath), file, dbpath)) continue;
        const ranges = variableRanges(f.text, target, { schema: ctx.schema });
        if (isDecl && decl && !ranges.some(r => r.line === decl.line && r.col === decl.col)) ranges.push(decl);
        ranges.sort((a, b) => a.line - b.line || a.col - b.col);
        if (ranges.length) hits.push({ uri: f.uri, ranges });
    }
    return hits;
}
const chItem = d => new vscode.CallHierarchyItem(d.kind === 'report' ? vscode.SymbolKind.Event : d.kind === 'main' ? vscode.SymbolKind.Module : vscode.SymbolKind.Function,
    d.name, path.basename(d.file), vscode.Uri.file(d.file), new vscode.Range(d.line, 0, d.endLine, 0), new vscode.Range(d.line, 0, d.line, 0));
const toRange = r => new vscode.Range(r.line, r.col, r.line, r.col + r.length);

/**
 * Tokens the compiler's parser accepts at the cursor (src/expected.js). Asked per completion request, cached by the
 * text before the cursor; undefined when switched off or when the parser cannot reach the cursor (an error earlier
 * in the file), in which case completion falls back to the static lists.
 */
let expectedProvider = expectedTokens;
let expectedFormProvider = expectedFormTokens;
const expectedCache = new Map();
async function expectedAt(doc, pos) {
    const c = cfg();
    if (!c.grammarCompletion || doc.uri.scheme !== 'file') return null;
    const key = doc.uri.fsPath + '\0' + pos.line + ':' + pos.character + '\0' + doc.getText();
    if (expectedCache.has(key)) return expectedCache.get(key);
    const provider = doc.languageId === 'aubit4gl-form' ? expectedFormProvider : expectedProvider;
    const r = await provider(doc.uri.fsPath, doc.getText(), pos.line, pos.character, { aubitDir: c.aubitDir, env: c.env, dbpath: c.dbpath });
    if (!r.ok) output.appendLine(`[grammar ${path.basename(doc.uri.fsPath)}:${pos.line + 1}] ${r.reason}`);
    const v = r.ok ? r.expected : null;
    if (expectedCache.size > 50) expectedCache.clear();
    expectedCache.set(key, v);
    return v;
}

/** Everything IntelliSense needs besides the document itself. */
async function intelliContext(doc, wait = 0) {
    const model = analyze(doc.getText());
    return {
        functions: await workspaceFunctions(),
        globals: globalVarsFor(model, path.dirname(doc.uri.fsPath), cfg().dbpath),
        resolved: await ensureResolved(doc, wait),
        schema: await ensureSchema(doc, wait),
        forms: formsFor(doc.getText(), path.dirname(doc.uri.fsPath), cfg().dbpath),
    };
}

const KIND = {
    variable: () => vscode.CompletionItemKind.Variable, field: () => vscode.CompletionItemKind.Field,
    function: () => vscode.CompletionItemKind.Function, builtin: () => vscode.CompletionItemKind.Function,
    keyword: () => vscode.CompletionItemKind.Keyword, constant: () => vscode.CompletionItemKind.Constant,
    type: () => vscode.CompletionItemKind.TypeParameter,
    file: () => vscode.CompletionItemKind.File,
    table: () => vscode.CompletionItemKind.Struct, column: () => vscode.CompletionItemKind.Field,
};

function activate(context) {
    extensionState = context.workspaceState || null;
    diagnostics = vscode.languages.createDiagnosticCollection('aubit4gl');
    lintDiagnostics = vscode.languages.createDiagnosticCollection('aubit4gl-lint');
    projectDiagnostics = vscode.languages.createDiagnosticCollection('aubit4gl-project');
    output = vscode.window.createOutputChannel('Aubit 4GL');
    context.subscriptions.push(diagnostics, lintDiagnostics, projectDiagnostics, output);
    const emitter = new vscode.EventEmitter();
    schemaProvider.onDidChangeTreeData = emitter.event;
    webUiStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
    webUiStatus.command = 'aubit4gl.stopWebUi';
    context.subscriptions.push(webUiStatus);
    for (const ev of ['onDidCreateFiles', 'onDidDeleteFiles', 'onDidRenameFiles']) if (typeof vscode.workspace[ev] === 'function') context.subscriptions.push(vscode.workspace[ev](invalidateProjects));
    if (typeof vscode.workspace.onDidChangeTextDocument === 'function') context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(e => { if (path.basename(e.document.uri.fsPath) === projectLib.FILE) invalidateProjects(); }));
    const menuStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    menuStatus.text = '$(list-flat) 4GL';
    menuStatus.tooltip = 'Aubit 4GL: run, debug, lint, call graph, SQL, setup';
    menuStatus.command = 'aubit4gl.menu';
    const showMenuStatus = () => { const e = vscode.window.activeTextEditor; if (e && LANGS.includes(e.document.languageId)) menuStatus.show(); else menuStatus.hide(); };
    showMenuStatus();
    context.subscriptions.push(menuStatus, vscode.window.onDidChangeActiveTextEditor(showMenuStatus));
    schemaView = { emitter, view: vscode.window.createTreeView('aubit4gl.schema', { treeDataProvider: schemaProvider }) };
    context.subscriptions.push(schemaView.view, emitter);

    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument(d => { setTimeout(() => lintDocument(d), 600); if (cfg().checkOn !== 'off') schedule(d, 100); if (LANGS[0] === d.languageId) ensureResolved(d, 0); }),
        vscode.workspace.onDidSaveTextDocument(d => { if (path.basename(d.uri.fsPath) === projectLib.FILE) invalidateProjects(); lintDocument(d); if (cfg().checkOn !== 'off') check(d); if (LANGS[0] === d.languageId) ensureResolved(d, 0); }),
        vscode.workspace.onDidChangeTextDocument(e => { if (cfg().checkOn === 'type') schedule(e.document, 800); }),
        vscode.workspace.onDidCloseTextDocument(d => { diagnostics.delete(d.uri); lintDiagnostics.delete(d.uri); clearTimeout(timers.get(d.uri.toString())); }),
        vscode.commands.registerCommand('aubit4gl.check', () => { const d = vscode.window.activeTextEditor?.document; if (d) check(d); }),
        vscode.commands.registerCommand('aubit4gl.build', () => build(false)),
        vscode.commands.registerCommand('aubit4gl.refreshSchema', async () => {
            const d = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
            const db = d ? schemaDatabase(d) : cfg().database;
            if (!db) { vscode.window.showWarningMessage('No DATABASE statement found; set aubit4gl.database.'); return; }
            schemaCache.delete(db);
            const s = await loadSchemaFor(db);
            schemaChanged();
            vscode.window.showInformationMessage(s ? `Schema of ${db}: ${s.tables.size} tables/views.` : `Could not read the schema of ${db} (see the Aubit 4GL output channel).`);
        }),
        vscode.commands.registerCommand('aubit4gl.run', () => build(true)),
        vscode.commands.registerCommand('aubit4gl.menu', async () => {
            const items = [
                ['$(play) Build and Run', 'aubit4gl.run'], ['$(debug-alt) Debug Program', 'aubit4gl.debug'], ['$(globe) Run in Web UI', 'aubit4gl.runInWebUi'],
                ['$(check) Check File', 'aubit4gl.check'], ['$(checklist) Lint This File', 'aubit4gl.lintFile'], ['$(checklist) Lint Workspace', 'aubit4gl.lintWorkspace'],
                ['$(tools) Build', 'aubit4gl.build'], ['$(type-hierarchy) Show Call Graph', 'aubit4gl.showCallGraph'], ['$(symbol-class) Select Program (project file)', 'aubit4gl.selectProgram'], ['$(new-file) Create Project File', 'aubit4gl.createProjectFile'], ['$(add) Add This Module to a Program', 'aubit4gl.addToProgram'], ['$(add) Add This MAIN as a Program', 'aubit4gl.addProgram'], ['$(database) Run SQL at cursor', 'aubit4gl.runSql'],
                ['$(history) Run SQL from History', 'aubit4gl.runSqlHistory'], ['$(open-preview) Preview Form', 'aubit4gl.previewForm'],
                ['$(debug-stop) Stop the Web UI server', 'aubit4gl.stopWebUi'], ['$(settings-gear) Check Setup', 'aubit4gl.checkSetup']
            ].map(([label, command]) => ({ label, command }));
            const pick = await vscode.window.showQuickPick(items, { placeHolder: 'Aubit 4GL' });
            if (pick) vscode.commands.executeCommand(pick.command);
        }),
        vscode.commands.registerCommand('aubit4gl.lintWorkspace', () => lintWorkspace()),
        vscode.commands.registerCommand('aubit4gl.selectProgram', () => selectProgram()),
        vscode.commands.registerCommand('aubit4gl.createProjectFile', u => createProjectFile(u)),
        vscode.commands.registerCommand('aubit4gl.addToProgram', () => addToProgram()),
        vscode.commands.registerCommand('aubit4gl.addProgram', () => addProgram()),
        vscode.commands.registerCommand('aubit4gl.lintFile', () => { const d = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document; if (d) return lintDocument(d); }),
        vscode.commands.registerCommand('aubit4gl.previewForm', () => showFormPreview()),
        vscode.commands.registerCommand('aubit4gl.formAddField', () => addFormField()),
        vscode.commands.registerCommand('aubit4gl.checkSetup', () => checkSetupCommand()),
        vscode.commands.registerCommand('aubit4gl.showCallGraph', () => showCallGraph()),
        vscode.commands.registerCommand('aubit4gl.lintRuleOff', async code => {
            const conf = vscode.workspace.getConfiguration('aubit4gl');
            await conf.update('lintRules', { ...(conf.get('lintRules') || {}), [code]: 'off' }, vscode.ConfigurationTarget.Workspace);
            vscode.window.showInformationMessage(`${code} findings are hidden in this workspace (aubit4gl.lintRules). Save the file to refresh.`);
        }),
        vscode.commands.registerCommand('aubit4gl.runInWebUi', () => runInWebUi()),
        vscode.commands.registerCommand('aubit4gl.stopWebUi', () => stopWebUi()),
        vscode.commands.registerCommand('aubit4gl.runSql', () => runSqlCommand()),
        vscode.commands.registerCommand('aubit4gl.runSqlHistory', () => runFromHistory()),
        vscode.commands.registerCommand('aubit4gl.schema.browse', n => browseTable(n)),
        vscode.commands.registerCommand('aubit4gl.extractFunction', (uri, startLine, endLine) => extractCommand(uri, startLine, endLine)),
        vscode.commands.registerCommand('aubit4gl.schema.refresh', async () => { schemaCache.delete(schemaDb); schemaChanged(); }),
        vscode.commands.registerCommand('aubit4gl.schema.insert', n => { if (n) insertText(n.kind === 'column' ? n.name : n.name); }),
        vscode.commands.registerCommand('aubit4gl.schema.copyDdl', async n => { const t = n && schemaTable(n); if (t) { await vscode.env.clipboard.writeText(ddlOf(t)); vscode.window.showInformationMessage(`Copied CREATE TABLE ${t.name}`); } }),
        vscode.commands.registerCommand('aubit4gl.schema.defineLike', n => { const t = n && schemaTable(n); if (t) insertText(defineLike(t)); }),
        vscode.window.onDidChangeActiveTextEditor(e => { if (e && e.document.languageId === 'aubit4gl') schemaChanged(); }),
        vscode.workspace.onDidChangeTextDocument(e => { if (formPreview && e.document.languageId === 'aubit4gl-form') { clearTimeout(previewTimer); previewTimer = setTimeout(() => updateFormPreview(e.document), 400); } }),
        vscode.commands.registerCommand('aubit4gl.debug', () => vscode.debug.startDebugging(undefined, { type: 'aubit4gl', request: 'launch', name: 'Debug 4GL' })),
        vscode.debug.registerDebugConfigurationProvider('aubit4gl', { resolveDebugConfiguration: resolveDebugConfig }),
        vscode.debug.registerDebugAdapterDescriptorFactory('aubit4gl', {
            createDebugAdapterDescriptor() {
                return new vscode.DebugAdapterExecutable(process.execPath, [path.join(__dirname, 'src', 'dap-proxy.js')], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
            },
        }),

        vscode.languages.registerDocumentSymbolProvider('aubit4gl', {
            provideDocumentSymbols(doc) {
                return scanSymbols(doc.getText()).map(s => new vscode.DocumentSymbol(
                    s.name + (s.kind === 'main' ? '' : `(${s.params.join(', ')})`), s.kind,
                    s.kind === 'report' ? vscode.SymbolKind.Event : s.kind === 'main' ? vscode.SymbolKind.Module : vscode.SymbolKind.Function,
                    doc.lineAt(s.line).range, doc.lineAt(s.line).range));
            },
        }),
        vscode.languages.registerDocumentSymbolProvider('aubit4gl-form', {
            provideDocumentSymbols(doc) {
                const f = parseForm(doc.getText());
                const sym = (name, detail, kind, line) => new vscode.DocumentSymbol(name, detail, kind, doc.lineAt(Math.min(line, doc.lineCount - 1)).range, doc.lineAt(Math.min(line, doc.lineCount - 1)).range);
                return [...f.fields.map(x => sym(x.name, x.source, vscode.SymbolKind.Field, x.line)), ...f.screenRecords.map(r => sym(r.name, `screen record (${r.columns.length})`, vscode.SymbolKind.Struct, r.line))];
            },
        }),
        vscode.languages.registerWorkspaceSymbolProvider({
            async provideWorkspaceSymbols(query) {
                const q = query.toLowerCase();
                return (await workspaceSymbols()).filter(s => s.kind !== 'main' && s.name.toLowerCase().includes(q))
                    .map(s => new vscode.SymbolInformation(s.name, vscode.SymbolKind.Function, path.basename(s.uri.fsPath),
                        new vscode.Location(s.uri, new vscode.Position(s.line, 0))));
            },
        }),
        vscode.languages.registerCompletionItemProvider('aubit4gl', {
            async provideCompletionItems(doc, pos) {
                const ctx = await intelliContext(doc, 5000);
                ctx.expected = await expectedAt(doc, pos);
                return completionsAt(doc.getText(), pos.line, pos.character, ctx).map(c => {
                    const item = new vscode.CompletionItem(c.label, (KIND[c.kind] || KIND.keyword)());
                    if (c.detail) item.detail = c.detail;
                    if (c.documentation) item.documentation = new vscode.MarkdownString(c.documentation);
                    if (c.insertText) item.insertText = c.snippet ? new vscode.SnippetString(c.insertText) : c.insertText;
                    item.sortText = c.sort;
                    return item;
                });
            },
        }, '.'),
        vscode.languages.registerCompletionItemProvider('aubit4gl-form', {
            async provideCompletionItems(doc, pos) {
                const expected = await expectedAt(doc, pos);
                const schema = await ensureSchema(doc, 3000);
                return formCompletionsAt(doc.getText(), pos.line, pos.character, { expected, schema }).map(c => {
                    const item = new vscode.CompletionItem(c.label, (KIND[c.kind] || KIND.keyword)());
                    if (c.detail) item.detail = c.detail;
                    item.sortText = c.sort;
                    return item;
                });
            },
        }, '.'),
        vscode.languages.registerSignatureHelpProvider('aubit4gl', {
            async provideSignatureHelp(doc, pos) {
                const sig = signatureAt(doc.getText(), pos.line, pos.character, await intelliContext(doc));
                if (!sig) return null;
                const help = new vscode.SignatureHelp();
                const info = new vscode.SignatureInformation(sig.label, sig.documentation ? new vscode.MarkdownString(sig.documentation) : undefined);
                info.parameters = sig.parameters.map(p => new vscode.ParameterInformation(p));
                help.signatures = [info];
                help.activeSignature = 0;
                help.activeParameter = sig.activeParameter;
                return help;
            },
        }, '(', ','),
        vscode.languages.registerDefinitionProvider('aubit4gl', {
            async provideDefinition(doc, pos) {
                const ictx = await intelliContext(doc, 1500);
                const sym = symbolAt(doc.getText(), pos.line, pos.character, ictx);
                if (!sym) {                                                    // a form field or screen record named in the code: jump into the .per
                    const w = wordAt(doc.lineAt(pos.line).text, pos.character);
                    const hit = w && [...ictx.forms.fields, ...ictx.forms.screenRecords.map(r => ({ ...r }))].find(x => lc(x.name) === lc(w) && x.file);
                    return hit ? new vscode.Location(vscode.Uri.file(hit.file), new vscode.Position(hit.line || 0, 0)) : null;
                }
                if (sym.kind === 'variable' || sym.kind === 'field') {
                    const file = sym.file ? vscode.Uri.file(sym.file) : doc.uri;          // GLOBALS files carry their path
                    return new vscode.Location(file, new vscode.Position(sym.line, sym.column || 0));
                }
                if (sym.kind === 'function') {
                    const hits = (await workspaceSymbols()).filter(f => f.name.toLowerCase() === sym.name.toLowerCase());
                    return hits.map(f => new vscode.Location(f.uri, new vscode.Position(f.line, 0)));
                }
                return null;
            },
        }),
        vscode.languages.registerCodeActionsProvider('aubit4gl', {
            provideCodeActions(doc, range, context) {
                const ds = context.diagnostics.map(d => ({ line: d.range.start.line, message: d.message, code: d.code, source: d.source }));
                const refactors = [];
                if (range && !range.isEmpty && range.end.line > range.start.line - 1) {
                    const endLine = range.end.character === 0 && range.end.line > range.start.line ? range.end.line - 1 : range.end.line;
                    const a = new vscode.CodeAction('Extract to function...', vscode.CodeActionKind.RefactorExtract);
                    a.command = { title: 'Extract to function', command: 'aubit4gl.extractFunction', arguments: [doc.uri, range.start.line, endLine] };
                    refactors.push(a);
                }
                return refactors.concat(quickFixes(doc.getText(), ds).map(f => {
                    const a = new vscode.CodeAction(f.title, vscode.CodeActionKind.QuickFix);
                    a.isPreferred = !!f.preferred;
                    a.diagnostics = context.diagnostics;
                    if (f.command) { a.command = { title: f.title, command: f.command, arguments: f.args }; return a; }
                    a.edit = new vscode.WorkspaceEdit();
                    for (const e of f.edits) {
                        if (e.endLine !== undefined) a.edit.replace(doc.uri, new vscode.Range(e.line, e.col || 0, e.endLine, e.endCol || 0), e.text);
                        else a.edit.insert(doc.uri, new vscode.Position(e.line, e.col || 0), e.text);
                    }
                    return a;
                }));
            },
        }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix, vscode.CodeActionKind.RefactorExtract] }),
        vscode.languages.registerDocumentFormattingEditProvider('aubit4gl', {
            provideDocumentFormattingEdits(doc, options) {
                const text = doc.getText();
                const out = formatText(text, { tabSize: options.tabSize, insertSpaces: options.insertSpaces, keywordCase: cfg().formatKeywordCase, alignDefine: cfg().formatAlignDefine });
                if (out === text) return [];
                return [vscode.TextEdit.replace(new vscode.Range(0, 0, doc.lineCount, 0), out)];
            },
        }),
        vscode.languages.registerDocumentRangeFormattingEditProvider('aubit4gl', {
            provideDocumentRangeFormattingEdits(doc, range, options) {
                // indentation depends on the whole block structure, so format everything and take only the lines in the range
                const text = doc.getText();
                const out = formatText(text, { tabSize: options.tabSize, insertSpaces: options.insertSpaces, keywordCase: cfg().formatKeywordCase, alignDefine: cfg().formatAlignDefine }).split(/\r?\n/);
                const edits = [];
                for (let l = range.start.line; l <= range.end.line && l < doc.lineCount; l++) {
                    const old = doc.lineAt(l).text;
                    if (out[l] !== undefined && out[l] !== old) edits.push(vscode.TextEdit.replace(doc.lineAt(l).range, out[l]));
                }
                return edits;
            },
        }),
        vscode.languages.registerCallHierarchyProvider('aubit4gl', {
            async prepareCallHierarchy(doc, pos) {
                const word = wordAt(doc.lineAt(pos.line).text, pos.character);
                if (!word) return null;
                const mods = (await workspaceTexts()).map(t => ({ file: t.uri.fsPath, text: t.uri.fsPath === doc.uri.fsPath ? doc.getText() : t.text }));
                const def = callhier.definitions(mods).find(d => d.kind !== 'main' && d.name.toLowerCase() === word.toLowerCase());
                return def ? chItem(def) : null;
            },
            async provideCallHierarchyIncomingCalls(item) {
                const mods = (await workspaceTexts()).map(t => ({ file: t.uri.fsPath, text: t.text }));
                return callhier.incoming(mods, item.name).map(g => new vscode.CallHierarchyIncomingCall(chItem(g.from), g.ranges.map(toRange)));
            },
            async provideCallHierarchyOutgoingCalls(item) {
                const mods = (await workspaceTexts()).map(t => ({ file: t.uri.fsPath, text: t.text }));
                const def = callhier.definitions(mods).find(d => d.file === item.uri.fsPath && d.line === item.range.start.line);
                return def ? callhier.outgoing(mods, def).map(g => new vscode.CallHierarchyOutgoingCall(chItem(g.to), g.ranges.map(toRange))) : [];
            },
        }),
        vscode.languages.registerDocumentSemanticTokensProvider('aubit4gl', {
            async provideDocumentSemanticTokens(doc) {
                const model = analyze(doc.getText());
                const toks = semanticTokens(doc.getText(), { functions: await workspaceFunctions(), globals: globalVarsFor(model, path.dirname(doc.uri.fsPath), cfg().dbpath) });
                const b = new vscode.SemanticTokensBuilder(new vscode.SemanticTokensLegend(SEM_TYPES, SEM_MODS));
                for (const t of toks) b.push(t.line, t.col, t.length, SEM_TYPES.indexOf(t.type), t.modifiers.reduce((m, x) => m | (1 << SEM_MODS.indexOf(x)), 0));
                return b.build();
            },
        }, new vscode.SemanticTokensLegend(SEM_TYPES, SEM_MODS)),
        vscode.languages.registerFoldingRangeProvider('aubit4gl', {
            provideFoldingRanges: doc => foldingRanges(doc.getText()).map(r => new vscode.FoldingRange(r.start, r.end, r.kind === 'comment' ? vscode.FoldingRangeKind.Comment : undefined)),
        }),
        vscode.languages.registerCodeLensProvider('aubit4gl', {
            async provideCodeLenses(doc) {
                const lenses = [];
                const model = analyze(doc.getText());
                const texts = await workspaceTexts();
                for (const f of model.functions) {
                    const range = new vscode.Range(f.line, 0, f.line, 0);
                    if (f.kind === 'main') {
                        lenses.push(new vscode.CodeLens(range, { title: '$(play) Run', command: 'aubit4gl.run' }), new vscode.CodeLens(range, { title: '$(debug-alt) Debug', command: 'aubit4gl.debug' }));
                        continue;
                    }
                    const locs = [];
                    for (const t of texts) {
                        const here = t.uri.fsPath === doc.uri.fsPath;
                        for (const r of functionRanges(here ? doc.getText() : t.text, f.name)) {
                            if (here && r.line === f.line) continue;                                     // the definition itself
                            locs.push(new vscode.Location(t.uri, new vscode.Position(r.line, r.col)));
                        }
                    }
                    lenses.push(new vscode.CodeLens(range, { title: `${locs.length} reference${locs.length === 1 ? '' : 's'}`, command: locs.length ? 'editor.action.showReferences' : '', arguments: [doc.uri, new vscode.Position(f.line, 0), locs] }));
                }
                return lenses;
            },
        }),
        vscode.languages.registerRenameProvider('aubit4gl-form', fieldRenameProvider),
        vscode.languages.registerReferenceProvider('aubit4gl', {
            async provideReferences(doc, pos) {
                const r = await referencesFor(doc, pos);
                if (!r) return [];
                return r.hits.flatMap(h => h.ranges.map(x => new vscode.Location(h.uri, toRange(x))));
            },
        }),
        vscode.languages.registerRenameProvider('aubit4gl', {
            async prepareRename(doc, pos) {
                if (await fieldRenameTarget(doc, pos)) return fieldRenameProvider.prepareRename(doc, pos);       // a field position wins over a variable of the same name
                const r = await referencesFor(doc, pos);
                if (!r) throw new Error('There is nothing renameable here (only variables, record fields, form fields, functions and reports can be renamed).');
                if (!r.ref.renameable) throw new Error(`Cannot rename ${r.ref.name}: ${r.ref.reason}.`);
                return { range: toRange(r.ref.at), placeholder: r.ref.name };
            },
            async provideRenameEdits(doc, pos, newName) {
                const bad = checkNewName(newName);
                if (bad) throw new Error(bad);
                if (await fieldRenameTarget(doc, pos)) return fieldRenameProvider.provideRenameEdits(doc, pos, newName);
                const r = await referencesFor(doc, pos);
                if (!r || !r.ref.renameable) throw new Error('Cannot rename this symbol.');
                const edit = new vscode.WorkspaceEdit();
                for (const h of r.hits) for (const x of h.ranges) edit.replace(h.uri, toRange(x), newName);
                return edit;
            },
        }),
        vscode.languages.registerHoverProvider('aubit4gl', {
            async provideHover(doc, pos) {
                const sym = symbolAt(doc.getText(), pos.line, pos.character, await intelliContext(doc, 1500));
                if (!sym) return null;
                const md = new vscode.MarkdownString();
                if (sym.kind === 'table') {
                    md.appendCodeblock(sym.name, 'sql');
                    md.appendText(sym.detail);
                } else if (sym.kind === 'column') {
                    md.appendCodeblock(`${sym.table}.${sym.name} ${sym.type}`, 'sql');
                } else if (sym.kind === 'variable' || sym.kind === 'field') {
                    md.appendCodeblock(`${sym.name} ${sym.type}`.trim(), 'aubit4gl');
                    md.appendText(sym.kind === 'field' ? 'record field' : `${sym.scope || ''} variable`);
                } else {
                    md.appendCodeblock(sym.signature || sym.name, 'aubit4gl');
                    if (sym.documentation) md.appendText(sym.documentation);
                    else if (sym.file) md.appendText(`${path.basename(sym.file)}:${sym.line + 1}`);
                }
                return new vscode.Hover(md);
            },
        }),
    );

    vscode.workspace.textDocuments.forEach(d => { setTimeout(() => lintDocument(d), 800); if (cfg().checkOn !== 'off') schedule(d, 200); });
}

function deactivate() { timers.forEach(clearTimeout); stopWebUi(); }

module.exports = { activate, deactivate,
    _buildFingerprint: buildFingerprint,
    _setDebugBuilder: f => { debugBuilder = f; },
    _resolveDebugConfig: resolveDebugConfig,
    _setFormCompiler: f => { formCompiler = f; },
    _showFormPreview: showFormPreview,
    _addFormField: addFormField,
    _formMessage: m => formPreview && formPreview.panel.webview._receive(m),
    _schemaProvider: schemaProvider,
    _runSqlHistory: runFromHistory,
    _browseTable: browseTable,
    _setSqlRunner: f => { sqlRunner = f; },
    _runSql: runSqlCommand,
    _extract: extractCommand,
    _checkSetup: checkSetupCommand,
    _setGraphRunner: f => { graphRunner = f; },
    _showCallGraph: showCallGraph,
    _runTarget: runTarget,
    _projectPrograms: projectPrograms,
    _buildCommand: buildCommand,
    _lintSets: lintSets,
    _createProjectFile: createProjectFile,
    _addToProgram: addToProgram,
    _addProgram: addProgram,
    _setProjectFile: () => invalidateProjects(),
    _setWebUi: (factory, builder, forms) => { webUiFactory = factory; if (builder) webUiBuilder = builder; if (forms) webUiForms = forms; },
    _runInWebUi: runInWebUi,
    _stopWebUi: stopWebUi,
    _setLinter: f => { linter = f; lintRunning.clear(); },
    _lintDocument: lintDocument,
    _setExpected: f => { expectedProvider = f; expectedCache.clear(); },
    _setExpectedForm: f => { expectedFormProvider = f; expectedCache.clear(); },
    _setResolver: f => { resolver = f; resolvedCache.clear(); resolving.clear(); },
    _setSchemaLoader: f => { schemaLoader = f; schemaCache.clear(); schemaLoading.clear(); } };

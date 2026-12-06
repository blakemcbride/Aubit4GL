'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { parseCompilerOutput, refineLines, fallbackDiagnostic } = require('./errors');
const { extractVariables } = require('./writexml');
const { skeletonOf } = require('./skeleton');
const { truncateAtCursor, parseExpected } = require('./expected');
const { parseLint } = require('./lint');

/** Environment the Aubit tools need (bin/aubit sets up the rest). */
function aubitEnv(aubitDir, extra) {
    const env = { ...process.env, ...(extra || {}) };
    if (aubitDir) {
        env.AUBITDIR = aubitDir;
        env.PATH = `${path.join(aubitDir, 'bin')}${path.delimiter}${env.PATH || ''}`;
        env.LD_LIBRARY_PATH = `${path.join(aubitDir, 'lib')}${path.delimiter}${env.LD_LIBRARY_PATH || ''}`;
    }
    // The Informix ESQL plug-in needs libifsql.so, which lives in $INFORMIXDIR/lib/esql (not on the default path)
    if (env.INFORMIXDIR) {
        const have = (env.LD_LIBRARY_PATH || '').split(path.delimiter);
        const extra = [path.join(env.INFORMIXDIR, 'lib'), path.join(env.INFORMIXDIR, 'lib', 'esql')].filter(d => !have.includes(d) && fs.existsSync(d));
        if (extra.length) env.LD_LIBRARY_PATH = [...have.filter(Boolean), ...extra].join(path.delimiter);
    }
    return env;
}

function run(cmd, args, opts) {
    return new Promise(resolve => {
        const p = spawn(cmd, args, opts);
        if (opts.cancel) opts.cancel.proc = p;
        if (p.stdin) p.stdin.end();
        let out = '';
        const timer = setTimeout(() => { p.kill('SIGKILL'); out += '\nTimed out'; }, opts.timeoutMs || 60000);
        p.stdout.on('data', d => out += d);
        p.stderr.on('data', d => out += d);
        p.on('error', e => { clearTimeout(timer); resolve({ code: -1, out: String(e.message) }); });
        p.on('close', code => { clearTimeout(timer); resolve({ code, out }); });
    });
}

/**
 * Check a .4gl file IN PLACE: the compiler runs in the file's own directory with the NULL lextype
 * (A4GL_LEXTYPE=NULL: parse and check everything, write nothing) and A4GL_ERRFILE=- (error report on stdout
 * instead of <module>.err), so relative GLOBALS paths, includes and DBPATH resolve as in a real build and
 * no file is created. Unsaved editor text is compiled through a hidden temporary file next to the source
 * (the compiler cannot read stdin) which is deleted afterwards.
 */
async function checkSource(file, text, opts) {
    const dir = path.dirname(file);
    const base = path.basename(file);
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', '4glc') : '4glc';
    if (opts.aubitDir && !fs.existsSync(compiler)) {
        return { ok: false, diagnostics: [], raw: '', unavailable: `4glc not found at ${compiler} (set aubit4gl.aubitDir)` };
    }
    let target = base, temp = null;
    let onDisk = null;
    try { onDisk = fs.readFileSync(file, 'utf8'); } catch (e) { /* new, unsaved file */ }
    if (onDisk !== text) {                       // editor has unsaved changes (or the file is new)
        temp = path.join(dir, `.a4glcheck-${process.pid}-${base}`);
        fs.writeFileSync(temp, text);
        target = path.basename(temp);
    }
    const dbpath = [dir, ...(opts.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter);
    const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_LEXTYPE: 'NULL', A4GL_ERRFILE: '-', A4GL_EXPECTED_TOKENS: 'Y', DBPATH: dbpath });
    try {
        const r = await run(compiler, [target], { cwd: dir, env, timeoutMs: opts.timeoutMs });
        if (r.code === -1) return { ok: false, diagnostics: [], raw: r.out, unavailable: r.out };
        let diagnostics = refineLines(parseCompilerOutput(r.out), text);
        if (r.code !== 0 && !diagnostics.some(d => d.severity === 'error')) {
            const fb = fallbackDiagnostic(r.out, text);
            if (fb) diagnostics = [fb, ...diagnostics];
        }
        return { ok: r.code === 0 && !diagnostics.some(d => d.severity === 'error'), diagnostics, raw: r.out };
    } finally {
        if (temp) { try { fs.unlinkSync(temp); } catch (e) { /* already gone */ } }
    }
}

/**
 * Check one file. Forms (.per) are compiled with fcompile in a temporary directory (a form has no GLOBALS
 * or includes, and fcompile has no check-only mode); 4GL source is checked in place - see checkSource.
 *
 * @param {string} file      absolute path of the .4gl or .per
 * @param {string} text      current editor contents (may be unsaved)
 * @param {{aubitDir?:string, env?:object, dbpath?:string[]}} opts
 * @returns {Promise<{ok:boolean, diagnostics:object[], raw:string, unavailable?:string}>}
 */
async function checkFile(file, text, opts = {}) {
    if (!/\.per$/i.test(file)) return checkSource(file, text, opts);
    const aubit = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'aubit') : 'aubit';
    if (opts.aubitDir && !fs.existsSync(aubit)) {
        return { ok: false, diagnostics: [], raw: '', unavailable: `aubit not found at ${aubit} (set aubit4gl.aubitDir)` };
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-check-'));
    try {
        const base = path.basename(file);
        fs.writeFileSync(path.join(dir, base), text);
        const r = await run(aubit, ['fcompile', base], { cwd: dir, env: aubitEnv(opts.aubitDir, opts.env), timeoutMs: opts.timeoutMs });
        let raw = r.out;
        const errFile = path.join(dir, base.replace(/\.\w+$/, '.err'));
        if (fs.existsSync(errFile)) raw += '\n' + fs.readFileSync(errFile, 'utf8');
        if (r.code === -1) return { ok: false, diagnostics: [], raw, unavailable: raw };
        const diagnostics = parseCompilerOutput(raw);
        return { ok: r.code === 0 && !diagnostics.some(d => d.severity === 'error'), diagnostics, raw };
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

/**
 * Ask the compiler what the variables really are. `record like customer.*` and `like table.col` can only be
 * resolved by the compiler with a database connection; its WRITE backend records the result for every
 * variable. Runs in place (so GLOBALS/DBPATH resolve) with the output redirected to a temp file via
 * OVERRIDE_PACKER_OUTPUT - nothing is written next to the source apart from the GLOBALS cache noted in
 * checkSource and the hidden skeleton file for the length of the compile.
 *
 * @returns {Promise<{ok:boolean, vars?:{module,imported,functions}, reason?:string}>}
 */
async function resolveTypes(file, text, opts = {}) {
    const dir = path.dirname(file);
    const base = path.basename(file);
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', '4glc') : '4glc';
    if (opts.aubitDir && !fs.existsSync(compiler)) return { ok: false, reason: `4glc not found at ${compiler}` };
    // Compile a declarations-only skeleton, not the text itself: the code around the cursor is usually
    // half-typed (`let r.` ...), which would stop the compiler before it records anything. The skeleton goes
    // through a hidden file next to the source so relative GLOBALS paths still resolve.
    const temp = path.join(dir, `.a4glresolve-${process.pid}-${base}`);
    fs.writeFileSync(temp, skeletonOf(text));
    const target = path.basename(temp);
    const out = path.join(os.tmpdir(), `a4gl-write-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.xml`);
    const dbpath = [dir, ...(opts.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter);
    const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_LEXTYPE: 'WRITE', A4GL_PACKER: 'XML', OVERRIDE_PACKER_OUTPUT: out, A4GL_ERRFILE: '-', DBPATH: dbpath });
    try {
        const r = await run(compiler, [target], { cwd: dir, env, timeoutMs: opts.timeoutMs || 30000 });
        if (r.code === -1) return { ok: false, reason: r.out };
        if (!fs.existsSync(out)) {
            const why = parseCompilerOutput(r.out).find(d => d.severity === 'error');
            return { ok: false, reason: why ? why.message : (r.out.trim().split('\n').pop() || 'the compiler wrote no output') };
        }
        return { ok: true, vars: extractVariables(fs.readFileSync(out, 'utf8')) };
    } finally {
        try { fs.unlinkSync(out); } catch (e) { /* not written */ }
        try { fs.unlinkSync(temp); } catch (e) { /* gone */ }
    }
}

/**
 * Ask the compiler's parser which tokens may come next at a position (see expected.js). The text is cut at the
 * start of the word being typed and compiled in place through a hidden file. Resolves to
 * {ok:true, expected, prefix} or {ok:false, reason}. It fails (so the caller falls back to static completion) when the
 * code BEFORE the cursor has a syntax or semantic error, because the parser then stops before reaching the cursor.
 */
async function expectedTokens(file, text, line, col, opts = {}) {
    const dir = path.dirname(file);
    const base = path.basename(file);
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', '4glc') : '4glc';
    if (opts.aubitDir && !fs.existsSync(compiler)) return { ok: false, reason: `4glc not found at ${compiler}` };
    const cut = truncateAtCursor(text, line, col);
    const temp = path.join(dir, `.a4glexpect-${process.pid}-${base}`);
    const out = path.join(os.tmpdir(), `a4gl-expect-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`);
    fs.writeFileSync(temp, cut.text);
    const dbpath = [dir, ...(opts.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter);
    const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_LEXTYPE: 'NULL', A4GL_ERRFILE: '-', A4GL_COMPLETE_FILE: out, DBPATH: dbpath });
    try {
        const r = await run(compiler, [path.basename(temp)], { cwd: dir, env, timeoutMs: opts.timeoutMs || 3000 });
        if (r.code === -1) return { ok: false, reason: r.out };
        if (!fs.existsSync(out)) return { ok: false, reason: 'the parser stopped before the cursor or this 4glc has no completion support' };
        const expected = parseExpected(fs.readFileSync(out, 'utf8'));
        if (!expected) return { ok: false, reason: 'empty result' };
        if (expected.errors > 0) return { ok: false, reason: 'the code before the cursor has an error, so the parser state there is not reliable' };
        return { ok: true, expected, prefix: cut.prefix };
    } finally {
        try { fs.unlinkSync(out); } catch (e) { /* not written */ }
        try { fs.unlinkSync(temp); } catch (e) { /* gone */ }
    }
}

/**
 * The same for a form (.per): `fcompile` has no check-only mode and no GLOBALS, so the cut text goes to a temporary
 * directory; the hook stops fcompile before it writes anything.
 */
async function expectedFormTokens(file, text, line, col, opts = {}) {
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'fcompile') : 'fcompile';
    if (opts.aubitDir && !fs.existsSync(compiler)) return { ok: false, reason: `fcompile not found at ${compiler}` };
    const cut = truncateAtCursor(text, line, col);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-fexpect-'));
    const out = path.join(dir, 'expected.json');
    fs.writeFileSync(path.join(dir, 'form.per'), cut.text);
    const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_COMPLETE_FILE: out });
    try {
        const r = await run(compiler, ['form.per'], { cwd: dir, env, timeoutMs: opts.timeoutMs || 3000 });
        if (r.code === -1) return { ok: false, reason: r.out };
        if (!fs.existsSync(out)) return { ok: false, reason: 'the form parser stopped before the cursor, or this fcompile has no completion support' };
        const expected = parseExpected(fs.readFileSync(out, 'utf8'));
        if (!expected) return { ok: false, reason: 'empty result' };
        if (expected.errors > 0) return { ok: false, reason: 'the form before the cursor has an error, so the parser state there is not reliable' };
        return { ok: true, expected, prefix: cut.prefix };
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* gone */ } }
}

/**
 * Lint modules with fgllint. Each module is compiled in place with the WRITE lextype and the PACKED packer into a
 * temporary .mif (so GLOBALS and DBPATH resolve as in a build), then fgllint reads all the .mif files together, which
 * is what lets it check calls ACROSS modules (parameter counts, reports started in one module and defined in another).
 *
 * @param {{file:string, text:string}[]} modules
 * @returns {Promise<{ok:boolean, findings?:object[], skipped?:string[], reason?:string}>}  skipped: modules that did not compile
 */
async function compileMifs(modules, opts = {}) {
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', '4glc') : '4glc';
    if (opts.aubitDir && !fs.existsSync(compiler)) return { ok: false, reason: `4glc not found at ${compiler}` };
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-lint-'));
    const mifs = [], skipped = [], hidden = [];
    const cleanup = () => {
        for (const h of hidden) { try { fs.unlinkSync(h); } catch (e) { /* gone */ } }
        try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* gone */ }
    };
    try {
        let n = 0;
        for (const m of modules) {
            if (opts.cancel && opts.cancel.cancelled) { cleanup(); return { ok: false, cancelled: true, reason: 'cancelled' }; }
            if (opts.onProgress) opts.onProgress(n, modules.length, m.file);
            const dir = path.dirname(m.file), base = path.basename(m.file);
            let target = base;
            let onDisk = null;
            try { onDisk = fs.readFileSync(m.file, 'utf8'); } catch (e) { /* unsaved */ }
            if (onDisk !== m.text) {
                const t = path.join(dir, `.a4gllint-${process.pid}-${base}`);
                fs.writeFileSync(t, m.text); hidden.push(t); target = path.basename(t);
            }
            const mif = path.join(tmp, `${String(n++).padStart(4, '0')}-${base.replace(/\.\w+$/, '')}.mif`);
            const dbpath = [dir, ...(opts.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter);
            const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_LEXTYPE: 'WRITE', A4GL_PACKER: 'PACKED', A4GL_PACKED_EXT: '.mif', OVERRIDE_PACKER_OUTPUT: mif, A4GL_ERRFILE: '-', DBPATH: dbpath });
            const r = await run(compiler, [target], { cwd: dir, env, timeoutMs: opts.moduleTimeoutMs || 30000, cancel: opts.cancel });
            if (opts.cancel && opts.cancel.cancelled) { cleanup(); return { ok: false, cancelled: true, reason: 'cancelled' }; }
            if (r.code === -1) { cleanup(); return { ok: false, reason: r.out }; }
            if (fs.existsSync(mif)) mifs.push(mif); else skipped.push(m.file);
        }
        return { ok: true, tmp, mifs, skipped, cleanup };
    } catch (e) { cleanup(); throw e; }
}

async function lintModules(modules, opts = {}) {
    const linter = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'fgllint') : 'fgllint';
    if (opts.aubitDir && !fs.existsSync(linter)) return { ok: false, reason: `fgllint not found at ${linter} (build it: make -C compilers/4glc fgllint)` };
    const c = await compileMifs(modules, opts);
    if (!c.ok) return c;
    try {
        if (!c.mifs.length) return { ok: true, findings: [], skipped: c.skipped };
        const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_PACKER: 'PACKED', A4GL_PACKED_EXT: '.mif', LINTSEVERITY: String(opts.minSeverity || 1), A4GL_LINTFILE: '' });
        const r = await run(linter, c.mifs, { cwd: c.tmp, env, timeoutMs: opts.timeoutMs || 60000, cancel: opts.cancel });
        if (opts.cancel && opts.cancel.cancelled) return { ok: false, cancelled: true, reason: 'cancelled' };
        if (r.code === -1) return { ok: false, reason: r.out };
        return { ok: true, findings: parseLint(r.out), skipped: c.skipped };
    } finally { c.cleanup(); }
}

/**
 * The whole-program call graph: the modules are compiled to .mif like for lint and `fglcalltree` analyses them together; it writes
 * calltree.dot into its working directory, which is returned as text.
 * @returns {Promise<{ok:boolean, dot?:string, skipped?:string[], reason?:string}>}
 */
async function callGraphModules(modules, opts = {}) {
    const tool = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'fglcalltree') : 'fglcalltree';
    if (opts.aubitDir && !fs.existsSync(tool)) return { ok: false, reason: `fglcalltree not found at ${tool} (make -C compilers/4glc)` };
    const c = await compileMifs(modules, opts);
    if (!c.ok) return c;
    try {
        if (!c.mifs.length) return { ok: false, reason: 'none of the modules compiled', skipped: c.skipped };
        const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), A4GL_PACKER: 'PACKED', A4GL_PACKED_EXT: '.mif' });
        const r = await run(tool, c.mifs, { cwd: c.tmp, env, timeoutMs: opts.timeoutMs || 60000 });
        const dot = path.join(c.tmp, 'calltree.dot');
        if (!fs.existsSync(dot)) return { ok: false, reason: `fglcalltree wrote no calltree.dot: ${r.out.slice(-300)}`, skipped: c.skipped };
        return { ok: true, dot: fs.readFileSync(dot, 'utf8'), skipped: c.skipped };
    } finally { c.cleanup(); }
}

/**
 * Build a program for debugging: `aubit 4glpc -g` with INCLINES=yes, so the generated C carries `#line` directives that
 * map every statement to its .4gl line and gdb can break and step on 4GL lines. Runs in the source directory so the
 * compiler's debug info records it as the compilation directory (breakpoint paths then match the editor's).
 *
 * @returns {Promise<{ok:boolean, output:string}>}
 */
async function buildDebug(sources, out, opts = {}) {
    const aubit = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'aubit') : 'aubit';
    if (opts.aubitDir && !fs.existsSync(aubit)) return { ok: false, output: `aubit not found at ${aubit} (set aubit4gl.aubitDir)` };
    const dir = opts.cwd || path.dirname(sources[0]);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), INCLINES: 'yes', DBPATH: [dir, ...(opts.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter) });
    const objs = [];
    let pre = '';
    for (const per of opts.embedForms || []) {                        // forms built into the program: fcompile -c, then the C
        const afrc = per.replace(/\.per$/i, '.afr.c'), obj = per.replace(/\.per$/i, '.afr.o');
        const a = await run(aubit, ['fcompile', '-c', per], { cwd: dir, env, timeoutMs: opts.timeoutMs || 180000 });
        const b = a.code === 0 ? await run(aubit, ['4glpc', '-t', 'C', '-c', '-o', obj, afrc], { cwd: dir, env, timeoutMs: opts.timeoutMs || 180000 }) : a;
        pre += a.out + (b === a ? '' : b.out);
        if (a.code !== 0 || b.code !== 0 || !fs.existsSync(obj)) return { ok: false, output: `${pre}\nembedding ${path.basename(per)} failed` };
        objs.push(obj);
    }
    const r = await run(aubit, ['4glpc', '-g', ...sources.map(f => path.relative(dir, f) || f), ...objs, ...(opts.extra || []), '-o', out], { cwd: dir, env, timeoutMs: opts.timeoutMs || 180000 });
    const ok = r.code === 0 && fs.existsSync(out);
    return { ok, output: ok ? r.out : r.out + linkErrors(out) };
}

/** 4glpc says only "Error compiling <out>"; the linker's complaints are in <out>.err (undefined or multiply defined functions). */
function linkErrors(out) {
    try {
        const lines = fs.readFileSync(out + '.err', 'utf8').split('\n').map(l => l.replace(/^\/usr\/bin\/ld: /, '')).filter(Boolean);
        if (!lines.length) return '';
        const shown = lines.slice(0, 15).map(l => '  ' + l.replace(/\/[^\s:]*\/([^/\s:]+\.\w+)/g, '$1'));
        return `\nlink errors (${lines.length} lines, from ${out}.err):\n${shown.join('\n')}${lines.length > 15 ? '\n  ...' : ''}\n`;
    } catch (e) { return ''; }
}

/**
 * `fcompile -json` each form into the program's directory, where the web UI finds <form>.json (found through DBPATH).
 * @returns {Promise<{ok:boolean, output:string}>}
 */
async function compileFormsJson(forms, opts = {}) {
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'fcompile') : 'fcompile';
    if (opts.aubitDir && !fs.existsSync(compiler)) return { ok: false, output: `fcompile not found at ${compiler}` };
    const dir = opts.cwd || path.dirname(forms[0]);
    const env = aubitEnv(opts.aubitDir, { ...(opts.env || {}), DBPATH: [dir, ...(opts.dbpath || []), process.env.DBPATH].filter(Boolean).join(path.delimiter) });
    let output = '';
    for (const f of forms) {
        const r = await run(compiler, ['-json', f], { cwd: path.dirname(f), env, timeoutMs: opts.timeoutMs || 60000 });
        output += r.out;
        if (r.code !== 0) return { ok: false, output: `fcompile -json ${path.basename(f)} failed:\n${output}` };
    }
    return { ok: true, output };
}

/**
 * Compile a form to JSON for the preview (`fcompile -json`, in a temporary directory like the form check).
 * @returns {Promise<{ok:boolean, form?:object, output:string}>}
 */
async function formToJson(file, text, opts = {}) {
    const compiler = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'fcompile') : 'fcompile';
    if (opts.aubitDir && !fs.existsSync(compiler)) return { ok: false, output: `fcompile not found at ${compiler}` };
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-preview-'));
    try {
        fs.writeFileSync(path.join(dir, 'form.per'), text);
        const r = await run(compiler, ['-json', 'form.per'], { cwd: dir, env: aubitEnv(opts.aubitDir, opts.env), timeoutMs: opts.timeoutMs || 20000 });
        const out = path.join(dir, 'form.json');
        if (r.code !== 0 || !fs.existsSync(out)) {
            const err = path.join(dir, 'form.err');
            return { ok: false, output: (fs.existsSync(err) ? fs.readFileSync(err, 'utf8') : '') || r.out };
        }
        try { return { ok: true, form: JSON.parse(fs.readFileSync(out, 'utf8')), output: r.out }; } catch (e) { return { ok: false, output: `unreadable JSON: ${e.message}` }; }
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* gone */ } }
}

/**
 * Run SQL with `adbaccess <database> <script>` (it detects the driver from A4GL_SQLTYPE / aubitrc, like the schema loader).
 * @returns {Promise<{ok:boolean, output:string}>}
 */
async function runSql(database, sql, opts = {}) {
    const tool = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'adbaccess') : 'adbaccess';
    if (opts.aubitDir && !fs.existsSync(tool)) return { ok: false, output: `adbaccess not found at ${tool}` };
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-sql-'));
    try {
        const file = path.join(dir, 'query.sql');
        fs.writeFileSync(file, sql);
        const r = await run(tool, [database, file], { cwd: dir, env: aubitEnv(opts.aubitDir, opts.env), timeoutMs: opts.timeoutMs || 60000, stdin: '' });
        return { ok: r.code !== -1, output: r.out };
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* gone */ } }
}

module.exports = { checkFile, resolveTypes, expectedTokens, expectedFormTokens, lintModules, callGraphModules, buildDebug, linkErrors, compileFormsJson, formToJson, runSql, aubitEnv };

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { Transformer, cleanCharValue, fglName, toC, ERROR_FILTER } = require('../src/debug-transform');
const { Reader, frame } = require('../src/dap');
const { resolveLaunch } = require('../src/debugconfig');
const { buildDebug, aubitEnv } = require('../src/runner');
const vt = require('../src/vartypes');
const { makeEnricher, declaredVar } = require('../src/enrich');

test('DAP framing round trip, including split chunks and non-ASCII', () => {
    const r = new Reader();
    const wire = Buffer.from(frame({ a: 'é' }) + frame({ b: 2 }));
    assert.deepStrictEqual(r.push(wire.slice(0, 10)), []);
    assert.deepStrictEqual(r.push(wire.slice(10)), [{ a: 'é' }, { b: 2 }]);
});

test('CHAR values lose gdb padding; names are shown as 4GL names', () => {
    assert.strictEqual(cleanCharValue('"hello     "'), '"hello"');
    assert.strictEqual(cleanCharValue('"ab\\000\\000"'), '"ab"');
    assert.strictEqual(cleanCharValue('"abc", \'\\000\' <repeats 6 times>'), '"abc"');
    assert.strictEqual(cleanCharValue('42'), '42');
    assert.strictEqual(fglName('main'), 'MAIN');
    assert.strictEqual(fglName('aclfgl_show'), 'show');
    assert.strictEqual(fglName('A4GL_push_int'), 'A4GL_push_int');
});

test('transformer: scopes, internal locals, nested records, frames', () => {
    const t = new Transformer();
    t.phase = 'ready';
    const go = (command, args, body) => { t.fromClient({ type: 'request', seq: go.n = (go.n || 0) + 1, command, arguments: args }); return t.fromAdapter({ type: 'response', request_seq: go.n, command, success: true, body }).forward; };
    const sc = go('scopes', { frameId: 0 }, { scopes: [{ name: 'Arguments', variablesReference: 1 }, { name: 'Locals', variablesReference: 2 }, { name: 'Registers', variablesReference: 3 }] });
    assert.deepStrictEqual(sc.body.scopes.map(s => s.name), ['Variables']);
    const vars = go('variables', { variablesReference: 2 }, { variables: [
        { name: '_objData', value: '', variablesReference: 0 }, { name: '_nargs', value: '0', variablesReference: 0 },
        { name: 'name', value: '"hello     "', variablesReference: 0 }, { name: 'r', value: '', variablesReference: 9 }] });
    assert.deepStrictEqual(vars.body.variables.map(v => v.name), ['name', 'r']);
    assert.strictEqual(vars.body.variables[0].value, '"hello"');
    const rec = go('variables', { variablesReference: 9 }, { variables: [{ name: '_x', value: '1' }, { name: 'b', value: '"xyz  "' }] });
    assert.strictEqual(rec.body.variables[1].value, '"xyz"', 'record members are cleaned too');
    assert.strictEqual(rec.body.variables.length, 2, 'only top-level internals are hidden: a record member may legally start with an underscore');
    const st = go('stackTrace', {}, { stackFrames: [{ name: 'aclfgl_show', source: { path: '/p/a.4gl', name: 'a.4gl' } }, { name: 'main', source: { path: '/p/a.4gl' } }, { name: 'A4GL_x', source: { path: '/lib/x.c', name: 'x.c' } }] });
    assert.deepStrictEqual(st.body.stackFrames.map(f => f.name), ['show', 'MAIN', 'A4GL_x']);
    assert.strictEqual(st.body.stackFrames[2].presentationHint, 'subtle');
    assert.strictEqual(st.body.stackFrames[0].presentationHint, undefined);
    // errors and events pass through untouched
    assert.deepStrictEqual(t.fromAdapter({ type: 'event', event: 'stopped' }), { forward: { type: 'event', event: 'stopped' }, inject: [] });
});

test('startup sequencing: hold breakpoints until the program is stopped at MAIN, then resume it after configurationDone', () => {
    const t = new Transformer();
    const req = (seq, command, args) => ({ type: 'request', seq, command, arguments: args });
    const launch = t.fromClient(req(1, 'launch', { program: '/p' }));
    assert.deepStrictEqual(launch.map(m => m.command), ['launch', 'configurationDone'], 'gdb 14 and 16+ only start the program on configurationDone');
    assert.strictEqual(t.fromAdapter({ type: 'response', request_seq: launch[1].seq, command: 'configurationDone', success: true }).forward, null, 'the client did not send that one');
    assert.strictEqual(launch[0].arguments.stopAtBeginningOfMainSubprogram, true, 'gdb is told to stop at the start of MAIN');
    assert.deepStrictEqual(t.fromClient(req(2, 'setBreakpoints', {})), [], 'held: the program is not stopped yet');
    assert.deepStrictEqual(t.fromClient(req(3, 'configurationDone', {})), []);
    const entry = t.fromAdapter({ type: 'event', event: 'stopped', body: { threadId: 7, reason: 'breakpoint' } });
    assert.strictEqual(entry.forward, null, 'the entry stop is hidden from the user');
    assert.deepStrictEqual(entry.inject.map(m => m.command), ['setBreakpoints', 'threads'], 'the backlog is released in order, without a second configurationDone');
    assert.deepStrictEqual(t.fromClient(req(4, 'stackTrace', {})).map(m => m.command), ['stackTrace'], 'after that, requests pass straight through');
    const done = t.fromAdapter({ type: 'response', seq: 9, request_seq: 3, command: 'threads', success: true, body: { threads: [] } });
    assert.deepStrictEqual(done.forward, { seq: 9, type: 'response', request_seq: 3, command: 'configurationDone', success: true }, 'the client sees the answer to what it asked');
    assert.deepStrictEqual(done.inject.map(m => [m.command, m.arguments.threadId]), [['continue', 7]], 'the proxy resumes the program');
    assert.strictEqual(t.fromAdapter({ type: 'response', request_seq: done.inject[0].seq, success: true }).forward, null, 'the answer to its own request is not forwarded');
    // stop on entry: the stop is shown and nothing is resumed
    const u = new Transformer();
    u.fromClient(req(1, 'launch', { stopAtBeginningOfMainSubprogram: true }));
    u.fromClient(req(2, 'configurationDone', {}));
    const e2 = u.fromAdapter({ type: 'event', event: 'stopped', body: { threadId: 1 } });
    assert.ok(e2.forward);
    assert.deepStrictEqual(u.fromAdapter({ type: 'response', request_seq: 2, command: 'threads', success: true }).inject, []);
});

test('4GL expressions become C expressions for watch / hover', () => {
    assert.strictEqual(toC('n = 42'), 'n == 42');
    assert.strictEqual(toC('n <> 1 and m >= 2 or not k'), 'n != 1 && m >= 2 || ! k');
    assert.strictEqual(toC('a <= b'), 'a <= b');
    assert.strictEqual(toC('x mod 3 = 0'), 'x % 3 == 0');
    assert.strictEqual(toC('flag = true'), 'flag == 1');
    assert.strictEqual(toC('s = "a and b = c"'), 's == "a and b = c"', 'string contents are untouched');
    assert.strictEqual(toC('n == 1'), 'n == 1', 'already C');
    const t = new Transformer();
    t.phase = 'ready';
    const [m] = t.fromClient({ type: 'request', seq: 1, command: 'evaluate', arguments: { expression: 'n = 1', context: 'watch' } });
    assert.strictEqual(m.arguments.expression, 'n == 1');
    const [r] = t.fromClient({ type: 'request', seq: 2, command: 'evaluate', arguments: { expression: 'p = 1', context: 'repl' } });
    assert.strictEqual(r.arguments.expression, 'p = 1', 'the debug console keeps gdb syntax');
});

test('declared 4GL types come from the DEFINEs; DATE and DECIMAL are recognised', () => {
    const src = 'database x\ndefine g_total decimal(10,2)\nmain\n  define d date, n integer\n  define price money(8,2)\n  define r record like t.*\nend main\nfunction f(p)\n  define p smallint\n  define s varchar(20)\nend function\n';
    assert.strictEqual(vt.declaredType(src, 'MAIN', 'd'), 'date');
    assert.strictEqual(vt.declaredType(src, 'main', 'PRICE'), 'money(8,2)');
    assert.strictEqual(vt.declaredType(src, 'f', 'p'), 'smallint', 'a parameter takes its DEFINE type');
    assert.strictEqual(vt.declaredType(src, 'f', 's'), 'varchar(20)');
    assert.strictEqual(vt.declaredType(src, 'f', 'g_total'), 'decimal(10,2)', 'a module variable');
    assert.strictEqual(vt.declaredType(src, 'MAIN', 'r'), null, 'records/LIKE are left as gdb shows them');
    assert.strictEqual(vt.declaredType(src, 'MAIN', 'nope'), null);
    assert.ok(vt.isDecimal('decimal(10,2)') && vt.isDecimal('money(8,2)') && !vt.isDecimal('integer'));
    assert.strictEqual(vt.formatDate('0'), '1899-12-31');
    assert.strictEqual(vt.formatDate('46298'), '2026-10-04');
    assert.strictEqual(vt.formatDate('x'), null);
    assert.strictEqual(vt.quoted('0x7ffff7a25f40 <buff> "12.50"'), '12.50');
    assert.strictEqual(vt.quoted('0x0'), null);
    assert.strictEqual(vt.decimalExpression('price'), '(char*)&price.dec_data[2]');
    assert.strictEqual(vt.formatDecimal('00000012.50', '10'), '12.50');
    assert.strictEqual(vt.formatDecimal('00000000.75', '138'), '-0.75');
    assert.strictEqual(vt.formatDecimal('', '10'), '', 'NULL');
    assert.strictEqual(vt.quoted('\'0\' <repeats 13 times>, "3.14"'), '00000000000003.14');
    assert.strictEqual(vt.formatDatetime('202403051430150000000000', '1', '6'), '2024-03-05 14:30:15');
    assert.strictEqual(vt.formatDatetime('000000001020301230000000', '4', '9'), '10:20:30.123');
    assert.strictEqual(vt.formatDatetime('', '-11728', '32767'), '', 'NULL');
    assert.strictEqual(vt.formatDatetime('garbage', '1', '6'), null);
});

test('INTERVAL text follows the declared qualifier', () => {
    const f = (o) => ({ i_years: 0, i_months: 0, i_days: 0, i_hours: 0, i_minutes: 0, i_seconds: 0, i_fractions: 0, is_neg: 0, ...o });
    assert.strictEqual(vt.formatInterval('interval day to minute', f({ i_days: 3, i_hours: 4, i_minutes: 5 })), '3 04:05');
    assert.strictEqual(vt.formatInterval('interval year to month', f({ i_years: 2, i_months: 7 })), '2-07');
    assert.strictEqual(vt.formatInterval('interval hour to second', f({ i_hours: 1, i_minutes: 2, i_seconds: 3 })), '1:02:03');
    assert.strictEqual(vt.formatInterval('interval day(3) to day', f({ i_days: 120 })), '120');
    assert.strictEqual(vt.formatInterval('interval minute to second', f({ i_minutes: 5, i_seconds: 9, is_neg: 1 })), '-5:09');
    assert.strictEqual(vt.formatInterval('interval second to fraction', f({ i_seconds: 4, i_fractions: 25000 })), '4.25');
    assert.strictEqual(vt.formatInterval('integer', f({})), null);
    assert.ok(vt.isDatetime('datetime year to second') && vt.isInterval('interval day to minute') && !vt.isDatetime('date'));
});

test('the transformer remembers which frame a Variables scope belongs to', () => {
    const t = new Transformer();
    t.phase = 'ready';
    const go = (command, args, body) => { const seq = (go.n = (go.n || 0) + 1); t.fromClient({ type: 'request', seq, command, arguments: args }); return t.fromAdapter({ type: 'response', request_seq: seq, command, success: true, body }).forward; };
    go('stackTrace', {}, { stackFrames: [{ id: 5, name: 'aclfgl_show', source: { path: '/p/a.4gl' } }] });
    go('scopes', { frameId: 5 }, { scopes: [{ name: 'Locals', variablesReference: 11 }] });
    const v = go('variables', { variablesReference: 11 }, { variables: [{ name: 'p', value: '1', variablesReference: 0 }] });
    assert.deepStrictEqual(v.frame, { id: 5, path: '/p/a.4gl', name: 'show' });
    assert.ok(!JSON.stringify(v).includes('"frame"'), 'not sent to the client');
});

const deps = (over = {}) => ({ activeFile: '/w/main.4gl', tmpdir: '/tmp', env: { PATH: '/bin', AUBITDIR: '/a' }, build: async () => ({ ok: true, output: '' }), which: () => false, freePort: async () => 4711, startTerminal() {}, ...over });

test('launch config: builds the active file with debug info and launches gdb on the result', async () => {
    let built = null;
    const r = await resolveLaunch({ type: 'aubit4gl', request: 'launch', name: 'x', args: ['1'], env: { A: 'b' }, stopOnEntry: true }, deps({ build: async (src, out, o) => { built = { src, out, o }; return { ok: true, output: '' }; } }));
    assert.deepStrictEqual(built.src, ['/w/main.4gl']);
    assert.strictEqual(built.o.cwd, '/w');
    assert.strictEqual(r.config.request, 'launch');
    assert.strictEqual(r.config.program, built.out);
    assert.strictEqual(r.config.cwd, '/w');
    assert.deepStrictEqual(r.config.args, ['1']);
    assert.strictEqual(r.config.env.A, 'b');
    assert.strictEqual(r.config.env.AUBITDIR, '/a', 'the whole environment is passed: gdb replaces the inferior\'s');
    assert.strictEqual(r.config.stopAtBeginningOfMainSubprogram, true);
});

test('launch config: without "sources" the modules the program needs are found by the closure; "sources" overrides it', async () => {
    let built = null;
    const closure = async main => [main, '/w/util.4gl', '/w/sub/deep.4gl'];
    await resolveLaunch({}, deps({ closure, build: async s => { built = s; return { ok: true }; } }));
    assert.deepStrictEqual(built, ['/w/main.4gl', '/w/util.4gl', '/w/sub/deep.4gl']);
    await resolveLaunch({ sources: ['only.4gl'] }, deps({ closure, build: async s => { built = s; return { ok: true }; } }));
    assert.deepStrictEqual(built, ['/w/main.4gl', '/w/only.4gl']);
    await resolveLaunch({}, deps({ closure: null, build: async s => { built = s; return { ok: true }; } }));
    assert.deepStrictEqual(built, ['/w/main.4gl'], 'closure switched off: just the open file');
});

test('launch config: an unchanged program is not rebuilt', async () => {
    let builds = 0;
    const stamps = new Map();
    const d = () => deps({ build: async () => { builds++; return { ok: true }; }, upToDate: async (p, s) => stamps.get(p) === s.join('|'), markBuilt: async (p, s) => { stamps.set(p, s.join('|')); } });
    await resolveLaunch({}, d());
    await resolveLaunch({}, d());
    assert.strictEqual(builds, 1, 'the second launch reuses the build');
    stamps.clear();
    await resolveLaunch({}, d());
    assert.strictEqual(builds, 2, 'a changed fingerprint rebuilds');
    const failed = await resolveLaunch({}, deps({ build: async () => ({ ok: false, output: 'x' }), upToDate: async () => false, markBuilt: async () => { throw new Error('must not mark a failed build'); } }));
    assert.match(failed.error, /Build failed/);
});

test('launch config: extra modules, no build, errors', async () => {
    let built = null;
    await resolveLaunch({ source: '/w/main.4gl', sources: ['util.4gl', '/x/more.4gl'] }, deps({ build: async s => { built = s; return { ok: true }; } }));
    assert.deepStrictEqual(built, ['/w/main.4gl', '/w/util.4gl', '/x/more.4gl']);
    let called = false;
    const prebuilt = await resolveLaunch({ program: '/w/prog', build: false }, deps({ build: async () => { called = true; return { ok: true }; } }));
    assert.strictEqual(called, false);
    assert.strictEqual(prebuilt.config.program, '/w/prog');
    assert.match((await resolveLaunch({}, deps({ activeFile: null }))).error, /Open the main \.4gl/);
    assert.match((await resolveLaunch({}, deps({ activeFile: '/w/readme.md' }))).error, /Open the main \.4gl/);
    const bad = await resolveLaunch({}, deps({ build: async () => ({ ok: false, output: 'line1\nundefined variable x' }) }));
    assert.match(bad.error, /Build failed[\s\S]*undefined variable x/);
});

test('launch config: terminal mode attaches to gdbserver when it exists, otherwise falls back with a warning', async () => {
    let started = null;
    const ok = await resolveLaunch({ console: 'terminal', args: ['a b'] }, deps({ which: c => c === 'gdbserver', startTerminal: (cmd, o) => { started = { cmd, o }; } }));
    assert.strictEqual(ok.config.request, 'attach');
    assert.strictEqual(ok.config.target, 'localhost:4711');
    assert.match(started.cmd, /^gdbserver --once localhost:4711 ".*main" "a b"$/);
    const no = await resolveLaunch({ console: 'terminal' }, deps());
    assert.strictEqual(no.config.request, 'launch');
    assert.match(no.warnings[0], /gdbserver/);
});

// ---- the real thing: compile with debug info, drive the proxy over DAP, stop on a .4gl line
const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const gdbOk = (() => { const r = spawnSync('gdb', ['-q', '--interpreter=dap'], { input: '', timeout: 5000 }); return !r.error; })();
const have = gdbOk && fs.existsSync(path.join(AUBITDIR, 'bin', 'aubit')) && fs.existsSync(path.join(AUBITDIR, 'bin', '4glc'));

function session(dir) {
    const p = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'dap-proxy.js')], { cwd: dir, stdio: ['pipe', 'pipe', 'inherit'] });
    const rd = new Reader(), hist = [], waiters = []; let seq = 1;
    p.stdout.on('data', d => { for (const m of rd.push(d)) { if (process.env.DAPLOG && m.event !== 'module') console.log('<-', m.event || m.command, JSON.stringify(m.body || m.message || '').slice(0, 160)); hist.push(m); waiters.slice().forEach(w => w(m)); } });
    const until = pred => new Promise((res, rej) => { const h = hist.find(pred); if (h) return res(h); const t = setTimeout(() => rej(new Error('timeout waiting for DAP message')), 20000); const w = m => { if (pred(m)) { clearTimeout(t); waiters.splice(waiters.indexOf(w), 1); res(m); } }; waiters.push(w); });
    const post = (command, args) => { const s = seq++; p.stdin.write(frame({ seq: s, type: 'request', command, arguments: args })); return s; };
    const send = async (command, args) => { const s = post(command, args); return until(m => m.type === 'response' && m.request_seq === s); };
    return { p, until, send, post, hist };
}

test('real debugger: break on a .4gl line, see 4GL names and variables, step', { skip: !have && 'needs gdb >= 14 and a built aubit' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-dbg-'));
    try {
        const src = path.join(dir, 'prog.4gl');
        fs.writeFileSync(src, ['main', '  define n integer', '  define name char(10)', '  define d date', '  define price decimal(10,2)', '  define t datetime year to second', '  define iv interval day to minute', '  let n = 42', '  let name = "hello"', '  let d = mdy(1, 15, 2024)', '  let price = 12.5', '  let t = "2024-03-05 14:30:15"', '  let iv = "3 04:05"', '  call show(n)', '  display n', 'end main', '',
            'function show(p)', '  define p integer', '  define loc smallint', '  let loc = p + 1', '  display loc', 'end function', ''].join('\n'));
        const out = path.join(dir, 'bin', 'prog');
        const b = await buildDebug([src], out, { aubitDir: AUBITDIR, cwd: dir });
        assert.ok(b.ok, b.output);
        const s = session(dir);
        try {
            await s.send('initialize', { adapterID: 'aubit4gl', linesStartAt1: true, columnsStartAt1: true });
            // as VS Code does: launch is NOT awaited (gdb answers it once the program runs); breakpoints go in after `initialized`
            s.post('launch', { program: out, cwd: dir, env: aubitEnv(AUBITDIR, {}), args: [] });
            await s.until(m => m.type === 'event' && m.event === 'initialized');
            const bp = await s.send('setBreakpoints', { source: { path: src }, breakpoints: [{ line: 15 }, { line: 21 }] });
            assert.ok(bp.body.breakpoints.every(x => x.verified), JSON.stringify(bp.body));
            await s.send('configurationDone', {});
            let st = await s.until(m => m.type === 'event' && m.event === 'stopped');
            const tid = st.body.threadId;
            // MAIN calls show() first, so the breakpoint on line 21 (inside show) is hit before the one on line 15
            let stack = (await s.send('stackTrace', { threadId: tid, levels: 5 })).body.stackFrames;
            assert.deepStrictEqual(stack.filter(f => !f.presentationHint).map(f => f.name), ['show', 'MAIN'], JSON.stringify(stack.map(f => f.name)));
            assert.ok(stack[0].source.path.endsWith('prog.4gl') && stack[0].line === 21, JSON.stringify(stack[0]));
            let scopes = (await s.send('scopes', { frameId: stack[0].id })).body.scopes;
            assert.deepStrictEqual(scopes.map(x => x.name).filter(n => n !== 'Module variables'), ['Variables'], 'no Arguments / Registers scopes');
            let vars = (await s.send('variables', { variablesReference: scopes[0].variablesReference })).body.variables;
            let byName = Object.fromEntries(vars.map(v => [v.name, v.value]));
            assert.strictEqual(byName.p, '42', 'a function parameter');
            assert.ok(!vars.some(v => v.name.startsWith('_')), 'compiler internals are hidden');
            // the calling frame's variables
            scopes = (await s.send('scopes', { frameId: stack[1].id })).body.scopes;
            vars = (await s.send('variables', { variablesReference: scopes[0].variablesReference })).body.variables;
            byName = Object.fromEntries(vars.map(v => [v.name, v.value]));
            assert.strictEqual(byName.n, '42');
            assert.strictEqual(byName.name, '"hello"', 'CHAR padding is trimmed');
            assert.strictEqual(byName.d, '2024-01-15  (45305)', 'a DATE is shown as a date');
            assert.strictEqual(byName.price, '12.50', 'a DECIMAL is shown as a number');
            assert.strictEqual(byName.t, '2024-03-05 14:30:15', 'a DATETIME is shown as text');
            assert.strictEqual(byName.iv, '3 04:05', 'an INTERVAL is shown by its qualifier');
            assert.strictEqual(vars.find(v => v.name === 'price').type, 'decimal(10,2)', 'the 4GL type is the variable\'s type');
            assert.strictEqual(vars.find(v => v.name === 'price').variablesReference, 0, 'no struct bytes to expand');
            // watch expressions are written in 4GL
            const ev = await s.send('evaluate', { expression: 'n + 1', frameId: stack[1].id, context: 'watch' });
            assert.strictEqual(ev.body.result, '43');
            assert.strictEqual((await s.send('evaluate', { expression: 'n = 42 and n <> 0', frameId: stack[1].id, context: 'watch' })).body.result, '1');
            // continue: the next stop is MAIN line 15
            s.hist.length = 0;
            await s.send('continue', { threadId: tid });
            st = await s.until(m => m.type === 'event' && m.event === 'stopped');
            stack = (await s.send('stackTrace', { threadId: st.body.threadId, levels: 5 })).body.stackFrames;
            assert.strictEqual(stack[0].name, 'MAIN');
            assert.strictEqual(stack[0].line, 15);
            // stepping moves to the next 4GL line (the generated C has many statements per line)
            s.hist.length = 0;
            await s.send('next', { threadId: st.body.threadId });
            st = await s.until(m => m.type === 'event' && m.event === 'stopped');
            stack = (await s.send('stackTrace', { threadId: st.body.threadId, levels: 2 })).body.stackFrames;
            assert.ok(stack[0].source.path.endsWith('prog.4gl'), JSON.stringify(stack[0]));
            assert.strictEqual(stack[0].line, 16, 'stepping off the last statement lands on `end main`');
        } finally { try { await s.send('disconnect', {}); } catch (e) { /* closing */ } s.p.kill(); }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('enricher: top-level variables and record members get their declared 4GL types (fake gdb)', async () => {
    const src = 'main\n  define n integer\n  define r record\n    d date,\n    price decimal(10,2),\n    s char(4),\n    inner record\n      m money(8,2)\n    end record\n  end record\nend main\n';
    const calls = [];
    const enrich = makeEnricher({ evaluate: async (expr) => { calls.push(expr); return { result: `0x1 <buff> "${expr.includes('price') ? '12.50' : expr.includes('.m') ? '3.20' : '?'}"` }; }, sourceText: () => src });
    const frame = { id: 7, path: '/p/a.4gl', name: 'MAIN' };
    const top = { body: { variables: [{ name: 'n', value: '5', variablesReference: 0 }, { name: 'r', value: '', variablesReference: 11 }] } };
    Object.defineProperty(top, 'frame', { value: frame }); Object.defineProperty(top, 'ref', { value: 2 });
    await enrich(top);
    assert.strictEqual(top.body.variables[0].type, 'integer');
    assert.strictEqual(top.body.variables[1].type, 'record');
    const members = { body: { variables: [{ name: 'd', value: '45305', variablesReference: 0 }, { name: 'price', value: '', variablesReference: 12 }, { name: 's', value: '"ab"', variablesReference: 0 }, { name: 'inner', value: '', variablesReference: 13 }] } };
    Object.defineProperty(members, 'frame', { value: frame }); Object.defineProperty(members, 'ref', { value: 11 });
    await enrich(members);
    assert.deepStrictEqual(members.body.variables.map(v => v.value), ['2024-01-15  (45305)', '12.50', '"ab"', '']);
    assert.strictEqual(members.body.variables[1].variablesReference, 0);
    assert.deepStrictEqual(calls, ['(char*)&r.price.dec_data[2]', '(int)r.price.dec_data[0]']);
    const inner = { body: { variables: [{ name: 'm', value: '', variablesReference: 14 }] } };
    Object.defineProperty(inner, 'frame', { value: frame }); Object.defineProperty(inner, 'ref', { value: 13 });
    await enrich(inner);
    assert.strictEqual(inner.body.variables[0].value, '3.20', 'nested records: the member path is r.inner.m');
    assert.strictEqual(calls[2], '(char*)&r.inner.m.dec_data[2]');
    assert.ok(declaredVar(src, 'main', 'r').fields.length === 4);
});

test('real debugger: the members of a RECORD are formatted by their types', { skip: !have && 'needs gdb >= 14 and a built aubit' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-dbgrec-'));
    try {
        const src = path.join(dir, 'rec.4gl');
        fs.writeFileSync(src, ['main', '  define r record', '    d date,', '    price decimal(10,2),', '    name char(5)', '  end record', '  let r.d = mdy(1, 15, 2024)', '  let r.price = 12.5', '  let r.name = "abc"', '  display r.name', 'end main', ''].join('\n'));
        const out = path.join(dir, 'bin', 'rec');
        assert.ok((await buildDebug([src], out, { aubitDir: AUBITDIR, cwd: dir })).ok);
        const s = session(dir);
        try {
            await s.send('initialize', { adapterID: 'aubit4gl', linesStartAt1: true, columnsStartAt1: true });
            s.post('launch', { program: out, cwd: dir, env: aubitEnv(AUBITDIR, {}), args: [] });
            await s.until(m => m.type === 'event' && m.event === 'initialized');
            await s.send('setBreakpoints', { source: { path: src }, breakpoints: [{ line: 10 }] });
            await s.send('configurationDone', {});
            const st = await s.until(m => m.type === 'event' && m.event === 'stopped');
            const stack = (await s.send('stackTrace', { threadId: st.body.threadId, levels: 2 })).body.stackFrames;
            const scopes = (await s.send('scopes', { frameId: stack[0].id })).body.scopes;
            const vars = (await s.send('variables', { variablesReference: scopes[0].variablesReference })).body.variables;
            const r = vars.find(v => v.name === 'r');
            assert.ok(r && r.variablesReference > 0);
            const members = (await s.send('variables', { variablesReference: r.variablesReference })).body.variables;
            const by = Object.fromEntries(members.map(v => [v.name, v]));
            assert.strictEqual(by.d.value, '2024-01-15  (45305)');
            assert.strictEqual(by.price.value, '12.50');
            assert.strictEqual(by.price.type, 'decimal(10,2)');
            assert.strictEqual(by.name.value, '"abc"');
        } finally { try { await s.send('disconnect', {}); } catch (e) { /* closing */ } s.p.kill(); }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('real debugger: a program in two modules in different folders breaks inside the second', { skip: !have && 'needs gdb >= 14 and a built aubit' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-dbgmod-'));
    try {
        fs.mkdirSync(path.join(dir, 'lib'));
        const main = path.join(dir, 'main.4gl'), util = path.join(dir, 'lib', 'util.4gl');
        fs.writeFileSync(main, 'main\n  define n integer\n  let n = 41\n  call bump(n)\nend main\n');
        fs.writeFileSync(util, 'function bump(p)\n  define p integer\n  let p = p + 1\n  display p\nend function\n');
        const { moduleClosure } = require('../src/closure');
        const files = moduleClosure(main, [{ file: main, text: fs.readFileSync(main, 'utf8') }, { file: util, text: fs.readFileSync(util, 'utf8') }]);
        assert.deepStrictEqual(files, [main, util]);
        const out = path.join(dir, 'bin', 'prog');
        const b = await buildDebug(files, out, { aubitDir: AUBITDIR, cwd: dir });
        assert.ok(b.ok, b.output);
        const s = session(dir);
        try {
            await s.send('initialize', { adapterID: 'aubit4gl', linesStartAt1: true, columnsStartAt1: true });
            s.post('launch', { program: out, cwd: dir, env: aubitEnv(AUBITDIR, {}), args: [] });
            await s.until(m => m.type === 'event' && m.event === 'initialized');
            const bp = await s.send('setBreakpoints', { source: { path: util }, breakpoints: [{ line: 4 }] });
            assert.ok(bp.body.breakpoints[0].verified, JSON.stringify(bp.body));
            await s.send('configurationDone', {});
            const st = await s.until(m => m.type === 'event' && m.event === 'stopped');
            const stack = (await s.send('stackTrace', { threadId: st.body.threadId, levels: 4 })).body.stackFrames;
            assert.deepStrictEqual(stack.filter(f => !f.presentationHint).map(f => [f.name, path.basename(f.source.path), f.line]), [['bump', 'util.4gl', 4], ['MAIN', 'main.4gl', 4]]);
        } finally { try { await s.send('disconnect', {}); } catch (e) { /* closing */ } s.p.kill(); }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('runtime-errors filter: advertised, becomes a function breakpoint beside the user\'s, hidden from the client, stop is reported as an exception', () => {
    const t = new Transformer();
    t.phase = 'ready';
    const req = (seq, command, args) => ({ type: 'request', seq, command, arguments: args });
    const init = t.fromAdapter((t.fromClient(req(1, 'initialize', {})), { type: 'response', request_seq: 1, command: 'initialize', success: true, body: { exceptionBreakpointFilters: [{ filter: 'assert' }] } })).forward;
    assert.deepStrictEqual(init.body.exceptionBreakpointFilters.map(f => f.filter), ['assert', ERROR_FILTER]);
    // the client's function breakpoints and ours are merged
    let out = t.fromClient(req(2, 'setFunctionBreakpoints', { breakpoints: [{ name: 'show' }] }));
    assert.deepStrictEqual(out[0].arguments.breakpoints.map(b => b.name), ['show']);
    out = t.fromClient(req(3, 'setExceptionBreakpoints', { filters: [ERROR_FILTER] }));
    assert.strictEqual(out.length, 2, 'the filter request, then an injected function-breakpoint update');
    assert.deepStrictEqual(out[0].arguments.filters, [], 'our filter is not forwarded to gdb');
    assert.deepStrictEqual(out[1].arguments.breakpoints.map(b => b.name), ['show', 'A4GL_exitwith']);
    const injected = t.fromAdapter({ type: 'response', request_seq: out[1].seq, success: true, body: { breakpoints: [{ id: 5 }, { id: 6 }] } });
    assert.strictEqual(injected.forward, null);
    // a later client request for its own breakpoints: the extra one is cut from the answer
    out = t.fromClient(req(4, 'setFunctionBreakpoints', { breakpoints: [{ name: 'show' }] }));
    assert.deepStrictEqual(out[0].arguments.breakpoints.map(b => b.name), ['show', 'A4GL_exitwith']);
    const ans = t.fromAdapter({ type: 'response', request_seq: 4, command: 'setFunctionBreakpoints', success: true, body: { breakpoints: [{ id: 5 }, { id: 6 }] } }).forward;
    assert.deepStrictEqual(ans.body.breakpoints, [{ id: 5 }]);
    // stop in our breakpoint: an exception; the runtime frames above the 4GL statement are cut
    const stop = t.fromAdapter({ type: 'event', event: 'stopped', body: { threadId: 1, reason: 'breakpoint', hitBreakpointIds: [6] } }).forward;
    assert.strictEqual(stop.body.reason, 'exception');
    assert.match(stop.body.description, /runtime error/);
    t.fromClient(req(5, 'stackTrace', {}));
    const st = t.fromAdapter({ type: 'response', request_seq: 5, command: 'stackTrace', success: true, body: { totalFrames: 4, stackFrames: [
        { id: 0, name: 'A4GL_exitwith', source: { path: '/lib/x.c', name: 'x.c' } }, { id: 1, name: 'A4GL_open_form' }, { id: 2, name: 'main', source: { path: '/p/a.4gl', name: 'a.4gl' }, line: 5 }, { id: 3, name: '__libc_start_main' }] } }).forward;
    assert.deepStrictEqual(st.body.stackFrames.map(f => f.name), ['MAIN', '__libc_start_main']);
    assert.strictEqual(st.body.totalFrames, 2);
    // a normal breakpoint stop leaves the stack alone
    t.fromAdapter({ type: 'event', event: 'stopped', body: { threadId: 1, reason: 'breakpoint', hitBreakpointIds: [5] } });
    t.fromClient(req(6, 'stackTrace', {}));
    const st2 = t.fromAdapter({ type: 'response', request_seq: 6, command: 'stackTrace', success: true, body: { stackFrames: [{ id: 0, name: 'f', source: { path: '/x/f.c' } }] } }).forward;
    assert.strictEqual(st2.body.stackFrames.length, 1);
    // switching the filter off removes ours again
    out = t.fromClient(req(7, 'setExceptionBreakpoints', { filters: [] }));
    assert.deepStrictEqual(out[1].arguments.breakpoints.map(b => b.name), ['show']);
});

test('real debugger: the runtime-errors filter stops at the 4GL statement whose call raised the error', { skip: !have && 'needs gdb >= 14 and a built aubit' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-dbgerr-'));
    try {
        const src = path.join(dir, 'err.4gl');
        fs.writeFileSync(src, ['main', '  define a integer', '  whenever error continue', '  let a = 5', '  open form f from "no_such_form_xyz"', '  display "status", status', 'end main', ''].join('\n'));
        const out = path.join(dir, 'bin', 'err');
        assert.ok((await buildDebug([src], out, { aubitDir: AUBITDIR, cwd: dir })).ok);
        const s = session(dir);
        try {
            const init = await s.send('initialize', { adapterID: 'aubit4gl', linesStartAt1: true, columnsStartAt1: true });
            assert.ok(init.body.exceptionBreakpointFilters.some(f => f.filter === ERROR_FILTER));
            s.post('launch', { program: out, cwd: dir, env: aubitEnv(AUBITDIR, { A4GL_UI: 'CONSOLE' }), args: [] });
            await s.until(m => m.type === 'event' && m.event === 'initialized');
            await s.send('setExceptionBreakpoints', { filters: [ERROR_FILTER] });
            await s.send('configurationDone', {});
            const st = await s.until(m => m.type === 'event' && m.event === 'stopped');
            assert.strictEqual(st.body.reason, 'exception');
            const stack = (await s.send('stackTrace', { threadId: st.body.threadId, levels: 5 })).body.stackFrames;
            assert.deepStrictEqual([stack[0].name, path.basename(stack[0].source.path), stack[0].line], ['MAIN', 'err.4gl', 5]);
        } finally { try { await s.send('disconnect', {}); } catch (e) { /* closing */ } s.p.kill(); }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

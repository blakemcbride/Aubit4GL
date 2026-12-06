const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseLint, levelOf, applyRules, UNNECESSARY } = require('../src/lint');
const { lintModules } = require('../src/runner');

test('fgllint output is parsed: module, 0-based line, severity, code, message', () => {
    const out = [
        '  LINT : l.4gl Line 5 (Severity:5)      FUNCPARMCNT          Function called with wrong number of parameters (Function helper expected 1 passed 2)',
        'some other line',
        '  LINT : .a4gllint-123-m.4gl Line 12 (Severity: 1)  VARNOTUSED  Local variable is defined but not used (b)',
    ].join('\n');
    const f = parseLint(out);
    assert.strictEqual(f.length, 2);
    assert.deepStrictEqual(f[0], { module: 'l.4gl', line: 4, severity: 5, code: 'FUNCPARMCNT', message: 'Function called with wrong number of parameters (Function helper expected 1 passed 2)' });
    assert.strictEqual(f[1].module, 'm.4gl', 'the hidden unsaved-text copy is reported under the real module name');
    assert.strictEqual(f[1].line, 11);
});

test('severity levels and the faded codes', () => {
    assert.deepStrictEqual([1, 3, 5, 8, 10].map(levelOf), ['hint', 'info', 'warning', 'error', 'error']);
    assert.ok(UNNECESSARY.has('VARNOTUSED') && !UNNECESSARY.has('FUNCPARMCNT'));
});

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const have = fs.existsSync(path.join(AUBITDIR, 'bin', 'fgllint')) && fs.existsSync(path.join(AUBITDIR, 'bin', '4glc'));

test('real fgllint: findings in one module, and ACROSS modules when given together', { skip: !have && 'no built fgllint' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-lint-t-'));
    try {
        const a = path.join(dir, 'a.4gl'), b = path.join(dir, 'b.4gl');
        const aText = 'main\n  define unused integer\n  call helper(1, 2)\nend main\n';
        const bText = 'function helper(p)\n  define p integer\n  return p\nend function\n';
        fs.writeFileSync(a, aText); fs.writeFileSync(b, bText);
        const alone = await lintModules([{ file: a, text: aText }], { aubitDir: AUBITDIR });
        assert.ok(alone.ok, alone.reason);
        assert.ok(alone.findings.some(f => f.code === 'VARNOTUSED' && f.module === 'a.4gl' && f.line === 1));
        const both = await lintModules([{ file: a, text: aText }, { file: b, text: bText }], { aubitDir: AUBITDIR });
        assert.ok(both.findings.some(f => f.code === 'FUNCPARMCNT' && f.module === 'a.4gl' && f.line === 2), 'wrong argument count found across modules: ' + JSON.stringify(both.findings));
        // a module that does not compile is skipped, not a failure of the whole run
        const bad = await lintModules([{ file: a, text: aText }, { file: path.join(dir, 'c.4gl'), text: 'main\n if if if\nend main\n' }], { aubitDir: AUBITDIR });
        assert.deepStrictEqual(bad.skipped.map(f => path.basename(f)), ['c.4gl']);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('lint of unsaved text works (hidden copy) and leaves nothing behind', { skip: !have && 'no built fgllint' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-lint-u-'));
    try {
        const f = path.join(dir, 'u.4gl');
        fs.writeFileSync(f, 'main\nend main\n');
        const r = await lintModules([{ file: f, text: 'main\n  define nope integer\nend main\n' }], { aubitDir: AUBITDIR });
        assert.ok(r.findings.some(x => x.code === 'VARNOTUSED' && x.module === 'u.4gl'), JSON.stringify(r));
        assert.deepStrictEqual(fs.readdirSync(dir), ['u.4gl']);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('per-code rules: off removes, a level overrides, others keep their severity-derived level', () => {
    const f = [{ code: 'VARNOTUSED', severity: 1 }, { code: 'SELECTSTAR', severity: 2 }, { code: 'FUNCPARMCNT', severity: 5 }];
    assert.deepStrictEqual(applyRules(f).map(x => x.level), ['hint', 'hint', 'warning']);
    const r = applyRules(f, { varnotused: 'off', SELECTSTAR: 'error', FUNCPARMCNT: 'nonsense' });
    assert.deepStrictEqual(r.map(x => [x.code, x.level]), [['SELECTSTAR', 'error'], ['FUNCPARMCNT', 'warning']], 'case-insensitive codes; an invalid level is ignored');
    assert.deepStrictEqual(applyRules(f, null).length, 3);
});

test('linting can be cancelled between modules and reports progress', { skip: !have && 'no built fgllint' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-cancel-'));
    try {
        const mods = [];
        for (let i = 0; i < 6; i++) {
            const f = path.join(dir, `m${i}.4gl`);
            fs.writeFileSync(f, `function f${i}()\nend function\n`);
            mods.push({ file: f, text: fs.readFileSync(f, 'utf8') });
        }
        const cancel = { cancelled: false, proc: null };
        const seen = [];
        const r = await lintModules(mods, { aubitDir: AUBITDIR, cancel, onProgress: (n, total) => { seen.push([n, total]); if (n === 2) cancel.cancelled = true; } });
        assert.strictEqual(r.cancelled, true);
        assert.strictEqual(r.ok, false);
        assert.deepStrictEqual(seen, [[0, 6], [1, 6], [2, 6]]);
        assert.deepStrictEqual(fs.readdirSync(dir).filter(n => n.startsWith('.a4gllint')), [], 'no hidden temp files left');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

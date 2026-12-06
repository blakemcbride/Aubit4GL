const test = require('node:test');
const assert = require('node:assert');
const { quickFixes, guessType } = require('../src/quickfix');

function apply(text, fix) {
    const lines = text.split('\n');
    for (const e of [...fix.edits].sort((a, b) => b.line - a.line)) {
        if (e.endLine !== undefined) lines.splice(e.line, e.endLine - e.line, ...(e.text ? [e.text] : []));
        else lines.splice(e.line, 0, e.text.replace(/\n$/, ''));
    }
    return lines.join('\n');
}

test('guessing the type from the assignment', () => {
    assert.strictEqual(guessType('  let n = 42', 'n'), 'integer');
    assert.strictEqual(guessType('  let s = "hello"', 's'), 'char(5)');
    assert.strictEqual(guessType('  let p = 12.5', 'p'), 'decimal(16,2)');
    assert.strictEqual(guessType('  let d = today', 'd'), 'date');
    assert.strictEqual(guessType('  let t = current', 't'), 'datetime year to second');
    assert.strictEqual(guessType('  display q', 'q'), 'integer');
});

const SRC = 'function f(a)\n  define a integer\n  define b char(3)\n  let name = "bob"\n  display b\nend function\n';

test('undefined variable: define it after the existing DEFINEs, same indentation, type guessed', () => {
    const fixes = quickFixes(SRC, [{ line: 3, message: "'name' does not represent a defined variable" }]);
    assert.strictEqual(fixes[0].title, "Define 'name' as char(3)");
    assert.strictEqual(fixes[0].preferred, true);
    assert.strictEqual(apply(SRC, fixes[0]), 'function f(a)\n  define a integer\n  define b char(3)\n  define name char(3)\n  let name = "bob"\n  display b\nend function\n');
    assert.ok(fixes.length >= 3 && new Set(fixes.map(f => f.title)).size === fixes.length, 'alternatives, no duplicates');
});

test('undefined variable in a function with no DEFINE, and in MAIN', () => {
    const a = 'function g()\n  let n = 1\nend function\n';
    assert.strictEqual(apply(a, quickFixes(a, [{ line: 1, message: "'n' does not represent a defined variable" }])[0]), 'function g()\n  define n integer\n  let n = 1\nend function\n');
    const b = 'main\n  let n = 1\nend main\n';
    assert.strictEqual(apply(b, quickFixes(b, [{ line: 1, message: "'n' does not represent a defined variable" }])[0]), 'main\n  define n integer\n  let n = 1\nend main\n');
});

test('multi-line function header: the DEFINE goes after the parameter list', () => {
    const t = 'function g(a,\n  b)\n  let n = 1\nend function\n';
    const fix = quickFixes(t, [{ line: 2, message: "'n' does not represent a defined variable" }])[0];
    assert.strictEqual(fix.edits[0].line, 2);
});

test('unused variable: remove its DEFINE line (only when it declares that variable alone)', () => {
    const fix = quickFixes(SRC, [{ line: 2, source: 'fgllint', code: 'VARNOTUSED', message: 'Local variable is defined but not used (b)' }]).find(f => /Remove/.test(f.title));
    assert.strictEqual(apply(SRC, fix), 'function f(a)\n  define a integer\n  let name = "bob"\n  display b\nend function\n');
    const multi = 'function f()\n  define a, b integer\n  display a\nend function\n';
    assert.deepStrictEqual(quickFixes(multi, [{ line: 1, source: 'fgllint', code: 'VARNOTUSED', message: 'x (b)' }]).filter(f => /Remove/.test(f.title)), [], 'a shared DEFINE is left alone');
});

test('a finding on a statement can be expected there (LINT EXPECT, next statement only); never LINT IGNORE', () => {
    const d = { line: 3, source: 'fgllint', code: 'SELECTSTAR', message: 'SELECT * used' };
    const fixes = quickFixes(SRC, [d]);
    const fix = fixes.find(f => /LINT EXPECT/.test(f.title));
    assert.strictEqual(apply(SRC, fix), 'function f(a)\n  define a integer\n  define b char(3)\n  lint expect SELECTSTAR\n  let name = "bob"\n  display b\nend function\n');
    assert.ok(!fixes.some(f => /IGNORE/i.test(f.title)));
    assert.deepStrictEqual(quickFixes(apply(SRC, fix), [{ ...d, line: 4 }]).filter(f => /LINT EXPECT/.test(f.title)), [], 'not offered twice');
});

test('a finding on a DEFINE line or the header cannot take a statement; every fgllint finding can be hidden in the settings', () => {
    const onDefine = { line: 2, source: 'fgllint', code: 'VARNOTUSED', message: 'Local variable is defined but not used (b)' };
    const fixes = quickFixes(SRC, [onDefine]);
    assert.ok(!fixes.some(f => /LINT EXPECT/.test(f.title)));
    const hide = fixes.find(f => /Hide VARNOTUSED/.test(f.title));
    assert.deepStrictEqual([hide.command, hide.args, hide.edits], ['aubit4gl.lintRuleOff', ['VARNOTUSED'], []]);
    assert.ok(!quickFixes(SRC, [{ ...onDefine, line: 0 }]).some(f => /LINT EXPECT/.test(f.title)));
    assert.deepStrictEqual(quickFixes(SRC, [{ line: 4, message: 'x', source: 'aubit4gl', code: 'C' }]).filter(f => f.command), [], 'only fgllint findings');
});

test('other diagnostics get no fixes', () => {
    assert.deepStrictEqual(quickFixes(SRC, [{ line: 1, message: 'syntax error (x)' }]), []);
});

test('FUNCNOTDEF: a stub at the end of the module, typed from the arguments and the RETURNING variables', () => {
    const src = 'main\n  define n integer, nm char(10), r decimal(10,2)\n  call compute(n, nm, 5) returning r, total\nend main\n';
    const d = { line: 2, source: 'fgllint', code: 'FUNCNOTDEF', message: 'Function was called but is not defined (compute)' };
    const fix = quickFixes(src, [d]).find(f => /stub/.test(f.title));
    assert.strictEqual(fix.title, "Create function stub 'compute'");
    assert.strictEqual(fix.edits[0].line, 4);
    assert.strictEqual(fix.edits[0].text, '\nfunction compute(n, nm, p3)\n  define n integer\n  define nm char(10)\n  define p3 integer\n  define r decimal(10,2)\n  define total integer\n  # TODO: implement\n  return r, total\nend function\n');
    const expr = 'main\n  define x integer\n  let x = helper(x, 1)\nend main\n';
    const f2 = quickFixes(expr, [{ ...d, line: 2, message: 'Function was called but is not defined (helper)' }]).find(f => /stub/.test(f.title));
    assert.match(f2.edits[0].text, /function helper\(x, p2\)\n  define x integer\n  define p2 integer\n  # TODO: implement\nend function/);
    assert.deepStrictEqual(quickFixes(src, [{ ...d, code: 'VARUSED' }]).filter(f => /stub/.test(f.title)), []);
});

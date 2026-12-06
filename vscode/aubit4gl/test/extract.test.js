const test = require('node:test');
const assert = require('node:assert');
const { extractFunction } = require('../src/extract');

function apply(text, r) {
    const lines = text.split('\n');
    for (const e of [...r.edits].sort((a, b) => b.line - a.line)) {
        const ins = e.text.replace(/\n$/, '').split('\n');
        lines.splice(e.line, e.endLine !== undefined ? e.endLine - e.line : 0, ...ins);
    }
    return lines.join('\n');
}

const SRC = ['main', '  define total integer', '  define name char(10)', '  define g integer', '  let name = "bob"', '  let total = total + 1', '  display name, total', 'end main', ''].join('\n');

test('read variables become parameters, assigned ones are returned', () => {
    const r = extractFunction(SRC, 5, 5, 'bump');
    assert.deepStrictEqual([r.params, r.returns], [['total'], ['total']]);
    assert.strictEqual(r.call, '  call bump(total) returning total');
    assert.strictEqual(apply(SRC, r), ['main', '  define total integer', '  define name char(10)', '  define g integer', '  let name = "bob"', '  call bump(total) returning total', '  display name, total', 'end main', '',
        'function bump(total)', '  define total integer', '  let total = total + 1', '  return total', 'end function', ''].join('\n'));
});

test('only reads: no RETURN, no RETURNING', () => {
    const r = extractFunction(SRC, 6, 6, 'show_it');
    assert.deepStrictEqual([r.params, r.returns], [['name', 'total'], []]);
    assert.strictEqual(r.call, '  call show_it(name, total)');
    assert.ok(!/return/.test(r.edits[1].text));
});

test('module/global variables are not passed', () => {
    const src = 'database x\ndefine g_count integer\nmain\n  let g_count = g_count + 1\nend main\n';
    const r = extractFunction(src, 3, 3, 'inc');
    assert.deepStrictEqual([r.params, r.returns], [[], []]);
    assert.strictEqual(r.call, '  call inc()');
});

test('INTO targets are returned', () => {
    const src = 'main\n  define n integer\n  select count(*) into n from t\n  display n\nend main\n';
    const r = extractFunction(src, 2, 2, 'count_t');
    assert.deepStrictEqual(r.returns, ['n']);
});

test('refusals: bad name, existing name, header/END, DEFINE lines, RETURN, records', () => {
    assert.match(extractFunction(SRC, 5, 5, 'end').error, /reserved/);
    assert.match(extractFunction(SRC, 5, 5, 'main2x y').error, /valid/);
    assert.match(extractFunction(SRC + 'function dup()\nend function\n', 5, 5, 'dup').error, /already exists/);
    assert.match(extractFunction(SRC, 0, 5, 'x').error, /body/);
    assert.match(extractFunction(SRC, 1, 5, 'x').error, /DEFINE/);
    const ret = 'function f()\n  define a integer\n  let a = 1\n  return a\nend function\n';
    assert.match(extractFunction(ret, 2, 3, 'x').error, /RETURN/);
    const rec = 'main\n  define r record\n    a integer\n  end record\n  let r.a = 1\nend main\n';
    assert.match(extractFunction(rec, 4, 4, 'x').error, /record r/);
    assert.match(extractFunction('', 0, 0, 'x').error, /inside a function/);
});

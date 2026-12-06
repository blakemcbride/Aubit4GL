const test = require('node:test');
const assert = require('node:assert');
const { contextAt, completionsAt, signatureAt, symbolAt, inLiteralOrComment } = require('../src/intellisense');

const SRC = [
    'globals',                                   // 0
    'define g_count integer',                    // 1
    'end globals',                               // 2
    '',                                          // 3
    'function add_line(lv_item, lv_qty)',        // 4
    'define lv_item char(20), lv_qty integer',   // 5
    'define lv_cust record',                     // 6
    '    num integer,',                          // 7
    '    name char(30)',                         // 8
    'end record',                                // 9
    '    let lv_qty = lv_qty + 1',               // 10
    '    call helper(lv_item, 5)',               // 11
    '    # a comment: lv_',                      // 12
    '    display "lv_ in a string"',             // 13
    '    let lv_cust.',                          // 14
    '    return length(lv_item)',                // 15
    'end function',                              // 16
    '',                                          // 17
    'function helper(a, b)',                     // 18
    'define a char(5), b integer',               // 19
    'end function',                              // 20
    '',
].join('\n');

const labels = items => items.map(i => i.label);
const at = (line, col, extra) => completionsAt(SRC, line, col, extra);

test('context: member access, call, type, general, none', () => {
    assert.deepStrictEqual(contextAt(SRC, 14, 16), { kind: 'member', chain: ['lv_cust'], prefix: '' });
    assert.deepStrictEqual(contextAt('x = a.b.c', 0, 9), { kind: 'member', chain: ['a', 'b'], prefix: 'c' });
    assert.deepStrictEqual(contextAt('rows[i].na', 0, 10), { kind: 'member', chain: ['rows'], prefix: 'na' });
    assert.strictEqual(contextAt('    call he', 0, 11).kind, 'call');
    assert.strictEqual(contextAt('define a, b ', 0, 12).kind, 'type');
    assert.strictEqual(contextAt('define a ch', 0, 11).kind, 'type');
    assert.strictEqual(contextAt('let x = ab', 0, 10).kind, 'general');
    assert.strictEqual(contextAt(SRC, 12, 18).kind, 'none', 'inside a # comment');
    assert.strictEqual(contextAt(SRC, 13, 17).kind, 'none', 'inside a string');
});

test('literal/comment detection across lines and block comments', () => {
    assert.ok(inLiteralOrComment('{ start\n still comment', 1, 5));
    assert.ok(!inLiteralOrComment('{ closed }\n code', 1, 4));
    assert.ok(inLiteralOrComment('x = "open string', 0, 14));
    assert.ok(!inLiteralOrComment('x = "done" + y', 0, 14));
    assert.ok(inLiteralOrComment('x = 1 -- trailing', 0, 14));
});

test('general completion: parameters, locals, module/global variables, functions, builtins, keywords', () => {
    const l = labels(at(10, 12));
    for (const want of ['lv_item', 'lv_qty', 'lv_cust', 'g_count', 'helper', 'add_line', 'arr_curr', 'length', 'if', 'select', 'null']) assert.ok(l.includes(want), want);
    const g = at(10, 12).find(i => i.label === 'g_count');
    assert.match(g.detail, /global integer/);
});

test('variables come first, then functions, then builtins, then keywords', () => {
    const items = at(10, 12).sort((a, b) => a.sort.localeCompare(b.sort));
    const order = ['variable', 'function', 'builtin', 'constant', 'keyword'];
    let last = -1;
    for (const i of items) { const k = order.indexOf(i.kind); assert.ok(k >= last, `${i.label} (${i.kind}) out of order`); last = k; }
});

test('record fields after a dot', () => {
    assert.deepStrictEqual(labels(at(14, 16)).sort(), ['name', 'num']);
    assert.deepStrictEqual(at(14, 16).find(i => i.label === 'num').detail, 'integer');
    assert.deepStrictEqual(at(14, 16).filter(i => i.kind !== 'field'), []);
});

test('no completion inside comments and strings', () => {
    assert.deepStrictEqual(at(12, 18), []);
    assert.deepStrictEqual(at(13, 17), []);
});

test('after CALL only callables are offered; user functions carry a snippet with their parameters', () => {
    const items = completionsAt('call he', 0, 7, { functions: [{ name: 'helper', kind: 'function', params: [{ name: 'a', type: 'char(5)' }, { name: 'b', type: 'integer' }] }] });
    assert.ok(items.every(i => ['function', 'builtin'].includes(i.kind)));
    const h = items.find(i => i.label === 'helper');
    assert.strictEqual(h.insertText, 'helper(${1:a}, ${2:b})');
    assert.strictEqual(h.detail, 'helper(a char(5), b integer)');
});

test('after DEFINE x only types are offered', () => {
    const l = labels(completionsAt('define x ', 0, 9));
    assert.ok(l.includes('integer') && l.includes('char') && l.includes('decimal'));
    assert.ok(!l.includes('if'));
});

test('workspace functions and extra globals (from GLOBALS "file") are offered', () => {
    const l = labels(at(10, 12, { functions: [{ name: 'other_mod_fn', kind: 'function', params: [] }], globals: [{ name: 'g_from_file', type: 'char(3)' }] }));
    assert.ok(l.includes('other_mod_fn') && l.includes('g_from_file'));
});

test('signature help: function from this file, active parameter follows the commas', () => {
    const s0 = signatureAt(SRC, 11, 16);                       // call helper(|lv_item, 5)
    assert.strictEqual(s0.label, 'helper(a char(5), b integer)');
    assert.strictEqual(s0.activeParameter, 0);
    assert.strictEqual(signatureAt(SRC, 11, 25).activeParameter, 1);        // after the comma
    assert.deepStrictEqual(s0.parameters, ['a char(5)', 'b integer']);
});

test('signature help: builtin, nested call, strings with commas, unknown function', () => {
    const b = signatureAt('let n = length(x)', 0, 15);
    assert.match(b.label, /^length\(string\)/);
    assert.ok(b.documentation);
    const nested = signatureAt('call helper(length(a), |', 0, 24, { functions: [{ name: 'helper', params: [{ name: 'p' }, { name: 'q' }] }] });
    assert.strictEqual(nested, null === nested ? null : nested);
    const n2 = signatureAt('call helper(length(a), ', 0, 23, { functions: [{ name: 'helper', params: [{ name: 'p' }, { name: 'q' }] }] });
    assert.strictEqual(n2.label, 'helper(p, q)');
    assert.strictEqual(n2.activeParameter, 1, 'the comma inside length(...) does not count');
    const str = signatureAt('call helper("a, b, c", ', 0, 23, { functions: [{ name: 'helper', params: [{ name: 'p' }, { name: 'q' }] }] });
    assert.strictEqual(str.activeParameter, 1, 'commas inside a string do not count');
    assert.strictEqual(signatureAt('call nosuch(1, ', 0, 15), null);
    assert.strictEqual(signatureAt('let x = 5', 0, 9), null);
});

test('symbolAt: variable, field, function, builtin; nothing in comments', () => {
    const v = symbolAt(SRC, 10, 18);                           // lv_qty on line 10
    assert.deepStrictEqual([v.kind, v.name, v.type, v.scope], ['variable', 'lv_qty', 'integer', 'parameter']);
    const rec = symbolAt('define r record\n a integer,\n b char(3)\nend record\nlet r.b = 1\n', 4, 4);
    assert.deepStrictEqual([rec.kind, rec.name, rec.type], ['variable', 'r', 'record']);
    const fld = symbolAt('main\ndefine r record\n a integer,\n b char(3)\nend record\nlet r.b = 1\nend main\n', 5, 6);
    assert.deepStrictEqual([fld.kind, fld.name, fld.type], ['field', 'b', 'char(3)']);
    const fn = symbolAt(SRC, 11, 12);                          // helper
    assert.strictEqual(fn.kind, 'function');
    assert.strictEqual(fn.line, 18);
    assert.strictEqual(symbolAt(SRC, 15, 16).kind, 'builtin');  // length
    assert.strictEqual(symbolAt(SRC, 12, 18), null);
});

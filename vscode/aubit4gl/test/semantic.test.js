const test = require('node:test');
const assert = require('node:assert');
const { semanticTokens, TYPES, MODIFIERS } = require('../src/semantic');

const SRC = ['database x', 'define g_total integer', 'main', '  define n integer', '  define r record', '    qty integer', '  end record', '  let n = show(g_total) + length("abc")', '  call helper(n)', '  let r.qty = 1', '  display "n", n', 'end main', '',
    'function show(p)', '  define p integer', '  return p', 'end function', 'function helper(a)', '  define a integer', 'end function', ''].join('\n');

const find = (toks, line, col) => toks.find(t => t.line === line && t.col === col);

test('variables by scope: local, parameter, module; declarations marked', () => {
    const t = semanticTokens(SRC);
    assert.deepStrictEqual([find(t, 3, 9).type, find(t, 3, 9).modifiers], ['variable', ['declaration']]);          // define n
    assert.deepStrictEqual([find(t, 7, 6).type, find(t, 7, 6).modifiers], ['variable', []]);                      // let n
    assert.deepStrictEqual([find(t, 15, 9).type], ['parameter']);                                                  // return p
    const g = find(t, 7, 15);                                                                                      // show(g_total)
    assert.deepStrictEqual([g.type, g.modifiers], ['variable', ['static']]);
});

test('functions: user functions, calls, declarations, built-ins', () => {
    const t = semanticTokens(SRC);
    assert.deepStrictEqual([find(t, 7, 10).type, find(t, 7, 10).modifiers], ['function', []]);                    // show(
    assert.deepStrictEqual([find(t, 13, 9).type, find(t, 13, 9).modifiers], ['function', ['declaration']]);       // function show
    assert.deepStrictEqual([find(t, 8, 7).type], ['function']);                                                    // call helper
    const len = find(t, 7, 26);
    assert.deepStrictEqual([len.type, len.modifiers], ['function', ['defaultLibrary']]);                           // length(
});

test('record members are properties; a field of an unknown thing is not tagged; strings are not tokens', () => {
    const t = semanticTokens(SRC);
    assert.strictEqual(find(t, 9, 8).type, 'property');                                                            // r.qty
    assert.strictEqual(find(t, 9, 6).type, 'variable');                                                            // r
    assert.ok(!t.some(x => x.line === 10 && x.col === 11), 'the "n" inside the string is not a token');
    assert.ok(semanticTokens('main\n  let x.y = 1\nend main\n').every(x => x.type !== 'property'));
});

test('legend and ordering', () => {
    const t = semanticTokens(SRC);
    for (const x of t) { assert.ok(TYPES.includes(x.type)); for (const m of x.modifiers) assert.ok(MODIFIERS.includes(m)); }
    const sorted = [...t].sort((a, b) => a.line - b.line || a.col - b.col);
    assert.deepStrictEqual(t.map(x => [x.line, x.col]), sorted.map(x => [x.line, x.col]));
});

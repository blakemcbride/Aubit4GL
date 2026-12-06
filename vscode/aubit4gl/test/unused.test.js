const test = require('node:test');
const assert = require('node:assert');
const { unusedFunctions } = require('../src/unused');

test('functions nothing calls are reported; calls from other modules, expressions and reports count; recursion does not', () => {
    const a = ['main', '  call used_here()', '  let x = in_expr(1)', '  start report r1', 'end main', '',
        'function used_here()', 'end function', 'function in_expr(a)', '  return a', 'end function',
        'function nobody()', 'end function', 'function only_self()', '  call only_self()', 'end function',
        'report r1()', 'end report', ''].join('\n');
    const b = ['function from_b()', '  call used_elsewhere()', 'end function', ''].join('\n');
    const c = ['function used_elsewhere()', 'end function', ''].join('\n');
    const r = unusedFunctions([{ file: 'a.4gl', text: a }, { file: 'b.4gl', text: b }, { file: 'c.4gl', text: c }]);
    assert.deepStrictEqual(r.map(x => `${x.file}:${x.name}`).sort(), ['a.4gl:nobody', 'a.4gl:only_self', 'b.4gl:from_b']);
    assert.strictEqual(r.find(x => x.name === 'nobody').line, 11);
});

test('a name inside a string or comment is not a call', () => {
    const r = unusedFunctions([{ file: 'a.4gl', text: 'main\n  display "call ghost()"\n  # call ghost()\nend main\nfunction ghost()\nend function\n' }]);
    assert.deepStrictEqual(r.map(x => x.name), ['ghost']);
});

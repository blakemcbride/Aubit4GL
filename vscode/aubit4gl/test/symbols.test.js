const test = require('node:test');
const assert = require('node:assert');
const { scanSymbols, wordAt, scanCalls } = require('../src/symbols');

const SRC = `database test1
{ function commented_out() }
main
   call init()
   display "function not_a_function(x)"   # function also_not(y)
end main

function init()
   define scratch char(512)
end function

REPORT labels_report (rl)
end report

function get_tabname(lv_id, other)
end function
`;

test('finds main, functions and reports with params, ignoring comments and strings', () => {
    const s = scanSymbols(SRC);
    assert.deepStrictEqual(s.map(x => [x.kind, x.name, x.line]), [
        ['main', 'main', 2], ['function', 'init', 7], ['report', 'labels_report', 11], ['function', 'get_tabname', 14],
    ]);
    assert.deepStrictEqual(s[3].params, ['lv_id', 'other']);
});

test('wordAt returns the identifier under the cursor', () => {
    assert.strictEqual(wordAt('   call get_tabname(5)', 12), 'get_tabname');
    assert.strictEqual(wordAt('   call get_tabname(5)', 1), null);
});

test('scanCalls finds call targets with columns', () => {
    const c = scanCalls(SRC);
    assert.deepStrictEqual(c.map(x => [x.name, x.line, x.column]), [['init', 3, 8]]);
});

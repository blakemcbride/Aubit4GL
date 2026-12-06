const test = require('node:test');
const assert = require('node:assert');
const { referencesAt, functionRanges, checkNewName } = require('../src/references');

function at(src, extra = {}) {
    const i = src.indexOf('|');
    const before = src.slice(0, i);
    const line = before.split('\n').length - 1;
    const col = before.length - (before.lastIndexOf('\n') + 1);
    return referencesAt(src.replace('|', ''), line, col, extra);
}
const pos = r => r.ranges.map(x => `${x.line}:${x.col}`);

const SRC = [
    'define g integer',                    // 0
    'function a(x)',                       // 1
    'define x integer, r record',          // 2
    '  n integer, m char(3)',              // 3
    'end record, q record',                // 4
    '  n integer',                         // 5
    'end record',                          // 6
    '  let r.n = x + g',                   // 7
    '  let q.n = r.n',                     // 8
    '  call b(x)',                         // 9
    'end function',                        // 10
    'function b(x)',                       // 11
    'define x integer',                    // 12
    '  let g = x',                         // 13
    '  call a(1)',                         // 14
    'end function', ''].join('\n');

test('a parameter is found only in its own function', () => {
    const r = at(SRC.replace('let r.n = x', 'let r.n = |x'));
    assert.deepStrictEqual(pos(r), ['1:11', '2:7', '7:12', '9:9']);
    assert.ok(r.renameable);
});

test('a record field is matched by its whole chain: q.n is another field', () => {
    const r = at(SRC.replace('let r.n', 'let r.|n'));
    assert.strictEqual(r.kind, 'field');
    assert.deepStrictEqual(pos(r), ['3:2', '7:8', '8:14']);
});

test('a module variable is found everywhere it is not shadowed', () => {
    const r = at(SRC.replace('+ g', '+ |g'));
    assert.deepStrictEqual(pos(r), ['0:7', '7:16', '13:6']);
    const shadow = at(SRC.replace('+ g', '+ |g').replace('define x integer\n  let g', 'define x integer, g char(1)\n  let g'));
    assert.deepStrictEqual(pos(shadow), ['0:7', '7:16'], 'function b has its own g');
});

test('subscripts do not break the chain: arr[i].city', () => {
    const src = 'function f()\ndefine arr array[5] of record\n  city char(10)\nend record\n  let arr[1].city = "x"\n  display arr[2].ci|ty\nend function\n';
    assert.deepStrictEqual(pos(at(src)), ['2:2', '4:13', '5:17']);
});

test('functions: definition and callers, with their text positions', () => {
    const r = at(SRC.replace('call b(x)', 'call |b(x)'));
    assert.strictEqual(r.kind, 'function');
    assert.deepStrictEqual(pos(r), ['9:7', '11:9']);
    assert.deepStrictEqual(functionRanges('function z()\n  call b(1)\n  let b = 2\n  let r.b = 3\nend function', 'b').map(x => x.line), [1]);
});

test('reports: START / OUTPUT TO / FINISH REPORT are references', () => {
    const src = 'function f()\n  start report rpt\n  output to report rpt(1)\n  finish report rpt\nend function\nreport rpt(n)\nend report\n';
    assert.deepStrictEqual(functionRanges(src, 'rpt').map(x => x.line), [1, 2, 3, 5]);
});

test('not renameable: builtins; GLOBALS-file variables are flagged external; nothing in strings and comments', () => {
    assert.strictEqual(at('function f()\n  display arr_co|unt()\nend function\n'), null);
    assert.strictEqual(at('function f()\n  display "x|y"\nend function\n'), null);
    const g = at('function f()\n  display g_fl|ag\nend function\n', { globals: [{ name: 'g_flag', type: 'char(1)', line: 1, column: 7, file: '/x/g.4gl' }] });
    assert.strictEqual(g.renameable, true);
    assert.deepStrictEqual(g.external, { file: '/x/g.4gl', target: ['g_flag'], decl: null });
});

test('a SQL column with the same name as the variable is left alone when the schema is known', () => {
    const { parseSchema } = require('../src/schema');
    const fs = require('fs'), path = require('path');
    const schema = parseSchema(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8'), 'stores7');
    const src = 'function f()\ndefine lname char(15)\n  select |lname into lname from customer\n  display lname\nend function\n';
    const r = at(src, { schema });
    assert.ok(!pos(r).includes('2:9'), 'the column in the select list is not renamed');
    assert.ok(pos(r).includes('3:10'));
});

test('checkNewName', () => {
    assert.strictEqual(checkNewName('total_2'), null);
    assert.match(checkNewName('2x'), /valid/);
    assert.match(checkNewName('select'), /reserved/);
});

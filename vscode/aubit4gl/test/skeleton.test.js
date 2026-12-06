const test = require('node:test');
const assert = require('node:assert');
const { skeletonOf } = require('../src/skeleton');

const SRC = `database test1
globals "../common/g.4gl"
globals
define g_in_file integer
end globals
define m_total decimal(10,2)

function show(a, b)
define a integer, b char(5)
define r record like customer.*
define n record
    id integer,
    c record like orders.*
end record
    let x = this is not valid code
    display "hello", r.
end function

main
define z integer
    call show(1, "x"
end main
`;

test('keeps declarations and drops statements, whatever the bodies contain', () => {
    const s = skeletonOf(SRC);
    for (const want of ['database test1', 'globals "../common/g.4gl"', 'define g_in_file integer', 'end globals', 'define m_total decimal(10,2)',
        'function show(a, b)', 'define a integer, b char(5)', 'define r record like customer.*', 'c record like orders.*', 'end function', 'main', 'define z integer', 'end main']) {
        assert.ok(s.includes(want), 'missing: ' + want + '\n' + s);
    }
    for (const gone of ['not valid code', 'display', 'call show']) assert.ok(!s.includes(gone), 'should be dropped: ' + gone);
});

test('multi-line records are kept whole, in order', () => {
    const s = skeletonOf(SRC);
    assert.ok(s.indexOf('define n record') < s.indexOf('id integer') && s.indexOf('id integer') < s.indexOf('end record'));
});

test('a function still being typed (no END yet) is closed', () => {
    const s = skeletonOf('database t\nfunction f()\ndefine r record like x.*\n  let r.');
    assert.match(s, /end function\s*$/);
    assert.strictEqual((s.match(/end function/g) || []).length, 1, 'closed exactly once');
});

test('reports are skipped; empty and broken input give a harmless result', () => {
    assert.ok(!skeletonOf('report r(x)\ndefine x integer\nformat\nend report\n').includes('report'));
    assert.doesNotThrow(() => skeletonOf(''));
    assert.doesNotThrow(() => skeletonOf('function (('));
});

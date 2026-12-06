const test = require('node:test');
const assert = require('node:assert');
const { definitions, incoming, outgoing } = require('../src/callhier');

const A = ['main', '  call top()', 'end main', '', 'function top()', '  call mid()', '  call mid()', '  call leaf()', 'end function', '',
    'function mid()', '  call leaf()', '  let x = leaf2(1)', 'end function', ''].join('\n');
const B = ['function leaf()', 'end function', '', 'function leaf2(a)', '  call leaf()', '  call leaf2(a)', 'end function', ''].join('\n');
const mods = [{ file: 'a.4gl', text: A }, { file: 'b.4gl', text: B }];

test('definitions include MAIN, with line ranges', () => {
    const d = definitions(mods);
    assert.deepStrictEqual(d.map(x => `${x.file}:${x.name}`), ['a.4gl:main', 'a.4gl:top', 'a.4gl:mid', 'b.4gl:leaf', 'b.4gl:leaf2']);
});

test('incoming calls: grouped by caller, all call sites, across modules; recursion counts, the header does not', () => {
    const inc = incoming(mods, 'leaf');
    assert.deepStrictEqual(inc.map(g => `${g.from.name}:${g.ranges.length}`).sort(), ['leaf2:1', 'mid:1', 'top:1']);
    const mid = incoming(mods, 'mid');
    assert.deepStrictEqual(mid.map(g => [g.from.name, g.ranges.map(r => r.line)]), [['top', [5, 6]]]);
    assert.deepStrictEqual(incoming(mods, 'top').map(g => g.from.name), ['main']);
    assert.deepStrictEqual(incoming(mods, 'leaf2').map(g => g.from.name).sort(), ['leaf2', 'mid'], 'a recursive call is a call from itself');
    assert.deepStrictEqual(incoming(mods, 'nobody'), []);
});

test('outgoing calls: callees defined in the workspace, with their call sites', () => {
    const top = definitions(mods).find(d => d.name === 'top');
    const out = outgoing(mods, top);
    assert.deepStrictEqual(out.map(g => [g.to.name, g.ranges.map(r => r.line)]).sort((x, y) => x[0].localeCompare(y[0])), [['leaf', [7]], ['mid', [5, 6]]]);
    const main = definitions(mods).find(d => d.name === 'main');
    assert.deepStrictEqual(outgoing(mods, main).map(g => g.to.name), ['top']);
    const mid = definitions(mods).find(d => d.name === 'mid');
    assert.deepStrictEqual(outgoing(mods, mid).map(g => g.to.name).sort(), ['leaf', 'leaf2']);
});

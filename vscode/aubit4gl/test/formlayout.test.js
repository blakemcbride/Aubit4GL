const test = require('node:test');
const assert = require('node:assert');
const { moveField, resizeField, addField, layoutStart } = require('../src/formlayout');

const PER = ['database formonly', 'screen size 6 by 40', '{', ' Customer entry', ' Name  [f1        ]  Id [f2 ]', ' City  [f3   ]', '', '', '}', 'end', 'attributes', 'f1 = formonly.name;', ''].join('\n');

function apply(text, r) { const l = text.split('\n'); for (const e of r.edits) l[e.line] = e.text; return l.join('\n'); }

test('the first layout row is the line after the brace', () => {
    assert.strictEqual(layoutStart(PER.split('\n')), 3);
    assert.strictEqual(layoutStart('database x\nattributes\n'.split('\n')), -1);
});

test('move a field right/down onto blank cells: the old place is blanked, the field written at the new place', () => {
    const r = moveField(PER, 1, 7, 2, 2);                                 // " Name  [f1        ]": the [ is at column 7; row 3 is empty
    assert.ok(!r.error, r.error);
    const out = apply(PER, r).split('\n');
    assert.strictEqual(out[4], ' Name' + ' '.repeat(16) + 'Id [f2 ]');
    assert.strictEqual(out[6], '         [f1        ]');
    assert.strictEqual(out[5], ' City  [f3   ]', 'other rows untouched');
});

test('blocked and out-of-range moves are refused with a reason', () => {
    assert.match(moveField(PER, 1, 7, 8, 0).error, /not free/, 'onto Id [f2 ]');
    assert.match(moveField(PER, 1, 7, -8, 0).error, /outside the layout/);
    assert.match(moveField(PER, 1, 7, 0, -9).error, /outside the layout/);
    assert.match(moveField(PER, 1, 7, 30, 0).error, /outside the screen/);
    assert.match(moveField(PER, 1, 7, 0, 5).error, /outside/);
    assert.match(moveField(PER, 1, 5, 1, 0).error, /No field/);
});

test('moving within its own cells (a one-cell shift) is allowed', () => {
    const r = moveField(PER, 2, 7, 1, 0);
    assert.ok(!r.error, r.error);
    assert.strictEqual(apply(PER, r).split('\n')[5], ' City   [f3   ]');
});

test('resize: grows into blank cells, shrinks to the tag at the least; refuses when blocked or too narrow', () => {
    let r = resizeField(PER, 2, 7, 3);
    assert.strictEqual(apply(PER, r).split('\n')[5], ' City  [f3      ]');
    r = resizeField(PER, 1, 7, -4);
    assert.strictEqual(apply(PER, r).split('\n')[4], ' Name  [f1    ]      Id [f2 ]');
    assert.match(resizeField(PER, 1, 7, -20).error, /narrower than its tag/);
    assert.match(resizeField(PER, 1, 7, 3).error, /no room/);
    assert.match(resizeField(PER, 2, 7, 40).error, /outside the screen/);
});

function applyAdd(text, r) {
    const l = text.split('\n');
    for (const e of [...r.edits].sort((a, b) => b.line - a.line)) { if (e.insert) l.splice(e.line, 0, e.text); else l[e.line] = e.text; }
    return l.join('\n');
}

test('add a field: laid out at the cell, and an ATTRIBUTES entry after the last one', () => {
    const r = addField(PER, 3, 2, 'notes', 8);
    assert.ok(!r.error, r.error);
    const out = applyAdd(PER, r).split('\n');
    assert.strictEqual(out[6], '  [notes   ]');
    assert.strictEqual(out[12], 'notes = formonly.notes;');
    assert.strictEqual(out[11], 'f1 = formonly.name;');
    assert.strictEqual(applyAdd(PER, addField(PER, 3, 2, 'x', 3, 'customer.fname')).split('\n')[12], 'x = customer.fname;');
});

test('add a field: refused when the cells are taken, the tag is bad or used, or it falls off the screen', () => {
    assert.match(addField(PER, 1, 8, 'zz').error, /not free/);
    assert.match(addField(PER, 3, 2, 'bad tag').error, /not a valid/);
    assert.match(addField(PER, 3, 2, 'f1').error, /already exists/);
    assert.match(addField(PER, 3, 2, 'F2').error, /already exists/, 'tags are case-insensitive');
    assert.match(addField(PER, 3, 35, 'wide', 10).error, /outside the screen/);
    assert.match(addField(PER, 40, 0, 'far').error, /outside the layout/);
});

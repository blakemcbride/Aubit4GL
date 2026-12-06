const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { analyze } = require('../src/scope');
const { resolveGlobalsFile, globalVarsFor } = require('../src/globals');

function tree() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-glob-'));
    fs.mkdirSync(path.join(root, 'common')); fs.mkdirSync(path.join(root, 'proj'));
    fs.writeFileSync(path.join(root, 'common', 'g.4gl'), 'globals\ndefine g_one integer, g_two char(3)\nend globals\n');
    return root;
}

test('relative GLOBALS paths resolve from the module directory and yield their variables', () => {
    const root = tree();
    try {
        const model = analyze('globals "../common/g.4gl"\nmain\nend main\n');
        const vars = globalVarsFor(model, path.join(root, 'proj'));
        assert.deepStrictEqual(vars.map(v => [v.name, v.type]), [['g_one', 'integer'], ['g_two', 'char(3)']]);
        assert.ok(vars[0].file.endsWith(path.join('common', 'g.4gl')));
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('extension is optional and dbpath is searched', () => {
    const root = tree();
    try {
        const model = analyze('globals "g"\nmain\nend main\n');
        assert.strictEqual(resolveGlobalsFile('g', path.join(root, 'proj'), []), null);
        assert.ok(resolveGlobalsFile('g', path.join(root, 'proj'), [path.join(root, 'common')]));
        assert.strictEqual(globalVarsFor(model, path.join(root, 'proj'), [path.join(root, 'common')]).length, 2);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('missing files are ignored, cache follows edits, chained GLOBALS files are followed without looping', () => {
    const root = tree();
    try {
        const dir = path.join(root, 'proj');
        assert.deepStrictEqual(globalVarsFor(analyze('globals "nope.4gl"\n'), dir), []);
        const g = path.join(root, 'common', 'g.4gl');
        const model = analyze('globals "../common/g.4gl"\n');
        assert.strictEqual(globalVarsFor(model, dir).length, 2);
        fs.writeFileSync(g, 'globals\ndefine g_three integer\nend globals\n');
        fs.utimesSync(g, new Date(Date.now() + 5000), new Date(Date.now() + 5000));
        assert.deepStrictEqual(globalVarsFor(model, dir).map(v => v.name), ['g_three']);
        // a.4gl includes b.4gl which includes a.4gl
        fs.writeFileSync(path.join(root, 'common', 'a.4gl'), 'globals "b.4gl"\nglobals\ndefine from_a integer\nend globals\n');
        fs.writeFileSync(path.join(root, 'common', 'b.4gl'), 'globals "a.4gl"\nglobals\ndefine from_b integer\nend globals\n');
        const loop = globalVarsFor(analyze('globals "../common/a.4gl"\n'), dir);
        assert.ok(loop.some(v => v.name === 'from_a') && loop.some(v => v.name === 'from_b'));
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

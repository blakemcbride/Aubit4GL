const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { databaseOf, databaseInText } = require('../src/database');

test('DATABASE statement forms', () => {
    assert.strictEqual(databaseInText('database stores7\nmain\nend main\n'), 'stores7');
    assert.strictEqual(databaseInText('  DATABASE Stores7@ol_server\n'), 'Stores7');
    assert.strictEqual(databaseInText('database "test1"\n'), 'test1');
    assert.strictEqual(databaseInText('database formonly\n'), null, 'formonly means no database');
    assert.strictEqual(databaseInText('{ database commented }\n# database also_not\nmain\nend main\n'), null);
    assert.strictEqual(databaseInText('main\n display "database x"\nend main\n'), null);
});

test('falls back to the database named in an included GLOBALS file', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-db-'));
    try {
        fs.mkdirSync(path.join(root, 'common')); fs.mkdirSync(path.join(root, 'proj'));
        fs.writeFileSync(path.join(root, 'common', 'g.4gl'), 'database inventory\nglobals\ndefine g integer\nend globals\n');
        assert.strictEqual(databaseOf('globals "../common/g.4gl"\nmain\nend main\n', path.join(root, 'proj'), []), 'inventory');
        assert.strictEqual(databaseOf('database own\nglobals "../common/g.4gl"\n', path.join(root, 'proj'), []), 'own', 'own statement wins');
        assert.strictEqual(databaseOf('main\nend main\n', path.join(root, 'proj'), []), null);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

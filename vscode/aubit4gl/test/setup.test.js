const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkSetup, report } = require('../src/setup');

test('an empty tree reports every tool as missing with what it would enable', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-setup-'));
    try {
        const items = checkSetup({ aubitDir: dir });
        const by = n => items.find(i => i.name === n);
        assert.strictEqual(by('AUBITDIR').ok, true);
        assert.strictEqual(by('bin/4glc').ok, false);
        assert.match(by('bin/4glc').enables, /diagnostics/);
        assert.strictEqual(by('libLEX_NULL').ok, false);
        assert.match(report(items), /MISSING bin\/fgllint\s+not found in .*-> disables: lint/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('files that exist are reported OK', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-setup-'));
    try {
        fs.mkdirSync(path.join(dir, 'bin')); fs.mkdirSync(path.join(dir, 'plugins-1.8.2'));
        fs.writeFileSync(path.join(dir, 'bin', '4glc'), ''); fs.writeFileSync(path.join(dir, 'plugins-1.8.2', 'libLEX_NULL.so'), '');
        const items = checkSetup({ aubitDir: dir });
        assert.strictEqual(items.find(i => i.name === 'bin/4glc').ok, true);
        assert.strictEqual(items.find(i => i.name === 'libLEX_NULL').ok, true);
        assert.strictEqual(items.find(i => i.name === 'bin/aubit').ok, false);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('this checkout: the compiler and gdb are found when built (informational)', () => {
    const items = checkSetup({ aubitDir: path.join(__dirname, '..', '..', '..') });
    assert.ok(items.length >= 15);
    assert.ok(items.every(i => i.group && i.name && typeof i.ok === 'boolean' && i.enables));
});

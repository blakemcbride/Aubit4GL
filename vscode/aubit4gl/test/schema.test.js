const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseSchema, splitTop } = require('../src/schema');

const STORES7 = fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8');   // real adbschema output

test('splitTop keeps MONEY(6,2) together', () => {
    assert.deepStrictEqual(splitTop('a MONEY(6,2), b CHAR(3), c DATETIME YEAR TO SECOND'), ['a MONEY(6,2)', 'b CHAR(3)', 'c DATETIME YEAR TO SECOND']);
});

test('parses real adbschema output: tables, columns, types, NOT NULL, owner', () => {
    const s = parseSchema(STORES7, 'stores7');
    assert.strictEqual(s.database, 'stores7');
    assert.ok(s.tables.size >= 30, 'the whole database, not just up to the first odd table: ' + s.tables.size);
    assert.strictEqual(s.tables.get('sysblderrorlog').columns.find(c => c.name === 'order').type, 'serial8', 'SERIAL8 (previously made adbschema stop)');
    const c = s.tables.get('customer');
    assert.strictEqual(c.owner, 'informix');
    assert.deepStrictEqual(c.columns.map(x => x.name), ['customer_num', 'fname', 'lname', 'company', 'address1', 'address2', 'city', 'state', 'zipcode', 'phone']);
    assert.deepStrictEqual([c.columns[0].type, c.columns[0].notNull, c.columns[1].type], ['serial', true, 'char(15)']);
    const orders = s.tables.get('orders');
    assert.strictEqual(orders.columns.find(x => x.name === 'ship_charge').type, 'money(6,2)');
    assert.strictEqual(orders.columns.find(x => x.name === 'ship_weight').type, 'decimal(8,2)');
    const catalog = s.tables.get('catalog');
    assert.ok(s.tables.get('sysblderrorlog').columns.some(c => c.type === 'lvarchar'), 'lvarchar columns come through');
    assert.strictEqual(catalog.columns.find(x => x.name === 'cat_advert').type, 'varchar(255,65)');
    assert.match(s.tables.get('cust_calls').columns.find(x => x.name === 'call_dtime').type, /^datetime year to minute$/);
});

test('indexes and other statements are not mistaken for tables or columns', () => {
    const s = parseSchema(STORES7, 'stores7');
    assert.ok(![...s.tables.keys()].some(k => /_ix$|^100_|^108_/.test(k)));
    for (const t of s.tables.values()) assert.ok(t.columns.length > 0 && t.columns.every(c => /^[\w$]+$/.test(c.name)), t.name);
});

test('views, constraints, DEFAULT clauses, unquoted names and comments', () => {
    const s = parseSchema(`
        -- a comment
        create table t1 (
          id integer not null primary key,
          name varchar(30,5) default 'x',
          amount decimal(10,2) not null default 0,
          primary key (id),
          foreign key (id) references other (id),
          constraint chk check (amount > 0)
        );
        CREATE VIEW "dba".v1 (a, b) AS SELECT x, y FROM t1;
        create table "u".quoted ("Mixed" char(1));`, 'db');
    const t1 = s.tables.get('t1');
    assert.deepStrictEqual(t1.columns.map(c => [c.name, c.type, c.notNull]), [['id', 'integer', true], ['name', 'varchar(30,5)', false], ['amount', 'decimal(10,2)', true]]);
    assert.strictEqual(s.tables.get('v1').kind, 'view');
    assert.deepStrictEqual(s.tables.get('v1').columns.map(c => c.name), ['a', 'b']);
    assert.strictEqual(s.tables.get('quoted').owner, 'u');
});

test('junk input gives an empty schema, not an exception', () => {
    for (const junk of ['', 'garbage', 'create table (', 'CREATE TABLE x (']) assert.doesNotThrow(() => parseSchema(junk, 'd'));
    assert.strictEqual(parseSchema('', 'd').tables.size, 0);
});

// ---- adbschema -json
const { parseSchemaJson, loadSchema } = require('../src/schema');
const os = require('os');

test('parseSchemaJson reads real adbschema -json output (types lower-cased, NOT NULL split out, views marked)', () => {
    const s = parseSchemaJson(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.json'), 'utf8'), 'stores7');
    assert.ok(s.tables.size >= 30);
    const c = s.tables.get('customer');
    assert.deepStrictEqual([c.columns[0].name, c.columns[0].type, c.columns[0].notNull], ['customer_num', 'serial', true]);
    assert.deepStrictEqual([c.columns[1].type, c.columns[1].notNull, c.columns[1].datatype, c.columns[1].length], ['char(15)', false, 0, 15]);
    assert.strictEqual(s.tables.get('orders').columns.find(x => x.name === 'ship_charge').type, 'money(6,2)');
    assert.strictEqual(s.tables.get('sysblderrorlog').columns.find(x => x.name === 'order').type, 'serial8');
});

test('the JSON and the DDL routes agree on tables and columns (JSON also types view columns)', () => {
    const j = parseSchemaJson(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.json'), 'utf8'));
    const d = parseSchema(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8'));
    for (const [name, t] of d.tables) {
        const jt = j.tables.get(name);
        assert.ok(jt, 'JSON has ' + name);
        const norm = c => [c.name, c.type.replace(/^lvarchar\(\d+\)$/, 'lvarchar')];     // JSON adds the length of lvarchar columns
        if (t.kind === 'view') {                       // the DDL only has the view's column NAMES; -json also has their types
            assert.deepStrictEqual(jt.columns.map(c => c.name), t.columns.map(c => c.name), name);
            assert.ok(jt.columns.every(c => c.type), 'JSON gives view columns real types: ' + name);
        } else assert.deepStrictEqual(jt.columns.map(norm), t.columns.map(norm), name);
    }
});

test('parseSchemaJson rejects text that is not the JSON (an old adbschema printing usage)', () => {
    assert.strictEqual(parseSchemaJson('Unknown option\n\nADBSCHEMA (c) ...', 'd'), null);
    assert.strictEqual(parseSchemaJson('{"nope":1}', 'd'), null);
    assert.strictEqual(parseSchemaJson('', 'd'), null);
});

function fakeTool(body) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-fake-'));
    fs.mkdirSync(path.join(dir, 'bin'));
    const f = path.join(dir, 'bin', 'adbschema');
    fs.writeFileSync(f, '#!/bin/sh\n' + body + '\n');
    fs.chmodSync(f, 0o755);
    return dir;
}

test('loadSchema: uses -json when supported', async () => {
    const dir = fakeTool(`case "$*" in *-json*) cat '${path.join(__dirname, 'fixtures', 'stores7.json')}';; *) echo "should not be called";; esac`);
    try {
        const r = await loadSchema('stores7', { aubitDir: dir });
        assert.strictEqual(r.ok, true, r.reason);
        assert.ok(r.schema.tables.get('customer'));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('loadSchema: falls back to the DDL when the tool rejects -json', async () => {
    const dir = fakeTool(`case "$*" in *-json*) echo "Unknown option"; echo "adbschema [-sys] ..." ;; *) cat '${path.join(__dirname, 'fixtures', 'stores7.sql')}';; esac`);
    try {
        const r = await loadSchema('stores7', { aubitDir: dir });
        assert.strictEqual(r.ok, true, r.reason);
        assert.ok(r.schema.tables.get('orders'));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('loadSchema: reports why when there is nothing (database missing / tool failing)', async () => {
    const dir = fakeTool('echo "  329: Database not found or no system permission." >&2; exit 1');
    try {
        const r = await loadSchema('nosuchdb', { aubitDir: dir });
        assert.strictEqual(r.ok, false);
        assert.match(r.reason, /Database not found/);
        assert.strictEqual((await loadSchema('x', { aubitDir: '/nonexistent' })).ok, false);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---- the real tool (needs a built adbschema with -json and a database): A4GL_TEST_DB=<database>
const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const haveTool = fs.existsSync(path.join(AUBITDIR, 'bin', 'adbschema'));
test('loadSchema against the real adbschema -json', { skip: (!haveTool && 'no adbschema') || (!process.env.A4GL_TEST_DB && 'set A4GL_TEST_DB=<database> to run') }, async () => {
    const r = await loadSchema(process.env.A4GL_TEST_DB, { aubitDir: AUBITDIR, env: { A4GL_SQLTYPE: process.env.A4GL_SQLTYPE || 'esql' } });
    assert.strictEqual(r.ok, true, r.reason);
    assert.ok(r.schema.tables.size > 0);
    for (const t of r.schema.tables.values()) {
        assert.ok(t.columns.length > 0, t.name);
        for (const c of t.columns) assert.ok(c.name && c.type, `${t.name}.${c.name} has a type`);
    }
});

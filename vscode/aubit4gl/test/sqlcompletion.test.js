const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseSchema } = require('../src/schema');
const { completionsAt, symbolAt } = require('../src/intellisense');

const schema = parseSchema(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8'), 'stores7');   // real adbschema output

function at(src, extra = {}) {
    const flat = src.indexOf('|');
    const before = src.slice(0, flat);
    const line = before.split('\n').length - 1;
    const col = before.length - (before.lastIndexOf('\n') + 1);
    return { text: src.replace('|', ''), line, col, extra: { schema, ...extra } };
}
const complete = (src, extra) => { const a = at(src, extra); return completionsAt(a.text, a.line, a.col, a.extra); };
const labels = items => items.map(i => i.label);
const hover = (src, extra) => { const a = at(src, extra); return symbolAt(a.text, a.line, a.col, a.extra); };

test('table names after FROM, with kind and column count', () => {
    const items = complete('function f()\nselect * from |\nend function\n');
    for (const t of ['customer', 'orders', 'items', 'stock', 'manufact']) assert.ok(labels(items).includes(t), t);
    assert.match(items.find(i => i.label === 'customer').detail, /table, 10 columns/);
    assert.ok(items.every(i => i.kind === 'table'), 'only tables, no 4GL keywords');
});

test('columns of the tables in the statement (aliases resolved), with types', () => {
    const items = complete('select | from customer c where c.customer_num = 1');
    assert.ok(labels(items).includes('fname') && labels(items).includes('zipcode'));
    assert.strictEqual(items.find(i => i.label === 'fname').detail, 'char(15)');
    assert.strictEqual(items.find(i => i.label === 'customer_num').detail, 'serial not null');
    assert.ok(!labels(items).includes('order_date'), 'orders is not in this statement');
    assert.ok(labels(items).includes('c') && items.find(i => i.label === 'c').insertText === 'c.', 'the alias is offered for typing alias.');
});

test('with several tables the detail shows which table a column is from', () => {
    const items = complete('select | from customer c, orders o');
    assert.strictEqual(items.find(i => i.label === 'fname').detail, 'customer.char(15)');
    assert.strictEqual(items.find(i => i.label === 'order_date').detail, 'orders.date');
});

test('alias. and table. complete only that table\'s columns, plus *', () => {
    const items = complete('select o.| from customer c, orders o');
    assert.ok(labels(items).includes('order_num') && labels(items).includes('*'));
    assert.ok(!labels(items).includes('fname'));
    assert.deepStrictEqual(labels(complete('select * from customer where customer.fna|')).includes('fname'), true);
});

test('4GL records are not mistaken for tables: "r." falls back to record fields', () => {
    const src = 'function f()\ndefine r record\n  a integer,\n  b char(3)\nend record\nselect * from customer where fname = r.|\nend function\n';
    assert.deepStrictEqual(labels(complete(src)).sort(), ['a', 'b']);
});

test('host variables are offered next to columns in WHERE', () => {
    const items = complete('function f()\ndefine lv_cust integer\nselect * from customer where customer_num = |\nend function\n');
    assert.ok(labels(items).includes('lv_cust') && labels(items).includes('customer_num'));
    assert.match(items.find(i => i.label === 'lv_cust').detail, /host variable/);
    assert.ok(items.findIndex(i => i.label === 'customer_num') >= 0);
});

test('INSERT column list, UPDATE SET, DELETE FROM', () => {
    assert.ok(labels(complete('insert into customer (|')).includes('lname'));
    assert.ok(labels(complete('update orders set |')).includes('ship_date'));
    assert.ok(labels(complete('delete from |')).includes('stock'));
});

test('SQL in strings (PREPARE) completes too', () => {
    assert.ok(labels(complete('let sql = "select * from |"')).includes('customer'));
    assert.ok(labels(complete('let sql = "select * from orders where |"')).includes('order_num'));
});

test('define x like table.column', () => {
    assert.ok(labels(complete('define one like |')).includes('customer'));
    const cols = complete('define one like customer.|');
    assert.ok(labels(cols).includes('fname') && labels(cols).includes('*'));
});

test('after a complete operand only SQL keywords are offered', () => {
    const items = complete('select * from customer |');
    assert.ok(labels(items).includes('where') && labels(items).includes('order by'));
    assert.ok(items.every(i => i.kind === 'keyword'));
});

test('no schema: SQL positions fall back to ordinary completion instead of failing', () => {
    const items = complete('function f()\ndefine lv integer\nselect * from customer where |\nend function\n', { schema: null });
    assert.ok(labels(items).includes('lv'));
});

test('hover: table, qualified column, bare column, 4GL variable still wins', () => {
    const t = hover('select * from custo|mer where 1=1');
    assert.deepStrictEqual([t.kind, t.name], ['table', 'customer']);
    assert.match(t.detail, /10 columns: customer_num, fname/);
    const c = hover('select c.fna|me from customer c');
    assert.deepStrictEqual([c.kind, c.name, c.type, c.table], ['column', 'fname', 'char(15)', 'customer']);
    const b = hover('select * from orders where ship_ch|arge > 5');
    assert.deepStrictEqual([b.kind, b.type], ['column', 'money(6,2)']);
    const v = hover('function f()\ndefine fname char(9)\nselect * from customer where fn|ame = "x"\nend function\n');
    assert.strictEqual(v.kind, 'variable', 'a 4GL variable of the same name wins');
    assert.strictEqual(hover('let x = 1|'), null);
});

// ---- derived tables (subselect aliases) and DDL
test('a derived table alias offers the columns its subselect exposes', () => {
    const items = complete('select x.| from (select order_num, customer_num cn, ship_date from orders) x');
    assert.deepStrictEqual(labels(items).filter(l => l !== '*').sort(), ['cn', 'order_num', 'ship_date']);
    assert.ok(labels(complete('select | from (select order_num total from orders) x')).includes('total'));
});

test('a derived table with * exposes the columns of the inner tables', () => {
    const items = complete('select x.| from (select o.*, c.fname from orders o, customer c) x');
    assert.ok(labels(items).includes('order_num') && labels(items).includes('fname') && labels(items).includes('paid_date'));
    assert.ok(!labels(items).includes('lname'), 'only c.fname of customer, not all of it');
});

test('hover on a column of a derived table is not mistaken for a base column', () => {
    const h = hover('select x.ord|er_num from (select order_num from orders) x');
    assert.ok(h === null || h.kind === 'column');
});

test('CREATE TABLE: types after a column name, options after the type, tables after REFERENCES', () => {
    assert.ok(labels(complete('create table t (\n  id |\n)')).includes('integer'));
    assert.ok(labels(complete('create table t (\n  id integer |\n)')).includes('not null'));
    assert.ok(labels(complete('create table t (\n  id integer references |\n)')).includes('customer'));
    assert.deepStrictEqual(complete('create table |'), [], 'a new name: nothing to offer');
    assert.ok(labels(complete('create table t (\n  id integer,\n  |\n)')).includes('primary key'));
});

test('CREATE TABLE: a column whose name is a 4GL keyword does not end the statement', () => {
    assert.ok(labels(complete('create table t (\n  message char(10),\n  format char(3),\n  id |\n)')).includes('integer'));
});

test('CREATE TABLE: REFERENCES t ( and PRIMARY KEY ( offer columns', () => {
    const ref = complete('create table t (\n  c integer references orders (|)\n)');
    assert.ok(labels(ref).includes('order_num') && !labels(ref).includes('fname'));
    const pk = complete('create table t (\n  a integer,\n  b char(3),\n  primary key (|)\n)');
    assert.deepStrictEqual(labels(pk).sort(), ['a', 'b']);
});

test('CREATE INDEX / ALTER TABLE / DROP TABLE', () => {
    assert.ok(labels(complete('create index i on |')).includes('orders'));
    const cols = complete('create index i on orders (|)');
    assert.ok(labels(cols).includes('order_date') && !labels(cols).includes('fname'));
    assert.ok(labels(complete('alter table |')).includes('customer'));
    assert.ok(labels(complete('alter table customer modify |')).includes('fname'));
    assert.ok(labels(complete('drop table |')).includes('stock'));
});

test('DDL context does not leak into the code after it', () => {
    const items = complete('function f()\ncreate table t (a integer)\nlet x = 1\n|\nend function');
    assert.ok(labels(items).includes('arr_count'), 'ordinary 4GL completion after the statement');
});

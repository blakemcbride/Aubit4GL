const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseSchema } = require('../src/schema');
const { tableNodes, columnNodes, ddlOf, defineLike } = require('../src/schematree');

const schema = parseSchema(fs.readFileSync(path.join(__dirname, 'fixtures', 'stores7.sql'), 'utf8'), 'stores7');

test('tables first (sorted), then views, with column counts', () => {
    const nodes = tableNodes(schema);
    const names = nodes.map(n => n.label);
    assert.ok(names.indexOf('customer') < names.indexOf('orders'));
    const lastTable = nodes.map(n => n.kind).lastIndexOf('table'), firstView = nodes.map(n => n.kind).indexOf('view');
    assert.ok(firstView === -1 || firstView > lastTable, 'views after tables');
    assert.match(nodes.find(n => n.label === 'customer').description, /^10 columns/);
    assert.strictEqual(tableNodes(null).length, 0);
});

test('columns carry type and not null; tooltips are complete', () => {
    const cust = tableNodes(schema).find(n => n.label === 'customer');
    const cols = columnNodes(cust);
    assert.strictEqual(cols.length, 10);
    assert.strictEqual(cols[0].label, 'customer_num');
    assert.match(cols[0].description, /serial · not null/);
    assert.strictEqual(cols[0].tooltip, 'customer.customer_num serial not null');
    assert.match(cust.tooltip, /^table customer\n  customer_num serial not null/);
});

test('DDL and a 4GL record declaration for a table', () => {
    const t = schema.tables.get('customer');
    const ddl = ddlOf(t);
    assert.match(ddl, /^create table customer \(\n  customer_num serial not null,\n  fname char\(15\)/);
    assert.ok(ddl.endsWith('\n);\n'));
    assert.strictEqual(defineLike(t), 'define customer record like customer.*\n');
});

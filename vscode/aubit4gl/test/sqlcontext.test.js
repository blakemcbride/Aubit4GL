const test = require('node:test');
const assert = require('node:assert');
const { sqlContextAt } = require('../src/sqlcontext');

/** Cursor marker "|" in the text; returns the context at that position. */
function ctx(src) {
    const flat = src.indexOf('|');
    const before = src.slice(0, flat);
    const line = before.split('\n').length - 1;
    const col = before.length - (before.lastIndexOf('\n') + 1);
    return sqlContextAt(src.replace('|', ''), line, col);
}
const names = c => (c.tables || []).map(t => t.alias ? `${t.name} ${t.alias}` : t.name);

test('table names after FROM, JOIN, comma, UPDATE, INSERT INTO, DELETE FROM', () => {
    assert.strictEqual(ctx('select * from |').kind, 'tables');
    assert.strictEqual(ctx('select * from cus|').kind, 'tables');
    assert.strictEqual(ctx('select * from customer c, |').kind, 'tables');
    assert.strictEqual(ctx('select * from customer c join |').kind, 'tables');
    assert.strictEqual(ctx('select * from customer, outer |').kind, 'tables');
    assert.strictEqual(ctx('update |').kind, 'tables');
    assert.strictEqual(ctx('insert into |').kind, 'tables');
    assert.strictEqual(ctx('delete from |').kind, 'tables');
    assert.strictEqual(ctx('select * from cus|').prefix, 'cus');
});

test('columns after SELECT, WHERE, AND, ORDER BY, GROUP BY, ON, SET; tables and aliases collected from the whole statement', () => {
    const c = ctx('select | from customer c, orders o where c.customer_num = o.customer_num');
    assert.strictEqual(c.kind, 'columns');
    assert.deepStrictEqual(names(c), ['customer c', 'orders o']);
    assert.strictEqual(ctx('select * from customer where |').kind, 'columns');
    assert.strictEqual(ctx('select * from customer where fname = "x" and |').kind, 'columns');
    assert.strictEqual(ctx('select * from customer order by |').kind, 'columns');
    assert.strictEqual(ctx('select * from customer group by lname, |').kind, 'columns');
    assert.strictEqual(ctx('select * from customer c join orders o on c.customer_num = |').kind, 'columns');
    assert.strictEqual(ctx('update customer set |').kind, 'columns');
    assert.strictEqual(ctx('update customer set fname = "x", |').kind, 'columns');
    assert.strictEqual(ctx('select fname, | from customer').kind, 'columns');
    assert.strictEqual(ctx('select count(|) from customer').kind, 'columns');
});

test('qualified: alias. and table.', () => {
    const c = ctx('select c.| from customer c');
    assert.deepStrictEqual([c.kind, c.qualifier, c.prefix], ['qualified', 'c', '']);
    assert.deepStrictEqual(names(c), ['customer c']);
    const d = ctx('select * from customer where customer.fn|');
    assert.deepStrictEqual([d.kind, d.qualifier, d.prefix], ['qualified', 'customer', 'fn']);
});

test('INSERT: column list and VALUES', () => {
    const c = ctx('insert into customer (|');
    assert.strictEqual(c.kind, 'columns');
    assert.deepStrictEqual(names(c), ['customer']);
    assert.strictEqual(ctx('insert into customer (fname, |').kind, 'columns');
    assert.strictEqual(ctx('insert into customer (fname) values (|').kind, 'columns', 'values: columns/variables');
});

test('multi-line statements; a following 4GL statement ends the SQL', () => {
    const src = ['let x = 1', 'select fname,', '       |', '  into lv_f', '  from customer c', '  where c.customer_num = 5', 'let y = 2'].join('\n');
    const c = ctx(src);
    assert.strictEqual(c.kind, 'columns');
    assert.deepStrictEqual(names(c), ['customer c']);
    assert.strictEqual(ctx(['select * from customer', 'display |'].join('\n')), null, '4GL line after the statement');
    assert.strictEqual(ctx(['let a = |', 'select * from customer'].join('\n')), null);
});

test('DECLARE ... CURSOR FOR SELECT and FOREACH use; SELECT INTO host variables is not SQL names', () => {
    assert.strictEqual(ctx('declare c1 cursor for select | from customer').kind, 'columns');
    assert.strictEqual(ctx('declare c1 cursor for select * from |').kind, 'tables');
    assert.strictEqual(ctx('select fname into |'), null, 'host variables are 4GL variables');
    assert.strictEqual(ctx('open c1|'), null);
    assert.strictEqual(ctx('foreach c1 into |'), null);
});

test('after a complete operand only keywords make sense', () => {
    assert.strictEqual(ctx('select * from customer |').kind, 'keywords');
    assert.strictEqual(ctx('select fname |').kind, 'keywords');
});

test('SQL inside a string (PREPARE / LET sql = "...")', () => {
    const c = ctx('let sql = "select * from customer where |"');
    assert.strictEqual(c.kind, 'columns');
    assert.deepStrictEqual(names(c), ['customer']);
    assert.strictEqual(ctx('let sql = "select * from |"').kind, 'tables');
    assert.strictEqual(ctx('display "hello |"'), null, 'a string that is not SQL');
    assert.strictEqual(ctx('prepare s from "update customer set |"').kind, 'columns');
});

test('comments are not SQL', () => {
    assert.strictEqual(ctx('select * from customer # where |'), null);
    assert.strictEqual(ctx('{ select * from | }'), null);
});

test('4GL LIKE clauses', () => {
    assert.deepStrictEqual(ctx('define r record like |'), { kind: 'like-tables', prefix: '' });
    assert.deepStrictEqual(ctx('define one like cust|'), { kind: 'like-tables', prefix: 'cust' });
    assert.deepStrictEqual(ctx('define one like customer.|'), { kind: 'like-columns', table: 'customer', prefix: '' });
    assert.deepStrictEqual(ctx('define one like customer.fn|'), { kind: 'like-columns', table: 'customer', prefix: 'fn' });
    assert.deepStrictEqual(ctx('define one like stores7:customer.fn|'), { kind: 'like-columns', table: 'customer', prefix: 'fn' });
});

test('ordinary 4GL code is not SQL', () => {
    for (const src of ['let x = a|', 'call foo(|)', 'if x = 1 then\n  display |', 'define a, b |', 'main\n  |']) assert.strictEqual(ctx(src), null, src);
});

test('owner-qualified tables and joins with aliases and AS', () => {
    const c = ctx('select | from "informix".customer as c left join orders o on c.customer_num = o.customer_num');
    assert.deepStrictEqual(names(c), ['customer c', 'orders o']);
});

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { analyze, variablesAt, fieldsOf } = require('../src/scope');

const SRC = `database test1
globals
define g_count integer,
       g_name  char(30)
define g_rec record
    id integer,
    label char(10)
end record
end globals

define m_total decimal(10,2)
define m_flags array[10] of smallint

function add_line(lv_item, lv_qty)
define lv_item char(20), lv_qty integer
define lv_when datetime year to second
define lv_cust record
    num integer,
    addr record
        street char(40),
        zip char(5)
    end record
end record
define lv_row record like customer.*
    let lv_qty = lv_qty + 1
    return lv_qty
end function

main
define x, y integer
define names array[5] of record
    first char(10),
    last char(10)
end record
call add_line("a", 1)
end main
`;

test('functions, parameters (typed from their DEFINE) and ranges', () => {
    const m = analyze(SRC);
    assert.deepStrictEqual(m.functions.map(f => [f.kind, f.name]), [['function', 'add_line'], ['main', 'main']]);
    const f = m.functions[0];
    assert.deepStrictEqual(f.params.map(p => [p.name, p.type]), [['lv_item', 'char(20)'], ['lv_qty', 'integer']]);
    assert.ok(f.endLine > f.line);
});

test('types: sizes, datetime qualifiers, like, arrays', () => {
    const m = analyze(SRC);
    const f = m.functions[0];
    const t = n => f.locals.find(v => v.name === n).type;
    assert.strictEqual(t('lv_when'), 'datetime year to second');
    assert.strictEqual(t('lv_row'), 'record like customer.*');
    assert.strictEqual(m.moduleVars.find(v => v.name === 'm_total').type, 'decimal(10,2)');
    assert.match(m.moduleVars.find(v => v.name === 'm_flags').type, /^array\[10\] of smallint$/);
});

test('globals block and module variables are kept apart', () => {
    const m = analyze(SRC);
    assert.deepStrictEqual(m.globalsVars.map(v => v.name), ['g_count', 'g_name', 'g_rec']);
    assert.deepStrictEqual(m.moduleVars.map(v => v.name), ['m_total', 'm_flags']);
});

test('nested records expose their fields', () => {
    const f = analyze(SRC).functions[0];
    const vars = f.locals;
    assert.deepStrictEqual(fieldsOf(vars, ['lv_cust']).fields.map(x => x.name), ['num', 'addr']);
    assert.deepStrictEqual(fieldsOf(vars, ['lv_cust', 'addr']).fields.map(x => [x.name, x.type]), [['street', 'char(40)'], ['zip', 'char(5)']]);
    assert.strictEqual(fieldsOf(vars, ['lv_cust', 'nope']), null);
    assert.strictEqual(fieldsOf(vars, ['lv_row']).fields, null, 'LIKE records need the database: no fields known');
});

test('arrays of records expose the element fields', () => {
    const main = analyze(SRC).functions[1];
    assert.deepStrictEqual(fieldsOf(main.locals, ['names']).fields.map(x => x.name), ['first', 'last']);
});

test('variablesAt: locals, parameters, module and global variables, innermost first, no leaks between functions', () => {
    const m = analyze(SRC);
    const inAdd = variablesAt(m, m.functions[0].line + 1).map(v => `${v.scope}:${v.name}`);
    assert.ok(inAdd.includes('local:lv_cust') && inAdd.includes('parameter:lv_item'));
    assert.ok(inAdd.includes('module:m_total') && inAdd.includes('global:g_count'));
    assert.ok(!inAdd.includes('local:x'), 'main\'s locals are not visible in add_line');
    const inMain = variablesAt(m, m.functions[1].line + 1).map(v => v.name);
    assert.ok(inMain.includes('x') && !inMain.includes('lv_qty'));
});

test('GLOBALS "file" is recorded', () => {
    assert.deepStrictEqual(analyze('globals "../common/g.4gl"\nmain\nend main\n').globalFiles, [{ file: '../common/g.4gl', line: 0 }]);
});

test('comments and strings do not create or hide definitions; broken code does not throw', () => {
    const m = analyze('{ define ghost integer }\nfunction f()\n# define also_ghost integer\ndefine real_one char(3)\ndisplay "define not_a_var integer"\n');
    assert.deepStrictEqual(m.functions[0].locals.map(v => v.name), ['real_one']);
    assert.doesNotThrow(() => analyze('function ('));
    assert.doesNotThrow(() => analyze('define a record'));
    assert.doesNotThrow(() => analyze('define'));
    assert.doesNotThrow(() => analyze(''));
});

test('report/start report/finish report are not mistaken for definitions', () => {
    const m = analyze('main\nstart report rpt\nfinish report rpt\nend main\nreport rpt(r)\ndefine r integer\nend report\n');
    assert.deepStrictEqual(m.functions.map(f => [f.kind, f.name]), [['main', 'main'], ['report', 'rpt']]);
});

test('real programs from the repository analyse without error and find their functions', () => {
    const dir = path.join(__dirname, '..', '..', '..', 'node', 'baseProgs', 'fgldemo');
    if (!fs.existsSync(dir)) return;
    let total = 0;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.4gl'))) {
        const text = fs.readFileSync(path.join(dir, f), 'utf8');
        const m = analyze(text);
        const defs = (text.match(/^\s*(function|report)\s+\w+/gim) || []).length;
        assert.strictEqual(m.functions.filter(x => x.kind !== 'main').length, defs, f);
        total += m.functions.length;
    }
    assert.ok(total > 10, 'found functions across the demo');
});

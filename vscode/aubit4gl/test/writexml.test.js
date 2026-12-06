const test = require('node:test');
const assert = require('node:assert');
const { parseXml, extractVariables, typeText, describeDatetime } = require('../src/writexml');
const { mergeResolved, resolveGlobals, usesLike } = require('../src/resolve');
const { analyze } = require('../src/scope');

// ---- a miniature of the compiler's WRITE/XML layout (same tags and nesting as the real output)
const simple = (name, dtype, dims, extra = '') => `
  <ATTR NAME="variable" TYPE="HASPTR"/>
  <STRUCT NAME="variable" TYPE="variable" PTR="1">
    <STRUCT NAME="names" TYPE="vname_name_list"><ARRAY NAME="names" TYPE="VARIABLE" LENGTH="1"><STRUCT NAME="names" TYPE="vname" ELEM="0"><ATTR NAME="name" TYPE="STRING">${name}</ATTR></STRUCT></ARRAY></STRUCT>
    <ATTR NAME="defsrc" TYPE="STRING">${extra}</ATTR>
    <ARRAY NAME="arr_subscripts" TYPE="VARIABLE" LENGTH="0"></ARRAY>
    <ATTR NAME="variable_type" TYPE="INTEGER">0</ATTR>
    <UNION NAME="var_data" TYPE="variable_data"><STRUCT NAME="v_simple" TYPE="simple_variable">
      <ATTR NAME="datatype" TYPE="INTEGER">${dtype}</ATTR>
      <ARRAY NAME="dimensions" TYPE="NORMAL" LENGTH="2"><ATTR NAME="dimensions" TYPE="INTEGER">${dims}</ATTR><ATTR NAME="dimensions" TYPE="INTEGER">0</ATTR></ARRAY>
    </STRUCT></UNION>
    <ATTR NAME="lineno" TYPE="INTEGER">4</ATTR>
  </STRUCT>`;
const record = (name, defsrc, inner) => `
  <ATTR NAME="variable" TYPE="HASPTR"/>
  <STRUCT NAME="variable" TYPE="variable" PTR="1">
    <STRUCT NAME="names" TYPE="vname_name_list"><ARRAY NAME="names" TYPE="VARIABLE" LENGTH="1"><STRUCT NAME="names" TYPE="vname" ELEM="0"><ATTR NAME="name" TYPE="STRING">${name}</ATTR></STRUCT></ARRAY></STRUCT>
    <ATTR NAME="defsrc" TYPE="STRING">${defsrc}</ATTR>
    <ARRAY NAME="arr_subscripts" TYPE="VARIABLE" LENGTH="0"></ARRAY>
    <ATTR NAME="variable_type" TYPE="INTEGER">1</ATTR>
    <UNION NAME="var_data" TYPE="variable_data"><STRUCT NAME="v_record" TYPE="record_variable"><ARRAY NAME="variables" TYPE="VARIABLE" LENGTH="9">${inner}</ARRAY></STRUCT></UNION>
    <ATTR NAME="lineno" TYPE="INTEGER">3</ATTR>
  </STRUCT>`;
const XML = `<?xml version="1.0" encoding="utf-8"?>
<!-- Aubit4GL data file -->
<STRUCT NAME="module_definition" TYPE="module_definition">
  <STRUCT NAME="module_variables" TYPE="s_module_variables"><STRUCT NAME="variables" TYPE="variable_list"><ARRAY NAME="variables" TYPE="VARIABLE" LENGTH="1">${simple('m_total', 5, (10 << 8) + 2)}</ARRAY></STRUCT></STRUCT>
  <STRUCT NAME="imported_global_variables" TYPE="s_imported_global_variables"><STRUCT NAME="variables" TYPE="variable_list"><ARRAY NAME="variables" TYPE="VARIABLE" LENGTH="1">${simple('g_name', 13, 128, 'cust.name')}</ARRAY></STRUCT></STRUCT>
  <ARRAY NAME="module_entries" TYPE="VARIABLE" LENGTH="1">
    <UNION NAME="module_entry" TYPE="module_entry" PTR="1"><STRUCT NAME="function_definition" TYPE="s_function_definition">
      <ATTR NAME="funcname" TYPE="STRING">Show_Customer</ATTR>
      <STRUCT NAME="parameters" TYPE="expr_str_list"><ARRAY NAME="list" TYPE="VARIABLE" LENGTH="0"></ARRAY></STRUCT>
      <STRUCT NAME="variables" TYPE="variable_list"><ARRAY NAME="variables" TYPE="VARIABLE" LENGTH="3">
        ${simple('id', 2, 0)}
        ${record('cust', 'customer.*', simple('fname', 0, 15) + simple('created', 10, 27) + simple('balance', 8, (9 << 8) + 2) + simple('name &amp; co', 13, 40))}
        ${simple('one', 13, 128, 'customer.fname')}
      </ARRAY></STRUCT>
    </STRUCT></UNION>
  </ARRAY>
</STRUCT>`;

test('type text for the datatype/size encodings', () => {
    assert.strictEqual(typeText(0, [15]), 'char(15)');
    assert.strictEqual(typeText(13, [128, 0]), 'varchar(128)');
    assert.strictEqual(typeText(2, [4]), 'integer');
    assert.strictEqual(typeText(5, [(10 << 8) + 2]), 'decimal(10,2)');
    assert.strictEqual(typeText(8, [(9 << 8) + 2]), 'money(9,2)');
    assert.strictEqual(typeText(10, [27]), 'datetime year to fraction(5)');
    assert.strictEqual(describeDatetime((1 << 4) + 6, 'datetime'), 'datetime year to second');
    assert.strictEqual(typeText(7, [4]), 'date');
    assert.strictEqual(typeText(43, [4096]), 'lvarchar(4096)');
    assert.strictEqual(typeText(52, [8]), 'bigint');
});

test('parseXml builds the tree and unescapes entities', () => {
    const root = parseXml(XML);
    assert.strictEqual(root.attrs.NAME, 'module_definition');
    assert.ok(JSON.stringify(root).includes('name & co'));
});

test('extractVariables: module, imported and per-function variables with expanded LIKE columns', () => {
    const v = extractVariables(XML);
    assert.deepStrictEqual(v.module.map(x => [x.name, x.type]), [['m_total', 'decimal(10,2)']]);
    assert.deepStrictEqual(v.imported.map(x => [x.name, x.type]), [['g_name', 'varchar(128)']]);
    const fn = v.functions['show_customer'];
    assert.deepStrictEqual(fn.map(x => x.name), ['id', 'cust', 'one']);
    const cust = fn[1];
    assert.strictEqual(cust.type, 'record like customer.*');
    assert.deepStrictEqual(cust.fields.map(f => [f.name, f.type]), [['fname', 'char(15)'], ['created', 'datetime year to fraction(5)'], ['balance', 'money(9,2)'], ['name & co', 'varchar(40)']]);
    assert.strictEqual(fn[2].defsrc, 'customer.fname');
});

test('extractVariables never throws on junk', () => {
    for (const junk of ['', 'not xml', '<a><b></a>', '<STRUCT NAME="module_definition"/>']) assert.doesNotThrow(() => extractVariables(junk));
    assert.deepStrictEqual(extractVariables('').functions, {});
});

const SRC = ['globals "g.4gl"', 'define m_total decimal(10,2)', 'function Show_Customer()', 'define id integer',
    'define cust record like customer.*', 'define one like customer.fname', 'define plain char(3)', 'let cust.', 'end function', ''].join('\n');

test('mergeResolved: LIKE records get their columns, LIKE scalars their real type, other variables are untouched', () => {
    const model = mergeResolved(analyze(SRC), extractVariables(XML));
    const f = model.functions[0];
    const cust = f.locals.find(v => v.name === 'cust');
    assert.strictEqual(cust.fields.length, 4);
    assert.strictEqual(cust.resolved, true);
    assert.strictEqual(f.locals.find(v => v.name === 'one').type, 'varchar(128) (like customer.fname)');
    assert.strictEqual(f.locals.find(v => v.name === 'plain').type, 'char(3)');
    assert.strictEqual(f.locals.find(v => v.name === 'plain').resolved, undefined);
    assert.strictEqual(analyze(SRC).functions[0].locals.find(v => v.name === 'cust').fields, undefined, 'the input model is not modified');
});

test('mergeResolved: matches function names case-insensitively, tolerates stale/missing data', () => {
    const m = analyze(SRC);
    assert.strictEqual(mergeResolved(m, null), m);
    assert.strictEqual(mergeResolved(m, { module: [], imported: [], functions: {} }).functions[0].locals.find(v => v.name === 'cust').fields, undefined);
});

test('mergeResolved: nested LIKE records inside an inline record', () => {
    const src = 'function f()\ndefine r record\n  id integer,\n  c record like customer.*\nend record\nend function\n';
    const inner = extractVariables(XML).functions['show_customer'][1];
    const resolved = { module: [], imported: [], functions: { f: [{ name: 'r', type: 'record', fields: [{ name: 'id', type: 'integer' }, { ...inner, name: 'c' }] }] } };
    const r = mergeResolved(analyze(src), resolved).functions[0].locals[0];
    assert.strictEqual(r.fields.find(x => x.name === 'c').fields.length, 4);
});

test('resolveGlobals fills in LIKE globals from the imported variables; usesLike ignores comments', () => {
    const g = resolveGlobals([{ name: 'g_name', type: 'like cust.name' }, { name: 'g_x', type: 'integer' }], extractVariables(XML));
    assert.strictEqual(g[0].type, 'varchar(128) (like cust.name)');
    assert.strictEqual(g[1].type, 'integer');
    assert.ok(usesLike('define r record like t.*'));
    assert.ok(!usesLike('{ like t.* }\n# like x\ndefine a integer'));
});

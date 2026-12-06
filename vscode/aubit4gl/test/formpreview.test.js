const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { renderForm, pageHtml, errorBody, fieldLine, esc } = require('../src/formpreview');
const { formToJson } = require('../src/runner');

const FORM = {
    width: 37, height: 6,
    layout: [{ type: 'Screen', width: 36, height: 5, items: [
        { type: 'Label', text: 'Customer <entry>', posY: 0, posX: 1 },
        { type: 'HLine', posY: '1', posX: '1', gridWidth: '21', doubleLine: false },
        { type: 'FormField', name: 'formonly.name', colName: 'name', sqlType: 'CHAR(12)', required: true, defaultValue: 'x', tabIndex: 1,
            widget: { type: 'Edit', width: 12, shift: 'up', comments: 'Customer name', posY: 2, posX: 10, gridWidth: 12 } },
        { type: 'FormField', name: 'formonly.ok', colName: 'ok', widget: { type: 'Button', text: 'Go', posY: 4, posX: 2, gridWidth: 4 } },
        { 'type:': 'last' } ] }],
};

test('labels, lines and fields are placed at their character positions; text is escaped', () => {
    const r = renderForm(FORM);
    assert.match(r.html, /style="width:37ch;height:6em"/);
    assert.match(r.html, /<span class="lbl" style="left:1ch;top:0em">Customer &lt;entry&gt;<\/span>/);
    assert.match(r.html, /class="hl" style="left:1ch;top:1em;width:21ch"/);
    assert.match(r.html, /class="fld req" data-field="name" data-row="2" data-col="9" data-w="12"[^>]*style="left:10ch;top:2em;width:12ch"/);
    assert.match(r.html, /<span class="rz"/, 'a resize handle');
    assert.match(r.html, /title="formonly\.name\ntype CHAR\(12\)\nwidget Edit\nrequired\ndefault x\nupshift\ncomment: Customer name\ntab order 1"/);
    assert.match(r.html, /class="fld btn"[^>]*>.*Go/s, 'a button shows its caption');
    assert.deepStrictEqual(r.fields.map(f => f.colName), ['name', 'ok']);
});

test('the page has a locked-down CSP and the error view escapes the compiler output', () => {
    const p = pageHtml('<b>x</b>', { nonce: 'abc' });
    assert.match(p, /Content-Security-Policy[^>]*default-src 'none'[^>]*script-src 'nonce-abc'/);
    assert.ok(!/https?:\/\//.test(p.replace(/<!doctype[^>]*>/, '')), 'no external resources');
    assert.match(errorBody('bad <thing>'), /bad &lt;thing&gt;/);
    assert.strictEqual(esc(`<&"'>`), '&lt;&amp;&quot;&#39;&gt;');
});

test('a field\'s definition is found in the ATTRIBUTES section', () => {
    const per = 'database formonly\nscreen\n{\n[name] [id]\n}\nend\nattributes\nname = formonly.name, upshift;\nid = formonly.id;\n';
    assert.strictEqual(fieldLine(per, 'name'), 7);
    assert.strictEqual(fieldLine(per, 'id'), 8);
    assert.strictEqual(fieldLine(per, 'nope'), -1);
});

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const have = fs.existsSync(path.join(AUBITDIR, 'bin', 'fcompile'));
const SRC = 'database formonly\nscreen size 12 by 50\n{\n Customer entry\n ---------------------\n Name    [f1          ]    Id [f2   ]\n Active  [f4]\n}\nend\nattributes\nf1 = formonly.name, upshift, comments="Customer name";\nf2 = formonly.id type integer, required;\nf4 = formonly.active type char, include=("Y","N"), default="Y";\n';

test('real fcompile -json output renders', { skip: !have && 'no built fcompile' }, async () => {
    const r = await formToJson('/tmp/x.per', SRC, { aubitDir: AUBITDIR });
    assert.ok(r.ok, r.output);
    const out = renderForm(r.form);
    assert.deepStrictEqual(out.fields.map(f => f.colName), ['name', 'id', 'active']);
    assert.match(out.html, />Customer entry</);
    assert.match(out.html, /class="fld req" data-field="id"/);
    const bad = await formToJson('/tmp/x.per', 'database formonly\nscreen\n{\n[a]\n}\nend\nattributes\na = ;\n', { aubitDir: AUBITDIR });
    assert.strictEqual(bad.ok, false);
    assert.ok(bad.output.length > 0, 'the compiler says why');
});

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { formNamesIn, parseForm, formsFor } = require('../src/forms');
const { completionsAt } = require('../src/intellisense');

const PER = `database formonly
screen
{
Name [f001      ]
City [f002      ]
}
end
attributes
f001 = formonly.name, upshift;
f002 = customer.city;   # comment
instructions
screen record s_cust (f001, f002)
`;

test('form names come from OPEN FORM and WITH FORM, not from comments', () => {
    const src = 'open form f from "custform"\nopen window w at 1,1 with form "other"\n# open form g from "ghost"\n';
    assert.deepStrictEqual(formNamesIn(src), ['custform', 'other']);
});

test('fields and screen records of a form', () => {
    const f = parseForm(PER);
    assert.deepStrictEqual(f.fields, [{ name: 'f001', source: 'formonly.name', line: 8 }, { name: 'f002', source: 'customer.city', line: 9 }]);
    assert.deepStrictEqual(f.screenRecords, [{ name: 's_cust', columns: ['f001', 'f002'], line: 11 }]);
});

test('completion of field names after TO / FIELD / CLEAR, and of form names inside the string', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-forms-'));
    try {
        fs.writeFileSync(path.join(dir, 'custform.per'), PER);
        const src = 'function f()\n  open form x from "custform"\n  display 1 to \n  next field \n  clear \n  open form y from "c\nend function\n';
        const forms = formsFor(src, dir, []);
        assert.deepStrictEqual(forms.formFiles, ['custform']);
        const labels = (line, col) => completionsAt(src, line, col, { forms }).map(i => i.label);
        assert.ok(labels(2, 15).includes('f001') && labels(2, 15).includes('s_cust'));
        assert.ok(labels(3, 13).includes('f002'));
        assert.ok(labels(4, 8).includes('f001'));
        assert.deepStrictEqual(labels(5, 23), ['custform']);
        assert.ok(!labels(1, 3).includes('f001'), 'fields only where a field is expected');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('fields and screen records carry their 0-based line in the form source', () => {
    const per = 'database formonly\nscreen\n{\n[a] [b]\n}\nend\nattributes\na = formonly.a;\n# comment\nb = formonly.b, upshift;\ninstructions\nscreen record s_x (a, b)\n';
    const f = parseForm(per);
    assert.deepStrictEqual(f.fields.map(x => [x.name, x.line]), [['a', 7], ['b', 9]]);
    assert.deepStrictEqual(f.screenRecords.map(x => [x.name, x.line]), [['s_x', 11]]);
});

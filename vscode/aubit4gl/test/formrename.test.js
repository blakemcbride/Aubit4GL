const test = require('node:test');
const assert = require('node:assert');
const { formFieldRanges, codeFieldRefs } = require('../src/formrename');

const PER = ['database formonly', 'screen size 12 by 50', '{', ' Name  [cname      ]  Id [cid |note ]', ' City  [city]', '}', 'end', 'attributes',
    'cname = formonly.cname, upshift;', 'cid = customer.cname;', 'city = formonly.city;', 'note = formonly.note;', 'instructions', 'screen record s_c (cname, customer.cname, city)', ''].join('\n');

test('a tag in the layout, its attribute and the screen record list - and nothing else', () => {
    const r = formFieldRanges(PER, 'cname');
    assert.deepStrictEqual(r.map(x => `${x.line}:${x.col}`), ['3:8', '8:0', '13:19']);
    assert.ok(r.every(x => x.length === 5));
    assert.deepStrictEqual(formFieldRanges(PER, 'cid').map(x => `${x.line}:${x.col}`), ['3:26', '9:0']);
    assert.deepStrictEqual(formFieldRanges(PER, 'note').map(x => `${x.line}:${x.col}`), ['3:31', '11:0'], 'second tag in a [a|b] group');
    assert.deepStrictEqual(formFieldRanges(PER, 'name'), [], 'the column part of formonly.cname is not a tag');
});

test('4GL code: only field positions count, never variables', () => {
    const code = ['main', '  define cname char(10)', '  input by name cname', '  display cname to cname', '  next field cname', '  clear cname, city', '  let cname = get_fldbuf(cname)',
        '  if infield(city) then', '  end if', '  display "x" to s_c.cname', '  input cname from cname, city', 'end main', ''].join('\n');
    const refs = codeFieldRefs(code, ['cname', 'city'], ['s_c']);
    assert.deepStrictEqual(refs.map(r => `${r.line}:${r.col}:${r.name}`), [
        '3:19:cname',        // display cname to cname -> the second one only
        '4:13:cname', '5:8:cname', '5:15:city', '6:25:cname', '7:13:city', '9:21:cname', '10:19:cname', '10:26:city',
    ]);
});

test('a screen record name followed by a dot is not the field; unknown records are ignored', () => {
    assert.deepStrictEqual(codeFieldRefs('main\n  display 1 to other.cname\nend main\n', ['cname'], ['s_c']), []);
    assert.deepStrictEqual(codeFieldRefs('main\n  display 1 to cname.x\nend main\n', ['cname'], []), []);
});

test('strings and comments are not scanned', () => {
    assert.deepStrictEqual(codeFieldRefs('main\n  # next field cname\n  display "to cname" to city\nend main\n', ['cname', 'city'], []).map(r => r.name), ['city']);
});

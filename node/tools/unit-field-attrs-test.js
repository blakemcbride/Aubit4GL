#!/usr/bin/env node
// Unit tests for shared/utils/field-attrs.utils.ts + attr.utils.ts (pure functions).
// Transpiles the TypeScript on the fly - no Angular/karma needed.
const fs = require('fs');
const path = require('path');
// TypeScript lives with the Angular app's dependencies
const ts = require(require.resolve('typescript', { paths: [path.join(__dirname, '..', 'Aubit4GLWebAngular')] }));
const UTILS = path.join(__dirname, '..', 'Aubit4GLWebAngular', 'src', 'app', 'shared', 'utils');

function load(name, deps = {}) {
    const src = fs.readFileSync(path.join(UTILS, name + '.ts'), 'utf8');
    const js = ts.transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2019' } }).outputText;
    const m = { exports: {} };
    new Function('module', 'exports', 'require', js)(m, m.exports, p => deps[p] || require(p));
    return m.exports;
}
const date = load('date.utils');
const f = load('field-attrs.utils', { './date.utils': date });
const a = load('attr.utils');

let bad = 0;
const eq = (label, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : `: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
};

// FORMAT
eq('format -12.5  -####&.&&', f.applyFormat('-12.5', '-####&.&&'), '   -12.50');
eq('format 1234.5 -####&.&&', f.applyFormat('1234.5', '-####&.&&'), '  1234.50');
eq('format 0 -####&.&&', f.applyFormat('0', '-####&.&&'), '     0.00');
eq('format 0.5 -####&.&&', f.applyFormat('0.5', '-####&.&&'), '     0.50');
eq('format entity form &amp;', f.applyFormat('7', '-####&amp;.&amp;&amp;'), '     7.00');
eq('format overflow', f.applyFormat('123456', '-##&.&&'), '*******');
eq('format negative that cannot fit sign', f.applyFormat('-12345', '####&.&&'), '********');
eq('format non-numeric unchanged', f.applyFormat('abc', '-####&.&&'), 'abc');
eq('format blank unchanged', f.applyFormat('', '-####&.&&'), '');
eq('format integer only ###', f.applyFormat('42', '###'), ' 42');
// PICTURE
eq('picture phone', f.applyPicture('5551234567', '###-###-####'), '555-123-4567');
eq('picture stable when re-applied', f.applyPicture('555-123-4567', '###-###-####'), '555-123-4567');
eq('picture drops letters in # slots', f.applyPicture('555abc1234567', '###-###-####'), '555-123-4567');
eq('picture partial has no dangling literal', f.applyPicture('555', '###-###-####'), '555');
eq('picture partial mid', f.applyPicture('5551', '###-###-####'), '555-1');
// SHIFT / INCLUDE / DEFAULT
eq('upshift', f.applyShift('aB', 'up'), 'AB');
eq('downshift', f.applyShift('aB', 'down'), 'ab');
eq('no shift', f.applyShift('aB', undefined), 'aB');
eq('include list', f.parseInclude('N|Y'), ['N', 'Y']);
eq('default literal unquoted', f.resolveDefault('"N"', 'MDY4/'), 'N');
eq('default TODAY has DBDATE shape', /^\d\d\/\d\d\/\d{4}$/.test(f.resolveDefault('TODAY', 'MDY4/')), true);
// attribute word
eq('attr -1 is none', a.attrToStyle(-1), {});
eq('attr RED (0x100)', a.attrToStyle(0x100).color, '#d32f2f');
eq('attr MAGENTA|BOLD? 1280=magenta only', a.attrToStyle(1280).color, '#c2185b');
eq('attr BOLD flag', a.attrToStyle(0x4000)['font-weight'], 'bold');
eq('attr REVERSE cyan', a.attrToStyle(0x1000 | 0x600)['background-color'], '#00838f');

// COLOR ... WHERE (judged on the field's content)
const gt10 = [{ c: 0x3 | 0x1000, when: { t: 'cmp', op: '>', a: { t: 'field' }, b: { t: 'int', v: 10 } } }, { c: 2 }];
eq('colour where true (numeric)', a.fieldColourStyle(gt10, '11')['background-color'], '#b58900');
eq('colour where false falls to plain entry', a.fieldColourStyle(gt10, '5').color, '#2e7d32');
eq('colour numeric not string compare', a.fieldColourStyle(gt10, '9').color, '#2e7d32');
eq('colour none', a.fieldColourStyle(undefined, '1'), null);
const like = [{ c: 1, when: { t: 'cmp', op: 'LIKE', a: { t: 'field' }, b: { t: 'str', v: 'A%' } } }];
eq('colour like match', a.fieldColourStyle(like, 'Abc   ').color, '#d32f2f');
eq('colour like miss', a.fieldColourStyle(like, 'xA'), null);
const inl = [{ c: 1, when: { t: 'cmp', op: 'IN', a: { t: 'field' }, b: { t: 'list', v: [{ t: 'str', v: 'X' }, { t: 'str', v: 'Y' }] } } }];
eq('colour in list', a.fieldColourStyle(inl, 'Y').color, '#d32f2f');
const nul = [{ c: 1, when: { t: 'cmp', op: 'ISNULL', a: { t: 'field' }, b: { t: 'str', v: 'ISNULL' } } }];
eq('colour is null (blank)', a.fieldColourStyle(nul, '  ').color, '#d32f2f');
const odd = [{ c: 1, when: { t: 'odd' } }];
eq('colour lineisodd row 1', a.fieldColourStyle(odd, '', 1).color, '#d32f2f');
eq('colour lineisodd row 2', a.fieldColourStyle(odd, '', 2), null);

console.log(bad ? `FAILED: ${bad}` : 'PASS');
process.exit(bad ? 1 : 0);

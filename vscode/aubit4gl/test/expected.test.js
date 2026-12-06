const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { truncateAtCursor, parseExpected, spell } = require('../src/expected');
const { completionsAt } = require('../src/intellisense');
const { expectedTokens } = require('../src/runner');

test('the text is cut at the start of the word being typed, dropping everything after', () => {
    const t = 'main\n  let x = fo\n  display x\nend main\n';
    assert.deepStrictEqual(truncateAtCursor(t, 1, 12), { text: 'main\n  let x = ', prefix: 'fo' });
    assert.deepStrictEqual(truncateAtCursor(t, 1, 10), { text: 'main\n  let x = ', prefix: '' });
});

test('keyword spellings: leading words only, punctuation entries dropped', () => {
    assert.strictEqual(spell(['CLEAR', 'FORM']), 'clear form');
    assert.strictEqual(spell(['COUNT', '(', 'MULTIPLY', ')']), 'count');
    assert.strictEqual(spell(['(']), '');
    assert.strictEqual(spell(['_variable', 'attribute']), '');
});

test('compiler output is parsed into classes and keywords', () => {
    const e = parseExpected('{"state":7}\n{"class":"identifier"}\n{"token":"KW_IF","words":["IF"]}\n{"token":"X","words":["("]}\n{"token":"Y","words":["CLEAR","FORM"]}\n');
    assert.strictEqual(e.state, 7);
    assert.ok(e.classes.has('identifier'));
    assert.deepStrictEqual(e.keywords, ['clear form', 'if']);
    assert.strictEqual(parseExpected(''), null);
});

const src = 'main\n  define x integer\n  \nend main\n';
test('with an answer from the parser only valid keywords are offered, names only where an operand fits', () => {
    const expected = { state: 1, classes: new Set(['identifier']), keywords: ['call', 'let'] };
    const labels = completionsAt(src, 2, 2, { expected }).map(i => i.label);
    assert.ok(labels.includes('let') && labels.includes('call') && labels.includes('x'));
    assert.ok(!labels.includes('foreach') && !labels.includes('while'));
    const noOperand = completionsAt(src, 2, 2, { expected: { state: 2, classes: new Set(), keywords: ['end'] } }).map(i => i.label);
    assert.deepStrictEqual(noOperand, ['end'], 'no variable or function where the grammar has no operand');
});

test('after DEFINE x the parser\'s type list replaces the static one', () => {
    const t = 'main\n  define x \n';
    const labels = completionsAt(t, 1, 11, { expected: { state: 3, classes: new Set(['user_type']), keywords: ['integer', 'record', 'like'] } }).map(i => i.label);
    assert.deepStrictEqual(labels, ['integer', 'record', 'like']);
});

// ---- the real compiler (needs a 4glc built with the A4GL_COMPLETE_FILE hook)
const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const have = fs.existsSync(path.join(AUBITDIR, 'bin', '4glc'));
const at = (s) => { const i = s.indexOf('|'); const b = s.slice(0, i); return { text: s.replace('|', ''), line: b.split('\n').length - 1, col: b.length - (b.lastIndexOf('\n') + 1) }; };
async function ask(s) { const a = at(s); return expectedTokens(path.join(require('os').tmpdir(), 'a4gl-exp.4gl'), a.text, a.line, a.col, { aubitDir: AUBITDIR }); }

test('real parser: statement keywords at the start of a statement, no operand-only tokens', { skip: !have && 'no built 4glc' }, async () => {
    const r = await ask('main\n  define x integer\n  |');
    assert.ok(r.ok, r.reason);
    for (const k of ['call', 'display', 'if', 'foreach', 'let']) assert.ok(r.expected.keywords.includes(k), k);
    assert.ok(!r.expected.classes.has('integer'));
});

test('real parser: after "let x =" an expression, after "define x" a type', { skip: !have && 'no built 4glc' }, async () => {
    let r = await ask('main\n  define x integer\n  let x = |');
    assert.ok(r.ok, r.reason);
    assert.ok(r.expected.classes.has('identifier') && r.expected.classes.has('string') && r.expected.keywords.includes('today') === false);
    assert.ok(r.expected.keywords.includes('current') && !r.expected.keywords.includes('foreach'));
    r = await ask('main\n  define x |');
    assert.ok(r.ok, r.reason);
    for (const k of ['integer', 'char', 'record', 'like', 'array']) assert.ok(r.expected.keywords.includes(k), k);
    assert.ok(!r.expected.keywords.includes('call'));
});

test('real parser: text after the cursor is ignored, even if it is broken', { skip: !have && 'no built 4glc' }, async () => {
    const r = await ask('main\n  define x integer\n  let x = |\n  if if if ((( \nend');
    assert.ok(r.ok, r.reason);
});

test('real parser: an error before the cursor means no answer, not a wrong one', { skip: !have && 'no built 4glc' }, async () => {
    const r = await ask('main\n  define x integer\n  let x = ) 3\n  |');
    assert.strictEqual(r.ok, false);
});

// ---- forms (.per)
const { formCompletionsAt } = require('../src/intellisense');
const haveForm = fs.existsSync(path.join(AUBITDIR, 'bin', 'fcompile'));
const { expectedFormTokens } = require('../src/runner');
async function askForm(s) { const a = at(s); return expectedFormTokens(path.join(require('os').tmpdir(), 'x.per'), a.text, a.line, a.col, { aubitDir: AUBITDIR }); }
const FORM = 'database formonly\nscreen\n{\n[f1]\n}\nend\nattributes\n';

test('form completion: only what the form grammar accepts', () => {
    const items = formCompletionsAt('database formonly\n', 1, 0, { expected: { classes: new Set(), keywords: ['screen', 'layout'] } });
    assert.deepStrictEqual(items.map(i => i.label), ['screen', 'layout']);
});

test('form completion: columns after table. when the schema knows the table', () => {
    const schema = { tables: new Map([['customer', { name: 'customer', kind: 'table', columns: [{ name: 'fname', type: 'char(15)' }, { name: 'lname', type: 'char(15)' }] }]]) };
    const src = FORM + 'f1 = customer.';
    const labels = formCompletionsAt(src, 7, 14, { schema, expected: { classes: new Set(['identifier']), keywords: [] } }).map(i => i.label);
    assert.deepStrictEqual(labels, ['fname', 'lname']);
});

test('real fcompile: the sections of a form in order, then field kinds and attributes', { skip: !haveForm && 'no built fcompile' }, async () => {
    let r = await askForm('|');
    assert.ok(r.ok, r.reason);
    assert.ok(r.expected.keywords.includes('database'));
    r = await askForm('database formonly\nscreen\n{\n[f1]\n}\nend\n|');
    assert.ok(r.ok, r.reason);
    assert.ok(r.expected.keywords.includes('attributes') && r.expected.keywords.includes('tables'));
    r = await askForm(FORM + '|');
    assert.ok(r.ok, r.reason);
    assert.ok(r.expected.keywords.includes('checkbox') && r.expected.keywords.includes('edit'));
    r = await askForm(FORM + 'f1 = formonly.x, |');
    assert.ok(r.ok, r.reason);
    for (const k of ['upshift', 'required', 'picture', 'default', 'include']) assert.ok(r.expected.keywords.includes(k), k);
});

test('real fcompile: an error before the cursor means no answer', { skip: !haveForm && 'no built fcompile' }, async () => {
    const r = await askForm(FORM + 'f1 = ) , |');
    assert.strictEqual(r.ok, false);
});

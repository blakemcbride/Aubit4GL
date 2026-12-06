// Tokenizes real 4GL with vscode-textmate + oniguruma (the engine VS Code itself uses) and checks
// the scopes of representative constructs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
let vsctm, onig;
try { vsctm = require('vscode-textmate'); onig = require('vscode-oniguruma'); } catch (e) { /* not installed */ }

async function loadGrammar(file, scope) {
    const wasm = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')).buffer;
    await onig.loadWASM(wasm);
    const registry = new vsctm.Registry({
        onigLib: Promise.resolve({ createOnigScanner: s => new onig.OnigScanner(s), createOnigString: s => new onig.OnigString(s) }),
        loadGrammar: async () => vsctm.parseRawGrammar(fs.readFileSync(path.join(__dirname, '..', 'syntaxes', file), 'utf8'), file),
    });
    return registry.loadGrammar(scope);
}

/** scopes for each token: [[text, [scopes]]] over all lines */
function tokenize(grammar, text) {
    const out = [];
    let state = vsctm.INITIAL;
    for (const line of text.split('\n')) {
        const r = grammar.tokenizeLine(line, state);
        for (const t of r.tokens) out.push([line.substring(t.startIndex, t.endIndex), t.scopes]);
        state = r.ruleStack;
    }
    return out;
}
const scopeOf = (toks, text) => (toks.find(t => t[0] === text) || [, []])[1].join(' ');

test('4GL scopes', { skip: !vsctm && 'run npm install' }, async () => {
    const g = await loadGrammar('4gl.tmLanguage.json', 'source.aubit4gl');
    const toks = tokenize(g, [
        'database test1',
        '{ a block comment with function in it }',
        'function get_tabname(lv_id)   # trailing comment',
        '  define lv_name char(18)',
        '  let lv_name = "it\'s a string"',
        '  select tabname into lv_name from systables where tabid = 42',
        '  if status = notfound then',
        '    call helper(1)',
        '  end if',
        'end function',
    ].join('\n'));
    assert.match(scopeOf(toks, 'function'), /keyword\.control/);
    assert.match(scopeOf(toks, 'get_tabname'), /entity\.name\.function/);
    assert.match(scopeOf(toks, 'char'), /storage\.type/);
    assert.match(scopeOf(toks, 'select'), /keyword\.other\.sql/);
    assert.match(scopeOf(toks, 'notfound'), /constant\.language/);
    assert.match(scopeOf(toks, '42'), /constant\.numeric/);
    assert.match(scopeOf(toks, 'helper'), /support\.function/);
    // inside comments and strings, keywords must NOT be highlighted as keywords
    const block = toks.filter(t => t[1].some(s => /comment\.block/.test(s))).map(t => t[0]).join('');
    assert.match(block, /function in it/);
    assert.ok(!toks.some(t => t[0].includes('trailing') && !t[1].some(s => /comment/.test(s))));
    assert.ok(toks.some(t => /it's a string/.test(t[0]) && t[1].some(s => /string\.quoted\.double/.test(s))));
    // identifiers that merely LOOK like generic keywords stay plain
    const plain = tokenize(g, 'let name = first + size');
    assert.ok(!scopeOf(plain, 'name').includes('keyword'), 'variable "name" must not be a keyword');
    assert.ok(!scopeOf(plain, 'size').includes('keyword'));
});

test('form (.per) scopes', { skip: !vsctm && 'run npm install' }, async () => {
    const g = await loadGrammar('per.tmLanguage.json', 'source.aubit4gl-form');
    const toks = tokenize(g, 'database formonly\nscreen\n{\n Code: [f1  ]\n}\nend\nattributes\nf1 = formonly.code type char, upshift, required;\nend');
    assert.match(scopeOf(toks, 'database'), /keyword\.control/);
    assert.match(scopeOf(toks, 'upshift'), /keyword\.control/);
    assert.match(scopeOf(toks, 'char'), /storage\.type/);
});

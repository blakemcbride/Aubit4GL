const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseDot, layout, renderSvg, pageHtml } = require('../src/callgraph');
const { callGraphModules } = require('../src/runner');

const DOT = `digraph G {
\t"MAIN" [ shape=record, label=< <table border="1"><tr><td colspan="2" bgcolor="#30ff30">MAIN</td></tr><tr><td>ct1</td><td>1</td></tr></table> > ]
;
\t"a" [ shape=record, label=< <table border="1"><tr><td colspan="2" bgcolor="#c0f0c0">a</td></tr><tr><td>ct1</td><td>5</td></tr></table> > ]
;
\t"b" [ shape=record, label=< <table border="1"><tr><td colspan="2" bgcolor="#c0f0c0">b</td></tr><tr><td>ct1</td><td>9</td></tr></table> > ]
;
\t"c" [ shape=record, label=< <table border="1"><tr><td colspan="2" bgcolor="#c0f0c0">c</td></tr><tr><td>ct2</td><td>1</td></tr></table> > ]
;
"MAIN" -> "a"
"MAIN" -> "b"
"a" -> "c"
"a" -> "b"
"c" -> "b"
"c" -> "printf_ext"
}
`;

test('fglcalltree output is parsed into nodes (module, line) and edges; unknown callees become external', () => {
    const g = parseDot(DOT);
    assert.deepStrictEqual(g.nodes.filter(n => n.module !== '(external)').map(n => [n.name, n.module, n.line]), [['MAIN', 'ct1', 1], ['a', 'ct1', 5], ['b', 'ct1', 9], ['c', 'ct2', 1]]);
    assert.strictEqual(g.nodes.find(n => n.name === 'printf_ext').module, '(external)');
    assert.strictEqual(g.edges.length, 6);
});

test('layers follow the longest call distance from MAIN; a cycle terminates', () => {
    const g = parseDot(DOT);
    const { pos } = layout(g);
    const col = n => pos.get(n).x;
    assert.ok(col('MAIN') < col('a') && col('a') < col('c') && col('c') < col('b'), 'b is called by c, so it sits right of c');
    const cyc = { nodes: [{ name: 'MAIN', module: 'm', line: 1 }, { name: 'x', module: 'm', line: 2 }, { name: 'y', module: 'm', line: 3 }], edges: [['MAIN', 'x'], ['x', 'y'], ['y', 'x']] };
    assert.ok(layout(cyc).pos.size === 3);
});

test('SVG: every node and edge, click data, escaped names; page CSP', () => {
    const svg = renderSvg({ nodes: [{ name: 'MAIN', module: 'm<1>', line: 1 }, { name: 'f&g', module: 'm', line: 7 }], edges: [['MAIN', 'f&g']] });
    assert.strictEqual((svg.match(/class="n /g) || []).length, 2);
    assert.match(svg, /data-module="m&lt;1&gt;" data-line="1"/);
    assert.match(svg, /<title>MAIN calls f&amp;g<\/title>/);
    assert.match(pageHtml(svg, { nonce: 'x' }), /default-src 'none'[^>]*script-src 'nonce-x'/);
});

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const have = fs.existsSync(path.join(AUBITDIR, 'bin', 'fglcalltree')) && fs.existsSync(path.join(AUBITDIR, 'bin', '4glc'));
test('real fglcalltree: modules compiled together give one graph; no files left behind', { skip: !have && 'no built fglcalltree' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-cg-real-'));
    try {
        const a = path.join(dir, 'a.4gl'), b = path.join(dir, 'b.4gl');
        fs.writeFileSync(a, 'main\n  call x()\nend main\n');
        fs.writeFileSync(b, 'function x()\n  call y()\nend function\nfunction y()\nend function\n');
        const r = await callGraphModules([{ file: a, text: fs.readFileSync(a, 'utf8') }, { file: b, text: fs.readFileSync(b, 'utf8') }], { aubitDir: AUBITDIR });
        assert.ok(r.ok, r.reason);
        const g = parseDot(r.dot);
        assert.deepStrictEqual(g.edges, [['MAIN', 'x'], ['x', 'y']]);
        assert.deepStrictEqual(g.nodes.map(n => `${n.name}@${n.module}:${n.line}`).sort(), ['MAIN@a:1', 'x@b:1', 'y@b:4']);
        assert.deepStrictEqual(fs.readdirSync(dir).sort(), ['a.4gl', 'b.4gl']);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

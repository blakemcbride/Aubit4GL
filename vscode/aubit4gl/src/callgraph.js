'use strict';
/**
 * The whole-program call graph from `fglcalltree` (a static analysis of the compiled modules), laid out in layers and drawn as SVG.
 * No VS Code API.
 *
 * fglcalltree writes calltree.dot in its working directory:
 *    "a" [ shape=record, label=< <table ...><td ...>a</td></tr><tr><td>ct1</td><td>5</td></tr></table> > ]   (name, module, line)
 *    "MAIN" -> "a"
 */
const { esc } = require('./formpreview');

/** @returns {{nodes:{name:string, module:string, line:number}[], edges:[string,string][]}} */
function parseDot(dot) {
    const nodes = [], edges = [];
    const node = /"([^"]+)"\s*\[[^\]]*?<td[^>]*>[^<]*<\/td><\/tr><tr><td>([^<]*)<\/td><td>(\d+)<\/td>/g;
    let m;
    while ((m = node.exec(dot))) nodes.push({ name: m[1], module: m[2], line: parseInt(m[3], 10) });
    const edge = /^\s*"([^"]+)"\s*->\s*"([^"]+)"/gm;
    while ((m = edge.exec(dot))) edges.push([m[1], m[2]]);
    for (const [a, b] of edges) for (const n of [a, b]) if (!nodes.some(x => x.name === n)) nodes.push({ name: n, module: '(external)', line: 0 });
    return { nodes, edges };
}

/** Layer = longest call distance from a root (MAIN, or a function nothing calls); cycles are cut where they close. */
function layout(graph) {
    const callers = new Map(graph.nodes.map(n => [n.name, new Set()]));
    const callees = new Map(graph.nodes.map(n => [n.name, []]));
    for (const [a, b] of graph.edges) { if (a === b) continue; callers.get(b).add(a); callees.get(a).push(b); }
    const layer = new Map();
    const roots = graph.nodes.filter(n => n.name === 'MAIN' || callers.get(n.name).size === 0).map(n => n.name);
    const visit = (name, depth, path) => {
        if (path.has(name)) return;                                           // a cycle: stop here
        if ((layer.get(name) ?? -1) >= depth) return;
        layer.set(name, depth);
        path.add(name);
        for (const c of callees.get(name)) visit(c, depth + 1, path);
        path.delete(name);
    };
    roots.forEach(r => visit(r, 0, new Set()));
    for (const n of graph.nodes) if (!layer.has(n.name)) layer.set(n.name, 0);       // nodes only reachable through a cycle
    const columns = [];
    for (const n of graph.nodes) { const l = layer.get(n.name); (columns[l] = columns[l] || []).push(n); }
    columns.forEach(c => c && c.sort((a, b) => (a.name === 'MAIN' ? -1 : b.name === 'MAIN' ? 1 : a.name.localeCompare(b.name))));
    const W = 150, H = 34, GX = 70, GY = 16;
    const pos = new Map();
    columns.forEach((col, x) => { (col || []).forEach((n, y) => pos.set(n.name, { x: 10 + x * (W + GX), y: 10 + y * (H + GY), w: W, h: H })); });
    const width = 20 + columns.length * (W + GX) - GX, height = 20 + Math.max(...columns.map(c => (c ? c.length : 0)), 1) * (H + GY) - GY;
    return { pos, width, height };
}

/** SVG body; nodes carry data-module/data-line so a click can jump to the definition. */
function renderSvg(graph) {
    const { pos, width, height } = layout(graph);
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" opacity=".6"/></marker></defs>`];
    for (const [a, b] of graph.edges) {
        const p = pos.get(a), q = pos.get(b);
        if (!p || !q) continue;
        const back = q.x <= p.x;
        const x1 = back ? p.x : p.x + p.w, y1 = p.y + p.h / 2, x2 = back ? q.x + q.w : q.x, y2 = q.y + q.h / 2;
        const mx = (x1 + x2) / 2;
        parts.push(`<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="currentColor" opacity=".45" marker-end="url(#ar)"><title>${esc(a)} calls ${esc(b)}</title></path>`);
    }
    for (const n of graph.nodes) {
        const p = pos.get(n.name);
        const kind = n.name === 'MAIN' ? 'main' : n.module === '(external)' ? 'ext' : 'fn';
        parts.push(`<g class="n ${kind}" data-module="${esc(n.module)}" data-line="${n.line}" data-name="${esc(n.name)}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="4"/><text x="${p.x + 8}" y="${p.y + 15}">${esc(n.name)}</text><text class="sub" x="${p.x + 8}" y="${p.y + 28}">${esc(n.module)}${n.line ? ':' + n.line : ''}</text></g>`);
    }
    parts.push('</svg>');
    return parts.join('');
}

const CSS = `body{margin:0;padding:12px;background:var(--vscode-editor-background);color:var(--vscode-editor-foreground);font-family:var(--vscode-font-family,sans-serif)}
.bar{font-size:12px;opacity:.75;margin-bottom:8px} .n rect{fill:var(--vscode-editorWidget-background,rgba(128,128,128,.15));stroke:currentColor;stroke-opacity:.5;cursor:pointer}
.n.main rect{fill:var(--vscode-button-background,#0a6);stroke:none} .n.main text{fill:var(--vscode-button-foreground,#fff)} .n.ext rect{stroke-dasharray:4 3}
.n text{font-size:12px;fill:currentColor;pointer-events:none} .n .sub{font-size:10px;opacity:.65} .n:hover rect{stroke-opacity:1;stroke-width:2}`;

function pageHtml(bodyHtml, { nonce = '' } = {}) {
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';"><style>${CSS}</style></head><body>${bodyHtml}
<script nonce="${nonce}">const vscode = acquireVsCodeApi(); document.addEventListener('click', e => { const g = e.target.closest('.n'); if (g) vscode.postMessage({ module: g.dataset.module, line: +g.dataset.line, name: g.dataset.name }); });</script></body></html>`;
}

module.exports = { parseDot, layout, renderSvg, pageHtml };

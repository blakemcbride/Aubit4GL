'use strict';
/**
 * Call hierarchy over a set of modules: who calls a function, and what it calls. No VS Code API.
 * A call is what references.js calls a function reference (`call f`, `f(`, `start report f`...) found inside a FUNCTION/REPORT/MAIN.
 */
const { analyze, tokenize } = require('./scope');
const { functionRanges } = require('./references');

/** Definitions in the modules: {name, kind, file, line}. MAIN is included (as "main") so it can be a caller. */
function definitions(modules) {
    const out = [];
    for (const m of modules) for (const f of analyze(m.text).functions) out.push({ name: f.name, kind: f.kind, file: m.file, line: f.line, endLine: f.endLine });
    return out;
}

/** The function/report/main whose body contains the 0-based line in a module. */
function enclosing(defs, file, line) { return defs.find(d => d.file === file && line >= d.line && line <= d.endLine) || null; }

/**
 * Callers of `name`, grouped by calling function: [{from: def, ranges: [{line, col, length}]}].
 * A call from inside the function itself (recursion) is included as a call from itself.
 */
function incoming(modules, name) {
    const defs = definitions(modules);
    const groups = new Map();
    for (const m of modules) {
        for (const r of functionRanges(m.text, name)) {
            const d = enclosing(defs, m.file, r.line);
            if (!d) continue;
            if (d.name.toLowerCase() === name.toLowerCase() && d.line === r.line) continue;           // its own header
            const key = `${d.file}\0${d.name}`;
            if (!groups.has(key)) groups.set(key, { from: d, ranges: [] });
            groups.get(key).ranges.push(r);
        }
    }
    return [...groups.values()];
}

/** Functions called from inside `def`, grouped by callee: [{to: def, ranges}]. Only callees defined in the modules are listed. */
function outgoing(modules, def) {
    const defs = definitions(modules);
    const m = modules.find(x => x.file === def.file);
    if (!m) return [];
    const lines = m.text.split(/\r?\n/);
    const body = lines.map((l, i) => (i > def.line && i <= def.endLine ? l : '')).join('\n');          // keep line numbers
    const names = [...new Set(defs.filter(d => d.kind !== 'main').map(d => d.name.toLowerCase()))];
    const groups = new Map();
    const seen = new Set(tokenize(body).filter(t => /^[A-Za-z_]/.test(t.s)).map(t => t.l));
    for (const n of names.filter(n => seen.has(n))) {
        const ranges = functionRanges(body, n);
        if (!ranges.length) continue;
        for (const to of defs.filter(d => d.kind !== 'main' && d.name.toLowerCase() === n)) groups.set(`${to.file}\0${to.name}`, { to, ranges });
    }
    return [...groups.values()];
}

module.exports = { definitions, enclosing, incoming, outgoing };

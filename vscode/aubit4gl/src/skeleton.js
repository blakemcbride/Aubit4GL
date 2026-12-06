'use strict';
/**
 * A declarations-only copy of a module: DATABASE and GLOBALS statements, module-level DEFINEs, and for every
 * function/main its header, its DEFINEs and its END - all statement bodies dropped. That compiles however broken
 * the code you are in the middle of typing is, and it is all the compiler needs to resolve `like table.*`.
 * (Reports are left out: a report needs FORMAT sections to be valid.)
 */
const { analyze } = require('./scope');

function skeletonOf(text) {
    const model = analyze(text);
    const lines = text.split(/\r?\n/);
    const keep = new Set();
    const take = (a, b) => { for (let i = a; i <= b && i < lines.length; i++) keep.add(i); };

    model.databaseLines.forEach(l => take(l, l));
    model.globalFiles.forEach(g => take(g.line, g.line));
    model.globalsBlocks.forEach(b => take(b.start, b.end));
    const out = [];
    const bodyOf = new Map();                                    // function index -> its define lines
    for (const r of model.defineRanges) {
        if (r.scope === 'module') take(r.start, r.end);
        else if (typeof r.scope === 'number') { if (!bodyOf.has(r.scope)) bodyOf.set(r.scope, []); bodyOf.get(r.scope).push(r); }
    }
    const header = new Map(), footer = new Map();
    model.functions.forEach((f, idx) => {
        if (f.kind === 'report') return;
        header.set(f.line, [f.line, f.kind === 'main' ? f.line : (f.headerEndLine ?? f.line)]);
        (bodyOf.get(idx) || []).forEach(r => take(r.start, r.end));
        footer.set(f.endLine, f.kind);
        take(f.line, f.kind === 'main' ? f.line : (f.headerEndLine ?? f.line));
    });
    // footers are generated, not copied: the original END line may be missing while you type (a function
    // still being typed has endLine = last line of the file, so it is closed there too)
    for (let i = 0; i < lines.length; i++) {
        if (keep.has(i)) out.push(lines[i]);
        if (footer.has(i)) out.push(`end ${footer.get(i)}`);
    }
    return out.join('\n') + '\n';
}

module.exports = { skeletonOf };

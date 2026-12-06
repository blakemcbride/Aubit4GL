'use strict';
/**
 * Semantic tokens for .4gl: what an identifier IS, resolved by scope, so themes can colour parameters, locals, module/global
 * variables, record fields, user functions and built-in functions differently (the TextMate grammar only knows keywords and
 * literals). No VS Code API.
 *
 * @returns {{line:number, col:number, length:number, type:string, modifiers:string[]}[]}  sorted by position
 */
const { analyze, variablesAt, tokenize } = require('./scope');
const BUILTINS = require('./builtins');
const BUILTIN_NAMES = require('./builtin-names.json');
const KEYWORDS = require('./keywords.json');
const KEYWORD_SET = new Set(Object.values(KEYWORDS).flat().map(k => k.toLowerCase()));

const TYPES = ['variable', 'parameter', 'function', 'property', 'type'];
const MODIFIERS = ['declaration', 'static', 'defaultLibrary'];

function semanticTokens(text, { functions = [], globals = [] } = {}) {
    const model = analyze(text);
    const toks = tokenize(text);
    const fnNames = new Set([...model.functions.filter(f => f.kind !== 'main').map(f => f.name.toLowerCase()), ...functions.map(f => f.name.toLowerCase())]);
    const builtin = new Set([...BUILTINS.map(b => b.name), ...BUILTIN_NAMES]);
    const defineLines = new Set();
    for (const r of model.defineRanges) for (let l = r.start; l <= r.end; l++) defineLines.add(l);
    const varsCache = new Map();
    const varsFor = line => {
        const f = model.functions.findIndex(x => line >= x.line && line <= x.endLine);
        if (!varsCache.has(f)) varsCache.set(f, variablesAt(model, line, globals));
        return varsCache.get(f);
    };
    const out = [];
    const push = (t, type, modifiers = []) => out.push({ line: t.line, col: t.col, length: t.s.length, type, modifiers });
    for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (!/^[A-Za-z_]/.test(t.s)) continue;
        const prev = toks[i - 1], next = toks[i + 1];
        const lc = t.l;
        if (prev && prev.s === '.') {                                       // a.b: b is a record member when a is a record variable
            const chain = [t];
            let j = i;
            while (toks[j - 1] && toks[j - 1].s === '.' && toks[j - 2] && /^[A-Za-z_]/.test(toks[j - 2].s)) { chain.unshift(toks[j - 2]); j -= 2; }
            const root = varsFor(t.line).find(v => v.name.toLowerCase() === chain[0].l);
            if (root && (root.fields || /record/i.test(root.type || ''))) push(t, 'property');
            continue;
        }
        const isCall = (prev && ['call', 'function', 'report'].includes(prev.l)) || (next && next.s === '(');
        if (isCall && fnNames.has(lc)) { push(t, 'function', prev && ['function', 'report'].includes(prev.l) ? ['declaration'] : []); continue; }
        if (isCall && builtin.has(lc) && !KEYWORD_SET.has(lc)) { push(t, 'function', ['defaultLibrary']); continue; }
        const v = varsFor(t.line).find(x => x.name.toLowerCase() === lc);
        if (v) {
            const decl = defineLines.has(t.line) && v.line === t.line && v.column === t.col;
            const mods = [];
            if (decl) mods.push('declaration');
            if (v.scope === 'module' || v.scope === 'global') mods.push('static');
            push(t, v.scope === 'parameter' ? 'parameter' : 'variable', mods);
        }
    }
    return out;
}

module.exports = { semanticTokens, TYPES, MODIFIERS };

'use strict';
/**
 * Scope analysis for .4gl source: which functions exist, which variables each can see, and the
 * fields of record variables. Token based and forgiving on purpose - it must work on code the compiler
 * rejects (you are in the middle of typing) and never throw.
 *
 * Model:
 *   { functions: [{name, kind, line, endLine, params:[Var], locals:[Var]}],   kind: function|report|main
 *     moduleVars: [Var],            DEFINEs outside any function
 *     globalsVars: [Var],           variables in a GLOBALS ... END GLOBALS block of this file
 *     globalFiles: [{file, line}] } GLOBALS "file" statements (the extension reads those files too)
 *   Var = { name, type, line, column, fields?: [Var] }      type is display text, e.g. "char(20)"
 *   fields is set for RECORD variables (and arrays of records) whose members are written out.
 */
const { blank } = require('./symbols');

const END_BLOCK = /^\s*end\s+(function|report|main)\b/i;
const HEADER = /^\s*(function|report)\s+([A-Za-z_][A-Za-z_0-9]*)/i;
const MAIN = /^\s*main\b/i;

function tokenize(text) {
    const toks = [];
    blank(text).split(/\r?\n/).forEach((ln, line) => {
        const re = /[A-Za-z_][A-Za-z_0-9]*|\d+(?:\.\d+)?|\S/g;
        let m;
        while ((m = re.exec(ln))) toks.push({ s: m[0], l: m[0].toLowerCase(), line, col: m.index });
    });
    return toks;
}

const isIdent = t => t && /^[A-Za-z_]/.test(t.s);

/** Parse a type starting at toks[i]. Returns {type, fields, next}. */
function parseType(toks, i) {
    const t = toks[i];
    if (!t) return { type: '', next: i };
    if (t.l === 'like') {                                   // like table.col / like table.* / like db@srv:owner.table.col
        let s = 'like', j = i + 1;
        if (isIdent(toks[j])) {
            s += ' ' + toks[j].s; j++;
            while (toks[j] && ['.', ':', '@'].includes(toks[j].s) && toks[j + 1] && (isIdent(toks[j + 1]) || toks[j + 1].s === '*')) {
                s += toks[j].s + toks[j + 1].s;
                const star = toks[j + 1].s === '*';
                j += 2;
                if (star) break;
            }
        }
        return { type: s, next: j };
    }
    if (t.l === 'record') {
        if (toks[i + 1] && toks[i + 1].l === 'like') {
            const r = parseType(toks, i + 1);
            return { type: 'record ' + r.type, next: r.next };
        }
        const fields = [];
        let j = i + 1;
        while (j < toks.length && !(toks[j].l === 'end' && toks[j + 1] && toks[j + 1].l === 'record')) {
            const item = parseDefineItem(toks, j);
            if (!item || item.next === j) break;
            fields.push(...item.vars);
            j = item.next;
            if (toks[j] && toks[j].s === ',') j++;
        }
        if (toks[j] && toks[j].l === 'end') j += 2;
        return { type: 'record', fields, next: j };
    }
    if (t.l === 'array' || (t.l === 'dynamic' && toks[i + 1] && toks[i + 1].l === 'array')) {
        let j = i + (t.l === 'dynamic' ? 2 : 1), dims = '';
        if (toks[j] && toks[j].l === 'with') j += 2;           // with dimension n
        while (toks[j] && toks[j].l !== 'of' && j < toks.length && toks[j].line - t.line < 6) { dims += toks[j].s; j++; }
        if (toks[j] && toks[j].l === 'of') j++;
        const el = parseType(toks, j);
        return { type: `array${dims && dims !== 'dimension' ? dims : ''} of ${el.type}`, fields: el.fields, next: el.next };
    }
    // base type: name [(n[,m])] [qualifier to qualifier [(n)]]
    let s = t.s, j = i + 1;
    if (toks[j] && toks[j].s === '(') {
        let inner = '';
        j++;
        while (toks[j] && toks[j].s !== ')' && toks[j].line - t.line < 3) { inner += toks[j].s; j++; }
        if (toks[j] && toks[j].s === ')') j++;
        s += `(${inner})`;
    }
    if ((t.l === 'datetime' || t.l === 'interval') && toks[j] && isIdent(toks[j])) {
        s += ' ' + toks[j].s; j++;
        if (toks[j] && toks[j].s === '(') { while (toks[j] && toks[j].s !== ')') { s += toks[j].s; j++; } s += ')'; j++; }
        if (toks[j] && toks[j].l === 'to' && isIdent(toks[j + 1])) {
            s += ' to ' + toks[j + 1].s; j += 2;
            if (toks[j] && toks[j].s === '(') { while (toks[j] && toks[j].s !== ')') { s += toks[j].s; j++; } s += ')'; j++; }
        }
    }
    return { type: s, next: j };
}

/** One `names type` item. Returns {vars, next}. */
function parseDefineItem(toks, i) {
    const names = [];
    let j = i;
    while (isIdent(toks[j]) && toks[j].l !== 'end') {
        names.push(toks[j]);
        if (toks[j + 1] && toks[j + 1].s === ',' && isIdent(toks[j + 2])) j += 2; else { j++; break; }
    }
    if (!names.length) return { vars: [], next: i + 1 };
    const ty = parseType(toks, j);
    const vars = names.map(n => ({ name: n.s, type: ty.type, line: n.line, column: n.col, fields: ty.fields }));
    return { vars, next: ty.next };
}

/** DEFINE a, b integer, c record ... end record ...   starting AT the define token. */
function parseDefine(toks, i) {
    const vars = [];
    let j = i + 1;
    for (;;) {
        const item = parseDefineItem(toks, j);
        if (item.next === j) break;
        vars.push(...item.vars);
        j = item.next;
        if (toks[j] && toks[j].s === ',' && isIdent(toks[j + 1])) { j++; continue; }
        break;
    }
    return { vars, next: Math.max(j, i + 1) };
}

function analyze(text) {
    const model = { functions: [], moduleVars: [], globalsVars: [], globalFiles: [], defineRanges: [], globalsBlocks: [], databaseLines: [] };
    try {
        const lines = blank(text).split(/\r?\n/);
        const orig = text.split(/\r?\n/);
        const toks = tokenize(text);
        let cur = null;
        // function boundaries, line based (statement-start keywords only)
        lines.forEach((ln, i) => {
            let m;
            if ((m = HEADER.exec(ln))) { cur = { name: m[2], kind: m[1].toLowerCase(), line: i, endLine: lines.length - 1, params: [], locals: [] }; model.functions.push(cur); }
            else if (MAIN.test(ln) && !/^\s*main\s+\w/.test(ln)) { cur = { name: 'main', kind: 'main', line: i, endLine: lines.length - 1, params: [], locals: [] }; model.functions.push(cur); }
            else if (END_BLOCK.test(ln) && cur) { cur.endLine = i; cur = null; }
            if ((m = /^\s*globals\s+"([^"]+)"/i.exec(orig[i] || ''))) model.globalFiles.push({ file: m[1], line: i });
            if (/^\s*database\b/i.test(ln)) model.databaseLines.push(i);
        });
        const funcAt = line => model.functions.find(f => line >= f.line && line <= f.endLine);

        // parameters: the identifiers inside the header's parentheses
        for (const f of model.functions) {
            if (f.kind === 'main') continue;
            let k = toks.findIndex(t => t.line === f.line && t.l === f.name.toLowerCase());
            if (k < 0 || !toks[k + 1] || toks[k + 1].s !== '(') continue;
            for (k += 2; toks[k] && toks[k].s !== ')'; k++) if (isIdent(toks[k])) f.params.push({ name: toks[k].s, type: '', line: toks[k].line, column: toks[k].col });
            f.headerEndLine = toks[k] ? toks[k].line : f.line;
        }

        let inGlobals = false, globalsStart = 0;
        for (let i = 0; i < toks.length; i++) {
            const t = toks[i];
            if (t.l === 'globals' && toks[i + 1] && toks[i + 1].l !== '"' && toks[i + 1].s !== '"' && !funcAt(t.line)) { inGlobals = true; globalsStart = t.line; continue; }
            if (t.l === 'end' && toks[i + 1] && toks[i + 1].l === 'globals') { inGlobals = false; model.globalsBlocks.push({ start: globalsStart, end: t.line }); i++; continue; }
            if (t.l !== 'define') continue;
            const d = parseDefine(toks, i);
            const f = inGlobals ? null : funcAt(t.line);
            model.defineRanges.push({ start: t.line, end: toks[Math.max(i, d.next - 1)].line, scope: inGlobals ? 'globals' : f ? model.functions.indexOf(f) : 'module' });
            (inGlobals ? model.globalsVars : f ? f.locals : model.moduleVars).push(...d.vars);
            i = d.next - 1;
        }
        // a parameter's type is whatever the function DEFINEs it as
        for (const f of model.functions) for (const p of f.params) {
            const def = f.locals.find(v => v.name.toLowerCase() === p.name.toLowerCase());
            if (def) { p.type = def.type; p.fields = def.fields; }
        }
    } catch (e) { /* analysis must never break the editor */ }
    return model;
}

/** Variables visible at a 0-based line: locals + params of the enclosing function, module vars, GLOBALS. */
function variablesAt(model, line, extraGlobals = []) {
    const f = model.functions.find(x => line >= x.line && line <= x.endLine);
    const out = [];
    const seen = new Set();
    const add = (v, scope) => { const k = v.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push({ ...v, scope }); } };
    // parameters first: the DEFINE of a parameter is only its type declaration
    if (f) { f.params.forEach(v => add(v, 'parameter')); f.locals.forEach(v => add(v, 'local')); }
    model.moduleVars.forEach(v => add(v, 'module'));
    model.globalsVars.forEach(v => add(v, 'global'));
    extraGlobals.forEach(v => add(v, 'global'));
    return out;
}

/** Resolve a dotted chain like ['rec','addr'] to the fields available after it. */
function fieldsOf(vars, chain) {
    let cands = vars;
    let v = null;
    for (const name of chain) {
        v = (cands || []).find(x => x.name.toLowerCase() === name.toLowerCase());
        if (!v) return null;
        cands = v.fields;
    }
    return v ? { variable: v, fields: v.fields || null } : null;
}

module.exports = { analyze, variablesAt, fieldsOf, parseDefine, tokenize };

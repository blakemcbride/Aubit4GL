'use strict';
/**
 * Find references and rename, with no dependency on the VS Code API.
 *
 * What is renameable: variables (parameter / local / module / GLOBALS), fields of RECORD variables, and
 * functions / reports. A variable is looked for only inside its scope (its function, or the file for module and
 * GLOBALS variables, skipping functions that declare a variable of the same name). A record field is
 * recognised by its whole chain (`cust.addr.city`, `arr[i].city`), so another record's field of the same name is
 * left alone. A function is looked for in every file by its callers (`call f`, `f(`, `start report f` ...).
 *
 * A variable declared in a GLOBALS file comes back with `external: {file, target, decl}`: the caller searches that
 * file and every module that includes it, using variableRanges().
 *
 * Limits: SQL column names that equal a variable name are left alone only when the schema is known; fields whose type comes from `like table.*` have no declaration to rename, so they are not renameable.
 *
 * A range is {line, col, length}, 0-based.
 */
const { analyze: analyzeText, variablesAt, fieldsOf, tokenize } = require('./scope');
const { mergeResolved, resolveGlobals } = require('./resolve');
const { symbolAt, inLiteralOrComment, chainStart } = require('./intellisense');
const { sqlTablesAt } = require('./sqlcontext');
const KEYWORDS = require('./keywords.json');

const lc = s => s.toLowerCase();
const isIdent = t => t && /^[A-Za-z_]/.test(t.s);
const IDENT = /^[A-Za-z_][A-Za-z_0-9]*$/;
const RESERVED = new Set([...Object.values(KEYWORDS).flat()].map(lc));

/** For each identifier token, the dotted chain that ends at it: a.b[3].c -> [a, b, c]. */
function chains(toks) {
    return toks.map((t, i) => {
        if (!isIdent(t)) return null;
        const chain = [t];
        let j = i;
        for (;;) {
            let p = j - 1;
            if (!toks[p] || toks[p].s !== '.') break;
            let q = p - 1;
            if (toks[q] && toks[q].s === ']') {                              // skip a subscript
                let depth = 0;
                for (; q >= 0; q--) { if (toks[q].s === ']') depth++; else if (toks[q].s === '[' && --depth === 0) break; }
                q--;
            }
            if (!isIdent(toks[q])) break;
            chain.unshift(toks[q]);
            j = q;
        }
        return chain;
    });
}

const range = t => ({ line: t.line, col: t.col, length: t.s.length });

/** Functions/reports that declare a variable of this name, so that a module or GLOBALS variable is shadowed there. */
function shadowing(model, name) {
    return model.functions.filter(f => [...f.params, ...f.locals].some(v => lc(v.name) === lc(name)));
}

/**
 * Occurrences of a module-level / GLOBALS variable (`target` = [name] or [name, field, ...]) in one text:
 * everywhere except in functions that declare a variable of the same name.
 */
function variableRanges(text, target, { schema = null } = {}) {
    const model = analyzeText(text);
    const toks = tokenize(text);
    const ch = chains(toks);
    const names = target.map(lc);
    const shadow = shadowing(model, names[0]);
    const out = [];
    toks.forEach((t, i) => {
        const c = ch[i];
        if (!c || c.length !== names.length || !c.every((x, k) => lc(x.s) === names[k])) return;
        const f = model.functions.find(x => t.line >= x.line && t.line <= x.endLine);
        if (f && shadow.includes(f)) return;
        if (schema && c.length === 1 && columnInStatement(text, t, schema)) return;
        out.push(range(t));
    });
    return out;
}

/** Identifier at the cursor and the dotted chain up to it. */
function chainAt(text, line, col) {
    const ln = text.split(/\r?\n/)[line] || '';
    const s = chainStart(ln, col);
    let e = col;
    while (e < ln.length && /\w/.test(ln[e])) e++;
    const word = /\w+$/.exec(ln.slice(0, e));
    if (!word) return null;
    const raw = ln.slice(s, e).replace(/\[[^\]]*\]/g, '').split('.').filter(Boolean);
    const upTo = ln.slice(s, col).replace(/\[[^\]]*\]/g, '').split('.').length;
    return { parts: raw.slice(0, Math.max(1, Math.min(upTo, raw.length))), start: e - word[0].length, end: e };
}

/** Calls and definitions of a function or report in one text. */
function functionRanges(text, name) {
    const toks = tokenize(text);
    const out = [];
    toks.forEach((t, i) => {
        if (lc(t.s) !== lc(name) || !isIdent(t)) return;
        const prev = toks[i - 1], next = toks[i + 1];
        if (prev && prev.s === '.') return;
        if ((prev && ['call', 'function', 'report', 'to'].includes(prev.l)) || (next && next.s === '(')) {
            if (prev && prev.l === 'to' && !(toks[i - 2] && toks[i - 2].l === 'report')) return;
            out.push(range(t));
        }
    });
    return out;
}

/**
 * @returns null, or { name, kind: 'variable'|'field'|'function', ranges, renameable, reason?, at: range of the word under the cursor }
 *          for kind 'function' `ranges` covers this text only; the caller adds the other files with functionRanges().
 */
function referencesAt(text, line, col, { functions = [], globals = [], resolved = null, schema = null } = {}) {
    if (inLiteralOrComment(text, line, col)) return null;
    const sym = symbolAt(text, line, col, { functions, globals, resolved, schema });
    const where = chainAt(text, line, col);
    if (!sym || !where) return null;
    const at = { line, col: where.start, length: where.end - where.start };

    if (sym.kind === 'function') {
        if (!functions.concat(analyzeText(text).functions).some(f => lc(f.name) === lc(sym.name))) return null;
        return { name: sym.name, kind: 'function', ranges: functionRanges(text, sym.name), renameable: true, at };
    }
    if (sym.kind !== 'variable' && sym.kind !== 'field') return null;

    const model = mergeResolved(analyzeText(text), resolved);
    const vars = variablesAt(model, line, resolveGlobals(globals, resolved));
    const toks = tokenize(text);
    const ch = chains(toks);
    const lineFn = model.functions.find(f => line >= f.line && line <= f.endLine);
    const varName = where.parts[0];
    const root = vars.find(v => lc(v.name) === lc(varName));
    if (!root) return null;

    // the part of the file where this variable is the one meant
    const inScope = tokLine => {
        const f = model.functions.find(x => tokLine >= x.line && tokLine <= x.endLine);
        if (root.scope === 'parameter' || root.scope === 'local') return !!lineFn && f === lineFn;
        return !(f && shadowing(model, root.name).includes(f));              // module / GLOBALS: everywhere not shadowed
    };

    const target = where.parts.map(lc);                                      // [rec] or [rec, field, ...]
    const ranges = [];
    toks.forEach((t, i) => {
        const c = ch[i];
        if (!c || c.length !== target.length || !inScope(t.line)) return;
        if (!c.every((x, k) => lc(x.s) === target[k])) return;
        if (schema && c.length === 1 && columnInStatement(text, t, schema)) return;     // `select name from t`: a column
        ranges.push(range(t));
    });

    // the declaration of a record field is a bare token inside RECORD ... END RECORD
    let declared = true;
    if (sym.kind === 'field') {
        declared = !!(sym.line !== undefined && sym.column !== undefined && root.resolved !== true && !/\blike\b/i.test(root.type || ''));
        if (declared && !root.file && !ranges.some(r => r.line === sym.line && r.col === sym.column)) ranges.push({ line: sym.line, col: sym.column, length: sym.name.length });
    }
    ranges.sort((a, b) => a.line - b.line || a.col - b.col);

    let renameable = true, reason, external = null;
    if (root.file) {
        // declared in a GLOBALS file: the caller extends the search to that file and every module that includes it
        external = { file: root.file, target: where.parts, decl: sym.kind === 'field' && declared ? { line: sym.line, col: sym.column, length: sym.name.length } : null };
        if (sym.kind === 'field' && !external.decl) { renameable = false; reason = 'the field comes from a LIKE clause (a database column)'; }
    }
    else if (sym.kind === 'field' && !declared) { renameable = false; reason = 'the field comes from a LIKE clause (a database column)'; }
    return { name: sym.name, kind: sym.kind, ranges, renameable, reason, at, external };
}

function columnInStatement(text, tok, schema) {
    const stmt = sqlTablesAt(text, tok.line, tok.col);
    if (!stmt) return false;
    return stmt.some(r => { const t = schema.tables && schema.tables.get(lc(r.name)); return t && t.columns.some(c => lc(c.name) === lc(tok.s)); });
}

/** Is `newName` acceptable as an identifier? Returns an error message or null. */
function checkNewName(newName) {
    if (!IDENT.test(newName)) return `"${newName}" is not a valid 4GL identifier`;
    if (RESERVED.has(lc(newName))) return `"${newName}" is a reserved word`;
    return null;
}

module.exports = { referencesAt, variableRanges, functionRanges, checkNewName, chainAt };

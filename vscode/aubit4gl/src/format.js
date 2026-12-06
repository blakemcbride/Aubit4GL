'use strict';
/**
 * Re-indent 4GL by block structure (it changes leading whitespace only, and trailing blanks). No VS Code API.
 *
 *   - bodies of FUNCTION/REPORT/MAIN/IF/FOR/FOREACH/WHILE/CASE/MENU/INPUT/CONSTRUCT/DISPLAY ARRAY/RECORD/GLOBALS are indented one level
 *     (the block structure comes from folding.js, so unclosed INPUT/PROMPT blocks are handled);
 *   - ELSE/ELIF sit at the level of their IF; WHEN/OTHERWISE one level in from CASE; the statements under a WHEN, a menu COMMAND, or an
 *     input BEFORE/AFTER/ON block are one level further in;
 *   - a continuation line (the previous line ends with , ( or an operator, or it starts with FROM/WHERE/AND/OR/INTO/...) keeps its indent
 *     RELATIVE to the line before it;
 *   - text inside {block comments}, CODE ... ENDCODE and multi-line strings is left alone.
 */
const { foldingRanges } = require('./folding');
const { blank } = require('./symbols');
const { analyze } = require('./scope');

const MID = /^\s*(else|elif)\b/i;
const CONTROL = /^\s*(when|otherwise|command|before|after|on\s+(?:key|action|idle|timer|change|append|insert|delete|row|expand|collapse)|on)\b/i;
const CONTINUES_NEXT = /(,|\(|\+|-|\*|\/|=|\|\||\band|\bor|\bnot)\s*$/i;
const STARTS_CONTINUATION = /^\s*(from|where|and|or|into|set|values|order|group|having|union|join|left|right|inner|outer|using|then|returning|,|\)|\+|\|\|)/i;

/** The block kind of an opener line, for the extra indent of what is under WHEN / COMMAND / BEFORE ... */
function kindOf(line) {
    if (/^\s*case\b/i.test(line)) return 'case';
    if (/^\s*menu\b/i.test(line)) return 'menu';
    if (/^\s*(?:input|construct|display\s+array|prompt|dialog)\b/i.test(line)) return 'input';
    return null;
}

function formatIndent(text, { tabSize = 2, insertSpaces = true } = {}) {
    const unit = insertSpaces ? ' '.repeat(tabSize) : '\t';
    const eol = /\r\n/.test(text) ? '\r\n' : '\n';
    const orig = text.split(/\r?\n/);
    const lines = blank(text).split(/\r?\n/);
    const ranges = foldingRanges(text).filter(r => r.kind !== 'comment');
    const rawRanges = foldingRanges(text).filter(r => r.kind === 'comment');
    const locked = new Set();                                   // lines left untouched
    for (const r of rawRanges) for (let l = r.start; l <= r.end; l++) locked.add(l);
    let inCode = false;
    orig.forEach((ln, i) => { if (/^\s*code\b/i.test(ln)) inCode = true; if (inCode) locked.add(i); if (/^\s*endcode\b/i.test(ln)) inCode = false; });
    // a string that continues over several lines: odd number of quotes outside comments
    orig.forEach((ln, i) => { if ((ln.replace(/\\"/g, '').match(/"/g) || []).length % 2 === 1 && !/^\s*[#]/.test(ln)) { locked.add(i); if (i + 1 < orig.length) locked.add(i + 1); } });

    const kinds = ranges.map(r => kindOf(lines[r.start]));
    const out = [];
    let prevNew = null, prevOrig = null, prevCode = '';
    for (let i = 0; i < orig.length; i++) {
        const raw = orig[i];
        if (raw.trim() === '') { out.push(''); continue; }
        if (locked.has(i)) { out.push(raw.replace(/[ \t]+$/, '')); prevNew = null; continue; }
        let depth = 0;
        ranges.forEach((r, k) => {
            if (r.start < i && i < r.end) {
                depth++;
                if (kinds[k] && !CONTROL.test(lines[i]) && !MID.test(lines[i]) && !/^\s*end\b/i.test(lines[i])) depth++;      // under WHEN / COMMAND / BEFORE ...
            }
        });
        if (MID.test(lines[i])) depth = Math.max(0, depth - 1);
        // WHEN / OTHERWISE / COMMAND / BEFORE... belong one level in from their CASE/MENU/INPUT; the loop above already counted that one
        const continuation = prevNew !== null && (CONTINUES_NEXT.test(prevCode) || STARTS_CONTINUATION.test(lines[i]));
        const origIndent = (/^[ \t]*/.exec(raw)[0]).replace(/\t/g, ' '.repeat(tabSize)).length;
        let indent;
        if (continuation) {
            indent = prevNew.indent + Math.max(0, origIndent - prevOrig);
            out.push(((insertSpaces ? ' '.repeat(indent) : unit.repeat(Math.floor(indent / tabSize)) + ' '.repeat(indent % tabSize)) + raw.trim()).replace(/[ \t]+$/, ''));
            prevNew = { indent }; prevOrig = origIndent; prevCode = lines[i].trim();
            continue;
        }
        indent = depth * tabSize;
        out.push((unit.repeat(depth) + raw.trim()).replace(/[ \t]+$/, ''));
        prevNew = { indent }; prevOrig = origIndent; prevCode = lines[i].trim();
    }
    return out.join(eol);
}

// ---- optional passes -------------------------------------------------------------------------------------------------------------
const CASED = new Set(['if', 'then', 'else', 'elif', 'end', 'for', 'foreach', 'while', 'case', 'when', 'otherwise', 'call', 'let', 'display', 'define', 'function',
    'main', 'return', 'returning', 'report', 'input', 'construct', 'prompt', 'menu', 'command', 'exit', 'continue', 'goto', 'whenever', 'initialize', 'globals',
    'record', 'array', 'of', 'like']);

/**
 * Upper- or lower-case the core statement keywords (outside strings, comments and CODE blocks). A word that the module also uses as a
 * variable or function name is left alone, so `define report char(20)`-style names are never touched.
 */
function caseKeywords(text, mode) {
    if (mode !== 'upper' && mode !== 'lower') return text;
    const model = analyze(text);
    const names = new Set();
    const addVar = v => { names.add(v.name.toLowerCase()); for (const m of v.fields || []) addVar(m); };      // record members count too
    for (const f of model.functions) { if (f.kind !== 'main') names.add(f.name.toLowerCase()); for (const v of [...f.params, ...f.locals]) addVar(v); }
    for (const v of [...model.moduleVars, ...model.globalsVars]) addVar(v);
    const orig = text.split(/\r?\n/), blanked = blank(text).split(/\r?\n/);
    let inCode = false;
    const out = orig.map((ln, i) => {
        if (/^\s*code\b/i.test(ln)) inCode = true;
        const locked = inCode;
        if (/^\s*endcode\b/i.test(ln)) inCode = false;
        if (locked) return ln;
        return blanked[i].replace(/[A-Za-z_]\w*/g, (w, idx) => {
            const k = w.toLowerCase();
            if (!CASED.has(k) || names.has(k)) return w;
            if (idx > 0 && blanked[i][idx - 1] === '.') return w;                          // a record member
            return mode === 'upper' ? w.toUpperCase() : k;
        }).split('').map((ch, k) => (blanked[i][k] === ' ' && orig[i][k] !== ' ' ? orig[i][k] : ch)).join('');   // put back what blank() erased (strings, comments)
    });
    return out.join(/\r\n/.test(text) ? '\r\n' : '\n');
}

/** Line up the types of consecutive one-variable DEFINE lines: `define a integer` / `define long_name char(10)`. */
function alignDefines(text) {
    const eol = /\r\n/.test(text) ? '\r\n' : '\n';
    const lines = text.split(/\r?\n/);
    const single = ln => /^(\s*define\s+)([A-Za-z_]\w*)\s+([A-Za-z].*)$/i.exec(ln.replace(/\s+$/, '')) && !/^\s*define\s+\w+\s*,/i.test(ln) && !/\brecord\s*$/i.test(ln);
    for (let i = 0; i < lines.length; i++) {
        if (!single(lines[i])) continue;
        let j = i;
        while (j + 1 < lines.length && single(lines[j + 1])) j++;
        if (j > i) {
            const parts = [];
            for (let k = i; k <= j; k++) parts.push(/^(\s*define\s+)([A-Za-z_]\w*)\s+(.*?)\s*$/i.exec(lines[k]));
            const width = Math.max(...parts.map(m => m[2].length));
            for (let k = i; k <= j; k++) lines[k] = parts[k - i][1] + parts[k - i][2].padEnd(width) + ' ' + parts[k - i][3];
        }
        i = j;
    }
    return lines.join(eol);
}

/** Indentation always; optionally keyword case ('preserve' | 'upper' | 'lower') and DEFINE alignment. */
function formatText(text, opts = {}) {
    let out = formatIndent(text, opts);
    if (opts.alignDefine) out = alignDefines(out);
    return caseKeywords(out, opts.keywordCase);
}

module.exports = { formatText, caseKeywords, alignDefines };

'use strict';
/**
 * Quick fixes, with no dependency on the VS Code API. Each fix is {title, edits:[{line, col?, endLine?, endCol?, text}]}
 * with 0-based positions: an edit without end positions inserts `text` at the start of `line` (col 0, or `col`);
 * an edit with end positions replaces that range.
 *
 *   - "'x' does not represent a defined variable"  -> define it (type guessed from the assignment on that line)
 *   - fgllint VARNOTUSED / VARASSNOTUSED / PARAMNOTUSED on a one-variable DEFINE line -> remove the unused variable
 *   - a fgllint finding on an executable statement -> LINT EXPECT <code> on the line before (it covers the NEXT statement only; verified
 *     in docs/fgllint_codes.txt). LINT IGNORE is NOT offered: it is global state that stays on for the rest of the run and also hides
 *     the same code in functions BEFORE it. A finding on a DEFINE line cannot take a statement; those get the settings fix instead.
 *   - fgllint FUNCNOTDEF (a call of a function nobody defines) -> a stub function at the end of the module: parameters named after the
 *     call's arguments (typed like those variables when they are variables in scope), and RETURN of the CALL ... RETURNING variables
 *   - any fgllint finding -> {command: 'aubit4gl.lintRuleOff'}: hide that code in the aubit4gl.lintRules setting
 */
const { analyze, variablesAt } = require('./scope');
const { blank } = require('./symbols');

const indentOf = s => (/^\s*/.exec(s) || [''])[0];

/** Guess a 4GL type from the right-hand side of `let x = <expr>` on the given line. */
function guessType(lineText, name) {
    const m = new RegExp('^\\s*let\\s+' + name + '\\s*=\\s*(.*)$', 'i').exec(lineText);
    if (!m) return 'integer';
    const e = m[1].trim();
    let s;
    if ((s = /^"((?:[^"\\]|\\.)*)"\s*$/.exec(e))) return `char(${Math.max(1, Math.min(s[1].length, 255))})`;
    if (/^-?\d+\s*$/.test(e)) return 'integer';
    if (/^-?\d*\.\d+\s*$/.test(e)) return 'decimal(16,2)';
    if (/^today\b/i.test(e)) return 'date';
    if (/^current\b/i.test(e)) return 'datetime year to second';
    if (/^(true|false)\s*$/i.test(e)) return 'smallint';
    return 'integer';
}

/** Where a new DEFINE goes in the function/main containing `line`, and its indentation. */
function defineSite(text, line) {
    const model = analyze(text);
    const lines = text.split(/\r?\n/);
    const fi = model.functions.findIndex(f => line >= f.line && line <= f.endLine);
    if (fi < 0) return null;
    const f = model.functions[fi];
    const mine = model.defineRanges.filter(r => r.scope === fi);
    if (mine.length) {
        const last = mine[mine.length - 1];
        return { line: last.end + 1, indent: indentOf(lines[last.start]) };
    }
    const headerEnd = f.headerEndLine !== undefined ? f.headerEndLine : f.line;
    const bodyIndent = indentOf(lines[headerEnd + 1] || '') || '  ';
    return { line: headerEnd + 1, indent: bodyIndent };
}

function defineFixes(text, diag) {
    const m = /'([A-Za-z_]\w*)' does not represent a defined variable/.exec(diag.message || '');
    if (!m) return [];
    const name = m[1];
    const lines = text.split(/\r?\n/);
    const site = defineSite(text, diag.line);
    if (!site) return [];
    const guess = guessType(lines[diag.line] || '', name);
    const types = [guess, ...['integer', 'char(20)', 'decimal(16,2)', 'date', 'smallint'].filter(t => t !== guess)];
    return types.slice(0, 4).map((t, i) => ({
        title: i === 0 ? `Define '${name}' as ${t}` : `Define '${name}' as ${t}`,
        preferred: i === 0,
        edits: [{ line: site.line, col: 0, text: `${site.indent}define ${name} ${t}\n` }],
    }));
}

/** The unused variable's name from fgllint's message "... (name)". */
const nameFromMessage = msg => { const m = /\(([A-Za-z_]\w*)\)\s*$/.exec(msg || ''); return m ? m[1] : null; };

function removeUnusedFixes(text, diag) {
    if (!['VARNOTUSED', 'VARASSNOTUSED', 'PARAMNOTUSED'].includes(diag.code)) return [];
    const name = nameFromMessage(diag.message);
    if (!name) return [];
    const lines = text.split(/\r?\n/);
    // the DEFINE line: the reported line, or the nearest DEFINE above it that declares the name on its own
    for (let l = Math.min(diag.line, lines.length - 1); l >= Math.max(0, diag.line - 1); l--) {
        const m = new RegExp('^\\s*define\\s+' + name + '\\s+[^,]+$', 'i').exec(blank(lines[l]));
        if (m) return [{ title: `Remove unused variable '${name}'`, edits: [{ line: l, col: 0, endLine: l + 1, endCol: 0, text: '' }] }];
    }
    return [];
}

function lintExpectFixes(text, diag) {
    if (diag.source !== 'fgllint' || !diag.code) return [];
    const model = analyze(text);
    const lines = text.split(/\r?\n/);
    const f = model.functions.find(x => diag.line >= x.line && diag.line <= x.endLine);
    if (!f) return [];
    const inDefine = model.defineRanges.some(r => diag.line >= r.start && diag.line <= r.end);
    const isHeaderOrEnd = diag.line === f.line || diag.line === f.endLine || (f.headerEndLine !== undefined && diag.line <= f.headerEndLine);
    if (inDefine || isHeaderOrEnd) return [];                                   // no statement can go there
    if (/^\s*lint\s+expect\b/i.test(lines[diag.line - 1] || '') && new RegExp('\\b' + diag.code + '\\b', 'i').test(lines[diag.line - 1])) return [];
    const indent = indentOf(lines[diag.line]);
    return [{ title: `Expect ${diag.code} on this statement (LINT EXPECT)`, edits: [{ line: diag.line, col: 0, text: `${indent}lint expect ${diag.code}\n` }] }];
}

function stubFixes(text, diag) {
    if (diag.source !== 'fgllint' || diag.code !== 'FUNCNOTDEF') return [];
    const name = nameFromMessage(diag.message);
    if (!name) return [];
    const lines = text.split(/\r?\n/);
    const ln = blank(lines[diag.line] || '');
    const m = new RegExp('\\b' + name + '\\s*\\(([^)]*)\\)(?:\\s+returning\\s+([\\w\\s,.]+))?', 'i').exec(ln);
    if (!m) return [];
    const model = analyze(text);
    const vars = new Map(variablesAt(model, diag.line).map(v => [v.name.toLowerCase(), v]));
    const args = m[1].split(',').map(a => a.trim()).filter(Boolean);
    const used = new Set();
    const params = args.map((a, i) => {
        let p = /^[A-Za-z_]\w*$/.test(a) ? a : `p${i + 1}`;
        if (used.has(p.toLowerCase())) p = `p${i + 1}`;
        used.add(p.toLowerCase());
        const v = /^[A-Za-z_]\w*$/.test(a) ? vars.get(a.toLowerCase()) : null;
        return { name: p, type: v && v.type && !/\brecord\b|\barray\b/i.test(v.type) ? v.type : 'integer' };
    });
    const rets = (m[2] || '').split(',').map(r => r.trim()).filter(r => /^[A-Za-z_]\w*$/.test(r));
    const body = [`function ${name}(${params.map(p => p.name).join(', ')})`, ...params.map(p => `  define ${p.name} ${p.type}`)];
    for (const r of rets) { const v = vars.get(r.toLowerCase()); if (!params.some(p => p.name.toLowerCase() === r.toLowerCase())) body.push(`  define ${r} ${v && v.type && !/\brecord\b|\barray\b/i.test(v.type) ? v.type : 'integer'}`); }
    body.push('  # TODO: implement');
    if (rets.length) body.push(`  return ${rets.join(', ')}`);
    body.push('end function');
    const at = lines.length - (lines[lines.length - 1] === '' ? 1 : 0);
    return [{ title: `Create function stub '${name}'`, edits: [{ line: at, col: 0, text: `\n${body.join('\n')}\n` }] }];
}

/** Hide a lint code everywhere: a settings change, so the fix is a command, not an edit. */
function lintRuleOffFixes(diag) {
    if (diag.source !== 'fgllint' || !diag.code) return [];
    return [{ title: `Hide ${diag.code} findings (aubit4gl.lintRules)`, command: 'aubit4gl.lintRuleOff', args: [diag.code], edits: [] }];
}

/**
 * @param {string} text
 * @param {{line:number, message:string, code?:string, source?:string}[]} diagnostics  those at the cursor/selection
 */
function quickFixes(text, diagnostics) {
    const out = [];
    for (const d of diagnostics) {
        out.push(...defineFixes(text, d), ...removeUnusedFixes(text, d), ...stubFixes(text, d), ...lintExpectFixes(text, d), ...lintRuleOffFixes(d));
    }
    return out;
}

module.exports = { quickFixes, guessType, defineSite };

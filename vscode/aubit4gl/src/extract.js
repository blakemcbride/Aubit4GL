'use strict';
/**
 * Extract the selected lines of a function into a new function. No VS Code API.
 *
 *   - local variables and parameters the selection reads become parameters of the new function (with the same declared type);
 *   - local variables the selection assigns (LET x = ..., INTO x) are returned and received with CALL ... RETURNING;
 *   - module and GLOBALS variables stay as they are (the new function sees them too).
 * Refused (with a reason): selections containing RETURN / EXIT PROGRAM / GOTO / LABEL, a selection that is not whole statements
 * inside one function, record or array variables (a 4GL function cannot take them whole), and a name already in use.
 */
const { analyze, variablesAt, tokenize } = require('./scope');
const { checkNewName } = require('./references');

const lc = s => s.toLowerCase();

/** Identifiers read or assigned in the text, with whether each is assigned. */
function usage(text) {
    const toks = tokenize(text);
    const used = new Map();                                    // lowercase name -> {name, assigned}
    for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (!/^[A-Za-z_]/.test(t.s)) continue;
        if (toks[i - 1] && toks[i - 1].s === '.') continue;    // a field: the record is the variable
        const key = lc(t.s);
        const e = used.get(key) || { name: t.s, assigned: false };
        if (toks[i - 1] && toks[i - 1].l === 'let') e.assigned = true;
        // INTO a, b, c  (until FROM / a keyword that ends the list)
        for (let k = i - 1; k >= 0 && i - k < 40; k--) {
            if (toks[k].l === 'into') { e.assigned = true; break; }
            if (!/^[A-Za-z_]/.test(toks[k].s) && toks[k].s !== ',' && toks[k].s !== '.') break;
            if (toks[k].l === 'from' || toks[k].l === 'select' || toks[k].l === 'where') break;
        }
        used.set(key, e);
    }
    return used;
}

/**
 * @param {string} text
 * @param {number} startLine  first selected line (0-based)
 * @param {number} endLine    last selected line (0-based, inclusive)
 * @param {string} name       new function name
 * @returns {{error:string}|{edits:{line:number, endLine?:number, text:string}[], call:string, params:string[], returns:string[]}}
 */
function extractFunction(text, startLine, endLine, name) {
    const lines = text.split(/\r?\n/);
    const bad = checkNewName(name);
    if (bad) return { error: bad };
    const model = analyze(text);
    if (model.functions.some(f => lc(f.name) === lc(name))) return { error: `A function called ${name} already exists in this module.` };
    const fn = model.functions.find(f => startLine >= f.line && endLine <= f.endLine);
    if (!fn || fn.kind === 'report') return { error: 'Select whole statements inside a function or MAIN.' };
    if (startLine <= fn.line || endLine >= fn.endLine) return { error: 'Select statements in the body, not the function header or its END.' };
    const bodyStart = Math.max(...model.defineRanges.filter(r => model.functions[r.scope] === fn).map(r => r.end), fn.headerEndLine !== undefined ? fn.headerEndLine : fn.line);
    if (startLine <= bodyStart) return { error: 'The selection includes DEFINE statements or the header: select only executable statements.' };
    const body = lines.slice(startLine, endLine + 1);
    const joined = body.join('\n');
    if (/^\s*(return|goto|label|exit\s+program|continue\s+(?:for|while|foreach)|exit\s+(?:for|while|foreach))\b/im.test(joined.replace(/#.*$/gm, ''))) {
        // an EXIT/CONTINUE is only a problem when its loop is outside the selection; be conservative
        return { error: 'The selection contains RETURN, GOTO, LABEL, EXIT or CONTINUE, which would change meaning inside a new function.' };
    }
    const visible = variablesAt(model, startLine);
    const vars = new Map(visible.map(v => [lc(v.name), v]));
    const params = [], returns = [];
    for (const [key, u] of usage(joined)) {
        const v = vars.get(key);
        if (!v || (v.scope !== 'local' && v.scope !== 'parameter')) continue;
        if (/\brecord\b|\barray\b/i.test(v.type || '') || v.fields) return { error: `The selection uses the ${/array/i.test(v.type || '') ? 'array' : 'record'} ${v.name}; a 4GL function cannot take it as a parameter. Extract manually.` };
        params.push(v);
        if (u.assigned) returns.push(v);
    }
    const indent = (/^\s*/.exec(lines[startLine]) || [''])[0];
    const args = params.map(v => v.name).join(', ');
    const call = `${indent}call ${name}(${args})${returns.length ? ' returning ' + returns.map(v => v.name).join(', ') : ''}`;
    const unit = (/^\s*/.exec(lines[fn.line + 1] || '') || [''])[0] || '  ';
    const defs = params.map(v => `${unit}define ${v.name} ${v.type || 'integer'}`);
    const newFn = ['', `function ${name}(${args})`, ...defs, ...body.map(l => (l.trim() ? unit + l.slice(indent.length > l.length ? 0 : Math.min(indent.length, (/^\s*/.exec(l) || [''])[0].length)) : l)),
        ...(returns.length ? [`${unit}return ${returns.map(v => v.name).join(', ')}`] : []), 'end function'];
    return {
        edits: [
            { line: startLine, endLine: endLine + 1, text: call + '\n' },
            { line: fn.endLine + 1, text: newFn.join('\n') + '\n' },
        ],
        call, params: params.map(v => v.name), returns: returns.map(v => v.name),
    };
}

module.exports = { extractFunction };

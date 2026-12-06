'use strict';
/**
 * Parse the Aubit compiler's diagnostics (4glpc / fcompile).
 *
 * The compiler writes <module>.err: the source echoed, then
 *     |_____^
 *     | Error at line 9, character 7
 *     | 'undefined_var' does not represent a defined variable (undefined_var)
 * and on stdout, for non-fatal problems:
 *     Warning : Possible use of non-integer datatype with 'SPACES' @ line 219
 * The reported line is where the parser noticed the problem, which can be a line or two after
 * the real cause, so diagnostics are best-effort markers, not exact spans.
 */

/** @returns {{line:number, column:number, severity:'error'|'warning', message:string}[]} 0-based line/column */
function parseCompilerOutput(text) {
    const out = [];
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const m = /^\|\s*Error at line (\d+), character (\d+)/.exec(lines[i]);
        if (m) {
            const msg = [];
            for (let j = i + 1; j < lines.length && /^\|/.test(lines[j]) && !/^\|\s*Error at line/.test(lines[j]); j++) msg.push(lines[j].replace(/^\|\s?/, '').trim());
            out.push({ line: +m[1] - 1, column: Math.max(0, +m[2] - 1), severity: 'error', message: msg.filter(Boolean).join(' ') || 'syntax error' });
            continue;
        }
        const w = /^Warning\s*:\s*(.*?)\s*@\s*line\s*(\d+)/i.exec(lines[i]);
        if (w) out.push({ line: +w[2] - 1, column: 0, severity: 'warning', message: w[1] });
    }
    return out;
}

/**
 * The compiler reports "undefined variable" (and similar late-checked) errors at the END of the module, so
 * the line it gives is past the real cause. Move such diagnostics to the first use of the name inside the
 * enclosing MAIN/FUNCTION/REPORT. Other diagnostics are left alone.
 * @param diags result of parseCompilerOutput
 * @param text  the source that was compiled
 */
function refineLines(diags, text) {
    const lines = text.split(/\r?\n/);
    return diags.map(d => {
        const m = /'([A-Za-z_][A-Za-z_0-9]*)' does not represent a defined variable/.exec(d.message);
        if (!m) return d;
        const from = Math.min(d.line, lines.length - 1);
        let header = 0;
        for (let i = from; i >= 0; i--) if (/^\s*(main|function|report)\b/i.test(lines[i])) { header = i; break; }
        const word = new RegExp('\\b' + m[1] + '\\b', 'i');
        for (let i = header; i < lines.length; i++) {
            const code = lines[i].replace(/#.*$|--.*$/, '');
            if (word.test(code)) { const col = code.search(word); return { ...d, line: i, column: Math.max(0, col) }; }
        }
        return d;
    });
}

/**
 * Compiler failures that carry no "Error at line" (cannot open a GLOBALS file, ...). Returns a diagnostic on
 * the line that names the missing file when it can find one, else on line 0.
 */
function fallbackDiagnostic(output, text) {
    const candidates = output.split(/\r?\n/).map(l => l.trim()).filter(l => /^(error|unable|cannot|couldn)/i.test(l));
    // the most specific line is the one naming the globals file; otherwise the last one (earlier ones are usually causes)
    const first = candidates.find(l => /globals/i.test(l)) || candidates[candidates.length - 1];
    if (!first) return null;
    const lines = text.split(/\r?\n/);
    const base = (/([\w.\-]+)\.(?:glb|4gl)\b/.exec(first) || [])[1];
    let line = 0;
    if (base) {
        const i = lines.findIndex(l => /^\s*globals\b/i.test(l) && l.includes(base));
        if (i >= 0) line = i;
    }
    return { line, column: 0, severity: 'error', message: first.replace(/^Error:\s*/i, '') };
}

module.exports = { parseCompilerOutput, refineLines, fallbackDiagnostic };

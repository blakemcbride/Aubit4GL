'use strict';
/**
 * Folding ranges for .4gl: FUNCTION/REPORT/MAIN bodies, IF/FOR/FOREACH/WHILE/CASE/MENU/INPUT/CONSTRUCT/DISPLAY ARRAY blocks,
 * RECORD ... END RECORD, GLOBALS blocks, and {multi-line comments}. Line based and forgiving: an END that closes something other
 * than the innermost open block closes the matching one (and anything left open inside it is dropped), and unclosed blocks
 * simply do not fold - INPUT, PROMPT and DISPLAY ARRAY only have an END when they have control blocks. No VS Code API.
 *
 * @returns {{start:number, end:number, kind?:'comment'}[]}  0-based, end = last line of the block (the END line)
 */
const { blank } = require('./symbols');

const OPENERS = [
    [/^\s*function\b/i, 'function'], [/^\s*report\b/i, 'report'], [/^\s*main\s*$/i, 'main'],
    [/^\s*if\b/i, 'if'], [/^\s*for\b/i, 'for'], [/^\s*foreach\b/i, 'foreach'], [/^\s*while\b/i, 'while'], [/^\s*case\b/i, 'case'],
    [/^\s*menu\b/i, 'menu'], [/^\s*construct\b/i, 'construct'], [/^\s*(?:input|prompt|dialog)\b/i, 'input'], [/^\s*display\s+array\b/i, 'display'],
    [/^\s*(?:input\s+array)\b/i, 'input'], [/^\s*try\b/i, 'try'], [/^\s*globals\s*$/i, 'globals'],
];
const END = /^\s*end\s+(function|report|main|if|for|foreach|while|case|menu|construct|input|prompt|dialog|display|try|globals|record)\b/i;
const RECORD_OPEN = /\brecord\s*$/i;                        // "define r record" - but not "record like t.*"

function foldingRanges(text) {
    const lines = blank(text).split(/\r?\n/);
    const stack = [];
    const out = [];
    lines.forEach((ln, i) => {
        const m = END.exec(ln);
        if (m) {
            let kind = m[1].toLowerCase();
            if (kind === 'prompt' || kind === 'dialog') kind = 'input';
            for (let k = stack.length - 1; k >= 0; k--) {
                if (stack[k].kind === kind) { if (i > stack[k].line) out.push({ start: stack[k].line, end: i }); stack.length = k; break; }
            }
            return;
        }
        if (RECORD_OPEN.test(ln) && /\bdefine\b|^\s*\w+(\s*,\s*\w+)*\s+record\s*$/i.test(ln)) { stack.push({ kind: 'record', line: i }); return; }
        if (/^\s*(?:else|elif|otherwise|when|on\s+key|before|after|command|on\s+action|on\s+idle)\b/i.test(ln)) return;        // inside a block, not a new one
        for (const [re, kind] of OPENERS) {
            if (re.test(ln)) { stack.push({ kind, line: i }); break; }
        }
    });
    // {block comments}: from the line with "{" to the line with "}"
    const src = text.split(/\r?\n/);
    let open = -1;
    src.forEach((ln, i) => {
        const stripped = ln.replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/(#|--).*$/, '');
        for (const ch of stripped) {
            if (ch === '{' && open < 0) open = i;
            else if (ch === '}' && open >= 0) { if (i > open) out.push({ start: open, end: i, kind: 'comment' }); open = -1; }
        }
    });
    return out.sort((a, b) => a.start - b.start || b.end - a.end);
}

module.exports = { foldingRanges };

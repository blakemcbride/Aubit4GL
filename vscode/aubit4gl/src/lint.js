'use strict';
/**
 * fgllint support: parse its report and map it to editor diagnostics. No dependency on the VS Code API.
 *
 * fgllint reads the module intermediate files (.mif) the compiler writes with A4GL_LEXTYPE=WRITE A4GL_PACKER=PACKED and
 * prints one line per finding on stderr:
 *     LINT : l.4gl Line 5 (Severity:5)      FUNCPARMCNT          Function called with wrong number of parameters (Function helper expected 1 passed 2)
 */
const LINE = /^\s*LINT : (\S+) Line (\d+) \(Severity:\s*(\d+)\)\s+(\S+)\s+(.*?)\s*$/;

/** Codes whose finding is "this is dead weight": shown greyed out in the editor. */
const UNNECESSARY = new Set(['VARNOTUSED', 'VARASSNOTUSED', 'PARAMNOTUSED', 'LABELNOTUSED', 'PREPARENOTUSED', 'REPNOTUSED']);

/** @returns {{module:string, line:number, severity:number, code:string, message:string}[]}  line is 0-based */
function parseLint(output) {
    const out = [];
    for (const ln of String(output).split(/\r?\n/)) {
        const m = LINE.exec(ln);
        if (!m) continue;
        out.push({ module: m[1].replace(/^\.a4gl\w+-\d+-/, ''), line: Math.max(0, parseInt(m[2], 10) - 1), severity: parseInt(m[3], 10), code: m[4], message: m[5] });
    }
    return out;
}

/** fgllint severities run 1..10: 1-3 are style hints, 4-7 likely mistakes, 8 and above near-certain bugs. */
function levelOf(severity) {
    if (severity >= 8) return 'error';
    if (severity >= 4) return 'warning';
    if (severity >= 3) return 'info';
    return 'hint';
}

/**
 * Apply the user's per-code settings: {"VARNOTUSED": "off", "SELECTSTAR": "error", "FUNCPARMCNT": "warning"}. Levels: off, hint,
 * info, warning, error. Findings of a code without a setting keep the level their severity gives. Returns [{...finding, level}].
 */
function applyRules(findings, rules = {}) {
    const valid = new Set(['off', 'hint', 'info', 'warning', 'error']);
    const byCode = Object.fromEntries(Object.entries(rules || {}).map(([k, v]) => [k.toUpperCase(), String(v).toLowerCase()]).filter(([, v]) => valid.has(v)));
    const out = [];
    for (const f of findings) {
        const o = byCode[f.code];
        if (o === 'off') continue;
        out.push({ ...f, level: o || levelOf(f.severity) });
    }
    return out;
}

module.exports = { parseLint, levelOf, applyRules, UNNECESSARY };

'use strict';
/**
 * Lightweight symbol scan for .4gl source: FUNCTION / REPORT / MAIN definitions and the
 * GLOBALS / DEFINE-less module outline. Regex based on purpose - it must work on code the
 * compiler rejects (while you are typing) and stay fast on large modules.
 */

const DEF = /^\s*(function|report)\s+([A-Za-z_][A-Za-z_0-9]*)\s*(\(([^)]*)\))?/i;
const MAIN = /^\s*main\s*$/i;

/** Strip {block comments}, # and -- comments and "strings" so keywords inside them are ignored. */
function blank(text) {
    return text
        .replace(/\{[^}]*\}/gs, m => m.replace(/[^\n]/g, ' '))
        .replace(/"(?:[^"\\\n]|\\.)*"/g, m => '"' + ' '.repeat(Math.max(0, m.length - 2)) + '"')
        .replace(/(#|--).*$/gm, m => ' '.repeat(m.length));
}

/** @returns {{name:string, kind:'function'|'report'|'main', line:number, params:string[]}[]} 0-based lines */
function scanSymbols(text) {
    const syms = [];
    blank(text).split(/\r?\n/).forEach((ln, i) => {
        let m = DEF.exec(ln);
        if (m) {
            syms.push({ name: m[2], kind: m[1].toLowerCase(), line: i, params: (m[4] || '').split(',').map(s => s.trim()).filter(Boolean) });
        } else if (MAIN.test(ln)) {
            syms.push({ name: 'main', kind: 'main', line: i, params: [] });
        }
    });
    return syms;
}

/** Word under a position (identifier chars), for go-to-definition. */
function wordAt(lineText, col) {
    const re = /[A-Za-z_][A-Za-z_0-9]*/g;
    let m;
    while ((m = re.exec(lineText))) {
        if (col >= m.index && col <= m.index + m[0].length) return m[0];
    }
    return null;
}

/** All `call name(` / `call name ` targets, to power find-references and "undefined function" hints. */
function scanCalls(text) {
    const calls = [];
    blank(text).split(/\r?\n/).forEach((ln, i) => {
        const re = /\bcall\s+([A-Za-z_][A-Za-z_0-9]*)/ig;
        let m;
        while ((m = re.exec(ln))) calls.push({ name: m[1], line: i, column: m.index + m[0].length - m[1].length });
    });
    return calls;
}

module.exports = { scanSymbols, wordAt, scanCalls, blank };

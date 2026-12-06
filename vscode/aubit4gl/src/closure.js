'use strict';
/**
 * Which modules does a program need? Starting from the main module, add every module that defines a function the program calls
 * (directly or through other modules), looked up in the workspace. No VS Code API.
 *
 * Only function definitions are followed: GLOBALS files are read by the compiler itself. When two modules define the same function
 * name the one nearest to the module that calls it (same directory first) wins; a name defined nowhere is assumed to be a library
 * or runtime function. The result is a hint for "build everything this program needs" - it cannot see functions called by name at run
 * time.
 */
const path = require('path');
const { analyze } = require('./scope');
const { blank } = require('./symbols');

/** Names used as a call in the text: `call f`, `f(`, `start/finish/output to report f`. */
function calledNames(text) {
    const out = new Set();
    const b = blank(text);
    let m;
    const re = /\b(?:call|report)\s+([A-Za-z_]\w*)|\b([A-Za-z_]\w*)\s*\(/gi;
    while ((m = re.exec(b))) out.add((m[1] || m[2]).toLowerCase());
    return out;
}

/** @param {string} mainFile  @param {{file:string, text:string}[]} modules  @returns {string[]} main first, then the needed modules in discovery order */
function moduleClosure(mainFile, modules) {
    const byFile = new Map(modules.map(m => [m.file, m]));
    const defs = new Map();                                          // function name -> [files]
    for (const m of modules) for (const f of analyze(m.text).functions) if (f.kind !== 'main') {
        const k = f.name.toLowerCase();
        if (!defs.has(k)) defs.set(k, []);
        defs.get(k).push(m.file);
    }
    const result = [mainFile];
    const seen = new Set([mainFile]);
    for (let i = 0; i < result.length; i++) {
        const m = byFile.get(result[i]);
        if (!m) continue;
        const own = new Set(analyze(m.text).functions.map(f => f.name.toLowerCase()));
        for (const name of calledNames(m.text)) {
            if (own.has(name) || !defs.has(name)) continue;
            const files = defs.get(name).filter(f => f !== result[i]);
            if (!files.length || files.some(f => seen.has(f))) continue;           // already satisfied
            const dir = path.dirname(result[i]);
            files.sort((a, b) => (path.dirname(a) === dir ? 0 : 1) - (path.dirname(b) === dir ? 0 : 1) || a.localeCompare(b));
            seen.add(files[0]);
            result.push(files[0]);
        }
    }
    return result;
}

module.exports = { moduleClosure, calledNames };

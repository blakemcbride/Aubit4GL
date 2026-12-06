'use strict';
/**
 * Functions defined in the workspace that nothing calls. No VS Code API.
 *
 * A function counts as used when its name appears as a call (`call f`, `f(` in an expression) in ANY module; a call from inside
 * the function itself (recursion) does not keep it alive. MAIN is never reported. A function the program loads by name at run
 * time cannot be seen here, so the finding is a hint, not an error.
 */
const { analyze } = require('./scope');
const { functionRanges } = require('./references');

/** @param {{file:string, text:string}[]} modules @returns {{file:string, line:number, name:string}[]} */
function unusedFunctions(modules) {
    const models = modules.map(m => ({ m, model: analyze(m.text) }));
    const out = [];
    for (const { m, model } of models) {
        for (const f of model.functions) {
            if (f.kind !== 'function') continue;
            let used = false;
            for (const other of models) {
                const own = other.m === m;
                for (const r of functionRanges(other.m.text, f.name)) {
                    if (own && r.line === f.line) continue;                                          // the definition
                    if (own && r.line > f.line && r.line <= f.endLine) continue;                     // recursion
                    used = true; break;
                }
                if (used) break;
            }
            if (!used) out.push({ file: m.file, line: f.line, name: f.name });
        }
    }
    return out;
}

module.exports = { unusedFunctions };

'use strict';
/**
 * Variables declared in the GLOBALS files a module pulls in (GLOBALS "file.4gl"), so they can be completed
 * and hovered like local ones. Searched in the compiler's order of likelihood: next to the module, then the
 * configured dbpath directories, then $DBPATH. Results are cached per file by modification time.
 */
const fs = require('fs');
const path = require('path');
const { analyze } = require('./scope');

const cache = new Map();   // absolute path -> {mtime, vars}

function candidates(name, dir, dbpath) {
    const names = /\.4gl$/i.test(name) ? [name] : [name + '.4gl', name];
    const dirs = [dir, ...(dbpath || []), ...(process.env.DBPATH || '').split(path.delimiter).filter(Boolean)];
    const out = [];
    for (const n of names) {
        if (path.isAbsolute(n)) out.push(n);
        else for (const d of dirs) out.push(path.resolve(d, n));
    }
    return out;
}

function resolveGlobalsFile(name, dir, dbpath) {
    return candidates(name, dir, dbpath).find(f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } }) || null;
}

/** @returns Var[] (with .file set to where each was declared) */
function globalVarsFor(model, dir, dbpath, depth = 0) {
    const out = [];
    if (depth > 4) return out;                              // GLOBALS files may chain; don't loop forever
    for (const g of model.globalFiles) {
        const file = resolveGlobalsFile(g.file, dir, dbpath);
        if (!file) continue;
        let ent = cache.get(file);
        let mtime = 0;
        try { mtime = fs.statSync(file).mtimeMs; } catch (e) { continue; }
        if (!ent || ent.mtime !== mtime) {
            let text = '';
            try { text = fs.readFileSync(file, 'utf8'); } catch (e) { continue; }
            const m = analyze(text);
            ent = { mtime, vars: m.globalsVars.map(v => ({ ...v, file })), model: m };
            cache.set(file, ent);
        }
        out.push(...ent.vars, ...globalVarsFor(ent.model, path.dirname(file), dbpath, depth + 1));
    }
    return out;
}

module.exports = { resolveGlobalsFile, globalVarsFor };

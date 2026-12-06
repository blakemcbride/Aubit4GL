#!/usr/bin/env node
// Describe a set of compiled 4GL functions for the REST server in libaubit4gl.
//
//   4glpc -t WRITE mod.4gl                 (once per module with functions to export)
//   fglproto -w mod                        (writes prototypes.js - the metadata read here)
//   node gen-rest.js prototypes.js [outdir] [--dll functions.so]
//   4glpc --as-dll -o functions.so mod.4gl (the library the JSON names)
//
// Writes outdir/rest_api.json: the library name and, for every exported function, its parameter and
// return names and types. The 4GL program loads it with  call run_rest_server("rest_api.json")  and the
// HTTP gateway reads the same file. Functions using TEXT/BYTE parameters or returns are skipped with a warning.
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
let dll = 'functions.so';
const di = args.indexOf('--dll');
if (di >= 0) { dll = args[di + 1]; args.splice(di, 2); }
const src = args[0];
const outDir = args[1] || '.';
if (!src || !dll) { console.error('usage: gen-rest.js prototypes.js [outdir] [--dll functions.so]'); process.exit(2); }

const meta = new Function(fs.readFileSync(src, 'utf8') + '; return exportedFunctions_fglservername;')();
const SUPPORTED = { string: 'string', short: 'integer', int: 'integer', double: 'number', float: 'number' };

const api = { dll, functions: {} };
const skipped = [];
for (const [rawName, f] of Object.entries(meta)) {
    const name = rawName.toLowerCase();
    const params = f.parameters || [];
    const returns = f.returns || [];
    const bad = [...params, ...returns].find(x => !SUPPORTED[x.type]);
    if (bad) { skipped.push(`${name} (unsupported type '${bad.type}')`); continue; }
    if (returns.length > 64) { skipped.push(`${name} (returns ${returns.length} values)`); continue; }
    api.functions[name] = {
        params: params.map(p => ({ name: p.origName || p.nm, type: SUPPORTED[p.type], decl: p.type })),
        returns: returns.map(r => ({ name: r.nm, type: SUPPORTED[r.type], decl: r.type })),
    };
}
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'rest_api.json'), JSON.stringify(api, null, 2) + '\n');
console.log(`${Object.keys(api.functions).length} function(s) exported from ${dll}${skipped.length ? '; skipped: ' + skipped.join(', ') : ''}`);

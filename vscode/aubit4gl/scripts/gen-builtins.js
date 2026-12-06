#!/usr/bin/env node
// Writes src/builtin-names.json: the 4GL-callable function names the runtime exports, from
// lib/generated/std_funcs.c (builtin_aclfgl_functions[]). The aclfgl_ prefix is the C name; 4GL code
// calls the name without it. Usage: node scripts/gen-builtins.js [path-to-aubit-trunk]
const fs = require('fs');
const path = require('path');
const TRUNK = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..'));
const src = fs.readFileSync(path.join(TRUNK, 'lib', 'generated', 'std_funcs.c'), 'utf8');
const names = [...src.matchAll(/^"([A-Za-z_0-9]+)",/gm)].map(m => m[1].replace(/^aclfgl_/, '')).filter(n => !/^a4gl_/.test(n) || true);
const unique = [...new Set(names)].sort();
fs.writeFileSync(path.join(__dirname, '..', 'src', 'builtin-names.json'), JSON.stringify(unique, null, 1) + '\n');
console.log(`${unique.length} built-in function names`);

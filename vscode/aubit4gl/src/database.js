'use strict';
/** Which database does a module use? From its DATABASE statement, else from the GLOBALS files it includes. */
const fs = require('fs');
const { blank } = require('./symbols');
const { analyze } = require('./scope');
const { resolveGlobalsFile } = require('./globals');

/** "database stores7" / "database stores7@server" / "database 'x'" -> "stores7" ; formonly means no database. */
function databaseInText(text) {
    for (const ln of blank(text).split(/\r?\n/)) {
        const m = /^\s*database\s+([A-Za-z_][\w$.\-]*)(?:@[\w$.\-]+)?/i.exec(ln);
        if (m) return /^formonly$/i.test(m[1]) ? null : m[1];
    }
    const quoted = /^\s*database\s+"([^"]+)"/im.exec(text);
    return quoted ? quoted[1].split('@')[0] : null;
}

function databaseOf(text, dir, dbpath, depth = 0) {
    const own = databaseInText(text);
    if (own || depth > 3) return own;
    for (const g of analyze(text).globalFiles) {
        const file = resolveGlobalsFile(g.file, dir, dbpath);
        if (!file) continue;
        try {
            const db = databaseOf(fs.readFileSync(file, 'utf8'), require('path').dirname(file), dbpath, depth + 1);
            if (db) return db;
        } catch (e) { /* unreadable: try the next */ }
    }
    return null;
}

module.exports = { databaseOf, databaseInText };

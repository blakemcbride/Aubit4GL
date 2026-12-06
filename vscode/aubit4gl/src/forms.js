'use strict';
/**
 * Form (.per) awareness for .4gl completion: which forms a module opens and which fields / screen records they
 * define. Text based, no VS Code API.
 *
 *   OPEN FORM f FROM "custform"        OPEN WINDOW w AT 2,2 WITH FORM "custform"
 *
 * A form file declares fields in its ATTRIBUTES section (`tag = table.column, ...;`, `x = formonly.x type integer;`,
 * `tag = formonly.x ...`) and screen records in INSTRUCTIONS (`screen record s_cust (customer.fname, ...)`).
 */
const fs = require('fs');
const path = require('path');

const stripComments = text => text.replace(/\{[^}]*\}/gs, m => m.replace(/[^\n]/g, ' ')).replace(/(#|--).*$/gm, '');

/** Names of the forms opened in a .4gl text (as written, without extension). */
function formNamesIn(text) {
    const names = new Set();
    const t = stripComments(text);
    const re = /\b(?:open\s+form\s+\w+\s+from|with\s+form)\s+"([^"]+)"/gi;
    let m;
    while ((m = re.exec(t))) names.add(m[1].replace(/\.(per|frm)$/i, ''));
    return [...names];
}

/** Fields and screen records of a form's source (with their 0-based line). @returns {fields:[{name, source, line}], screenRecords:[{name, columns, line}]} */
function parseForm(text) {
    const t = stripComments(text);
    const lineAt = idx => { let n = 0; for (let i = 0; i < idx; i++) if (t.charCodeAt(i) === 10) n++; return n; };
    const out = { fields: [], screenRecords: [] };
    const attr = /\battributes\b([\s\S]*?)(?=\binstructions\b|$)/i.exec(t);
    if (attr) {
        const base = attr.index + attr[0].indexOf(attr[1]);
        let off = 0;
        for (const stmt of attr[1].split(';')) {
            const m = /^(\s*)([A-Za-z_]\w*)\s*=\s*([A-Za-z_][\w.]*)/.exec(stmt);
            if (m && !out.fields.some(f => f.name.toLowerCase() === m[2].toLowerCase())) out.fields.push({ name: m[2], source: m[3], line: lineAt(base + off + m[1].length) });
            off += stmt.length + 1;
        }
    }
    const re = /\bscreen\s+record\s+([A-Za-z_]\w*)(?:\s*\[\s*\d+\s*\])?\s*\(([^)]*)\)/gi;
    let m;
    while ((m = re.exec(t))) out.screenRecords.push({ name: m[1], columns: m[2].split(',').map(s => s.trim()).filter(Boolean), line: lineAt(m.index) });
    return out;
}

/** Where a form named in the source lives: next to the module, then the dbpath directories, then $DBPATH. */
function findForm(name, dir, dbpath) {
    const base = /\.\w+$/.test(name) ? [name] : [name + '.per', name];
    const dirs = [dir, ...(dbpath || []), ...(process.env.DBPATH || '').split(path.delimiter).filter(Boolean)];
    for (const b of base) for (const d of path.isAbsolute(b) ? [''] : dirs) {
        const f = path.resolve(d, b);
        try { if (fs.statSync(f).isFile()) return f; } catch (e) { /* next */ }
    }
    return null;
}

const cache = new Map();   // file -> {mtime, form}
function loadForm(file) {
    let mtime = 0;
    try { mtime = fs.statSync(file).mtimeMs; } catch (e) { return null; }
    const hit = cache.get(file);
    if (hit && hit.mtime === mtime) return hit.form;
    let form = null;
    try { form = parseForm(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
    cache.set(file, { mtime, form });
    return form;
}

/**
 * Everything form-related that completion may offer for a .4gl text:
 * { fields: [{name, source, form}], screenRecords: [{name, form}], formFiles: [name...] (every .per next to the module) }
 */
function formsFor(text, dir, dbpath) {
    const fields = [], screenRecords = [];
    for (const name of formNamesIn(text)) {
        const file = findForm(name, dir, dbpath);
        const form = file && loadForm(file);
        if (!form) continue;
        for (const f of form.fields) fields.push({ ...f, form: name, file });
        for (const r of form.screenRecords) screenRecords.push({ name: r.name, columns: r.columns, form: name, file, line: r.line });
    }
    let formFiles = [];
    try { formFiles = fs.readdirSync(dir).filter(f => /\.per$/i.test(f)).map(f => f.replace(/\.per$/i, '')); } catch (e) { /* none */ }
    return { fields, screenRecords, formFiles };
}

module.exports = { formNamesIn, parseForm, findForm, formsFor };

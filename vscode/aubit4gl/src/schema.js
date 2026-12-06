'use strict';
/**
 * Database schema for SQL completion: loaded with `adbschema` (an Aubit tool that works with any SQL driver)
 * and parsed from the DDL it prints.
 *
 *   adbschema -noperms -q -d <database>   ->   CREATE TABLE "owner".customer ( customer_num SERIAL NOT NULL, ... );
 *
 * Schema = { database, tables: Map<lowercase name, {name, owner, kind, columns:[{name, type, notNull}]}> }
 */
const path = require('path');
const { spawn } = require('child_process');
const { aubitEnv } = require('./runner');

/** Split on commas that are not inside parentheses: "a MONEY(6,2), b CHAR(3)". */
function splitTop(s) {
    const out = [];
    let depth = 0, cur = '';
    for (const ch of s) {
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out.map(x => x.trim()).filter(Boolean);
}

const unquote = s => s.replace(/^"|"$/g, '');
const CONSTRAINT = /^(primary\s+key|foreign\s+key|unique|check|constraint|references)\b/i;

/** @returns {{database?:string, tables:Map}} */
function parseSchema(sql, database) {
    const tables = new Map();
    const text = sql.replace(/--.*$/gm, '').replace(/\{[^}]*\}/gs, '');
    const re = /create\s+(?:raw\s+|temp\s+)?(table|view)\s+(?:"?([\w$]+)"?\s*\.\s*)?"?([\w$]+)"?\s*(?:\(([\s\S]*?)\)\s*(?:;|$|(?=create\s)|(?=grant\s)|(?=revoke\s)|(?=\w+\s+(?:in|extent|lock)\b)|as\s+select))/gi;
    let m;
    while ((m = re.exec(text))) {
        const [, kind, owner, name, body] = m;
        const columns = [];
        for (const item of splitTop(body || '')) {
            if (CONSTRAINT.test(item)) continue;
            const cm = /^"?([\w$]+)"?\s*(.*)$/s.exec(item);
            if (!cm) continue;
            if (kind.toLowerCase() === 'view') { columns.push({ name: cm[1], type: '', notNull: false }); continue; }
            const rest = cm[2].replace(/\s+/g, ' ').trim();
            const notNull = /\bnot null\b/i.test(rest);
            const type = rest.replace(/\bnot null\b/i, '').replace(/\bdefault\b.*$/i, '').replace(/\b(primary key|unique|references\b.*)$/i, '').trim().toLowerCase();
            columns.push({ name: cm[1], type, notNull });
        }
        tables.set(name.toLowerCase(), { name, owner: owner || '', kind: kind.toLowerCase(), columns });
    }
    return { database, tables };
}

/** Schema from `adbschema -json` output. Returns null when the text is not that JSON (old adbschema). */
function parseSchemaJson(text, database) {
    let j;
    try { j = JSON.parse(text); } catch (e) { return null; }
    if (!j || !Array.isArray(j.tables)) return null;
    const tables = new Map();
    for (const t of j.tables) {
        if (!t || !t.name) continue;
        tables.set(String(t.name).toLowerCase(), {
            name: t.name, owner: (t.owner || '').trim(), kind: t.type === 'view' ? 'view' : 'table',
            columns: (t.columns || []).map(c => ({ name: c.name, type: String(c.type || '').trim().toLowerCase(), notNull: !!c.notnull, datatype: c.datatype, length: c.length })),
        });
    }
    return { database: database || j.database, tables };
}

function run(cmd, args, opts) {
    return new Promise(resolve => {
        const p = spawn(cmd, args, opts);
        let out = '', err = '';
        const timer = setTimeout(() => { p.kill('SIGKILL'); err += '\nTimed out'; }, opts.timeoutMs || 60000);
        p.stdout.on('data', d => out += d);
        p.stderr.on('data', d => err += d);
        p.on('error', e => { clearTimeout(timer); resolve({ code: -1, out, err: String(e.message) }); });
        p.on('close', code => { clearTimeout(timer); resolve({ code, out, err }); });
    });
}

/**
 * Read the schema of a database.
 * @returns {Promise<{ok:true, schema}|{ok:false, reason:string}>}
 */
async function loadSchema(database, opts = {}) {
    const tool = opts.aubitDir ? path.join(opts.aubitDir, 'bin', 'adbschema') : 'adbschema';
    const env = aubitEnv(opts.aubitDir, opts.env);
    const sys = opts.systemTables ? ['-sys'] : [];
    // Preferred: structured JSON (adbschema -json). Older builds reject the option and print usage: fall back to DDL.
    let r = await run(tool, ['-q', '-json', ...sys, '-d', database], { env, timeoutMs: opts.timeoutMs });
    if (r.code === -1) return { ok: false, reason: `cannot run ${tool}: ${r.err}` };
    let schema = parseSchemaJson(r.out, database);
    if (!schema) {
        r = await run(tool, ['-noperms', '-q', ...sys, '-d', database], { env, timeoutMs: opts.timeoutMs });
        if (r.code === -1) return { ok: false, reason: `cannot run ${tool}: ${r.err}` };
        schema = parseSchema(r.out, database);
    }
    if (!schema.tables.size) return { ok: false, reason: (r.err || r.out).trim().split('\n').filter(Boolean).slice(-2).join(' ') || `no tables found in ${database}` };
    return { ok: true, schema };
}

module.exports = { parseSchema, parseSchemaJson, loadSchema, splitTop };

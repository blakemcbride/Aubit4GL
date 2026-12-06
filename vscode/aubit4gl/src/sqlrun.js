'use strict';
/**
 * Running SQL from the editor: what to run, whether it needs a confirmation, and turning `adbaccess` output into result sets.
 * No dependency on the VS Code API.
 *
 * adbaccess prints, per statement, either blocks of `name  value` lines separated by blank lines (several columns) or a header,
 * a blank line and the values (a single column), then a status line:
 *     Q:0 2 - ( 2 Rows found )
 *     Q:  -1      0 - ( Error -206 : The specified table (nosuchtable) is not in the database.  )
 *                     ( Error -111 - ISAM error:  no record found. )
 */
const { esc } = require('./formpreview');
const { statementLines } = require('./sqlcontext');
const { blank } = require('./symbols');

const STATUS = /^Q:\s*(-?\d+)\s+(\d+)\s*-\s*\(\s*(.*?)\s*\)\s*$/;
const MAX_ROWS = 1000;

/** @returns {{kind:'rows'|'ok'|'error', columns?:string[], rows?:string[][], count?:number, code?:number, message:string, truncated?:boolean}[]} */
function parseAdbaccess(output) {
    const results = [];
    let body = [];
    const lines = String(output).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const m = STATUS.exec(lines[i]);
        if (!m) { body.push(lines[i]); continue; }
        const code = parseInt(m[1], 10), count = parseInt(m[2], 10);
        let message = m[3];
        if (code !== 0) {
            while (i + 1 < lines.length && /^\s+\(\s*(.*?)\s*\)\s*$/.test(lines[i + 1])) { message += ' ' + /^\s+\(\s*(.*?)\s*\)\s*$/.exec(lines[i + 1])[1]; i++; }
            const near = []; while (i + 1 < lines.length && /^(Error in line|Near character)/.test(lines[i + 1])) near.push(lines[++i].trim());
            const real = /Error\s+(-?\d+)/.exec(message);          // the status line's own number is just -1; the server's error code is in the text
            results.push({ kind: 'error', code: real ? parseInt(real[1], 10) : code, message: message.replace(/\s+/g, ' '), detail: near.join(', ') });
        } else {
            const table = parseBody(body);
            if (table) results.push({ kind: 'rows', ...table, count, message });
            else results.push({ kind: 'ok', count, message });
        }
        body = [];
    }
    return results;
}

function parseBody(body) {
    const groups = [];
    let cur = [];
    for (const l of body) { if (l.trim() === '') { if (cur.length) groups.push(cur); cur = []; } else cur.push(l); }
    if (cur.length) groups.push(cur);
    if (!groups.length) return null;
    const kv = l => /^(\S+)\s{2,}(.*)$/.exec(l) || /^(\S+)\s*$/.exec(l) && null;
    // single column: header group of one line, then the values
    if (groups.length >= 2 && groups[0].length === 1 && !kv(groups[0][0].trimEnd())) {
        const rows = groups.slice(1).flat().map(v => [v.trim()]);
        return { columns: [groups[0][0].trim()], rows: rows.slice(0, MAX_ROWS), truncated: rows.length > MAX_ROWS };
    }
    // one block per row
    const columns = [];
    const rows = [];
    for (const g of groups) {
        const row = [];
        g.forEach((l, k) => {
            const m = /^(\S+)\s{2,}(.*)$/.exec(l) || /^(\S+)\s*()$/.exec(l);
            if (!m) return;
            if (rows.length === 0) columns.push(m[1]);
            row[k] = m[2].replace(/\s+$/, '');
        });
        rows.push(columns.map((_, k) => (row[k] === undefined ? '' : row[k])));
    }
    return { columns, rows: rows.slice(0, MAX_ROWS), truncated: rows.length > MAX_ROWS };
}

const WRITES = /\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|rename|load|execute|call|lock|unlock|set)\b/i;

/** Does any statement change anything? (a conservative text check: it asks for confirmation, it does not parse SQL) */
function needsConfirmation(sql) {
    const stripped = sql.replace(/--.*$/gm, '').replace(/\{[^}]*\}/gs, '').replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""');
    return stripped.split(';').some(st => { const m = /^\s*(\w+)/.exec(st); return m && WRITES.test(m[1]); });
}

/**
 * The SQL to run for a selection, or for the paragraph (blank-line separated) around `line`. Quotes around a 4GL string
 * ("select ... ") are removed; the result ends with a semicolon. Host variables ($x, ?) cannot run: returns {error}.
 */
function sqlToRun(text, selection, line, { fourgl = false } = {}) {
    let sql = selection && selection.trim() ? selection : null;
    const lines = text.split(/\r?\n/);
    if (!sql) {
        // a quoted SQL string on this line (PREPARE / LET sql = "select ...")
        const q = /(["'])\s*((?:select|insert|update|delete|create|drop|alter)\b(?:(?!\1)[^\\]|\\.)*)\1/i.exec(lines[line] || '');
        if (q) sql = q[2];
    }
    if (!sql && fourgl) {                              // embedded SQL: the statement around the cursor
        const st = statementLines(blank(text).split(/\r?\n/), line);
        if (st) sql = lines.slice(st.start, st.end).join('\n');
    }
    if (!sql) {
        let a = line, b = line;
        while (a > 0 && lines[a - 1].trim() !== '') a--;
        while (b < lines.length - 1 && lines[b + 1].trim() !== '') b++;
        sql = lines.slice(a, b + 1).join('\n');
    }
    sql = sql.trim().replace(/^let\s+\w+\s*=\s*/i, '').replace(/^prepare\s+\w+\s+from\s+/i, '');
    const q = /^(["'])([\s\S]*)\1\s*$/.exec(sql);
    if (q) sql = q[2];
    sql = sql.trim();
    // embedded SELECT ... INTO host_vars FROM: the variables do not exist here (INTO TEMP is real SQL and stays)
    if (/^select\b/i.test(sql)) sql = sql.replace(/\binto\s+(?!temp\b)[^;]*?(?=\bfrom\b)/i, '');
    if (!sql) return { error: 'Nothing to run: select the SQL, or put the cursor in it.' };
    if (/\$\w|\?/.test(sql.replace(/'(?:[^']|'')*'/g, "''"))) return { error: 'This statement has host variables ($x or ?), which have no values here. Replace them with literals to run it.' };
    return { sql: /;\s*$/.test(sql) ? sql : sql + ';' };
}

const CSS = `
body { margin: 0; padding: 12px; background: var(--vscode-editor-background); color: var(--vscode-editor-foreground); font-family: var(--vscode-font-family, sans-serif); font-size: 13px; }
h3 { margin: 14px 0 4px; font-size: 12px; opacity: .8; font-weight: normal; } pre { margin: 0 0 6px; font-family: var(--vscode-editor-font-family, monospace); white-space: pre-wrap; opacity: .85; }
table { border-collapse: collapse; margin-bottom: 6px; } th, td { border: 1px solid var(--vscode-panel-border, #888); padding: 2px 8px; text-align: left; font-family: var(--vscode-editor-font-family, monospace); white-space: pre; }
th { background: var(--vscode-editorWidget-background, rgba(128,128,128,.15)); } .err { color: var(--vscode-errorForeground, #c00); } .ok { opacity: .8; } .note { opacity: .6; font-size: 12px; }`;

function resultsHtml(results, { sql = '', database = '' } = {}) {
    const parts = [`<pre>${esc(database ? `${database}: ` : '')}${esc(sql)}</pre>`];
    results.forEach((r, i) => {
        if (r.kind === 'error') parts.push(`<div class="err">Error ${esc(r.code)}: ${esc(r.message)}${r.detail ? ` <span class="note">(${esc(r.detail)})</span>` : ''}</div>`);
        else if (r.kind === 'ok') parts.push(`<div class="ok">${esc(r.message)}</div>`);
        else {
            parts.push(`<table><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(row => `<tr>${row.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
            parts.push(`<div class="note">${esc(r.message)}${r.truncated ? ` - showing the first ${MAX_ROWS}` : ''}</div>`);
        }
    });
    if (!results.length) parts.push('<div class="ok">No result (the tool printed no status line).</div>');
    return parts.join('\n');
}

function pageHtml(body) {
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';"><style>${CSS}</style></head><body>${body}</body></html>`;
}

module.exports = { parseAdbaccess, needsConfirmation, sqlToRun, resultsHtml, pageHtml };

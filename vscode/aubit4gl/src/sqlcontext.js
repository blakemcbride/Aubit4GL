'use strict';
/**
 * Where is the cursor inside an SQL statement? Works on text that is only half typed.
 *
 * Embedded SQL in 4GL has no terminator, so a statement is found by walking back to a line that starts with an
 * SQL verb and forward to the next line that starts a new statement. SQL held in a string ("select ... " for
 * PREPARE) is recognised too. Result (or null when the cursor is not in SQL):
 *
 *   { kind: 'tables',    prefix }                          a table name is expected (FROM, JOIN, UPDATE, INSERT INTO ...)
 *   { kind: 'columns',   prefix, tables:[{name,alias}] }   a column (or host variable) is expected
 *   { kind: 'qualified', prefix, qualifier }               after "alias." / "table."
 *   { kind: 'keywords',  prefix }                          after a complete operand: AS, FROM, WHERE, ...
 *   { kind: 'like-tables' | 'like-columns', ... }          4GL "define x like <table>.<column>"
 *
 * Table references may be derived tables: FROM (select a, b as c from t) x  gives
 *   {name: 'x', alias: 'x', derived: {cols: ['a','c'], stars: [{qualifier}], inner: [refs of the subselect]}}
 *
 * DDL (CREATE / ALTER / DROP) gets its own kinds:
 *   { kind: 'none' }                                       a new name is being typed: nothing to offer
 *   { kind: 'newname', words }                             a new column name, or a table constraint (words)
 *   { kind: 'sqltypes' }                                   a column type is expected
 *   { kind: 'ddl-words', words }                           after the type: NOT NULL, DEFAULT, REFERENCES ...
 *   { kind: 'table-columns', table }                       columns of the named table (REFERENCES t (, CREATE INDEX .. ON t (, ALTER TABLE t MODIFY)
 *   { kind: 'declared-columns', columns }                  columns of the table being created: PRIMARY KEY (, UNIQUE (
 */
const { blank } = require('./symbols');

const SQL_VERBS = new Set(['select', 'insert', 'update', 'delete', 'declare', 'unload', 'load']);
const DDL_VERBS = new Set(['create', 'alter', 'drop']);
const CONSTRAINT_WORDS = new Set(['primary', 'unique', 'foreign', 'check', 'constraint']);
const COLUMN_OPTION_WORDS = new Set(['not', 'null', 'default', 'unique', 'primary', 'references', 'check', 'constraint']);
// 4GL statement starters that are NOT SQL: a line beginning with one of these ends an SQL statement
const FGL_STARTS = new Set(['let', 'call', 'if', 'else', 'elif', 'end', 'display', 'define', 'return', 'whenever', 'open', 'close', 'fetch',
    'foreach', 'execute', 'free', 'exit', 'continue', 'for', 'while', 'case', 'when', 'otherwise', 'prompt', 'input', 'construct', 'menu',
    'command', 'message', 'error', 'sleep', 'run', 'goto', 'label', 'initialize', 'options', 'clear', 'current', 'validate', 'database',
    'globals', 'function', 'report', 'main', 'format', 'output', 'start', 'finish', 'pause', 'print', 'skip', 'next', 'before', 'after',
    'on', 'prepare', 'locate', 'scroll', 'sql', 'begin', 'commit', 'rollback', 'lock', 'unlock', 'create', 'drop', 'alter', 'grant', 'revoke',
    'info', 'set', 'show', 'hide', 'move', 'activate', 'try', 'catch', 'throw', 'let', 'upshift', 'convert', 'flush', 'put', 'dialog']);
const CLAUSE_STOP = new Set(['where', 'group', 'order', 'having', 'on', 'join', 'left', 'right', 'inner', 'outer', 'union', 'set', 'values', 'using',
    'natural', 'into', 'for', 'full', 'cross', 'limit', 'first', 'skip', 'and', 'or', 'not', 'as', 'select', 'from']);
// words that are keywords, not operands: after one of these a column is expected, not an alias or a clause word
const SQL_KW = new Set(['by', 'distinct', 'unique', 'all', 'between', 'in', 'like', 'matches', 'is', 'null', 'not', 'exists', 'any', 'some',
    'case', 'when', 'then', 'else', 'asc', 'desc', 'set', 'where', 'and', 'or', 'on', 'having', 'select', 'values', 'by', 'union', 'using']);

/** Tokens of the lines [from, to) of `lines` (already blanked), with line/col of each. */
function tokensOf(lines, from, to) {
    const toks = [];
    for (let l = from; l < to && l < lines.length; l++) {
        const re = /[A-Za-z_][\w$]*|\d+(?:\.\d+)?|\|\||<>|<=|>=|!=|\S/g;
        let m;
        while ((m = re.exec(lines[l]))) toks.push({ s: m[0], l: m[0].toLowerCase(), line: l, col: m.index, end: m.index + m[0].length });
    }
    return toks;
}
const isIdent = t => t && /^[A-Za-z_]/.test(t.s);
const firstToken = ln => { const m = /^\s*([A-Za-z_]\w*)/.exec(ln); return m ? m[1].toLowerCase() : null; };

/** Bounds [start, end) of the SQL statement containing line `line`, or null. */
function statementLines(lines, line) {
    const ddl = ddlStatement(lines, line);
    if (ddl) return ddl;
    let start = -1;
    for (let l = line; l >= 0 && line - l < 40; l--) {
        const ft = firstToken(lines[l]);
        if (ft && SQL_VERBS.has(ft)) {
            // "declare c cursor for select ..." / "declare ... cursor for insert": only SQL if it reaches a verb
            if (ft === 'declare' && !/\b(select|insert|update|delete)\b/i.test(lines.slice(l, l + 6).join(' '))) return null;
            start = l; break;
        }
        if (l !== line && ft && FGL_STARTS.has(ft)) return null;           // a 4GL statement before any SQL verb
        if (l === line && ft && FGL_STARTS.has(ft) && !SQL_VERBS.has(ft)) return null;
    }
    if (start < 0) return null;
    let end = start + 1;
    while (end < lines.length) {
        const ft = firstToken(lines[end]);
        if (ft && (FGL_STARTS.has(ft) || SQL_VERBS.has(ft)) && ft !== 'on' && ft !== 'set') break;
        if (ft === 'on' || ft === 'set') { /* continuation of a join / update */ }
        if (/^\s*$/.test(lines[end]) && end > line) break;
        end++;
    }
    if (line >= end) return null;
    return { start, end };
}

/**
 * A CREATE / ALTER / DROP statement containing `line`. Column lines of a CREATE TABLE may start with words that are
 * 4GL statement starters (a column called "message", "format" ...), so these statements are found by parenthesis
 * balance instead of by line starts.
 */
function ddlStatement(lines, line) {
    for (let l = line; l >= 0 && line - l < 80; l--) {
        const ft = firstToken(lines[l]);
        if (!ft || !DDL_VERBS.has(ft)) continue;
        let depth = 0, opened = false;
        for (let k = l; k < line; k++) {
            for (const ch of lines[k]) { if (ch === '(') { depth++; opened = true; } else if (ch === ')') depth--; }
            if (opened && depth <= 0) return null;                          // closed before the cursor line
            if (!opened && k > l && (/^\s*$/.test(lines[k]) || FGL_STARTS.has(firstToken(lines[k]) || ''))) return null;
        }
        if (l !== line && !opened && line - l > 1) return null;
        let end = line + 1;
        depth = Math.max(depth, 0);
        for (let k = line; k < lines.length; k++) {
            for (const ch of lines[k]) { if (ch === '(') { depth++; opened = true; } else if (ch === ')') depth--; }
            end = k + 1;
            if (opened && depth <= 0) break;
            if (k > line && /^\s*$/.test(lines[k])) { end = k; break; }
            if (!opened && k > line) { end = k; break; }
        }
        return { start: l, end };
    }
    return null;
}

/** Index of the token that closes the parenthesis opened at toks[i] (or toks.length). */
function matching(toks, i) {
    let depth = 0;
    for (let j = i; j < toks.length; j++) {
        if (toks[j].s === '(') depth++;
        else if (toks[j].s === ')' && --depth === 0) return j;
    }
    return toks.length;
}

/** The select list of a subselect (tokens between its SELECT and FROM): names it exposes, and its stars. */
function derivedTable(inner) {
    const cols = [], stars = [];
    let depth = 0, item = [];
    const flush = () => {
        if (!item.length) return;
        const last = item[item.length - 1], prev = item[item.length - 2];
        if (last.s === '*') stars.push({ qualifier: prev && prev.s === '.' && item[item.length - 3] ? item[item.length - 3].s : null });
        else if (isIdent(last) && (item.length === 1 || (prev && (prev.s === '.' || isIdent(prev) || prev.s === ')' || prev.l === 'as')))) cols.push(last.s);
        item = [];
    };
    for (let i = 0; i < inner.length; i++) {
        const t = inner[i];
        if (t.s === '(') depth++;
        else if (t.s === ')') depth--;
        if (depth === 0 && t.l === 'from') break;
        if (depth === 0 && t.s === ',') { flush(); continue; }
        if (depth === 0 && ['select', 'distinct', 'unique', 'all'].includes(t.l) && !item.length) continue;
        item.push(t);
    }
    flush();
    return { cols, stars, inner: tablesIn(inner) };
}

/** Table references in the statement: FROM / JOIN / UPDATE / INSERT INTO / DELETE FROM, with aliases. */
function tablesIn(toks) {
    const out = [];
    const nameAt = i => {                                                   // [owner.]name or db@srv:owner.name
        let j = i, name = null;
        // a quoted owner ("informix".customer) arrives as two blanked quote tokens before the dot
        while (toks[j] && toks[j].s === '"' && toks[j + 1] && toks[j + 1].s === '"' && toks[j + 2] && toks[j + 2].s === '.') j += 3;
        while (isIdent(toks[j])) {
            name = toks[j].s; j++;
            if (toks[j] && ['.', '@', ':'].includes(toks[j].s) && isIdent(toks[j + 1])) j++; else break;
        }
        return name ? { name, next: j } : null;
    };
    const aliasAt = j => {
        if (toks[j] && toks[j].l === 'as') j++;
        if (isIdent(toks[j]) && !CLAUSE_STOP.has(toks[j].l)) return { alias: toks[j].s, next: j + 1 };
        return { alias: null, next: j };
    };
    for (let i = 0; i < toks.length; i++) {
        const t = toks[i].l;
        const prev = toks[i - 1] ? toks[i - 1].l : '';
        let startAt = -1;
        if (t === 'from' || t === 'join' || (t === 'update' && prev !== 'for')) startAt = i + 1;
        else if (t === 'into' && prev === 'insert') startAt = i + 1;
        if (startAt < 0) continue;
        let j = startAt;
        for (;;) {
            if (toks[j] && toks[j].l === 'outer') j++;
            if (toks[j] && toks[j].s === '(' && toks[j + 1] && toks[j + 1].l === 'select') {      // derived table: (select ...) alias
                const close = matching(toks, j);
                const a = aliasAt(close + 1);
                if (a.alias) out.push({ name: a.alias, alias: a.alias, derived: derivedTable(toks.slice(j + 1, close)) });
                j = a.next;
                if (toks[j] && toks[j].s === ',') { j++; continue; }
                break;
            }
            if (toks[j] && toks[j].s === '(') { j++; continue; }            // outer (a, b)
            const n = nameAt(j);
            if (!n || CLAUSE_STOP.has(toks[j].l)) break;
            const a = aliasAt(n.next);
            out.push({ name: n.name, alias: a.alias });
            j = a.next;
            if (toks[j] && toks[j].s === ',' && t !== 'update') { j++; continue; }
            break;
        }
    }
    return out;
}

/** Decide what is expected at the cursor, from the tokens before it. */
function expectation(before) {
    let clause = null;
    let depthAfterTable = 0;
    for (let i = 0; i < before.length; i++) {
        const t = before[i].l, prev = before[i - 1] ? before[i - 1].l : '';
        if (t === 'select') clause = 'select';
        else if (t === 'from' && (prev === 'delete' || clause !== 'select' || true)) clause = prev === 'delete' ? 'table' : 'from';
        else if (t === 'join' || (t === 'update' && prev !== 'for')) clause = 'from-table';
        else if (t === 'into') clause = prev === 'insert' ? 'insert-table' : 'into-vars';
        else if (t === 'where' || t === 'having' || t === 'on') clause = 'where';
        else if (t === 'group' || t === 'order') clause = 'order';
        else if (t === 'set' && clause !== 'where') clause = 'set';
        else if (t === 'values') clause = 'values';
        else if (t === 'union') clause = null;
        else if (t === '(' && clause === 'insert-table' && isIdent(before[i - 1])) clause = 'insert-cols';
        else if (t === ')' && clause === 'insert-cols') clause = 'after-insert-cols';
    }
    return clause;
}


/** Names (and rough types) of the columns written in the body of a CREATE TABLE / ALTER TABLE ADD (...). */
function declaredColumns(toks) {
    const out = [];
    let depth = 0, atStart = false;
    for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (t.s === '(') { depth++; if (depth === 1) atStart = true; continue; }
        if (t.s === ')') { depth--; continue; }
        if (depth === 1 && t.s === ',') { atStart = true; continue; }
        if (depth === 1 && atStart) {
            atStart = false;
            if (!isIdent(t) || CONSTRAINT_WORDS.has(t.l)) continue;
            let type = '', j = i + 1;
            while (toks[j] && isIdent(toks[j]) && !COLUMN_OPTION_WORDS.has(toks[j].l) && type.split(' ').length < 4) { type += (type ? ' ' : '') + toks[j].s; j++; }
            out.push({ name: t.s, type });
        }
    }
    return out;
}

const TABLE_CONSTRAINTS = ['primary key', 'unique', 'foreign key', 'check', 'constraint'];
const COLUMN_OPTIONS = ['not null', 'default', 'unique', 'primary key', 'references', 'check', 'constraint'];

/** What is expected at the cursor in a CREATE / ALTER / DROP statement, or undefined to use the SELECT logic. */
function ddlExpectation(toks, before, prefixInfo) {
    const w = before.map(t => t.l);
    const first = w[0];
    const typing = !!prefixInfo.prefix;
    if (first === 'create' && w.includes('select')) return undefined;                // create view v as select ...
    if (first === 'drop') {
        if (w.length === 2 && ['table', 'view'].includes(w[1])) return { kind: 'tables', prefix: prefixInfo.prefix, tables: [] };
        return { kind: 'none' };
    }
    const tableAt = i => { let j = i; while (before[j + 1] && before[j + 1].s === '.' && before[j + 2]) j += 2; return before[j] ? { name: before[j].s, next: j + 1 } : null; };
    const isIndex = first === 'create' && w.includes('index');
    const isTable = (first === 'create' && w.includes('table')) || (first === 'alter' && w[1] === 'table');
    if (!isIndex && !isTable) return { kind: 'none' };

    // parenthesis stack: owner = the token written before each open parenthesis
    const stack = [];
    let seg = [];                                                         // tokens since the last depth-1 separator
    let tableName = null, onTable = null;
    for (let i = 0; i < before.length; i++) {
        const t = before[i];
        if (t.s === '(') { stack.push({ owner: before[i - 1] || null, seg }); seg = []; continue; }
        if (t.s === ')') { const top = stack.pop(); seg = top ? top.seg.concat([t]) : []; continue; }
        if (stack.length === 0 || (stack.length === 1 && t.s === ',' )) { if (t.s === ',' && stack.length === 1) seg = []; else seg.push(t); }
        else if (stack.length === 1) seg.push(t);
        if (stack.length === 0) {
            if (isTable && !tableName && i >= (first === 'alter' ? 2 : w.indexOf('table') + 1) && isIdent(t) && !['if', 'not', 'exists'].includes(t.l)) { const n = tableAt(i); if (n) { tableName = n.name; i = n.next - 1; } }
            if (isIndex && t.l === 'on' && before[i + 1]) { const n = tableAt(i + 1); if (n) { onTable = n.name; } }
        }
    }
    const prev = before[before.length - 1] || null;

    if (isIndex) {
        if (stack.length === 0) {
            if (prev && prev.l === 'on' && !typing) return { kind: 'tables', prefix: prefixInfo.prefix, tables: [] };
            if (prev && prev.l === 'on') return { kind: 'tables', prefix: prefixInfo.prefix, tables: [] };
            if (typing && before.length && before[before.length - 1].l === 'on') return { kind: 'tables', prefix: prefixInfo.prefix, tables: [] };
            return { kind: 'none' };
        }
        if (onTable) return { kind: 'table-columns', table: onTable, prefix: prefixInfo.prefix };
        return { kind: 'none' };
    }

    // tables: CREATE TABLE name ( ... ) / ALTER TABLE name ADD|MODIFY|DROP ...
    if (first === 'alter' && w.length === 2) return { kind: 'tables', prefix: prefixInfo.prefix, tables: [] };
    if (first === 'alter' && stack.length === 0) {
        const verb = [...w].reverse().find(x => ['add', 'modify', 'drop', 'rename'].includes(x));
        if (verb === 'drop' || verb === 'modify') {
            if (prev && (prev.l === verb || prev.s === ',')) return { kind: 'table-columns', table: tableName, prefix: prefixInfo.prefix };
            if (verb === 'modify' && prev && isIdent(prev) && !typing) return { kind: 'sqltypes' };
        }
        if (verb === 'add' && prev && prev.l !== 'add' && isIdent(prev) && !typing && !CONSTRAINT_WORDS.has(prev.l)) return { kind: 'sqltypes' };
        if (verb === 'add' && prev && (prev.l === 'add' || prev.s === ',')) return { kind: 'newname', words: TABLE_CONSTRAINTS };
        return { kind: 'none' };
    }
    if (stack.length === 0) return { kind: 'none' };                       // the new table's name

    const top = stack[stack.length - 1];
    const owner = top.owner;
    if (stack.length >= 2 || (owner && ['key', 'unique'].includes(owner.l))) {
        const o = stack.length >= 2 ? stack[stack.length - 1].owner : owner;
        if (o && ['key', 'unique'].includes(o.l)) return { kind: 'declared-columns', columns: declaredColumns(toks), prefix: prefixInfo.prefix };
        if (o && isIdent(o) && top.seg.some(x => x.l === 'references')) return { kind: 'table-columns', table: o.s, prefix: prefixInfo.prefix };
        return { kind: 'none' };                                          // varchar (n), check (...)
    }
    if (owner && isIdent(owner) && seg.some(x => x.l === 'references') && false) return { kind: 'none' };
    if (prev && prev.l === 'references') return { kind: 'tables', prefix: prefixInfo.prefix, tables: [] };
    const sg = seg.filter(x => x.s !== ',');
    if (!sg.length) return { kind: 'newname', words: TABLE_CONSTRAINTS };
    if (sg.length === 1 && !typing && isIdent(sg[0]) && !CONSTRAINT_WORDS.has(sg[0].l)) return { kind: 'sqltypes' };
    if (CONSTRAINT_WORDS.has(sg[0].l)) return { kind: 'none' };
    if (!typing) return { kind: 'ddl-words', words: COLUMN_OPTIONS };
    return { kind: 'sqltypes' };
}

function analyzeStatement(toks, cursorLine, cursorCol, prefixInfo) {
    const before = toks.filter(t => t.line < cursorLine || (t.line === cursorLine && t.end <= cursorCol - prefixInfo.prefix.length));
    const tables = tablesIn(toks);
    if (toks[0] && DDL_VERBS.has(toks[0].l)) {
        const d = ddlExpectation(toks, before, prefixInfo);
        if (d) return d.kind === 'tables' ? { ...d, tables } : d;
    }
    const clause = expectation(before);
    const prev = before[before.length - 1] || null;

    if (prefixInfo.qualifier) return { kind: 'qualified', qualifier: prefixInfo.qualifier, prefix: prefixInfo.prefix, tables };
    if (!clause) return before.length === 0 ? null : { kind: 'keywords', prefix: prefixInfo.prefix, tables };
    if (clause === 'into-vars') return null;                                 // select ... INTO host variables: 4GL variables

    const expectsTable = ['from-table', 'insert-table', 'table'].includes(clause) || (clause === 'from' && (prev.l === 'from' || prev.l === ',' || prev.l === 'outer' || prev.l === 'join'));
    if (expectsTable && prev && (CLAUSE_STOP.has(prev.l) || prev.s === ',' || prev.l === 'outer' || prev.l === 'update' || prev.l === 'into' || prev.l === 'from' || prev.l === 'join' || prev.l === 'delete'))
        return { kind: 'tables', prefix: prefixInfo.prefix, tables };
    if (clause === 'from') return { kind: 'keywords', prefix: prefixInfo.prefix, tables };      // after "from customer " : alias / WHERE ...
    if (['from-table', 'insert-table', 'table', 'after-insert-cols'].includes(clause)) return { kind: 'keywords', prefix: prefixInfo.prefix, tables };

    // column positions. After a complete operand with a space ("select fname |") only keywords make sense.
    const afterOperand = prev && (isIdent(prev) && !CLAUSE_STOP.has(prev.l) && !SQL_KW.has(prev.l)) && !prefixInfo.prefix && !prefixInfo.afterDelimiter;
    if (afterOperand) return { kind: 'keywords', prefix: prefixInfo.prefix, tables };
    return { kind: 'columns', prefix: prefixInfo.prefix, tables, clause };
}

/** Prefix being typed ("fna"), a qualifier ("c." before it) and whether the cursor follows a delimiter. */
function prefixOf(textBeforeCursor) {
    const m = /(?:([A-Za-z_][\w$]*)\.)?([A-Za-z_][\w$]*)?$/.exec(textBeforeCursor);
    return { qualifier: m && m[1] ? m[1] : null, prefix: m && m[2] ? m[2] : '', afterDelimiter: /[,(=<>+\-*/]\s*$/.test(textBeforeCursor) };
}

function inString(lineText, col) {
    let q = null, start = -1;
    for (let c = 0; c < col; c++) {
        const ch = lineText[c];
        if (q) { if (ch === '\\') c++; else if (ch === q) q = null; }
        else if (ch === '"' || ch === "'") { q = ch; start = c; }
    }
    return q ? { quote: q, start } : null;
}

/** 4GL "define x like customer.fname" / "record like customer.*" */
function likeContext(lineText, col) {
    const prefix = lineText.slice(0, col);
    let m;
    if ((m = /\blike\s+(?:[\w$@]+:)?(?:[\w$]+\.)?([\w$]+)\.(\w*)$/i.exec(prefix))) return { kind: 'like-columns', table: m[1], prefix: m[2] };
    if ((m = /\blike\s+(\w*)$/i.exec(prefix))) return { kind: 'like-tables', prefix: m[1] };
    return null;
}

/**
 * @param {string} text   whole document
 * @param {number} line   0-based
 * @param {number} col    0-based
 */
function sqlContextAt(text, line, col) {
    const orig = text.split(/\r?\n/);
    const like = likeContext(orig[line] || '', col);
    if (like) return like;

    // SQL inside a string literal: PREPARE x FROM "select ... "
    const lit = inString(orig[line] || '', col);
    if (lit) {
        const content = (orig[line] || '').slice(lit.start + 1);
        const endQ = content.indexOf(lit.quote);
        const body = endQ >= 0 ? content.slice(0, endQ) : content;
        if (!/^\s*(select|insert|update|delete|create|alter|drop)\b/i.test(body)) return null;
        const off = lit.start + 1;
        const toks = tokensOf([' '.repeat(off) + body], 0, 1).map(t => ({ ...t, line, col: t.col, end: t.end }));
        const p = prefixOf((orig[line] || '').slice(off, col));
        return analyzeStatement(toks.map(t => ({ ...t, line })), line, col, p);
    }

    const lines = blank(text).split(/\r?\n/);
    const st = statementLines(lines, line);
    if (!st) return null;
    // is the cursor in a comment? (blank() erased it) - compare against the original
    const origPrefix = (orig[line] || '').slice(0, col);
    if (/#|--|\{/.test(origPrefix) && (lines[line] || '').slice(0, col).trim() !== origPrefix.trim() && !/["']/.test(origPrefix)) return null;
    const toks = tokensOf(lines, st.start, st.end);
    return analyzeStatement(toks, line, col, prefixOf((lines[line] || '').slice(0, col)));
}

/** Tables referenced by the SQL statement around a position (for hover), or null when not in SQL. */
function sqlTablesAt(text, line, col) {
    const orig = text.split(/\r?\n/);
    const lit = inString(orig[line] || '', col);
    if (lit) {
        const rest = (orig[line] || '').slice(lit.start + 1);
        const e = rest.indexOf(lit.quote);
        const body = e >= 0 ? rest.slice(0, e) : rest;
        if (!/^\s*(select|insert|update|delete)\b/i.test(body)) return null;
        return tablesIn(tokensOf([body], 0, 1));
    }
    const lines = blank(text).split(/\r?\n/);
    const st = statementLines(lines, line);
    return st ? tablesIn(tokensOf(lines, st.start, st.end)) : null;
}

module.exports = { derivedTable, declaredColumns, sqlContextAt, sqlTablesAt, tablesIn, tokensOf, statementLines, likeContext };

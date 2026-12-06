'use strict';
/**
 * IntelliSense logic with no dependency on the VS Code API (so it is unit-testable):
 * what the cursor is in, what can be completed there, the signature being typed, and what a name refers to.
 *
 * Positions are 0-based {line, col}. `functions` is the workspace's function list:
 *   [{name, kind, params:[{name,type}], file, line}]   (see scope.analyze)
 */
const { analyze: analyzeText, variablesAt, fieldsOf } = require('./scope');
const { mergeResolved, resolveGlobals } = require('./resolve');
const { sqlContextAt, sqlTablesAt } = require('./sqlcontext');
const { blank } = require('./symbols');
const BUILTINS = require('./builtins');
const BUILTIN_NAMES = require('./builtin-names.json');
const KEYWORDS = require('./keywords.json');

const SQL_KEYWORDS = ['select', 'from', 'where', 'and', 'or', 'not', 'in', 'between', 'like', 'matches', 'is null', 'is not null', 'order by', 'group by',
    'having', 'union', 'distinct', 'unique', 'as', 'join', 'left join', 'outer', 'on', 'asc', 'desc', 'exists', 'into', 'values', 'set'];
const SQL_TYPES = ['char(', 'varchar(', 'nchar(', 'nvarchar(', 'lvarchar(', 'smallint', 'integer', 'int', 'bigint', 'int8', 'serial', 'serial8', 'bigserial',
    'decimal(', 'money(', 'float', 'smallfloat', 'real', 'double precision', 'date', 'datetime year to second', 'interval day to second', 'boolean', 'text', 'byte', 'blob', 'clob'];
const SQL_FUNCTIONS = ['count(*)', 'count(', 'sum(', 'avg(', 'min(', 'max(', 'today', 'current', 'length(', 'trim(', 'upper(', 'lower(', 'nvl(', 'decode(',
    'year(', 'month(', 'day(', 'mdy(', 'extend('];

const lc = s => s.toLowerCase();

/** Scope model of the text, with LIKE types overlaid from the compiler when we have them. */
const analyze = (text, resolved) => mergeResolved(analyzeText(text), resolved);

/** True when the position is inside a comment or a string literal. */
function inLiteralOrComment(text, line, col) {
    const lines = text.split(/\r?\n/);
    let block = false;
    for (let l = 0; l <= line && l < lines.length; l++) {
        const s = lines[l];
        const end = l === line ? col : s.length;
        let q = null;
        for (let c = 0; c < end; c++) {
            const ch = s[c];
            if (block) { if (ch === '}') block = false; continue; }
            if (q) { if (ch === '\\') c++; else if (ch === q) q = null; continue; }
            if (ch === '{') block = true;
            else if (ch === '"' || ch === "'") q = ch;
            else if (ch === '#' || (ch === '-' && s[c + 1] === '-')) { if (l === line) return true; break; }   // rest of the line is a comment
        }
        if (l === line) return block || q !== null;
    }
    return false;
}

// where a form field (or screen record) name is expected
const FORM_FIELD_CONTEXT = [
    /\b(?:next|before|after)\s+field\s+(?:[\w.]+\s*,\s*)*(\w*)$/i,
    /^\s*(?:display(?:\s+array)?|input(?:\s+array)?|construct|clear|options\s+\w+)\b.*\b(?:to|from|by\s+name|field|clear)\s+(?:[\w.\[\]]+\s*,\s*)*(\w*)$/i,
    /^\s*clear\s+(?:[\w.]+\s*,\s*)*(\w*)$/i,
    /\b(?:field_touched|get_fldbuf|fgl_dialog_setcursor|fgl_dialog_getfieldname)\s*\(\s*(?:[\w.]+\s*,\s*)*(\w*)$/i,
];

/** Start column of the dotted chain ending at `col`, stepping over subscripts: arr[i + 1].city */
function chainStart(ln, col) {
    let s = col;
    for (;;) {
        if (s > 0 && /[\w.]/.test(ln[s - 1])) { s--; continue; }
        if (s > 0 && ln[s - 1] === ']') {
            let depth = 0, k = s - 1;
            for (; k >= 0; k--) { if (ln[k] === ']') depth++; else if (ln[k] === '[' && --depth === 0) break; }
            if (k > 0 && /\w/.test(ln[k - 1])) { s = k; continue; }
        }
        return s;
    }
}

/** What is being typed at the cursor. */
function contextAt(text, line, col) {
    if (inLiteralOrComment(text, line, col)) return { kind: 'none' };
    const lines = text.split(/\r?\n/);
    const prefix = (lines[line] || '').slice(0, col);
    let m;
    if ((m = /((?:[A-Za-z_]\w*(?:\[[^\]]*\])?\.)+)(\w*)$/.exec(prefix))) {
        return { kind: 'member', chain: m[1].slice(0, -1).split('.').map(p => p.replace(/\[.*$/, '')), prefix: m[2] };
    }
    if ((m = /\bcall\s+(\w*)$/i.exec(prefix))) return { kind: 'call', prefix: m[1] };
    if ((m = FORM_FIELD_CONTEXT.find(re => re.test(prefix)) && FORM_FIELD_CONTEXT.find(re => re.test(prefix)).exec(prefix))) return { kind: 'formfield', prefix: m[1] };
    if ((m = /^\s*define\b[\w\s,]*?\b[A-Za-z_]\w*\s+(\w*)$/i.exec(prefix)) && !/\brecord\b|\barray\b/i.test(prefix)) return { kind: 'type', prefix: m[1] };
    m = /(\w*)$/.exec(prefix);
    return { kind: 'general', prefix: m ? m[1] : '' };
}

const sigText = (name, params) => `${name}(${params.map(p => typeof p === 'string' ? p : (p.type ? `${p.name} ${p.type}` : p.name)).join(', ')})`;

function snippetFor(name, params) {
    return params.length ? `${name}(${params.map((p, i) => '${' + (i + 1) + ':' + (typeof p === 'string' ? p : p.name) + '}').join(', ')})` : `${name}()`;
}

const tableOf = (schema, name) => (schema && schema.tables ? schema.tables.get(lc(name)) : null);

/** A table reference of a statement as a schema-like table; derived tables get the columns their subselect exposes. */
function refTable(ref, schema, depth = 0) {
    if (!ref.derived) return tableOf(schema, ref.name);
    const columns = ref.derived.cols.map(name => ({ name, type: '' }));
    if (depth < 4) for (const st of ref.derived.stars) {
        for (const inner of ref.derived.inner) {
            if (st.qualifier && lc(st.qualifier) !== lc(inner.alias || inner.name) && lc(st.qualifier) !== lc(inner.name)) continue;
            const t = refTable(inner, schema, depth + 1);
            if (t) for (const c of t.columns) if (!columns.some(x => lc(x.name) === lc(c.name))) columns.push(c);
        }
    }
    return { name: ref.alias || ref.name, kind: 'derived table', columns };
}

/** Resolve "alias" or "table" (as used in a statement) to a schema table. */
function resolveQualifier(q, statementTables, schema) {
    const ref = (statementTables || []).find(t => t.alias && lc(t.alias) === lc(q)) || (statementTables || []).find(t => lc(t.name) === lc(q));
    return ref ? refTable(ref, schema) : tableOf(schema, q);
}

const columnItem = (c, t, showTable) => ({ label: c.name, kind: 'column', detail: `${showTable ? t.name + '.' : ''}${c.type}${c.notNull ? ' not null' : ''}`, sort: '0' + c.name });
const tableItem = t => ({ label: t.name, kind: 'table', detail: `${t.kind}, ${t.columns.length} columns`, sort: '0' + t.name });

/**
 * Items for a position inside SQL. Returns null when the SQL context does not apply to the schema (for example
 * `rec.` where rec is a 4GL record, not a table), so the caller falls back to ordinary completion.
 */
function sqlCompletions(sql, schema, vars) {
    const items = [];
    if (sql.kind === 'tables' || sql.kind === 'like-tables') {
        for (const t of schema.tables.values()) items.push(tableItem(t));
        return items;
    }
    if (sql.kind === 'like-columns') {
        const t = tableOf(schema, sql.table);
        if (!t) return null;
        items.push({ label: '*', kind: 'column', detail: `all ${t.columns.length} columns of ${t.name}`, sort: '0*' });
        for (const c of t.columns) items.push(columnItem(c, t, false));
        return items;
    }
    if (sql.kind === 'qualified') {
        const t = resolveQualifier(sql.qualifier, sql.tables, schema);
        if (!t) return null;
        items.push({ label: '*', kind: 'column', detail: `all columns of ${t.name}`, sort: '0*' });
        for (const c of t.columns) items.push(columnItem(c, t, false));
        return items;
    }
    if (sql.kind === 'columns') {
        const known = (sql.tables || []).map(r => ({ r, t: refTable(r, schema) })).filter(x => x.t);
        const many = known.length > 1;
        for (const { r, t } of known) {
            for (const c of t.columns) items.push(columnItem(c, t, many));
            items.push({ label: r.alias || r.name, kind: 'table', detail: r.alias ? `alias of ${t.name}` : t.kind, insertText: (r.alias || r.name) + '.', sort: '2' + (r.alias || r.name) });
        }
        for (const v of vars) items.push({ label: v.name, kind: 'variable', detail: `host variable: ${v.type}`.trim(), sort: '1' + v.name });
        for (const f of SQL_FUNCTIONS) items.push({ label: f, kind: 'builtin', detail: 'SQL', sort: '3' + f });
        return items;
    }
    if (sql.kind === 'none') return [];
    if (sql.kind === 'newname') return sql.words.map(k => ({ label: k, kind: 'keyword', sort: '0' + k }));
    if (sql.kind === 'ddl-words') return sql.words.map(k => ({ label: k, kind: 'keyword', sort: '0' + k }));
    if (sql.kind === 'sqltypes') return SQL_TYPES.map(k => ({ label: k, kind: 'type', sort: '0' + k }));
    if (sql.kind === 'declared-columns') return sql.columns.map(c => ({ label: c.name, kind: 'column', detail: c.type, sort: '0' + c.name }));
    if (sql.kind === 'table-columns') {
        const t = tableOf(schema, sql.table);
        return t ? t.columns.map(c => columnItem(c, t, false)) : [];
    }
    if (sql.kind === 'keywords') {
        for (const k of SQL_KEYWORDS) items.push({ label: k, kind: 'keyword', sort: '0' + k });
        return items;
    }
    return null;
}

/**
 * Completion candidates at a position.
 * @returns {{label, kind, detail?, documentation?, insertText?, snippet?:boolean, sort:string}[]}
 */
function completionsAt(text, line, col, { functions = [], globals = [], resolved = null, schema = null, forms = { fields: [], screenRecords: [], formFiles: [] }, expected = null } = {}) {
    const ctx = contextAt(text, line, col);
    const model = analyze(text, resolved);
    const vars = variablesAt(model, line, resolveGlobals(globals, resolved));
    const items = [];

    // Inside an SQL statement (or "like table.col") complete from the database schema. This runs before the
    // "not in a string" check: SQL held in a string (PREPARE) is completed too.
    if (schema && schema.tables && schema.tables.size) {
        const sql = sqlContextAt(text, line, col);
        if (sql) { const r = sqlCompletions(sql, schema, vars); if (r) return r; }
    }
    // the form name in OPEN FORM f FROM "|" / WITH FORM "|"
    {
        const prefixText = (text.split(/\r?\n/)[line] || '').slice(0, col);
        if (/\b(?:open\s+form\s+\w+\s+from|with\s+form)\s+"[\w./-]*$/i.test(prefixText)) {
            return forms.formFiles.map(n => ({ label: n, kind: 'file', detail: 'form (.per)', sort: '0' + n }));
        }
    }
    if (ctx.kind === 'none') return [];
    if (ctx.kind === 'formfield') {
        for (const f of forms.fields) items.push({ label: f.name, kind: 'field', detail: `${f.source} (${f.form})`, sort: '0' + f.name });
        for (const r of forms.screenRecords) items.push({ label: r.name, kind: 'field', detail: `screen record (${r.form})`, insertText: r.name, sort: '1' + r.name });
        for (const v of vars) items.push({ label: v.name, kind: 'variable', detail: `${v.scope} ${v.type}`.trim(), sort: '2' + v.name });
        return items;
    }

    if (ctx.kind === 'member') {
        const r = fieldsOf(vars, ctx.chain);
        if (r && r.fields) for (const f of r.fields) items.push({ label: f.name, kind: 'field', detail: f.type, sort: '0' + f.name });
        return items;
    }
    if (ctx.kind === 'type' && expected && expected.keywords.length) {
        for (const k of expected.keywords) items.push({ label: k, kind: 'type', sort: '0' + k });      // what the grammar accepts after the name
        return items;
    }
    if (ctx.kind === 'type') {
        for (const t of KEYWORDS.types) items.push({ label: lc(t), kind: 'type', sort: '0' + t });
        return items;
    }

    const addFunctions = () => {
        const seen = new Set();
        for (const fn of [...model.functions.filter(f => f.kind !== 'main'), ...functions]) {
            if (fn.kind === 'main' || seen.has(lc(fn.name))) continue;
            seen.add(lc(fn.name));
            items.push({ label: fn.name, kind: 'function', detail: sigText(fn.name, fn.params || []), insertText: snippetFor(fn.name, fn.params || []), snippet: true, sort: '1' + fn.name });
        }
        for (const b of BUILTINS) {
            if (seen.has(b.name)) continue;
            seen.add(b.name);
            items.push({ label: b.name, kind: 'builtin', detail: sigText(b.name, b.params) + (b.returns ? ' → ' + b.returns : ''), documentation: b.doc, insertText: snippetFor(b.name, b.params), snippet: true, sort: '2' + b.name });
        }
        for (const n of BUILTIN_NAMES) if (!seen.has(n)) { seen.add(n); items.push({ label: n, kind: 'builtin', detail: 'built-in function', sort: '3' + n }); }
    };

    if (ctx.kind === 'call') { addFunctions(); return items; }

    if (expected && ctx.kind === 'general') {
        // The parser says what may come next: keywords that are valid here, and names only where an operand fits.
        const operand = expected.classes.has('identifier');
        if (operand) { for (const v of vars) items.push({ label: v.name, kind: 'variable', detail: `${v.scope} ${v.type}`.trim(), sort: '0' + v.name }); addFunctions(); }
        for (const k of expected.keywords) items.push({ label: k, kind: 'keyword', detail: 'valid here', sort: '3' + k });
        if (expected.classes.has('user_type') || expected.classes.has('datatype_name')) for (const t of KEYWORDS.types) if (!expected.keywords.includes(lc(t))) items.push({ label: lc(t), kind: 'type', sort: '2' + t });
        return items;
    }
    for (const v of vars) items.push({ label: v.name, kind: 'variable', detail: `${v.scope} ${v.type}`.trim(), sort: '0' + v.name });
    addFunctions();
    for (const k of KEYWORDS.constants) items.push({ label: lc(k), kind: 'constant', sort: '4' + k });
    for (const k of [...KEYWORDS.control, ...KEYWORDS.sql, ...KEYWORDS.ui]) items.push({ label: lc(k), kind: 'keyword', sort: '5' + k });
    return items;
}

/** The function call being typed: name and which argument the cursor is in. */
function callAt(text, line, col) {
    if (inLiteralOrComment(text, line, col)) return null;
    const lines = blank(text).split(/\r?\n/);
    let depth = 0, commas = 0;
    for (let l = line; l >= 0 && line - l < 25; l--) {
        const s = lines[l] || '';
        for (let c = (l === line ? col : s.length) - 1; c >= 0; c--) {
            const ch = s[c];
            if (ch === ')' || ch === ']') depth++;
            else if (ch === '[') { if (depth > 0) depth--; }
            else if (ch === '(') {
                if (depth > 0) { depth--; continue; }
                const m = /([A-Za-z_]\w*)\s*$/.exec(s.slice(0, c));
                return m ? { name: m[1], activeParameter: commas } : null;
            } else if (ch === ',' && depth === 0) commas++;
        }
    }
    return null;
}

function signatureAt(text, line, col, { functions = [], resolved = null } = {}) {
    const call = callAt(text, line, col);
    if (!call) return null;
    const model = analyze(text, resolved);
    const fn = [...model.functions, ...functions].find(f => f.kind !== 'main' && lc(f.name) === lc(call.name));
    if (fn) {
        const params = fn.params || [];
        return { label: sigText(fn.name, params), parameters: params.map(p => (p.type ? `${p.name} ${p.type}` : p.name)), activeParameter: Math.min(call.activeParameter, Math.max(0, params.length - 1)), documentation: '' };
    }
    const b = BUILTINS.find(x => x.name === lc(call.name));
    if (b) return { label: sigText(b.name, b.params) + (b.returns ? ' → ' + b.returns : ''), parameters: b.params, activeParameter: Math.min(call.activeParameter, Math.max(0, b.params.length - 1)), documentation: b.doc };
    return null;
}

/** A table or column named inside an SQL statement (or a like clause), for hover. */
function sqlSymbolAt(text, line, col, chain, upTo, schema) {
    const stmt = sqlTablesAt(text, line, col) || [];
    const parts = chain.slice(0, Math.max(1, upTo));
    const word = parts[parts.length - 1];
    if (parts.length === 1) {
        const t = tableOf(schema, word);
        if (t && (stmt.some(r => lc(r.name) === lc(word)) || /\blike\s+\w*$/i.test((text.split(/\r?\n/)[line] || '').slice(0, col)))) {
            return { kind: 'table', name: t.name, detail: `${t.kind} with ${t.columns.length} columns: ${t.columns.slice(0, 8).map(c => c.name).join(', ')}${t.columns.length > 8 ? ', ...' : ''}` };
        }
        for (const r of stmt) {                                           // an unqualified column of a table in the statement
            const tt = refTable(r, schema);
            const c = tt && tt.columns.find(x => lc(x.name) === lc(word));
            if (c) return { kind: 'column', name: c.name, type: c.type + (c.notNull ? ' not null' : ''), table: tt.name };
        }
        return null;
    }
    const tt = resolveQualifier(parts[parts.length - 2], stmt, schema);
    const c = tt && tt.columns.find(x => lc(x.name) === lc(word));
    return c ? { kind: 'column', name: c.name, type: c.type + (c.notNull ? ' not null' : ''), table: tt.name } : null;
}

/** What the identifier under the cursor refers to (for hover and go to definition). */
function symbolAt(text, line, col, { functions = [], globals = [], resolved = null, schema = null } = {}) {
    if (inLiteralOrComment(text, line, col)) return null;
    const ln = text.split(/\r?\n/)[line] || '';
    // widen to the dotted chain around the cursor: rec.field
    const s = chainStart(ln, col);
    let e = col;
    while (e < ln.length && /\w/.test(ln[e])) e++;
    const chain = ln.slice(s, e).replace(/\[[^\]]*\]/g, '').split('.').filter(Boolean);
    if (!chain.length) return null;
    const upTo = ln.slice(s, col).split('.').length;           // which part of the chain the cursor is on
    const parts = chain.slice(0, Math.max(1, upTo));
    const model = analyze(text, resolved);
    const vars = variablesAt(model, line, resolveGlobals(globals, resolved));
    const r = fieldsOf(vars, parts);
    if (r) return { kind: parts.length > 1 ? 'field' : 'variable', name: r.variable.name, type: r.variable.type, scope: parts.length > 1 ? 'field' : (vars.find(v => lc(v.name) === lc(parts[0])) || {}).scope, line: r.variable.line, column: r.variable.column, file: r.variable.file, local: parts.length === 1 };
    const name = parts[parts.length - 1];
    const sqlHit = schema ? sqlSymbolAt(text, line, col, chain, upTo, schema) : null;
    if (sqlHit) return sqlHit;
    const fn = [...model.functions, ...functions].find(f => f.kind !== 'main' && lc(f.name) === lc(name));
    if (fn) return { kind: 'function', name: fn.name, signature: sigText(fn.name, fn.params || []), file: fn.file, line: fn.line };
    const b = BUILTINS.find(x => x.name === lc(name));
    if (b) return { kind: 'builtin', name: b.name, signature: sigText(b.name, b.params) + (b.returns ? ' → ' + b.returns : ''), documentation: b.doc };
    return null;
}

/**
 * Completion in a form (.per): keywords the form grammar accepts at the cursor (`expected`, from fcompile's parser),
 * table names where a name is accepted, and the columns of a table after `table.`.
 */
function formCompletionsAt(text, line, col, { expected = null, schema = null } = {}) {
    const prefix = (text.split(/\r?\n/)[line] || '').slice(0, col);
    if (/(#|--).*$/.test(prefix) || inLiteralOrComment(text, line, col)) return [];
    const items = [];
    const m = /([A-Za-z_]\w*)\.(\w*)$/.exec(prefix);
    if (m) {
        const t = schema && schema.tables ? tableOf(schema, m[1]) : null;
        if (t) for (const c of t.columns) items.push(columnItem(c, t, false));
        if (lc(m[1]) === 'formonly') return items;
        return items;
    }
    if (expected) {
        for (const k of expected.keywords) items.push({ label: k, kind: 'keyword', detail: 'valid here', sort: '1' + k });
        if (expected.classes.has('identifier') && schema && schema.tables) for (const t of schema.tables.values()) items.push(tableItem(t));
        if (expected.classes.has('identifier')) items.push({ label: 'formonly', kind: 'keyword', detail: 'field not tied to a column', sort: '2formonly' });
    }
    return items;
}

module.exports = { formCompletionsAt, chainStart, contextAt, completionsAt, signatureAt, symbolAt, callAt, inLiteralOrComment };

'use strict';
/**
 * Reads the compiler's own, fully resolved view of a module: the XML written by the WRITE lex backend
 * (A4GL_LEXTYPE=WRITE A4GL_PACKER=XML OVERRIDE_PACKER_OUTPUT=<file> 4glc module.4gl).
 *
 * That file contains every variable with its real type - including the columns of `record like table.*` and
 * the type of `like table.column` variables, which only the compiler (with a database connection) can know.
 * We extract just the variables:  { module: [Var], imported: [Var], functions: {name: [Var]} }
 *   Var = { name, type, line, defsrc?, fields?: [Var] }          (same shape as scope.js)
 */

const DTYPE = {
    0: 'char', 1: 'smallint', 2: 'integer', 3: 'float', 4: 'smallfloat', 5: 'decimal', 6: 'serial', 7: 'date', 8: 'money',
    10: 'datetime', 11: 'byte', 12: 'text', 13: 'varchar', 14: 'interval', 15: 'nchar', 16: 'nvarchar', 17: 'int8',
    18: 'serial8', 43: 'lvarchar', 45: 'boolean', 52: 'bigint', 53: 'bigserial',
};
const QUAL = { 1: 'year', 2: 'month', 3: 'day', 4: 'hour', 5: 'minute', 6: 'second' };

function unescapeXml(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

/** Minimal XML parser for the packer's output: elements with attributes, text only inside ATTR elements. */
function parseXml(xml) {
    const root = { tag: '#root', attrs: {}, children: [], text: '' };
    const stack = [root];
    const re = /<(\/?)([A-Za-z_][\w.-]*)((?:\s+[\w.-]+="[^"]*")*)\s*(\/?)>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|([^<]+)/g;
    let m;
    while ((m = re.exec(xml))) {
        if (m[5] !== undefined) { const top = stack[stack.length - 1]; if (m[5].trim()) top.text += unescapeXml(m[5].trim()); continue; }
        if (m[2] === undefined) continue;                                   // comment / processing instruction
        if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
        const attrs = {};
        for (const a of m[3].matchAll(/([\w.-]+)="([^"]*)"/g)) attrs[a[1]] = unescapeXml(a[2]);
        const node = { tag: m[2], attrs, children: [], text: '' };
        stack[stack.length - 1].children.push(node);
        if (!m[4]) stack.push(node);
    }
    return root.children[0] || null;
}

const kids = (n, tag, name) => (n ? n.children.filter(c => (!tag || c.tag === tag) && (!name || c.attrs.NAME === name)) : []);
const kid = (n, tag, name) => kids(n, tag, name)[0] || null;
const attrText = (n, name) => { const a = kid(n, 'ATTR', name); return a ? a.text : ''; };
const attrInt = (n, name) => { const v = parseInt(attrText(n, name), 10); return isNaN(v) ? 0 : v; };

function describeDatetime(size, base) {
    const start = QUAL[size >> 4], endCode = size & 15;
    const end = endCode >= 7 ? `fraction(${endCode - 6})` : QUAL[endCode];
    return start && end ? `${base} ${start} to ${end}` : base;
}

/** "decimal(10,2)", "varchar(128)", "datetime year to second" ... from a datatype code and size. */
function typeText(dtype, dims) {
    const code = dtype & 255;
    const base = DTYPE[code] || `type${code}`;
    const size = dims[0] || 0;
    switch (code) {
        case 0: case 13: case 15: case 16: case 43: return size ? `${base}(${size})` : base;
        case 5: case 8: {
            const prec = size >> 8, scale = size & 255;
            return prec ? (code === 8 || scale !== 255 ? `${base}(${prec},${scale})` : `${base}(${prec})`) : base;
        }
        case 10: case 14: return describeDatetime(size, base);
        default: return base;
    }
}

/** One STRUCT variable -> Var[] (a declaration with several names gives one Var each). */
function variablesOf(struct) {
    const names = kids(kid(kid(struct, 'STRUCT', 'names'), 'ARRAY', 'names'), 'STRUCT').map(s => attrText(s, 'name')).filter(Boolean);
    const defsrc = attrText(struct, 'defsrc');
    const line = attrInt(struct, 'lineno');
    const kind = attrInt(struct, 'variable_type');
    const data = kid(kid(struct, 'UNION', 'var_data'), 'STRUCT');
    const subs = kids(kid(struct, 'ARRAY', 'arr_subscripts'), 'ATTR').map(a => a.text).filter(Boolean);
    let type = '', fields;
    if (data && data.attrs.NAME === 'v_simple') {
        type = typeText(attrInt(data, 'datatype'), kids(kid(data, 'ARRAY', 'dimensions'), 'ATTR').map(a => parseInt(a.text, 10) || 0));
    } else if (data && data.attrs.NAME === 'v_record') {
        type = defsrc && /\.\*$|^\*/.test(defsrc) ? `record like ${defsrc}` : 'record';
        fields = variablesIn(kid(kid(data, 'ARRAY', 'variables') ? data : null, 'ARRAY', 'variables'));
    } else if (data && data.attrs.NAME === 'v_assoc') {
        type = 'associate array';
    } else if (kind === 5) type = 'object';
    if (subs.length) type = `array[${subs.join(',')}] of ${type}`;
    if (defsrc && kind === 0 && !/\.\*$/.test(defsrc)) type = `${type}`;      // like table.col: the resolved type is what matters
    return names.map(name => ({ name, type, line: Math.max(0, line - 1), column: 0, defsrc: defsrc || undefined, fields }));
}

/** Variables in an ARRAY element of 'variable' STRUCTs. */
function variablesIn(arrayNode) {
    const out = [];
    for (const s of kids(arrayNode, 'STRUCT', 'variable')) out.push(...variablesOf(s));
    return out;
}

const variableList = node => variablesIn(kid(kid(node, 'STRUCT', 'variables'), 'ARRAY', 'variables'));

/** Variables of a function_definition: the first variable_list that belongs to the function itself. */
function functionVariables(fn) {
    for (const c of fn.children) {
        if (c.tag === 'STRUCT' && c.attrs.NAME === 'variables' && c.attrs.TYPE === 'variable_list') return variablesIn(kid(c, 'ARRAY', 'variables'));
    }
    // fall back: shallow search (the layout differs slightly between versions)
    const stack = [...fn.children];
    while (stack.length) {
        const n = stack.shift();
        if (n.tag === 'STRUCT' && n.attrs.TYPE === 'variable_list') return variablesIn(kid(n, 'ARRAY', 'variables'));
        if (n.attrs && ['expression_list', 'commands', 'parameters'].includes(n.attrs.NAME)) continue;
        stack.push(...n.children);
    }
    return [];
}

function extractVariables(xml) {
    const root = parseXml(xml);
    const out = { module: [], imported: [], functions: {} };
    if (!root || root.attrs.NAME !== 'module_definition') return out;
    out.module = variableList(kid(root, 'STRUCT', 'module_variables'));
    out.imported = variableList(kid(root, 'STRUCT', 'imported_global_variables'));
    for (const entry of kids(kid(root, 'ARRAY', 'module_entries'), 'UNION', 'module_entry')) {
        for (const fn of kids(entry, 'STRUCT', 'function_definition')) {
            const name = attrText(fn, 'funcname');
            if (name) out.functions[name.toLowerCase()] = functionVariables(fn);
        }
    }
    return out;
}

module.exports = { parseXml, extractVariables, typeText, describeDatetime };

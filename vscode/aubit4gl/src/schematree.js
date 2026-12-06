'use strict';
/**
 * The database schema as a tree for the Explorer view (database -> tables and views -> columns), and helpers for the view's
 * commands. No dependency on the VS Code API. Schema = {database, tables: Map<lowercase, {name, owner, kind, columns:[{name,type,notNull}]}>}.
 */
const byName = (a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());

/** @returns {{kind:'table'|'view', label, description, tooltip, name, columns}[]}  one entry per table/view, tables first */
function tableNodes(schema) {
    if (!schema || !schema.tables) return [];
    const all = [...schema.tables.values()];
    const tables = all.filter(t => t.kind !== 'view').sort(byName), views = all.filter(t => t.kind === 'view').sort(byName);
    return [...tables, ...views].map(t => ({
        kind: t.kind === 'view' ? 'view' : 'table', label: t.name, name: t.name, columns: t.columns,
        description: `${t.columns.length} column${t.columns.length === 1 ? '' : 's'}${t.owner ? ' · ' + t.owner : ''}`,
        tooltip: `${t.kind} ${t.name}\n${t.columns.map(c => `  ${c.name} ${c.type}${c.notNull ? ' not null' : ''}`).join('\n')}`,
    }));
}

function columnNodes(table) {
    return (table.columns || []).map(c => ({ kind: 'column', label: c.name, name: c.name, table: table.name, description: `${c.type}${c.notNull ? ' · not null' : ''}`.trim(), tooltip: `${table.name}.${c.name} ${c.type}${c.notNull ? ' not null' : ''}` }));
}

/** A CREATE TABLE statement for the table (what the view's "Copy DDL" puts on the clipboard). */
function ddlOf(table) {
    const cols = (table.columns || []).map(c => `  ${c.name} ${c.type}${c.notNull ? ' not null' : ''}`.trimEnd());
    return `create table ${table.name} (\n${cols.join(',\n')}\n);\n`;
}

/** 4GL lines that declare a record holding the table's columns, one variable per column ("define x like t.c"). */
function defineLike(table) {
    return `define ${table.name.replace(/[^\w]/g, '_')} record like ${table.name}.*\n`;
}

module.exports = { tableNodes, columnNodes, ddlOf, defineLike };

'use strict';
/**
 * Editing the SCREEN layout of a form (.per) text by moving and resizing fields, as the form preview's drag handles do. No VS Code API.
 *
 * The layout is a grid of characters between the `{` and `}` after SCREEN; a field is written `[tag   ]` and its position is the
 * position of the `[`. Moving a field overwrites cells, so it is only allowed where the target cells are blank (or part of the same
 * field) and inside the screen size. Resizing grows or shrinks the blank padding before the `]`; the field cannot be narrower than
 * its tag. Everything returns whole-line edits: {line, text} replaces that line.
 */

/** Index of the first layout row (the line after the one holding the opening brace), or -1. */
function layoutStart(lines) {
    let seenScreen = false;
    for (let i = 0; i < lines.length; i++) {
        const l = lines[i].replace(/(#|--).*$/, '');
        if (/^\s*screen\b/i.test(l)) seenScreen = true;
        if (seenScreen && l.includes('{')) return i + 1;
        if (/^\s*(attributes|instructions|tables|end)\b/i.test(l) && seenScreen) return -1;
    }
    return -1;
}

function layoutEnd(lines, start) {
    for (let i = start; i < lines.length; i++) if (/^\s*\}/.test(lines[i]) || (/\}/.test(lines[i].replace(/\[[^\]]*\]/g, '')) && !/\{/.test(lines[i]))) return i;
    return lines.length;
}

/** `screen size H by W`: the largest allowed row count and column count, or null when the form does not say. */
function screenSize(lines) {
    for (const l of lines) { const m = /^\s*screen\s+size\s+(\d+)\s+by\s+(\d+)/i.exec(l); if (m) return { rows: +m[1], cols: +m[2] }; }
    return null;
}

const pad = (s, n) => (s.length < n ? s + ' '.repeat(n - s.length) : s);

/** The field whose `[` is at (row, col) of the layout: {text, width} (text includes both brackets), or null. */
function fieldAt(lines, start, row, col) {
    const line = lines[start + row];
    if (line === undefined || line[col] !== '[') return null;
    const end = line.indexOf(']', col);
    if (end < 0) return null;
    return { text: line.slice(col, end + 1), width: end - col + 1 };
}

/**
 * Move the field at (row, col) by (dx, dy) cells.
 * @returns {{error:string}|{edits:{line:number, text:string}[]}}
 */
function moveField(perText, row, col, dx, dy) {
    const lines = perText.split(/\r?\n/);
    const start = layoutStart(lines);
    if (start < 0) return { error: 'No SCREEN layout found.' };
    const f = fieldAt(lines, start, row, col);
    if (!f) return { error: 'No field at that position.' };
    const nr = row + dy, nc = col + dx;
    const end = layoutEnd(lines, start);
    if (nr < 0 || nc < 0 || start + nr >= end) return { error: 'That is outside the layout.' };
    const size = screenSize(lines);
    if (size && (nr >= size.rows || nc + f.width > size.cols)) return { error: `That is outside the screen (${size.rows} by ${size.cols}).` };
    // work on copies of the two rows
    const work = new Map();
    const get = r => (work.has(r) ? work.get(r) : lines[start + r]);
    // clear the old place
    work.set(row, pad(get(row), col + f.width).slice(0, col) + ' '.repeat(f.width) + pad(get(row), col + f.width).slice(col + f.width));
    // the target cells must be blank
    const target = pad(get(nr), nc + f.width);
    if (target.slice(nc, nc + f.width).trim() !== '') return { error: 'The target position is not free.' };
    work.set(nr, target.slice(0, nc) + f.text + target.slice(nc + f.width));
    const edits = [];
    for (const [r, text] of work) if (text.replace(/\s+$/, '') !== lines[start + r].replace(/\s+$/, '') || text !== lines[start + r]) edits.push({ line: start + r, text: text.replace(/\s+$/, '') });
    return { edits };
}

/** Make the field `dw` cells wider (or narrower): only the blank padding before `]` changes. */
function resizeField(perText, row, col, dw) {
    const lines = perText.split(/\r?\n/);
    const start = layoutStart(lines);
    if (start < 0) return { error: 'No SCREEN layout found.' };
    const f = fieldAt(lines, start, row, col);
    if (!f) return { error: 'No field at that position.' };
    const inner = f.text.slice(1, -1);
    const tag = inner.replace(/\s+$/, '');
    const width = inner.length + dw;
    if (width < Math.max(1, tag.length)) return { error: `A field cannot be narrower than its tag (${tag.length}).` };
    const size = screenSize(lines);
    if (size && col + width + 2 > size.cols) return { error: `That is outside the screen (${size.cols} columns).` };
    const line = lines[start + row];
    const after = line.slice(col + f.width);
    if (dw > 0 && after.slice(0, dw).trim() !== '') return { error: 'There is no room: the cells to the right are not blank.' };
    const text = line.slice(0, col) + '[' + pad(tag, width) + ']' + (dw > 0 ? after.slice(dw) : ' '.repeat(-dw) + after);
    return { edits: [{ line: start + row, text: text.replace(/\s+$/, '') }] };
}

/** Where a new ATTRIBUTES entry goes: after the last entry (the line holding the last `;` before INSTRUCTIONS or the end), or -1. */
function attributesInsertLine(lines) {
    let a = -1, last = -1;
    for (let i = 0; i < lines.length; i++) {
        const l = lines[i].replace(/(#|--).*$/, '');
        if (/^\s*attributes\b/i.test(l)) { a = i; last = i; continue; }
        if (a >= 0 && /^\s*instructions\b/i.test(l)) break;
        if (a >= 0 && /\S/.test(l)) last = i;
    }
    return a < 0 ? -1 : last + 1;
}

const IDENT = /^[A-Za-z_]\w*$/;

/**
 * Add a field at layout cell (row, col): `[tag      ]` in the layout (cells must be blank) and `tag = source;` in ATTRIBUTES.
 * @returns {{error:string}|{edits:{line:number, text:string, insert?:boolean}[]}}  insert: a new line before `line` (else replace `line`)
 */
function addField(perText, row, col, tag, width = 10, source = '') {
    if (!IDENT.test(tag)) return { error: `"${tag}" is not a valid field tag.` };
    const lines = perText.split(/\r?\n/);
    const start = layoutStart(lines);
    if (start < 0) return { error: 'No SCREEN layout found.' };
    const end = layoutEnd(lines, start);
    const size = screenSize(lines);
    const w = Math.max(width, tag.length);
    if (start + row >= end) return { error: 'That row is outside the layout.' };
    if (size && (row >= size.rows || col + w + 2 > size.cols)) return { error: `That is outside the screen (${size.rows} by ${size.cols}).` };
    if (formFieldTagUsed(lines, tag)) return { error: `A field called ${tag} already exists.` };
    const text = '[' + pad(tag, w) + ']';
    const target = pad(lines[start + row], col + text.length);
    if (target.slice(col, col + text.length).trim() !== '') return { error: 'The cells there are not free.' };
    const attr = attributesInsertLine(lines);
    const entry = `${tag} = ${source || 'formonly.' + tag};`;
    const edits = [{ line: start + row, text: (target.slice(0, col) + text + target.slice(col + text.length)).replace(/\s+$/, '') }];
    if (attr >= 0) edits.push({ line: attr, text: entry, insert: true });
    return { edits };
}

function formFieldTagUsed(lines, tag) {
    const re = new RegExp('(^|[\\[|;\\s])' + tag + '\\s*(=|\\]|\\||$)', 'i');
    return lines.some(l => re.test(l.replace(/(#|--).*$/, '')) && (/\[\s*[^\]]*\b/.test(l) || /^\s*\w+\s*=/.test(l)) && new RegExp('\\[\\s*' + tag + '\\b|^\\s*' + tag + '\\s*=', 'i').test(l));
}

module.exports = { moveField, resizeField, addField, layoutStart, attributesInsertLine };

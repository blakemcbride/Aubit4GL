'use strict';
/**
 * Renaming a form field consistently across the form and the 4GL code that uses it. No VS Code API.
 *
 * In the form (.per) a field tag appears in the SCREEN layout (`[tag   ]`, `[a|b]`), as the left side of an ATTRIBUTES entry
 * (`tag = table.column ...;`) and in INSTRUCTIONS (screen record lists). In 4GL code it appears only in field positions - after
 * NEXT/BEFORE/AFTER FIELD, DISPLAY ... TO, CLEAR, INPUT/CONSTRUCT ... FROM, and as the argument of INFIELD / FIELD_TOUCHED /
 * GET_FLDBUF ... - never as a variable (an INPUT BY NAME binds by the variable's name, which is the COLUMN, not the tag). A
 * `screen_record.tag` reference counts when screen_record is one of the form's screen records.
 *
 * A range is {line, col, length}, 0-based.
 */
const { blank } = require('./symbols');

const IDENT = /[A-Za-z_]\w*/g;

/** Positions of `name` (case-insensitive tag) in a form source. */
function formFieldRanges(perText, name) {
    const lines = perText.split(/\r?\n/);
    const out = [];
    const key = name.toLowerCase();
    let section = 'head';
    let inLayout = false;
    for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const bare = ln.replace(/(#|--).*$/, '');
        if (/^\s*screen\b/i.test(bare) && section === 'head') { section = 'screen'; }
        if (section === 'screen') {
            if (/\{/.test(bare) && !inLayout) inLayout = true;
            if (inLayout) {
                // bracketed tags: [tag     ] or [a|b|c]
                const re = /\[([^\]]*)\]/g;
                let m;
                while ((m = re.exec(ln))) {
                    let off = m.index + 1;
                    for (const part of m[1].split('|')) {
                        const t = /^(\s*)(\S+)/.exec(part);
                        if (t && t[2].toLowerCase() === key) out.push({ line: i, col: off + t[1].length, length: t[2].length });
                        off += part.length + 1;
                    }
                }
                if (/\}/.test(bare.replace(/\[[^\]]*\]/g, '')) && inLayout) { inLayout = false; section = 'after-screen'; }
                continue;
            }
        }
        if (/^\s*attributes\b/i.test(bare)) { section = 'attributes'; continue; }
        if (/^\s*instructions\b/i.test(bare)) { section = 'instructions'; continue; }
        if (/^\s*tables\b/i.test(bare)) { section = 'tables'; continue; }
        if (section === 'attributes') {
            // the tag is the first identifier of each statement (left of the "=")
            const m = /^(\s*)([A-Za-z_]\w*)\s*=/.exec(bare) || /(;\s*)([A-Za-z_]\w*)\s*=/.exec(bare);
            if (m && m[2].toLowerCase() === key) out.push({ line: i, col: bare.indexOf(m[2], m.index), length: m[2].length });
        } else if (section === 'instructions') {
            // identifiers not preceded by "." in a screen record list (a.b is table.column, not a tag - unless "tag" appears alone)
            let m;
            IDENT.lastIndex = 0;
            const code = bare.replace(/"[^"]*"/g, s => ' '.repeat(s.length));
            while ((m = IDENT.exec(code))) {
                if (m[0].toLowerCase() !== key) continue;
                if (code[m.index - 1] === '.' || code[m.index + m[0].length] === '.') continue;
                if (!/\(|,|\)/.test(code)) continue;
                out.push({ line: i, col: m.index, length: m[0].length });
            }
        }
    }
    return out;
}

const LIST = '((?:[\\w.\\[\\]*]+\\s*,\\s*)*[\\w.\\[\\]*]+)';
const FIELD_CONTEXTS = [
    new RegExp('\\b(?:next|before|after)\\s+field\\s+' + LIST, 'ig'),
    new RegExp('^\\s*display\\b[^\\n]*?\\bto\\s+' + LIST, 'ig'),
    new RegExp('^\\s*clear\\s+' + LIST, 'ig'),
    new RegExp('^\\s*(?:input|construct)\\b[^\\n]*?\\bfrom\\s+' + LIST, 'ig'),
    /\b(?:infield|field_touched|get_fldbuf|fgl_dialog_setcursor|fgl_buffertouched)\s*\(\s*([\w.]+(?:\s*,\s*[\w.]+)*)/ig,
];

/**
 * Field references in 4GL code: [{name, line, col, length}] for identifiers (in field positions) whose name is one of
 * `fieldNames` (the tags of the forms the module opens). `screenRecords` names make `rec.tag` count.
 */
function codeFieldRefs(codeText, fieldNames, screenRecords = []) {
    const names = new Set([...fieldNames].map(n => n.toLowerCase()));
    const recs = new Set(screenRecords.map(n => n.toLowerCase()));
    const lines = blank(codeText).split(/\r?\n/);
    const out = [];
    lines.forEach((ln, i) => {
        for (const re of FIELD_CONTEXTS) {
            re.lastIndex = 0;
            let m;
            while ((m = re.exec(ln))) {
                const listStart = m.index + m[0].lastIndexOf(m[1]);
                const id = /[A-Za-z_]\w*/g;
                let t;
                while ((t = id.exec(m[1]))) {
                    const word = t[0].toLowerCase();
                    const before = m[1][t.index - 1];
                    const col = listStart + t.index;
                    if (!names.has(word)) continue;
                    if (before === '.') {                                   // rec.tag: only a screen record's
                        const rec = /([A-Za-z_]\w*)\.$/.exec(m[1].slice(0, t.index));
                        if (!rec || !recs.has(rec[1].toLowerCase())) continue;
                    }
                    if (m[1][t.index + t[0].length] === '.') continue;       // tag.something: a record, not the field
                    if (!out.some(o => o.line === i && o.col === col)) out.push({ name: word, line: i, col, length: t[0].length });
                }
            }
        }
    });
    return out.sort((a, b) => a.line - b.line || a.col - b.col);
}

module.exports = { formFieldRanges, codeFieldRefs };

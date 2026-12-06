'use strict';
/**
 * "What can the grammar accept next?" from the compiler's own parser.
 *
 * 4glc, given A4GL_COMPLETE_FILE and input that ends at the cursor, stops when the parser asks for the token after
 * the last one and writes the set of tokens acceptable in that parser state (the same table the lexer uses to
 * tell a keyword from an identifier), one JSON object per line:
 *   {"state":175}   {"class":"identifier"}   {"token":"KW_IF","words":["IF"]}
 * This module turns that into completion data, and knows where to cut the text. Nothing here needs the VS Code API.
 */

/** The text up to the START of the word being typed, and that word. The rest of the file is dropped: only the
 *  tokens before the cursor decide what may follow, and code after it is often the broken part. */
function truncateAtCursor(text, line, col) {
    const lines = text.split(/\r?\n/);
    const cur = lines[line] || '';
    const prefix = (/[A-Za-z_]\w*$/.exec(cur.slice(0, col)) || [''])[0];
    const head = lines.slice(0, line);
    head.push(cur.slice(0, col - prefix.length));
    return { text: head.join('\n'), prefix };
}

/** The leading alphabetic words of a keyword spelling: ["COUNT","(","MULTIPLY",")"] -> "count". */
function spell(words) {
    const out = [];
    for (const w of words) { if (/^[A-Za-z][A-Za-z_]*$/.test(w)) out.push(w.toLowerCase()); else break; }
    return out.join(' ');
}

/** `errors` is how many errors the parser had reported before reaching the cursor; above 0 the state is not trustworthy.
 *  @returns {{state:number, errors:number, classes:Set<string>, keywords:string[]}|null} */
function parseExpected(output) {
    const classes = new Set(), keywords = new Set();
    let state = null, errors = 0, any = false;
    for (const ln of String(output).split(/\r?\n/)) {
        if (!ln.trim()) continue;
        let o;
        try { o = JSON.parse(ln); } catch (e) { continue; }
        any = true;
        if (o.state !== undefined) { state = o.state; errors = o.errors || 0; }
        else if (o.class) classes.add(o.class);
        else if (o.token) { const k = spell(o.words || []); if (k) keywords.add(k); }
    }
    return any ? { state, errors, classes, keywords: [...keywords].sort() } : null;
}

module.exports = { truncateAtCursor, parseExpected, spell };

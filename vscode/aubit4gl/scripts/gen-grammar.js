#!/usr/bin/env node
// Generates syntaxes/4gl.tmLanguage.json and per.tmLanguage.json from the compiler's own keyword
// lists, so the highlighting follows the language instead of a hand-kept list:
//   compilers/4glc/rules/data/kwords        (4GL tokens: "TOKEN  WORD WORD ...")
//   compilers/fcompile/screen.lex           (form compiler: quoted keywords at the start of a rule)
// Usage: node scripts/gen-grammar.js [path-to-aubit-trunk]
const fs = require('fs');
const path = require('path');
const TRUNK = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..'));

function words(file) {
    const set = new Set();
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        const rest = line.trim().split(/\s+/).slice(1).join(' ').replace(/"/g, '');
        for (const w of rest.split(/[^A-Za-z_0-9]+/)) {
            if (/^[A-Za-z][A-Za-z_0-9]{1,}$/.test(w)) set.add(w.toUpperCase());
        }
    }
    return set;
}
const k4gl = words(path.join(TRUNK, 'compilers/4glc/rules/data/kwords'));
const kper = new Set();
for (const line of fs.readFileSync(path.join(TRUNK, 'compilers/fcompile/screen.lex'), 'utf8').split('\n')) {
    const m = /^"([A-Za-z][A-Za-z_]*)"\s+\{/.exec(line);
    if (m) kper.add(m[1].toUpperCase());
}

// Single words that are reserved in practice. Words that are ALSO common variable names (name, first,
// last, page, row, step, format, group, order, error, next, ...) are matched only inside the phrases
// below, so `let name = first + size` stays plain.
const CONTROL = 'IF THEN ELSE ELIF END WHILE FOR FOREACH CASE WHEN OTHERWISE EXIT CONTINUE RETURN RETURNING GOTO CALL FUNCTION REPORT MAIN WHENEVER START FINISH PRINT PAUSE SKIP INPUT CONSTRUCT PROMPT MENU COMMAND DISPLAY ARRAY FROM TO BEFORE AFTER'.split(' ');
const PHRASES = ['BY NAME', 'ON EVERY ROW', 'ON LAST ROW', 'FIRST PAGE HEADER', 'PAGE HEADER', 'PAGE TRAILER', 'BEFORE GROUP OF', 'AFTER GROUP OF', 'WHENEVER ERROR', 'WHENEVER ANY ERROR', 'ON KEY', 'NEXT FIELD', 'NEXT OPTION', 'EXIT PROGRAM', 'CONTINUE FOR', 'CONTINUE WHILE', 'CONTINUE FOREACH', 'EXIT FOR', 'EXIT WHILE', 'EXIT FOREACH', 'EXIT MENU', 'EXIT INPUT', 'EXIT CONSTRUCT', 'OUTPUT TO REPORT', 'START REPORT', 'FINISH REPORT', 'SKIP TO TOP OF PAGE', 'ORDER BY', 'GROUP BY', 'ORDER EXTERNAL BY', 'ORDER BY'];
const TYPES = 'INTEGER INT SMALLINT CHAR CHARACTER VARCHAR LVARCHAR DECIMAL DEC NUMERIC MONEY FLOAT SMALLFLOAT REAL DOUBLE PRECISION DATE DATETIME INTERVAL BYTE TEXT SERIAL BIGINT INT8 SERIAL8 BIGSERIAL BOOLEAN RECORD LIKE ASSOCIATE DEFINE'.split(' ');
const SQL = 'SELECT INSERT UPDATE DELETE CREATE DROP ALTER TABLE INDEX VIEW WHERE ORDER GROUP HAVING JOIN OUTER UNION INTO VALUES SET DISTINCT UNIQUE COUNT SUM AVG MIN MAX LOAD UNLOAD DATABASE CLOSE OPEN FETCH DECLARE PREPARE EXECUTE CURSOR FREE COMMIT ROLLBACK BEGIN WORK LOCK UNLOCK TEMP'.split(' ');
const CONSTANTS = 'TRUE FALSE NULL NOTFOUND TODAY CURRENT SQLCA STATUS INT_FLAG QUIT_FLAG SQLCODE'.split(' ');
const UIWORDS = 'OPEN CLOSE WINDOW FORM SCREEN MESSAGE ATTRIBUTE ATTRIBUTES BORDER COLOR RED GREEN YELLOW BLUE MAGENTA CYAN WHITE BLACK REVERSE UNDERLINE BOLD BLINK DIM INVISIBLE AT CLEAR OPTIONS FIELD FIELDS WITHOUT DEFAULTS HELP ACCEPT INTERRUPT KEY'.split(' ');

const alt = list => '\\b(' + [...new Set(list)].sort((a, b) => b.length - a.length).join('|') + ')\\b';

const grammar4gl = {
    $schema: 'https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json',
    name: 'Aubit 4GL',
    scopeName: 'source.aubit4gl',
    patterns: [
        { include: '#comments' }, { include: '#strings' }, { include: '#definitions' },
        { include: '#numbers' }, { include: '#constants' }, { include: '#types' }, { include: '#phrases' },
        { include: '#control' }, { include: '#sql' }, { include: '#keywords' }, { include: '#operators' },
        { include: '#calls' },
    ],
    repository: {
        comments: { patterns: [
            { name: 'comment.block.aubit4gl', begin: '\\{', end: '\\}' },
            { name: 'comment.line.number-sign.aubit4gl', match: '#.*$' },
            { name: 'comment.line.double-dash.aubit4gl', match: '--.*$' },
        ] },
        strings: { patterns: [
            { name: 'string.quoted.double.aubit4gl', begin: '"', end: '"', patterns: [{ name: 'constant.character.escape.aubit4gl', match: '\\\\.' }] },
            { name: 'string.quoted.single.aubit4gl', begin: "'", end: "'" },
        ] },
        definitions: { patterns: [
            { match: '(?i)\\b(function|report)\\s+([A-Za-z_][A-Za-z_0-9]*)', captures: { 1: { name: 'keyword.control.aubit4gl' }, 2: { name: 'entity.name.function.aubit4gl' } } },
        ] },
        numbers: { patterns: [{ name: 'constant.numeric.aubit4gl', match: '\\b\\d+(\\.\\d+)?\\b' }] },
        constants: { patterns: [{ name: 'constant.language.aubit4gl', match: '(?i)' + alt(CONSTANTS) }] },
        types: { patterns: [{ name: 'storage.type.aubit4gl', match: '(?i)' + alt(TYPES) }] },
        phrases: { patterns: [{ name: 'keyword.control.aubit4gl', match: '(?i)\\b(' + [...new Set(PHRASES)].sort((a, b) => b.length - a.length).map(p => p.replace(/ /g, '\\s+')).join('|') + ')\\b' }] },
        control: { patterns: [{ name: 'keyword.control.aubit4gl', match: '(?i)' + alt(CONTROL) }] },
        sql: { patterns: [{ name: 'keyword.other.sql.aubit4gl', match: '(?i)' + alt(SQL) }] },
        // only the curated UI words: the full token list contains ordinary words (name, first, size...)
        // that would colour variable names
        keywords: { patterns: [{ name: 'keyword.other.aubit4gl', match: '(?i)' + alt(UIWORDS) }] },
        operators: { patterns: [{ name: 'keyword.operator.aubit4gl', match: '(?i)(<>|!=|<=|>=|=|<|>|\\+|-|\\*|/|\\bmod\\b|\\band\\b|\\bor\\b|\\bnot\\b|\\bis\\b|\\blike\\b|\\bmatches\\b|\\bbetween\\b|\\bunits\\b)' }] },
        calls: { patterns: [{ match: '\\b([A-Za-z_][A-Za-z_0-9]*)\\s*(?=\\()', captures: { 1: { name: 'support.function.aubit4gl' } } }] },
    },
};

const grammarPer = {
    $schema: 'https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json',
    name: 'Aubit 4GL Form',
    scopeName: 'source.aubit4gl-form',
    patterns: [
        { name: 'comment.block.aubit4gl-form', begin: '\\{', end: '\\}' },
        { name: 'string.quoted.double.aubit4gl-form', begin: '"', end: '"' },
        { name: 'variable.parameter.aubit4gl-form', match: '\\[[^\\]]*\\]' },
        { name: 'constant.numeric.aubit4gl-form', match: '\\b\\d+\\b' },
        { name: 'storage.type.aubit4gl-form', match: '(?i)' + alt(TYPES) },
        { name: 'keyword.control.aubit4gl-form', match: '(?i)' + alt([...kper].filter(w => w.length > 1)) },
    ],
};

fs.writeFileSync(path.join(__dirname, '..', 'syntaxes', '4gl.tmLanguage.json'), JSON.stringify(grammar4gl, null, 2) + '\n');
fs.writeFileSync(path.join(__dirname, '..', 'syntaxes', 'per.tmLanguage.json'), JSON.stringify(grammarPer, null, 2) + '\n');
// the same curated sets drive completion (src/keywords.json)
fs.writeFileSync(path.join(__dirname, '..', 'src', 'keywords.json'), JSON.stringify({
    control: [...new Set([...CONTROL, ...PHRASES])].sort(), types: [...new Set(TYPES)].sort(),
    sql: [...new Set(SQL)].sort(), constants: [...new Set(CONSTANTS)].sort(), ui: [...new Set(UIWORDS)].sort(),
}, null, 1) + '\n');
console.log(`4gl: ${k4gl.size} tokens read (curated sets used); per: ${kper.size} keywords`);

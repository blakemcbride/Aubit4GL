'use strict';
/**
 * 4GL-aware variable display for the debugger. gdb sees C: a DATE is a `long` (days since 1899-12-31), a DECIMAL a struct of
 * bytes. The declared 4GL type comes from the DEFINE in the source, and the value is formatted accordingly. No dependency on
 * the VS Code API.
 */
const { analyze } = require('./scope');

const lc = s => String(s).toLowerCase();

/** The declared 4GL type of a variable visible in a function (4GL name; MAIN for the main block), or null. */
function declaredType(text, fnName, varName) {
    const model = analyze(text);
    const fn = model.functions.find(f => (lc(fnName) === 'main' ? f.kind === 'main' : lc(f.name) === lc(fnName)));
    const find = list => (list || []).find(v => lc(v.name) === lc(varName));
    const v = (fn && (find(fn.locals) || find(fn.params))) || find(model.moduleVars) || find(model.globalsVars);
    if (!v || !v.type) return null;
    if (/\blike\b|\brecord\b|\barray\b/i.test(v.type)) return null;
    return lc(v.type).replace(/\s+/g, ' ').trim();
}

/** Informix DATE: days since 1899-12-31. */
function formatDate(days) {
    const n = parseInt(days, 10);
    if (!Number.isFinite(n)) return null;
    const d = new Date(Date.UTC(1899, 11, 31) + n * 86400000);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
}

const isDecimal = t => /^(decimal|dec|numeric|money)\b/.test(t || '');
const isDate = t => t === 'date';

// Values are read from the runtime's structs, never by calling a runtime function in the program: gdb 18 reports such a call to the
// client as "continued" and "stopped", which makes the frame and variable references of the current stop invalid.

/** DECIMAL/MONEY (fgldecimal): dec_data[0] has the sign in its top bit, the digits are text from dec_data[2] ("00000012.50"; NULL: ""). */
const decimalExpression = name => `(char*)&${name}.dec_data[2]`;
const decimalSignExpression = name => `(int)${name}.dec_data[0]`;
function formatDecimal(text, first) {
    if (text === null) return null;
    const t = text.trim().replace(/^0+(?=\d)/, '').replace(/\D$/, '');
    return t && (parseInt(first, 10) & 128) ? `-${t}` : t;
}

/** The text of a C string as gdb prints it: `0x... <buff> "12.50"`, or with runs of a character `'0' <repeats 13 times>, "3.14"`. */
function quoted(result) {
    const m = /((?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)' <repeats \d+ times>)(?:, )?)+$/.exec(String(result || '').trim());
    if (!m) return null;
    return m[0].replace(/"((?:[^"\\]|\\.)*)"(?:, )?|'((?:[^'\\]|\\.))' <repeats (\d+) times>(?:, )?/g, (_, s, c, n) => (c === undefined ? s : c.repeat(+n))).replace(/\\"/g, '"').trim();
}

const isDatetime = t => /^datetime\b/.test(t || '');
const isInterval = t => /^interval\b/.test(t || '');

/** DATETIME (struct_dtime): data is the text YYYYMMDDhhmmssfffff, stime and ltime the first and last unit (1 year .. 6 second, 7-11 fraction). */
const datetimeExpression = name => `(char*)&${name}.data[0]`;
const datetimeUnitExpression = (name, which) => `(int)${name}.${which}`;
/** As A4GL_dttoc (lib/libaubit4gl/conv.c) writes it; null if the variable does not hold a DATETIME (not set yet). */
function formatDatetime(text, stime, ltime) {
    if (text === '') return '';                                                 // NULL
    const a = parseInt(stime, 10), b = parseInt(ltime, 10);
    if (!/^\d{19}/.test(text || '') || !(a >= 1 && a <= b && b <= 11)) return null;
    const pos = [0, 4, 6, 8, 10, 12, 14, 15, 16, 17, 18, 19], delim = '-- ::.';
    let out = '';
    for (let u = a - 1; u < b; u++) out += text.slice(pos[u], pos[u + 1]) + (u < b - 1 ? delim[u] || '' : '');
    return out;
}
const INTERVAL_FIELDS = ['i_years', 'i_months', 'i_days', 'i_hours', 'i_minutes', 'i_seconds', 'i_fractions', 'is_neg'];
const intervalFieldExpression = (name, field) => `(int)${name}.${field}`;

const UNITS = ['year', 'month', 'day', 'hour', 'minute', 'second', 'fraction'];
/** Text of an INTERVAL from its struct fields, laid out by its declared qualifier ("interval day to minute" -> "3 04:05"). */
function formatInterval(type, f) {
    const m = /^interval\s+(year|month|day|hour|minute|second|fraction)\b(?:\s*\(\d+\))?\s+to\s+(year|month|day|hour|minute|second|fraction)\b/.exec(type || '');
    if (!m) return null;
    const a = UNITS.indexOf(m[1]), b = UNITS.indexOf(m[2]);
    const v = k => parseInt(f[k], 10) || 0, p2 = n => String(n).padStart(2, '0');
    const val = { year: v('i_years'), month: v('i_months'), day: v('i_days'), hour: v('i_hours'), minute: v('i_minutes'), second: v('i_seconds'), fraction: v('i_fractions') };
    const has = u => UNITS.indexOf(u) >= a && UNITS.indexOf(u) <= b;
    const first = UNITS[a];
    const pad = (u, n) => (u === first ? String(n) : p2(n));
    let out = '';
    if (has('year')) out += pad('year', val.year);
    if (has('month')) out += (has('year') ? '-' : '') + pad('month', val.month);
    if (has('day')) out += (out ? ' ' : '') + pad('day', val.day);
    const time = [];
    for (const u of ['hour', 'minute', 'second']) if (has(u)) time.push(pad(u, val[u]));
    if (time.length) out += (out ? ' ' : '') + time.join(':');
    if (has('fraction')) out += '.' + String(val.fraction).padStart(5, '0').replace(/0+$/, '') || '.0';
    return (v('is_neg') ? '-' : '') + out;
}

module.exports = { isDatetime, isInterval, datetimeExpression, datetimeUnitExpression, formatDatetime, INTERVAL_FIELDS, intervalFieldExpression, formatInterval, declaredType, formatDate, isDecimal, isDate, decimalExpression, decimalSignExpression, formatDecimal, quoted };

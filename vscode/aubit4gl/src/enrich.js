'use strict';
/**
 * Shows each variable of a `variables` response the way a 4GL programmer thinks of it: by its declared 4GL type (DATE as a date,
 * DECIMAL/MONEY as a number, DATETIME/INTERVAL as text), including the members of a RECORD, which are looked up in the record's
 * own DEFINE. gdb has to do the work for the C structs (`evaluate`), so this takes the proxy's evaluate function. No VS Code API.
 */
const { analyze } = require('./scope');
const vt = require('./vartypes');

const lc = s => String(s).toLowerCase();
const isRecord = v => v && v.fields && /\brecord\b/i.test(v.type || 'record') && !/\barray\b/i.test(v.type || '');

/** The declared Var (with .type and, for records, .fields) of a name visible in a function. */
function declaredVar(text, fnName, varName) {
    const model = analyze(text);
    const fn = model.functions.find(f => (lc(fnName) === 'main' ? f.kind === 'main' : lc(f.name) === lc(fnName)));
    const find = list => (list || []).find(v => lc(v.name) === lc(varName));
    return (fn && (find(fn.locals) || find(fn.params))) || find(model.moduleVars) || find(model.globalsVars) || null;
}

/**
 * @param {{evaluate:(expr:string, frameId:number)=>Promise<{result:string}|null>, sourceText:(file:string)=>string|null}} deps
 * @returns {(msg:object)=>Promise<object>}  msg is a (transformed) variables response carrying .frame and .ref
 */
function makeEnricher({ evaluate, sourceText }) {
    const nested = new Map();                       // variablesReference of a record's members -> {expr, fields}
    const value = async (expr, frameId) => { const r = await evaluate(expr, frameId); return r && r.result; };

    async function show(v, expr, type, frameId) {
        v.type = type;
        if (vt.isDate(type)) { const d = vt.formatDate(v.value); if (d) v.value = `${d}  (${v.value})`; }
        else if (vt.isDecimal(type) && v.variablesReference) {
            const q = vt.formatDecimal(vt.quoted(await value(vt.decimalExpression(expr), frameId)), await value(vt.decimalSignExpression(expr), frameId));
            if (q !== null) { v.value = q; v.variablesReference = 0; }
        } else if (vt.isDatetime(type) && v.variablesReference) {
            const q = vt.formatDatetime(vt.quoted(await value(vt.datetimeExpression(expr), frameId)), await value(vt.datetimeUnitExpression(expr, 'stime'), frameId), await value(vt.datetimeUnitExpression(expr, 'ltime'), frameId));
            if (q !== null) { v.value = q; v.variablesReference = 0; }
        } else if (vt.isInterval(type) && v.variablesReference) {
            const f = {};
            for (const k of vt.INTERVAL_FIELDS) { const r = await evaluate(vt.intervalFieldExpression(expr, k), frameId); f[k] = r && r.result; }
            const text = vt.formatInterval(type, f);
            if (text) { v.value = text; v.variablesReference = 0; }
        }
    }

    return async function enrich(msg) {
        const frame = msg.frame;
        const text = frame && frame.path ? sourceText(frame.path) : null;
        if (!text) return msg;
        const parent = nested.get(msg.ref) || null;                 // members of a record variable, or the top-level variables
        for (const v of msg.body.variables) {
            const decl = parent ? (parent.fields || []).find(f => lc(f.name) === lc(v.name)) : declaredVar(text, frame.name, v.name);
            if (!decl || !decl.type) continue;
            const expr = parent ? `${parent.expr}.${v.name}` : v.name;
            if (isRecord(decl) && v.variablesReference) { nested.set(v.variablesReference, { expr, fields: decl.fields }); v.type = 'record'; continue; }
            if (/\blike\b|\barray\b|\brecord\b/i.test(decl.type)) continue;
            await show(v, expr, lc(decl.type).replace(/\s+/g, ' ').trim(), frame.id);
        }
        return msg;
    };
}

module.exports = { makeEnricher, declaredVar };

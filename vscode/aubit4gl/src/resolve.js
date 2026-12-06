'use strict';
/**
 * Overlay the compiler-resolved types (writexml.js) onto the text-based scope model (scope.js).
 * scope.js knows WHERE things are and works on unsaved, half-typed code; the compiler knows WHAT `like
 * table.*` and `like table.column` mean. Matching is by function name + variable name (case-insensitive),
 * so a slightly out-of-date resolution (you edited since the last good compile) still applies.
 */
const lc = s => s.toLowerCase();
const isLike = v => /\blike\b/i.test(v.type || '');
const needsResolve = v => isLike(v) || (v.fields || []).some(needsResolve);
const byName = (list, name) => (list || []).find(x => lc(x.name) === lc(name));

function apply(v, r) {
    if (!r) return v;
    const out = { ...v };
    if (isLike(v)) {
        const simple = !r.fields && !/\brecord\b/.test(r.type);
        out.type = simple ? `${r.type} (${v.type})` : r.type;      // varchar(128) (like systables.tabname)
        if (r.fields) out.fields = r.fields;
    } else if (v.fields && r.fields) {
        out.fields = v.fields.map(f => (needsResolve(f) ? apply(f, byName(r.fields, f.name)) : f));
    }
    out.resolved = true;
    return out;
}

function mapVars(vars, resolvedVars) {
    return (vars || []).map(v => (needsResolve(v) ? apply(v, byName(resolvedVars, v.name)) : v));
}

/** @returns a new model; the input is not modified */
function mergeResolved(model, resolved) {
    if (!resolved) return model;
    const all = [...(resolved.module || []), ...(resolved.imported || [])];
    return {
        ...model,
        moduleVars: mapVars(model.moduleVars, all),
        globalsVars: mapVars(model.globalsVars, all),
        functions: model.functions.map(f => {
            const rv = (resolved.functions || {})[lc(f.name)];
            if (!rv) return f;
            return { ...f, params: mapVars(f.params, rv), locals: mapVars(f.locals, rv) };
        }),
    };
}

/** Variables from GLOBALS files that use LIKE can be resolved from the module's imported globals. */
function resolveGlobals(globals, resolved) {
    if (!resolved) return globals;
    return mapVars(globals, [...(resolved.imported || []), ...(resolved.module || [])]);
}

/** Does this source use LIKE anywhere that could matter (cheap pre-check before compiling)? */
function usesLike(text) {
    return /\blike\b/i.test(text.replace(/\{[^}]*\}/gs, '').replace(/(#|--).*$/gm, ''));
}

module.exports = { mergeResolved, resolveGlobals, usesLike, needsResolve };

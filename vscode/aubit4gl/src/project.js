'use strict';
/**
 * The project file (aubit4gl.json): which modules make up which program. No VS Code API.
 *
 *   {
 *     "sets": { "common": ["lib/*.4gl"] },                       // named groups of modules, used as "@common"
 *     "programs": {
 *       "payroll": {
 *         "main": "payroll/main.4gl",                            // the module with MAIN (required)
 *         "modules": ["payroll/*.4gl", "@common", "!payroll/old_*.4gl"],   // globs; "@set"; "!glob" removes; omitted = found from the calls
 *         "forms": ["payroll/forms/*.per"],                      // compiled with the program (same patterns; optional)
 *         "embedForms": ["payroll/pick/*.per"],                  // forms built INTO the program (fcompile -c -> .afr.o -> linked)
 *         "c": ["payroll/dir.c", "payroll/lex.o"],               // C sources (compiled) and objects (linked)
 *         "libs": ["m", "-L../lib", "../lib/libfoo.a", "vendor/bar.dll"],   // name -> -lname; -x as written; a path -> that file
 *         "output": "bin/payroll", "cwd": "payroll", "args": [], "env": {}, "dbpath": ["../globals"]
 *       }
 *     }
 *   }
 *
 * Paths are relative to the directory of the file (".." is fine: a program may use modules from several directories). Globs: `*` and
 * `?` stay inside a directory name, `**` crosses directories, `{a,b}` is an alternative. The same module can belong to several programs.
 */
const path = require('path');
const nodefs = require('fs');

const FILE = 'aubit4gl.json';
const SKIP_DIRS = new Set(['node_modules', '.git', '.svn', '.hg', '.vscode-test']);
const PROGRAM_KEYS = new Set(['main', 'modules', 'forms', 'c', 'embedForms', 'libs', 'output', 'cwd', 'args', 'env', 'dbpath']);

const isStrings = v => Array.isArray(v) && v.every(x => typeof x === 'string');

/** Parse and validate the text of a project file. @returns {{project: object|null, errors: string[]}} */
function parseProject(text) {
    const errors = [];
    let j;
    try { j = JSON.parse(text); } catch (e) { return { project: null, errors: [`not valid JSON: ${e.message}`] }; }
    if (!j || typeof j !== 'object' || Array.isArray(j)) return { project: null, errors: ['the top level must be an object'] };
    const project = { sets: {}, programs: {} };
    if (j.sets !== undefined) {
        if (!j.sets || typeof j.sets !== 'object' || Array.isArray(j.sets)) errors.push('"sets" must be an object of name: [patterns]');
        else for (const [k, v] of Object.entries(j.sets)) {
            if (!isStrings(v)) errors.push(`set "${k}" must be an array of patterns`);
            else project.sets[k] = v;
        }
    }
    if (!j.programs || typeof j.programs !== 'object' || Array.isArray(j.programs)) errors.push('"programs" must be an object of name: {main, modules, ...}');
    else for (const [name, p] of Object.entries(j.programs)) {
        if (!p || typeof p !== 'object' || Array.isArray(p)) { errors.push(`program "${name}" must be an object`); continue; }
        if (typeof p.main !== 'string' || !p.main) { errors.push(`program "${name}" needs "main" (the module with MAIN)`); continue; }
        if (p.modules !== undefined && !isStrings(p.modules)) { errors.push(`program "${name}": "modules" must be an array of patterns`); continue; }
        if (p.forms !== undefined && !isStrings(p.forms)) { errors.push(`program "${name}": "forms" must be an array of patterns`); continue; }
        for (const k of ['c', 'embedForms', 'libs']) if (p[k] !== undefined && !isStrings(p[k])) { errors.push(`program "${name}": "${k}" must be an array of ${k === 'libs' ? 'library names or files' : 'patterns'}`); }
        if (p.args !== undefined && !isStrings(p.args)) { errors.push(`program "${name}": "args" must be an array of strings`); continue; }
        if (p.dbpath !== undefined && !isStrings(p.dbpath)) { errors.push(`program "${name}": "dbpath" must be an array of strings`); continue; }
        if (p.env !== undefined && (!p.env || typeof p.env !== 'object' || Array.isArray(p.env) || Object.values(p.env).some(v => typeof v !== 'string'))) { errors.push(`program "${name}": "env" must be an object of strings`); continue; }
        for (const k of ['output', 'cwd']) if (p[k] !== undefined && typeof p[k] !== 'string') { errors.push(`program "${name}": "${k}" must be a string`); }
        for (const k of Object.keys(p)) if (!PROGRAM_KEYS.has(k)) errors.push(`program "${name}": unknown key "${k}"`);
        project.programs[name] = p;
    }
    return { project, errors };
}

/** The nearest aubit4gl.json in `startDir` or above. */
function findProjectFile(startDir, exists = f => nodefs.existsSync(f)) {
    let dir = path.resolve(startDir);
    for (;;) {
        const f = path.join(dir, FILE);
        if (exists(f)) return f;
        const up = path.dirname(dir);
        if (up === dir) return null;
        dir = up;
    }
}

/** A glob (absolute) as a RegExp over forward-slash paths. */
function globToRegExp(glob) {
    let re = '';
    for (let i = 0; i < glob.length; i++) {
        const c = glob[i];
        if (c === '*') {
            if (glob[i + 1] === '*') { i++; if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; }
            else re += '[^/]*';
        } else if (c === '?') re += '[^/]';
        else if (c === '{') {
            const end = glob.indexOf('}', i);
            if (end < 0) re += '\\{';
            else { re += '(?:' + glob.slice(i + 1, end).split(',').map(a => a.replace(/[.+^$()|[\]\\*?]/g, '\\$&')).join('|') + ')'; i = end; }
        } else re += c.replace(/[.+^$()|[\]\\}]/g, '\\$&');
    }
    return new RegExp('^' + re + '$');
}
const hasMagic = p => /[*?{]/.test(p);
const slash = p => p.split(path.sep).join('/');

/** Every file under `dir` whose name matches `ext` (not in node_modules, version-control or dot directories). */
function walkFiles(dir, ext, fs = nodefs, limit = 20000) {
    const out = [];
    const rec = d => {
        if (out.length >= limit) return;
        let ents;
        try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
        for (const e of ents) {
            if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) rec(path.join(d, e.name)); }
            else if (ext.test(e.name) && !/^\.a4gl/.test(e.name)) out.push(path.join(d, e.name));
        }
    };
    rec(dir);
    return out;
}
const walk4gl = (dir, fs, limit) => walkFiles(dir, /\.4gl$/i, fs, limit);
const walkPer = (dir, fs, limit) => walkFiles(dir, /\.per$/i, fs, limit);
const walkC = (dir, fs, limit) => walkFiles(dir, /\.[co]$/i, fs, limit);
/** A "libs" entry that names a file (has a directory, or a library extension) rather than a library to find with -l. */
const isLibFile = v => !v.startsWith('-') && (v.includes('/') || /\.(a|o|so|sl|dll|lib|dylib)$/i.test(v));

/**
 * Expand patterns to absolute files. `@name` includes a set, `!pattern` removes what the patterns before it matched. A pattern without
 * wildcards is that file, whether or not it exists (the caller reports missing files).
 */
function expandPatterns(patterns, baseDir, sets = {}, list = d => walk4gl(d), seen = new Set()) {
    let acc = [];
    const addAll = fs => { for (const f of fs) if (!acc.includes(f)) acc.push(f); };
    for (const pat of patterns) {
        if (pat.startsWith('@')) {
            const name = pat.slice(1);
            if (seen.has(name)) continue;                                         // a set that includes itself
            if (!sets[name]) { acc.missingSets = (acc.missingSets || []).concat(name); continue; }
            addAll(expandPatterns(sets[name], baseDir, sets, list, new Set([...seen, name])));
        } else if (pat.startsWith('!')) {
            const re = globToRegExp(slash(path.resolve(baseDir, pat.slice(1))));
            const missing = acc.missingSets;
            acc = acc.filter(f => !re.test(slash(f)));
            if (missing) acc.missingSets = missing;
        } else if (!hasMagic(pat)) {
            addAll([path.resolve(baseDir, pat)]);
        } else {
            const abs = slash(path.resolve(baseDir, pat));
            const segs = abs.split('/');
            const k = segs.findIndex(s => hasMagic(s));
            const root = segs.slice(0, k).join('/') || '/';
            const re = globToRegExp(abs);
            addAll(list(root.replace(/\//g, path.sep)).filter(f => re.test(slash(f))).sort());
        }
    }
    return acc;
}

/**
 * The programs of a project, resolved to absolute paths.
 * @returns {{name:string, main:string, modules:string[], auto:boolean, output:string|null, cwd:string, args:string[], env:object, dbpath:string[], problems:string[]}[]}
 *   modules: main first, then the rest in order. forms: the .per files to compile with it. embedForms: .per files built into it. cfiles: C sources/objects. libs: link arguments. auto: no "modules" given - the caller adds the modules found from the calls.
 */
function resolvePrograms(project, baseDir, list = d => walk4gl(d), exists = f => nodefs.existsSync(f), listForms = d => walkPer(d), listC = d => walkC(d)) {
    const out = [];
    for (const [name, p] of Object.entries(project.programs || {})) {
        const problems = [];
        const main = path.resolve(baseDir, p.main);
        if (!exists(main)) problems.push(`main module ${p.main} does not exist`);
        let mods;
        if (p.modules) {
            const ex = expandPatterns(p.modules, baseDir, project.sets, list);
            for (const s of ex.missingSets || []) problems.push(`set @${s} is not defined`);
            mods = ex;
        } else mods = [];
        const modules = [main, ...mods.filter(f => f !== main)];
        const names = new Map();
        for (const m of modules) {
            const b = path.basename(m);
            if (names.has(b)) problems.push(`two modules are called ${b}: ${path.relative(baseDir, names.get(b))} and ${path.relative(baseDir, m)}`);
            else names.set(b, m);
            if (!/\.4gl$/i.test(m)) problems.push(`${path.relative(baseDir, m)} is not a .4gl file`);
            else if (m !== main && !exists(m)) problems.push(`module ${path.relative(baseDir, m)} does not exist`);
        }
        const collect = (patterns, lister, what, isRight) => {
            if (!patterns) return [];
            const ex = expandPatterns(patterns, baseDir, project.sets, lister);
            for (const s of ex.missingSets || []) problems.push(`set @${s} is not defined`);
            const files = ex.slice();
            for (const f of files) {
                if (isRight && !isRight(f)) problems.push(`${path.relative(baseDir, f)} is not a .per form`);
                else if (!exists(f)) problems.push(`${what} ${path.relative(baseDir, f)} does not exist`);
            }
            return files;
        };
        const forms = collect(p.forms, listForms, 'form', f => /\.per$/i.test(f));
        const embedForms = collect(p.embedForms, listForms, 'form', f => /\.per$/i.test(f));
        const cfiles = collect(p.c, listC, 'C file');
        const libs = (p.libs || []).map(v => {
            if (!isLibFile(v)) return v.startsWith('-') ? v : `-l${v}`;
            const f = path.resolve(baseDir, v);
            if (!exists(f)) problems.push(`library ${v} does not exist`);
            return f;
        });
        out.push({
            name, main, modules, forms, embedForms, cfiles, libs, auto: !p.modules,
            output: p.output ? path.resolve(baseDir, p.output) : null,
            cwd: p.cwd ? path.resolve(baseDir, p.cwd) : path.dirname(main),
            args: p.args || [], env: p.env || {}, dbpath: (p.dbpath || []).map(d => path.resolve(baseDir, d)), problems
        });
    }
    return out;
}

/** The programs (of the given list) that contain this module. */
function programsContaining(programs, file) {
    const f = path.resolve(file);
    return programs.filter(p => p.modules.includes(f));
}

/** A project file's text for the given programs - used to scaffold one. @param {{name:string, main:string, modules:string[]}[]} programs */
function scaffold(programs, baseDir) {
    const rel = f => slash(path.relative(baseDir, f));
    const j = { programs: {} };
    for (const p of programs) j.programs[p.name] = { main: rel(p.main), modules: p.modules.map(rel) };
    return JSON.stringify(j, null, 2) + '\n';
}

/**
 * Edits that keep the file valid: add a module to a program's list (an unlisted "modules" becomes the given starting list), or add a
 * whole program. Paths are written relative to the project directory with forward slashes. Returns the new text, or null when the
 * text is not a project file we can edit.
 */
function addModule(text, programName, modulePath, baseDir, startList = []) {
    let j;
    try { j = JSON.parse(text); } catch (e) { return null; }
    const p = j && j.programs && j.programs[programName];
    if (!p) return null;
    const rel = slash(path.relative(baseDir, modulePath));
    if (!Array.isArray(p.modules)) p.modules = startList.map(f => slash(path.relative(baseDir, f)));
    if (!p.modules.includes(rel)) p.modules.push(rel);
    return JSON.stringify(j, null, 2) + '\n';
}
/** Add a form (.per) to a program's "forms" list. */
function addForm(text, programName, formPath, baseDir) {
    let j;
    try { j = JSON.parse(text); } catch (e) { return null; }
    const p = j && j.programs && j.programs[programName];
    if (!p) return null;
    const rel = slash(path.relative(baseDir, formPath));
    if (!Array.isArray(p.forms)) p.forms = [];
    if (!p.forms.includes(rel)) p.forms.push(rel);
    return JSON.stringify(j, null, 2) + '\n';
}
function addProgram(text, name, mainPath, modulePaths, baseDir) {
    let j;
    try { j = text && text.trim() ? JSON.parse(text) : {}; } catch (e) { return null; }
    if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
    j.programs = j.programs || {};
    if (j.programs[name]) return null;
    j.programs[name] = { main: slash(path.relative(baseDir, mainPath)), modules: modulePaths.map(f => slash(path.relative(baseDir, f))) };
    return JSON.stringify(j, null, 2) + '\n';
}

module.exports = { addModule, addForm, walkFiles, addProgram, FILE, parseProject, findProjectFile, globToRegExp, walk4gl, expandPatterns, resolvePrograms, programsContaining, scaffold };

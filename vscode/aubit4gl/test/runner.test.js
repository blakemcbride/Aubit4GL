// Integration test against the real compiler. Skipped unless AUBITDIR points at a built trunk
// (defaults to this checkout: ../../..).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { checkFile } = require('../src/runner');

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const hasNullLex = dir => { try { return fs.readdirSync(dir).some(d => /^plugins-/.test(d) && fs.existsSync(path.join(dir, d, 'libLEX_NULL.so'))); } catch (e) { return false; } };
const have = fs.existsSync(path.join(AUBITDIR, 'bin', 'aubit'));

test('clean program has no errors', { skip: !have && 'no built aubit' }, async () => {
    const r = await checkFile('/tmp/ok.4gl', 'main\ndisplay "hi"\nend main\n', { aubitDir: AUBITDIR });
    assert.strictEqual(r.ok, true, r.raw);
    assert.deepStrictEqual(r.diagnostics.filter(d => d.severity === 'error'), []);
});

test('undefined variable is reported with a message', { skip: !have && 'no built aubit' }, async () => {
    const r = await checkFile('/tmp/bad.4gl', 'main\ndisplay undefined_var\nend main\n', { aubitDir: AUBITDIR });
    assert.strictEqual(r.ok, false);
    assert.match(r.diagnostics[0].message, /undefined_var.*not represent a defined variable/);
});

test('syntax error is reported', { skip: !have && 'no built aubit' }, async () => {
    const r = await checkFile('/tmp/syn.4gl', 'main\nif x then\nend main\n', { aubitDir: AUBITDIR });
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.diagnostics[0].severity, 'error');
});

test('missing aubit is reported, not thrown', async () => {
    const r = await checkFile('/tmp/x.4gl', 'main\nend main\n', { aubitDir: '/nonexistent' });
    assert.match(r.unavailable, /not found/);
});

// ---- in-place checks: the compiler runs in the file's directory with the NULL lextype
const os = require('os');
const have4glc = have && fs.existsSync(path.join(AUBITDIR, 'bin', '4glc')) && hasNullLex(AUBITDIR);
const skipIP = !have4glc && 'needs 4glc and the NULL lex plugin (libLEX_NULL.so)';

function project() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-proj-'));
    fs.mkdirSync(path.join(root, 'common')); fs.mkdirSync(path.join(root, 'proj'));
    fs.writeFileSync(path.join(root, 'common', 'glob.4gl'), 'globals\ndefine g_count integer\nend globals\n');
    return root;
}
const listing = d => fs.readdirSync(d).sort();

test('relative GLOBALS resolve (the compile runs in place) and nothing is written', { skip: skipIP }, async () => {
    const root = project();
    try {
        const f = path.join(root, 'proj', 'ok.4gl');
        const src = 'globals "../common/glob.4gl"\nmain\nlet g_count = 1\ndisplay g_count\nend main\n';
        fs.writeFileSync(f, src);
        const r = await checkFile(f, src, { aubitDir: AUBITDIR });
        assert.strictEqual(r.ok, true, r.raw);
        assert.deepStrictEqual(listing(path.join(root, 'proj')), ['ok.4gl'], 'no .c/.err/.glb files left next to the source');
        // The one thing still written: the compiler's own cache of the GLOBALS module (glob.glb.dat), which
        // any real build produces too, and which is only regenerated when the .4gl is newer.
        assert.deepStrictEqual(listing(path.join(root, 'common')), ['glob.4gl', 'glob.glb.dat']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('errors in a file that uses relative GLOBALS: reported on the right line, no .err file', { skip: skipIP }, async () => {
    const root = project();
    try {
        const f = path.join(root, 'proj', 'bad.4gl');
        const src = 'globals "../common/glob.4gl"\nmain\nlet g_count = 1\ndisplay not_defined_var\nend main\n';
        fs.writeFileSync(f, src);
        const r = await checkFile(f, src, { aubitDir: AUBITDIR });
        assert.strictEqual(r.ok, false);
        assert.strictEqual(r.diagnostics[0].line, 3, 'the compiler says line 6; the use is on line 4 (0-based 3)');
        assert.match(r.diagnostics[0].message, /not_defined_var/);
        assert.deepStrictEqual(listing(path.join(root, 'proj')), ['bad.4gl']);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('unsaved edits are checked and the temporary file is removed', { skip: skipIP }, async () => {
    const root = project();
    try {
        const f = path.join(root, 'proj', 'edit.4gl');
        fs.writeFileSync(f, 'globals "../common/glob.4gl"\nmain\ndisplay g_count\nend main\n');       // saved version is fine
        const unsaved = 'globals "../common/glob.4gl"\nmain\ndisplay typo_here\nend main\n';           // buffer is not
        const r = await checkFile(f, unsaved, { aubitDir: AUBITDIR });
        assert.strictEqual(r.ok, false);
        assert.match(r.diagnostics[0].message, /typo_here/);
        assert.deepStrictEqual(listing(path.join(root, 'proj')), ['edit.4gl'], 'hidden temp file deleted');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('a missing GLOBALS file is reported on the GLOBALS line', { skip: skipIP }, async () => {
    const root = project();
    try {
        const f = path.join(root, 'proj', 'nog.4gl');
        // no DATABASE statement: with a reachable database the compiler loads the ESQL plugin first,
        // and that environment-dependent failure would pre-empt the GLOBALS error being tested
        const src = '# header\nglobals "../common/missing.4gl"\nmain\nend main\n';
        fs.writeFileSync(f, src);
        const r = await checkFile(f, src, { aubitDir: AUBITDIR });
        assert.strictEqual(r.ok, false);
        assert.strictEqual(r.diagnostics[0].line, 1);
        assert.match(r.diagnostics[0].message, /globals file/i);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the dbpath setting finds GLOBALS that live elsewhere', { skip: skipIP }, async () => {
    const root = project();
    try {
        const f = path.join(root, 'proj', 'viadb.4gl');
        const src = 'globals "glob.4gl"\nmain\ndisplay g_count\nend main\n';
        fs.writeFileSync(f, src);
        assert.strictEqual((await checkFile(f, src, { aubitDir: AUBITDIR })).ok, false, 'not found without dbpath');
        const r = await checkFile(f, src, { aubitDir: AUBITDIR, dbpath: [path.join(root, 'common')] });
        assert.strictEqual(r.ok, true, r.raw);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('forms are still compile-checked (in a temporary directory)', { skip: !have && 'no built aubit' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-form-'));
    try {
        const f = path.join(dir, 'f.per');
        const bad = 'database formonly\nscreen\n{\n [f1  ]\n}\nend\nattributes\nf1 = formonly.x type char, bogus_attribute;\nend\n';
        fs.writeFileSync(f, bad);
        const r = await checkFile(f, bad, { aubitDir: AUBITDIR });
        assert.strictEqual(r.ok, false);
        assert.deepStrictEqual(listing(dir), ['f.per']);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---- the compiler's resolved types (needs a database): A4GL_TEST_DB=<database> A4GL_SQLTYPE=esql INFORMIXSERVER=...
const { resolveTypes } = require('../src/runner');
const { completionsAt } = require('../src/intellisense');
const dbName = process.env.A4GL_TEST_DB;
const skipDB = (!have4glc && 'needs 4glc') || (!dbName && 'set A4GL_TEST_DB=<database> to run');

test('resolveTypes: record like systables.* has the real columns; nothing is left behind; completion uses them', { skip: skipDB }, async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-like-'));
    try {
        const f = path.join(root, 'likes.4gl');
        const src = `database ${dbName}\nfunction f(id)\ndefine id integer\ndefine r record like systables.*\ndefine one like systables.tabname\ndefine n record\n a integer,\n b record like syscolumns.*\nend record\n  let r.\nend function\n`;
        fs.writeFileSync(f, src);
        const env = { A4GL_SQLTYPE: process.env.A4GL_SQLTYPE || 'esql' };
        const res = await resolveTypes(f, src, { aubitDir: AUBITDIR, env });
        assert.strictEqual(res.ok, true, res.reason);
        const vars = res.vars.functions.f;
        const r = vars.find(v => v.name === 'r');
        assert.strictEqual(r.type, 'record like systables.*');
        const cols = Object.fromEntries(r.fields.map(x => [x.name, x.type]));
        assert.ok(r.fields.length >= 20, 'all the columns: ' + r.fields.length);
        assert.strictEqual(cols.tabname, 'varchar(128)');
        assert.strictEqual(cols.tabid, 'serial');
        assert.match(cols.ustlowts, /^datetime year to fraction\(5\)$/);
        assert.strictEqual(vars.find(v => v.name === 'one').type, 'varchar(128)');
        assert.ok(vars.find(v => v.name === 'n').fields.find(x => x.name === 'b').fields.length >= 5, 'nested LIKE inside an inline record');
        assert.deepStrictEqual(listing(root), ['likes.4gl'], 'the WRITE output went to a temp file, not next to the source');

        const lines = src.split('\n');
        const items = completionsAt(src, 9, lines[9].length, { resolved: res.vars });
        assert.ok(items.some(i => i.label === 'tabname' && i.detail === 'varchar(128)'));
        assert.ok(items.some(i => i.label === 'owner'));
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('resolveTypes: half-typed code does not matter (declarations only); a broken declaration is reported, not thrown', { skip: skipDB }, async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-like2-'));
    try {
        const f = path.join(root, 'u.4gl');
        fs.writeFileSync(f, 'main\nend main\n');
        const good = `database ${dbName}\nfunction g()\ndefine r record like systables.*\nend function\n`;
        const env = { A4GL_SQLTYPE: process.env.A4GL_SQLTYPE || 'esql' };
        const r1 = await resolveTypes(f, good, { aubitDir: AUBITDIR, env });
        assert.strictEqual(r1.ok, true, r1.reason);
        assert.ok(r1.vars.functions.g[0].fields.length >= 20);
        assert.deepStrictEqual(listing(root), ['u.4gl']);
        const halfTyped = `database ${dbName}\nfunction g()\ndefine r record like systables.*\n  let r.\n  display r.tabname ((( not valid\n`;
        const r3 = await resolveTypes(f, halfTyped, { aubitDir: AUBITDIR, env });
        assert.strictEqual(r3.ok, true, r3.reason);
        assert.ok(r3.vars.functions.g[0].fields.length >= 20, 'resolved even though the body is broken');
        assert.deepStrictEqual(listing(root), ['u.4gl']);
        const r2 = await resolveTypes(f, `database ${dbName}\nfunction g()\ndefine r record like no_such_table_xyz.*\nend function\n`, { aubitDir: AUBITDIR, env });
        assert.strictEqual(r2.ok, false);
        assert.ok(r2.reason);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the Informix library directories are added to LD_LIBRARY_PATH when INFORMIXDIR is set', () => {
    const { aubitEnv } = require('../src/runner');
    const os = require('os');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-ifx-'));
    try {
        fs.mkdirSync(path.join(dir, 'lib', 'esql'), { recursive: true });
        const e = aubitEnv('', { INFORMIXDIR: dir, LD_LIBRARY_PATH: '/x' });
        assert.deepStrictEqual(e.LD_LIBRARY_PATH.split(path.delimiter), ['/x', path.join(dir, 'lib'), path.join(dir, 'lib', 'esql')]);
        const again = aubitEnv('', { INFORMIXDIR: dir, LD_LIBRARY_PATH: e.LD_LIBRARY_PATH });
        assert.strictEqual(again.LD_LIBRARY_PATH, e.LD_LIBRARY_PATH, 'not added twice');
        assert.strictEqual(aubitEnv('', { INFORMIXDIR: '' }).LD_LIBRARY_PATH, process.env.LD_LIBRARY_PATH, 'nothing added without INFORMIXDIR');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a syntax error says what the parser expected', { skip: !have && 'no built aubit' }, async () => {
    const f = '/tmp/a4gl-expect-msg.4gl';
    const r = await checkFile(f, 'main\n  define x integer\n  for x = 1 5\n  end for\nend main\n', { aubitDir: AUBITDIR });
    assert.strictEqual(r.ok, false);
    const d = r.diagnostics.find(x => /syntax error/.test(x.message));
    assert.ok(d, r.raw);
    assert.match(d.message, /syntax error \(5\) - expected: to, /);
    const e = await checkFile(f, 'main\n  define x integer\n  if x then\n    display x\nend main\n', { aubitDir: AUBITDIR });
    assert.match(e.diagnostics.find(x => /syntax error/.test(x.message)).message, /expected: .*\bend\b.*\belse\b/, 'a missing END IF suggests end/else');
});

test('a failed link shows the linker errors from <out>.err, with long paths shortened', () => {
    const { linkErrors } = require('../src/runner');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-le-'));
    try {
        const out = path.join(dir, 'prog');
        assert.strictEqual(linkErrors(out), '');
        fs.writeFileSync(out + '.err', '/usr/bin/ld: /a/b/lib/file/libfile.ao: in function `aclfgl_fopen\':\nlibfile.c:(.text+0x4): multiple definition of `aclfgl_fopen\'\n' + 'undefined reference to `aclfgl_x\'\n'.repeat(20));
        const t = linkErrors(out);
        assert.match(t, /link errors \(22 lines/);
        assert.match(t, /libfile\.ao: in function/);
        assert.ok(!t.includes('/a/b/lib/file/'), 'paths shortened');
        assert.match(t, /\.\.\./);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

const AUBIT_FOR_BUILD = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
test('buildDebug links C files, a form built into the program and library arguments', { skip: !fs.existsSync(path.join(AUBIT_FOR_BUILD, 'bin', 'aubit')) && 'no built Aubit tree' }, async () => {
    const { buildDebug } = require('../src/runner');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-bd-'));
    try {
        fs.writeFileSync(path.join(dir, 'm.4gl'), 'code\n#include <stdio.h>\n#include <math.h>\nextern int twice(int);\nextern char compiled_form_e[];\nint aclfgl_show(int n) { printf("%d %d %d\\n", twice(4), (int)sqrt(9.0), compiled_form_e != 0); return 0; }\nendcode\nmain\n  call show()\nend main\n');
        fs.writeFileSync(path.join(dir, 'g.c'), 'int twice(int x){return 2*x;}\n');
        fs.writeFileSync(path.join(dir, 'e.per'), 'database formonly\nscreen {\n[a ]\n}\nattributes\na = formonly.a;\nend\n');
        const out = path.join(dir, 'prog');
        const r = await buildDebug([path.join(dir, 'm.4gl'), path.join(dir, 'g.c')], out, { aubitDir: AUBIT_FOR_BUILD, cwd: dir, embedForms: [path.join(dir, 'e.per')], extra: ['-lm'] });
        assert.ok(r.ok, r.output);
        const { execFileSync } = require('child_process');
        const env = require('../src/runner').aubitEnv(AUBIT_FOR_BUILD, {});
        assert.strictEqual(execFileSync(out, [], { env: { ...process.env, ...env } }).toString().trim(), '8 3 1');
        // a failing link says why
        fs.writeFileSync(path.join(dir, 'g2.c'), 'int twice(int x){return 3*x;}\n');
        const bad = await buildDebug([path.join(dir, 'm.4gl'), path.join(dir, 'g.c'), path.join(dir, 'g2.c')], path.join(dir, 'prog2'), { aubitDir: AUBIT_FOR_BUILD, cwd: dir, embedForms: [path.join(dir, 'e.per')] });
        assert.ok(!bad.ok);
        assert.match(bad.output, /multiple definition of `twice'/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

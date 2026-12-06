'use strict';
// The C helper behind `4glpc -P` (tools/4glpc/a4gl_project.c) must resolve a project exactly like src/project.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const P = require('../src/project');

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const SRC = path.join(AUBITDIR, 'tools', '4glpc', 'a4gl_project.c');
const haveSrc = fs.existsSync(SRC);
let tool = null;
function helper() {                       // compiled from source into a temp dir: it does not need a built Aubit tree
    if (tool) return tool;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-proj-bin-'));
    tool = path.join(dir, 'a4gl_project');
    execFileSync('gcc', ['-O1', '-Wall', '-o', tool, SRC]);
    return tool;
}
function tree(files) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-projc-'));
    for (const [f, text] of Object.entries(files)) { const p = path.join(root, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); }
    return root;
}
const show = (root, name) => {
    const out = spawnSync(helper(), ['-f', path.join(root, 'aubit4gl.json'), '--show', name], { encoding: 'utf8' });
    const r = { modules: [], forms: [], c: [], embed: [], lib: [], dbpath: [] };
    for (const line of out.stdout.split('\n').filter(Boolean)) {
        const i = line.indexOf('=');
        const k = line.slice(0, i), v = line.slice(i + 1);
        if (k === 'module') r.modules.push(v); else if (k === 'form') r.forms.push(v); else if (k === 'c') r.c.push(v); else if (k === 'embed') r.embed.push(v); else if (k === 'lib') r.lib.push(v); else if (k === 'dbpath') r.dbpath = v ? v.split(':') : []; else r[k] = v;
    }
    return r;
};

test('the C helper and the extension resolve a project identically', { skip: !haveSrc && 'no a4gl_project.c' }, () => {
    const mods = ['pay/main', 'pay/calc', 'pay/old_calc', 'pay/m1', 'pay/m22', 'hr/main', 'hr/people', 'common/util', 'common/db', 'shared/lib/a', 'shared/lib/deep/b', 'node_modules/x/y'];
    const cfs = ['pay/c1.c', 'pay/c2.o', 'pay/skip.c', 'pay/notc.h'];
    const pers = ['pay/forms/a', 'pay/forms/b', 'pay/forms/old_c', 'common/shared'];
    const files = { 'proj/aubit4gl.json': JSON.stringify({
        sets: { common: ['../common/*.4gl'], both: ['@common', '../hr/*.4gl'] },
        programs: {
            payroll: { main: '../pay/main.4gl', modules: ['../pay/*.4gl', '@common', '!../pay/old_*.4gl'], output: 'bin/payroll', cwd: '../pay', dbpath: ['../common', 'x/..'], forms: ['../pay/forms/*.per', '@pforms', '!../pay/forms/old_*.per'],
                embedForms: ['../common/*.per'], c: ['../pay/*.c', '../pay/*.o', '!../pay/skip.c'], libs: ['m', '-L../lib', '../lib/libx.a', 'vendor/y.so', 'z.dll'] },
            hr: { main: '../hr/main.4gl', modules: ['@both', '../hr/main.4gl', '../shared/lib/**/*.4gl'] },
            q: { main: '../pay/main.4gl', modules: ['../pay/m?.4gl', '../pay/{calc,m1}.4gl', '!../pay/calc.4gl'] },
            cyc: { main: '../pay/main.4gl', modules: ['@loop', '../pay/calc.4gl'] },
            tiny: { main: '../hr/main.4gl' }
        }, ...{}
    }).replace('"both"', '"loop":["@loop","../common/db.4gl"],"pforms":["../common/*.per"],"both"') };
    for (const m of mods) files[m.startsWith('proj') ? m : m + '.4gl'] = 'main\nend main\n';
    for (const f of cfs) files[f] = 'int x;\n';
    for (const f of pers) files[f + '.per'] = 'database formonly\nscreen {\n}\nend\n';
    const root = tree(files);
    try {
        const jsonPath = path.join(root, 'proj');
        const text = fs.readFileSync(path.join(jsonPath, 'aubit4gl.json'), 'utf8');
        const { project, errors } = P.parseProject(text);
        assert.deepStrictEqual(errors, []);
        const js = P.resolvePrograms(project, jsonPath);
        assert.strictEqual(js.length, 5);
        assert.deepStrictEqual(js[0].cfiles.map(f => path.relative(root, f)), ['pay/c1.c', 'pay/c2.o']);
        assert.deepStrictEqual(js[0].libs, ['-lm', '-L../lib', path.join(root, 'lib/libx.a'), path.join(root, 'proj/vendor/y.so'), path.join(root, 'proj/z.dll')]);
        assert.deepStrictEqual(js[0].forms.map(f => path.relative(root, f)), ['pay/forms/a.per', 'pay/forms/b.per', 'common/shared.per']);
        const dir = path.join(root, 'proj');
        fs.renameSync(path.join(jsonPath, 'aubit4gl.json'), path.join(dir, 'aubit4gl.json'));
        for (const p of js) {
            const c = show(path.join(root, 'proj'), p.name);
            assert.strictEqual(c.main, p.main, `${p.name}: main`);
            assert.deepStrictEqual(c.modules, p.modules, `${p.name}: modules`);
            assert.deepStrictEqual(c.forms, p.forms, `${p.name}: forms`);
            assert.deepStrictEqual(c.embed, p.embedForms, `${p.name}: embedForms`);
            assert.deepStrictEqual(c.c, p.cfiles, `${p.name}: c`);
            assert.deepStrictEqual(c.lib, p.libs, `${p.name}: libs`);
            assert.strictEqual(c.output || null, p.output, `${p.name}: output`);
            assert.strictEqual(c.cwd, p.cwd, `${p.name}: cwd`);
            assert.deepStrictEqual(c.dbpath, p.dbpath, `${p.name}: dbpath`);
            assert.strictEqual(c.auto, p.auto ? '1' : '0', `${p.name}: auto`);
        }
        const list = execFileSync(helper(), ['-f', path.join(root, 'proj', 'aubit4gl.json'), '--list'], { encoding: 'utf8' }).trim().split('\n');
        assert.deepStrictEqual(list, js.map(p => p.name));
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the C helper refuses what cannot be built, and says why', { skip: !haveSrc && 'no a4gl_project.c' }, () => {
    const root = tree({ 'aubit4gl.json': JSON.stringify({ programs: { nomods: { main: 'a.4gl' }, nomain: { main: 'gone.4gl', modules: ['a.4gl'] } } }), 'a.4gl': 'main\nend main\n' });
    try {
        const run = args => spawnSync(helper(), ['-f', path.join(root, 'aubit4gl.json'), ...args], { encoding: 'utf8', env: { ...process.env, A4GL_4GLPC: '/bin/true' } });
        let r = run(['--build', 'nomods']);
        assert.notStrictEqual(r.status, 0);
        assert.match(r.stderr, /no "modules" list/);
        r = run(['--build', 'nomain']);
        assert.notStrictEqual(r.status, 0);
        assert.match(r.stderr, /main module .*gone\.4gl does not exist/);
        r = run(['--build', 'nope']);
        assert.match(r.stderr, /no program "nope".*it has: nomods nomain/);
        r = run(['--show', 'nomods']);
        assert.strictEqual(r.status, 0);
        assert.match(r.stdout, /auto=1/);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

const have4glpc = fs.existsSync(path.join(AUBITDIR, 'bin', '4glpc')) && fs.existsSync(path.join(AUBITDIR, 'bin', 'a4gl_project'));
test('4glpc -P builds a program from modules in several directories and runs', { skip: !have4glpc && 'no built 4glpc/a4gl_project' }, () => {
    const root = tree({
        'aubit4gl.json': JSON.stringify({ programs: { demo: { main: 'app/main.4gl', modules: ['app/*.4gl', 'shared/count.4gl'], output: 'bin/demo' } } }),
        'app/main.4gl': 'code\n#include <stdio.h>\n#include <math.h>\nextern int glue_twice(int);\nextern char compiled_form_emb[];\nint aclfgl_report(int n) { printf("glue=%d sqrt=%d form=%d\\n", glue_twice(21), (int)sqrt(16.0), compiled_form_emb != 0); return 0; }\nendcode\nmain\n  call greet("world")\n  call count3()\n  call report()\nend main\n',
        'app/greet.4gl': 'function greet(who)\ndefine who char(20)\n  display "hello ", who clipped\nend function\n',
        'shared/count.4gl': 'function count3()\ndefine i integer\n  for i=1 to 3\n    display "n=", i using "<<"\n  end for\nend function\n',
        'shared/unused.4gl': 'function nobody()\nend function\n',
        'app/glue.c': '#include <stdio.h>\nint glue_twice(int x){return x*2;}\n',
        'app/emb.per': 'database formonly\nscreen {\n[a ]\n}\nattributes\na = formonly.a;\nend\n',
        'app/forms/demo.per': 'database formonly\nscreen {\n[a ]\n}\nattributes\na = formonly.a;\nend\n',
    });
    fs.writeFileSync(path.join(root, 'aubit4gl.json'), JSON.stringify({ programs: { demo: { main: 'app/main.4gl', modules: ['app/*.4gl', 'shared/count.4gl'], forms: ['app/forms/*.per'], c: ['app/glue.c'], embedForms: ['app/emb.per'], libs: ['m'], output: 'bin/demo' } } }));
    try {
        const env = { ...process.env, AUBITDIR, PATH: `${AUBITDIR}/bin:${process.env.PATH}`, LD_LIBRARY_PATH: `${AUBITDIR}/lib:${process.env.LD_LIBRARY_PATH || ''}`, A4GL_UI: 'CONSOLE' };
        const b = spawnSync(path.join(AUBITDIR, 'bin', 'aubit'), ['4glpc', '-P', 'demo'], { cwd: path.join(root, 'app'), env, encoding: 'utf8' });
        assert.strictEqual(b.status, 0, b.stdout + b.stderr);
        const out = path.join(root, 'bin', 'demo');
        assert.ok(fs.existsSync(out), 'the output directory was created and the program written there');
        assert.ok(fs.existsSync(path.join(root, 'app', 'forms', 'demo.afr.dat')), 'the form was compiled with the program');
        const r = spawnSync(out, [], { env, encoding: 'utf8' });
        assert.deepStrictEqual(r.stdout.split('\n').map(s => s.trim()).filter(Boolean), ['hello world', 'n=1', 'n=2', 'n=3', 'glue=42 sqrt=4 form=1']);
        const l = spawnSync(path.join(AUBITDIR, 'bin', 'aubit'), ['4glpc', '--list-programs'], { cwd: path.join(root, 'shared'), env, encoding: 'utf8' });
        assert.strictEqual(l.stdout.trim(), 'demo', 'the project file is found from a sibling directory');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the project file may be given as a relative path (-f dir/aubit4gl.json)', { skip: !haveSrc && 'no a4gl_project.c' }, () => {
    const root = tree({ 'sub/aubit4gl.json': JSON.stringify({ programs: { p: { main: 'a.4gl', modules: ['a.4gl', '../shared/*.4gl'] } } }), 'sub/a.4gl': 'main\nend main\n', 'shared/s.4gl': 'function s()\nend function\n' });
    try {
        const out = spawnSync(helper(), ['-f', 'sub/aubit4gl.json', '--show', 'p'], { cwd: root, encoding: 'utf8' });
        assert.ok(out.stdout.includes(`module=${path.join(root, 'shared/s.4gl')}\n`), out.stdout + out.stderr);
        assert.ok(!/problem=/.test(out.stdout), out.stdout);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

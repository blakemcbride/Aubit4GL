'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const P = require('../src/project');

function tree(files) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-proj-'));
    for (const f of files) { const p = path.join(root, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, f.endsWith('.4gl') ? 'main\nend main\n' : '{}'); }
    return root;
}
const rel = (root, fs_) => fs_.map(f => path.relative(root, f).split(path.sep).join('/'));

test('parseProject validates the shape and says what is wrong', () => {
    assert.deepStrictEqual(P.parseProject('{"programs":{"a":{"main":"a.4gl"}}}').errors, []);
    assert.match(P.parseProject('nope').errors[0], /not valid JSON/);
    assert.match(P.parseProject('{}').errors[0], /"programs"/);
    assert.match(P.parseProject('{"programs":{"a":{}}}').errors[0], /needs "main"/);
    assert.match(P.parseProject('{"programs":{"a":{"main":"a.4gl","modules":"x"}}}').errors[0], /"modules" must be an array/);
    assert.match(P.parseProject('{"programs":{"a":{"main":"a.4gl","colour":1}}}').errors[0], /unknown key "colour"/);
    assert.match(P.parseProject('{"sets":{"s":1},"programs":{}}').errors[0], /set "s"/);
    assert.match(P.parseProject('{"programs":{"a":{"main":"a.4gl","env":{"X":1}}}}').errors[0], /"env" must be an object of strings/);
});

test('globs: * stays in a directory, ** crosses them, ? is one character, {a,b} alternatives', () => {
    const m = (g, f) => P.globToRegExp(g).test(f);
    assert.ok(m('/r/a/*.4gl', '/r/a/x.4gl'));
    assert.ok(!m('/r/a/*.4gl', '/r/a/b/x.4gl'));
    assert.ok(m('/r/**/*.4gl', '/r/a/b/x.4gl'));
    assert.ok(m('/r/**/*.4gl', '/r/x.4gl'));
    assert.ok(m('/r/a/m?.4gl', '/r/a/m1.4gl'));
    assert.ok(!m('/r/a/m?.4gl', '/r/a/m12.4gl'));
    assert.ok(m('/r/{a,b}/x.4gl', '/r/b/x.4gl'));
    assert.ok(!m('/r/{a,b}/x.4gl', '/r/c/x.4gl'));
    assert.ok(!m('/r/a/x.4gl', '/r/a/xx4gl'));                     // the dot is literal
});

test('a program can use modules from several directories, sets, and exclusions', () => {
    const root = tree(['pay/main.4gl', 'pay/calc.4gl', 'pay/old_calc.4gl', 'common/util.4gl', 'common/db.4gl', 'hr/main.4gl', 'hr/people.4gl', 'node_modules/x/y.4gl']);
    const { project } = P.parseProject(JSON.stringify({
        sets: { common: ['common/*.4gl'] },
        programs: {
            payroll: { main: 'pay/main.4gl', modules: ['pay/*.4gl', '@common', '!pay/old_*.4gl'] },
            hr: { main: 'hr/main.4gl', modules: ['hr/*.4gl', 'common/util.4gl'], output: 'bin/hr', args: ['-x'], dbpath: ['common'] },
            tiny: { main: 'hr/main.4gl' }
        }
    }));
    const progs = P.resolvePrograms(project, root);
    const by = Object.fromEntries(progs.map(p => [p.name, p]));
    assert.deepStrictEqual(rel(root, by.payroll.modules), ['pay/main.4gl', 'pay/calc.4gl', 'common/db.4gl', 'common/util.4gl']);
    assert.deepStrictEqual(rel(root, by.hr.modules), ['hr/main.4gl', 'hr/people.4gl', 'common/util.4gl']);
    assert.strictEqual(by.hr.output, path.join(root, 'bin/hr'));
    assert.deepStrictEqual(by.hr.args, ['-x']);
    assert.deepStrictEqual(by.hr.dbpath, [path.join(root, 'common')]);
    assert.strictEqual(by.hr.cwd, path.join(root, 'hr'));
    assert.strictEqual(by.tiny.auto, true, 'no "modules": the caller finds them from the calls');
    assert.strictEqual(by.payroll.auto, false);
    assert.deepStrictEqual(by.payroll.problems, []);
    // a module in two programs
    assert.deepStrictEqual(P.programsContaining(progs, path.join(root, 'common/util.4gl')).map(p => p.name), ['payroll', 'hr']);
    assert.deepStrictEqual(P.programsContaining(progs, path.join(root, 'hr/people.4gl')).map(p => p.name), ['hr']);
    assert.deepStrictEqual(P.programsContaining(progs, path.join(root, 'nowhere.4gl')), []);
    fs.rmSync(root, { recursive: true, force: true });
});

test('patterns may reach outside the project directory', () => {
    const root = tree(['proj/main.4gl', 'shared/lib/a.4gl', 'shared/lib/deep/b.4gl']);
    const base = path.join(root, 'proj');
    const files = P.expandPatterns(['main.4gl', '../shared/lib/**/*.4gl'], base);
    assert.deepStrictEqual(rel(root, files), ['proj/main.4gl', 'shared/lib/a.4gl', 'shared/lib/deep/b.4gl']);
    fs.rmSync(root, { recursive: true, force: true });
});

test('problems: missing main, missing set, a missing or duplicate module name', () => {
    const root = tree(['a/main.4gl', 'b/x.4gl', 'c/x.4gl']);
    const { project } = P.parseProject(JSON.stringify({ programs: {
        p1: { main: 'a/nomain.4gl' },
        p2: { main: 'a/main.4gl', modules: ['@nope', 'b/x.4gl', 'c/x.4gl', 'a/gone.4gl'] }
    } }));
    const [p1, p2] = P.resolvePrograms(project, root);
    assert.match(p1.problems[0], /main module a\/nomain\.4gl does not exist/);
    assert.ok(p2.problems.some(s => /set @nope is not defined/.test(s)));
    assert.ok(p2.problems.some(s => /two modules are called x\.4gl/.test(s)));
    assert.ok(p2.problems.some(s => /module a\/gone\.4gl does not exist/.test(s)));
    fs.rmSync(root, { recursive: true, force: true });
});

test('findProjectFile walks up; scaffold round-trips', () => {
    const root = tree(['aubit4gl.json', 'deep/er/x.4gl']);
    assert.strictEqual(P.findProjectFile(path.join(root, 'deep', 'er')), path.join(root, 'aubit4gl.json'));
    assert.strictEqual(P.findProjectFile(path.join(root, 'deep'), f => false), null);
    const text = P.scaffold([{ name: 'x', main: path.join(root, 'deep/er/x.4gl'), modules: [path.join(root, 'deep/er/x.4gl'), path.join(root, 'deep/y.4gl')] }], root);
    const { project, errors } = P.parseProject(text);
    assert.deepStrictEqual(errors, []);
    assert.deepStrictEqual(project.programs.x, { main: 'deep/er/x.4gl', modules: ['deep/er/x.4gl', 'deep/y.4gl'] });
    fs.rmSync(root, { recursive: true, force: true });
});

test('addModule and addProgram edit the file and keep it valid', () => {
    const base = '/w/proj';
    const text = JSON.stringify({ sets: { c: ['x/*.4gl'] }, programs: { a: { main: 'a/main.4gl', modules: ['a/main.4gl'] }, b: { main: 'b/main.4gl' } } });
    let out = P.addModule(text, 'a', '/w/shared/util.4gl', base);
    let j = JSON.parse(out);
    assert.deepStrictEqual(j.programs.a.modules, ['a/main.4gl', '../shared/util.4gl']);
    assert.deepStrictEqual(j.sets, { c: ['x/*.4gl'] }, 'the rest is kept');
    assert.strictEqual(P.parseProject(out).errors.length, 0);
    assert.deepStrictEqual(JSON.parse(P.addModule(out, 'a', '/w/shared/util.4gl', base)).programs.a.modules, ['a/main.4gl', '../shared/util.4gl'], 'adding twice changes nothing');
    // a program without a list: the starting list (the modules found from the calls) is written first
    j = JSON.parse(P.addModule(text, 'b', '/w/proj/b/new.4gl', base, ['/w/proj/b/main.4gl', '/w/proj/b/calls.4gl']));
    assert.deepStrictEqual(j.programs.b.modules, ['b/main.4gl', 'b/calls.4gl', 'b/new.4gl']);
    assert.strictEqual(P.addModule(text, 'nope', '/w/x.4gl', base), null);
    assert.strictEqual(P.addModule('not json', 'a', '/w/x.4gl', base), null);
    // a new program, also into an empty file
    j = JSON.parse(P.addProgram(text, 'c', '/w/proj/c/main.4gl', ['/w/proj/c/main.4gl', '/w/shared/u.4gl'], base));
    assert.deepStrictEqual(j.programs.c, { main: 'c/main.4gl', modules: ['c/main.4gl', '../shared/u.4gl'] });
    assert.deepStrictEqual(Object.keys(j.programs), ['a', 'b', 'c']);
    assert.deepStrictEqual(JSON.parse(P.addProgram('', 'x', '/w/proj/m.4gl', ['/w/proj/m.4gl'], base)), { programs: { x: { main: 'm.4gl', modules: ['m.4gl'] } } });
    assert.strictEqual(P.addProgram(text, 'a', '/w/proj/a/main.4gl', [], base), null, 'an existing name is refused');
});

test('forms: globs, sets and exclusions work like modules; only .per files are found', () => {
    const root = tree(['app/main.4gl', 'app/forms/a.per', 'app/forms/b.per', 'app/forms/old_c.per', 'app/forms/notes.txt', 'shared/s.per']);
    const { project, errors } = P.parseProject(JSON.stringify({
        sets: { shared: ['shared/*.per'] },
        programs: {
            p: { main: 'app/main.4gl', forms: ['app/forms/*.per', '@shared', '!app/forms/old_*.per'] },
            none: { main: 'app/main.4gl' },
            bad: { main: 'app/main.4gl', forms: ['app/forms/gone.per', 'app/forms/notes.txt', '@nope'] }
        }
    }));
    assert.deepStrictEqual(errors, []);
    const [p, none, bad] = P.resolvePrograms(project, root);
    assert.deepStrictEqual(rel(root, p.forms), ['app/forms/a.per', 'app/forms/b.per', 'shared/s.per']);
    assert.deepStrictEqual(p.problems, []);
    assert.deepStrictEqual(none.forms, []);
    assert.ok(bad.problems.some(s => /form app\/forms\/gone\.per does not exist/.test(s)));
    assert.ok(bad.problems.some(s => /app\/forms\/notes\.txt is not a \.per form/.test(s)));
    assert.ok(bad.problems.some(s => /set @nope is not defined/.test(s)));
    assert.ok(P.parseProject('{"programs":{"p":{"main":"a.4gl","forms":"x.per"}}}').errors[0].includes('"forms" must be an array'));
    fs.rmSync(root, { recursive: true, force: true });
});

test('addForm edits the forms list and keeps the file valid', () => {
    const text = JSON.stringify({ programs: { p: { main: 'a.4gl', modules: ['a.4gl'] } } });
    const root = path.resolve('/proj');
    let next = P.addForm(text, 'p', path.join(root, 'f/x.per'), root);
    assert.deepStrictEqual(JSON.parse(next).programs.p.forms, ['f/x.per']);
    next = P.addForm(next, 'p', path.join(root, 'f/x.per'), root);
    assert.deepStrictEqual(JSON.parse(next).programs.p.forms, ['f/x.per'], 'no duplicate');
    assert.strictEqual(P.addForm(text, 'nope', path.join(root, 'f/x.per'), root), null);
    assert.strictEqual(P.addForm('not json', 'p', path.join(root, 'f/x.per'), root), null);
});

test('c, embedForms and libs: C files and objects, forms built in, library names/options/files', () => {
    const root = tree(['app/main.4gl', 'app/a.c', 'app/b.o', 'app/c.h', 'app/f/pick.per', 'lib/libx.a']);
    const { project, errors } = P.parseProject(JSON.stringify({
        programs: { p: { main: 'app/main.4gl', c: ['app/*.c', 'app/*.o', 'app/gone.c'], embedForms: ['app/f/*.per'], libs: ['m', '-L../lib', 'lib/libx.a', 'lib/gone.so', 'dl'] } }
    }));
    assert.deepStrictEqual(errors, []);
    const [p] = P.resolvePrograms(project, root);
    assert.deepStrictEqual(rel(root, p.cfiles), ['app/a.c', 'app/b.o', 'app/gone.c']);
    assert.deepStrictEqual(rel(root, p.embedForms), ['app/f/pick.per']);
    assert.deepStrictEqual(p.libs, ['-lm', '-L../lib', path.join(root, 'lib/libx.a'), path.join(root, 'lib/gone.so'), '-ldl']);
    assert.ok(p.problems.some(s => /C file app\/gone\.c does not exist/.test(s)));
    assert.ok(p.problems.some(s => /library lib\/gone\.so does not exist/.test(s)));
    assert.strictEqual(p.problems.length, 2);
    assert.ok(P.parseProject('{"programs":{"p":{"main":"a.4gl","libs":"m"}}}').errors[0].includes('"libs" must be an array'));
    fs.rmSync(root, { recursive: true, force: true });
});

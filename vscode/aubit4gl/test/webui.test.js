const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { WebUi, registryEntry, programName, loginUrl, serverProblems } = require('../src/webui');
const { buildDebug } = require('../src/runner');

test('registry entries drop A4GL_UI; program names are safe for the login list', () => {
    assert.deepStrictEqual(registryEntry('p', '/x/p', '/x', { A4GL_UI: 'TUI', FOO: '1' }), { name: 'p', path: '/x/p', cwd: '/x', env: { FOO: '1' } });
    assert.strictEqual(programName('/w/My Prog (1).4gl'), 'My_Prog__1_');
    assert.strictEqual(programName('/w/.4gl'), 'program', 'never empty');
    assert.strictEqual(loginUrl('http://127.0.0.1:1', 'a b', 'x&y'), 'http://127.0.0.1:1/login?autologin=1&program=a%20b&secret=x%26y');
});

test('problems that stop the server are explained', () => {
    assert.match(serverProblems(''), /aubitDir is not set/);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-wu-'));
    try {
        fs.mkdirSync(path.join(dir, 'node'));
        fs.writeFileSync(path.join(dir, 'node', 'server-dev.js'), '');
        assert.match(serverProblems(dir), /npm install/);
        fs.mkdirSync(path.join(dir, 'node', 'node_modules', 'express'), { recursive: true });
        assert.match(serverProblems(dir), /ng build/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const have = !serverProblems(AUBITDIR) && fs.existsSync(path.join(AUBITDIR, 'bin', 'aubit'));

test('real developer server: start, register a built program, sign in with the secret, stop', { skip: !have && 'needs node/server-dev.js with its modules and the built Angular app' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-wu-prog-'));
    const ui = new WebUi({ aubitDir: AUBITDIR, nodePath: process.execPath });
    try {
        fs.writeFileSync(path.join(dir, 'hello.4gl'), 'main\n  display "hello"\nend main\n');
        const out = path.join(dir, 'hello');
        assert.ok((await buildDebug([path.join(dir, 'hello.4gl')], out, { aubitDir: AUBITDIR, cwd: dir })).ok);
        await ui.start();
        assert.ok(ui.running);
        const url = ui.register(registryEntry('hello', out, dir, { FOO: 'bar' }));
        const u = new URL(url);
        assert.strictEqual(u.searchParams.get('program'), 'hello');
        assert.strictEqual(u.hostname, '127.0.0.1');
        const apps = await (await fetch(`${ui.base}/services/applications`)).json();
        assert.ok(apps.some(a => a.name === 'hello' && a.dev));
        const post = secret => fetch(`${ui.base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ program: 'hello', devSecret: secret }) });
        assert.strictEqual((await post('wrong')).status, 401);
        const ok = await (await post(u.searchParams.get('secret'))).json();
        assert.ok(ok.success && ok.startToken);
        assert.notStrictEqual(ui.secret, '', 'a random secret per run');
        const port = ui.port;
        ui.stop();
        await new Promise(r => setTimeout(r, 600));
        await assert.rejects(fetch(`http://127.0.0.1:${port}/services/dev-mode`), 'the server is gone after stop');
        assert.ok(!fs.existsSync(path.join(os.tmpdir(), path.basename(ui.registryFile || 'x'))), 'registry removed');
    } finally { ui.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
});

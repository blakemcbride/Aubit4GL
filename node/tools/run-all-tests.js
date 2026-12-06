#!/usr/bin/env node
// One-command regression run for the Angular web UI + UI_JSON pipeline.
//   npm test              protocol, auth, resume, concurrency + the browser scenarios that need no DB
//   npm run test:db       everything, including the fgldemo scenarios that use (and write to) the
//                         Informix stores7 database
// Starts its own server on private ports (PORT 18080 / CALLBACK_PORT 11234) so it never
// touches a server you have running, and stops it afterwards. Needs the Angular bundle
// built (npx ng build) and test programs compiled against the current library
// (tools/rebuild-progs.sh); `--rebuild` does the latter first.
const { spawn, spawnSync } = require('child_process');
const path = require('path');

const NODE_DIR = path.join(__dirname, '..');
const args = process.argv.slice(2);
const withDb = args.includes('--db');
const rebuild = args.includes('--rebuild');
const only = (args.find(a => a.startsWith('--only=')) || '').replace('--only=', '');

const PORT = process.env.TEST_PORT || '18080';
const CALLBACK_PORT = process.env.TEST_CALLBACK_PORT || '11234';
const AUBITDIR = process.env.AUBITDIR || path.join(NODE_DIR, '..');
const env = {
    ...process.env,
    AUBITDIR,
    PATH: `${AUBITDIR}/bin:${process.env.PATH}:/snap/bin`,
    LD_LIBRARY_PATH: `${AUBITDIR}/lib:${process.env.LD_LIBRARY_PATH || ''}`,
    TEST_SERVER: `http://localhost:${PORT}`,
};

const NODB_BROWSER = ['menu', 'prompt', 'form', 'frontcall', 'iarrtest', 'reconnect', 'busy', 'fieldattrs', 'onkey', 'mobile', 'bigarray', 'attrdisplay', 'linetest'];
const DB_BROWSER = ['construct', 'update', 'oneadd', 'manyadd', 'orders', 'addorder', 'ctrlb', 'stockreports'];

const steps = [
    ['unit field attrs', 'tools/unit-field-attrs-test.js', []],
    ['protocol menu', 'tools/protocol-test.js', ['menu']],
    ['protocol prompt', 'tools/protocol-test.js', ['prompt']],
    ['protocol input', 'tools/protocol-test.js', ['input']],
    ['auth negative', 'tools/auth-negative-test.js', []],
    ['dev server', 'tools/dev-server-test.js', []],
    ['session resume', 'tools/resume-test.js', []],
    ['concurrency x8', 'tools/concurrency-test.js', ['8']],
    ...NODB_BROWSER.map(s => [`browser ${s}`, 'tools/browser-e2e.js', [s]]),
    ...(withDb ? DB_BROWSER.map(s => [`browser ${s} (db)`, 'tools/browser-e2e.js', [s]]) : []),
].filter(([name]) => !only || name.includes(only));

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
    if (rebuild) {
        console.log('== rebuilding test programs');
        const r = spawnSync(path.join(__dirname, 'rebuild-progs.sh'), [], { env, stdio: 'inherit' });
        if (r.status !== 0) { console.error('rebuild failed'); process.exit(2); }
    }

    console.log(`== starting server on :${PORT} (callback :${CALLBACK_PORT})`);
    const server = spawn('node', ['server-angular.js'], {
        cwd: NODE_DIR, env: { ...env, PORT, CALLBACK_PORT }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let serverLog = '';
    server.stdout.on('data', d => serverLog += d);
    server.stderr.on('data', d => serverLog += d);
    let ready = false;
    for (let i = 0; i < 40 && !ready; i++) {
        await sleep(250);
        try { ready = (await fetch(`http://localhost:${PORT}/`)).status < 500; } catch (e) { /* not up yet */ }
    }
    if (!ready) { console.error('server did not start:\n' + serverLog.slice(-1500)); server.kill(); process.exit(2); }

    const results = [];
    for (const [name, script, scriptArgs] of steps) {
        const t0 = Date.now();
        const r = spawnSync('node', [path.join(NODE_DIR, script), ...scriptArgs], { env, encoding: 'utf8', timeout: 240000 });
        const ok = r.status === 0;
        results.push({ name, ok, secs: ((Date.now() - t0) / 1000).toFixed(1) });
        console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${results[results.length - 1].secs}s)`);
        if (!ok) console.log((r.stdout + r.stderr).split('\n').filter(l => /FAIL|Error|TIMEOUT/.test(l)).slice(-6).map(l => '        ' + l).join('\n'));
    }

    server.kill('SIGTERM');
    await sleep(500);
    const failed = results.filter(r => !r.ok);
    console.log(`\n${results.length - failed.length}/${results.length} passed` + (failed.length ? `; FAILED: ${failed.map(f => f.name).join(', ')}` : ''));
    process.exit(failed.length ? 1 : 0);
})();

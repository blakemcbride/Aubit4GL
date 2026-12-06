#!/usr/bin/env node
// server-dev.js (the developer server): refuses to start unsafely, is loopback-only, signs in only with the per-run secret and runs
// registry programs directly. Starts its own server on private ports (default 18081 / 11235).
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { io } = require('socket.io-client');
const { Builder, By, until } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');

const NODE_DIR = path.join(__dirname, '..');
const AUBITDIR = process.env.AUBITDIR || path.join(NODE_DIR, '..');
const PORT = process.env.DEV_TEST_PORT || '18081';
const CALLBACK_PORT = process.env.DEV_TEST_CALLBACK_PORT || '11235';
const SECRET = 'test-secret-0123456789abcdef';
const env = { ...process.env, AUBITDIR, PATH: `${AUBITDIR}/bin:${process.env.PATH}`, LD_LIBRARY_PATH: `${AUBITDIR}/lib:${process.env.LD_LIBRARY_PATH || ''}` };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ': ' + extra : ''}`); if (!ok) fails.push(name); };

function startAttempt(extraEnv) {
    return spawnSync('node', ['server-dev.js'], { cwd: NODE_DIR, env: { ...env, PORT, CALLBACK_PORT, ...extraEnv }, encoding: 'utf8', timeout: 8000 });
}

(async () => {
    // --- refusals
    let r = startAttempt({ A4GL_DEV_SECRET: '' });
    check('refuses to start without a secret', r.status === 1 && /A4GL_DEV_SECRET/.test(r.stderr));
    r = startAttempt({ A4GL_DEV_SECRET: 'short' });
    check('refuses a short secret', r.status === 1);
    r = startAttempt({ A4GL_DEV_SECRET: SECRET, NODE_ENV: 'production' });
    check('refuses NODE_ENV=production', r.status === 1 && /production/.test(r.stderr));
    r = startAttempt({ A4GL_DEV_SECRET: SECRET, HOST: '0.0.0.0' });
    check('refuses a non-loopback HOST', r.status === 1 && /loopback/.test(r.stderr));

    // --- a test program in the registry
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-devsrv-'));
    const src = path.join(dir, 'devmenu.4gl');
    fs.writeFileSync(src, 'main\n  menu "dev"\n    command "Go" "go"\n      display "go"\n    command "Quit" "q"\n      exit menu\n  end menu\nend main\n');
    const out = path.join(dir, 'devmenu');
    const b = spawnSync(path.join(AUBITDIR, 'bin', 'aubit'), ['4glpc', 'devmenu.4gl', '-o', out], { cwd: dir, env, encoding: 'utf8', timeout: 120000 });
    if (!fs.existsSync(out)) { console.log('cannot build the test program:\n' + (b.stdout + b.stderr).slice(-600)); process.exit(2); }
    const registry = path.join(dir, 'programs.json');
    fs.writeFileSync(registry, JSON.stringify([{ name: 'devmenu', path: out, cwd: dir }, { name: 'relative', path: 'devmenu' }, { name: 'bad name!', path: out }]));

    const server = spawn('node', ['server-dev.js'], { cwd: NODE_DIR, env: { ...env, PORT, CALLBACK_PORT, A4GL_DEV_SECRET: SECRET, A4GL_DEV_PROGRAMS_FILE: registry }, stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    server.stdout.on('data', d => log += d); server.stderr.on('data', d => log += d);
    const BASE = `http://127.0.0.1:${PORT}`;
    try {
        let ready = false;
        for (let i = 0; i < 40 && !ready; i++) { await sleep(250); try { ready = (await fetch(`${BASE}/services/dev-mode`)).ok; } catch (e) { /* not yet */ } }
        if (!ready) { console.log('server did not start:\n' + log.slice(-1200)); process.exit(2); }

        check('developer banner', /DEVELOPER Web Server/.test(log));
        check('dev-mode endpoint', (await (await fetch(`${BASE}/services/dev-mode`)).json()).devMode === true);
        const apps = await (await fetch(`${BASE}/services/applications`)).json();
        check('registry program is listed, and flagged', apps.some(a => a.name === 'devmenu' && a.dev));
        check('a relative path and an invalid name are ignored', !apps.some(a => a.name === 'relative' || a.name === 'bad name!'));
        check('its path is not disclosed', !JSON.stringify(apps).includes(dir));

        const login = (body) => fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        check('login without the secret is refused', (await login({ program: 'devmenu' })).status === 401);
        check('login with a wrong secret is refused', (await login({ program: 'devmenu', devSecret: 'x'.repeat(28) })).status === 401);
        check('a PAM-style login is refused', (await login({ username: 'aubit4gl', password: 'x', program: 'devmenu' })).status === 401);
        check('unknown program is refused', (await login({ program: 'nope', devSecret: SECRET })).status === 403);
        const ok = await (await login({ program: 'devmenu', devSecret: SECRET })).json();
        check('login with the secret gives a start token', ok.success && typeof ok.startToken === 'string' && ok.username === os.userInfo().username, JSON.stringify({ ...ok, startToken: '...' }));

        // the program really runs: its UI envelope arrives over the socket
        const started = await new Promise(resolve => {
            const s = io(BASE, { transports: ['websocket'] });
            let got = false;
            s.on('connect', () => s.emit('startProgram', { token: ok.startToken }));
            s.on('command', () => { got = true; });
            setTimeout(() => { s.disconnect(); resolve(got); }, 12000);
        });
        check('the registry program starts and talks to the browser', started);
        const replay = await new Promise(resolve => {
            const s = io(BASE, { transports: ['websocket'] });
            let res = 'silent';
            s.on('connect', () => s.emit('startProgram', { token: ok.startToken }));
            s.on('error', () => { res = 'rejected'; }); s.on('command', () => { res = 'started'; });
            setTimeout(() => { s.disconnect(); resolve(res); }, 2500);
        });
        check('the token is single use', replay === 'rejected', replay);

        const ss = spawnSync('ss', ['-ltnH'], { encoding: 'utf8' }).stdout || '';
        const mine = ss.split('\n').filter(l => new RegExp(`[:.]${PORT}\\s`).test(l));
        check('listens on 127.0.0.1 only', mine.length > 0 && mine.every(l => /127\.0\.0\.1:/.test(l)), mine.join(' | '));
        const cb = ss.split('\n').filter(l => new RegExp(`[:.]${CALLBACK_PORT}\\s`).test(l));
        check('the program callback port is loopback-only too', cb.length > 0 && cb.every(l => /127\.0\.0\.1:/.test(l)), cb.join(' | '));

        // --- the page signs in by itself from the editor's URL (real browser)
        if (!process.env.NO_BROWSER) {
            const opts = new firefox.Options().addArguments('-headless');
            if (fs.existsSync('/snap/firefox/current/usr/lib/firefox/firefox')) opts.setBinary('/snap/firefox/current/usr/lib/firefox/firefox');
            let driver = null;
            try { driver = await new Builder().forBrowser('firefox').setFirefoxOptions(opts).build(); } catch (e) { console.log('skip browser checks (no Firefox/geckodriver): ' + String(e.message).slice(0, 80)); }
            if (driver) {
                try {
                    await driver.get(`http://localhost:${PORT}/login?autologin=1&program=devmenu&secret=${SECRET}`);
                    const item = await driver.wait(async () => {
                        for (const el of await driver.findElements(By.css('.menu-item, .toolbar-item'))) if ((await el.getText()).includes('Go')) return el;
                        return null;
                    }, 25000).catch(() => null);
                    check('autologin: the program\'s menu appears without a login form', !!item);
                    const url = await driver.getCurrentUrl();
                    check('the secret is not left in the address bar', !url.includes(SECRET), url);
                    await driver.get(`http://localhost:${PORT}/login?autologin=1&program=devmenu&secret=${'z'.repeat(28)}`);
                    await sleep(3000);
                    const none = (await driver.findElements(By.css('.menu-item, .toolbar-item'))).length === 0;
                    const msg = (await driver.findElements(By.css('.error-message, .mat-mdc-card-content'))).length > 0;
                    check('autologin with a wrong secret does not start the program', none && msg);
                } finally { await driver.quit(); }
            }
        }
    } finally {
        server.kill('SIGTERM'); await sleep(500);
        fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(fails.length ? `FAILED: ${fails.join(', ')}` : 'PASS');
    process.exit(fails.length ? 1 : 0);
})();

#!/usr/bin/env node
// Concurrent-sessions test: N headless clients run the jsontest1 INPUT program at the
// same time, each submitting values unique to it. Every client must get back ITS OWN
// values (no cross-talk between sessions on the shared :1234 callback port) and the
// server must leave no orphaned program processes behind.
// Usage: node concurrency-test.js [N=8]
const { io } = require('socket.io-client');
const { login } = require('./login');
const { execSync } = require('child_process');
const SERVER = process.env.TEST_SERVER || 'http://localhost:8080';
const N = parseInt(process.argv[2] || '8', 10);

function runClient(i) {
    return new Promise(async (resolve) => {
        const tag = `c${i}-${Math.random().toString(36).slice(2, 7)}`;
        const v1 = `${tag}A`, v2 = `${tag}B`;
        const result = { i, ok: false, why: 'timeout', got: null };
        const t = setTimeout(() => { s.disconnect(); resolve(result); }, 45000);
        let token;
        try { token = await login('jsontest1'); } catch (e) { result.why = e.message; clearTimeout(t); return resolve(result); }
        const s = io(SERVER, { transports: ['websocket'], reconnection: false });
        s.on('connect', () => s.emit('startProgram', { token }));
        s.on('error', e => { result.why = 'server error ' + JSON.stringify(e); });
        s.on('command', env => {
            const cmds = (env.commands || []).filter(c => c);
            const inp = cmds.find(c => c.type === 'INPUT');
            if (inp) {
                const fields = (inp.Fields || []).filter(f => f).map(f => f.Name);
                s.emit('trigger', {
                    ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: fields[fields.length - 1] || '',
                    SVS: fields.map((f, k) => ({ FN: f, FT: '0', T: '1', Value: k === 0 ? v1 : v2 }))
                });
            }
            for (const d of cmds.filter(c => c.type === 'DISPLAY')) {
                const text = String(d.Data || '').trim();
                if (!text.startsWith('got:')) continue;
                result.got = text;
                result.ok = text === `got:${v1}/${v2}`;
                result.why = result.ok ? 'ok' : `expected got:${v1}/${v2}`;
                clearTimeout(t); s.disconnect(); resolve(result);
            }
        });
    });
}

(async () => {
    const t0 = Date.now();
    const results = await Promise.all(Array.from({ length: N }, (_, i) => runClient(i)));
    results.forEach(r => console.log(`${r.ok ? 'ok  ' : 'FAIL'} client ${r.i}: ${r.got || r.why}`));
    await new Promise(r => setTimeout(r, 1500));      // let the server reap programs
    let orphans = 0;
    try { orphans = parseInt(execSync("ps -eo args | grep -c '[j]sontest1.4ae' || true").toString().trim(), 10) || 0; } catch (e) { /* none */ }
    console.log(`${orphans === 0 ? 'ok  ' : 'FAIL'} no leftover jsontest1 processes (${orphans})`);
    const pass = results.every(r => r.ok) && orphans === 0;
    console.log(`${pass ? 'PASS' : 'FAILED'}: ${results.filter(r => r.ok).length}/${N} clients correct in ${Date.now() - t0} ms`);
    process.exit(pass ? 0 : 1);
})();

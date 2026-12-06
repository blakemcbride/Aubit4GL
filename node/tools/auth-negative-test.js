#!/usr/bin/env node
// Negative test: startProgram must refuse (and spawn nothing) without a valid,
// unused token. Also checks a token is single-use.
const { io } = require('socket.io-client');
const { login } = require('./login');
const SERVER = process.env.TEST_SERVER || 'http://localhost:8080';

function attempt(payload, waitMs = 3000) {
    return new Promise(resolve => {
        const s = io(SERVER, { transports: ['websocket'] });
        let result = 'silent';
        s.on('connect', () => s.emit('startProgram', payload));
        s.on('error', () => { result = 'rejected'; });
        s.on('command', () => { result = 'started'; });
        setTimeout(() => { s.disconnect(); resolve(result); }, waitMs);
    });
}

(async () => {
    const fails = [];
    const check = (name, got, want) => { console.log(`${got === want ? 'ok  ' : 'FAIL'} ${name}: ${got}`); if (got !== want) fails.push(name); };
    check('legacy {program,username} payload', await attempt({ program: 'run1', username: 'aubit4gl' }), 'rejected');
    check('bogus token', await attempt({ token: 'deadbeef' }), 'rejected');
    const tok = await login('run1');
    check('valid token', await attempt({ token: tok }, 6000), 'started');
    check('token replay', await attempt({ token: tok }), 'rejected');
    // trigger with no program running must report an error, not stay silent
    const r = await new Promise(resolve => {
        const s = io(SERVER, { transports: ['websocket'] });
        let res = 'silent';
        s.on('connect', () => s.emit('trigger', { ENVELOPEID: '1', ID: '1' }));
        s.on('error', e => { res = e && e.code; });
        setTimeout(() => { s.disconnect(); resolve(res); }, 1500);
    });
    check('trigger without a program reports NO_PROGRAM', r, 'NO_PROGRAM');
    console.log(fails.length ? `FAILED: ${fails.join(', ')}` : 'PASS');
    process.exit(fails.length ? 1 : 0);
})();

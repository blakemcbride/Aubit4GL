#!/usr/bin/env node
// Session-resume test (headless socket.io):
//  1. start run1 (ring menu), note the resumeToken from the 'session' event
//  2. kill the transport (simulated network drop - NOT a deliberate disconnect)
//  3. reconnect on a NEW socket, 'resumeProgram' -> expect session.resumed
//  4. pick the menu's exit item on the new socket -> expect PROGRAMSTOP/CLOSE
//  5. a bogus token and a deliberately-disconnected session must be refused
const { io } = require('socket.io-client');
const { login } = require('./login');
const SERVER = process.env.TEST_SERVER || 'http://localhost:8080';
const fails = [];
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) fails.push(name); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const connect = () => new Promise(res => { const s = io(SERVER, { transports: ['websocket'], reconnection: false }); s.on('connect', () => res(s)); });
const once = (s, ev, ms = 8000) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout waiting for ' + ev)), ms); s.once(ev, d => { clearTimeout(t); res(d); }); });

async function startRun1() {
    const token = await login('run1');
    const s = await connect();
    const sessionP = once(s, 'session');
    const firstCmd = once(s, 'command');
    s.emit('startProgram', { token });
    const session = await sessionP;
    await firstCmd;
    return { s, session };
}

(async () => {
    // --- 1/2: start, then drop the transport
    const { s: s1, session } = await startRun1();
    check('session event carries a resumeToken', typeof session.resumeToken === 'string' && session.resumeToken.length >= 32);
    s1.io.engine.close();            // transport drop, server sees 'transport close'
    await sleep(1000);

    // --- 3: resume on a new socket
    const s2 = await connect();
    const seen = [];
    s2.on('command', env => seen.push(env));
    const resumedP = once(s2, 'session');
    s2.emit('resumeProgram', { resumeToken: session.resumeToken });
    const resumed = await resumedP;
    check('resume accepted', resumed.resumed === true);

    // The menu envelope(s) buffered/flushed or re-sent are not guaranteed; drive the program to its end
    // by selecting the exit item. We need the menu: if it was delivered pre-drop we have no copy, so
    // use the known fgl_exit_menu id (3) used by protocol-test for run1.
    const stopP = new Promise(res => s2.on('command', env => {
        const types = (env.commands || []).filter(c => c).map(c => c.type);
        if (types.includes('PROGRAMSTOP') || types.includes('CLOSE')) res(types);
    }));
    s2.emit('trigger', { ENVELOPEID: '3', ID: '3' });
    let types = null;
    try { types = await Promise.race([stopP, sleep(10000).then(() => null)]); } catch (e) { /* ignore */ }
    check('program completes after resume', !!types, types ? `[${types.join(', ')}]` : '');
    s2.close();

    // --- 5a: bogus token
    const s3 = await connect();
    const errP = once(s3, 'error');
    s3.emit('resumeProgram', { resumeToken: 'nope' });
    const err = await errP;
    check('bogus resume token refused', err && err.code === 'RESUME_FAILED');
    s3.close();

    // --- 5b: deliberate disconnect kills the session (no grace period)
    const { s: s4, session: sess4 } = await startRun1();
    s4.disconnect();                 // 'client namespace disconnect'
    await sleep(1000);
    const s5 = await connect();
    const err5P = once(s5, 'error');
    s5.emit('resumeProgram', { resumeToken: sess4.resumeToken });
    const err5 = await err5P;
    check('deliberate disconnect is not resumable', err5 && err5.code === 'RESUME_FAILED');
    s5.close();

    console.log(fails.length ? `FAILED: ${fails.join(', ')}` : 'PASS');
    process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });

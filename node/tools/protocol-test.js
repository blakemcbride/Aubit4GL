#!/usr/bin/env node
// Headless protocol round-trip test against server-angular.js (plan T9).
// Simulates the Angular browser over socket.io: start a program, react to
// MENU/PROMPT envelopes with TRIGGERED packets, verify the program advances.
//
// Usage:
//   node protocol-test.js menu    # run1.4ae: select fgl_exit_menu, expect PROGRAMSTOP
//   node protocol-test.js prompt  # prompt.4ae: ACCEPT with text, expect DISPLAY echo
//
// Exits 0 on pass, 1 on fail/timeout. Server must be running on :8080.

const { io } = require('socket.io-client');

const scenario = process.argv[2] || 'menu';
const SERVER = process.env.TEST_SERVER || 'http://localhost:8080';
const USER = process.env.TEST_USER || 'aubit4gl';
const TESTTEXT = 'e2e protocol test';

const cfg = {
    menu: { program: 'run1' },
    prompt: { program: 'prompt' },
    input: { program: 'jsontest1' },
}[scenario];
if (!cfg) { console.error('unknown scenario'); process.exit(1); }

const socket = io(SERVER, { transports: ['websocket'] });
let passed = false;
let log = m => console.log(`[${scenario}] ${m}`);

const timer = setTimeout(() => {
    log('TIMEOUT waiting for expected envelope flow');
    socket.disconnect();
    process.exit(1);
}, 20000);

socket.on('connect', () => {
    log(`connected ${socket.id}, starting ${cfg.program}`);
    require('./login').login(cfg.program).then(token => socket.emit('startProgram', { token }), e => { log(e.message); process.exit(1); });
});

socket.on('error', e => log(`server error: ${JSON.stringify(e)}`));

socket.on('command', env => {
    const cmds = (env.commands || []).filter(c => c);
    const types = cmds.map(c => c.type);
    log(`envelope ${env.ID}: [${types.join(', ')}]`);

    if (types.includes('MENU') && scenario === 'menu') {
        const menu = cmds.find(c => c.type === 'MENU');
        const items = (menu.MenuCommands || []).filter(c => c);
        const exit = items.find(i => i.ACTION === 'fgl_exit_menu');
        log(`menu "${menu.TITLE}" with ${items.length} items; selecting exit id=${exit.ID}`);
        socket.emit('trigger', { ENVELOPEID: env.ID, ID: String(exit.ID) });
    }

    if (types.includes('PROMPT') && scenario === 'prompt') {
        log(`prompt text: "${cmds.find(c => c.type === 'PROMPT').TEXT}" — accepting with "${TESTTEXT}"`);
        socket.emit('trigger', {
            ENVELOPEID: env.ID, ID: 'ACCEPT',
            SVS: [{ FN: '', FT: '-1', T: '0', Value: TESTTEXT }],
        });
    }

    if (types.includes('INPUT') && scenario === 'input') {
        const inp = cmds.find(c => c.type === 'INPUT');
        const fields = (inp.Fields || []).filter(f => f).map(f => f.Name);
        log(`INPUT context ${inp.CONTEXT} fields: [${fields.join(', ')}] — accepting with values`);
        socket.emit('trigger', {
            ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: fields[fields.length - 1] || '',
            SVS: fields.map((f, i) => ({ FN: f, FT: '0', T: '1', Value: `val${i + 1}` })),
        });
    }

    if (scenario === 'input') {
        const disp = cmds.find(c => c.type === 'DISPLAY');
        if (disp && String(disp.Data || '').includes('val1') && String(disp.Data).includes('val2')) {
            log(`DISPLAY echoed "${String(disp.Data).trim()}" — input round-trip PASS`);
            passed = true; finish();
        }
    }

    if (types.includes('PROGRAMSTOP') && scenario === 'menu') {
        log('PROGRAMSTOP received — menu round-trip PASS');
        passed = true; finish();
    }

    if (scenario === 'prompt') {
        const disp = cmds.find(c => c.type === 'DISPLAY');
        if (disp && String(disp.Data || '').trim() === TESTTEXT) {
            log(`DISPLAY echoed "${String(disp.Data).trim()}" — prompt round-trip PASS`);
            passed = true; finish();
        }
    }
});

function finish() {
    clearTimeout(timer);
    socket.disconnect();
    setTimeout(() => process.exit(passed ? 0 : 1), 200);
}

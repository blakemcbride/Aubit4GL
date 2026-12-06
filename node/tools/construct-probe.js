#!/usr/bin/env node
// Probe the CONSTRUCT flow in fgldemo: Customer -> Find-cust, dump envelopes,
// then ACCEPT the construct with a criteria value and dump what follows.

const { io } = require('socket.io-client');
const socket = io(process.env.TEST_SERVER || 'http://localhost:8080', { transports: ['websocket'] });
let step = 0;

const timer = setTimeout(() => { console.log('TIMEOUT at step', step); process.exit(1); }, 25000);

socket.on('connect', () => {
    console.log('# connected, starting fgldemo');
    require('./login').login('fgldemo/fgldemo').then(token => socket.emit('startProgram', { token }), e => { console.error(e.message); process.exit(1); });
});

socket.on('command', env => {
    const cmds = (env.commands || []).filter(c => c);
    const types = cmds.map(c => c.type);
    console.log(`# envelope ${env.ID}: [${types.join(', ')}]`);

    for (const c of cmds) {
        if (c.type === 'CONSTRUCT') {
            console.log('CONSTRUCT command:', JSON.stringify(c, null, 1).slice(0, 1500));
        }
        if (['ERROR', 'DISPLAY', 'DISPLAYAT', 'MESSAGE'].includes(c.type) && step >= 3) {
            console.log(`${c.type}:`, JSON.stringify(c).slice(0, 300));
        }
    }

    if (types.includes('MENU') && step === 0) {
        const menu = cmds.find(c => c.type === 'MENU');
        if (menu.TITLE === 'MAIN') {
            step = 1;
            console.log('# selecting Customer (ID 1)');
            setTimeout(() => socket.emit('trigger', { ENVELOPEID: env.ID, ID: '1' }), 300);
        }
    }
    if (types.includes('MENU') && step === 1) {
        const menu = cmds.find(c => c.type === 'MENU');
        if (menu.TITLE === 'CUSTOMER') {
            step = 2;
            console.log('# selecting Find-cust (ID 3)');
            setTimeout(() => socket.emit('trigger', { ENVELOPEID: env.ID, ID: '3' }), 300);
        }
    }
    if (types.includes('CONSTRUCT') && step === 2) {
        step = 3;
        console.log('# CONSTRUCT arrived — replying ACCEPT with fname criteria "A*"');
        setTimeout(() => socket.emit('trigger', {
            ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'fname',
            SVS: [{ FN: 'fname', FT: '0', T: '1', Value: 'A*' }],
        }), 500);
        // give the program time to respond, then exit
        setTimeout(() => { console.log('# done'); process.exit(0); }, 8000);
    }
});

socket.on('error', e => console.log('server error:', JSON.stringify(e)));

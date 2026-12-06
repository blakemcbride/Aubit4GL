#!/usr/bin/env node
// Probe fgldemo Update-cust: Customer -> Find-cust -> ACCEPT -> BROWSE Select
// -> Update-cust -> dump the INPUT envelope -> ACCEPT modified -> dump result.

const { io } = require('socket.io-client');
const socket = io(process.env.TEST_SERVER || 'http://localhost:8080', { transports: ['websocket'] });
let step = 'main';

const timer = setTimeout(() => { console.log('TIMEOUT at step', step); process.exit(1); }, 35000);
const send = (t, delay = 300) => setTimeout(() => { console.log('>>', JSON.stringify(t)); socket.emit('trigger', t); }, delay);

socket.on('connect', () => require('./login').login('fgldemo/fgldemo').then(token => socket.emit('startProgram', { token }), e => { console.error(e.message); process.exit(1); }));

socket.on('command', env => {
    const cmds = (env.commands || []).filter(c => c);
    const types = cmds.map(c => c.type);
    console.log(`# [${step}] envelope ${env.ID}: [${types.join(', ')}]`);

    const menu = cmds.find(c => c.type === 'MENU');
    const input = cmds.find(c => c.type === 'INPUT');
    const err = cmds.find(c => c.type === 'ERROR');
    if (err) console.log('ERROR cmd:', JSON.stringify(err).slice(0, 200));

    if (menu && step === 'main' && menu.TITLE === 'MAIN') {
        step = 'custmenu'; send({ ENVELOPEID: env.ID, ID: '1' });        // Customer
    } else if (menu && step === 'custmenu' && menu.TITLE === 'CUSTOMER') {
        step = 'construct'; send({ ENVELOPEID: env.ID, ID: '3' });       // Find-cust
    } else if (cmds.find(c => c.type === 'CONSTRUCT') && step === 'construct') {
        step = 'browse';
        send({ ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'fname',
               SVS: [{ FN: 'fname', FT: '0', T: '1', Value: 'A*' }] }, 500);
    } else if (menu && step === 'browse' && menu.TITLE === 'BROWSE') {
        step = 'select'; send({ ENVELOPEID: env.ID, ID: '5' });          // Select
    } else if (menu && step === 'select' && menu.TITLE === 'CUSTOMER') {
        step = 'update'; send({ ENVELOPEID: env.ID, ID: '4' });          // Update-cust
    } else if (input && step === 'update') {
        step = 'accept';
        console.log('INPUT envelope (full):', JSON.stringify(cmds, null, 1).slice(0, 2500));
        // reply ACCEPT with a modified company
        send({ ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'company',
               SVS: [
                 { FN: 'fname',   FT: '0', T: '1', Value: 'Alfred' },
                 { FN: 'lname',   FT: '0', T: '1', Value: 'Grant' },
                 { FN: 'company', FT: '0', T: '1', Value: 'Gold Medal Sport' },
                 { FN: 'address1',FT: '0', T: '0', Value: '776 Gary Avenue' },
                 { FN: 'address2',FT: '0', T: '0', Value: '' },
                 { FN: 'city',    FT: '0', T: '0', Value: 'Menlo Park' },
                 { FN: 'state',   FT: '0', T: '0', Value: 'CA' },
                 { FN: 'zipcode', FT: '0', T: '0', Value: '94025' },
                 { FN: 'phone',   FT: '0', T: '0', Value: '415-356-1123' },
               ] }, 800);
        setTimeout(() => { console.log('# done after accept'); process.exit(0); }, 10000);
    }
});
socket.on('error', e => console.log('server error:', JSON.stringify(e)));

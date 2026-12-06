#!/usr/bin/env node
// Probe iarrtest: dump the INPUTARRAY envelope + WAITFOREVENT traffic verbatim,
// then reply per --mode:
//   accept  (default): ACCEPT with edited row1 qty + new row3, ARRCOUNT 3
//   interrupt:         INTERRUPT immediately
//   nosync:            ACCEPT with NO SYNCROWS (rows must stay as the program set them)
// Usage: node iarr-probe.js [accept|interrupt|nosync]

const { io } = require('socket.io-client');
const mode = process.argv[2] || 'accept';
const socket = io(process.env.TEST_SERVER || 'http://localhost:8080', { transports: ['websocket'] });
let step = 'start';
let sentReply = false;

const timer = setTimeout(() => { console.log('TIMEOUT at step', step); process.exit(1); }, 25000);
const send = (t, delay = 400) => setTimeout(() => { console.log('>>', JSON.stringify(t)); socket.emit('trigger', t); }, delay);

socket.on('connect', () => require('./login').login('iarrtest').then(token => socket.emit('startProgram', { token }), e => { console.error(e.message); process.exit(1); }));

socket.on('command', env => {
    const cmds = (env.commands || []).filter(c => c);
    const types = cmds.map(c => c.type);
    console.log(`# [${step}] envelope ${env.ID}: [${types.join(', ')}]`);
    // Dump everything verbatim — this is a capture tool.
    console.log(JSON.stringify(env, null, 1));

    const ia = cmds.find(c => c.type === 'INPUTARRAY');
    const wfe = cmds.find(c => c.type === 'WAITFOREVENT');

    if (ia) step = 'gotinputarray';

    if (wfe && step === 'gotinputarray' && !sentReply) {
        sentReply = true;
        step = 'replied';
        if (mode === 'interrupt') {
            send({ ENVELOPEID: env.ID, ID: 'INTERRUPT' });
        } else if (mode === 'nosync') {
            send({ ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'qty', SCRLINE: 2, ARRLINE: 2, ARRCOUNT: 2 });
        } else {
            send({
                ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'qty',
                SCRLINE: 3, ARRLINE: 3, ARRCOUNT: 3,
                SYNCROWS: [
                    { ROW: 1, SVS: [
                        { FN: 'code',  FT: '0', T: '1', Value: 'A1' },
                        { FN: 'descr', FT: '0', T: '1', Value: 'First item' },
                        { FN: 'qty',   FT: '0', T: '1', Value: '99' } ] },
                    { ROW: 3, SVS: [
                        { FN: 'code',  FT: '0', T: '1', Value: 'C3' },
                        { FN: 'descr', FT: '0', T: '1', Value: 'Third item' },
                        { FN: 'qty',   FT: '0', T: '1', Value: '33' } ] }
                ]
            });
        }
        setTimeout(() => { console.log('# done'); process.exit(0); }, 8000);
    }
});
socket.on('error', e => console.log('server error:', JSON.stringify(e)));
socket.on('programExit', d => console.log('# programExit', JSON.stringify(d)));

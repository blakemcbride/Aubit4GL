#!/usr/bin/env node
// Probe fgldemo Orders -> Add-order, the real-world INPUT ARRAY:
//   MAIN(2 Orders) -> ORDERS(1 Add-order) -> CONSTRUCT customer_num
//   -> BROWSE(5 Select) -> INPUT order header -> INPUT ARRAY s_items.*
//
// Dumps every envelope from the INPUT ARRAY onward verbatim. --mode picks
// what to send once the array is up:
//   capture (default): dump the INPUTARRAY/WAITFOREVENT, then INTERRUPT out
//                      (no DB insert)
//   afterfield:        type stock_num+manu_code on row 1 and fire the
//                      AFTER FIELD manu_code event -> get_item() DB lookup
//                      should push description/unit_price back as WFE Rows
//   accept:            full path incl. quantity, then ACCEPT (DB INSERT +
//                      invoice report)
// Usage: node addorder-probe.js [capture|afterfield|accept]

const { io } = require('socket.io-client');
const mode = process.argv[2] || 'capture';
const socket = io(process.env.TEST_SERVER || 'http://localhost:8080', { transports: ['websocket'] });

let step = 'main';
let arrEnvelope = null;     // INPUTARRAY command once seen
let events = [];            // its Events[]
let wfeCount = 0;

// s_items screen-record column order; WAITFOREVENT Rows[].Values are positional
// against it. `shadow` is row 1's last-known cell state as the program sees it.
const FIELDS = ['item_num', 'stock_num', 'manu_code', 'description',
                'quantity', 'unit_price', 'total_price'];
const shadow = { item_num: '1', stock_num: '', manu_code: '', description: '',
                 quantity: '', unit_price: '', total_price: '' };

const timer = setTimeout(() => { console.log('TIMEOUT at step', step); process.exit(1); }, 60000);
const send = (t, delay = 400) => setTimeout(() => {
    console.log('>>', JSON.stringify(t));
    socket.emit('trigger', t);
}, delay);

const evId = (name, field) => {
    const e = events.find(ev => ev.event === name &&
        (field === undefined || String(ev.FIELD || '') === field));
    return e ? String(e.ID) : null;
};

socket.on('connect', () => require('./login').login('fgldemo/fgldemo').then(token => socket.emit('startProgram', { token }), e => { console.error(e.message); process.exit(1); }));

socket.on('command', env => {
    const cmds = (env.commands || []).filter(c => c);
    const types = cmds.map(c => c.type);
    const menu = cmds.find(c => c.type === 'MENU');
    const input = cmds.find(c => c.type === 'INPUT');
    const construct = cmds.find(c => c.type === 'CONSTRUCT');
    const inputarray = cmds.find(c => c.type === 'INPUTARRAY');
    const wfe = cmds.find(c => c.type === 'WAITFOREVENT');

    // Once we are in the array, dump everything verbatim (minus base64 form data)
    if (arrEnvelope || inputarray) {
        console.log(`# [${step}] envelope ${env.ID}: [${types.join(', ')}]`);
        console.log(JSON.stringify(cmds, (k, v) =>
            (k === 'Data' && Array.isArray(v)) ? '<base64 form>' : v, 1));
    } else {
        console.log(`# [${step}] envelope ${env.ID}: [${types.join(', ')}]`);
    }

    for (const c of cmds) {
        if (c.type === 'MESSAGE') console.log('   MESSAGE:', JSON.stringify(c.Data));
        if (c.type === 'ERROR')   console.log('   ERROR:',   JSON.stringify(c.Data));
        if (c.type === 'DISPLAY') console.log('   DISPLAY:', JSON.stringify(c.Data));
    }

    if (menu && step === 'main' && menu.TITLE === 'MAIN') {
        step = 'ordersmenu'; send({ ENVELOPEID: env.ID, ID: '2' });          // Orders
    } else if (menu && step === 'ordersmenu' && menu.TITLE === 'ORDERS') {
        step = 'construct'; send({ ENVELOPEID: env.ID, ID: '1' });           // Add-order
    } else if (construct && step === 'construct') {
        step = 'browse';
        send({ ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'customer_num',
               SVS: [{ FN: 'customer_num', FT: '0', T: '1', Value: '106' }] }, 600);
    } else if (menu && step === 'browse' && menu.TITLE === 'BROWSE') {
        step = 'header'; send({ ENVELOPEID: env.ID, ID: '5' });              // Select
    } else if (input && step === 'header') {
        step = 'inputarray';
        console.log('# order-header INPUT fields:',
            JSON.stringify((input.Fields || []).filter(f => f).map(f => f.Name)));
        send({ ENVELOPEID: env.ID, ID: 'ACCEPT', INFIELD: 'ship_instruct',
               SVS: [
                 { FN: 'order_date',    FT: '0', T: '1', Value: '08/07/2026' },
                 { FN: 'po_num',        FT: '0', T: '1', Value: 'PO-E2E-1' },
                 { FN: 'ship_instruct', FT: '0', T: '1', Value: 'LEAVE AT DOOR' },
               ] }, 600);
    } else if (inputarray) {
        arrEnvelope = inputarray;
        events = (inputarray.Events || []).filter(e => e);
        console.log('# INPUT ARRAY events:', JSON.stringify(events));
        step = 'inarray';
    }

    // Drive the array once it is up (one trigger per WAITFOREVENT)
    if (step === 'inarray' && wfe) {
        wfeCount++;
        // Absorb whatever the program wrote into row 1's cells (get_item's
        // DISPLAY TO comes back here) so the next SYNCROWS echoes it.
        const back = (wfe.Rows || []).filter(r => r).find(r => r.SUBSCRIPT === 1);
        if (back) {
            (back.Values || []).forEach((v, i) => {
                if (v !== null && FIELDS[i] !== undefined) shadow[FIELDS[i]] = String(v);
            });
            console.log('# row 1 state from program:', JSON.stringify(shadow));
        }
        // Send the row's CURRENT cell state, not just what we typed: values the
        // program pushed back (get_item's description/unit_price) live in the
        // cells too, and the 4GL reads them off p_items -- AFTER FIELD quantity
        // skips item_total() if unit_price came back NULL. Mirrors the Angular
        // handler's shadow-copy dirty tracking (T=1 when changed).
        const row1 = (stock, manu, qty) => {
            const cur = { ...shadow, stock_num: stock, manu_code: manu };
            if (qty) cur.quantity = qty;
            const svs = FIELDS.map(fn => ({
                FN: fn, FT: '0',
                T: cur[fn] !== shadow[fn] ? '1' : '0',
                Value: cur[fn],
            }));
            Object.assign(shadow, cur);   // what we just sent is the new baseline
            return svs;
        };
        const base = { ENVELOPEID: env.ID, SCRLINE: 1, ARRLINE: 1, ARRCOUNT: 1 };

        if (mode === 'ctrlb') {
            // ON KEY (CONTROL-B) -> get_stock(): opens a nested window with a
            // DISPLAY ARRAY of the stock list while the INPUT ARRAY waits.
            if (wfeCount === 1) {
                const id = evId('ONKEY');
                console.log('# firing ON KEY CONTROL-B, event id =', id);
                send({ ...base, ID: id, INFIELD: 'stock_num',
                       SYNCROWS: [{ ROW: 1, SVS: row1('1', 'HRO', '') }] }, 400);
            } else {
                console.log('# after CTRL-B — interrupting out');
                send({ ENVELOPEID: env.ID, ID: 'INTERRUPT' }, 400);
                setTimeout(() => { console.log('# done'); process.exit(0); }, 6000);
                step = 'done';
            }
        } else if (mode === 'capture') {
            console.log('# capture mode — interrupting out of the array');
            send({ ENVELOPEID: env.ID, ID: 'INTERRUPT' }, 400);
            setTimeout(() => { console.log('# done'); process.exit(0); }, 6000);
            step = 'done';
        } else if (wfeCount === 1) {
            // Fire AFTER FIELD manu_code with stock 1/HRO typed on row 1:
            // get_item() should SELECT description/unit_price and DISPLAY TO
            // the cells -> expect them back as Rows on the next WAITFOREVENT.
            const id = evId('AFTER_FIELD', 'manu_code') || evId('AFTER_FIELD');
            console.log('# firing AFTER FIELD manu_code, event id =', id);
            send({ ...base, ID: id, INFIELD: 'manu_code',
                   SYNCROWS: [{ ROW: 1, SVS: row1('1', 'HRO', '') }] }, 400);
        } else if (wfeCount === 2 && mode === 'accept') {
            const id = evId('AFTER_FIELD', 'quantity') || 'ACCEPT';
            console.log('# firing AFTER FIELD quantity, event id =', id);
            send({ ...base, ID: id, INFIELD: 'quantity',
                   SYNCROWS: [{ ROW: 1, SVS: row1('1', 'HRO', '2') }] }, 400);
        } else if (mode === 'accept') {
            // ACCEPT must still carry the row: the driver syncs p_items from
            // SYNCROWS, so omitting it commits NULLs over values the program
            // itself computed (item_total's total_price).
            console.log('# accepting the array, row 1 =', JSON.stringify(shadow));
            send({ ...base, ID: 'ACCEPT', INFIELD: 'quantity',
                   SYNCROWS: [{ ROW: 1, SVS: FIELDS.map(fn => (
                       { FN: fn, FT: '0', T: '0', Value: shadow[fn] })) }] }, 400);
            setTimeout(() => { console.log('# done'); process.exit(0); }, 15000);
            step = 'done';
        } else {
            console.log('# afterfield mode — interrupting out');
            send({ ENVELOPEID: env.ID, ID: 'INTERRUPT' }, 400);
            setTimeout(() => { console.log('# done'); process.exit(0); }, 6000);
            step = 'done';
        }
    }
});
socket.on('error', e => console.log('server error:', JSON.stringify(e)));
socket.on('programExit', d => console.log('# programExit', JSON.stringify(d)));

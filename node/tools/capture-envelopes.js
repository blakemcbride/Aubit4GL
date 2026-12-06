#!/usr/bin/env node
// Envelope capture harness for the ui_json driver (JSON_PIPELINE_PLAN.md T6).
// Listens on a TCP port, logs every byte from the 4GL program, splits the
// stream into envelopes by brace depth, and validates each with JSON.parse.
// Optionally sends a TRIGGERED JSON line back after the first MENU/PROMPT
// envelope (--reply '{"ID":"1"}').
//
// Usage: node capture-envelopes.js [port] [--reply JSON] [--out file]

const net = require('net');
const fs = require('fs');

const args = process.argv.slice(2);
const port = parseInt(args.find(a => /^\d+$/.test(a)) || '14350', 10);
// --reply may be given multiple times: replies are consumed in order, one per
// envelope that contains an interactive command (MENU/PROMPT/INPUT/CONSTRUCT)
const replies = [];
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--reply' && args[i + 1]) replies.push(args[i + 1]);
}
const outIx = args.indexOf('--out');
const outFile = outIx >= 0 ? args[outIx + 1] : '/tmp/envelopes.raw';

let raw = '';
let results = [];
let replyIdx = 0;

function scanEnvelopes(buf) {
    // Split concatenated JSON objects by tracking brace depth outside strings.
    const found = [];
    let depth = 0, start = -1, inStr = false, esc = false;
    for (let i = 0; i < buf.length; i++) {
        const c = buf[i];
        if (inStr) {
            if (esc) esc = false;
            else if (c === '\\') esc = true;
            else if (c === '"') inStr = false;
            continue;
        }
        if (c === '"') { inStr = true; continue; }
        if (c === '{') { if (depth === 0) start = i; depth++; }
        else if (c === '}') {
            depth--;
            if (depth === 0 && start >= 0) {
                found.push(buf.slice(start, i + 1));
                start = -1;
            }
        }
    }
    return { found, rest: depth > 0 && start >= 0 ? buf.slice(start) : '' };
}

const server = net.createServer(sock => {
    console.log('# program connected');
    sock.on('data', d => {
        raw += d.toString('utf8');
        fs.writeFileSync(outFile, raw);
        const { found } = scanEnvelopes(raw);
        while (results.length < found.length) {
            const txt = found[results.length];
            let verdict;
            try {
                const obj = JSON.parse(txt);
                const types = (obj.Commands || [])
                    .filter(c => c !== null)
                    .map(c => c.type);
                verdict = { ok: true, id: obj.ID, types };
                console.log(`ENVELOPE ${obj.ID} OK: [${types.join(', ')}]`);
                if (replyIdx < replies.length &&
                    types.some(t => ['MENU', 'PROMPT', 'INPUT', 'CONSTRUCT', 'DISPLAYARRAY'].includes(t))) {
                    const reply = replies[replyIdx++];
                    setTimeout(() => {
                        console.log(`# sending trigger ${replyIdx}/${replies.length}: ${reply}`);
                        sock.write(reply + '\n');
                    }, 400);
                }
            } catch (e) {
                verdict = { ok: false, error: e.message };
                console.log(`ENVELOPE INVALID JSON: ${e.message}`);
                // locate the failure point for the report
                const m = /position (\d+)/.exec(e.message);
                if (m) {
                    const p = parseInt(m[1], 10);
                    console.log('  context: ...' +
                        JSON.stringify(txt.slice(Math.max(0, p - 80), p + 80)) + '...');
                }
            }
            results.push(verdict);
        }
    });
    sock.on('close', () => {
        console.log(`# closed. ${results.length} envelopes, ` +
            `${results.filter(r => r.ok).length} valid, ` +
            `${results.filter(r => !r.ok).length} invalid. Raw: ${outFile}`);
    });
});
server.listen(port, () => console.log(`# capture listening on :${port}`));

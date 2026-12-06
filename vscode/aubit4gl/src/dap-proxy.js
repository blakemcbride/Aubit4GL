#!/usr/bin/env node
'use strict';
/**
 * Debug adapter for Aubit 4GL: gdb's own DAP server (`gdb --interpreter=dap`, gdb 14 or later) behind a filter that
 * turns C-level output into 4GL-level output (see debug-transform.js). Speaks DAP on stdin/stdout.
 */
const { spawn } = require('child_process');
const { Reader, frame } = require('./dap');
const fs = require('fs');
const { Transformer } = require('./debug-transform');
const { makeEnricher } = require('./enrich');

const gdb = spawn(process.env.A4GL_GDB || 'gdb', ['-q', '--interpreter=dap'], { stdio: ['pipe', 'pipe', 'inherit'] });
const t = new Transformer();
const fromClient = new Reader(), fromGdb = new Reader();

gdb.on('error', e => {
    const msg = { seq: 1, type: 'event', event: 'output', body: { category: 'stderr', output: `Cannot start gdb: ${e.message}. The Aubit 4GL debugger needs gdb 14 or later (DAP support).\n` } };
    process.stdout.write(frame(msg));
    process.exit(1);
});
process.stdin.on('data', d => { for (const m of fromClient.push(d)) for (const o of t.fromClient(m)) gdb.stdin.write(frame(o)); });
// Requests the proxy makes itself (to format DECIMAL values): seq -> resolver
const EVAL_SEQ = 950000;
let evalSeq = EVAL_SEQ;
const pendingEval = new Map();
function evaluate(expression, frameId) {
    return new Promise(resolve => {
        const seq = ++evalSeq;
        const timer = setTimeout(() => { pendingEval.delete(seq); resolve(null); }, 3000);
        pendingEval.set(seq, body => { clearTimeout(timer); resolve(body); });
        gdb.stdin.write(frame({ seq, type: 'request', command: 'evaluate', arguments: { expression, frameId, context: 'watch' } }));
    });
}

const sourceCache = new Map();
function sourceText(file) {
    try { const st = fs.statSync(file); const c = sourceCache.get(file); if (c && c.mtime === st.mtimeMs) return c.text; const text = fs.readFileSync(file, 'utf8'); sourceCache.set(file, { mtime: st.mtimeMs, text }); return text; } catch (e) { return null; }
}

/** Show each top-level variable the way a 4GL programmer thinks of it (DATE as a date, DECIMAL as a number, 4GL type on hover). */
const enrichVariables = makeEnricher({ evaluate, sourceText });

gdb.stdout.on('data', async d => {
    for (const m of fromGdb.push(d)) {
        if (m.type === 'response' && pendingEval.has(m.request_seq)) { pendingEval.get(m.request_seq)(m.success ? m.body : null); pendingEval.delete(m.request_seq); continue; }
        const r = t.fromAdapter(m);
        if (r.forward && r.forward.type === 'response' && r.forward.command === 'variables' && r.forward.frame) {
            enrichVariables(r.forward).then(x => process.stdout.write(frame(x)), () => process.stdout.write(frame(r.forward)));
        } else if (r.forward) process.stdout.write(frame(r.forward));
        for (const q of r.inject) gdb.stdin.write(frame(q));
    }
});

// gdb must not outlive us (it also holds the debuggee): it ignores a polite SIGTERM while it is busy
const stop = () => { try { gdb.kill('SIGKILL'); } catch (e) { /* gone */ } process.exit(0); };
gdb.on('exit', () => process.exit(0));
process.stdin.on('end', stop);
process.stdin.on('close', stop);
for (const sig of ['SIGTERM', 'SIGHUP', 'SIGINT']) process.on(sig, stop);
process.on('exit', () => { try { gdb.kill('SIGKILL'); } catch (e) { /* gone */ } });

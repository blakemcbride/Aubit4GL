'use strict';
/**
 * Makes gdb's DAP output read like a 4GL debugger. The program is debugged as the C code the compiler generated
 * (mapped to .4gl lines by #line directives), so without this the user would see C: argc/argv, registers, the
 * compiler's own `_objData`-style locals, and `aclfgl_show` for a function called `show`.
 *
 * Pure: feed it the messages travelling each way (fromClient records requests, fromAdapter returns the message to
 * forward, or null to drop it).
 */
const SCOPE_DROP = new Set(['Arguments', 'Registers']);          // 4GL parameters are popped into locals; argc/argv are noise

/** gdb prints a CHAR(n) buffer padded: "abc    " or "abc\000\000". Show what a 4GL programmer sees. */
function cleanCharValue(v) {
    if (typeof v !== 'string') return v;
    const m = /^(?:0x[0-9a-f]+ )?"(.*)"(?:, '\\000' <repeats \d+ times>)?$/s.exec(v);
    if (!m) return v;
    const text = m[1].replace(/(?:\\000)+$/, '').replace(/ +$/, '');
    return `"${text}"`;
}

/**
 * A 4GL expression as a C expression for gdb: `=` is comparison, `<>` is `!=`, AND/OR/NOT, MOD, TRUE/FALSE, 4GL string quotes. Text
 * inside double quotes is left alone. Anything gdb cannot evaluate (functions, dates, decimals) is reported by gdb as an error.
 */
function toC(expr) {
    return String(expr).split(/("(?:[^"\\]|\\.)*")/).map((part, i) => {
        if (i % 2) return part;
        return part
            .replace(/<>/g, '!=')
            .replace(/(^|[^<>=!])=(?!=)/g, '$1==')
            .replace(/\band\b/gi, '&&').replace(/\bor\b/gi, '||').replace(/\bnot\b/gi, '!')
            .replace(/\bmod\b/gi, '%')
            .replace(/\btrue\b/gi, '1').replace(/\bfalse\b/gi, '0')
            .replace(/\bnull\b/gi, '0')
            .replace(/\bunits\b/gi, '*');
    }).join('');
}

/** C function name -> 4GL name. */
function fglName(n) {
    if (n === 'main') return 'MAIN';
    const m = /^aclfgl_(.+)$/.exec(n);
    return m ? m[1] : n;
}

const HELD = new Set(['setBreakpoints', 'setFunctionBreakpoints', 'setInstructionBreakpoints', 'setExceptionBreakpoints', 'setDataBreakpoints', 'configurationDone']);
const INJECTED_SEQ = 900000;
// A virtual exception filter: "stop when the runtime raises an error". gdb has no such filter, so it becomes a function breakpoint on
// A4GL_exitwith (what the runtime calls for every runtime error) next to the user's own function breakpoints.
const ERROR_FILTER = 'fgl-runtime-errors';
const ERROR_FUNCTION = 'A4GL_exitwith';

/**
 * A 4GL program can run to completion in a few milliseconds - before VS Code has sent its breakpoints. So the proxy makes
 * gdb stop at the start of MAIN (a temporary breakpoint), holds the breakpoint requests and `configurationDone` until that
 * stop, and, once VS Code has said it is configured, resumes the program itself (unless the user asked to stop on entry).
 *
 * gdb 15 starts the program the moment `launch` arrives and ignores `configurationDone`; gdb 14 and gdb 16 and later start it
 * on `configurationDone`, so holding that until the stop would wait for ever. The proxy therefore sends its own straight after
 * `launch`/`attach`. A second one is an error in gdb 16+ and restarts the program in gdb 14, so the client's is never passed on:
 * a `threads` request goes in its place (it keeps its turn behind the breakpoint requests) and the answer is turned back.
 */
class Transformer {
    constructor() {
        this.phase = 'idle';            // idle -> launching (waiting for the entry stop) -> ready
        this.userStopOnEntry = false;
        this.held = [];
        this.entryThread = 1;
        this.resumeAfter = null;        // seq of the client's configurationDone
        this.requests = new Map();      // seq -> {command, arguments}
        this.topRefs = new Set();       // the Locals scope: compiler-internal `_x` variables are hidden here
        this.frames = new Map();        // frameId -> {id, path, name}   (from the latest stackTrace)
        this.refFrame = new Map();      // variablesReference of a Locals scope -> its frame
        this.localRefs = new Set();     // the Locals scope and the records nested in it: CHAR padding is trimmed in all of them
        this.errorsOn = false;          // the "runtime errors" filter is checked
        this.userFnBps = [];            // the client's own function breakpoints
        this.errorBpId = null;          // gdb's id of our A4GL_exitwith breakpoint
        this.trimStack = false;         // the program stopped inside the runtime: show the 4GL statement that called it as the top frame
    }

    /** The function breakpoints gdb should have: the user's, plus ours when the filter is on. */
    mergedFunctionBreakpoints() { return [...this.userFnBps, ...(this.errorsOn ? [{ name: ERROR_FUNCTION }] : [])]; }

    /** A request of the proxy's own; its answer is not forwarded to the client. */
    inject(command, args) { return { seq: INJECTED_SEQ + (this.injected = (this.injected || 0) + 1), type: 'request', command, arguments: args }; }

    functionBreakpointsRequest() { return this.inject('setFunctionBreakpoints', { breakpoints: this.mergedFunctionBreakpoints() }); }

    /** @returns the requests to forward to gdb now (possibly none: held, or several: a flushed backlog) */
    fromClient(msg) {
        if (!msg || msg.type !== 'request') return [msg];
        if (msg.command === 'evaluate' && msg.arguments && typeof msg.arguments.expression === 'string' && /^(watch|hover|clipboard)$/.test(msg.arguments.context || '')) {
            msg.arguments.expression = toC(msg.arguments.expression);
        }
        if (msg.command === 'setFunctionBreakpoints') {
            this.userFnBps = (msg.arguments && msg.arguments.breakpoints) || [];
            msg.arguments = { ...msg.arguments, breakpoints: this.mergedFunctionBreakpoints() };
        }
        if (msg.command === 'setExceptionBreakpoints') {
            const a = msg.arguments || {};
            const was = this.errorsOn;
            this.errorsOn = (a.filters || []).includes(ERROR_FILTER) || (a.filterOptions || []).some(o => o.filterId === ERROR_FILTER);
            msg.arguments = { ...a, filters: (a.filters || []).filter(f => f !== ERROR_FILTER), filterOptions: (a.filterOptions || []).filter(o => o.filterId !== ERROR_FILTER) };
            if (was !== this.errorsOn) {
                const fn = this.functionBreakpointsRequest();
                if (this.phase === 'launching') { this.held.push(this.record(msg), fn); return []; }
                return [this.record(msg), fn];
            }
        }
        if (msg.command === 'launch') {
            this.phase = 'launching';
            msg.arguments = msg.arguments || {};
            this.userStopOnEntry = !!msg.arguments.stopAtBeginningOfMainSubprogram;
            msg.arguments.stopAtBeginningOfMainSubprogram = true;
        } else if (msg.command === 'attach') {
            this.phase = 'launching';
            this.userStopOnEntry = false;
        }
        if (this.phase === 'launching' && HELD.has(msg.command)) { this.held.push(msg); return []; }
        if (msg.command === 'launch' || msg.command === 'attach') return [this.record(msg), this.inject('configurationDone', {})];
        return [this.record(msg)];
    }

    record(msg) {
        this.requests.set(msg.seq, { command: msg.command, arguments: msg.arguments || {} });
        if (msg.command === 'configurationDone') {
            this.resumeAfter = msg.seq;
            return { seq: msg.seq, type: 'request', command: 'threads', arguments: {} };
        }
        return msg;
    }

    /** @returns {{forward: object|null, inject: object[]}} the message for the client (or null) and requests to send to gdb */
    fromAdapter(msg) {
        const none = [];
        if (msg && msg.type === 'event' && msg.event === 'stopped' && this.phase === 'launching') {
            this.phase = 'ready';
            this.entryThread = (msg.body && msg.body.threadId) || 1;
            const flush = this.held.splice(0).map(m => this.record(m));
            return { forward: this.userStopOnEntry ? msg : null, inject: flush };
        }
        if (msg && msg.type === 'response' && msg.request_seq >= INJECTED_SEQ) {
            const bps = msg.success && msg.body && msg.body.breakpoints;
            if (bps && this.errorsOn && bps.length > this.userFnBps.length) this.errorBpId = bps[this.userFnBps.length].id;
            return { forward: null, inject: none };
        }
        if (msg && msg.type === 'event' && msg.event === 'stopped' && msg.body) {
            const hit = this.errorBpId !== null && (msg.body.hitBreakpointIds || []).includes(this.errorBpId);
            this.trimStack = hit;
            if (hit) { msg.body.reason = 'exception'; msg.body.description = '4GL runtime error'; msg.body.text = 'The runtime reported an error (A4GL_exitwith)'; }
        }
        if (msg && msg.type === 'response' && msg.request_seq === this.resumeAfter && this.resumeAfter !== null) {
            this.resumeAfter = null;
            this.requests.delete(msg.request_seq);
            const out = { seq: msg.seq, type: 'response', request_seq: msg.request_seq, command: 'configurationDone', success: true };
            const inject = this.userStopOnEntry ? none : [this.inject('continue', { threadId: this.entryThread })];
            return { forward: out, inject };
        }
        return { forward: this.transform(msg), inject: none };
    }

    transform(msg) {
        if (!msg || msg.type !== 'response' || !msg.success) return msg;
        const req = this.requests.get(msg.request_seq);
        this.requests.delete(msg.request_seq);
        if (!req || !msg.body) return msg;
        switch (req.command) {
            case 'initialize': {
                msg.body.exceptionBreakpointFilters = [...(msg.body.exceptionBreakpointFilters || []),
                    { filter: ERROR_FILTER, label: '4GL runtime errors', description: 'Stop where the runtime raises an error (before WHENEVER ERROR handles it)', default: false }];
                return msg;
            }
            case 'setFunctionBreakpoints': {
                if (msg.body.breakpoints && msg.body.breakpoints.length > this.userFnBps.length) {
                    if (this.errorsOn) this.errorBpId = msg.body.breakpoints[this.userFnBps.length].id;
                    msg.body.breakpoints = msg.body.breakpoints.slice(0, this.userFnBps.length);       // the client did not ask for ours
                }
                return msg;
            }
            case 'scopes': {
                msg.body.scopes = msg.body.scopes.filter(s => !SCOPE_DROP.has(s.name));
                // Globals (newer gdb versions only) is the C file's static variables: the 4GL module variables and compiler internals
                for (const s of msg.body.scopes) if (s.name === 'Locals' || s.name === 'Globals') {
                    s.name = s.name === 'Locals' ? 'Variables' : 'Module variables';
                    delete s.namedVariables;                                    // it counts the hidden ones
                    this.topRefs.add(s.variablesReference); this.localRefs.add(s.variablesReference);
                    this.refFrame.set(s.variablesReference, this.frames.get(req.arguments.frameId) || null);
                }
                return msg;
            }
            case 'variables': {
                if (!this.localRefs.has(req.arguments.variablesReference)) return msg;
                const top = this.topRefs.has(req.arguments.variablesReference);
                msg.body.variables = msg.body.variables.filter(v => !(top && v.name.startsWith('_'))).map(v => {
                    if (v.variablesReference) { this.localRefs.add(v.variablesReference); this.refFrame.set(v.variablesReference, this.refFrame.get(req.arguments.variablesReference) || null); }
                    return { ...v, value: cleanCharValue(v.value) };
                });
                // for the proxy (not sent to the client): which frame these variables belong to, and which reference was asked for
                Object.defineProperty(msg, 'frame', { value: this.refFrame.get(req.arguments.variablesReference) || null, enumerable: false });
                Object.defineProperty(msg, 'ref', { value: req.arguments.variablesReference, enumerable: false });
                return msg;
            }
            case 'stackTrace': {
                if (this.trimStack && msg.body.stackFrames) {
                    const first = msg.body.stackFrames.findIndex(f => f.source && /\.4gl$/i.test(f.source.path || f.source.name || ''));
                    if (first > 0) { msg.body.stackFrames = msg.body.stackFrames.slice(first); if (msg.body.totalFrames) msg.body.totalFrames -= first; }
                }
                this.frames.clear();
                for (const f of msg.body.stackFrames || []) {
                    f.name = fglName(f.name);
                    this.frames.set(f.id, { id: f.id, path: f.source && f.source.path, name: f.name });
                    if (f.source && !/\.4gl$/i.test(f.source.path || f.source.name || '')) {
                        f.presentationHint = 'subtle';                         // runtime library frames
                        f.source.presentationHint = 'deemphasize';
                    }
                }
                return msg;
            }
            default: return msg;
        }
    }
}

module.exports = { Transformer, cleanCharValue, fglName, toC, ERROR_FILTER, ERROR_FUNCTION };

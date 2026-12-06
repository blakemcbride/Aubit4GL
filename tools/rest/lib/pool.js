'use strict';
// A pool of 4GL REST worker processes (programs linked with rest_runtime.c). Each worker handles one
// request at a time (4GL calls are atomic and single threaded); the pool queues the rest.
const { spawn } = require('child_process');
const readline = require('readline');

class Worker {
    constructor(pool, index) {
        this.pool = pool; this.index = index; this.proc = null; this.busy = null; this.ready = false;
        this.rapidFailures = 0; this.startedAt = 0; this.stopped = false;
    }

    start() {
        const { program, args, env, log } = this.pool.opts;
        this.startedAt = Date.now();
        const proc = spawn(program, args || [], { env: { ...process.env, ...env }, detached: true, stdio: ['pipe', 'pipe', 'pipe'] });
        this.proc = proc;
        this.ready = true;
        const rl = readline.createInterface({ input: proc.stdout });
        rl.on('line', line => this.onLine(line));
        readline.createInterface({ input: proc.stderr }).on('line', l => log(`[w${this.index}] ${l}`));
        proc.stdin.on('error', () => { /* worker died; 'exit' handles it */ });
        proc.on('error', e => { log(`[w${this.index}] spawn error: ${e.message}`); });
        proc.on('exit', (code, sig) => this.onExit(code, sig));
    }

    onLine(line) {
        let msg;
        try { msg = JSON.parse(line); } catch (e) { this.pool.opts.log(`[w${this.index}] non-protocol output ignored: ${line.slice(0, 200)}`); return; }
        const job = this.busy;
        if (!job) return;
        this.busy = null;
        clearTimeout(job.timer);
        job.resolve(msg);
        this.pool.pump();
    }

    onExit(code, sig) {
        this.ready = false;
        const job = this.busy;
        this.busy = null;
        if (job) {
            clearTimeout(job.timer);
            job.reject(Object.assign(new Error(job.timedOut ? 'request timed out' : `worker exited (${sig || 'code ' + code}) while handling the request`),
                { code: job.timedOut ? 'timeout' : 'worker_crashed' }));
        }
        if (this.stopped) return;
        this.rapidFailures = Date.now() - this.startedAt < 2000 ? this.rapidFailures + 1 : 0;
        if (this.rapidFailures >= 5) { this.pool.opts.log(`[w${this.index}] keeps failing at startup - giving up on this worker`); this.failed = true; this.pool.pump(); return; }
        const delay = Math.min(5000, 200 * 2 ** this.rapidFailures);
        setTimeout(() => { if (!this.stopped) { this.start(); this.pool.pump(); } }, delay);
    }

    run(job) {
        this.busy = job;
        job.timer = setTimeout(() => { job.timedOut = true; this.kill(); }, this.pool.opts.timeoutMs);
        try { this.proc.stdin.write(JSON.stringify(job.request) + '\n'); } catch (e) { /* exit handler reports it */ }
    }

    kill() {
        if (!this.proc) return;
        try { process.kill(-this.proc.pid, 'SIGKILL'); } catch (e) { try { this.proc.kill('SIGKILL'); } catch (e2) { /* gone */ } }
    }

    stop() { this.stopped = true; this.kill(); }
}

class Pool {
    constructor(opts) {
        this.opts = { workers: 2, timeoutMs: 30000, maxQueue: 100, log: () => {}, ...opts };
        this.workers = Array.from({ length: this.opts.workers }, (_, i) => new Worker(this, i + 1));
        this.queue = [];
        this.nextId = 1;
    }

    start() { this.workers.forEach(w => w.start()); return this; }

    stats() {
        return {
            total: this.workers.length,
            ready: this.workers.filter(w => w.ready && !w.failed).length,
            busy: this.workers.filter(w => w.busy).length,
            queued: this.queue.length,
        };
    }

    /** @returns Promise<object> the worker's response message; rejects with {code} on crash/timeout/overload */
    call(request) {
        if (this.workers.every(w => w.failed)) return Promise.reject(Object.assign(new Error('no working worker processes'), { code: 'unavailable' }));
        if (this.queue.length >= this.opts.maxQueue) return Promise.reject(Object.assign(new Error('too many queued requests'), { code: 'overloaded' }));
        return new Promise((resolve, reject) => {
            this.queue.push({ request: { id: this.nextId++, ...request }, resolve, reject });
            this.pump();
        });
    }

    pump() {
        while (this.queue.length) {
            const w = this.workers.find(x => x.ready && !x.busy && !x.failed);
            if (!w) break;
            w.run(this.queue.shift());
        }
        if (this.queue.length && this.workers.every(w => w.failed)) {
            this.queue.splice(0).forEach(j => j.reject(Object.assign(new Error('no working worker processes'), { code: 'unavailable' })));
        }
    }

    stop() { this.workers.forEach(w => w.stop()); }
}

module.exports = { Pool };

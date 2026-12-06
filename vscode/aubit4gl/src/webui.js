'use strict';
/**
 * "Run in Web UI": a private developer web server (node/server-dev.js) for the programs you are editing. No VS Code API.
 *
 * The server is started by the editor with a random per-run secret, on free loopback ports, with a registry file that lists the
 * programs to offer; the editor opens /login?autologin=1&program=NAME&secret=... which signs in by itself. See the header of
 * node/server-dev.js for what that server does (and does not) check.
 */
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { aubitEnv } = require('./runner');

const freePort = () => new Promise((resolve, reject) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); s.on('error', reject); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** The registry entry for a built program. A4GL_UI is left to the server (it must be JSON). */
function registryEntry(name, program, cwd, env) {
    const e = { ...env };
    delete e.A4GL_UI;
    return { name, path: program, cwd, env: e };
}

/** The program name as the login page lists it: letters, digits, dot, dash, underscore. */
const programName = file => path.basename(file).replace(/\.\w+$/, '').replace(/[^A-Za-z0-9_.-]/g, '_') || 'program';

function loginUrl(base, program, secret) {
    return `${base}/login?autologin=1&program=${encodeURIComponent(program)}&secret=${encodeURIComponent(secret)}`;
}

/** Problems that would stop the server from starting, as a message, or null. */
function serverProblems(aubitDir) {
    const dir = path.join(aubitDir || '', 'node');
    if (!aubitDir || !fs.existsSync(path.join(dir, 'server-dev.js'))) return `node/server-dev.js was not found under ${aubitDir || '(aubit4gl.aubitDir is not set)'}.`;
    if (!fs.existsSync(path.join(dir, 'node_modules', 'express'))) return `The web server's Node modules are not installed: run "npm install" in ${dir}.`;
    if (!fs.existsSync(path.join(dir, 'Aubit4GLWebAngular', 'dist', 'aubit4gl-web-angular', 'browser', 'index.html'))) return `The web UI is not built: run "npx ng build" in ${path.join(dir, 'Aubit4GLWebAngular')}.`;
    return null;
}

class WebUi {
    /** @param {{aubitDir:string, env?:object, nodePath?:string, onExit?:Function, spawnFn?:Function, log?:Function}} o */
    constructor(o) { this.o = o; this.proc = null; this.port = 0; this.secret = ''; this.registryFile = ''; this.entries = []; this.dir = ''; }

    get running() { return !!this.proc && this.proc.exitCode === null && !this.proc.killed; }
    get base() { return `http://127.0.0.1:${this.port}`; }

    async start() {
        if (this.running) return;
        const bad = serverProblems(this.o.aubitDir);
        if (bad) throw new Error(bad);
        this.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-webui-'));
        this.registryFile = path.join(this.dir, 'programs.json');
        this.entries = [];
        this.writeRegistry();
        this.secret = crypto.randomBytes(24).toString('hex');
        this.port = await freePort();
        const callback = await freePort();
        const node = this.o.nodePath || 'node';
        const env = { ...aubitEnv(this.o.aubitDir, this.o.env), PORT: String(this.port), CALLBACK_PORT: String(callback), A4GL_DEV_SECRET: this.secret, A4GL_DEV_PROGRAMS_FILE: this.registryFile, NODE_ENV: 'development', HOST: '127.0.0.1' };
        if (!this.o.nodePath) { env.ELECTRON_RUN_AS_NODE = '1'; }
        const cmd = this.o.nodePath || process.execPath;
        this.proc = (this.o.spawnFn || spawn)(cmd, ['server-dev.js'], { cwd: path.join(this.o.aubitDir, 'node'), env, stdio: ['ignore', 'pipe', 'pipe'] });
        this.output = '';
        const add = d => { this.output += d; if (this.output.length > 20000) this.output = this.output.slice(-10000); if (this.o.log) this.o.log(String(d)); };
        this.proc.stdout.on('data', add); this.proc.stderr.on('data', add);
        this.proc.on('exit', () => { this.cleanup(); if (this.o.onExit) this.o.onExit(); });
        for (let i = 0; i < 60; i++) {
            if (!this.running) throw new Error(`The web server stopped at start-up:\n${this.output.slice(-800)}`);
            try { if ((await fetch(`${this.base}/services/dev-mode`)).ok) return; } catch (e) { /* not yet */ }
            await sleep(250);
        }
        this.stop();
        throw new Error(`The web server did not start in time:\n${this.output.slice(-800)}`);
    }

    writeRegistry() { fs.writeFileSync(this.registryFile, JSON.stringify(this.entries)); }

    /** Offer a built program; the server re-reads the registry on every request. Returns the URL that signs in and starts it. */
    register(entry) {
        this.entries = [...this.entries.filter(e => e.name !== entry.name), entry];
        this.writeRegistry();
        return loginUrl(this.base, entry.name, this.secret);
    }

    stop() {
        if (this.proc && this.running) { try { this.proc.kill('SIGTERM'); } catch (e) { /* gone */ } }
        this.cleanup();
    }

    cleanup() { if (this.dir) { try { fs.rmSync(this.dir, { recursive: true, force: true }); } catch (e) { /* gone */ } this.dir = ''; } }
}

module.exports = { WebUi, registryEntry, programName, loginUrl, serverProblems, freePort };

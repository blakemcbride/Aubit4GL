#!/usr/bin/env node
'use strict';
// REST gateway for 4GL functions.
//
//   node gateway.js --program ./rest_server.4ae --api rest_api.json [--port 8090] [--host 127.0.0.1]
//                   [--workers 2] [--timeout 30000] [--max-queue 100] [--api-key SECRET] [--cors ORIGIN] [--title "My API"]
//                   [--aubitdir DIR] [--env KEY=VALUE ...]   (environment for the 4GL workers, e.g. DBDATE=Y4MD-)
//
//   POST /api/<function>   body {"param":value,...} or [value,...]   ->  {"result": ..., "status": 0}
//   GET  /api/functions    list of exported functions
//   GET  /api/openapi.json OpenAPI 3 document
//   GET  /api/health       worker pool state (no auth)
//
// The API key may also come from $A4GL_REST_API_KEY. Binds to 127.0.0.1 by default: put it behind a
// reverse proxy with TLS before exposing it.
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const { Pool } = require('./lib/pool');
const { buildOpenApi } = require('./lib/openapi');

function parseArgs(argv) {
    const o = { port: 8090, host: '127.0.0.1', workers: 2, timeout: 30000, title: '4GL functions' };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (!a.startsWith('--')) throw new Error('unexpected argument ' + a);
        const k = a.slice(2);
        const v = argv[++i];
        if (v === undefined) throw new Error('missing value for ' + a);
        if (k === 'env') {                      // repeatable: --env KEY=VALUE
            const eq = v.indexOf('=');
            if (eq < 1) throw new Error('--env needs KEY=VALUE');
            (o.env = o.env || {})[v.slice(0, eq)] = v.slice(eq + 1);
        } else o[k === 'api-key' ? 'apiKey' : k] = ['port', 'workers', 'timeout', 'max-queue'].includes(k) ? parseInt(v, 10) : v;
    }
    return o;
}

const MAX_BODY = 1024 * 1024;
const STATUS = { payload_too_large: 413, bad_request: 400, bad_args: 400, unknown_function: 404, unauthorized: 401, overloaded: 503, unavailable: 503, timeout: 504, worker_crashed: 502 };

function startGateway(opts) {
    const api = JSON.parse(fs.readFileSync(opts.api, 'utf8'));
    const apiKey = opts.apiKey || process.env.A4GL_REST_API_KEY || '';
    const log = opts.log || (m => console.log(m));
    // Workers need the Aubit runtime libraries: add them from AUBITDIR so the gateway can be started from
    // any shell (a missing library shows up as the worker exiting with code 127)
    const aubitdir = opts.aubitdir || process.env.AUBITDIR;
    const workerEnv = { ...opts.env };
    if (aubitdir) {
        workerEnv.AUBITDIR = aubitdir;
        workerEnv.LD_LIBRARY_PATH = `${aubitdir}/lib:${workerEnv.LD_LIBRARY_PATH || process.env.LD_LIBRARY_PATH || ''}`;
        workerEnv.PATH = `${aubitdir}/bin:${workerEnv.PATH || process.env.PATH || ''}`;
    }
    const pool = new Pool({ program: opts.program, args: opts.programArgs || [require('path').resolve(opts.api)], env: workerEnv, workers: opts.workers, timeoutMs: opts.timeout, maxQueue: opts['max-queue'] || 100, log }).start();
    const openapiBase = () => buildOpenApi(api, { title: opts.title, apiKey: !!apiKey });

    const send = (res, code, body, extra) => {
        const text = JSON.stringify(body);
        res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text), 'Cache-Control': 'no-store', ...extra });
        res.end(text);
    };
    const fail = (res, code, errCode, message) => send(res, code, { error: { code: errCode, message } });

    const authorized = req => {
        if (!apiKey) return true;
        const h = req.headers['authorization'] || '';
        const given = h.startsWith('Bearer ') ? h.slice(7) : (req.headers['x-api-key'] || '');
        const a = crypto.createHash('sha256').update(String(given)).digest();
        const b = crypto.createHash('sha256').update(apiKey).digest();
        return crypto.timingSafeEqual(a, b);
    };

    const readBody = req => new Promise((resolve, reject) => {
        const chunks = []; let size = 0, tooLarge = false;
        req.on('data', c => { size += c.length; if (size > MAX_BODY) tooLarge = true; else chunks.push(c); });   // keep draining so we can still answer
        req.on('end', () => tooLarge ? reject(Object.assign(new Error(`request body is larger than ${MAX_BODY} bytes`), { code: 'payload_too_large' })) : resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });

    const server = http.createServer(async (req, res) => {
        const t0 = Date.now();
        const url = new URL(req.url, 'http://x');
        res.on('finish', () => log(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - t0}ms`));
        const cors = opts.cors ? { 'Access-Control-Allow-Origin': opts.cors, 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-API-Key', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' } : {};
        const reply = (code, body) => send(res, code, body, cors);
        try {
            if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
            if (url.pathname === '/api/health') return reply(200, { ok: pool.stats().ready > 0, ...pool.stats() });
            if (!authorized(req)) return reply(401, { error: { code: 'unauthorized', message: 'missing or wrong API key' } });
            if (url.pathname === '/api/openapi.json' && req.method === 'GET') {
                const doc = openapiBase();
                doc.servers = [{ url: `http://${req.headers.host}` }];
                return reply(200, doc);
            }
            if (url.pathname === '/api/functions' && req.method === 'GET') return reply(200, api.functions);
            const m = /^\/api\/([A-Za-z_][A-Za-z_0-9]*)$/.exec(url.pathname);
            if (!m) return reply(404, { error: { code: 'not_found', message: 'no such route' } });
            const fn = m[1].toLowerCase();
            const def = api.functions[fn];
            if (!def) return reply(404, { error: { code: 'unknown_function', message: `no exported function named '${fn}'` } });
            if (req.method !== 'POST') return reply(405, { error: { code: 'method_not_allowed', message: 'use POST' } });

            const raw = await readBody(req);
            let body;
            if (raw.trim() === '') body = def.params.length ? undefined : [];
            else { try { body = JSON.parse(raw); } catch (e) { return reply(400, { error: { code: 'bad_request', message: 'body is not valid JSON' } }); } }
            const request = { fn };
            if (Array.isArray(body)) request.args = body;
            else if (body && typeof body === 'object') request.params = body;
            else if (def.params.length === 0) request.args = [];
            else return reply(400, { error: { code: 'bad_args', message: 'send a JSON object of named parameters or an array of arguments' } });

            const r = await pool.call(request);
            if (!r.ok) return reply(STATUS[r.error.code] || 500, { error: r.error });
            const names = def.returns.map(x => x.name);
            const result = r.result.length === 0 ? null : r.result.length === 1 ? r.result[0] : Object.fromEntries(r.result.map((v, i) => [names[i] || `value${i + 1}`, v]));
            return reply(200, { result, status: r.status });
        } catch (e) {
            return reply(STATUS[e.code] || 500, { error: { code: e.code || 'internal_error', message: e.message } });
        }
    });

    return new Promise(resolve => server.listen(opts.port, opts.host, () => {
        log(`REST gateway on http://${opts.host}:${server.address().port}  (${Object.keys(api.functions).length} functions, ${opts.workers} workers${apiKey ? ', API key required' : ', NO API key'})`);
        resolve({ server, pool, port: server.address().port, close: () => new Promise(r => { pool.stop(); server.close(() => r()); }) });
    }));
}

if (require.main === module) {
    let opts;
    try { opts = parseArgs(process.argv.slice(2)); if (!opts.program || !opts.api) throw new Error('--program and --api are required'); }
    catch (e) { console.error(e.message + '\nusage: node gateway.js --program ./server.4ae --api rest_api.json [--port 8090] [--host 127.0.0.1] [--workers 2] [--timeout 30000] [--aubitdir DIR] [--api-key KEY] [--cors ORIGIN] [--env KEY=VALUE]'); process.exit(2); }
    startGateway(opts).then(g => {
        const stop = () => g.close().then(() => process.exit(0));
        process.on('SIGTERM', stop); process.on('SIGINT', stop);
    });
}

module.exports = { startGateway };

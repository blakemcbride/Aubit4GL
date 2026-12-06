// End-to-end test of the REST stack: real compiler -> fglproto -> gen-rest -> rest_server.4ae -> gateway -> HTTP.
// Skipped if the Aubit tree is not built (needs bin/aubit and bin/fglproto).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { startGateway } = require('../gateway');

const AUBITDIR = process.env.AUBITDIR || path.join(__dirname, '..', '..', '..');
const HERE = path.join(__dirname, '..');
const have = fs.existsSync(path.join(AUBITDIR, 'bin', 'aubit')) && fs.existsSync(path.join(AUBITDIR, 'bin', 'fglproto'));
const skip = !have && 'Aubit tree not built';
const env = { ...process.env, AUBITDIR, PATH: `${AUBITDIR}/bin:${process.env.PATH}`, LD_LIBRARY_PATH: `${AUBITDIR}/lib:${process.env.LD_LIBRARY_PATH || ''}` };
const aubit = (cwd, ...args) => execFileSync(path.join(AUBITDIR, 'bin', 'aubit'), args, { cwd, env, stdio: 'pipe' });

let dir, gw, base, secured;

async function post(fn, body, headers = {}, port = base) {
    const r = await fetch(`http://127.0.0.1:${port}/api/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
}

test.before(async () => {
    if (!have) return;
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-rest-'));
    for (const f of ['examples/rest_example.4gl', 'examples/main.4gl']) fs.copyFileSync(path.join(HERE, f), path.join(dir, path.basename(f)));
    aubit(dir, '4glpc', '-t', 'WRITE', 'rest_example.4gl');
    aubit(dir, 'fglproto', '-w', 'rest_example');
    execFileSync('node', [path.join(HERE, 'gen-rest.js'), 'prototypes.js', '.', '--dll', 'functions.so'], { cwd: dir });
    aubit(dir, '4glpc', '--as-dll', '-o', 'functions.so', 'rest_example.4gl');
    aubit(dir, '4glpc', '-o', 'rest_server.4ae', 'main.4gl');
    const common = { program: path.join(dir, 'rest_server.4ae'), api: path.join(dir, 'rest_api.json'), port: 0, host: '127.0.0.1', env, log: () => {} };
    gw = await startGateway({ ...common, workers: 3, timeout: 1500 });
    base = gw.port;
    secured = await startGateway({ ...common, workers: 1, timeout: 5000, apiKey: 's3cret' });
});
test.after(async () => { if (gw) await gw.close(); if (secured) await secured.close(); if (dir) fs.rmSync(dir, { recursive: true, force: true }); });

test('named parameters, array arguments', { skip }, async () => {
    assert.deepStrictEqual((await post('add', { a: 2, b: 3 })).body, { result: 5, status: 0 });
    assert.deepStrictEqual((await post('add', [40, 2])).body, { result: 42, status: 0 });
    assert.deepStrictEqual((await post('ADD', [1, 1])).body.result, 2, 'function names are case-insensitive');
});

test('strings round trip with quotes, backslashes, unicode', { skip }, async () => {
    const name = 'Zoë "Q" \\ ☃ 日本';
    assert.strictEqual((await post('greet', { name })).body.result, `hello, ${name}!`);
});

test('numeric NULL comes back as null, doubles as numbers', { skip }, async () => {
    assert.strictEqual((await post('divide', [1, 4])).body.result, 0.25);
    assert.strictEqual((await post('divide', [1, 0])).body.result, null);
    assert.strictEqual((await post('divide', [null, 2])).body.result, null, 'NULL argument is passed through');
});

test('several return values become a named object; DISPLAY output does not corrupt the protocol', { skip }, async () => {
    const r = await post('describe', { n: 12, label: 'abc', ratio: 1.5 });
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(Object.values(r.body.result), [24, 'abc', 3, 1]);
});

test('functions that return nothing give result null', { skip }, async () => {
    assert.deepStrictEqual((await post('nothing', [])).body, { result: null, status: 0 });
    assert.deepStrictEqual((await post('nothing', '')).body.result, null, 'empty body is fine for a no-arg function');
    assert.deepStrictEqual((await post('nothing', {})).body.result, null, '{} is fine for a no-arg function');
    assert.strictEqual((await post('NoThInG', [])).status, 200, 'function names are case-insensitive');
});

test('errors: unknown function, wrong arity, wrong types, missing/unknown named params, bad JSON', { skip }, async () => {
    assert.strictEqual((await post('nope', [])).status, 404);
    const arity = await post('add', [1]);
    assert.strictEqual(arity.status, 400); assert.strictEqual(arity.body.error.code, 'bad_args');
    assert.strictEqual((await post('add', ['x', 1])).status, 400);
    assert.strictEqual((await post('add', [1.5, 1])).status, 400, 'a fraction is not an INTEGER');
    assert.strictEqual((await post('add', [3000000000, 1])).status, 400, 'out of INTEGER range');
    assert.strictEqual((await post('describe', [40000, 'x', 1])).status, 400, 'out of SMALLINT range');
    assert.match((await post('add', { a: 1 })).body.error.message, /missing parameter 'b'/);
    assert.match((await post('add', { a: 1, b: 2, c: 3 })).body.error.message, /unknown parameter 'c'/);
    assert.strictEqual((await post('add', '{not json')).status, 400);
    const get = await fetch(`http://127.0.0.1:${base}/api/add`);
    assert.strictEqual(get.status, 405);
    // a rejected request must not poison the worker's 4GL stack
    assert.strictEqual((await post('add', [1, 2])).body.result, 3);
});

test('timeout kills the worker (504), the pool recovers', { skip }, async () => {
    const t0 = Date.now();
    const r = await post('slow', [30]);
    assert.strictEqual(r.status, 504);
    assert.ok(Date.now() - t0 < 4000);
    await new Promise(res => setTimeout(res, 600));
    assert.strictEqual((await post('add', [1, 1])).body.result, 2);
});

test('a crashing function gives 502 and the worker is restarted', { skip }, async () => {
    const r = await post('crash', []);
    assert.strictEqual(r.status, 502);
    assert.strictEqual(r.body.error.code, 'worker_crashed');
    await new Promise(res => setTimeout(res, 800));
    assert.strictEqual((await post('add', [5, 5])).body.result, 10);
});

test('concurrent requests are correct and workers run in parallel', { skip }, async () => {
    const many = await Promise.all(Array.from({ length: 40 }, (_, i) => post('add', [i, i])));
    many.forEach((r, i) => assert.strictEqual(r.body.result, i * 2));
    const t0 = Date.now();
    const slow = await Promise.all([1, 1, 1].map(s => post('slow', [s])));
    slow.forEach(r => assert.strictEqual(r.status, 200));
    assert.ok(Date.now() - t0 < 2500, `3 x slow(1) on 3 workers took ${Date.now() - t0}ms`);
});

test('oversized body gets 413 and the gateway keeps working', { skip }, async () => {
    const r = await fetch(`http://127.0.0.1:${base}/api/greet`, { method: 'POST', body: JSON.stringify({ name: 'x'.repeat(2 * 1024 * 1024) }) });
    assert.strictEqual(r.status, 413);
    assert.strictEqual((await r.json()).error.code, 'payload_too_large');
    assert.strictEqual((await post('add', [1, 2])).body.result, 3);
});

test('API key: required, bearer or x-api-key, health stays open', { skip }, async () => {
    assert.strictEqual((await post('add', [1, 2], {}, secured.port)).status, 401);
    assert.strictEqual((await post('add', [1, 2], { Authorization: 'Bearer wrong' }, secured.port)).status, 401);
    assert.strictEqual((await post('add', [1, 2], { Authorization: 'Bearer s3cret' }, secured.port)).body.result, 3);
    assert.strictEqual((await post('add', [1, 2], { 'X-API-Key': 's3cret' }, secured.port)).body.result, 3);
    const h = await fetch(`http://127.0.0.1:${secured.port}/api/health`);
    assert.strictEqual(h.status, 200);
});

test('OpenAPI document and function list describe the exported functions', { skip }, async () => {
    const doc = await (await fetch(`http://127.0.0.1:${base}/api/openapi.json`)).json();
    assert.strictEqual(doc.openapi, '3.0.3');
    assert.deepStrictEqual(Object.keys(doc.paths).sort(), ['add', 'crash', 'describe', 'divide', 'greet', 'nothing', 'slow'].map(n => `/api/${n}`));
    assert.deepStrictEqual(doc.paths['/api/add'].post.requestBody.content['application/json'].schema.required, ['a', 'b']);
    assert.strictEqual(doc.paths['/api/describe'].post.requestBody.content['application/json'].schema.properties.n.type, 'integer');
    const fns = await (await fetch(`http://127.0.0.1:${base}/api/functions`)).json();
    assert.strictEqual(fns.greet.params[0].name, 'name');
});

// ---- Database-backed functions (opt-in: needs an Informix server). Also exercises build-rest.sh.
//   A4GL_REST_TEST_DB=test1 INFORMIXDIR=/home/informix INFORMIXSERVER=... node --test test/rest.test.js
const DB = process.env.A4GL_REST_TEST_DB;
const dbSkip = (!have && 'Aubit tree not built') || (!DB && 'set A4GL_REST_TEST_DB=<database> to run');

test('database functions via build-rest.sh: record return, NULL, not-found status, DBDATE', { skip: dbSkip }, async () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-restdb-'));
    try {
        fs.copyFileSync(path.join(AUBITDIR, 'tools', 'test', 'gsoap', 'functions.4gl'), path.join(d, 'functions.4gl'));
        fs.writeFileSync(path.join(d, 'functions.4gl'), fs.readFileSync(path.join(d, 'functions.4gl'), 'utf8').replace(/^main[\s\S]*?^end main\s*/im, ''));
        const denv = { ...env, A4GL_SQLTYPE: 'esql' };
        execFileSync(path.join(HERE, 'build-rest.sh'), ['--database', DB, 'functions.4gl'], { cwd: d, env: denv, stdio: 'pipe' });
        const g = await startGateway({ program: path.join(d, 'rest_build', 'rest_server.4ae'), api: path.join(d, 'rest_build', 'rest_api.json'),
            port: 0, host: '127.0.0.1', workers: 1, timeout: 20000, env: { ...denv, DBDATE: 'Y4MD-' }, log: () => {} });
        try {
            assert.strictEqual((await post('get_tabname', { lv_id: 1 }, {}, g.port)).body.result, 'systables');
            assert.strictEqual((await post('get_tabid', { lv_tabname: 'systables' }, {}, g.port)).body.result, 1);
            const rec = (await post('get_tabrecord', [1], {}, g.port)).body.result;
            assert.strictEqual(rec.tabname, 'systables');
            assert.strictEqual(rec.tabid, 1);
            assert.match(rec.created, /^\d{4}-\d\d-\d\d$/, 'DBDATE=Y4MD- gives ISO dates');
            const none = (await post('get_tabname', [999999], {}, g.port)).body;
            assert.strictEqual(none.status, 100, 'NOTFOUND is reported as status 100');
        } finally { await g.close(); }
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

// ---- Registration from 4GL: file lookup via DBPATH, rest_register(), and clear errors
const { spawnSync } = require('child_process');
function runWorker(program, args, input, extraEnv, cwd) {
    return spawnSync(program, args, { input, env: { ...env, ...extraEnv }, cwd, encoding: 'utf8', timeout: 20000 });
}

test('run_rest_server("file") finds the API file along DBPATH and the library next to it', { skip }, () => {
    const elsewhere = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-cwd-'));
    try {
        const r = runWorker(path.join(dir, 'rest_server.4ae'), ['rest_api.json'], '{"id":1,"fn":"add","args":[20,22]}\n', { DBPATH: dir }, elsewhere);
        assert.match(r.stdout, /"result":\[42\]/, r.stderr);
    } finally { fs.rmSync(elsewhere, { recursive: true, force: true }); }
});

test('rest_register() is callable from 4GL and returns the number of functions', { skip }, () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-reg-'));
    try {
        for (const f of ['rest_api.json', 'functions.so']) fs.copyFileSync(path.join(dir, f), path.join(d, f));
        fs.writeFileSync(path.join(d, 'reg.4gl'), [
            'main', 'define n integer',
            'call rest_register("rest_api.json") returning n',
            'display "registered=", n using "<<<<"',
            'call rest_register("nope.json") returning n',
            'display "bad=", n',
            'call run_rest_server()', 'end main', ''].join('\n'));
        aubit(d, '4glpc', '-o', 'reg.4ae', 'reg.4gl');
        const r = runWorker(path.join(d, 'reg.4ae'), [], '{"id":1,"fn":"add","args":[1,2]}\n', {}, d);
        // DISPLAYs before the server loop starts still use the real stdout; the loop then takes it over
        assert.match(r.stdout, /registered=7/, r.stdout + r.stderr);       // 7 functions in the example
        assert.match(r.stdout, /bad=\s*-1/);
        assert.match(r.stderr, /rest_register: cannot read API file 'nope.json'/);
        assert.match(r.stdout, /"result":\[3\]/, 'run_rest_server() with no argument serves the functions already registered');
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('clear errors: missing API file, missing library, function not in the library, bad JSON', { skip }, () => {
    const server = path.join(dir, 'rest_server.4ae');
    let r = runWorker(server, ['/nonexistent/api.json'], '', {}, dir);
    assert.strictEqual(r.status, 2);
    assert.match(r.stderr, /cannot read API file '\/nonexistent\/api.json'/);

    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-err-'));
    try {
        const api = JSON.parse(fs.readFileSync(path.join(dir, 'rest_api.json'), 'utf8'));
        const write = (obj, name = 'api.json') => { fs.writeFileSync(path.join(d, name), typeof obj === 'string' ? obj : JSON.stringify(obj)); return path.join(d, name); };
        r = runWorker(server, [write({ ...api, dll: 'no_such_library.so' })], '', {}, d);
        assert.strictEqual(r.status, 2);
        assert.match(r.stderr, /cannot load function library 'no_such_library.so' \(tried:/);

        fs.copyFileSync(path.join(dir, 'functions.so'), path.join(d, 'functions.so'));
        r = runWorker(server, [write({ ...api, functions: { ...api.functions, ghost: { params: [], returns: [] } } })], '', {}, d);
        assert.strictEqual(r.status, 2);
        assert.match(r.stderr, /does not contain: ghost .*LOCAL/);

        r = runWorker(server, [write('{ not json')], '', {}, d);
        assert.match(r.stderr, /not valid JSON/);
        r = runWorker(server, [write({ dll: 'functions.so' })], '', {}, d);
        assert.match(r.stderr, /needs a "dll" name and a "functions" object/);
        const badType = JSON.parse(JSON.stringify(api)); badType.functions.add.params[0].decl = 'text';
        r = runWorker(server, [write(badType)], '', {}, d);
        assert.match(r.stderr, /function 'add': parameter 1 has no usable name\/decl/);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

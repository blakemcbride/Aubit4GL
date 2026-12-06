'use strict';
/**
 * Turns an `aubit4gl` launch configuration into what gdb's DAP server wants. Dependencies are injected so it is testable.
 *
 * launch.json:
 *   { "type": "aubit4gl", "request": "launch", "name": "Debug 4GL",
 *     "source": "${file}",            main module (default: the active .4gl file)
 *     "sources": ["util.4gl"],        more modules linked into the program (default: found from the calls the program makes)
 *     "args": [], "cwd": "...", "env": {},
 *     "build": true,                  compile with debug info first (default)
 *     "program": "...",               or debug an already built program (needs `4glpc -g` and INCLINES=yes)
 *     "console": "internal" | "terminal",   terminal: run under gdbserver in an integrated terminal (curses programs)
 *     "stopOnEntry": false }
 */
const path = require('path');
const crypto = require('crypto');

/** @returns {Promise<{config?:object, error?:string, warnings:string[]}>} */
async function resolveLaunch(input, deps) {
    const warnings = [];
    const cfg = { ...input };
    const cwdOf = f => cfg.cwd || path.dirname(f);
    let program = cfg.program;
    let cwd = cfg.cwd;

    if (!program) {
        const main = cfg.source || deps.activeFile;
        if (!main || !/\.4gl$/i.test(main)) return { error: 'Open the main .4gl file of the program (or set "source" in launch.json) to debug it.', warnings };
        // no "sources" in launch.json: the modules the program needs are found from the calls it makes (deps.closure), unless disabled
        const listed = cfg.sources ? cfg.sources.map(s => (path.isAbsolute(s) ? s : path.resolve(path.dirname(main), s)))
            : (deps.closure ? (await deps.closure(main)).filter(f => f !== main) : []);
        const sources = [main, ...listed];
        cwd = cwdOf(main);
        const tag = crypto.createHash('sha1').update(sources.join('\n')).digest('hex').slice(0, 8);
        program = path.join(deps.tmpdir, `a4gl-debug-${tag}`, path.basename(main).replace(/\.4gl$/i, ''));
        if (cfg.build !== false) {
            // nothing changed since the last debug build of exactly these modules: reuse the program
            const upToDate = deps.upToDate ? await deps.upToDate(program, sources) : false;
            if (!upToDate) {
                const r = await deps.build(sources, program, { cwd });
                if (!r.ok) return { error: `Build failed:\n${(r.output || '').trim().split('\n').slice(-12).join('\n')}`, warnings };
                if (deps.markBuilt) await deps.markBuilt(program, sources);
            }
        }
    }
    cwd = cwd || path.dirname(program);

    // gdb's DAP `launch` REPLACES the inferior's environment, so pass the whole one (+ the Aubit variables).
    const env = { ...deps.env, ...(cfg.env || {}) };
    const out = { type: 'aubit4gl', name: cfg.name || 'Debug 4GL', program, cwd, args: cfg.args || [], env };

    if (cfg.console === 'terminal') {
        if (!deps.which('gdbserver')) {
            warnings.push('console "terminal" needs gdbserver, which was not found on PATH; running in the Debug Console instead (no keyboard input, no curses screen).');
        } else {
            const port = await deps.freePort();
            deps.startTerminal(`gdbserver --once localhost:${port} "${program}" ${(cfg.args || []).map(a => `"${a}"`).join(' ')}`, { cwd, env });
            return { config: { ...out, request: 'attach', target: `localhost:${port}` }, warnings };
        }
    }
    return { config: { ...out, request: 'launch', stopAtBeginningOfMainSubprogram: !!cfg.stopOnEntry }, warnings };
}

module.exports = { resolveLaunch };

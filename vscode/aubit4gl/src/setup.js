'use strict';
/**
 * "What is installed, and which features does it enable?" - a checklist of the tools and plug-ins the extension uses. No VS Code API.
 * Everything is optional except the compiler: a missing tool disables only the features listed for it.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const exists = f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };

/** gdb's version as [major, minor] and whether it has the Python-based DAP server, or null when gdb is missing. */
function gdbInfo(env) {
    const r = spawnSync('gdb', ['--version'], { env, encoding: 'utf8', timeout: 5000 });
    if (r.error || r.status !== 0) return null;
    const m = /GNU gdb[^\d]*(\d+)\.(\d+)/.exec(r.stdout || '');
    return m ? { major: +m[1], minor: +m[2], text: (r.stdout || '').split('\n')[0] } : { major: 0, minor: 0, text: (r.stdout || '').split('\n')[0] };
}

/**
 * @param {{aubitDir?:string, env?:object}} opts
 * @returns {{group:string, name:string, ok:boolean, detail:string, enables:string}[]}
 */
function checkSetup(opts = {}) {
    const dir = opts.aubitDir || process.env.AUBITDIR || '';
    const env = { ...process.env, ...(opts.env || {}) };
    const items = [];
    const add = (group, name, ok, detail, enables) => items.push({ group, name, ok, detail, enables });
    const bin = n => path.join(dir, 'bin', n);
    // plug-ins live in plugins-<version> (the Aubit version changes with each release): look in every such directory
    const plugin = n => {
        let dirs = [];
        try { dirs = fs.readdirSync(dir).filter(d => /^plugins-/.test(d)).sort().reverse(); } catch (e) { return null; }
        for (const d of dirs) { try { const hit = fs.readdirSync(path.join(dir, d)).find(f => f.startsWith(n + '.')); if (hit) return path.join(dir, d, hit); } catch (e) { /* not a directory */ } }
        return null;
    };

    add('Aubit tree', 'AUBITDIR', !!dir && fs.existsSync(dir), dir || 'not set (setting aubit4gl.aubitDir or $AUBITDIR)', 'everything');
    for (const [n, enables] of [['4glc', 'compiler diagnostics, completion from the parser state, LIKE column types'],
        ['aubit', 'Build, Run and Debug (it drives 4glpc and the C compiler)'], ['fcompile', 'form (.per) diagnostics and the form preview'],
        ['fgllint', 'lint findings and the workspace lint'], ['fglcalltree', 'the whole-program call graph'], ['adbschema', 'SQL table/column completion and the database view'],
        ['adbaccess', 'Run SQL']]) add('Aubit tools', `bin/${n}`, exists(bin(n)), exists(bin(n)) ? bin(n) : `not found in ${path.join(dir, 'bin')}`, enables);
    for (const [n, enables] of [['libLEX_NULL', 'compiler diagnostics (parse and check, write nothing)'], ['libLEX_WRITE', 'lint and LIKE column types'], ['libPACKER_PACKED', 'lint'], ['libPACKER_XML', 'LIKE column types']]) {
        const p = plugin(n);
        add('Aubit plug-ins', n, !!p, p || 'not built (make in lib/)', enables);
    }
    const g = gdbInfo(env);
    add('Debugger', 'gdb 14 or later', !!g && (g.major > 14 || (g.major === 14 && g.minor >= 0)) && g.major >= 14, g ? g.text : 'gdb not found on PATH', 'the debugger (gdb\'s built-in DAP server needs gdb 14+ with Python)');
    const gs = spawnSync('gdbserver', ['--version'], { env, encoding: 'utf8', timeout: 5000 });
    add('Debugger', 'gdbserver (optional)', !gs.error && gs.status === 0, !gs.error && gs.status === 0 ? (gs.stdout || '').split('\n')[0] : 'not found', 'debugging curses (TUI) programs in a terminal (console: "terminal")');
    const cc = spawnSync('gcc', ['--version'], { env, encoding: 'utf8', timeout: 5000 });
    add('Build', 'gcc', !cc.error && cc.status === 0, !cc.error && cc.status === 0 ? (cc.stdout || '').split('\n')[0] : 'not found on PATH', 'Build, Run and Debug (4glpc compiles the generated C)');
    const ifx = env.INFORMIXDIR || '';
    add('Database', 'INFORMIXDIR / driver', true, ifx ? `${ifx}${exists(path.join(ifx, 'lib', 'esql', 'libifsql.so')) ? ' (libifsql.so found)' : ' (libifsql.so NOT found in lib/esql)'}` : 'not set - fine unless you use Informix (set aubit4gl.env for other drivers: A4GL_SQLTYPE ...)', 'SQL completion, LIKE column types, Run SQL, the database view');
    return items;
}

/** Plain-text report. */
function report(items) {
    const lines = [];
    let group = '';
    for (const i of items) {
        if (i.group !== group) { group = i.group; lines.push('', `${group}`); }
        lines.push(`  ${i.ok ? 'OK     ' : 'MISSING'} ${i.name.padEnd(22)} ${i.ok ? i.detail : i.detail + '  -> disables: ' + i.enables}`);
    }
    return lines.join('\n').trim();
}

module.exports = { checkSetup, report, gdbInfo };

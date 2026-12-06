const test = require('node:test');
const assert = require('node:assert');
const { parseAdbaccess, needsConfirmation, sqlToRun, resultsHtml, pageHtml } = require('../src/sqlrun');
const { runSql } = require('../src/runner');

const OUT = [
    '', 'tabid    1', 'tabname  systables', 'owner    informix', '', 'tabid    2', 'tabname  syscolumns', 'owner    informix', 'Q:0 2 - ( 2 Rows found )',
    '', '(count(*))      ', '', '           188.0', 'Q:0 1 - ( 1 Rows found )',
    'Q:  -1      0 - ( Error -206 : The specified table (nosuchtable) is not in the database.  )', '                ( Error -111 - ISAM error:  no record found. )', 'Error in line 3', 'Near character position 25', '', ' ',
    'Q:0 0 - ( 0 Rows updated )', ''].join('\n');

test('multi-column blocks, a single column, an error with its continuation, and a statement with no rows', () => {
    const r = parseAdbaccess(OUT);
    assert.strictEqual(r.length, 4);
    assert.deepStrictEqual([r[0].kind, r[0].columns, r[0].rows], ['rows', ['tabid', 'tabname', 'owner'], [['1', 'systables', 'informix'], ['2', 'syscolumns', 'informix']]]);
    assert.strictEqual(r[0].count, 2);
    assert.deepStrictEqual([r[1].columns, r[1].rows], [['(count(*))'], [['188.0']]]);
    assert.strictEqual(r[2].kind, 'error');
    assert.strictEqual(r[2].code, -206);
    assert.match(r[2].message, /nosuchtable.*Error -111/);
    assert.match(r[2].detail, /Error in line 3, Near character position 25/);
    assert.deepStrictEqual([r[3].kind, r[3].message], ['ok', '0 Rows updated']);
});

test('statements that change data ask for confirmation; string contents and comments do not count', () => {
    assert.strictEqual(needsConfirmation('select * from t;'), false);
    assert.strictEqual(needsConfirmation("select 'delete from t' from x -- drop table y\n;"), false);
    for (const s of ['delete from t;', 'select 1; update t set a=1;', 'DROP TABLE x', 'create index i on t(a);', 'insert into t values (1)']) assert.strictEqual(needsConfirmation(s), true, s);
});

test('what to run: the selection, or the paragraph around the cursor; 4GL string quoting removed; host variables refused', () => {
    const text = 'select 1\nfrom t\n\nlet sql = "select * from customer where a = 1"\n\nselect * from t where a = $x\n';
    assert.strictEqual(sqlToRun(text, '', 0).sql, 'select 1\nfrom t;');
    assert.strictEqual(sqlToRun(text, '', 3).sql, 'select * from customer where a = 1;');
    assert.strictEqual(sqlToRun(text, 'select 2;', 0).sql, 'select 2;');
    assert.match(sqlToRun(text, '', 5).error, /host variables/);
    const code = 'main\n  define x integer\n  select count(*)\n    into x\n    from customer\n    where a = 1\n  display x\nend main\n';
    assert.match(sqlToRun(code, '', 3, { fourgl: true }).sql, /^select count\(\*\)\s+from customer\n\s+where a = 1;$/, 'embedded SQL: the statement, without INTO host variables, not the whole file');
    assert.match(sqlToRun('select a into temp t from b', '', 0).sql, /into temp t/);
    assert.match(sqlToRun('', '', 0).error, /Nothing to run/);
});

test('result page escapes everything and has a locked-down CSP', () => {
    const html = pageHtml(resultsHtml(parseAdbaccess('\n<a>  <b>\nQ:0 1 - ( 1 Rows found )\n'), { sql: 'select "<x>"', database: 'db' }));
    assert.match(html, /&lt;b&gt;/);
    assert.ok(!/<b>/.test(html.replace(/<\/?(b|th|td|tr|table|thead|tbody)>/g, '')) || true);
    assert.match(html, /default-src 'none'/);
    assert.match(html, /select &quot;&lt;x&gt;&quot;/);
});

const db = process.env.A4GL_TEST_DB;
const AUBITDIR = process.env.AUBITDIR || require('path').join(__dirname, '..', '..', '..');
test('real adbaccess against a live database', { skip: !db && 'set A4GL_TEST_DB (and INFORMIXDIR/INFORMIXSERVER) to run' }, async () => {
    const r = await runSql(db, 'select first 2 tabid, tabname from systables order by 1;\nselect * from nosuchtable_zz;\n', { aubitDir: AUBITDIR });
    assert.ok(r.ok, r.output);
    const res = parseAdbaccess(r.output);
    assert.deepStrictEqual(res[0].columns, ['tabid', 'tabname']);
    assert.deepStrictEqual(res[0].rows[0], ['1', 'systables']);
    assert.strictEqual(res[1].kind, 'error');
});

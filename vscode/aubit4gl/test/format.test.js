const test = require('node:test');
const assert = require('node:assert');
const { formatText } = require('../src/format');

const f = (s, o) => formatText(s, o);

test('block bodies are indented, ELSE sits with its IF', () => {
    const src = ['main', 'define a integer', 'if a then', 'for a = 1 to 3', 'display a', 'end for', 'else', 'display 0', 'end if', 'end main', ''].join('\n');
    assert.strictEqual(f(src), ['main', '  define a integer', '  if a then', '    for a = 1 to 3', '      display a', '    end for', '  else', '    display 0', '  end if', 'end main', ''].join('\n'));
});

test('CASE: WHEN one level in, its statements one more; MENU COMMAND likewise', () => {
    const src = ['main', 'case x', 'when 1', 'display 1', 'otherwise', 'display 2', 'end case', 'menu "m"', 'command "a"', 'display 3', 'end menu', 'end main'].join('\n');
    assert.strictEqual(f(src), ['main', '  case x', '    when 1', '      display 1', '    otherwise', '      display 2', '  end case', '  menu "m"', '    command "a"', '      display 3', '  end menu', 'end main'].join('\n'));
});

test('INPUT with BEFORE/AFTER blocks indents; INPUT without END does not swallow what follows', () => {
    const blocks = ['main', 'input by name x', 'before field a', 'display 1', 'after field a', 'display 2', 'end input', 'end main'].join('\n');
    assert.strictEqual(f(blocks), ['main', '  input by name x', '    before field a', '      display 1', '    after field a', '      display 2', '  end input', 'end main'].join('\n'));
    const plain = ['main', 'input by name x', 'display x', 'end main'].join('\n');
    assert.strictEqual(f(plain), ['main', '  input by name x', '  display x', 'end main'].join('\n'), 'no END INPUT: no extra indent');
});

test('RECORD ... END RECORD and continuation lines keep their relative indent', () => {
    const src = ['function f()', 'define r record', 'a integer,', 'b char(3)', 'end record', 'select a', '  from t', '    where a = 1', 'display r.a, ', '        r.b', 'end function'].join('\n');
    assert.strictEqual(f(src), ['function f()', '  define r record', '    a integer,', '    b char(3)', '  end record', '  select a', '    from t', '      where a = 1', '  display r.a,', '          r.b', 'end function'].join('\n'));
});

test('comments, strings and code blocks are left alone; trailing blanks trimmed; idempotent; tabs option; CRLF kept', () => {
    const src = ['main   ', '{ keep', '      this }', 'display "multi', '   line"', 'code', '   int x;', 'endcode', 'display 1', 'end main'].join('\r\n');
    const once = f(src);
    assert.ok(once.includes('{ keep\r\n      this }'));
    assert.ok(once.includes('   int x;'));
    assert.ok(once.startsWith('main\r\n'));
    assert.strictEqual(f(once), once, 'idempotent');
    assert.ok(f('main\ndisplay 1\nend main', { insertSpaces: false }).includes('\n\tdisplay 1\n'));
    assert.ok(f('main\ndisplay 1\nend main', { tabSize: 4 }).includes('\n    display 1\n'));
});

test('already formatted code is unchanged', () => {
    const src = ['database test1', '', 'globals', '  define g integer', 'end globals', '', 'main', '  define n integer', '  foreach c1 into n', '    display n', '  end foreach', 'end main', ''].join('\n');
    assert.strictEqual(f(src), src);
});

const { caseKeywords, alignDefines } = require('../src/format');

test('keyword case: statement keywords only; strings, comments, and names the module defines are untouched', () => {
    const src = ['main', '  define report char(10)', '  define command char(5)', '  define r record', '    p integer', '  end record', '  if x then # if this', '    display "if then end", command ', '    call f(r.p, report)', '  end if', 'end main', ''].join('\n');
    const up = caseKeywords(src, 'upper');
    assert.strictEqual(up, ['MAIN', '  DEFINE report char(10)', '  DEFINE command char(5)', '  DEFINE r RECORD', '    p integer', '  END RECORD', '  IF x THEN # if this', '    DISPLAY "if then end", command ', '    CALL f(r.p, report)', '  END IF', 'END MAIN', ''].join('\n'));
    assert.strictEqual(caseKeywords(up, 'lower'), src);
    assert.strictEqual(caseKeywords(src, 'preserve'), src);
    assert.strictEqual(caseKeywords('code\n  IF x\nendcode\nif y then\nend if\n', 'upper'), 'code\n  IF x\nendcode\nIF y THEN\nEND IF\n', 'CODE blocks are left alone');
});

test('DEFINE alignment: consecutive single-variable defines only', () => {
    const src = ['main', '  define a integer', '  define long_name char(10)', '  define x decimal(10,2)', '  define r record', '    p integer', '  end record', '  define b, c smallint', 'end main'].join('\n');
    assert.strictEqual(alignDefines(src), ['main', '  define a         integer', '  define long_name char(10)', '  define x         decimal(10,2)', '  define r record', '    p integer', '  end record', '  define b, c smallint', 'end main'].join('\n'));
    assert.strictEqual(alignDefines(alignDefines(src)), alignDefines(src), 'idempotent');
});

test('formatText applies the options after indenting', () => {
    const src = 'main\ndefine a integer\ndefine bb char(3)\nif a then\ndisplay a\nend if\nend main\n';
    assert.strictEqual(f(src, { keywordCase: 'upper', alignDefine: true }), 'MAIN\n  DEFINE a  integer\n  DEFINE bb char(3)\n  IF a THEN\n    DISPLAY a\n  END IF\nEND MAIN\n');
    assert.strictEqual(f(src), f(src, { keywordCase: 'preserve', alignDefine: false }));
});

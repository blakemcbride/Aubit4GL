const test = require('node:test');
const assert = require('node:assert');
const { foldingRanges } = require('../src/folding');

const r = text => foldingRanges(text).map(x => `${x.start}-${x.end}${x.kind ? ':' + x.kind : ''}`);

test('functions, blocks and nesting', () => {
    const src = ['main', '  define a integer', '  if a then', '    for a = 1 to 3', '      display a', '    end for', '  end if', 'end main', '',
        'function f()', '  while 1', '    exit while', '  end while', 'end function', ''].join('\n');
    assert.deepStrictEqual(r(src), ['0-7', '2-6', '3-5', '9-13', '10-12']);
});

test('RECORD ... END RECORD folds; "record like" and arrays of record work', () => {
    const src = ['function f()', '  define r record', '    a integer,', '    b char(3)', '  end record', '  define q record like t.*', '  define arr array[5] of record', '    c integer', '  end record', 'end function'].join('\n');
    assert.deepStrictEqual(r(src), ['0-9', '1-4', '6-8']);
});

test('INPUT/PROMPT without control blocks have no END and must not swallow the rest', () => {
    const src = ['main', '  input by name x', '  display x', '  if x then', '    display 1', '  end if', 'end main'].join('\n');
    assert.deepStrictEqual(r(src), ['0-6', '3-5']);
    const withBlocks = ['main', '  input by name x', '    before field a', '      display 1', '    after field a', '      display 2', '  end input', 'end main'].join('\n');
    assert.deepStrictEqual(r(withBlocks), ['0-7', '1-6']);
});

test('CASE, MENU, FOREACH and an unclosed block (typing in progress)', () => {
    const src = ['main', '  case x', '    when 1', '      display 1', '  end case', '  menu "m"', '    command "a"', '      display 2', '  end menu', '  foreach c into x', '    display x', 'end main'].join('\n');
    assert.deepStrictEqual(r(src), ['0-11', '1-4', '5-8']);          // the foreach is unclosed: no fold, the rest still works
});

test('multi-line {comments} fold; keywords inside strings and comments are ignored', () => {
    const src = ['{ header', '  if x then', '}', 'main', '  display "if this then"', '  # if x', 'end main'].join('\n');
    assert.deepStrictEqual(r(src), ['0-2:comment', '3-6']);
});

test('else/elif/when do not open blocks', () => {
    const src = ['main', '  if a then', '    display 1', '  else', '    display 2', '  end if', 'end main'].join('\n');
    assert.deepStrictEqual(r(src), ['0-6', '1-5']);
});

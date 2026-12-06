const test = require('node:test');
const assert = require('node:assert');
const { moduleClosure, calledNames } = require('../src/closure');

const M = (file, text) => ({ file, text });

test('calls found: call, expression, report', () => {
    assert.deepStrictEqual([...calledNames('main\n  call a()\n  let x = b(1) + c(2)\n  start report r1\n  # call hidden()\n  display "d()"\nend main')].sort(), ['a', 'b', 'c', 'r1']);
});

test('modules that define called functions are added, transitively; unknown names are ignored; the same-directory module wins', () => {
    const mods = [
        M('/p/main.4gl', 'main\n  call util()\n  call printf_like()\n  display lib_func(1)\nend main\nfunction local_one()\nend function\n'),
        M('/p/util.4gl', 'function util()\n  call deep()\nend function\n'),
        M('/p/deep.4gl', 'function deep()\nend function\n'),
        M('/p/unused.4gl', 'function never_called()\nend function\n'),
        M('/q/util.4gl', 'function util()\nend function\n'),                      // same name elsewhere: not chosen
    ];
    assert.deepStrictEqual(moduleClosure('/p/main.4gl', mods), ['/p/main.4gl', '/p/util.4gl', '/p/deep.4gl']);
});

test('a function defined in the main module itself, and recursion, add nothing', () => {
    const mods = [M('/p/a.4gl', 'main\n  call f()\nend main\nfunction f()\n  call f()\nend function\n')];
    assert.deepStrictEqual(moduleClosure('/p/a.4gl', mods), ['/p/a.4gl']);
});

test('a cycle between modules terminates', () => {
    const mods = [M('/p/a.4gl', 'main\n  call b()\nend main\n'), M('/p/b.4gl', 'function b()\n  call c()\nend function\n'), M('/p/c.4gl', 'function c()\n  call b()\nend function\n')];
    assert.deepStrictEqual(moduleClosure('/p/a.4gl', mods), ['/p/a.4gl', '/p/b.4gl', '/p/c.4gl']);
});

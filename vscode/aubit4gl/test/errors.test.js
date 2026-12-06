const test = require('node:test');
const assert = require('node:assert');
const { parseCompilerOutput } = require('../src/errors');

test('parses a syntax error from a .err file', () => {
    const d = parseCompilerOutput('main\nend main\n|_____^\n| Error at line 9, character 7\n| syntax error (end)\n');
    assert.deepStrictEqual(d, [{ line: 8, column: 6, severity: 'error', message: 'syntax error (end)' }]);
});

test('joins a multi-line message and tolerates a missing one', () => {
    const d = parseCompilerOutput("| Error at line 3, character 1\n| first part\n| second part\n| Error at line 5, character 2\n");
    assert.strictEqual(d[0].message, 'first part second part');
    assert.strictEqual(d[1].message, 'syntax error');
});

test('parses warnings from compiler stdout', () => {
    const d = parseCompilerOutput("Warning : Serial column dropped from UPDATE statement (serial columns cannot be updated) @ line 213\n");
    assert.deepStrictEqual(d, [{ line: 212, column: 0, severity: 'warning', message: 'Serial column dropped from UPDATE statement (serial columns cannot be updated)' }]);
});

test('ignores unrelated output', () => {
    assert.deepStrictEqual(parseCompilerOutput('Error compiling x.4gl - check x.err\nExit program..          2\n'), []);
});

const { refineLines, fallbackDiagnostic } = require('../src/errors');

test('refineLines moves an undefined-variable error from the end of the module to its first use', () => {
    const src = ['main', 'define x integer', 'let x = 1', 'display missing_var', 'end main', ''].join('\n');
    const [d] = refineLines([{ line: 5, column: 6, severity: 'error', message: "'missing_var' does not represent a defined variable (missing_var)" }], src);
    assert.strictEqual(d.line, 3);
    assert.strictEqual(d.column, 8);
});

test('refineLines stays inside the enclosing function and ignores comments', () => {
    const src = ['function a()', '  # missing_var in a comment', 'end function', '', 'function b()', '  display missing_var', 'end function', ''].join('\n');
    const [d] = refineLines([{ line: 7, column: 0, severity: 'error', message: "'missing_var' does not represent a defined variable (missing_var)" }], src);
    assert.strictEqual(d.line, 5);
});

test('refineLines leaves other diagnostics alone', () => {
    const d = { line: 4, column: 2, severity: 'error', message: 'syntax error (end)' };
    assert.deepStrictEqual(refineLines([d], 'a\nb\nc\nd\ne\n'), [d]);
});

test('fallbackDiagnostic finds the GLOBALS line for an unopenable globals file', () => {
    const out = "Error opening file : ../common/missing.4gl\nError: Couldnt open globals file ../common/missing.glb, in . and .\n";
    const d = fallbackDiagnostic(out, 'database test1\nglobals "../common/missing.4gl"\nmain\nend main\n');
    assert.strictEqual(d.line, 1);
    assert.match(d.message, /Couldnt open globals file/);
});

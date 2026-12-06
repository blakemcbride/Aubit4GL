// Runs the extension inside a real VS Code (downloaded once into .vscode-test/). Needs a display: on a headless box use
//   xvfb-run -a node test/vscode/runTest.js
const path = require('path');
const os = require('os');
const fs = require('fs');
const { runTests } = require('@vscode/test-electron');

(async () => {
    const extensionDevelopmentPath = path.resolve(__dirname, '..', '..');
    const extensionTestsPath = path.resolve(__dirname, 'suite.js');
    const workspace = path.resolve(__dirname, 'fixtures');
    // A fresh profile every run: VS Code's hot exit restores unsaved (dirty) editors from the previous run, which once made a test see
    // the previous run's edits to a file the test had just rewritten.
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'a4gl-vscode-profile-'));
    try {
        await runTests({
            extensionDevelopmentPath, extensionTestsPath,
            launchArgs: [workspace, `--user-data-dir=${userData}`, '--disable-extensions', '--disable-workspace-trust', '--no-sandbox', '--disable-gpu'],
            extensionTestsEnv: { AUBITDIR: process.env.AUBITDIR || path.resolve(extensionDevelopmentPath, '..', '..') },
        });
    } catch (e) { console.error('Tests failed:', e.message); process.exit(1); } finally { try { fs.rmSync(userData, { recursive: true, force: true }); } catch (e) { /* gone */ } }
})();

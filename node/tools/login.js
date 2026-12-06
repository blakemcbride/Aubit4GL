// Test helper: POST /auth/login and return the one-time startToken that
// 'startProgram' now requires. Dev bypass: user 'aubit4gl', any password.
const BASE = process.env.TEST_SERVER || 'http://localhost:8080';
const USER = process.env.TEST_USER || 'aubit4gl';

async function login(program, username = USER, password = 'x') {
    const r = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, program })
    });
    const j = await r.json();
    if (!j.success) throw new Error(`login failed: ${j.error}`);
    return j.startToken;
}

module.exports = { login };

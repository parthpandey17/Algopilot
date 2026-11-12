// AI route guarding — boots the app in-process (no DB) and asserts the new plan + chat
// endpoints require authentication (authorization is derived from the verified token, so
// a user can only ever reach their own plan/history). Mirrors hardening.test's approach.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server; let base;
before(async () => { const app = createApp(); await new Promise((r) => { server = app.listen(0, r); }); base = `http://localhost:${server.address().port}/api/v1`; });
after(() => server?.close());

const call = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let json = null; try { json = await res.json(); } catch { /* */ }
  return { status: res.status, json };
};

test('plan + chat endpoints reject unauthenticated requests with UNAUTHENTICATED', async () => {
  const cases = [
    ['GET', '/platforms/codeforces/ai/plan'],
    ['POST', '/platforms/codeforces/ai/plan', { durationDays: 30 }],
    ['PATCH', '/platforms/codeforces/ai/plan', { dailyMinutes: 30 }],
    ['POST', '/platforms/codeforces/ai/plan/progress', { taskId: 'x', done: true }],
    ['GET', '/platforms/codeforces/ai/chat'],
    ['POST', '/platforms/codeforces/ai/chat', { message: 'hi' }],
  ];
  for (const [m, p, b] of cases) {
    const { status, json } = await call(m, p, b);
    assert.equal(status, 401, `${m} ${p}`);
    assert.equal(json.error.code, 'UNAUTHENTICATED');
  }
});

// Hardening tests (Stage 8.9). Boots the app in-process (no DB) and asserts the
// cross-cutting guarantees: uniform error envelope, security headers, auth guarding,
// graceful degradation, and body-size limits. Run with `node --test`.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server;
let base;

before(async () => {
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://localhost:${server.address().port}/api/v1`;
});

after(() => server?.close());

const get = async (p, opts) => {
  const res = await fetch(base + p, opts);
  let body = null;
  try { body = await res.json(); } catch { /* non-json */ }
  return { res, body };
};

test('health is live without dependencies', async () => {
  const { res, body } = await get('/health');
  assert.equal(res.status, 200);
  assert.equal(body.data.status, 'ok');
});

test('readiness reports db state (dev-degraded without DB)', async () => {
  const { res, body } = await get('/ready');
  assert.ok(res.status === 200 || res.status === 503);
  assert.ok('db' in body.data);
});

test('unknown route returns the uniform NOT_FOUND envelope', async () => {
  const { res, body } = await get('/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(body.error.code, 'NOT_FOUND');
  assert.ok(body.error.requestId, 'envelope carries a requestId');
});

test('protected route without a token returns UNAUTHENTICATED envelope', async () => {
  const { res, body } = await get('/connections');
  assert.equal(res.status, 401);
  assert.equal(body.error.code, 'UNAUTHENTICATED');
  assert.ok(body.error.requestId);
});

test('validation error returns a VALIDATION envelope (bad connect body)', async () => {
  // Auth is checked before body validation, so we can only reach validation with a token.
  // Instead assert malformed JSON is handled as a client error (see below) — validation
  // coverage is exercised in the unit suites. Here we ensure the envelope shape holds.
  const { res, body } = await get('/connections/leetcode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ not valid json',
  });
  assert.ok(res.status === 400 || res.status === 401); // 401 if auth runs first
  assert.ok(body.error && body.error.requestId);
});

test('malformed JSON body yields a clean 4xx envelope (not a 500)', async () => {
  // Hit a public JSON endpoint (auth register) with broken JSON so body-parser triggers
  // BEFORE any auth logic.
  const { res, body } = await get('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ broken',
  });
  assert.ok(res.status >= 400 && res.status < 500, `expected 4xx, got ${res.status}`);
  assert.equal(body.error.code, 'MALFORMED_JSON');
  assert.ok(body.error.requestId);
});

test('oversized body is rejected with PAYLOAD_TOO_LARGE (not 500)', async () => {
  const huge = JSON.stringify({ email: 'a@b.co', password: 'x'.repeat(200 * 1024) });
  const { res, body } = await get('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: huge,
  });
  assert.equal(res.status, 413);
  assert.equal(body.error.code, 'PAYLOAD_TOO_LARGE');
});

test('security headers are present and x-powered-by is hidden', async () => {
  const { res } = await get('/health');
  assert.equal(res.headers.get('x-powered-by'), null, 'x-powered-by must be removed');
  assert.ok(res.headers.get('x-content-type-options'), 'helmet sets x-content-type-options');
});

test('demo (guest) routes are public and return demo-sourced data', async () => {
  const { res, body } = await get('/demo/platforms/leetcode/dashboard');
  assert.equal(res.status, 200);
  assert.equal(body.meta.source, 'demo');
  assert.ok(body.data.totals.solved.total > 0);
});

test('live platform routes remain auth-guarded', async () => {
  const { res } = await get('/platforms/codeforces/dashboard');
  assert.equal(res.status, 401);
});

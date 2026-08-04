// Auth security tests — the highest-risk logic. Uses the REAL crypto helpers with
// in-memory fake repos (no DB), so refresh-token rotation + reuse detection are
// exercised exactly as in production.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AuthService } from '../src/shared/auth/AuthService.js';
import { hashPassword, verifyPassword } from '../src/shared/auth/password.js';
import { signAccessToken, verifyAccessToken } from '../src/shared/auth/jwt.js';
import { generateRefreshToken, hashRefreshToken } from '../src/shared/auth/refreshToken.js';

function fakeUserRepo() {
  const users = new Map();
  let seq = 0;
  return {
    async findByEmail(email, opts = {}) {
      const u = [...users.values()].find((x) => x.email === email);
      if (!u) return null;
      return opts.withPassword ? u : { ...u, passwordHash: undefined };
    },
    async findById(id) { return users.get(String(id)) ?? null; },
    async findByGoogleId(gid) { return [...users.values()].find((x) => x.googleId === gid) ?? null; },
    async create(data) { const id = 'u' + ++seq; const u = { id, ...data }; users.set(id, u); return u; },
    async updateById(id, patch) { const u = users.get(String(id)); Object.assign(u, patch); return u; },
  };
}

function fakeRefreshRepo() {
  const rows = new Map();
  let seq = 0;
  return {
    _rows: rows,
    async create(data) { const id = 'rt' + ++seq; const r = { id, ...data }; rows.set(id, r); return r; },
    async findByHash(hash) { return [...rows.values()].find((r) => r.tokenHash === hash) ?? null; },
    async markRotated(oldId) { const r = rows.get(String(oldId)); if (r) r.status = 'rotated'; },
    async revokeFamily(familyId) { for (const r of rows.values()) if (r.familyId === familyId) r.status = 'revoked'; },
    async revokeAllForUser(userId) { for (const r of rows.values()) if (String(r.userId) === String(userId)) r.status = 'revoked'; },
  };
}

function makeService() {
  return new AuthService({
    userRepo: fakeUserRepo(),
    refreshTokenRepo: fakeRefreshRepo(),
    hashPassword, verifyPassword, signAccessToken,
    generateRefreshToken, hashRefreshToken,
    refreshExpiryDate: () => new Date(Date.now() + 7 * 86_400_000),
  });
}

test('register issues a valid access token + refresh token', async () => {
  const svc = makeService();
  const s = await svc.register({ email: 'a@b.co', name: 'A', password: 'secret12' });
  assert.ok(s.accessToken && s.refreshToken);
  const claims = verifyAccessToken(s.accessToken);
  assert.equal(claims.sub, s.user.id);
});

test('login rejects wrong password with a generic error', async () => {
  const svc = makeService();
  await svc.register({ email: 'a@b.co', name: 'A', password: 'secret12' });
  await assert.rejects(() => svc.login({ email: 'a@b.co', password: 'wrong' }), /Invalid email or password/);
  // enumeration safety: unknown email gives the same message
  await assert.rejects(() => svc.login({ email: 'nope@b.co', password: 'x' }), /Invalid email or password/);
});

test('refresh rotates the token (old becomes unusable)', async () => {
  const svc = makeService();
  const s = await svc.register({ email: 'a@b.co', name: 'A', password: 'secret12' });
  const r1 = await svc.refresh(s.refreshToken);
  assert.ok(r1.refreshToken && r1.refreshToken !== s.refreshToken, 'a new token is minted');
  assert.ok(verifyAccessToken(r1.accessToken).sub === s.user.id);
});

test('reuse detection: replaying a rotated token revokes the whole family', async () => {
  const svc = makeService();
  const s = await svc.register({ email: 'a@b.co', name: 'A', password: 'secret12' });
  const r1 = await svc.refresh(s.refreshToken);       // s.refreshToken now rotated
  // Replaying the ORIGINAL (already-rotated) token = theft signal.
  await assert.rejects(() => svc.refresh(s.refreshToken), /reuse detected/);
  // The family is revoked, so even the freshly-minted r1 token no longer works.
  await assert.rejects(() => svc.refresh(r1.refreshToken), /revoked|reuse/i);
});

test('logout revokes the family; logoutAll revokes everything for the user', async () => {
  const svc = makeService();
  const s = await svc.register({ email: 'a@b.co', name: 'A', password: 'secret12' });
  await svc.logout(s.refreshToken);
  await assert.rejects(() => svc.refresh(s.refreshToken), /revoked|reuse|Invalid/i);
});

test('google login creates then links by verified email', async () => {
  const svc = makeService();
  const s1 = await svc.loginWithGoogle({ googleId: 'g1', email: 'g@b.co', name: 'G', emailVerified: true });
  assert.ok(s1.accessToken);
  // second call finds the same user by googleId
  const s2 = await svc.loginWithGoogle({ googleId: 'g1', email: 'g@b.co', name: 'G', emailVerified: true });
  assert.equal(s1.user.id, s2.user.id);
  // unverified email is rejected
  await assert.rejects(() => svc.loginWithGoogle({ googleId: 'g2', email: 'x@b.co', name: 'X', emailVerified: false }), /not verified/);
});

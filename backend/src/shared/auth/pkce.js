// PKCE + state helpers for the OAuth Authorization Code flow.
// WHY: `state` defends against CSRF on the OAuth callback; PKCE (code_verifier /
// code_challenge) defends against authorization-code interception. Both are stored
// in a short-lived httpOnly cookie between the redirect and the callback.

import { randomBytes, createHash } from 'node:crypto';

export function generateState() {
  return randomBytes(16).toString('base64url');
}

export function generatePkce() {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

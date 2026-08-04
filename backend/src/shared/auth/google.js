// Google OAuth client wrapper.
// WHY: isolates the google-auth-library so the AuthService/controller deal with a
// tiny, testable surface. If Google isn't configured, `isConfigured()` is false and
// the routes report "not configured" instead of crashing. id_token signature +
// audience are verified by the library (never trust the raw token).

import { OAuth2Client } from 'google-auth-library';
import { config } from '../../config/index.js';

function client() {
  return new OAuth2Client(config.GOOGLE_CLIENT_ID, config.GOOGLE_CLIENT_SECRET, config.GOOGLE_REDIRECT_URI);
}

export function isConfigured() {
  return config.GOOGLE_ENABLED;
}

export function buildAuthUrl({ state, codeChallenge }) {
  return client().generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'email', 'profile'],
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'consent',
  });
}

export async function exchangeCode({ code, codeVerifier }) {
  const { tokens } = await client().getToken({ code, codeVerifier });
  return tokens;
}

export async function verifyIdToken(idToken) {
  const ticket = await client().verifyIdToken({ idToken, audience: config.GOOGLE_CLIENT_ID });
  const p = ticket.getPayload();
  return {
    googleId: p.sub,
    email: p.email,
    name: p.name || p.email,
    avatarUrl: p.picture || null,
    emailVerified: Boolean(p.email_verified),
  };
}

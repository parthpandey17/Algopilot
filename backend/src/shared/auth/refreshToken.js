// Opaque refresh tokens.
// WHY: the refresh token is a high-entropy RANDOM string (not a JWT), so it can be
// revoked server-side. We hand the raw token to the browser (httpOnly cookie) but
// persist only its SHA-256 hash — a DB leak therefore never exposes usable tokens.

import { randomBytes, createHash } from 'node:crypto';
import { config } from '../../config/index.js';

export function generateRefreshToken() {
  return randomBytes(48).toString('base64url'); // ~64 chars, high entropy
}

export function hashRefreshToken(raw) {
  return createHash('sha256').update(raw).digest('hex');
}

export function refreshExpiryDate() {
  return new Date(Date.now() + config.REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);
}

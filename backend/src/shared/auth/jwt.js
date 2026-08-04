// Access-token JWTs.
// WHY: short-lived (default 15m) signed access tokens carry the minimal claims we
// need (sub=userId, email) and nothing sensitive. Short lifetime limits the blast
// radius if one leaks; revocation is handled by the opaque refresh token, not here.

import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';

export function signAccessToken(user) {
  return jwt.sign(
    { email: user.email },
    config.JWT_SECRET,
    { subject: String(user.id ?? user._id), expiresIn: config.JWT_ACCESS_TTL, issuer: config.JWT_ISSUER },
  );
}

// Returns the decoded payload or throws (caller maps to 401). We distinguish the
// "expired" case so the client knows to refresh rather than to re-login.
export function verifyAccessToken(token) {
  return jwt.verify(token, config.JWT_SECRET, { issuer: config.JWT_ISSUER });
}

// authGuard middleware.
// WHY: protects routes by verifying the Bearer access token and attaching a minimal
// `req.user` ({ id, email }). It distinguishes an EXPIRED token (code TOKEN_EXPIRED)
// from an otherwise invalid one (UNAUTHENTICATED) so the client knows to silently
// refresh rather than force a re-login. Authorization is always derived from this
// verified identity — we never trust a user id supplied in the request body/params.

import jwt from 'jsonwebtoken';
import { verifyAccessToken } from '../auth/jwt.js';
import { UnauthenticatedError } from '../errors/AppError.js';

export function authGuard(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new UnauthenticatedError('Missing or malformed Authorization header'));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email };
    return next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new UnauthenticatedError('Access token expired', 'TOKEN_EXPIRED'));
    }
    return next(new UnauthenticatedError('Invalid access token'));
  }
}

export default authGuard;

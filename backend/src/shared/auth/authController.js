// Auth controller.
// WHY: controllers are thin HTTP glue. They translate requests into AuthService
// calls, manage the httpOnly refresh cookie (never expose the refresh token to JS),
// and shape the response envelope. All real logic lives in AuthService.

import { AuthService } from './AuthService.js';
import { userRepository } from '../users/UserRepository.js';
import { refreshTokenRepository } from './repositories/RefreshTokenRepository.js';
import { hashPassword, verifyPassword } from './password.js';
import { signAccessToken } from './jwt.js';
import { generateRefreshToken, hashRefreshToken, refreshExpiryDate } from './refreshToken.js';
import * as google from './google.js';
import { generateState, generatePkce } from './pkce.js';
import { config } from '../../config/index.js';
import { UnauthenticatedError, ValidationError, AppError } from '../errors/AppError.js';

// Compose the real service (production wiring). Tests build AuthService with fakes.
const authService = new AuthService({
  userRepo: userRepository,
  refreshTokenRepo: refreshTokenRepository,
  hashPassword,
  verifyPassword,
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  refreshExpiryDate,
});

const REFRESH_COOKIE = 'refresh_token';
const OAUTH_TX_COOKIE = 'oauth_tx';

function deviceFrom(req) {
  return { ua: req.headers['user-agent'] || null, ip: req.ip || null, label: null };
}

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: config.COOKIE_SAME_SITE,
    path: '/api/v1/auth',
    maxAge: config.REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
}

export async function register(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.register(req.body, deviceFrom(req));
    setRefreshCookie(res, refreshToken);
    res.status(201).json({ data: { user: user.toJSON?.() ?? user, accessToken } });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body, deviceFrom(req));
    setRefreshCookie(res, refreshToken);
    res.json({ data: { user: user.toJSON?.() ?? user, accessToken } });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const raw = req.cookies?.[REFRESH_COOKIE];
    const { accessToken, refreshToken } = await authService.refresh(raw, deviceFrom(req));
    setRefreshCookie(res, refreshToken);
    res.json({ data: { accessToken } });
  } catch (err) {
    clearRefreshCookie(res); // any refresh failure clears the cookie
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await authService.logout(req.cookies?.[REFRESH_COOKIE]);
    clearRefreshCookie(res);
    res.json({ data: { success: true } });
  } catch (err) {
    next(err);
  }
}

// ---- Google OAuth (Authorization Code + PKCE + state) ----

export async function googleStart(req, res, next) {
  try {
    if (!google.isConfigured()) {
      throw new AppError('Google sign-in is not configured', { statusCode: 501, code: 'NOT_CONFIGURED' });
    }
    const state = generateState();
    const { verifier, challenge } = generatePkce();
    // Store the state + PKCE verifier in a short-lived httpOnly cookie for the callback.
    res.cookie(OAUTH_TX_COOKIE, JSON.stringify({ state, verifier }), {
      httpOnly: true,
      secure: config.COOKIE_SECURE,
      sameSite: 'lax', // must survive the redirect back from Google
      path: '/api/v1/auth',
      maxAge: 10 * 60 * 1000,
    });
    res.redirect(google.buildAuthUrl({ state, codeChallenge: challenge }));
  } catch (err) {
    next(err);
  }
}

export async function googleCallback(req, res, next) {
  try {
    if (!google.isConfigured()) {
      throw new AppError('Google sign-in is not configured', { statusCode: 501, code: 'NOT_CONFIGURED' });
    }
    const { code, state } = req.query;
    const tx = req.cookies?.[OAUTH_TX_COOKIE] ? JSON.parse(req.cookies[OAUTH_TX_COOKIE]) : null;
    res.clearCookie(OAUTH_TX_COOKIE, { path: '/api/v1/auth' });

    if (!tx || !state || state !== tx.state) throw new UnauthenticatedError('Invalid OAuth state');
    if (!code) throw new ValidationError('Missing authorization code');

    const tokens = await google.exchangeCode({ code: String(code), codeVerifier: tx.verifier });
    if (!tokens.id_token) throw new UnauthenticatedError('No id_token from Google');
    const profile = await google.verifyIdToken(tokens.id_token);

    const { accessToken, refreshToken } = await authService.loginWithGoogle(profile, deviceFrom(req));
    setRefreshCookie(res, refreshToken);
    // Hand the browser client back to the app with the access token in the fragment.
    res.redirect(`${config.CLIENT_URL}/auth/callback#access_token=${accessToken}`);
  } catch (err) {
    next(err);
  }
}

export { authService }; // exported for potential reuse (e.g., logoutAll from user controller)

// AuthService — the security core of the app.
// WHY dependency injection: the service receives its repositories (and, for testing,
// its crypto helpers) instead of importing concrete Mongoose models. This is what
// lets us UNIT-TEST the refresh-token rotation and reuse-detection logic with an
// in-memory fake repo — no database required — which is the highest-risk logic here.
//
// Token model (Phase 4, approved):
//   • access token  : short-lived JWT (stateless)
//   • refresh token : opaque, rotated on every use, only its hash stored
//   • reuse detection: presenting an already-rotated/revoked token revokes the whole
//                      family (theft signal) → forces re-login.

import {
  UnauthenticatedError,
  ConflictError,
  ValidationError,
} from '../errors/AppError.js';
import { randomUUID } from 'node:crypto';

export class AuthService {
  constructor({
    userRepo,
    refreshTokenRepo,
    hashPassword,
    verifyPassword,
    signAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    refreshExpiryDate,
  }) {
    this.userRepo = userRepo;
    this.refreshTokenRepo = refreshTokenRepo;
    this.hashPassword = hashPassword;
    this.verifyPassword = verifyPassword;
    this.signAccessToken = signAccessToken;
    this.generateRefreshToken = generateRefreshToken;
    this.hashRefreshToken = hashRefreshToken;
    this.refreshExpiryDate = refreshExpiryDate;
  }

  // Issue a fresh session: a NEW rotation family + its first refresh token.
  async _issueSession(user, device = {}) {
    const familyId = randomUUID();
    const raw = this.generateRefreshToken();
    await this.refreshTokenRepo.create({
      userId: user.id ?? user._id,
      familyId,
      tokenHash: this.hashRefreshToken(raw),
      device,
      status: 'active',
      expiresAt: this.refreshExpiryDate(),
    });
    return {
      user,
      accessToken: this.signAccessToken(user),
      refreshToken: raw, // raw returned once; caller sets it as an httpOnly cookie
    };
  }

  async register({ email, name, password }, device) {
    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new ConflictError('An account with this email already exists');

    const passwordHash = await this.hashPassword(password);
    const user = await this.userRepo.create({ email, name, authProvider: 'local', passwordHash });
    return this._issueSession(user, device);
  }

  async login({ email, password }, device) {
    // withPassword: passwordHash is select:false by default.
    const user = await this.userRepo.findByEmail(email, { withPassword: true });
    // Generic error on ANY failure path to avoid account enumeration.
    if (!user || user.authProvider !== 'local') throw new UnauthenticatedError('Invalid email or password');
    const ok = await this.verifyPassword(password, user.passwordHash);
    if (!ok) throw new UnauthenticatedError('Invalid email or password');
    return this._issueSession(user, device);
  }

  async refresh(rawToken, device) {
    if (!rawToken) throw new UnauthenticatedError('Missing refresh token');
    const tokenHash = this.hashRefreshToken(rawToken);
    const record = await this.refreshTokenRepo.findByHash(tokenHash);

    if (!record) throw new UnauthenticatedError('Invalid refresh token');

    // REUSE DETECTION: a token that was already rotated or revoked is being replayed
    // → treat as theft, revoke the entire family, force re-login.
    if (record.status !== 'active') {
      await this.refreshTokenRepo.revokeFamily(record.familyId);
      throw new UnauthenticatedError('Refresh token reuse detected — session revoked');
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await this.refreshTokenRepo.revokeFamily(record.familyId);
      throw new UnauthenticatedError('Refresh token expired');
    }

    // Rotate: mint a new token in the SAME family, mark the old one rotated.
    const user = await this.userRepo.findById(record.userId);
    if (!user) throw new UnauthenticatedError('User no longer exists');

    const newRaw = this.generateRefreshToken();
    const created = await this.refreshTokenRepo.create({
      userId: record.userId,
      familyId: record.familyId,
      tokenHash: this.hashRefreshToken(newRaw),
      device: device ?? record.device,
      status: 'active',
      expiresAt: this.refreshExpiryDate(),
    });
    await this.refreshTokenRepo.markRotated(record.id ?? record._id, created.id ?? created._id);

    return { user, accessToken: this.signAccessToken(user), refreshToken: newRaw };
  }

  // Logout THIS device: revoke the token's family (idempotent).
  async logout(rawToken) {
    if (!rawToken) return;
    const record = await this.refreshTokenRepo.findByHash(this.hashRefreshToken(rawToken));
    if (record) await this.refreshTokenRepo.revokeFamily(record.familyId);
  }

  // Logout ALL devices for a user.
  async logoutAll(userId) {
    await this.refreshTokenRepo.revokeAllForUser(userId);
  }

  // Google sign-in: find-or-create by googleId, else link by verified email.
  async loginWithGoogle(profile, device) {
    if (!profile.emailVerified) throw new ValidationError('Google account email is not verified');

    let user = await this.userRepo.findByGoogleId(profile.googleId);
    if (!user) {
      const byEmail = await this.userRepo.findByEmail(profile.email);
      if (byEmail) {
        user = await this.userRepo.updateById(byEmail.id ?? byEmail._id, {
          googleId: profile.googleId,
          avatarUrl: byEmail.avatarUrl ?? profile.avatarUrl,
        });
      } else {
        user = await this.userRepo.create({
          email: profile.email,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          authProvider: 'google',
          googleId: profile.googleId,
        });
      }
    }
    return this._issueSession(user, device);
  }
}

export default AuthService;

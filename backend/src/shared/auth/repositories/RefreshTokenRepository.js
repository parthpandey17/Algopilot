// RefreshTokenRepository.
// WHY: encapsulates every refresh-token query so the AuthService can express intent
// ("rotate", "revoke this family", "revoke all for user") without embedding Mongo
// queries. Also injectable → the rotation/reuse logic is unit-tested with a fake.

import { RefreshToken } from '../models/RefreshToken.model.js';

export class RefreshTokenRepository {
  async create(data) {
    return RefreshToken.create(data);
  }

  async findByHash(tokenHash) {
    return RefreshToken.findOne({ tokenHash });
  }

  async markRotated(id, replacedById) {
    return RefreshToken.findByIdAndUpdate(
      id,
      { status: 'rotated', replacedBy: replacedById, lastUsedAt: new Date() },
      { new: true },
    );
  }

  async revokeFamily(familyId) {
    return RefreshToken.updateMany({ familyId, status: { $ne: 'revoked' } }, { status: 'revoked' });
  }

  async revokeAllForUser(userId) {
    return RefreshToken.updateMany({ userId, status: { $ne: 'revoked' } }, { status: 'revoked' });
  }
}

export const refreshTokenRepository = new RefreshTokenRepository();
export default refreshTokenRepository;

// RefreshToken model.
// WHY (security): we store only the SHA-256 HASH of the opaque refresh token, never
// the token itself — so a database leak does not hand attackers usable tokens.
// `familyId` groups a rotation chain (one login/device session). `status` tracks the
// rotation lifecycle and enables REUSE DETECTION: if a token already marked
// `rotated`/`revoked` is presented again, the whole family is revoked. `expiresAt`
// has a TTL index so expired tokens are auto-purged by MongoDB.

import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    device: {
      ua: { type: String, default: null },
      ip: { type: String, default: null },
      label: { type: String, default: null },
    },
    status: { type: String, enum: ['active', 'rotated', 'revoked'], default: 'active', index: true },
    replacedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'RefreshToken', default: null },
    expiresAt: { type: Date, required: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// TTL index: Mongo removes the document once expiresAt passes.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);
export default RefreshToken;

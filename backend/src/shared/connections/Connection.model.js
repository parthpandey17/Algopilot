// Connection model.
// WHY: one document per (userId, platform) — enforced by a compound unique index so
// a user can't connect the same platform twice. It carries a denormalized `status`
// and `lastError` for fast list reads, plus the current `analyticsFingerprint` which
// gates AI regeneration later. Platform ANALYTICS live in their own collections
// (Stage 8.5+), referenced by userId — so disconnect can purge one platform in
// isolation without touching the other.

import mongoose from 'mongoose';

const connectionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    platform: { type: String, required: true },
    identifier: { type: String, required: true, trim: true }, // public username/handle
    status: {
      type: String,
      enum: ['connected', 'syncing', 'error', 'stale'],
      default: 'syncing',
      index: true,
    },
    lastSyncedAt: { type: Date, default: null },
    lastError: {
      code: { type: String, default: null },
      message: { type: String, default: null },
      at: { type: Date, default: null },
    },
    analyticsFingerprint: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id?.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

connectionSchema.index({ userId: 1, platform: 1 }, { unique: true });

export const Connection = mongoose.model('Connection', connectionSchema);
export default Connection;

// User model.
// WHY: `passwordHash` uses `select: false` so it is NEVER returned by default
// queries — you must explicitly ask for it (login does). The toJSON transform maps
// `_id`->`id` and strips internal/sensitive fields, so a user object is always safe
// to send to the client. `googleId` is uniquely indexed for OAuth users only — via a
// PARTIAL index (not sparse): because the field has `default: null`, it is written on
// every local user, so a sparse index would still index those nulls and the 2nd local
// signup would collide on `{ googleId: null }`. A partial index on `$type: 'string'`
// indexes real Google ids only. Email is stored lowercased + unique.

import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    avatarUrl: { type: String, default: null },
    authProvider: { type: String, enum: ['local', 'google'], required: true },
    googleId: { type: String, default: null },
    passwordHash: { type: String, default: null, select: false }, // local users only
    settings: {
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      timezone: { type: String, default: 'UTC' },
      locale: { type: String, default: 'en' },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id?.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

// Unique on googleId for OAuth users ONLY. Partial (not sparse) so the `default: null`
// local users are excluded from the index and never collide with each other.
userSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } },
);

export const User = mongoose.model('User', userSchema);
export default User;
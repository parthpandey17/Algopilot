// User model.
// WHY: `passwordHash` uses `select: false` so it is NEVER returned by default
// queries — you must explicitly ask for it (login does). The toJSON transform maps
// `_id`->`id` and strips internal/sensitive fields, so a user object is always safe
// to send to the client. `googleId` is a sparse unique index (only OAuth users have
// it). Email is stored lowercased + unique.

import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    avatarUrl: { type: String, default: null },
    authProvider: { type: String, enum: ['local', 'google'], required: true },
    googleId: { type: String, default: null, index: { unique: true, sparse: true } },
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

export const User = mongoose.model('User', userSchema);
export default User;

// Password hashing (bcrypt via bcryptjs — pure JS, no native build step).
// WHY: bcrypt with a work factor >=12 is the standard for password-at-rest. We use
// bcryptjs to avoid native compilation issues in varied environments; the algorithm
// and security properties are identical. Never log or return the hash.

import bcrypt from 'bcryptjs';

const ROUNDS = 12;

export async function hashPassword(plain) {
  return bcrypt.hash(plain, ROUNDS);
}

export async function verifyPassword(plain, hash) {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

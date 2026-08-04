// Auth request schemas (zod). Kept next to the auth module they validate.
import { z } from 'zod';

const email = z.string().email().max(254).transform((s) => s.toLowerCase());
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters') // bcrypt input limit
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a digit');

export const registerSchema = {
  body: z
    .object({ email, name: z.string().trim().min(1).max(60), password })
    .strict(),
};

export const loginSchema = {
  body: z.object({ email, password: z.string().min(1) }).strict(),
};

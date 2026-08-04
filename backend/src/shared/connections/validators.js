import { z } from 'zod';
// Identifier is loosely bounded here; each platform ADAPTER applies its own precise
// format rule in validateIdentifier (keeps judge-specific rules inside the adapter).
export const connectSchema = {
  body: z.object({ identifier: z.string().trim().min(1).max(40) }).strict(),
};
export const platformParam = {
  params: z.object({ platform: z.string().trim().min(1).max(30) }),
};

// Current-user controller. Identity always comes from the verified token (req.user),
// never from the request body — so a user can only read/modify THEIR OWN account.
import { z } from 'zod';
import { userRepository } from './UserRepository.js';
import { authService } from '../auth/authController.js';
import { NotFoundError } from '../errors/AppError.js';

export const updateMeSchema = {
  body: z
    .object({
      name: z.string().trim().min(1).max(60).optional(),
      settings: z
        .object({
          theme: z.enum(['dark', 'light']).optional(),
          timezone: z.string().max(64).optional(),
          locale: z.string().max(10).optional(),
        })
        .strict()
        .optional(),
    })
    .strict(),
};

export async function getMe(req, res, next) {
  try {
    const user = await userRepository.findById(req.user.id);
    if (!user) throw new NotFoundError('User not found');
    res.json({ data: { user: user.toJSON() } });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const patch = {};
    if (req.body.name) patch.name = req.body.name;
    if (req.body.settings) {
      for (const [k, v] of Object.entries(req.body.settings)) patch[`settings.${k}`] = v;
    }
    const user = await userRepository.updateById(req.user.id, patch);
    if (!user) throw new NotFoundError('User not found');
    res.json({ data: { user: user.toJSON() } });
  } catch (err) {
    next(err);
  }
}

export async function logoutAll(req, res, next) {
  try {
    await authService.logoutAll(req.user.id);
    res.json({ data: { success: true } });
  } catch (err) {
    next(err);
  }
}

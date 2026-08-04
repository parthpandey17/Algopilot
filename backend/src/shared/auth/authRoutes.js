// Auth routes. The stricter authLimiter guards credential endpoints (brute-force /
// credential-stuffing defense). Validation runs before controllers.
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { registerSchema, loginSchema } from './validators.js';
import * as ctrl from './authController.js';

const router = Router();

router.post('/auth/register', authLimiter, validate(registerSchema), ctrl.register);
router.post('/auth/login', authLimiter, validate(loginSchema), ctrl.login);
router.post('/auth/refresh', authLimiter, ctrl.refresh);
router.post('/auth/logout', ctrl.logout);

router.get('/auth/google', ctrl.googleStart);
router.get('/auth/google/callback', ctrl.googleCallback);

export default router;

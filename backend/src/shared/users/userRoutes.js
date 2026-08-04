// Current-user routes — all protected by authGuard.
import { Router } from 'express';
import { authGuard } from '../middleware/authGuard.js';
import { validate } from '../middleware/validate.js';
import { getMe, updateMe, updateMeSchema, logoutAll } from './userController.js';

const router = Router();

router.get('/me', authGuard, getMe);
router.patch('/me', authGuard, validate(updateMeSchema), updateMe);
router.post('/me/logout-all', authGuard, logoutAll);

export default router;

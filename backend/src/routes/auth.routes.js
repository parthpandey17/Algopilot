import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { registerRules, loginRules, validate } from '../middlewares/validate.js';

const router = Router();

router.post('/register', registerRules, validate, authController.register);
router.post('/login', loginRules, validate, authController.login);
router.post('/google', authController.googleLogin);
router.get('/me', authenticate, authController.getMe);

export default router;

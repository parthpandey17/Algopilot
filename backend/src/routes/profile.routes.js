import { Router } from 'express';
import * as profileController from '../controllers/profile.controller.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', profileController.getProfile);
router.put('/', profileController.updateProfile);
router.post('/sync', profileController.syncUserProfile);
router.get('/dashboard', profileController.getDashboard);
router.get('/contests', profileController.getContestHistory);

export default router;

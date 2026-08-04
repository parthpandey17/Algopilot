import { Router } from 'express';
import { authGuard } from '../shared/middleware/authGuard.js';
import * as ctrl from './aiController.js';

const router = Router();
router.get('/platforms/:platform/ai/report', authGuard, ctrl.getReport);
router.post('/platforms/:platform/ai/report/refresh', authGuard, ctrl.refreshReport);
export default router;

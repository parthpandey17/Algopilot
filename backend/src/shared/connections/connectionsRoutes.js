// Connections routes — all protected by authGuard; validation before controllers.
import { Router } from 'express';
import { authGuard } from '../middleware/authGuard.js';
import { validate } from '../middleware/validate.js';
import { connectSchema, platformParam } from './validators.js';
import * as ctrl from './connectionsController.js';

const router = Router();

router.get('/connections', authGuard, ctrl.listConnections);
router.post('/connections/:platform', authGuard, validate({ ...platformParam, ...connectSchema }), ctrl.connect);
router.post('/connections/:platform/refresh', authGuard, validate(platformParam), ctrl.refresh);
router.delete('/connections/:platform', authGuard, validate(platformParam), ctrl.disconnect);
router.get('/connections/:platform/sync', authGuard, validate(platformParam), ctrl.syncStatus);

export default router;

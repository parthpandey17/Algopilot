import { Router } from 'express';
import { authGuard } from '../shared/middleware/authGuard.js';
import { validate } from '../shared/middleware/validate.js';
import * as ctrl from './aiController.js';
import * as plan from './planController.js';
import * as chat from './chatController.js';
import { planSchemas, planPatchSchemas, progressSchemas, chatSchemas, platformOnly } from './validators.js';

const router = Router();

// Coaching report (existing).
router.get('/platforms/:platform/ai/report', authGuard, ctrl.getReport);
router.post('/platforms/:platform/ai/report/refresh', authGuard, ctrl.refreshReport);

// Feature 1 — preparation plans.
router.get('/platforms/:platform/ai/plan', authGuard, validate(platformOnly), plan.getPlan);
router.post('/platforms/:platform/ai/plan', authGuard, validate(planSchemas), plan.generatePlan);
router.patch('/platforms/:platform/ai/plan', authGuard, validate(planPatchSchemas), plan.customizePlan);
router.post('/platforms/:platform/ai/plan/progress', authGuard, validate(progressSchemas), plan.updateProgress);
router.delete('/platforms/:platform/ai/plan', authGuard, validate(platformOnly), plan.deletePlan);

// Feature 2 — mentor chatbot.
router.get('/platforms/:platform/ai/chat', authGuard, validate(platformOnly), chat.getConversation);
router.post('/platforms/:platform/ai/chat', authGuard, validate(chatSchemas), chat.postMessage);
router.delete('/platforms/:platform/ai/chat', authGuard, validate(platformOnly), chat.clearConversation);

export default router;

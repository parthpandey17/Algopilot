import { Router } from 'express';
import * as aiController from '../controllers/ai.controller.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

// Roadmaps
router.post('/roadmaps', aiController.createRoadmap);
router.get('/roadmaps', aiController.getRoadmaps);
router.get('/roadmaps/:id', aiController.getRoadmap);
router.patch('/roadmaps/:id/progress', aiController.updateRoadmapProgress);

// Recommendations
router.get('/recommendations', aiController.getRecommendations);
router.patch('/recommendations/:id', aiController.markRecommendation);

// Contest analysis
router.get('/contest-analysis', aiController.analyzeContests);

// Chat
router.get('/chat/sessions', aiController.getChatSessions);
router.post('/chat/sessions', aiController.createChatSession);
router.get('/chat/sessions/:sessionId', aiController.getChatMessages);
router.post('/chat/sessions/:sessionId/messages', aiController.sendMessage);
router.delete('/chat/sessions/:sessionId', aiController.deleteChatSession);

export default router;

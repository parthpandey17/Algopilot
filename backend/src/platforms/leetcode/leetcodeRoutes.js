// LeetCode routes — protected + Live data source attached via mode middleware.
import { Router } from 'express';
import { authGuard } from '../../shared/middleware/authGuard.js';
import { attachDataSource } from '../../shared/middleware/mode.js';
import * as ctrl from './leetcodeController.js';

const router = Router();
const guard = [authGuard, attachDataSource('live')];

router.get('/platforms/leetcode/dashboard', guard, ctrl.dashboard);
router.get('/platforms/leetcode/topics', guard, ctrl.topics);
router.get('/platforms/leetcode/topics/weak', guard, ctrl.weakTopics);
router.get('/platforms/leetcode/contests', guard, ctrl.contests);
router.get('/platforms/leetcode/history', guard, ctrl.history);

export default router;

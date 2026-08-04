// Guest Mode routes — PUBLIC (no auth), reusing the exact platform controllers via the
// attachDemo middleware. This is the payoff of the DataSource abstraction: not a single
// controller line changes to support guests.
import { Router } from 'express';
import { attachDemo } from '../shared/middleware/mode.js';
import * as lc from '../platforms/leetcode/leetcodeController.js';
import * as cf from '../platforms/codeforces/codeforcesController.js';

const router = Router();

// LeetCode (demo)
router.get('/demo/platforms/leetcode/dashboard', attachDemo, lc.dashboard);
router.get('/demo/platforms/leetcode/topics', attachDemo, lc.topics);
router.get('/demo/platforms/leetcode/topics/weak', attachDemo, lc.weakTopics);
router.get('/demo/platforms/leetcode/contests', attachDemo, lc.contests);
router.get('/demo/platforms/leetcode/history', attachDemo, lc.history);

// Codeforces (demo)
router.get('/demo/platforms/codeforces/dashboard', attachDemo, cf.dashboard);
router.get('/demo/platforms/codeforces/topics', attachDemo, cf.topics);
router.get('/demo/platforms/codeforces/rating', attachDemo, cf.rating);
router.get('/demo/platforms/codeforces/topics/weak', attachDemo, cf.weakTopics);
router.get('/demo/platforms/codeforces/contests', attachDemo, cf.contests);
router.get('/demo/platforms/codeforces/history', attachDemo, cf.history);

export default router;

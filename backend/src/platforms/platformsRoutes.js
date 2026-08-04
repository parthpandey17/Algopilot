import { Router } from 'express';
import { getAvailable } from './platformsController.js';
const router = Router();
// Public: the client needs this to render Add Platform even before sign-in.
router.get('/platforms/available', getAvailable);
export default router;

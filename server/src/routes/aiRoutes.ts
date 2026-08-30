import { Router } from 'express';
import {
  askQuestion,
  getExecutiveInsights,
  getAvailableTools,
} from '../controllers/aiController.js';

const router = Router();

router.post('/ask', askQuestion);
router.get('/insights', getExecutiveInsights);
router.get('/tools', getAvailableTools);

export default router;

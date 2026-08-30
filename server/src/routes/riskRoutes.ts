import { Router } from 'express';
import {
  getTaskRisks,
  getProjectDeliveryRisk,
} from '../controllers/riskController.js';

const router = Router();

router.get('/tasks', getTaskRisks);
router.get('/projects', getProjectDeliveryRisk);

export default router;

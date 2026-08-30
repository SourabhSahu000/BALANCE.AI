import { Router } from 'express';
import {
  getRebalancePlan,
  findCandidates,
  applyRebalance,
} from '../controllers/rebalanceController.js';

const router = Router();

router.get('/plan', getRebalancePlan);
router.post('/candidates', findCandidates);
router.get('/candidates', findCandidates);
router.post('/apply', applyRebalance);

export default router;

import { Router } from 'express';
import {
  getPresets,
  runSimulation,
  applyFix,
} from '../controllers/simulationController.js';

const router = Router();

router.get('/presets', getPresets);
router.post('/run', runSimulation);
router.post('/apply', applyFix);

export default router;

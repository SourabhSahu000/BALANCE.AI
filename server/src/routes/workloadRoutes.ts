import { Router } from 'express';
import {
  getTeamWorkload,
  getEmployeeWorkload,
} from '../controllers/workloadController.js';

const router = Router();

router.get('/team', getTeamWorkload);
router.get('/:employeeId', getEmployeeWorkload);

export default router;

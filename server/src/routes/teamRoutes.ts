import { Router } from 'express';
import {
  getTeamMembers,
  getTeamMemberById,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
} from '../controllers/teamController.js';

const router = Router();

router.get('/', getTeamMembers);
router.post('/', createTeamMember);
router.get('/:id', getTeamMemberById);
router.put('/:id', updateTeamMember);
router.patch('/:id', updateTeamMember);
router.delete('/:id', deleteTeamMember);

export default router;

import { Router } from 'express';
import {
  getMatches,
  getMatchById,
  createMatch,
  updateMatch,
  deleteMatch,
} from '../controllers/matchController';
import { authenticate, requireWriteAccess, requireStaff } from '../middlewares/auth';
import { notifyMatchSquad } from '../controllers/notificationController';

const router = Router();
router.use(authenticate);
router.use(requireWriteAccess);

router.get('/', getMatches);
router.get('/:id', getMatchById);
router.post('/', createMatch);
router.put('/:id', updateMatch);
router.delete('/:id', deleteMatch);

// Fee reminder / message to this match's squad (in-app + phone push)
router.post('/:id/notify', requireStaff, notifyMatchSquad);

export default router;

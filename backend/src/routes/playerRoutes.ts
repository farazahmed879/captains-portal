import { Router } from 'express';
import {
  getPlayers,
  getPlayerProfile,
  createPlayer,
  updatePlayer,
  deletePlayer,
  getPlayerLogin,
  enablePlayerLogin,
  disablePlayerLogin,
} from '../controllers/playerController';
import { authenticate, requireWriteAccess, requireStaff } from '../middlewares/auth';

const router = Router();
router.use(authenticate);
router.use(requireWriteAccess);

router.get('/', getPlayers);
router.get('/:id', getPlayerProfile);
router.get('/:id/profile', getPlayerProfile);
router.post('/', createPlayer);
router.put('/:id', updatePlayer);
router.delete('/:id', deletePlayer);

// Player sign-in (phone + password) for viewing their own ledger
router.get('/:id/login', requireStaff, getPlayerLogin);
router.put('/:id/login', requireStaff, enablePlayerLogin);
router.delete('/:id/login', requireStaff, disablePlayerLogin);

export default router;

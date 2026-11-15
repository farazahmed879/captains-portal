import { Router } from 'express';
import { authenticate, requireOwner } from '../middlewares/auth';
import { getBackups, createBackup, downloadBackup } from '../controllers/backupController';

const router = Router();

// A backup holds the whole database (every club, phone numbers, password hashes):
// super admin only, not even admins.
router.use(authenticate);
router.use(requireOwner);

router.get('/', getBackups);
router.post('/', createBackup);
router.get('/:id/download', downloadBackup);

export default router;

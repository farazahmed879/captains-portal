import { Router } from 'express';
import { authenticate, requireOwner, requireSuperAdmin } from '../middlewares/auth';
import { getBackups, createBackup, downloadBackup } from '../controllers/backupController';

const router = Router();

router.use(authenticate);

// Admins and the super admin can make a backup and see the history: the file itself only goes to
// the configured destinations (the owner's e-mail and Google Drive), never back to the admin.
router.get('/', requireSuperAdmin, getBackups);
router.post('/', requireSuperAdmin, createBackup);
// A backup holds the whole database (every club, phone numbers, password hashes), so downloading
// one stays super admin only.
router.get('/:id/download', requireOwner, downloadBackup);

export default router;

import express, { Router } from 'express';
import { authenticate, requireSuperAdmin } from '../middlewares/auth';
import {
  getLoginImageInfo,
  getLoginImage,
  putLoginImage,
  deleteLoginImage,
} from '../controllers/appearanceController';
import { APPEARANCE } from '../constants';

const router = Router();

// The sign-in page shows these before anyone is signed in: public, read only.
router.get('/login-image/info', getLoginImageInfo);
router.get('/login-image', getLoginImage);

// Changing it affects every visitor's sign-in page: admins and the super admin only.
// The body is the raw image; the service checks the real file type.
router.put(
  '/login-image',
  authenticate,
  requireSuperAdmin,
  express.raw({ type: () => true, limit: APPEARANCE.MAX_IMAGE_BYTES }),
  putLoginImage
);
router.delete('/login-image', authenticate, requireSuperAdmin, deleteLoginImage);

export default router;

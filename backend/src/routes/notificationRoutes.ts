import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import {
  listNotifications,
  markNotificationsRead,
  getPushKey,
  subscribePush,
  unsubscribePush,
} from '../controllers/notificationController';

// Every signed-in account (players included) reads and manages only its own notifications.
const router = Router();
router.use(authenticate);

router.get('/', listNotifications);
router.post('/read', markNotificationsRead);
router.get('/push/key', getPushKey);
router.post('/push/subscribe', subscribePush);
router.post('/push/unsubscribe', unsubscribePush);

export default router;

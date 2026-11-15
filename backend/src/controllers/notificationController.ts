import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { notificationService } from '../services/notification.service';
import { asyncHandler } from '../utils/asyncHandler';
import { HTTP_STATUS } from '../constants';

/** The signed-in user's latest notifications and unread count. */
export const listNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.status(HTTP_STATUS.OK).json({ success: true, ...(await notificationService.list(req.user!.id)) });
});

/** Marks { ids } read, or everything when no ids are sent. */
export const markNotificationsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : undefined;
  res.status(HTTP_STATUS.OK).json({ success: true, ...(await notificationService.markRead(req.user!.id, ids)) });
});

export const getPushKey = asyncHandler(async (_req: AuthRequest, res: Response) => {
  res.status(HTTP_STATUS.OK).json({ success: true, publicKey: notificationService.publicKey() });
});

export const subscribePush = asyncHandler(async (req: AuthRequest, res: Response) => {
  await notificationService.subscribe(req.user!.id, req.body?.subscription, req.get('user-agent'));
  res.status(HTTP_STATUS.OK).json({ success: true });
});

export const unsubscribePush = asyncHandler(async (req: AuthRequest, res: Response) => {
  await notificationService.unsubscribe(req.user!.id, req.body?.endpoint);
  res.status(HTTP_STATUS.OK).json({ success: true });
});

/** Staff: notify a match's squad (fee reminder or a custom message). */
export const notifyMatchSquad = asyncHandler(async (req: AuthRequest, res: Response) => {
  const results = await notificationService.notifyMatchSquad(
    req.user!.tenantId,
    String(req.params.id),
    { kind: req.body?.kind, playerIds: req.body?.playerIds, message: req.body?.message },
    req.user!.id
  );
  res.status(HTTP_STATUS.OK).json({ success: true, results });
});

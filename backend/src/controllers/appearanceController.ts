import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { appearanceService } from '../services/appearance.service';
import { asyncHandler } from '../utils/asyncHandler';
import { HTTP_STATUS } from '../constants';

/** Public: is a custom sign-in photo set? */
export const getLoginImageInfo = asyncHandler(async (_req: Request, res: Response) => {
  res.status(HTTP_STATUS.OK).json({ success: true, loginImage: await appearanceService.loginImageInfo() });
});

/**
 * Public: the sign-in photo itself. 404 means "use the built-in one".
 * Revalidated on every load (cheap 304) so a new photo shows up straight away.
 */
export const getLoginImage = asyncHandler(async (req: Request, res: Response) => {
  const img = await appearanceService.loginImage();
  if (!img) {
    res.status(HTTP_STATUS.NOT_FOUND).json({ success: false, message: 'No custom sign-in photo.' });
    return;
  }
  const etag = `"${new Date(img.updatedAt as Date).getTime()}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', 'public, no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // shown by the frontend on another origin
  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return;
  }
  res.type(img.contentType).send(img.data);
});

/** Admin: replace the sign-in photo (raw image bytes in the body). */
export const putLoginImage = asyncHandler(async (req: AuthRequest, res: Response) => {
  const loginImage = await appearanceService.setLoginImage(req.body, req.user!.id);
  res.status(HTTP_STATUS.OK).json({ success: true, loginImage });
});

/** Admin: go back to the built-in sign-in photo. */
export const deleteLoginImage = asyncHandler(async (_req: AuthRequest, res: Response) => {
  res.status(HTTP_STATUS.OK).json({ success: true, loginImage: await appearanceService.resetLoginImage() });
});

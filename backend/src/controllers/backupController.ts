import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { backupService } from '../services/backup.service';
import { asyncHandler } from '../utils/asyncHandler';
import { HTTP_STATUS } from '../constants';

/** Backup settings (no secrets) and recent runs. */
export const getBackups = asyncHandler(async (_req: AuthRequest, res: Response) => {
  res.status(HTTP_STATUS.OK).json({ success: true, ...(await backupService.overview()) });
});

/** Backs up now and delivers to the configured destinations. */
export const createBackup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const run = await backupService.run('manual', req.user!.id);
  res.status(HTTP_STATUS.CREATED).json({ success: true, run });
});

/** Downloads a backup file that is still kept on the server. */
export const downloadBackup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { full, fileName } = await backupService.filePath(String(req.params.id));
  res.download(full, fileName);
});

import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { dashboardService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { HTTP_STATUS } from '../constants';
import { UserRole } from '../enums';
import { userRepository } from '../repositories';
import { ApiError } from '../utils/apiError';

/**
 * Whose dashboard to show. A super admin has no teams of their own; with `?asUser=<id>` they see
 * exactly what that user (captain, treasurer, player, admin) sees. Everyone else always sees
 * their own; `asUser` is ignored for them.
 */
async function viewerFor(req: AuthRequest): Promise<{ id: string; role: string }> {
  const self = { id: req.user!.id, role: req.user!.role };
  const asUser = typeof req.query.asUser === 'string' ? req.query.asUser : '';
  if (self.role !== UserRole.SUPER_ADMIN || !asUser) return self;
  if (!/^[a-f\d]{24}$/i.test(asUser)) throw ApiError.badRequest('Unknown user.');
  const target = await userRepository.findById(asUser);
  if (!target || target.tenantId !== req.user!.tenantId || target.role === UserRole.SUPER_ADMIN) {
    throw ApiError.notFound('User not found.');
  }
  return { id: target.id, role: target.role };
}

export const getDashboardStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { teamId } = req.query;

  const result = await dashboardService.getStats(
    req.user!.tenantId,
    await viewerFor(req),
    teamId as string | undefined
  );

  res.status(HTTP_STATUS.OK).json({
    success: true,
    ...result,
  });
});

/** Itemised list behind the dashboard's Total Invested / Total Returns / Net Profit-Loss / Winning Prizes cards. */
export const getMoneyLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const kind = req.params.kind;
  if (kind !== 'invested' && kind !== 'returns' && kind !== 'pnl' && kind !== 'prizes') {
    res.status(HTTP_STATUS.BAD_REQUEST).json({ success: false, message: 'Unknown ledger type' });
    return;
  }
  const result = await dashboardService.getMoneyLedger(req.user!.tenantId, await viewerFor(req), kind);
  res.status(HTTP_STATUS.OK).json({ success: true, ...result });
});

/** Organizer balances behind the dashboard's "Payable to Organizers" card, per tournament. */
export const getPayableLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await dashboardService.getPayableLedger(req.user!.tenantId, await viewerFor(req));
  res.status(HTTP_STATUS.OK).json({ success: true, ...result });
});

/** Chart data for the dashboard: monthly cash flow, spend by category, tournament profit / loss. */
export const getDashboardCharts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const charts = await dashboardService.getCharts(req.user!.tenantId, await viewerFor(req));
  res.status(HTTP_STATUS.OK).json({ success: true, ...charts });
});

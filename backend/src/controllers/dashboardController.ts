import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { dashboardService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { HTTP_STATUS } from '../constants';

export const getDashboardStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { teamId } = req.query;

  const result = await dashboardService.getStats(
    req.user!.tenantId,
    {
      id: req.user!.id,
      role: req.user!.role,
    },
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
  const result = await dashboardService.getMoneyLedger(
    req.user!.tenantId,
    { id: req.user!.id, role: req.user!.role },
    kind
  );
  res.status(HTTP_STATUS.OK).json({ success: true, ...result });
});

/** Organizer balances behind the dashboard's "Payable to Organizers" card, per tournament. */
export const getPayableLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await dashboardService.getPayableLedger(req.user!.tenantId, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(HTTP_STATUS.OK).json({ success: true, ...result });
});

/** Chart data for the dashboard: monthly cash flow, spend by category, tournament profit / loss. */
export const getDashboardCharts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const charts = await dashboardService.getCharts(req.user!.tenantId, { id: req.user!.id, role: req.user!.role });
  res.status(HTTP_STATUS.OK).json({ success: true, ...charts });
});

import { parseAttendance } from '../utils/attendance';
import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { MatchPayment } from '../models/MatchPayment';
import { Match } from '../models/Match';
import { Player } from '../models/Player';
import { findInvalidTenantRef } from '../utils/tenantGuard';
import { asyncHandler } from '../utils/asyncHandler';
import { notificationService } from '../services/notification.service';

export const createPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { matchId, playerId, feeAssigned, feePaid, paymentMethod, paymentDate, notes } = req.body;
  const attendance = parseAttendance(req.body.attendance);

  if (!matchId || !playerId) {
    res.status(400).json({ success: false, message: 'Match ID and Player ID are required' });
    return;
  }

  const match = await Match.findOne({ _id: matchId, tenantId: req.user?.tenantId });
  if (!match) {
    res.status(404).json({ success: false, message: 'Match not found' });
    return;
  }

  const invalidRef = await findInvalidTenantRef(req.user?.tenantId, [
    { model: Player, ids: playerId, label: 'Player' },
  ]);
  if (invalidRef) {
    res.status(400).json({ success: false, message: invalidRef });
    return;
  }

  const assigned = Number(feeAssigned) || 0;
  const paid = Number(feePaid) || 0;
  const status = paid >= assigned && assigned > 0 ? 'paid' : paid > 0 ? 'partial' : 'pending';

  // New to the squad (not just a fee edit)? Then the player is told they are in the match.
  const isNewToSquad = !(await MatchPayment.exists({ matchId, playerId, tenantId: req.user?.tenantId }));

  const payment = await MatchPayment.findOneAndUpdate(
    { matchId, playerId, tenantId: req.user?.tenantId },
    {
      tenantId: req.user?.tenantId,
      teamId: match.teamId,
      matchId,
      playerId,
      feeAssigned: assigned,
      feePaid: paid,
      paymentStatus: status,
      paymentMethod: paymentMethod || 'cash',
      paymentDate: paymentDate || (paid > 0 ? new Date() : undefined),
      notes,
      // Only when sent: an older client saving a fee must not undo a "topi".
      ...(attendance ? { attendance } : {}),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).populate('playerId', 'name phone role jerseyNumber');

  // Ensure player is added to match squad
  await Match.updateOne(
    { _id: matchId, tenantId: req.user?.tenantId },
    { $addToSet: { squadPlayerIds: playerId } }
  );

  if (isNewToSquad) {
    // Not awaited: a notification problem must never block saving the squad.
    void notificationService.notifyAddedToMatch(
      req.user!.tenantId,
      match,
      [{ playerId: String(playerId), fee: assigned }],
      req.user!.id
    );
  }

  res.status(201).json({ success: true, payment });
});

export const updatePayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { feeAssigned, feePaid, paymentMethod, paymentDate, notes, transactionRef } = req.body;

  const payment = await MatchPayment.findOne({ _id: id, tenantId: req.user?.tenantId });
  if (!payment) {
    res.status(404).json({ success: false, message: 'Payment record not found' });
    return;
  }

  if (feeAssigned !== undefined) {
    payment.feeAssigned = Number(feeAssigned);
  }

  if (feePaid !== undefined) {
    payment.feePaid = Number(feePaid);
  }

  if (payment.feePaid >= payment.feeAssigned && payment.feeAssigned > 0) {
    payment.paymentStatus = 'paid';
  } else if (payment.feePaid > 0) {
    payment.paymentStatus = 'partial';
  } else {
    payment.paymentStatus = 'pending';
  }

  if (paymentMethod) payment.paymentMethod = paymentMethod;
  if (paymentDate) payment.paymentDate = new Date(paymentDate);
  if (notes !== undefined) payment.notes = notes;
  if (transactionRef !== undefined) payment.transactionRef = transactionRef;
  const attendance = parseAttendance(req.body.attendance);
  if (attendance) payment.attendance = attendance;

  await payment.save();
  await payment.populate('playerId', 'name phone role jerseyNumber');
  res.json({ success: true, payment });
});

export const deletePayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const payment = await MatchPayment.findOneAndDelete({ _id: id, tenantId: req.user?.tenantId });
  if (!payment) {
    res.status(404).json({ success: false, message: 'Payment record not found' });
    return;
  }

  // Optionally remove from squad if no longer tracked
  await Match.updateOne(
    { _id: payment.matchId, tenantId: req.user?.tenantId },
    { $pull: { squadPlayerIds: payment.playerId } }
  );

  res.json({ success: true, message: 'Squad payment removed' });
});

export const markAllMatchPaymentsPaid = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { matchId } = req.params;
  const payments = await MatchPayment.find({ matchId, tenantId: req.user?.tenantId });
  if (!payments.length) {
    res.status(404).json({ success: false, message: 'No squad payment records found for this match' });
    return;
  }

  await Promise.all(
    payments.map((p) => {
      p.feePaid = p.feeAssigned;
      p.paymentStatus = 'paid';
      p.paymentDate = new Date();
      p.paymentMethod = p.paymentMethod || 'cash';
      return p.save();
    })
  );

  res.json({ success: true, count: payments.length, message: 'All squad match fees marked as paid' });
});

export const bulkUpdatePayments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { updates } = req.body;
  if (!Array.isArray(updates)) {
    res.status(400).json({ success: false, message: 'Updates must be an array' });
    return;
  }

  const results = await Promise.all(
    updates.map(async (u) => {
      const payment = await MatchPayment.findOne({ _id: u.id, tenantId: req.user?.tenantId });
      if (!payment) return null;

      if (u.feePaid !== undefined) {
        payment.feePaid = Number(u.feePaid);
        payment.paymentStatus =
          payment.feePaid >= payment.feeAssigned
            ? 'paid'
            : payment.feePaid > 0
            ? 'partial'
            : 'pending';
      }
      if (u.paymentMethod) payment.paymentMethod = u.paymentMethod;
      if (u.paymentDate) payment.paymentDate = new Date(u.paymentDate);
      if (u.notes) payment.notes = u.notes;

      return await payment.save();
    })
  );

  res.json({ success: true, updatedCount: results.filter(Boolean).length });
});

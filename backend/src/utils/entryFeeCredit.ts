/**
 * How much of a match counts against the tournament entry fee (reduces what is still payable to
 * the organizer): its cost, or the reimbursed amount when that is larger. They are the same money
 * when both are set (e.g. a ground fee that was deducted from the entry fee), so they never add up.
 */
export function entryFeeCredit(m: {
  totalMatchExpense?: number | null;
  isReimbursed?: boolean | null;
  reimbursedAmount?: number | null;
}): number {
  const cost = Number(m.totalMatchExpense) || 0;
  const reimbursed = m.isReimbursed ? Number(m.reimbursedAmount) || 0 : 0;
  return Math.max(cost, reimbursed);
}

/** Reimbursed amount of a match (0 when it is not marked as reimbursed). */
export const reimbursedOf = (m: { isReimbursed?: boolean | null; reimbursedAmount?: number | null }) =>
  m.isReimbursed ? Number(m.reimbursedAmount) || 0 : 0;

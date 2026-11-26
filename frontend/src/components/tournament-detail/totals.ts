import type { TournamentDetailResponse, TournamentTotals } from './types';

export function computeTournamentTotals(data: TournamentDetailResponse): TournamentTotals {
  const { tournament, matches = [], expenses = [], sponsors = [] } = data;

  const totalFeesCollected =
    data.financials?.totalFeesCollected ??
    matches.reduce((sum: number, m: any) => sum + (m.totalCollected || 0), 0);
  const totalFeesAssigned =
    data.financials?.totalFeesAssigned ??
    matches.reduce((sum: number, m: any) => sum + (m.totalAssigned || 0), 0);
  const totalFeesPending =
    data.financials?.totalFeesPending ??
    Math.max(0, totalFeesAssigned - totalFeesCollected);

  const totalMatchExpenses = matches.reduce(
    (sum: number, m: any) => sum + (m.totalMatchExpense || 0),
    0
  );

  const entryFee = tournament.entryFee || 0;
  const advancePayment = tournament.advancePayment || 0;
  const totalExtraPayments = expenses.reduce(
    (sum: number, e: any) => sum + (e.amount || 0),
    0
  );
  // Total paid is Ground Cost + Advance Payment + Extra Payments
  const totalPaid = advancePayment + totalMatchExpenses + totalExtraPayments;
  const totalInvested = totalPaid;

  // Tournament-scoped sponsor money (funds received minus payouts back to sponsors)
  const sponsorFundsReceived =
    data.financials?.sponsorFundsReceived ??
    sponsors.reduce((sum: number, s: any) => sum + (s.amountInvested || 0), 0);
  const sponsorPayouts = data.financials?.sponsorPayouts ?? 0;
  const sponsorFunds = data.financials?.sponsorNet ?? sponsorFundsReceived - sponsorPayouts;
  const tournamentPrizeWon = tournament.actualWinningPrizeWon || 0;
  const matchMomPrizeWon = matches.reduce(
    (sum: number, m: any) => sum + (m.momPrizeMoney || 0) + (m.winningPrizeMoney || 0),
    0
  );
  const totalPrizeWon = tournamentPrizeWon + matchMomPrizeWon;

  // Still owed to the organizer: entry fee minus everything paid (advance + each match's cost, or
  // its reimbursed amount when larger, + extra payments) and prizes. Must match the tournaments
  // list (tournamentController) and the dashboard (backend utils/entryFeeCredit).
  const entryFeeCredited =
    advancePayment +
    matches.reduce(
      (sum: number, m: any) =>
        sum + Math.max(m.totalMatchExpense || 0, m.isReimbursed ? m.reimbursedAmount || 0 : 0),
      0
    ) +
    totalExtraPayments;
  const remainingEntryFeeBalance = Math.max(0, entryFee - entryFeeCredited - totalPrizeWon);

  const totalReturns = totalPrizeWon + sponsorFunds + totalFeesCollected;
  const netRoi = totalReturns - totalPaid;

  return {
    totalFeesCollected,
    totalFeesAssigned,
    totalFeesPending,
    totalMatchExpenses,
    entryFee,
    advancePayment,
    totalExtraPayments,
    totalPaid,
    totalInvested,
    sponsorFundsReceived,
    sponsorPayouts,
    sponsorFunds,
    tournamentPrizeWon,
    matchMomPrizeWon,
    totalPrizeWon,
    remainingEntryFeeBalance,
    totalReturns,
    netRoi,
  };
}

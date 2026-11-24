export type TournamentTab = 'matches' | 'extra_payments' | 'sponsors';

export interface TournamentFinancials {
  totalFeesCollected?: number;
  totalFeesAssigned?: number;
  totalFeesPending?: number;
  sponsorFundsReceived?: number;
  sponsorPayouts?: number;
  sponsorNet?: number;
}

export interface TournamentDetailResponse {
  success: boolean;
  tournament: any;
  matches: any[];
  expenses: any[];
  sponsors: any[];
  sponsorLedger?: any[];
  financials?: TournamentFinancials;
}

export interface TournamentTotals {
  totalFeesCollected: number;
  totalFeesAssigned: number;
  totalFeesPending: number;
  totalMatchExpenses: number;
  entryFee: number;
  advancePayment: number;
  totalExtraPayments: number;
  totalPaid: number;
  totalInvested: number;
  sponsorFundsReceived: number;
  sponsorPayouts: number;
  sponsorFunds: number;
  tournamentPrizeWon: number;
  matchMomPrizeWon: number;
  totalPrizeWon: number;
  remainingEntryFeeBalance: number;
  totalReturns: number;
  netRoi: number;
}

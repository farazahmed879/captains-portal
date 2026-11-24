import type { Dispatch, SetStateAction } from 'react';

export type LedgerStatusFilter = 'all' | 'pending' | 'cleared' | 'mom';

/** Status tabs on the tournament-ledger toolbar. */
export type TourneyFilterTab = 'all' | 'due' | 'cleared';

export type LedgerViewMode = 'grid' | 'table';

export interface TournamentFinancials {
  entryFee: number;
  tournamentExpenses: number;
  matchExpenses: number;
  totalInvested: number;
  sponsorFunds: number;
  actualWinningPrizeWon: number;
  matchPrizeWon: number;
  totalReturns: number;
  netPnl: number;
}

export interface TournamentGroup {
  id: string;
  name: string;
  shortName?: string;
  year?: number | string;
  format?: string;
  isFriendly: boolean;
  matches: any[];
  returns: any[];
  totalAssigned: number;
  totalPaid: number;
  totalReturned: number;
  pendingDue: number;
  isCleared: boolean;
  tourneyFinancials?: TournamentFinancials;
}

export interface TournamentOption {
  id: string;
  name: string;
}

/** Everything the tournament-ledger section needs from usePlayerLedger. */
export interface PlayerLedgerState {
  viewMode: LedgerViewMode;
  setViewMode: Dispatch<SetStateAction<LedgerViewMode>>;
  tourneyFilterTab: TourneyFilterTab;
  setTourneyFilterTab: Dispatch<SetStateAction<TourneyFilterTab>>;
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  collapsedGroups: Record<string, boolean>;
  expandedMatches: Record<string, boolean>;
  toggleMatchExpansion: (groupId: string) => void;
  toggleGroup: (id: string) => void;
  toggleAll: (collapse: boolean) => void;
  pendingMatchesCount: number;
  clearedMatchesCount: number;
  availableTournaments: TournamentOption[];
  tournamentGroups: TournamentGroup[];
  displayedGroups: TournamentGroup[];
  groupsWithDue: number;
  groupsCleared: number;
}

/** Row-level ledger actions shared by the grid and table views. */
export interface LedgerRowActions {
  canManage: boolean;
  momAwards: any[];
  handleQuickMarkPaid: (paymentId: string, fullFee: number) => void;
  setEditingPayment: (payment: any) => void;
  handleClearGroupPendingDues: (grp: TournamentGroup) => void;
}

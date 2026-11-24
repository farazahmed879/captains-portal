'use client';

import { useMemo, useState } from 'react';
import { useIsMobile } from '../../lib/useMediaQuery';
import { buildTournamentGroups, extractAvailableTournaments, filterTournamentGroups } from './ledger';
import type { LedgerViewMode, PlayerLedgerState, TourneyFilterTab } from './types';

interface UsePlayerLedgerArgs {
  matchHistory: any[];
  playerReturns: any[];
  tournamentsMap: Record<string, any>;
}

/**
 * Tournament-wise ledger state + derived groups. Called from the page (above its
 * early returns) so the view/filter/expand state lives in the page component.
 */
export function usePlayerLedger({ matchHistory, playerReturns, tournamentsMap }: UsePlayerLedgerArgs): PlayerLedgerState {
  // Tournament-Wise Ledger States
  const [preferredView, setViewMode] = useState<LedgerViewMode>('grid');
  // Phones always show the list; the List/Grid switch is hidden there (globals.css).
  const isMobile = useIsMobile();
  const viewMode = isMobile ? 'table' : preferredView;
  const [tourneyFilterTab, setTourneyFilterTab] = useState<TourneyFilterTab>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [expandedMatches, setExpandedMatches] = useState<Record<string, boolean>>({});

  const toggleMatchExpansion = (groupId: string) => {
    setExpandedMatches((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const pendingMatchesCount = useMemo(
    () => matchHistory.filter((m) => m.paymentStatus !== 'paid').length,
    [matchHistory]
  );
  const clearedMatchesCount = useMemo(
    () => matchHistory.filter((m) => m.paymentStatus === 'paid').length,
    [matchHistory]
  );

  // Available tournament and team options dynamically extracted from player data
  const availableTournaments = useMemo(() => extractAvailableTournaments(matchHistory), [matchHistory]);

  // Group matchHistory by Tournament
  const tournamentGroups = useMemo(
    () => buildTournamentGroups(matchHistory, playerReturns, tournamentsMap),
    [matchHistory, playerReturns, tournamentsMap]
  );

  const displayedGroups = useMemo(
    () => filterTournamentGroups(tournamentGroups, tourneyFilterTab, searchTerm),
    [tournamentGroups, tourneyFilterTab, searchTerm]
  );

  const groupsWithDue = useMemo(
    () => tournamentGroups.filter((g) => g.pendingDue > 0).length,
    [tournamentGroups]
  );
  const groupsCleared = useMemo(
    () => tournamentGroups.filter((g) => g.pendingDue <= 0).length,
    [tournamentGroups]
  );

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = (collapse: boolean) => {
    const next: Record<string, boolean> = {};
    tournamentGroups.forEach((g) => {
      next[g.id] = collapse;
    });
    setCollapsedGroups(next);
  };

  return {
    viewMode,
    setViewMode,
    tourneyFilterTab,
    setTourneyFilterTab,
    searchTerm,
    setSearchTerm,
    collapsedGroups,
    expandedMatches,
    toggleMatchExpansion,
    toggleGroup,
    toggleAll,
    pendingMatchesCount,
    clearedMatchesCount,
    availableTournaments,
    tournamentGroups,
    displayedGroups,
    groupsWithDue,
    groupsCleared,
  };
}

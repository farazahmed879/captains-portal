import type { TournamentGroup, TournamentOption, TourneyFilterTab } from './types';

/** Available tournament options dynamically extracted from player match history. */
export function extractAvailableTournaments(matchHistory: any[]): TournamentOption[] {
  const map = new Map<string, string>();
  matchHistory.forEach((rec) => {
    const tourney = rec.matchId?.tournamentId;
    if (tourney?._id && tourney?.name) {
      map.set(tourney._id, tourney.name);
    }
  });
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
}

/** Group matchHistory by Tournament (newest-first by latest match date). */
export function buildTournamentGroups(
  matchHistory: any[],
  playerReturns: any[],
  tournamentsMap: Record<string, any>
): TournamentGroup[] {
  const groupsMap = new Map<string, TournamentGroup>();

  matchHistory.forEach((rec) => {
    const match = rec.matchId;
    const tourney = match?.tournamentId;
    const isFriendly = !tourney || match?.matchType === 'friendly';
    const groupId = isFriendly ? 'friendly_matches' : (tourney._id?.toString() || tourney.toString());
    const groupName = isFriendly ? 'Friendly & Bilateral Matches' : (tourney.name || 'Tournament Matches');

    if (!groupsMap.has(groupId)) {
      const tourneyInfo = !isFriendly && tourney?._id ? tournamentsMap[tourney._id] : undefined;
      groupsMap.set(groupId, {
        id: groupId,
        name: groupName,
        shortName: tourney?.shortName,
        year: tourney?.year,
        format: tourney?.format,
        isFriendly,
        matches: [],
        returns: [],
        totalAssigned: 0,
        totalPaid: 0,
        totalReturned: 0,
        pendingDue: 0,
        isCleared: true,
        tourneyFinancials: tourneyInfo?.financials,
      });
    }

    const grp = groupsMap.get(groupId)!;
    grp.matches.push(rec);
    grp.totalAssigned += Number(rec.feeAssigned) || 0;
    grp.totalPaid += Number(rec.feePaid) || 0;
  });

  // Also link tournament returns if available
  playerReturns.forEach((ret) => {
    const tId = ret.tournamentId?._id?.toString() || ret.tournamentId?.toString();
    if (tId && groupsMap.has(tId)) {
      const grp = groupsMap.get(tId)!;
      grp.returns.push(ret);
      grp.totalReturned += Number(ret.amount) || 0;
    }
  });

  // Finalize financials, pendingDue & isCleared and sort matches newest first
  groupsMap.forEach((grp) => {
    if (!grp.isFriendly && tournamentsMap[grp.id]?.financials) {
      grp.tourneyFinancials = tournamentsMap[grp.id].financials;
    }
    grp.pendingDue = Math.max(0, grp.totalAssigned - grp.totalPaid);
    grp.isCleared = grp.pendingDue <= 0;
    grp.matches.sort(
      (a, b) =>
        new Date(b.matchId?.matchDate || 0).getTime() -
        new Date(a.matchId?.matchDate || 0).getTime()
    );
  });

  // Newest first: the box whose latest match is most recent goes on top (matches are already sorted).
  const latest = (grp: { matches: any[] }) => new Date(grp.matches[0]?.matchId?.matchDate || 0).getTime();
  return Array.from(groupsMap.values()).sort((a, b) => latest(b) - latest(a) || a.name.localeCompare(b.name));
}

/** Apply the status tab and search term to the tournament groups. */
export function filterTournamentGroups(
  tournamentGroups: TournamentGroup[],
  tourneyFilterTab: TourneyFilterTab,
  searchTerm: string
): TournamentGroup[] {
  return tournamentGroups.filter((grp) => {
    if (tourneyFilterTab === 'due' && grp.pendingDue <= 0) return false;
    if (tourneyFilterTab === 'cleared' && grp.pendingDue > 0) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchesName = grp.name.toLowerCase().includes(term);
      const matchesMatch = grp.matches.some(
        (m) =>
          (m.matchId?.opponentTeam || '').toLowerCase().includes(term) ||
          (m.matchId?.tournamentStage || '').toLowerCase().includes(term) ||
          (m.notes || '').toLowerCase().includes(term)
      );
      if (!matchesName && !matchesMatch) return false;
    }
    return true;
  });
}

import {
  teamRepository,
  playerRepository,
  matchRepository,
  tournamentRepository,
  expenseRepository,
  sponsorRepository,
  paymentRepository,
  userRepository,
  playerReturnRepository,
} from '../repositories';
import { Tournament as TournamentModel } from '../models/Tournament';
import { Match as MatchModel } from '../models/Match';
import { entryFeeCredit, reimbursedOf } from '../utils/entryFeeCredit';
import { UserRole, MatchResult, TournamentStatus } from '../enums';
import { DASHBOARD_CHARTS, DASHBOARD_LIMITS } from '../constants';

type Viewer = { id: string; role: string };

export interface MoneyLedgerItem {
  id: string;
  date: string | Date | null;
  category: string;
  description: string;
  detail?: string;
  tournament?: { id: string; name: string } | null;
  link?: string | null;
  amount: number;
  /** 'in' = money received (returns), 'out' = money paid (invested). */
  direction?: 'in' | 'out';
}

const prettyCategory = (c?: string | null) =>
  (c || 'other').replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());

export interface DashboardCharts {
  monthly: { month: string; in: number; out: number }[];
  spend: { category: string; amount: number }[];
  tournaments: { id: string; name: string; in: number; out: number; net: number }[];
}

export type MoneyLedgerKind = 'invested' | 'returns' | 'pnl' | 'prizes';

/** Ledger categories that are prize money (the dashboard's "Winning Prizes" card). */
const PRIZE_CATEGORIES = new Set(['Tournament prize', 'Match prize', 'Man of the match']);

export interface MoneyLedger {
  kind: MoneyLedgerKind;
  total: number;
  totalIn?: number;
  totalOut?: number;
  items: MoneyLedgerItem[];
}

/** One tournament's organizer account: the entry fee and everything that counts against it. */
export interface PayableRow {
  id: string;
  name: string;
  status: string;
  startDate: Date | string | null;
  matches: number;
  entryFee: number;
  advance: number;
  /** Sum of the tournament's match costs. */
  matchCosts: number;
  /** Reimbursed amounts beyond each match's cost (the part not already in matchCosts). */
  reimbursed: number;
  extraPayments: number;
  tournamentPrize: number;
  matchPrizes: number;
  /** Still payable: entry fee minus all of the above, never below 0. */
  balance: number;
  /** When payments and prizes exceed the entry fee, by how much. */
  excess: number;
}

export interface PayableLedger {
  /** Net payable: balances due minus surpluses on over-settled tournaments (negative = in the club's favour). */
  total: number;
  /** Sum of the balances still due, before surpluses are set against them. */
  totalDue: number;
  /** Sum of the surpluses on tournaments where payments and prizes passed the entry fee. */
  totalOver: number;
  owing: number;
  rows: PayableRow[];
}

const rupees = (v: number) => `Rs. ${v.toLocaleString('en-US')}`;

/**
 * Rolls every line that belongs to a tournament into one line per tournament (with a
 * breakdown by category); lines without a tournament (friendly matches, kit, general
 * sponsors) are kept as they are. Amounts are only summed, so totals are unchanged.
 */
const groupByTournament = (
  raw: MoneyLedgerItem[],
  kind: MoneyLedgerKind
): MoneyLedgerItem[] => {
  const standalone: MoneyLedgerItem[] = [];
  const groups = new Map<
    string,
    { name: string; amount: number; moneyIn: number; moneyOut: number; parts: Map<string, number>; date: number }
  >();

  for (const it of raw) {
    if (!it.tournament) {
      standalone.push(it);
      continue;
    }
    const g =
      groups.get(it.tournament.id) ||
      { name: it.tournament.name, amount: 0, moneyIn: 0, moneyOut: 0, parts: new Map<string, number>(), date: 0 };
    g.amount += it.amount;
    if (it.direction === 'out') g.moneyOut += Math.abs(it.amount);
    else g.moneyIn += it.amount;
    g.parts.set(it.category, (g.parts.get(it.category) || 0) + it.amount);
    g.date = Math.max(g.date, new Date(it.date || 0).getTime());
    groups.set(it.tournament.id, g);
  }

  const grouped: MoneyLedgerItem[] = Array.from(groups.entries()).map(([id, g]) => ({
    id: `tournament-${id}`,
    date: g.date ? new Date(g.date) : null,
    category: 'Tournament',
    description: g.name,
    detail:
      kind === 'pnl'
        ? `In ${rupees(g.moneyIn)} · Out ${rupees(g.moneyOut)}`
        : Array.from(g.parts.entries())
            .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
            .map(([cat, amt]) => `${cat} ${rupees(Math.abs(amt))}`)
            .join(' · '),
    tournament: null, // the name is the description; the Tournament column is for loose items
    link: `/tournaments/${id}`,
    amount: g.amount,
    direction: kind === 'invested' ? 'out' : kind === 'pnl' ? (g.amount < 0 ? 'out' : 'in') : 'in',
  }));

  return [...grouped, ...standalone].sort(
    (x, y) => new Date(y.date || 0).getTime() - new Date(x.date || 0).getTime()
  );
};

export class DashboardService {
  /**
   * Which teams' data this user may see on the dashboard: the teams they captain or are enrolled
   * in as a player, and the matching Prisma filter. A super admin has no teams of their own, so
   * their scope is empty; they look at a user's dashboard instead (see the controller's `asUser`).
   * Shared by the stats cards, charts and the itemised money pages so they agree.
   */
  private async resolveScope(tenantId: string, user: Viewer, teamIdQuery?: string) {
    const isSuperAdmin = user.role === UserRole.SUPER_ADMIN;

    // 0. Valid teams/players for this tenant. This endpoint is read-only: records that
    // reference deleted teams are excluded by the team filter below, never deleted here.
    // (Previously this GET purged payments of inactive players, silently wiping ledger history.)
    const allTenantTeams = await teamRepository.findMany(tenantId);
    const validTenantTeamIds = allTenantTeams.map((t) => t.id);


    let allowedTeamIds: string[] = [];

    // Player accounts have no dashboard (they see only their own ledger), so no team money either.
    if (!isSuperAdmin && user.role !== UserRole.PLAYER) {
      const currentUser = await userRepository.findById(user.id);
      let enrolledTeamIds: string[] = [];

      if (currentUser?.playerId) {
        const player = await playerRepository.findById(currentUser.playerId);
        if (player?.teamIds) enrolledTeamIds.push(...player.teamIds);
      }

      const matchingPlayer = await playerRepository.findByMatchingCriteria(tenantId, {
        phone: currentUser?.phone || undefined,
        email: currentUser?.email,
        name: currentUser?.name,
      });

      if (matchingPlayer?.teamIds) {
        enrolledTeamIds.push(...matchingPlayer.teamIds);
      }

      const userTeams = await teamRepository.findByCaptainOrEnrolled(
        tenantId,
        user.id,
        Array.from(new Set(enrolledTeamIds))
      );
      allowedTeamIds = userTeams.map((t) => t.id);
    }
    // A super admin has no teams: never the sum of every club's money.

    // Determine target team filter
    let teamFilter: any = {};
    if (teamIdQuery) {
      if (isSuperAdmin || allowedTeamIds.includes(teamIdQuery)) {
        teamFilter = { teamId: teamIdQuery };
      } else {
        teamFilter = { teamId: { in: allowedTeamIds } };
      }
    } else {
      teamFilter = { teamId: { in: allowedTeamIds } };
    }

    return { isSuperAdmin, validTenantTeamIds, allowedTeamIds, teamFilter };
  }

  async getStats(tenantId: string, user: Viewer, teamIdQuery?: string) {
    const { allowedTeamIds, teamFilter } =
      await this.resolveScope(tenantId, user, teamIdQuery);
    const allActivePlayers = await playerRepository.findMany(tenantId, { isActive: true });
    // Only players of the teams this dashboard covers.
    const scopeTeams = new Set(allowedTeamIds);
    const validPlayerIds = allActivePlayers
      .filter((p) => (p.teamIds || []).some((id) => scopeTeams.has(id)))
      .map((p) => p.id);

    // 1. Teams & Players Counts
    const totalTeams = allowedTeamIds.length;
    const totalPlayers = validPlayerIds.length;

    // 2. Matches & Tournaments
    const matches =
      allowedTeamIds.length > 0 ? await matchRepository.findMany(tenantId, teamFilter) : [];
    const totalMatches = matches.length;
    const matchesWon = matches.filter((m) => m.result === MatchResult.WON).length;
    const matchesLost = matches.filter((m) => m.result === MatchResult.LOST).length;
    const winRate = totalMatches > 0 ? Math.round((matchesWon / totalMatches) * 100) : 0;

    const tournaments =
      allowedTeamIds.length > 0 ? await tournamentRepository.findMany(tenantId, teamFilter) : [];
    const totalTournaments = tournaments.length;
    const activeTournaments = tournaments.filter((t) => t.status === TournamentStatus.ONGOING).length;

    // 3. Financial Inflow & Outflow
    const expenses =
      allowedTeamIds.length > 0 ? await expenseRepository.findMany(tenantId, teamFilter) : [];
    const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
    const totalEntryFees = tournaments.reduce((acc, t) => acc + (t.entryFee || 0), 0);
    const totalMatchExpenses = matches.reduce((acc, m) => acc + (m.totalMatchExpense || 0), 0);
    // Advance payments to organizers count as money paid, as on the tournament pages.
    // `advancePayment` exists only in the Mongoose model (not the Prisma schema), so read it there.
    const advanceDocs = tournaments.length
      ? await TournamentModel.find({ _id: { $in: tournaments.map((t) => t.id) }, tenantId })
          .select('advancePayment')
          .lean()
      : [];
    const totalAdvancePayments = advanceDocs.reduce((acc, t: any) => acc + (Number(t.advancePayment) || 0), 0);
    const totalInvested = totalExpenses + totalMatchExpenses + totalAdvancePayments;

    const sponsors =
      allowedTeamIds.length > 0 ? await sponsorRepository.findMany(tenantId, teamFilter) : [];
    const totalSponsorInvested = sponsors.reduce((acc, s) => acc + (s.amountInvested || 0), 0);
    const totalSponsorReturnsPaid = sponsors.reduce((acc, s) => acc + (s.returnsPaid || 0), 0);
    const netSponsorship = totalSponsorInvested - totalSponsorReturnsPaid;

    const tournamentPrizesWon = tournaments.reduce(
      (acc, t) => acc + (t.actualWinningPrizeWon || 0),
      0
    );
    const matchPrizesWon = matches.reduce(
      (acc, m) => acc + (m.winningPrizeMoney || 0) + (m.momPrizeMoney || 0),
      0
    );
    const totalPrizeMoney = tournamentPrizesWon + matchPrizesWon;

    // Still payable to organizers, and reimbursements (match costs deducted from the entry fee).
    const payable = await this.organizerBalances(tenantId, tournaments, matches, expenses);
    const { totalReimbursed, reimbursedMatches } = payable;
    // Net across tournaments: a surplus on one tournament is set against what is due on others.
    const totalPayableToOrganizers = payable.rows.reduce((acc, r) => acc + r.balance - r.excess, 0);
    const tournamentsWithBalance = payable.rows.filter((r) => r.balance > 0).length;

    // 4. Player Ledger Fees & Dues
    const payments =
      allowedTeamIds.length > 0
        ? await paymentRepository.findMany(tenantId, teamFilter)
        : [];
    const totalPlayerFeeAssigned = payments.reduce((acc, p) => acc + (p.feeAssigned || 0), 0);
    const totalPlayerFeeCollected = payments.reduce((acc, p) => acc + (p.feePaid || 0), 0);
    // Dues are owed per player per match. One player's overpayment must not cancel
    // another player's unpaid fee, so sum each record's shortfall and excess separately.
    const totalPendingDues = payments.reduce(
      (acc, p) => acc + Math.max(0, (p.feeAssigned || 0) - (p.feePaid || 0)),
      0
    );
    const totalOverpaid = payments.reduce(
      (acc, p) => acc + Math.max(0, (p.feePaid || 0) - (p.feeAssigned || 0)),
      0
    );
    // Share of assigned fees actually received (overpayments don't push this past 100%).
    const collectionRate =
      totalPlayerFeeAssigned > 0
        ? Math.round(((totalPlayerFeeAssigned - totalPendingDues) / totalPlayerFeeAssigned) * 100)
        : 0;

    // Money paid back to players (excess-fee refunds, prize shares) reduces fee income.
    const playerReturns =
      allowedTeamIds.length > 0 ? await playerReturnRepository.findMany(tenantId, teamFilter) : [];
    const totalPlayerRefunds = playerReturns.reduce((acc, r) => acc + (r.amount || 0), 0);

    // Total Inflow / Returns: Net Sponsors + Winning Prizes + Player Fees Collected - Refunds to players
    const totalReturns =
      netSponsorship + totalPrizeMoney + totalPlayerFeeCollected - totalPlayerRefunds;
    const netProfitLoss = totalReturns - totalInvested;

    // 5. Recent Matches & Top Debtors
    // Last five matches actually played (newest first): skip future fixtures and cancelled games.
    // Each carries its tournament name and money summary so the dashboard list needs no extra calls.
    const now = Date.now();
    const tournamentNames = new Map(tournaments.map((t) => [t.id, t.name]));
    const recentMatches = matches
      .filter(
        (m) =>
          m.result !== MatchResult.CANCELLED &&
          m.result !== MatchResult.UPCOMING &&
          new Date(m.matchDate).getTime() <= now
      )
      .slice(0, DASHBOARD_LIMITS.RECENT_MATCHES)
      .map((m) => {
        const matchPayments = payments.filter((p) => p.matchId === m.id);
        const collected = matchPayments.reduce((acc, p) => acc + (p.feePaid || 0), 0);
        const pendingDue = matchPayments.reduce(
          (acc, p) => acc + Math.max(0, (p.feeAssigned || 0) - (p.feePaid || 0)),
          0
        );
        const prizes = (m.winningPrizeMoney || 0) + (m.momPrizeMoney || 0);
        return {
          ...m,
          _id: m.id,
          tournamentName: m.tournamentId ? tournamentNames.get(m.tournamentId) || null : null,
          squadSize: matchPayments.length,
          collected,
          pendingDue,
          net: collected + prizes - (m.totalMatchExpense || 0),
        };
      });

    // Every player who still owes match fees, biggest due first. Dues are per match record, so
    // these add up exactly to `totalPendingDues`.
    const duesByPlayer = new Map<string, { pendingDue: number; unpaidMatches: number }>();
    payments.forEach((p) => {
      const due = (p.feeAssigned || 0) - (p.feePaid || 0);
      if (due <= 0) return;
      const entry = duesByPlayer.get(p.playerId) || { pendingDue: 0, unpaidMatches: 0 };
      entry.pendingDue += due;
      entry.unpaidMatches += 1;
      duesByPlayer.set(p.playerId, entry);
    });
    const playersById = new Map(allActivePlayers.map((pl) => [pl.id, pl]));
    const playersWithDues = await Promise.all(
      Array.from(duesByPlayer.entries())
        .sort((a, b) => b[1].pendingDue - a[1].pendingDue)
        .map(async ([playerId, { pendingDue, unpaidMatches }]) => {
          // Inactive players still owe money but aren't in the active list; look those up.
          const player = playersById.get(playerId) || (await playerRepository.findById(playerId));
          return {
            _id: playerId,
            id: playerId,
            name: player?.name || 'Squad Member',
            phone: player?.phone,
            jerseyNumber: player?.jerseyNumber,
            pendingDue,
            unpaidMatches,
          };
        })
    );

    return {
      // The teams this dashboard covers, so its widgets can list only those teams' records.
      scope: { teamIds: allowedTeamIds },
      summary: {
        totalTeams,
        totalPlayers,
        totalMatches,
        matchesWon,
        matchesLost,
        winRate,
        totalTournaments,
        activeTournaments,
      },
      finances: {
        totalInvested,
        totalReturns,
        netProfitLoss,
        totalPrizeMoney,
        tournamentPrizesWon,
        matchPrizesWon,
        totalSponsorInvested,
        netSponsorship,
        totalPlayerFeeAssigned,
        totalPlayerFeeCollected,
        totalFeeAssigned: totalPlayerFeeAssigned,
        totalFeeCollected: totalPlayerFeeCollected,
        totalPendingDues,
        totalOverpaid,
        totalPlayerRefunds,
        totalAdvancePayments,
        collectionRate,
        totalEntryFees,
        totalPayableToOrganizers,
        tournamentsWithBalance,
        totalReimbursed,
        reimbursedMatches,
        totalExpenses,
        totalMatchExpenses,
      },
      recentMatches,
      playersWithDues,
    };
  }

  /**
   * Breakdown behind the dashboard's "Total Invested" ('invested'), "Total Returns" ('returns')
   * or "Net Profit / Loss" ('pnl') card. Everything belonging to a tournament is rolled up into
   * one line per tournament; friendly matches and items not tied to a tournament stay separate.
   * Uses the same scope and rules as getStats, so the lines always add up to the card's figure.
   */
  async getMoneyLedger(
    tenantId: string,
    user: Viewer,
    kind: MoneyLedgerKind
  ): Promise<MoneyLedger> {
    if (kind === 'prizes') {
      // Prize money only (tournament prizes, match prizes, MOM), one line per tournament.
      const raw = (await this.buildLedgerItems(tenantId, user, 'returns')).filter((i) =>
        PRIZE_CATEGORIES.has(i.category)
      );
      const total = raw.reduce((acc, i) => acc + i.amount, 0);
      return { kind, total, items: groupByTournament(raw, kind) };
    }
    if (kind === 'pnl') {
      const [paid, received] = await Promise.all([
        this.buildLedgerItems(tenantId, user, 'invested'),
        this.buildLedgerItems(tenantId, user, 'returns'),
      ]);
      const raw = [...received, ...paid.map((i) => ({ ...i, amount: -i.amount }))];
      const totalIn = received.reduce((acc, i) => acc + i.amount, 0);
      const totalOut = paid.reduce((acc, i) => acc + i.amount, 0);
      return { kind, total: totalIn - totalOut, totalIn, totalOut, items: groupByTournament(raw, kind) };
    }
    const raw = await this.buildLedgerItems(tenantId, user, kind);
    const total = raw.reduce((acc, i) => acc + i.amount, 0);
    return { kind, total, items: groupByTournament(raw, kind) };
  }

  /**
   * Data for the dashboard charts. Built from the same money lines as the Invested / Returns
   * cards, so the charts always agree with them.
   *  - monthly: money in vs out for the last few months (lines without a date are left out)
   *  - spend: where money went, by category (biggest first, the tail folded into "Other")
   *  - tournaments: profit / loss of the most recent tournaments
   */
  async getCharts(tenantId: string, user: Viewer): Promise<DashboardCharts> {
    const [paid, received] = await Promise.all([
      this.buildLedgerItems(tenantId, user, 'invested'),
      this.buildLedgerItems(tenantId, user, 'returns'),
    ]);

    // Monthly cash flow: the window ends at the latest month with activity (never in the future).
    const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const dated = [...paid, ...received].filter((i) => i.date && !Number.isNaN(new Date(i.date).getTime()));
    const now = new Date();
    const latest = dated.reduce((max, i) => {
      const t = new Date(i.date as any).getTime();
      return t > max && t <= now.getTime() ? t : max;
    }, 0);
    const end = latest ? new Date(latest) : now;
    const months: string[] = [];
    for (let k = DASHBOARD_CHARTS.MONTHS - 1; k >= 0; k--) {
      months.push(monthKey(new Date(end.getFullYear(), end.getMonth() - k, 1)));
    }
    const monthly = months.map((month) => ({ month, in: 0, out: 0 }));
    const byMonth = new Map(monthly.map((m) => [m.month, m]));
    for (const i of received) {
      const row = i.date ? byMonth.get(monthKey(new Date(i.date))) : undefined;
      if (row) row.in += i.amount;
    }
    for (const i of paid) {
      const row = i.date ? byMonth.get(monthKey(new Date(i.date))) : undefined;
      if (row) row.out += i.amount;
    }

    // Spend by category
    const spendMap = new Map<string, number>();
    for (const i of paid) spendMap.set(i.category, (spendMap.get(i.category) || 0) + i.amount);
    const spendSorted = Array.from(spendMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .filter((r) => r.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    const spend = spendSorted.slice(0, DASHBOARD_CHARTS.SPEND_CATEGORIES);
    const otherSpend = spendSorted.slice(DASHBOARD_CHARTS.SPEND_CATEGORIES).reduce((acc, r) => acc + r.amount, 0);
    if (otherSpend > 0) spend.push({ category: 'Other', amount: otherSpend });

    // Tournament profit / loss, most recent activity first
    const tours = new Map<string, { id: string; name: string; in: number; out: number; lastDate: number }>();
    const addTour = (i: MoneyLedgerItem, dir: 'in' | 'out') => {
      if (!i.tournament) return;
      const t = tours.get(i.tournament.id) || { ...i.tournament, in: 0, out: 0, lastDate: 0 };
      t[dir] += i.amount;
      const d = i.date ? new Date(i.date).getTime() : 0;
      if (d > t.lastDate) t.lastDate = d;
      tours.set(i.tournament.id, t);
    };
    received.forEach((i) => addTour(i, 'in'));
    paid.forEach((i) => addTour(i, 'out'));
    const tournaments = Array.from(tours.values())
      .sort((a, b) => b.lastDate - a.lastDate)
      .slice(0, DASHBOARD_CHARTS.TOURNAMENTS)
      .map((t) => ({ id: t.id, name: t.name, in: t.in, out: t.out, net: t.in - t.out }));

    return { monthly, spend, tournaments };
  }

  /** Detailed (ungrouped) money lines: one per match, expense, sponsor, prize, fee batch or refund. */
  /**
   * Per tournament: entry fee minus everything counted against it (advance, each match's cost or
   * reimbursed amount — see entryFeeCredit — extra payments, and prizes). Used by the dashboard's
   * "Payable to Organizers" card and its ledger, so both always show the same figure.
   * `advancePayment` and reimbursements exist only in the Mongoose models, so they are read there.
   */
  private async organizerBalances(tenantId: string, tournaments: any[], matches: any[], expenses: any[]) {
    const [advanceDocs, reimbDocs] = await Promise.all([
      tournaments.length
        ? TournamentModel.find({ _id: { $in: tournaments.map((t) => t.id) }, tenantId })
            .select('advancePayment')
            .lean()
        : Promise.resolve([] as any[]),
      matches.length
        ? MatchModel.find({ _id: { $in: matches.map((m) => m.id) }, isReimbursed: true })
            .select('isReimbursed reimbursedAmount')
            .lean()
        : Promise.resolve([] as any[]),
    ]);
    const advanceById = new Map((advanceDocs as any[]).map((t) => [String(t._id), Number(t.advancePayment) || 0]));
    const reimbById = new Map((reimbDocs as any[]).map((m) => [String(m._id), m]));
    const withReimb = (m: any) => ({ ...m, ...(reimbById.get(m.id) || {}) });

    const rows: PayableRow[] = tournaments.map((t) => {
      const tMatches = matches.filter((m) => String(m.tournamentId) === t.id).map(withReimb);
      const advance = advanceById.get(t.id) || 0;
      const matchCosts = tMatches.reduce((acc, m) => acc + (m.totalMatchExpense || 0), 0);
      const credited = tMatches.reduce((acc, m) => acc + entryFeeCredit(m), 0);
      const extraPayments = expenses
        .filter((e) => String(e.tournamentId) === t.id)
        .reduce((acc, e) => acc + (e.amount || 0), 0);
      const tournamentPrize = t.actualWinningPrizeWon || 0;
      const matchPrizes = tMatches.reduce((acc, m) => acc + (m.winningPrizeMoney || 0) + (m.momPrizeMoney || 0), 0);
      const entryFee = t.entryFee || 0;
      const remaining = entryFee - advance - credited - extraPayments - tournamentPrize - matchPrizes;
      return {
        id: t.id,
        name: t.name,
        status: t.status,
        startDate: t.startDate,
        matches: tMatches.length,
        entryFee,
        advance,
        matchCosts,
        reimbursed: credited - matchCosts,
        extraPayments,
        tournamentPrize,
        matchPrizes,
        balance: Math.max(0, remaining),
        excess: Math.max(0, -remaining),
      };
    });

    const allReimb = matches.map((m) => reimbursedOf(withReimb(m)));
    return {
      rows,
      totalReimbursed: allReimb.reduce((acc, v) => acc + v, 0),
      reimbursedMatches: allReimb.filter((v) => v > 0).length,
    };
  }

  /** Ledger behind the "Payable to Organizers" card: one row per tournament, owing first. */
  async getPayableLedger(tenantId: string, user: Viewer): Promise<PayableLedger> {
    const { allowedTeamIds, teamFilter } = await this.resolveScope(tenantId, user);
    if (allowedTeamIds.length === 0) return { total: 0, totalDue: 0, totalOver: 0, owing: 0, rows: [] };
    const [tournaments, matches, expenses] = await Promise.all([
      tournamentRepository.findMany(tenantId, teamFilter),
      matchRepository.findMany(tenantId, teamFilter),
      expenseRepository.findMany(tenantId, teamFilter),
    ]);
    const { rows } = await this.organizerBalances(tenantId, tournaments, matches, expenses);
    rows.sort(
      (a, b) =>
        b.balance - a.balance || new Date(b.startDate || 0).getTime() - new Date(a.startDate || 0).getTime()
    );
    return {
      total: rows.reduce((acc, r) => acc + r.balance - r.excess, 0),
      totalDue: rows.reduce((acc, r) => acc + r.balance, 0),
      totalOver: rows.reduce((acc, r) => acc + r.excess, 0),
      owing: rows.filter((r) => r.balance > 0).length,
      rows,
    };
  }

  private async buildLedgerItems(
    tenantId: string,
    user: Viewer,
    kind: 'invested' | 'returns'
  ): Promise<MoneyLedgerItem[]> {
    const { allowedTeamIds, teamFilter } = await this.resolveScope(tenantId, user);
    if (allowedTeamIds.length === 0) return [];

    const none = Promise.resolve([] as any[]);
    const isInvested = kind === 'invested';
    const [matches, tournaments, expensesAll, sponsorsAll, paymentsAll, refundsAll] = await Promise.all([
      matchRepository.findMany(tenantId, teamFilter),
      tournamentRepository.findMany(tenantId, teamFilter),
      isInvested ? expenseRepository.findMany(tenantId, teamFilter) : none,
      isInvested ? none : sponsorRepository.findMany(tenantId, teamFilter),
      isInvested ? none : paymentRepository.findMany(tenantId, teamFilter),
      isInvested ? none : playerReturnRepository.findMany(tenantId, teamFilter),
    ]);
    const tournamentById = new Map(tournaments.map((t) => [t.id, t]));
    const matchById = new Map(matches.map((m) => [m.id, m]));
    const tournamentRef = (id?: string | null) => {
      const t = id ? tournamentById.get(id) : undefined;
      return t ? { id: t.id, name: t.name } : null;
    };
    const items: MoneyLedgerItem[] = [];

    if (kind === 'invested') {
      for (const m of matches) {
        if (!m.totalMatchExpense) continue;
        items.push({
          id: `match-${m.id}`,
          date: m.matchDate,
          category: 'Match costs',
          description: `Ground & match costs vs ${m.opponentTeam}`,
          detail: m.venue,
          tournament: tournamentRef(m.tournamentId),
          link: `/matches/${m.id}`,
          amount: m.totalMatchExpense,
        });
      }

      const advanceDocs = tournaments.length
        ? await TournamentModel.find({ _id: { $in: tournaments.map((t) => t.id) }, tenantId })
            .select('advancePayment')
            .lean()
        : [];
      for (const doc of advanceDocs as any[]) {
        const amount = Number(doc.advancePayment) || 0;
        const t = tournamentById.get(String(doc._id));
        if (!amount || !t) continue;
        items.push({
          id: `advance-${t.id}`,
          date: t.startDate,
          category: 'Tournament advance',
          description: 'Advance paid to organizer',
          tournament: { id: t.id, name: t.name },
          link: `/tournaments/${t.id}`,
          amount,
        });
      }

      for (const e of expensesAll) {
        if (!e.amount) continue;
        items.push({
          id: `expense-${e.id}`,
          date: e.expenseDate,
          category: prettyCategory(e.category),
          description: e.title,
          detail: e.description || undefined,
          tournament: tournamentRef(e.tournamentId),
          link: e.tournamentId ? `/tournaments/${e.tournamentId}` : '/finances',
          amount: e.amount,
        });
      }
    } else {
      for (const sp of sponsorsAll) {
        const net = (sp.amountInvested || 0) - (sp.returnsPaid || 0);
        if (!net) continue;
        items.push({
          id: `sponsor-${sp.id}`,
          date: sp.investmentDate,
          category: 'Sponsorship',
          description: sp.companyName || sp.sponsorName,
          detail: sp.returnsPaid
            ? `Invested ${rupees(sp.amountInvested || 0)} − paid back ${rupees(sp.returnsPaid)}`
            : undefined,
          tournament: tournamentRef(sp.tournamentId),
          link: `/sponsors/${sp.id}`,
          amount: net,
        });
      }

      for (const t of tournaments) {
        if (!t.actualWinningPrizeWon) continue;
        items.push({
          id: `tprize-${t.id}`,
          date: t.endDate || t.startDate,
          category: 'Tournament prize',
          description: 'Winning prize',
          tournament: { id: t.id, name: t.name },
          link: `/tournaments/${t.id}`,
          amount: t.actualWinningPrizeWon,
        });
      }

      for (const m of matches) {
        if (m.winningPrizeMoney) {
          items.push({
            id: `mprize-${m.id}`,
            date: m.matchDate,
            category: 'Match prize',
            description: `Match prize vs ${m.opponentTeam}`,
            tournament: tournamentRef(m.tournamentId),
            link: `/matches/${m.id}`,
            amount: m.winningPrizeMoney,
          });
        }
        if (m.momPrizeMoney) {
          items.push({
            id: `mom-${m.id}`,
            date: m.matchDate,
            category: 'Man of the match',
            description: `MOM prize vs ${m.opponentTeam}`,
            detail: m.momAwardDetails || undefined,
            tournament: tournamentRef(m.tournamentId),
            link: `/matches/${m.id}`,
            amount: m.momPrizeMoney,
          });
        }
      }

      // Squad fees: one line per match (the match page lists each player's payment).
      const feesByMatch = new Map<string, { total: number; players: number; lastPaid: Date | null }>();
      for (const pay of paymentsAll) {
        if (!pay.feePaid) continue;
        const row = feesByMatch.get(pay.matchId) || { total: 0, players: 0, lastPaid: null };
        row.total += pay.feePaid;
        row.players += 1;
        const paidAt = pay.paymentDate || pay.createdAt;
        if (paidAt && (!row.lastPaid || paidAt > row.lastPaid)) row.lastPaid = paidAt;
        feesByMatch.set(pay.matchId, row);
      }
      for (const [matchId, row] of feesByMatch) {
        const m = matchById.get(matchId);
        items.push({
          id: `fees-${matchId}`,
          date: m?.matchDate || row.lastPaid,
          category: 'Squad fees',
          description: m ? `Squad fees vs ${m.opponentTeam}` : 'Squad fees (match deleted)',
          detail: `${row.players} player${row.players === 1 ? '' : 's'} paid`,
          tournament: tournamentRef(m?.tournamentId),
          link: m ? `/matches/${matchId}` : null,
          amount: row.total,
        });
      }

      const refunds = refundsAll;
      if (refunds.length) {
        const players = await playerRepository.findMany(tenantId, {
          id: { in: Array.from(new Set(refunds.map((r) => r.playerId))) },
        });
        const nameById = new Map(players.map((pl) => [pl.id, pl.name]));
        for (const r of refunds) {
          if (!r.amount) continue;
          items.push({
            id: `refund-${r.id}`,
            date: r.returnDate,
            category: 'Refund to player',
            description: `Paid back to ${nameById.get(r.playerId) || 'player'}`,
            detail: prettyCategory(r.source),
            tournament: tournamentRef(r.tournamentId),
            link: `/players/${r.playerId}`,
            amount: -r.amount,
          });
        }
      }
    }

    const direction: 'in' | 'out' = kind === 'invested' ? 'out' : 'in';
    for (const i of items) i.direction = direction;
    return items;
  }
}

export const dashboardService = new DashboardService();

'use client';

import React from 'react';
import { ChartCard, ColumnChart, SegmentedBar } from '../charts';
import { FEE_COLORS, DETAIL_CHART_LIMITS } from '../../constants/charts';
import { formatCurrency, formatDate } from '../../lib/format';
import { shortDate } from './shared';

interface MatchFeeRow {
  _id: string;
  feeAssigned?: number;
  feePaid?: number;
  matchId?: {
    _id?: string;
    matchDate?: string;
    opponentTeam?: string;
    tournamentId?: { name?: string } | null;
  } | null;
}

/** Player page: fee paid vs still due per match, and where the player's matches were played. */
export const PlayerCharts: React.FC<{ matchHistory: MatchFeeRow[] }> = ({ matchHistory }) => {
  const byDate = [...matchHistory]
    .filter((r) => r.matchId?.matchDate)
    .sort((a, b) => new Date(a.matchId!.matchDate!).getTime() - new Date(b.matchId!.matchDate!).getTime());

  // Last N matches that carried a fee (free matches have nothing to draw).
  const feeRows = byDate
    .filter((r) => (r.feeAssigned || 0) > 0 || (r.feePaid || 0) > 0)
    .slice(-DETAIL_CHART_LIMITS.matches)
    .map((r) => {
      const paid = r.feePaid || 0;
      const due = Math.max(0, (r.feeAssigned || 0) - paid);
      return {
        key: r._id,
        label: shortDate(r.matchId!.matchDate),
        title: `vs ${r.matchId?.opponentTeam || 'Opponent'} · ${formatDate(r.matchId!.matchDate)}`,
        values: { paid, due },
      };
    });

  const tournamentCounts = new Map<string, number>();
  byDate.forEach((r) => {
    const name = r.matchId?.tournamentId?.name || 'Friendlies';
    tournamentCounts.set(name, (tournamentCounts.get(name) || 0) + 1);
  });
  const tournamentParts = Array.from(tournamentCounts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="detail-charts">
      <ChartCard
        title="Fees per match"
        subtitle={feeRows.length === 1 ? 'The one match with a fee' : `Last ${feeRows.length} matches with a fee`}
        legend={[
          { label: 'Paid', color: FEE_COLORS.paid },
          { label: 'Still due', color: FEE_COLORS.due },
        ]}
        isEmpty={feeRows.length === 0}
        emptyText="No match fees yet."
        table={{
          columns: ['Match', 'Paid', 'Due'],
          rows: feeRows.map((r) => [r.title, formatCurrency(r.values.paid), formatCurrency(r.values.due)]),
        }}
      >
        <ColumnChart
          mode="stacked"
          ariaLabel="Fee paid and still due per match"
          series={[
            { key: 'paid', label: 'Paid', color: FEE_COLORS.paid },
            { key: 'due', label: 'Still due', color: FEE_COLORS.due },
          ]}
          data={feeRows}
        />
      </ChartCard>

      <ChartCard
        title="Matches by tournament"
        subtitle={`${byDate.length} ${byDate.length === 1 ? 'match' : 'matches'} played`}
        isEmpty={tournamentParts.length === 0}
        emptyText="No matches played yet."
        table={{
          columns: ['Tournament', 'Matches'],
          rows: tournamentParts.map((p) => [p.label, String(p.value)]),
        }}
      >
        <SegmentedBar segments={tournamentParts} format="count" />
      </ChartCard>
    </div>
  );
};

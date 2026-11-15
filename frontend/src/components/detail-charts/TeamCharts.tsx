'use client';

import React from 'react';
import { ChartCard, ColumnChart, SegmentedBar } from '../charts';
import { RESULT_COLORS, DETAIL_CHART_LIMITS } from '../../constants/charts';
import { MatchResult } from '../../constants/enums';
import { formatMonthKey } from '../../lib/format';

const RESULTS = [
  { key: MatchResult.WON, label: 'Won', color: RESULT_COLORS.won },
  { key: MatchResult.LOST, label: 'Lost', color: RESULT_COLORS.lost },
  { key: MatchResult.DRAW, label: 'Draw', color: RESULT_COLORS.draw },
  { key: MatchResult.TIED, label: 'Tied', color: RESULT_COLORS.tied },
];

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Team page: overall results, and matches per month split by result. */
export const TeamCharts: React.FC<{ matches: { matchDate?: string; result?: string }[] }> = ({ matches }) => {
  const now = Date.now();
  const decided = matches.filter(
    (m) => m.matchDate && new Date(m.matchDate).getTime() <= now && RESULTS.some((r) => r.key === m.result)
  );
  const resultParts = RESULTS.map((r) => ({
    label: r.label,
    color: r.color,
    value: decided.filter((m) => m.result === r.key).length,
  }));
  const won = resultParts[0].value;
  const winRate = decided.length ? Math.round((won / decided.length) * 100) : 0;

  // Month window ends at the latest decided match.
  const latest = decided.reduce((max, m) => Math.max(max, new Date(m.matchDate!).getTime()), 0);
  const end = latest ? new Date(latest) : new Date();
  const months = Array.from({ length: DETAIL_CHART_LIMITS.months }, (_, i) =>
    monthKey(new Date(end.getFullYear(), end.getMonth() - (DETAIL_CHART_LIMITS.months - 1 - i), 1))
  );
  const perMonth = months.map((key, i) => {
    const inMonth = decided.filter((m) => monthKey(new Date(m.matchDate!)) === key);
    return {
      key,
      label: formatMonthKey(key, i === 0 || key.endsWith('-01')),
      title: formatMonthKey(key, true),
      values: Object.fromEntries(RESULTS.map((r) => [r.key, inMonth.filter((m) => m.result === r.key).length])),
    };
  });

  return (
    <div className="detail-charts">
      <ChartCard
        title="Results"
        subtitle={`${decided.length} matches decided · ${winRate}% won`}
        isEmpty={decided.length === 0}
        emptyText="No results yet."
        table={{ columns: ['Result', 'Matches'], rows: resultParts.map((p) => [p.label, String(p.value)]) }}
      >
        <SegmentedBar segments={resultParts} format="count" />
      </ChartCard>

      <ChartCard
        title="Matches per month"
        subtitle={`Last ${DETAIL_CHART_LIMITS.months} months, by result`}
        legend={RESULTS.map((r) => ({ label: r.label, color: r.color }))}
        isEmpty={decided.length === 0}
        emptyText="No results yet."
        table={{
          columns: ['Month', ...RESULTS.map((r) => r.label)],
          rows: perMonth.map((m) => [m.title, ...RESULTS.map((r) => String(m.values[r.key] || 0))]),
        }}
      >
        <ColumnChart
          mode="stacked"
          format="count"
          ariaLabel="Matches per month by result"
          series={RESULTS.map((r) => ({ key: r.key, label: r.label, color: r.color }))}
          data={perMonth}
        />
      </ChartCard>
    </div>
  );
};

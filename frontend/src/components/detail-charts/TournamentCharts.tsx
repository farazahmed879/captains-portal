'use client';

import React from 'react';
import { ChartCard, ColumnChart, SegmentedBar } from '../charts';
import { CHART_COLORS, TOURNAMENT_IN_COLORS, TOURNAMENT_OUT_COLORS } from '../../constants/charts';
import { formatCurrency, formatDate, formatSignedCurrency } from '../../lib/format';
import { shortDate } from './shared';

export interface TournamentChartsProps {
  /** The same figures the page uses for its Net ROI, so the chart always agrees with it. */
  moneyIn: { playerFees: number; sponsors: number; tournamentPrize: number; matchPrizes: number };
  moneyOut: { advance: number; matchCosts: number; expenses: number };
  matches: { _id: string; matchDate?: string; opponentTeam?: string; totalMatchExpense?: number; totalCollected?: number }[];
}

/** Tournament page: where its money came from and went (on one scale), and cost vs fees per match. */
export const TournamentCharts: React.FC<TournamentChartsProps> = ({ moneyIn, moneyOut, matches }) => {
  const inParts = [
    { label: 'Player fees', value: moneyIn.playerFees, color: TOURNAMENT_IN_COLORS.playerFees },
    { label: 'Sponsors', value: moneyIn.sponsors, color: TOURNAMENT_IN_COLORS.sponsors },
    { label: 'Tournament prize', value: moneyIn.tournamentPrize, color: TOURNAMENT_IN_COLORS.tournamentPrize },
    { label: 'Match prizes', value: moneyIn.matchPrizes, color: TOURNAMENT_IN_COLORS.matchPrizes },
  ];
  const outParts = [
    { label: 'Advance', value: moneyOut.advance, color: TOURNAMENT_OUT_COLORS.advance },
    { label: 'Match costs', value: moneyOut.matchCosts, color: TOURNAMENT_OUT_COLORS.matchCosts },
    { label: 'Extra payments', value: moneyOut.expenses, color: TOURNAMENT_OUT_COLORS.expenses },
  ];
  const totalIn = inParts.reduce((acc, p) => acc + Math.max(0, p.value), 0);
  const totalOut = outParts.reduce((acc, p) => acc + Math.max(0, p.value), 0);
  const scale = Math.max(totalIn, totalOut);

  const perMatch = [...matches]
    .filter((m) => m.matchDate && ((m.totalMatchExpense || 0) > 0 || (m.totalCollected || 0) > 0))
    .sort((a, b) => new Date(a.matchDate!).getTime() - new Date(b.matchDate!).getTime())
    .map((m) => ({
      key: m._id,
      label: shortDate(m.matchDate),
      title: `vs ${m.opponentTeam || 'Opponent'} · ${formatDate(m.matchDate)}`,
      values: { cost: m.totalMatchExpense || 0, fees: m.totalCollected || 0 },
    }));

  return (
    <div className="detail-charts">
      <ChartCard
        title="Money in vs out"
        subtitle={`Net ${formatSignedCurrency(totalIn - totalOut)}`}
        isEmpty={scale === 0}
        emptyText="No money recorded for this tournament yet."
        table={{
          columns: ['Item', 'Amount'],
          rows: [
            ...inParts.map((p) => [`In · ${p.label}`, formatCurrency(p.value)]),
            ...outParts.map((p) => [`Out · ${p.label}`, formatCurrency(p.value)]),
          ],
        }}
      >
        <SegmentedBar caption="Money in" segments={inParts} scaleTotal={scale} />
        <SegmentedBar caption="Money out" segments={outParts} scaleTotal={scale} />
      </ChartCard>

      <ChartCard
        title="Per match: cost vs fees collected"
        subtitle={`${perMatch.length} matches`}
        legend={[
          { label: 'Match cost', color: CHART_COLORS.moneyOut },
          { label: 'Fees collected', color: CHART_COLORS.moneyIn },
        ]}
        isEmpty={perMatch.length === 0}
        emptyText="No match costs or fees yet."
        table={{
          columns: ['Match', 'Cost', 'Fees', 'Net'],
          rows: perMatch.map((m) => [
            m.title,
            formatCurrency(m.values.cost),
            formatCurrency(m.values.fees),
            formatSignedCurrency(m.values.fees - m.values.cost),
          ]),
        }}
      >
        <ColumnChart
          ariaLabel="Match cost and fees collected per match"
          series={[
            { key: 'cost', label: 'Match cost', color: CHART_COLORS.moneyOut },
            { key: 'fees', label: 'Fees collected', color: CHART_COLORS.moneyIn },
          ]}
          data={perMatch}
          tooltipExtra={(d) => [{ label: 'Net', value: formatSignedCurrency(d.values.fees - d.values.cost) }]}
        />
      </ChartCard>
    </div>
  );
};

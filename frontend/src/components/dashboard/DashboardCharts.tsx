'use client';

import React from 'react';
import { ChartCard, CashFlowChart, BarList, DivergingBarList, type CashFlowMonth } from '../charts';
import { CHART_COLORS } from '../../constants/charts';
import { formatCurrency, formatMonthKey, formatSignedCurrency } from '../../lib/format';

export interface DashboardChartsData {
  monthly: CashFlowMonth[];
  spend: { category: string; amount: number }[];
  tournaments: { id: string; name: string; in: number; out: number; net: number }[];
}

/**
 * Three dashboard charts built from the same money lines as the Invested / Returns cards:
 * monthly cash flow, where the money went, and profit / loss per tournament.
 */
export const DashboardCharts: React.FC<{ data: DashboardChartsData | null; isLoading?: boolean }> = ({
  data,
  isLoading = false,
}) => {
  if (isLoading || !data) {
    return (
      <div className="dash-charts" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="dash-chart-skeleton" />
        ))}
      </div>
    );
  }

  const { monthly, spend, tournaments } = data;
  const months = monthly.length;
  const hasFlow = monthly.some((m) => m.in > 0 || m.out > 0);
  const flowIn = monthly.reduce((acc, m) => acc + m.in, 0);
  const flowOut = monthly.reduce((acc, m) => acc + m.out, 0);
  const flowNet = flowIn - flowOut;
  const spendTotal = spend.reduce((acc, s) => acc + s.amount, 0);
  const tourNet = tournaments.reduce((acc, t) => acc + t.net, 0);

  return (
    <div className="dash-charts">
      <ChartCard
        className="dash-chart-wide"
        title="Cash flow"
        subtitle={`Money in vs money out, last ${months} months`}
        summary={[
          { label: 'Money in', value: formatCurrency(flowIn) },
          { label: 'Money out', value: formatCurrency(flowOut) },
          { label: 'Net', value: formatSignedCurrency(flowNet), tone: flowNet >= 0 ? 'positive' : 'negative' },
        ]}
        legend={[
          { label: 'Money in', color: CHART_COLORS.moneyIn },
          { label: 'Money out', color: CHART_COLORS.moneyOut },
        ]}
        isEmpty={!hasFlow}
        emptyText="No payments in the last few months."
        table={{
          columns: ['Month', 'In', 'Out', 'Net'],
          rows: monthly.map((m) => [
            formatMonthKey(m.month, true),
            formatCurrency(m.in),
            formatCurrency(m.out),
            formatSignedCurrency(m.in - m.out),
          ]),
        }}
      >
        <CashFlowChart data={monthly} />
      </ChartCard>

      <ChartCard
        title="Where the money went"
        subtitle="All spending by category, share of the total"
        summary={[{ label: 'Total spent', value: formatCurrency(spendTotal) }]}
        isEmpty={spend.length === 0}
        emptyText="No spending recorded yet."
        table={{
          columns: ['Category', 'Amount', 'Share'],
          rows: spend.map((s) => [
            s.category,
            formatCurrency(s.amount),
            (() => { const sh = spendTotal > 0 ? Math.round((s.amount / spendTotal) * 100) : 0; return `${sh === 0 && s.amount > 0 ? '<1' : sh}%`; })(),
          ]),
        }}
      >
        <BarList
          items={spend.map((s) => ({ label: s.category, value: s.amount }))}
          color={CHART_COLORS.moneyOut}
          showShare
        />
      </ChartCard>

      <ChartCard
        title="Tournament profit / loss"
        subtitle="Latest tournaments, money in − money out. Click one for details."
        summary={[
          {
            label: `Net across ${tournaments.length}`,
            value: formatSignedCurrency(tourNet),
            tone: tourNet >= 0 ? 'positive' : 'negative',
          },
        ]}
        legend={[
          { label: 'Profit', color: CHART_COLORS.profit },
          { label: 'Loss', color: CHART_COLORS.loss },
        ]}
        isEmpty={tournaments.length === 0}
        emptyText="No tournament money recorded yet."
        table={{
          columns: ['Tournament', 'In', 'Out', 'Net'],
          rows: tournaments.map((t) => [t.name, formatCurrency(t.in), formatCurrency(t.out), formatSignedCurrency(t.net)]),
        }}
      >
        <DivergingBarList
          items={tournaments.map((t) => ({
            id: t.id,
            label: t.name,
            value: t.net,
            href: `/tournaments/${t.id}`,
            detail: `in ${formatCurrency(t.in)} · out ${formatCurrency(t.out)}`,
          }))}
          positiveColor={CHART_COLORS.profit}
          negativeColor={CHART_COLORS.loss}
        />
      </ChartCard>
    </div>
  );
};

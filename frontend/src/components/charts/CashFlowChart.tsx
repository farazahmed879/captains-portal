'use client';

import React from 'react';
import { ColumnChart } from './ColumnChart';
import { formatMonthKey, formatSignedCurrency } from '../../lib/format';
import { CHART_COLORS } from '../../constants/charts';

export interface CashFlowMonth {
  month: string; // "2026-07"
  in: number;
  out: number;
}

/** Money in vs money out per month (grouped columns) with the month's net in the tooltip. */
export const CashFlowChart: React.FC<{ data: CashFlowMonth[] }> = ({ data }) => (
  <ColumnChart
    ariaLabel="Money in and money out per month"
    series={[
      { key: 'in', label: 'Money in', color: CHART_COLORS.moneyIn },
      { key: 'out', label: 'Money out', color: CHART_COLORS.moneyOut },
    ]}
    data={data.map((m, i) => ({
      key: m.month,
      label: formatMonthKey(m.month, i === 0 || m.month.endsWith('-01')),
      title: formatMonthKey(m.month, true),
      values: { in: m.in, out: m.out },
    }))}
    tooltipExtra={(d) => [{ label: 'Net', value: formatSignedCurrency(d.values.in - d.values.out) }]}
  />
);

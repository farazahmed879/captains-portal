'use client';

import React from 'react';
import { StatCard } from '../StatCard';
import { formatNumber } from '../../lib/format';
import { SponsorDetail } from './types';

interface SponsorKpisProps {
  sponsor: SponsorDetail;
  investmentCount: number;
  payoutCount: number;
}

export function SponsorKpis({ sponsor, investmentCount, payoutCount }: SponsorKpisProps) {
  const invested = sponsor.amountInvested || 0;
  const returned = sponsor.returnsPaid || 0;
  const netRetained = invested - returned;
  const retainedPct = invested > 0 ? Math.round((netRetained / invested) * 100) : 0;

  return (
    <div className="grid-3" style={{ marginBottom: '24px' }}>
      <StatCard
        variant="blue"
        title="Capital Invested"
        value={`Rs. ${formatNumber(invested)}`}
        subtitle={`${investmentCount} contribution${investmentCount === 1 ? '' : 's'}`}
      />
      <StatCard
        variant="rose"
        title="Returns Paid Out"
        value={`Rs. ${formatNumber(returned)}`}
        subtitle={`${payoutCount} payout${payoutCount === 1 ? '' : 's'}`}
      />
      <StatCard
        variant="emerald"
        title="Net Retained Funds"
        value={`Rs. ${formatNumber(netRetained)}`}
        subtitle={`${retainedPct}% Retained`}
      />
    </div>
  );
}

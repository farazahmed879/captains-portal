'use client';

import React from 'react';
import { formatDate, formatNumber } from '../../lib/format';
import { Badge } from '../ui';
import { getTournamentStatusVariant } from '../../constants/badgeVariants';
import type { TournamentTotals } from './types';

const statLabel: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: 600,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  whiteSpace: 'nowrap',
};
const statSub: React.CSSProperties = { fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' };

export interface TournamentSummaryCardProps {
  tournament: any;
  matches: any[];
  sponsors: any[];
  totals: TournamentTotals;
}

export function TournamentSummaryCard({ tournament, matches, sponsors, totals }: TournamentSummaryCardProps) {
  const {
    netRoi,
    totalReturns,
    totalPaid,
    remainingEntryFeeBalance,
    entryFee,
    totalFeesCollected,
    totalFeesPending,
    totalMatchExpenses,
    advancePayment,
    totalExtraPayments,
    totalPrizeWon,
    tournamentPrizeWon,
    matchMomPrizeWon,
    sponsorFundsReceived,
    sponsorPayouts,
  } = totals;

  return (
    <div
      className="tournament-summary"
      style={{
        background: '#ffffff',
        borderRadius: '12px',
        border: '1px solid var(--border-color)',
        marginBottom: '16px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          padding: '18px 22px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Badge variant="secondary">{tournament.format || 'Hard Ball'}</Badge>
            <Badge variant={getTournamentStatusVariant(tournament.status)}>
              {(tournament.status || 'ongoing').replace(/_/g, ' ')}
            </Badge>
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            {tournament.name}
          </h1>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {[tournament.venue, tournament.startDate ? formatDate(tournament.startDate) : null, tournament.teamId?.name]
              .filter(Boolean)
              .join('  ·  ')}
          </div>
          {tournament.notes && (
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>{tournament.notes}</div>
          )}
        </div>

        <div className="tournament-roi" style={{ textAlign: 'right' }}>
          <div style={statLabel}>Net ROI</div>
          <div
            style={{
              fontSize: '26px',
              fontWeight: 700,
              color: netRoi > 0 ? '#15803d' : netRoi < 0 ? '#dc2626' : 'var(--text-primary)',
              lineHeight: 1.2,
              marginTop: '2px',
              whiteSpace: 'nowrap',
            }}
          >
            {netRoi > 0 ? '+' : netRoi < 0 ? '−' : ''}Rs. {formatNumber(Math.abs(netRoi))}
          </div>
          <div style={statSub}>
            In Rs. {formatNumber(totalReturns)} · Out Rs. {formatNumber(totalPaid)}
          </div>
        </div>
      </div>

      <div
        className="tournament-summary-stats"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          borderTop: '1px solid var(--border-color)',
          background: '#fcfcfd',
        }}
      >
        {[
          {
            label: 'Entry fee due',
            value: remainingEntryFeeBalance > 0 ? `Rs. ${formatNumber(remainingEntryFeeBalance)}` : 'Settled',
            color: remainingEntryFeeBalance > 0 ? '#dc2626' : '#15803d',
            sub: `of Rs. ${formatNumber(entryFee)} entry fee`,
          },
          {
            label: 'Squad fees collected',
            value: `Rs. ${formatNumber(totalFeesCollected)}`,
            sub: totalFeesPending > 0 ? `Rs. ${formatNumber(totalFeesPending)} still pending` : 'Nothing pending',
            subColor: totalFeesPending > 0 ? '#dc2626' : undefined,
          },
          {
            label: 'Total paid',
            value: `Rs. ${formatNumber(totalPaid)}`,
            sub: [
              `Ground Rs. ${formatNumber(totalMatchExpenses)} · ${matches.length} match${matches.length === 1 ? '' : 'es'}`,
              advancePayment > 0 ? `Advance Rs. ${formatNumber(advancePayment)}` : null,
              totalExtraPayments > 0 ? `Extra Rs. ${formatNumber(totalExtraPayments)}` : null,
            ]
              .filter(Boolean)
              .join(' · '),
          },
          {
            label: 'Prizes won',
            value: `Rs. ${formatNumber(totalPrizeWon)}`,
            sub: `Winning Rs. ${formatNumber(tournamentPrizeWon)} · MOM Rs. ${formatNumber(matchMomPrizeWon)}`,
          },
          {
            label: 'Sponsors',
            value: `Rs. ${formatNumber(sponsorFundsReceived)}`,
            sub: `${sponsors.length} sponsor${sponsors.length === 1 ? '' : 's'} · Paid out Rs. ${formatNumber(sponsorPayouts)}`,
          },
        ].map((stat, i) => (
          <div
            key={stat.label}
            style={{
              padding: '14px 22px',
              borderLeft: i === 0 ? 'none' : '1px solid var(--border-color)',
              minWidth: 0,
            }}
          >
            <div style={statLabel}>{stat.label}</div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: stat.color || 'var(--text-primary)',
                marginTop: '4px',
                whiteSpace: 'nowrap',
              }}
            >
              {stat.value}
            </div>
            <div style={{ ...statSub, color: stat.subColor || statSub.color }}>{stat.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

import React from 'react';
import Link from 'next/link';
import { MiniStatsSkeleton } from '../ui/Skeleton';
import { SegmentedBar } from '../charts';
import { CHART_COLORS, TOURNAMENT_IN_COLORS } from '../../constants/charts';
import { formatCurrency, formatSignedCurrency } from '../../lib/format';
import { withAsUser } from '../../lib/viewAs';

export interface MiniStatsGridProps {
  stats: {
    finances?: {
      totalInvested?: number;
      totalReturns?: number;
      netProfitLoss?: number;
      collectionRate?: number;
      totalPendingDues?: number;
      totalEntryFees?: number;
      totalPrizeMoney?: number;
      tournamentPrizesWon?: number;
      matchPrizesWon?: number;
      totalPayableToOrganizers?: number;
      tournamentsWithBalance?: number;
      totalReimbursed?: number;
      reimbursedMatches?: number;
      totalSponsorInvested?: number;
      netSponsorship?: number;
      totalPlayerFeeCollected?: number;
      totalPlayerRefunds?: number;
    };
    summary?: {
      totalTournaments?: number;
    };
  } | null;
  isLoading?: boolean;
  className?: string;
  /** Super admin looking at a user's dashboard: the money pages open for that user too. */
  asUser?: string;
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0);

/**
 * The dashboard's money overview in three panels instead of a wall of cards:
 * profit & loss (money in vs out on one scale), where the money came from (one whole split into
 * parts), and what is still to collect / pay (two meters). Every figure links to its itemised page.
 */
export const MiniStatsGrid: React.FC<MiniStatsGridProps> = ({ stats, isLoading = false, className = '', asUser }) => {
  if (isLoading || !stats) {
    return <MiniStatsSkeleton className={className} />;
  }

  const f = stats.finances || {};
  const link = (path: string) => withAsUser(path, asUser);
  const moneyIn = f.totalReturns || 0;
  const moneyOut = f.totalInvested || 0;
  const net = f.netProfitLoss || 0;
  const flowMax = Math.max(moneyIn, moneyOut);

  // Money in = player fees (less refunds) + sponsorship (net) + prizes; the parts add up to Total Returns.
  const sources = [
    {
      label: 'Player fees',
      value: Math.max(0, (f.totalPlayerFeeCollected || 0) - (f.totalPlayerRefunds || 0)),
      color: TOURNAMENT_IN_COLORS.playerFees,
    },
    { label: 'Sponsorship', value: Math.max(0, f.netSponsorship || 0), color: TOURNAMENT_IN_COLORS.sponsors },
    { label: 'Tournament prizes', value: f.tournamentPrizesWon || 0, color: TOURNAMENT_IN_COLORS.tournamentPrize },
    { label: 'Match prizes', value: f.matchPrizesWon || 0, color: TOURNAMENT_IN_COLORS.matchPrizes },
  ];

  const collected = f.collectionRate || 0;
  const entryFees = f.totalEntryFees || 0;
  const payable = f.totalPayableToOrganizers || 0;
  const settledPct = pct(entryFees - Math.max(0, payable), entryFees);
  const tournamentCount = stats.summary?.totalTournaments || 0;
  const reimbursedCount = f.reimbursedMatches || 0;

  return (
    <div className={`dash-overview ${className}`.trim()}>
      {/* 1. Profit & loss: the headline figure, then money in vs out on one scale */}
      <section className="dash-panel">
        <Link href={link('/profit-loss')} className="dash-panel-head">
          <span className="dash-panel-label">Net profit / loss</span>
          <span className={`dash-hero ${net >= 0 ? 'is-up' : 'is-down'}`}>{formatSignedCurrency(net)}</span>
          <span className="dash-panel-sub">
            {net >= 0 ? 'Money in is ahead of money out' : 'Money out is ahead of money in'}
          </span>
        </Link>
        <div className="dash-flow">
          {[
            { label: 'Money in', value: moneyIn, color: CHART_COLORS.moneyIn, href: '/returns' },
            { label: 'Money out', value: moneyOut, color: CHART_COLORS.moneyOut, href: '/invested' },
          ].map((row) => (
            <Link
              key={row.label}
              href={link(row.href)}
              className="dash-flow-row"
              title={`${row.label}: ${formatCurrency(row.value)}`}
            >
              <span className="dash-flow-name">
                <span className="dash-swatch" style={{ background: row.color }} aria-hidden />
                {row.label}
              </span>
              <span className="dash-flow-value">{formatCurrency(row.value)}</span>
              <span className="dash-flow-track">
                <span className="dash-flow-bar" style={{ width: `${pct(row.value, flowMax)}%`, background: row.color }} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. Where the money came from: one whole split into parts */}
      <section className="dash-panel">
        <Link href={link('/returns')} className="dash-panel-head">
          <span className="dash-panel-label">Money in</span>
          <span className="dash-panel-value">{formatCurrency(moneyIn)}</span>
          <span className="dash-panel-sub">Where it came from</span>
        </Link>
        {moneyIn > 0 ? (
          <SegmentedBar segments={sources} />
        ) : (
          <p className="dash-panel-empty">Nothing received yet.</p>
        )}
        <div className="dash-panel-links">
          <Link href={link('/prizes')}>Prizes {formatCurrency(f.totalPrizeMoney)}</Link>
          <Link href="/sponsors">Sponsors {formatCurrency(f.totalSponsorInvested)}</Link>
        </div>
      </section>

      {/* 3. Still to collect and to pay: one meter each, against its own whole */}
      <section className="dash-panel">
        <div className="dash-panel-head is-static">
          <span className="dash-panel-label">Collections &amp; dues</span>
          <span className="dash-panel-sub">What is still open</span>
        </div>
        <div className="dash-meters">
          <div className="dash-meter" title={`${collected}% of assigned player fees collected`}>
            <div className="dash-meter-top">
              <span>Player fees collected</span>
              <strong>{collected}%</strong>
            </div>
            <span className="dash-meter-track">
              <span className="dash-meter-fill" style={{ width: `${pct(collected, 100)}%` }} />
            </span>
            <div className="dash-meter-sub">Pending {formatCurrency(f.totalPendingDues)}</div>
          </div>

          <Link href={link('/payable')} className="dash-meter is-link" title="See how the payable is worked out">
            <div className="dash-meter-top">
              <span>Entry fees settled</span>
              <strong>{Math.round(settledPct)}%</strong>
            </div>
            <span className="dash-meter-track">
              <span className="dash-meter-fill" style={{ width: `${settledPct}%` }} />
            </span>
            <div className="dash-meter-sub">
              {payable > 0 ? (
                <>
                  <strong className="dash-due">{formatCurrency(payable)}</strong> payable
                </>
              ) : payable < 0 ? (
                <>{formatCurrency(-payable)} in your favour</>
              ) : (
                'All settled'
              )}{' '}
              · of {formatCurrency(entryFees)} ({tournamentCount} {tournamentCount === 1 ? 'tournament' : 'tournaments'})
            </div>
            {(f.totalReimbursed || 0) > 0 && (
              <div className="dash-meter-sub">
                Reimbursed {formatCurrency(f.totalReimbursed)} ({reimbursedCount}{' '}
                {reimbursedCount === 1 ? 'match' : 'matches'})
              </div>
            )}
          </Link>
        </div>
      </section>
    </div>
  );
};

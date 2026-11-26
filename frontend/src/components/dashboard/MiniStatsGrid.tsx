import React from 'react';
import Link from 'next/link';
import { MiniStatsSkeleton } from '../ui/Skeleton';
import styles from './MiniStatsGrid.module.css';
import { formatNumber } from '../../lib/format';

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
    };
    summary?: {
      totalTournaments?: number;
    };
  } | null;
  isLoading?: boolean;
  className?: string;
}

export const MiniStatsGrid: React.FC<MiniStatsGridProps> = ({ stats, isLoading = false, className = '' }) => {
  if (isLoading || !stats) {
    return <MiniStatsSkeleton className={className} />;
  }

  const finances = stats?.finances;
  const netPnl = finances?.netProfitLoss || 0;
  const isProfitable = netPnl >= 0;
  const tournamentCount = stats?.summary?.totalTournaments || 0;
  const payable = finances?.totalPayableToOrganizers || 0;
  const owingCount = finances?.tournamentsWithBalance || 0;
  const reimbursedCount = finances?.reimbursedMatches || 0;
  const sponsorReceived = finances?.totalSponsorInvested || 0;
  const sponsorPaidOut = Math.max(0, sponsorReceived - (finances?.netSponsorship ?? sponsorReceived));

  return (
    <div className={`mini-stats-grid ${className}`.trim()}>
      {/* Box 1: Total Invested (opens the itemised list of payments) */}
      <Link href="/invested" className="mini-stat-card mini-stat-link" title="See every payment">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Total Invested</span>
          <span className="mini-stat-val">Rs. {formatNumber(finances?.totalInvested)}</span>
          <span className="mini-stat-sub">Match Costs + Advances + Expenses</span>
        </div>
      </Link>

      {/* Box 2: Total Returns (opens the itemised list of income) */}
      <Link href="/returns" className="mini-stat-card mini-stat-link" title="See every return">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Total Returns</span>
          <span className={`mini-stat-val ${styles.greenValue}`}>
            Rs. {formatNumber(finances?.totalReturns)}
          </span>
          <span className="mini-stat-sub">Sponsors + Prizes + Player Fees − Refunds</span>
        </div>
      </Link>

      {/* Box 3: Net Profit / Loss (opens the profit & loss ledger) */}
      <Link href="/profit-loss" className="mini-stat-card mini-stat-link" title="See profit & loss">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Net Profit / Loss</span>
          <span
            className={`mini-stat-val ${
              isProfitable ? styles.profitValue : styles.roseValue
            }`}
          >
            Rs. {formatNumber(netPnl)}
          </span>
          <span className="mini-stat-sub">
            {isProfitable ? '+ Profitable Season' : '- Net Deficit'}
          </span>
        </div>
      </Link>

      {/* Box 4: Player Fee Collection */}
      <div className="mini-stat-card">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Player Fee Collection</span>
          <span className={`mini-stat-val ${styles.neutralValue}`}>
            {finances?.collectionRate || 0}%
          </span>
          <span className="mini-stat-sub">
            Pending: Rs. {formatNumber(finances?.totalPendingDues)}
          </span>
        </div>
      </div>

      {/* Sponsorship received from all sponsors */}
      <Link href="/sponsors" className="mini-stat-card mini-stat-link" title="See all sponsors">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Total Sponsorship</span>
          <span className={`mini-stat-val ${styles.greenValue}`}>
            Rs. {formatNumber(sponsorReceived)}
          </span>
          <span className="mini-stat-sub">
            {sponsorPaidOut > 0
              ? `Paid out Rs. ${formatNumber(sponsorPaidOut)} · Net Rs. ${formatNumber(finances?.netSponsorship)}`
              : 'Received from sponsors'}
          </span>
        </div>
      </Link>

      {/* Prize money won (tournament prizes + match/MOM prizes) */}
      <Link href="/prizes" className="mini-stat-card mini-stat-link" title="See prizes by tournament">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Winning Prizes</span>
          <span className={`mini-stat-val ${styles.greenValue}`}>
            Rs. {formatNumber(finances?.totalPrizeMoney)}
          </span>
          <span className="mini-stat-sub">
            Tournaments Rs. {formatNumber(finances?.tournamentPrizesWon)} · Matches Rs.{' '}
            {formatNumber(finances?.matchPrizesWon)}
          </span>
        </div>
      </Link>

      {/* Tournament entry fees (the contract totals; payments are the advances/match costs) */}
      <Link href="/tournaments" className="mini-stat-card mini-stat-link" title="See all tournaments">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Tournament Entry Fees</span>
          <span className={`mini-stat-val ${styles.neutralValue}`}>
            Rs. {formatNumber(finances?.totalEntryFees)}
          </span>
          <span className="mini-stat-sub">
            {tournamentCount} {tournamentCount === 1 ? 'tournament' : 'tournaments'}
          </span>
        </div>
      </Link>

      {/* Reimbursed: match costs deducted from tournament entry fees */}
      <Link href="/matches" className="mini-stat-card mini-stat-link" title="Filter matches by Reimbursed">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Reimbursed</span>
          <span className={`mini-stat-val ${styles.neutralValue}`}>
            Rs. {formatNumber(finances?.totalReimbursed)}
          </span>
          <span className="mini-stat-sub">
            {reimbursedCount} {reimbursedCount === 1 ? 'match' : 'matches'} · deducted from entry fees
          </span>
        </div>
      </Link>

      {/* Still payable to organizers (entry fees not yet covered by payments, reimbursements and prizes) */}
      <Link href="/payable" className="mini-stat-card mini-stat-link" title="See how the payable is worked out">
        <div className="mini-stat-info">
          <span className="mini-stat-label">Payable to Organizers</span>
          <span
            className={`mini-stat-val ${
              payable > 0 ? styles.roseValue : payable < 0 ? styles.greenValue : styles.neutralValue
            }`}
          >
            Rs. {formatNumber(Math.abs(payable))}
          </span>
          <span className="mini-stat-sub">
            {payable > 0
              ? `Net of surpluses · due in ${owingCount} ${owingCount === 1 ? 'tournament' : 'tournaments'}`
              : payable < 0
              ? 'In your favour (payments exceed entry fees)'
              : 'All entry fees settled'}
          </span>
        </div>
      </Link>
    </div>
  );
};

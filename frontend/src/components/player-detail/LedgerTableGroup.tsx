'use client';

import React from 'react';
import Link from 'next/link';
import { formatNumber } from '../../lib/format';
import { DataTable } from '../ui';
import { getPlayerMatchFeeColumns } from '../../columns/playerDetailColumns';
import { LedgerTableGroupHeader } from './LedgerTableGroupHeader';
import type { LedgerRowActions, TournamentGroup } from './types';

export interface LedgerTableGroupProps extends LedgerRowActions {
  grp: TournamentGroup;
  isCollapsed: boolean;
  toggleGroup: (id: string) => void;
  playerName: string;
}

/** Table Mode: one collapsible tournament box with a matches DataTable. */
export function LedgerTableGroup({
  grp,
  isCollapsed,
  toggleGroup,
  playerName,
  canManage,
  momAwards,
  handleQuickMarkPaid,
  setEditingPayment,
  handleClearGroupPendingDues,
}: LedgerTableGroupProps) {
  return (
    <div
      className="compact-ledger-card"
      style={{
        border: grp.pendingDue > 0 ? '1px solid #e2e8f0' : '1px solid var(--border-color)',
        borderRadius: '12px',
        boxShadow: '0 2px 5px rgba(15, 23, 42, 0.04)',
        overflow: 'hidden',
      }}
    >
      {/* Tournament Box Header */}
      <LedgerTableGroupHeader
        grp={grp}
        isCollapsed={isCollapsed}
        canManage={canManage}
        toggleGroup={toggleGroup}
        handleClearGroupPendingDues={handleClearGroupPendingDues}
      />

      {/* Tournament Financial Highlights Bar when expanded */}
      {!isCollapsed && !grp.isFriendly && grp.tourneyFinancials && (
        <div
          style={{
            padding: '9px 18px',
            background: '#f8fafc',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            fontSize: '11.5px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              <strong>Total Invested:</strong> Rs. {formatNumber(grp.tourneyFinancials.totalInvested)}{' '}
              <span style={{ color: '#94a3b8', fontSize: '10.5px' }}>
                (Entry: Rs. {formatNumber(grp.tourneyFinancials.entryFee)} + Expenses: Rs. {formatNumber(grp.tourneyFinancials.tournamentExpenses + grp.tourneyFinancials.matchExpenses)})
              </span>
            </span>
          </div>

          <Link
            href={`/tournaments/${grp.id}`}
            style={{
              fontSize: '11px',
              color: 'var(--accent-blue)',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              textDecoration: 'none',
            }}
          >
            <span>Full Tournament ROI Ledger</span>
          </Link>
        </div>
      )}

      {/* Box Body (Matches DataTable) */}
      {!isCollapsed && (
        <div className="compact-table-container">
          <DataTable
            data={grp.matches}
            keyExtractor={(rec: any) => rec._id}
            className="compact-table"
            rowClassName={(rec: any) => {
              const due = (rec.feeAssigned || 0) - (rec.feePaid || 0);
              return due > 0 ? 'row-pending-due' : '';
            }}
            emptyMessage="No matches recorded for this tournament."
            columns={getPlayerMatchFeeColumns({ momAwards, handleQuickMarkPaid, setEditingPayment }).filter(
              (c) => canManage || c.header !== 'Actions'
            )}
          />
        </div>
      )}

      {/* Tournament Return Note if any returns linked to this tournament */}
      {grp.returns.length > 0 && !isCollapsed && (
        <div
          style={{
            padding: '8px 16px',
            background: '#f1f5f9',
            borderTop: '1px solid #94a3b8',
            fontSize: '11.5px',
            color: '#334155',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>
            <strong>Tournament Payouts & Returns:</strong> Rs. {formatNumber(grp.totalReturned)} returned/distributed to {playerName} for this tournament.
          </span>
          <span style={{ fontSize: '11px', color: '#334155' }}>
            {grp.returns.length} {grp.returns.length === 1 ? 'record' : 'records'}
          </span>
        </div>
      )}
    </div>
  );
}

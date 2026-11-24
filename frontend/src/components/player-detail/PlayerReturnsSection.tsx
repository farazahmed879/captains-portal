'use client';

import React from 'react';
import { Button, DataTable } from '../ui';
import { getPlayerReturnColumns } from '../../columns/playerDetailColumns';

export interface PlayerReturnsSectionProps {
  playerName: string;
  playerReturns: any[];
  canManage: boolean;
  onIssueReturn: () => void;
  handleDeleteReturn: (returnId: string, amount?: number) => void;
}

/** Returns & Refunds History Section */
export function PlayerReturnsSection({
  playerName,
  playerReturns,
  canManage,
  onIssueReturn,
  handleDeleteReturn,
}: PlayerReturnsSectionProps) {
  return (
    <div className="compact-ledger-card" style={{ marginTop: '16px' }}>
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Returns, Refunds & Payouts
          </h2>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Track fee refunds, prize money shares, and sponsor funds distributed back to {playerName}
          </div>
        </div>

        {canManage && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onIssueReturn}
            style={{ fontWeight: 700, background: '#e2e8f0', borderColor: '#94a3b8', color: '#334155' }}
          >
            Issue Return / Refund
          </Button>
        )}
      </div>

      <div style={{ padding: '0' }}>
        <DataTable
          data={playerReturns}
          keyExtractor={(ret: any) => ret._id}
          emptyMessage="No return or payout records for this player yet."
          columns={getPlayerReturnColumns({ handleDeleteReturn }).filter((c) => canManage || c.header !== 'Action')}
        />
      </div>
    </div>
  );
}

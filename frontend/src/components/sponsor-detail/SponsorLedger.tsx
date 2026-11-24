'use client';

import React from 'react';
import { SponsorTransaction } from '../../types';
import { Button, Card, DataTable } from '../ui';
import { SponsorTxType } from '../SponsorTransactionModal';
import { LedgerRow } from './types';

interface SponsorLedgerProps {
  txCount: number;
  ledgerRows: LedgerRow[];
  columns: any;
  onOpenTxModal: (type: SponsorTxType) => void;
}

export function SponsorLedger({ txCount, ledgerRows, columns, onOpenTxModal }: SponsorLedgerProps) {
  return (
    <Card style={{ marginBottom: '24px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <h3
          style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          Sponsor Ledger
          <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-muted)' }}>
            ({txCount} transaction{txCount === 1 ? '' : 's'})
          </span>
        </h3>
        <div className="action-group">
          <Button variant="success" size="sm" onClick={() => onOpenTxModal('investment')}>
            Add Funds
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onOpenTxModal('payout')}
          >
            Payout
          </Button>
        </div>
      </div>

      <DataTable<SponsorTransaction>
        data={ledgerRows}
        keyExtractor={(t: any) => t._id}
        emptyMessage="No transactions yet. Click “Add Funds” to record the first investment."
        columns={columns}
      />
    </Card>
  );
}

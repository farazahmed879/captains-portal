'use client';

import React from 'react';
import { formatNumber } from '../../lib/format';
import { Button, DataTable } from '../ui';
import { getTournamentExtraPaymentColumns } from '../../columns/tournamentDetailColumns';

export interface TournamentExtraPaymentsTabProps {
  expenses: any[];
  totalExtraPayments: number;
  onAddExtraPayment: () => void;
  handleDeleteExtraPayment: (expenseId: string, title: string) => void | Promise<void>;
}

export function TournamentExtraPaymentsTab({
  expenses,
  totalExtraPayments,
  onAddExtraPayment,
  handleDeleteExtraPayment,
}: TournamentExtraPaymentsTabProps) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Additional payments made for this tournament (outside per-match ground costs) • Total Extra Paid:{' '}
          <strong style={{ color: 'var(--accent-rose)' }}>Rs. {formatNumber(totalExtraPayments)}</strong>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={onAddExtraPayment}
        >
          + Add Extra Payment
        </Button>
      </div>
      <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', background: '#ffffff' }}>
        <DataTable
          className="compact-table"
          data={expenses}
          keyExtractor={(e: any) => e._id}
          emptyMessage="No extra payments recorded for this tournament. Click '+ Add Extra Payment' to add one."
          columns={getTournamentExtraPaymentColumns({ handleDeleteExtraPayment })}
        />
      </div>
    </div>
  );
}

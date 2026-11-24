'use client';

import React from 'react';
import { DataTable } from '../ui';
import { getTournamentMatchColumns } from '../../columns/tournamentDetailColumns';

export interface TournamentMatchesTabProps {
  matches: any[];
  handleOpenMatchExpense: (m: any) => void;
  handleOpenMatchFees: (m: any) => void;
}

export function TournamentMatchesTab({ matches, handleOpenMatchExpense, handleOpenMatchFees }: TournamentMatchesTabProps) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ maxHeight: '440px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px', background: '#ffffff' }}>
        <DataTable
          className="compact-table"
          data={matches}
          keyExtractor={(m: any) => m._id}
          emptyMessage="No matches recorded yet for this tournament. Click '+ Add Match to Tournament' to schedule one."
          columns={getTournamentMatchColumns({ handleOpenMatchExpense, handleOpenMatchFees })}
        />
      </div>
    </div>
  );
}

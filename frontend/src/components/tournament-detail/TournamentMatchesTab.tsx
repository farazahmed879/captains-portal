'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { DataTable } from '../ui';
import { getTournamentMatchColumns } from '../../columns/tournamentDetailColumns';

export interface TournamentMatchesTabProps {
  matches: any[];
  handleOpenMatchExpense: (m: any) => void;
  handleOpenMatchFees: (m: any) => void;
  handleEditMatch: (m: any) => void;
}

export function TournamentMatchesTab({ matches, handleOpenMatchExpense, handleOpenMatchFees, handleEditMatch }: TournamentMatchesTabProps) {
  const router = useRouter();
  return (
    <div style={{ marginBottom: '20px' }}>
      {/* The rows scroll inside this box while the column headings stay at its top. */}
      <div className="sticky-head-scroll" style={{ maxHeight: '440px', border: '1px solid var(--border-color)', borderRadius: '8px', background: '#ffffff' }}>
        <DataTable
          className="compact-table"
          data={matches}
          keyExtractor={(m: any) => m._id}
          emptyMessage="No matches recorded yet for this tournament. Click '+ Add Match to Tournament' to schedule one."
          columns={getTournamentMatchColumns({ handleOpenMatchExpense, handleOpenMatchFees, handleEditMatch })}
          onRowClick={(m: any) => router.push(`/matches/${m._id}`)}
        />
      </div>
    </div>
  );
}

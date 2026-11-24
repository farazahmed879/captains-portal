'use client';

import React from 'react';
import { Card, DataTable } from '../ui';
import { getTeamTournamentColumns } from '../../columns/teamDetailColumns';

interface TeamTournamentsSectionProps {
  tournaments: any[];
}

/** TAB 3: TOURNAMENTS */
export function TeamTournamentsSection({ tournaments }: TeamTournamentsSectionProps) {
  return (
    <Card>
      <h3
        style={{
          fontSize: '16px',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        Tournaments Participated ({tournaments.length})
      </h3>

      <DataTable
        data={tournaments}
        keyExtractor={(t: any) => t._id}
        emptyMessage="No tournaments linked to this team yet."
        columns={getTeamTournamentColumns()}
      />
    </Card>
  );
}

'use client';

import React from 'react';
import { Card, DataTable } from '../ui';
import { getTeamMatchColumns } from '../../columns/teamDetailColumns';

interface TeamMatchesSectionProps {
  matches: any[];
}

/** TAB 2: MATCH LOG */
export function TeamMatchesSection({ matches }: TeamMatchesSectionProps) {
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
        Matches Played ({matches.length})
      </h3>

      <DataTable
        data={matches}
        keyExtractor={(m: any) => m._id}
        emptyMessage="No matches recorded for this team yet."
        columns={getTeamMatchColumns()}
      />
    </Card>
  );
}

'use client';

import React from 'react';
import { Button, Card, DataTable } from '../ui';
import { getTeamSquadColumns } from '../../columns/teamDetailColumns';
import { RemovePlayerHandler } from './types';

interface TeamSquadSectionProps {
  players: any[];
  onAddPlayers: () => void;
  handleRemovePlayerFromTeam: RemovePlayerHandler;
}

/** TAB 1: SQUAD ROSTER */
export function TeamSquadSection({ players, onAddPlayers, handleRemovePlayerFromTeam }: TeamSquadSectionProps) {
  return (
    <Card>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h3
          style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          Registered Squad Members ({players.length})
        </h3>
        <Button
          variant="primary"
          size="sm"
          onClick={onAddPlayers}
        >
          Add Players
        </Button>
      </div>

      <DataTable
        data={players}
        keyExtractor={(p: any) => p._id}
        emptyMessage="No players assigned to this team roster yet. Click '+ Add Players' to build your squad."
        columns={getTeamSquadColumns({ handleRemovePlayerFromTeam })}
      />
    </Card>
  );
}

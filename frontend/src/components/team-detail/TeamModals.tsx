'use client';

import React from 'react';
import { EditTeamModal } from '../EditTeamModal';
import { ManageTeamPlayersModal } from '../ManageTeamPlayersModal';

interface TeamModalsProps {
  team: any;
  players: any[];
  isEditOpen: boolean;
  onCloseEdit: () => void;
  isAddPlayersOpen: boolean;
  onCloseAddPlayers: () => void;
  onSuccess: () => void;
}

export function TeamModals({
  team,
  players,
  isEditOpen,
  onCloseEdit,
  isAddPlayersOpen,
  onCloseAddPlayers,
  onSuccess,
}: TeamModalsProps) {
  return (
    <>
      {/* Edit Team Modal */}
      <EditTeamModal
        isOpen={isEditOpen}
        onClose={onCloseEdit}
        team={team}
        onSuccess={onSuccess}
      />

      {/* Add / Manage Team Players Modal */}
      <ManageTeamPlayersModal
        isOpen={isAddPlayersOpen}
        onClose={onCloseAddPlayers}
        team={team}
        existingSquadIds={players.map((p: any) => p._id)}
        onSuccess={onSuccess}
      />
    </>
  );
}

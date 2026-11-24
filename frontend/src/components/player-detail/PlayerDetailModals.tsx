'use client';

import React from 'react';
import { PlayerReturnModal } from '../PlayerReturnModal';
import { EditPlayerModal } from '../EditPlayerModal';
import { EditPaymentModal } from '../EditPaymentModal';
import type { TournamentOption } from './types';

export interface PlayerDetailModalsProps {
  player: any;
  isEditOpen: boolean;
  onCloseEdit: () => void;
  editingPayment: any;
  onCloseEditPayment: () => void;
  isReturnOpen: boolean;
  onCloseReturn: () => void;
  totalAssigned: number;
  totalPaid: number;
  totalReturned: number;
  pendingDue: number;
  availableTournaments: TournamentOption[];
  onSuccess: () => void;
}

/** Edit profile, edit payment and return/payout modals. */
export function PlayerDetailModals({
  player,
  isEditOpen,
  onCloseEdit,
  editingPayment,
  onCloseEditPayment,
  isReturnOpen,
  onCloseReturn,
  totalAssigned,
  totalPaid,
  totalReturned,
  pendingDue,
  availableTournaments,
  onSuccess,
}: PlayerDetailModalsProps) {
  return (
    <>
      {/* Edit Player Profile Modal */}
      <EditPlayerModal
        isOpen={isEditOpen}
        onClose={onCloseEdit}
        player={player}
        onSuccess={onSuccess}
      />

      {/* Edit Payment Modal */}
      <EditPaymentModal
        payment={editingPayment}
        onClose={onCloseEditPayment}
        onSuccess={onSuccess}
      />

      {/* Return/Payout Modal */}
      <PlayerReturnModal
        isOpen={isReturnOpen}
        onClose={onCloseReturn}
        player={{
          ...player,
          totalFeeAssigned: totalAssigned,
          totalFeePaid: totalPaid,
          totalReturned,
          pendingDue,
        }}
        tournaments={availableTournaments.map((t) => ({ _id: t.id, name: t.name }))}
        onSuccess={onSuccess}
      />
    </>
  );
}

'use client';

import React from 'react';
import { EditMatchModal } from '../EditMatchModal';
import { MatchExpenseModal } from '../MatchExpenseModal';
import { EditMomModal } from '../EditMomModal';
import { EditPaymentModal } from '../EditPaymentModal';
import { NotifySquadModal } from '../NotifySquadModal';
import type { MatchData, MatchPayment, MatchPlayer } from './types';

export interface MatchModalsProps {
  matchData: MatchData;
  payments: MatchPayment[];
  players: MatchPlayer[];
  onSuccess: () => void;
  isNotifyOpen: boolean;
  onCloseNotify: () => void;
  isExpenseOpen: boolean;
  onCloseExpense: () => void;
  isMomOpen: boolean;
  onCloseMom: () => void;
  isEditOpen: boolean;
  onCloseEdit: () => void;
  editingPayment: MatchPayment | null;
  onClosePayment: () => void;
}

export function MatchModals({
  matchData,
  payments,
  players,
  onSuccess,
  isNotifyOpen,
  onCloseNotify,
  isExpenseOpen,
  onCloseExpense,
  isMomOpen,
  onCloseMom,
  isEditOpen,
  onCloseEdit,
  editingPayment,
  onClosePayment,
}: MatchModalsProps) {
  return (
    <>
      {/* Fee reminder / message to the squad */}
      <NotifySquadModal
        isOpen={isNotifyOpen}
        onClose={onCloseNotify}
        match={matchData}
        payments={payments}
      />

      {/* Match Fee & Ground Expenses Modal */}
      <MatchExpenseModal
        isOpen={isExpenseOpen}
        onClose={onCloseExpense}
        match={matchData}
        onSuccess={onSuccess}
      />

      {/* Edit Man of the Match Modal */}
      <EditMomModal
        isOpen={isMomOpen}
        onClose={onCloseMom}
        match={matchData}
        players={players}
        onSuccess={onSuccess}
      />

      {/* Edit Match Modal */}
      <EditMatchModal
        isOpen={isEditOpen}
        onClose={onCloseEdit}
        match={matchData}
        onSuccess={onSuccess}
      />

      {/* Edit Payment Modal */}
      <EditPaymentModal
        payment={editingPayment}
        onClose={onClosePayment}
        onSuccess={onSuccess}
      />
    </>
  );
}

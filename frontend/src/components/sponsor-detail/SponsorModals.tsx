'use client';

import React from 'react';
import { SponsorTransactionModal } from '../SponsorTransactionModal';
import { EditSponsorModal } from '../EditSponsorModal';
import { SponsorDetail, TxModalState } from './types';

interface SponsorModalsProps {
  sponsor: SponsorDetail;
  tournaments: any[];
  isEditOpen: boolean;
  onCloseEdit: () => void;
  onEditSuccess: () => void;
  txModal: TxModalState;
  onCloseTx: () => void;
  onTxSaved: (s: any) => void;
}

export function SponsorModals({
  sponsor,
  tournaments,
  isEditOpen,
  onCloseEdit,
  onEditSuccess,
  txModal,
  onCloseTx,
  onTxSaved,
}: SponsorModalsProps) {
  return (
    <>
      {/* Edit Sponsor Modal */}
      <EditSponsorModal
        isOpen={isEditOpen}
        onClose={onCloseEdit}
        sponsor={sponsor}
        onSuccess={onEditSuccess}
      />

      {/* Ledger Transaction Modal (Add Funds / Payout / Edit) */}
      <SponsorTransactionModal
        isOpen={txModal.open}
        onClose={onCloseTx}
        sponsor={sponsor}
        defaultType={txModal.type}
        transaction={txModal.tx}
        tournaments={tournaments}
        onSaved={onTxSaved}
      />
    </>
  );
}

'use client';

import React from 'react';
import { Button } from '../ui';
import { DetailNav } from '../DetailNav';
import type { MatchPayment } from './types';

export interface MatchActionBarProps {
  payments: MatchPayment[];
  onNotify: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function MatchActionBar({ payments, onNotify, onEdit, onDelete }: MatchActionBarProps) {
  return (
    <DetailNav back={{ href: "/matches", label: "Back to All Matches" }}>
      <Button
        variant="secondary"
        size="sm"
        onClick={onNotify}
        disabled={payments.length === 0}
        title={payments.length === 0 ? 'Add players to the squad first' : 'Fee reminder or a message to the squad'}
      >
        Notify players
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={onEdit}
      >
        Edit Match
      </Button>
      <Button
        variant="danger"
        size="sm"
        onClick={onDelete}
      >
        Delete
      </Button>
    </DetailNav>
  );
}

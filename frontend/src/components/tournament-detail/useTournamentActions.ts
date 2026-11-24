'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import { fetchApi } from '../../lib/api';
import { confirmDelete, showToast } from '../../lib/alerts';
import type { TournamentDetailResponse } from './types';

type Setter<T> = React.Dispatch<React.SetStateAction<T>>;

export interface UseTournamentActionsArgs {
  id: string;
  data: TournamentDetailResponse | undefined;
  selectedMatchForFees: any;
  setSelectedMatchForFees: Setter<any>;
  setMatchPayments: Setter<any[]>;
  setShowAddPlayerPayment: Setter<boolean>;
  setIsFeesModalOpen: Setter<boolean>;
  setSelectedMatchForExpense: Setter<any>;
  setIsExpenseModalOpen: Setter<boolean>;
}

/** API-calling handlers for the tournament detail page. */
export function useTournamentActions({
  id,
  data,
  selectedMatchForFees,
  setSelectedMatchForFees,
  setMatchPayments,
  setShowAddPlayerPayment,
  setIsFeesModalOpen,
  setSelectedMatchForExpense,
  setIsExpenseModalOpen,
}: UseTournamentActionsArgs) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleOpenMatchFees = (m: any) => {
    setSelectedMatchForFees(m);
    setShowAddPlayerPayment(false);
    fetchApi<{ success: boolean; match: any; payments: any[] }>(`/matches/${m._id}`)
      .then((res) => {
        if (res.success) {
          setSelectedMatchForFees(res.match);
          setMatchPayments(res.payments || []);
          setIsFeesModalOpen(true);
        }
      })
      .catch(() => {
        setMatchPayments(m.payments || []);
        setIsFeesModalOpen(true);
      });
  };

  const handleOpenMatchExpense = (m: any) => {
    setSelectedMatchForExpense(m);
    setIsExpenseModalOpen(true);
  };

  const handleMarkAllPaid = async (matchId: string) => {
    try {
      const res = await fetchApi<{ success: boolean; message?: string }>(
        `/payments/matches/${matchId}/mark-all-paid`,
        { method: 'PUT' }
      );
      if (res.success) {
        showToast.success('All squad match fees marked as paid!');
        invalidateData();
        if (selectedMatchForFees?._id === matchId) {
          handleOpenMatchFees({ _id: matchId });
        }
      }
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to mark squad fees as paid.');
    }
  };

  const handleQuickMarkPaymentPaid = async (paymentId: string, feeAssigned: number) => {
    try {
      const res = await fetchApi<{ success: boolean }>(`/payments/${paymentId}`, {
        method: 'PUT',
        body: JSON.stringify({
          feePaid: feeAssigned,
          paymentStatus: 'paid',
          paymentDate: new Date().toISOString(),
          paymentMethod: 'cash',
        }),
      });
      if (res.success) {
        showToast.success('Player payment marked as paid!');
        invalidateData();
        if (selectedMatchForFees?._id) {
          handleOpenMatchFees({ _id: selectedMatchForFees._id });
        }
      }
    } catch (err) {
      showToast.error('Failed to update payment.');
    }
  };

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.tournament(id) });
    queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const invalidateSponsors = () => {
    invalidateData();
    queryClient.invalidateQueries({ queryKey: queryKeys.sponsors() });
  };

  const handleDeleteExtraPayment = async (expenseId: string, title: string) => {
    const confirmed = await confirmDelete(`extra payment "${title}"`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/expenses/${expenseId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        showToast.success('Extra payment removed.');
        invalidateData();
      }
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to delete extra payment.');
    }
  };

  const handleDelete = async () => {
    const confirmed = await confirmDelete(`tournament "${data?.tournament?.name}"`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/tournaments/${id}`, { method: 'DELETE' });
      if (res.success) {
        showToast.success(`Tournament "${data?.tournament?.name}" deleted.`);
        router.push('/tournaments');
      }
    } catch (err) {
      showToast.error('Failed to delete tournament.');
    }
  };

  return {
    handleOpenMatchFees,
    handleOpenMatchExpense,
    handleMarkAllPaid,
    handleQuickMarkPaymentPaid,
    invalidateData,
    invalidateSponsors,
    handleDeleteExtraPayment,
    handleDelete,
  };
}

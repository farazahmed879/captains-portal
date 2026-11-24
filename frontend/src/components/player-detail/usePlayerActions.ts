'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import { fetchApi } from '../../lib/api';
import { formatNumber } from '../../lib/format';
import { confirmDelete, confirmDuesClear, showToast } from '../../lib/alerts';
import type { TournamentGroup } from './types';

interface UsePlayerActionsArgs {
  id: string;
  player: any;
  matchHistory: any[];
  pendingDue: number;
}

/** Mutating handlers for the player detail page (delete, mark paid, clear dues, delete return). */
export function usePlayerActions({ id, player, matchHistory, pendingDue }: UsePlayerActionsArgs) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const invalidatePlayerData = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.player(id) });
    queryClient.invalidateQueries({ queryKey: ['players'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: queryKeys.playerReturns(id) });
  };

  const handleDeletePlayer = async () => {
    const confirmed = await confirmDelete(`player "${player?.name}"`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/players/${id}`, { method: 'DELETE' });
      if (res.success) {
        showToast.success(`Player "${player?.name}" deactivated.`);
        router.push('/players');
      }
    } catch (err) {
      showToast.error('Failed to deactivate player.');
    }
  };

  const handleQuickMarkPaid = async (paymentId: string, fullFee: number) => {
    try {
      const res = await fetchApi<{ success: boolean }>(`/payments/${paymentId}`, {
        method: 'PUT',
        body: JSON.stringify({
          feePaid: fullFee,
          paymentMethod: 'cash',
          paymentDate: new Date().toISOString(),
        }),
      });
      if (res.success) {
        showToast.success('Match fee marked as paid!');
        invalidatePlayerData();
      }
    } catch (err) {
      showToast.error('Failed to update match fee payment.');
    }
  };

  const handleClearAllPendingDues = async () => {
    const pendingList = matchHistory.filter((p: any) => p.paymentStatus !== 'paid');
    if (pendingList.length === 0) return;
    const confirmed = await confirmDuesClear(pendingList.length, formatNumber(pendingDue), player.name);
    if (!confirmed) return;
    try {
      const updates = pendingList.map((p: any) => ({
        id: p._id,
        feePaid: p.feeAssigned,
        paymentMethod: 'cash',
        paymentDate: new Date().toISOString(),
      }));
      const res = await fetchApi<{ success: boolean }>('/payments/bulk', {
        method: 'PUT',
        body: JSON.stringify({ updates }),
      });
      if (res.success) {
        showToast.success(`All ${pendingList.length} pending dues cleared for ${player.name}!`);
        invalidatePlayerData();
      }
    } catch (err) {
      showToast.error('Failed to clear pending dues.');
    }
  };

  const handleDeleteReturn = async (returnId: string, amount?: number) => {
    const label = amount ? `return record of Rs. ${formatNumber(amount)}` : 'return record';
    const confirmed = await confirmDelete(label, 'Are you sure you want to delete this payout/return record?');
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/player-returns/${returnId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        showToast.success('Return record deleted.');
        invalidatePlayerData();
      }
    } catch (err) {
      showToast.error('Failed to delete return record.');
    }
  };

  // Handle clearing all dues for a single tournament group
  const handleClearGroupPendingDues = async (grp: TournamentGroup) => {
    const pendingList = grp.matches.filter((p: any) => p.paymentStatus !== 'paid');
    if (pendingList.length === 0) return;
    const confirmed = await confirmDuesClear(pendingList.length, formatNumber(grp.pendingDue), grp.name);
    if (!confirmed) return;
    try {
      const updates = pendingList.map((p: any) => ({
        id: p._id,
        feePaid: p.feeAssigned,
        paymentMethod: 'cash',
        paymentDate: new Date().toISOString(),
      }));
      const res = await fetchApi<{ success: boolean }>('/payments/bulk', {
        method: 'PUT',
        body: JSON.stringify({ updates }),
      });
      if (res.success) {
        showToast.success(`Dues cleared for ${grp.name}!`);
        invalidatePlayerData();
      }
    } catch (err) {
      showToast.error('Failed to clear tournament dues.');
    }
  };

  return {
    invalidatePlayerData,
    handleDeletePlayer,
    handleQuickMarkPaid,
    handleClearAllPendingDues,
    handleDeleteReturn,
    handleClearGroupPendingDues,
  };
}

'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { Header } from '../../../components/Header';
import { fetchApi } from '../../../lib/api';
import { confirmDelete, showToast } from '../../../lib/alerts';
import { DetailPageSkeleton } from '../../../components/ui/Skeleton';
import { SquadFeesModal } from '../../../components/SquadFeesModal';
import { MatchActionBar, MatchHeroCard, MatchModals } from '../../../components/match-detail';

export default function MatchDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const queryClient = useQueryClient();

  const [showAddPlayerPayment, setShowAddPlayerPayment] = useState<boolean>(false);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [isExpenseOpen, setIsExpenseOpen] = useState<boolean>(false);
  const [isMomOpen, setIsMomOpen] = useState<boolean>(false);
  const [editingPayment, setEditingPayment] = useState<any>(null);
  const [isNotifyOpen, setIsNotifyOpen] = useState<boolean>(false);

  // React Queries
  const matchQuery = useQuery({
    queryKey: queryKeys.match(id),
    queryFn: () => fetchApi<{ success: boolean; match: any; payments: any[] }>(`/matches/${id}`),
    enabled: !!id,
  });

  const playersQuery = useQuery({
    queryKey: queryKeys.players(),
    queryFn: () => fetchApi<{ success: boolean; players: any[] }>('/players'),
  });

  const matchData = matchQuery.data?.match;
  const payments = matchQuery.data?.payments || [];
  const players = playersQuery.data?.players || [];
  const loading = matchQuery.isLoading;

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.match(id) });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
    queryClient.invalidateQueries({ queryKey: ['players'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const handleDeleteMatch = async () => {
    const confirmed = await confirmDelete(`match vs "${matchData?.opponentTeam}"`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/matches/${id}`, { method: 'DELETE' });
      if (res.success) {
        showToast.success(`Match vs "${matchData?.opponentTeam}" deleted.`);
        router.push('/matches');
      }
    } catch (err) {
      showToast.error('Failed to delete match.');
    }
  };

  const handleQuickMarkPaid = async (payment: any) => {
    try {
      const res = await fetchApi<{ success: boolean }>(`/payments/${payment._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          feePaid: payment.feeAssigned,
          paymentMethod: 'cash',
          paymentDate: new Date().toISOString(),
        }),
      });
      if (res.success) {
        showToast.success('Player payment marked as paid!');
        invalidateData();
      }
    } catch (err) {
      showToast.error('Failed to update payment.');
    }
  };

  const handleDeletePayment = async (paymentId: string, playerName?: string) => {
    const confirmed = await confirmDelete(playerName ? `squad payment for "${playerName}"` : 'player payment record from match');
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/payments/${paymentId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        showToast.success('Player payment removed from match.');
        invalidateData();
      }
    } catch (err) {
      showToast.error('Failed to remove player payment.');
    }
  };

  if (loading) {
    return (
      <div>
        <Header title="Match Details" subtitle="Match scorecard, itemized ground expenses & squad collection ledger" />
        <div className="content-body"><DetailPageSkeleton /></div>
      </div>
    );
  }

  if (!matchData) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--accent-rose)' }}>
        Match not found. <Link href="/matches">Back to Matches</Link>
      </div>
    );
  }

  return (
    <>
      <Header
        title={`Match vs ${matchData.opponentTeam}`}
        subtitle="Match scorecard, itemized ground expenses & squad collection ledger"
      />

      <div className="content-body">
        <MatchActionBar
          payments={payments}
          onNotify={() => setIsNotifyOpen(true)}
          onEdit={() => setIsEditOpen(true)}
          onDelete={handleDeleteMatch}
        />

        {/* Hero Card */}
        <MatchHeroCard matchData={matchData} onEditMom={() => setIsMomOpen(true)} />

        {/* Unified 2-Column Squad Payment Ledger & Stats */}
        <SquadFeesModal
          inline
          match={matchData}
          initialPayments={payments}
          players={players}
          onSuccess={invalidateData}
          onEditExpenses={() => setIsExpenseOpen(true)}
        />
      </div>

      <MatchModals
        matchData={matchData}
        payments={payments}
        players={players}
        onSuccess={invalidateData}
        isNotifyOpen={isNotifyOpen}
        onCloseNotify={() => setIsNotifyOpen(false)}
        isExpenseOpen={isExpenseOpen}
        onCloseExpense={() => setIsExpenseOpen(false)}
        isMomOpen={isMomOpen}
        onCloseMom={() => setIsMomOpen(false)}
        isEditOpen={isEditOpen}
        onCloseEdit={() => setIsEditOpen(false)}
        editingPayment={editingPayment}
        onClosePayment={() => setEditingPayment(null)}
      />
    </>
  );
}

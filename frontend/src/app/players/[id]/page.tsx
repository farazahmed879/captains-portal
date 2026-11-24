'use client';

import React, { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { Header } from '../../../components/Header';
import { fetchApi } from '../../../lib/api';
import { Button } from '../../../components/ui';
import { DetailPageSkeleton } from '../../../components/ui/Skeleton';

import { DetailNav } from '../../../components/DetailNav';
import { PlayerCharts } from '../../../components/detail-charts';
import { useAuth } from '../../../lib/auth';
import { isStaffRole } from '../../../constants';
import { PlayerLoginCard } from '../../../components/PlayerLoginCard';
import {
  PlayerProfileCard,
  TournamentLedgerSection,
  PlayerReturnsSection,
  PlayerDetailModals,
  usePlayerLedger,
  usePlayerActions,
} from '../../../components/player-detail';

export default function PlayerProfilePage() {
  const params = useParams();
  const id = params?.id as string;
  // Staff manage the ledger; a player signed in to their own account only reads it.
  const { user } = useAuth();
  const canManage = isStaffRole(user?.role);

  // Modals state
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [editingPayment, setEditingPayment] = useState<any>(null);
  const [isReturnOpen, setIsReturnOpen] = useState<boolean>(false);

  // React Queries
  const playerQuery = useQuery({
    queryKey: queryKeys.player(id),
    queryFn: () => fetchApi<{ success: boolean; player: any; ledger: any }>(`/players/${id}`),
    enabled: !!id,
  });

  const tourneysQuery = useQuery({
    queryKey: queryKeys.tournaments(),
    queryFn: () => fetchApi<{ success: boolean; tournaments: any[] }>('/tournaments'),
    enabled: canManage, // only the staff-only Return dialog needs it
  });

  const data = playerQuery.data;
  const loading = playerQuery.isLoading;

  const tournamentsMap = useMemo<Record<string, any>>(() => {
    const map: Record<string, any> = {};
    if (tourneysQuery.data?.tournaments) {
      tourneysQuery.data.tournaments.forEach((t: any) => {
        map[t._id] = t;
      });
    }
    return map;
  }, [tourneysQuery.data]);

  // Filtered & sorted ledger matches
  const matchHistory: any[] = data?.ledger?.matchHistory || [];
  const momAwards: any[] = data?.ledger?.momAwards || [];
  const totalAssigned = data?.ledger?.totalFeeAssigned || 0;
  const totalPaid = data?.ledger?.totalFeePaid || 0;
  const totalReturned = data?.ledger?.totalReturned || 0;
  const pendingDue = data?.ledger?.pendingDue || 0;
  const playerReturns: any[] = data?.ledger?.returns || [];
  const isCleared = pendingDue <= 0;
  const player = data?.player;

  const {
    invalidatePlayerData,
    handleDeletePlayer,
    handleQuickMarkPaid,
    handleClearAllPendingDues,
    handleDeleteReturn,
    handleClearGroupPendingDues,
  } = usePlayerActions({ id, player, matchHistory, pendingDue });

  // Tournament-wise ledger: view/filter/expand state + grouped data
  const ledger = usePlayerLedger({ matchHistory, playerReturns, tournamentsMap });

  if (loading) {
    return (
      <>
        <Header
          title="Player Profile & Ledger"
          subtitle="Match fee history, dues collection, and performance records"
        />
        <div className="content-body">
          <DetailPageSkeleton />
        </div>
      </>
    );
  }

  if (!player) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--accent-rose)' }}>
        Player profile not found. <Link href="/players">Back to Players</Link>
      </div>
    );
  }

  return (
    <>
      <Header
        title="Player Profile & Ledger"
        subtitle="Match fee history, dues collection, and performance records"
      />

      <div className="player-detail-compact-container">
        {canManage && (
          <DetailNav back={{ href: "/players", label: "Back to Players" }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsReturnOpen(true)}
            >
              Return / Payout Money
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsEditOpen(true)}
            >
              Edit Profile
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeletePlayer}
            >
              Deactivate
            </Button>
          </DetailNav>
        )}

        {/* Single Integrated Player Overview & KPI Banner */}
        <PlayerProfileCard
          player={player}
          momAwards={momAwards}
          matchesCount={matchHistory.length}
          tournamentsCount={data?.ledger?.tournamentsCount || ledger.availableTournaments.length}
          totalAssigned={totalAssigned}
          totalPaid={totalPaid}
          totalReturned={totalReturned}
          pendingDue={pendingDue}
          isCleared={isCleared}
        />

        {canManage && <PlayerLoginCard playerId={id} hasPhone={!!player?.phone} />}

        {/* Charts: fees per match and matches by tournament */}
        <div style={{ marginTop: '16px' }}>
          <PlayerCharts matchHistory={matchHistory} />
        </div>

        {/* Tournament-Wise Separate Ledger Boxes */}
        <TournamentLedgerSection
          ledger={ledger}
          playerName={player.name}
          pendingDue={pendingDue}
          handleClearAllPendingDues={handleClearAllPendingDues}
          canManage={canManage}
          momAwards={momAwards}
          handleQuickMarkPaid={handleQuickMarkPaid}
          setEditingPayment={setEditingPayment}
          handleClearGroupPendingDues={handleClearGroupPendingDues}
        />

        {/* Returns & Refunds History Section */}
        <PlayerReturnsSection
          playerName={player.name}
          playerReturns={playerReturns}
          canManage={canManage}
          onIssueReturn={() => setIsReturnOpen(true)}
          handleDeleteReturn={handleDeleteReturn}
        />
      </div>

      <PlayerDetailModals
        player={player}
        isEditOpen={isEditOpen}
        onCloseEdit={() => setIsEditOpen(false)}
        editingPayment={editingPayment}
        onCloseEditPayment={() => setEditingPayment(null)}
        isReturnOpen={isReturnOpen}
        onCloseReturn={() => setIsReturnOpen(false)}
        totalAssigned={totalAssigned}
        totalPaid={totalPaid}
        totalReturned={totalReturned}
        pendingDue={pendingDue}
        availableTournaments={ledger.availableTournaments}
        onSuccess={invalidatePlayerData}
      />
    </>
  );
}

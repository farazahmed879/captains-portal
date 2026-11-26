'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { Header } from '../../../components/Header';

import { fetchApi } from '../../../lib/api';
import { Button } from '../../../components/ui';
import { DetailPageSkeleton } from '../../../components/ui/Skeleton';
import { TournamentSponsorsSection } from '../../../components/TournamentSponsorsSection';
import { DetailNav } from '../../../components/DetailNav';
import { TournamentCharts } from '../../../components/detail-charts';
import { EditMatchModal } from '../../../components/EditMatchModal';
import {
  computeTournamentTotals,
  useTournamentActions,
  TournamentSummaryCard,
  TournamentTabBar,
  TournamentMatchesTab,
  TournamentExtraPaymentsTab,
  TournamentModals,
  type TournamentDetailResponse,
  type TournamentTab,
} from '../../../components/tournament-detail';

export default function TournamentDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [isCreateMatchOpen, setIsCreateMatchOpen] = useState<boolean>(false);
  const [selectedMatchForFees, setSelectedMatchForFees] = useState<any>(null);
  const [matchPayments, setMatchPayments] = useState<any[]>([]);
  const [showAddPlayerPayment, setShowAddPlayerPayment] = useState<boolean>(false);
  const [isFeesModalOpen, setIsFeesModalOpen] = useState<boolean>(false);
  const [selectedMatchForExpense, setSelectedMatchForExpense] = useState<any>(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState<boolean>(false);
  const [selectedMatchForMom, setSelectedMatchForMom] = useState<any>(null);
  const [isMomModalOpen, setIsMomModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TournamentTab>('matches');
  const [isExtraPaymentOpen, setIsExtraPaymentOpen] = useState<boolean>(false);
  const [editingMatch, setEditingMatch] = useState<any>(null);

  const tournamentQuery = useQuery({
    queryKey: queryKeys.tournament(id),
    queryFn: () => fetchApi<TournamentDetailResponse>(`/tournaments/${id}`),
    enabled: !!id,
  });

  const teamsQuery = useQuery({
    queryKey: queryKeys.teams(),
    queryFn: () => fetchApi<{ success: boolean; teams: any[] }>('/teams'),
  });

  const playersQuery = useQuery({
    queryKey: queryKeys.players(),
    queryFn: () => fetchApi<{ success: boolean; players: any[] }>('/players'),
  });

  const data = tournamentQuery.data;
  const loading = tournamentQuery.isLoading;
  const teams = teamsQuery.data?.teams || [];
  const players = playersQuery.data?.players || [];

  const {
    handleOpenMatchFees,
    handleOpenMatchExpense,
    invalidateData,
    invalidateSponsors,
    handleDeleteExtraPayment,
    handleDelete,
  } = useTournamentActions({
    id,
    data,
    selectedMatchForFees,
    setSelectedMatchForFees,
    setMatchPayments,
    setShowAddPlayerPayment,
    setIsFeesModalOpen,
    setSelectedMatchForExpense,
    setIsExpenseModalOpen,
  });

  if (loading) {
    return (
      <div>
        <Header title="Tournament Profile" subtitle="League matches, prize ROI, and squad expenditures" />
        <div className="content-body"><DetailPageSkeleton /></div>
      </div>
    );
  }

  if (!data?.tournament) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--accent-rose)' }}>
        Tournament not found. <Link href="/tournaments">Back to Tournaments</Link>
      </div>
    );
  }

  const { tournament, matches = [], expenses = [], sponsors = [], sponsorLedger = [] } = data;
  const totals = computeTournamentTotals(data);

  return (
    <>
      <Header
        title={`${tournament.name} - Profile`}
        subtitle="Complete Tournament Ledger, Financial ROI, Matches & Dedicated Sponsors"
      />

      <div className="content-body">
        <DetailNav back={{ href: "/tournaments", label: "Back to All Tournaments" }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsExtraPaymentOpen(true)}
          >
            + Extra Payment
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsEditOpen(true)}
          >
            Edit Tournament
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDelete}
          >
            Delete
          </Button>
        </DetailNav>

        {/* Tournament summary: identity + ROI on top, five key figures below */}
        <TournamentSummaryCard tournament={tournament} matches={matches} sponsors={sponsors} totals={totals} />

        {/* Charts: money in vs out, and cost vs fees per match */}
        <TournamentCharts
          moneyIn={{
            playerFees: totals.totalFeesCollected,
            sponsors: totals.sponsorFunds,
            tournamentPrize: totals.tournamentPrizeWon,
            matchPrizes: totals.matchMomPrizeWon,
          }}
          moneyOut={{ advance: totals.advancePayment, matchCosts: totals.totalMatchExpenses, expenses: totals.totalExtraPayments }}
          matches={matches}
        />

        {/* Tab Navigation: Matches vs Sponsors */}
        <TournamentTabBar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          matchesCount={matches.length}
          extraPaymentsCount={expenses.length}
          sponsorsCount={sponsors.length}
          onScheduleMatch={() => setIsCreateMatchOpen(true)}
        />

        {/* TAB 1: MATCHES */}
        {activeTab === 'matches' && (
          <TournamentMatchesTab
            matches={matches}
            handleOpenMatchExpense={handleOpenMatchExpense}
            handleOpenMatchFees={handleOpenMatchFees}
            handleEditMatch={setEditingMatch}
          />
        )}

        {/* TAB 2: EXTRA PAYMENTS */}
        {activeTab === 'extra_payments' && (
          <TournamentExtraPaymentsTab
            expenses={expenses}
            totalExtraPayments={totals.totalExtraPayments}
            onAddExtraPayment={() => setIsExtraPaymentOpen(true)}
            handleDeleteExtraPayment={handleDeleteExtraPayment}
          />
        )}

        {/* TAB 3: SPONSORS & LEDGER */}
        {activeTab === 'sponsors' && (
          <TournamentSponsorsSection
            tournament={tournament}
            sponsors={sponsors}
            ledger={sponsorLedger}
            teams={teams}
            onChanged={invalidateSponsors}
          />
        )}

        <EditMatchModal
          isOpen={Boolean(editingMatch)}
          onClose={() => setEditingMatch(null)}
          match={editingMatch}
          onSuccess={invalidateData}
        />

        <TournamentModals
          tournament={tournament}
          matches={matches}
          teams={teams}
          players={players}
          invalidateData={invalidateData}
          handleOpenMatchFees={handleOpenMatchFees}
          isCreateMatchOpen={isCreateMatchOpen}
          setIsCreateMatchOpen={setIsCreateMatchOpen}
          isEditOpen={isEditOpen}
          setIsEditOpen={setIsEditOpen}
          isExpenseModalOpen={isExpenseModalOpen}
          setIsExpenseModalOpen={setIsExpenseModalOpen}
          selectedMatchForExpense={selectedMatchForExpense}
          setSelectedMatchForExpense={setSelectedMatchForExpense}
          isMomModalOpen={isMomModalOpen}
          setIsMomModalOpen={setIsMomModalOpen}
          selectedMatchForMom={selectedMatchForMom}
          setSelectedMatchForMom={setSelectedMatchForMom}
          isExtraPaymentOpen={isExtraPaymentOpen}
          setIsExtraPaymentOpen={setIsExtraPaymentOpen}
          isFeesModalOpen={isFeesModalOpen}
          setIsFeesModalOpen={setIsFeesModalOpen}
          selectedMatchForFees={selectedMatchForFees}
          matchPayments={matchPayments}
        />
      </div>
    </>
  );
}

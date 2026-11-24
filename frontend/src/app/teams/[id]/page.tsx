'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { Header } from '../../../components/Header';
import { fetchApi } from '../../../lib/api';
import { confirmDelete, showToast } from '../../../lib/alerts';
import { Button } from '../../../components/ui';
import { DetailPageSkeleton } from '../../../components/ui/Skeleton';
import { DetailNav } from '../../../components/DetailNav';
import { TeamCharts } from '../../../components/detail-charts';
import {
  TeamHero,
  TeamKpis,
  TeamTabBar,
  TeamSquadSection,
  TeamMatchesSection,
  TeamTournamentsSection,
  TeamModals,
  TeamDetailResponse,
  TeamTab,
} from '../../../components/team-detail';

export default function TeamProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TeamTab>('squad');

  // Edit Team Modal state
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  // Add Players Modal state
  const [isAddPlayersOpen, setIsAddPlayersOpen] = useState<boolean>(false);

  const teamQuery = useQuery({
    queryKey: queryKeys.team(id),
    queryFn: () => fetchApi<TeamDetailResponse>(`/teams/${id}`),
    enabled: !!id,
  });

  const data = teamQuery.data;
  const loading = teamQuery.isLoading;

  const invalidateTeam = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.team(id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.teams() });
    queryClient.invalidateQueries({ queryKey: queryKeys.players() });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const handleDeleteTeam = async () => {
    const confirmed = await confirmDelete(`team "${data?.team?.name}"`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/teams/${id}`, { method: 'DELETE' });
      if (res.success) {
        showToast.success(`Team "${data?.team?.name}" deleted.`);
        router.push('/teams');
      }
    } catch (err) {
      showToast.error('Failed to delete team.');
    }
  };

  const handleRemovePlayerFromTeam = async (playerId: string, playerName: string) => {
    const confirmed = await confirmDelete(`"${playerName}" from ${data?.team?.name} squad`);
    if (!confirmed) return;
    try {
      const res = await fetchApi<{ success: boolean }>(`/teams/${id}/players/${playerId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        showToast.success(`${playerName} removed from ${data?.team?.name} squad.`);
        invalidateTeam();
      }
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to remove player from team.');
    }
  };

  if (loading) {
    return (
      <>
        <Header
          title="Team Profile"
          subtitle="Complete Team Franchise Details, Squad Roster, Match Record & Tournaments"
        />
        <div className="content-body">
          <DetailPageSkeleton />
        </div>
      </>
    );
  }

  if (!data?.team) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--accent-rose)' }}>
        Team not found. <Link href="/teams">Back to Teams</Link>
      </div>
    );
  }

  const { team, players = [], matches = [], tournaments = [], stats = {} } = data;

  return (
    <>
      <Header
        title={`${team.name} - Profile`}
        subtitle="Complete Team Franchise Details, Squad Roster, Match Record & Tournaments"
      />

      <div className="content-body">
        <DetailNav back={{ href: "/teams", label: "Back to All Teams" }}>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddPlayersOpen(true)}
          >
            Add Players to Team
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsEditOpen(true)}
          >
            Edit Team
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDeleteTeam}
          >
            Delete
          </Button>
        </DetailNav>

        <TeamHero team={team} stats={stats} matches={matches} />

        {/* 4 Stat Cards */}
        <TeamKpis players={players} matches={matches} tournaments={tournaments} stats={stats} />

        {/* Charts: results and matches per month */}
        <TeamCharts matches={matches} />

        <TeamTabBar
          activeTab={activeTab}
          onChange={setActiveTab}
          playerCount={players.length}
          matchCount={matches.length}
          tournamentCount={tournaments.length}
        />

        {activeTab === 'squad' && (
          <TeamSquadSection
            players={players}
            onAddPlayers={() => setIsAddPlayersOpen(true)}
            handleRemovePlayerFromTeam={handleRemovePlayerFromTeam}
          />
        )}

        {activeTab === 'matches' && <TeamMatchesSection matches={matches} />}

        {activeTab === 'tournaments' && <TeamTournamentsSection tournaments={tournaments} />}
      </div>

      <TeamModals
        team={team}
        players={players}
        isEditOpen={isEditOpen}
        onCloseEdit={() => setIsEditOpen(false)}
        isAddPlayersOpen={isAddPlayersOpen}
        onCloseAddPlayers={() => setIsAddPlayersOpen(false)}
        onSuccess={invalidateTeam}
      />
    </>
  );
}

'use client';

import React from 'react';
import { StatCard } from '../StatCard';

interface TeamKpisProps {
  players: any[];
  matches: any[];
  tournaments: any[];
  stats: any;
}

export function TeamKpis({ players, matches, tournaments, stats }: TeamKpisProps) {
  const winRate =
    stats.winRate ||
    (stats.totalMatches ? Math.round((stats.matchesWon / stats.totalMatches) * 100) : 0);

  return (
    <div className="grid-4" style={{ marginBottom: '24px' }}>
      <StatCard
        variant="blue"
        title="Active Squad"
        value={`${players.length} Players`}
        subtitle="Registered Squad Members"
      />
      <StatCard
        variant="emerald"
        title="Matches Played"
        value={`${stats.totalMatches || matches.length} Matches`}
        subtitle={`${stats.matchesWon || 0} Victories Won`}
      />
      <StatCard
        variant="amber"
        title="Tournaments"
        value={`${tournaments.length} Seasons`}
        subtitle="Participated Leagues"
      />
      <StatCard
        variant="purple"
        title="Win Percentage"
        value={`${winRate}%`}
        subtitle={`${stats.matchesWon || 0}W / ${stats.matchesLost || 0}L`}
      />
    </div>
  );
}

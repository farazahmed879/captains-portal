'use client';

import React from 'react';
import { Button } from '../ui';
import { TeamTab } from './types';

interface TeamTabBarProps {
  activeTab: TeamTab;
  onChange: (tab: TeamTab) => void;
  playerCount: number;
  matchCount: number;
  tournamentCount: number;
}

/** Tabs for Squad, Matches, Tournaments */
export function TeamTabBar({ activeTab, onChange, playerCount, matchCount, tournamentCount }: TeamTabBarProps) {
  return (
    <div
      className="detail-tabs"
      style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '16px',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '12px',
      }}
    >
      <Button
        variant={activeTab === 'squad' ? 'primary' : 'secondary'}
        size="sm"
        onClick={() => onChange('squad')}
      >
        Squad Roster ({playerCount})
      </Button>
      <Button
        variant={activeTab === 'matches' ? 'primary' : 'secondary'}
        size="sm"
        onClick={() => onChange('matches')}
      >
        Match Log ({matchCount})
      </Button>
      <Button
        variant={activeTab === 'tournaments' ? 'primary' : 'secondary'}
        size="sm"
        onClick={() => onChange('tournaments')}
      >
        Tournaments ({tournamentCount})
      </Button>
    </div>
  );
}

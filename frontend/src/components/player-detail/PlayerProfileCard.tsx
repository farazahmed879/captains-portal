'use client';

import React from 'react';
import { formatNumber, formatLabel } from '../../lib/format';
import { Badge, Avatar } from '../ui';

export interface PlayerProfileCardProps {
  player: any;
  momAwards: any[];
  matchesCount: number;
  tournamentsCount: number;
  totalAssigned: number;
  totalPaid: number;
  totalReturned: number;
  pendingDue: number;
  isCleared: boolean;
}

/** Single Integrated Player Overview & KPI Banner */
export function PlayerProfileCard({
  player,
  momAwards,
  matchesCount,
  tournamentsCount,
  totalAssigned,
  totalPaid,
  totalReturned,
  pendingDue,
  isCleared,
}: PlayerProfileCardProps) {
  return (
    <div className="player-profile-unified-card">
      <div className="player-unified-left">
        <Avatar
          name={player.name}
          label={player.jerseyNumber ? `#${player.jerseyNumber}` : undefined}
          size="lg"
        />

        <div className="player-unified-details">
          <div className="player-unified-title-row">
            <h1 className="player-unified-name">{player.name}</h1>
            <Badge variant="purple" style={{ textTransform: 'capitalize', fontSize: '11px' }}>
              {formatLabel(player.role)}
            </Badge>
            {momAwards.length > 0 && (
              <Badge variant="warning" style={{ fontSize: '10.5px' }}>
                {momAwards.length} MOM
              </Badge>
            )}
          </div>

          <div className="player-unified-meta-row">
            {player.phone && (
              <span>
                <strong>{player.phone}</strong>
              </span>
            )}
            {player.email && <span>{player.email}</span>}
            {player.battingStyle && <span>{formatLabel(player.battingStyle)}</span>}
            {player.bowlingStyle && <span>{formatLabel(player.bowlingStyle)}</span>}
            {(player.kitSizeChest || player.kitSizeTrouser) && (
              <span className="compact-kit-badge">
                Kit: Chest {player.kitSizeChest || '-'} / Trouser {player.kitSizeTrouser || '-'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Inline 6 KPI Mini Chips: Matches, Tournaments, Assigned, Paid, Returned, Due */}
      <div className="player-unified-kpi-row" style={{ flexWrap: 'wrap' }}>
        <div className="kpi-chip">
          <span className="kpi-chip-label">Matches</span>
          <span className="kpi-chip-val">{matchesCount}</span>
        </div>

        <div className="kpi-chip">
          <span className="kpi-chip-label">Tournaments</span>
          <span className="kpi-chip-val" style={{ color: 'var(--accent-purple)' }}>
            {tournamentsCount}
          </span>
        </div>

        <div className="kpi-chip">
          <span className="kpi-chip-label">Fee Assigned</span>
          <span className="kpi-chip-val">Rs. {formatNumber(totalAssigned)}</span>
        </div>

        <div className="kpi-chip kpi-chip-paid">
          <span className="kpi-chip-label">Fee Paid</span>
          <span className="kpi-chip-val">Rs. {formatNumber(totalPaid)}</span>
        </div>

        <div className="kpi-chip" style={{ background: '#e2e8f0', borderColor: '#94a3b8' }}>
          <span className="kpi-chip-label" style={{ color: '#334155' }}>Returned</span>
          <span className="kpi-chip-val" style={{ color: '#334155' }}>Rs. {formatNumber(totalReturned)}</span>
        </div>

        <div className={`kpi-chip ${isCleared ? 'kpi-chip-cleared' : 'kpi-chip-due'}`}>
          <span className="kpi-chip-label">Balance Due</span>
          <span className="kpi-chip-val">
            {isCleared ? 'CLEARED' : `Rs. ${formatNumber(pendingDue)}`}
          </span>
        </div>
      </div>
    </div>
  );
}

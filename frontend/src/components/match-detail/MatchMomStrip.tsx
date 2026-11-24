'use client';

import React from 'react';
import Link from 'next/link';
import { formatNumber } from '../../lib/format';
import { Button } from '../ui';
import type { MatchData } from './types';

export interface MatchMomStripProps {
  matchData: MatchData;
  onEditMom: () => void;
}

/** Man of the match card (or the "+ Add MOM Award" prompt when none is recorded). */
export function MatchMomStrip({ matchData, onEditMom }: MatchMomStripProps) {
  return matchData.momPlayerId ? (
    <div
      style={{
        marginTop: '16px',
        padding: '12px 16px',
        background: '#e2e8f0',
        border: '1px solid #94a3b8',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            background: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
            Man of the Match:
            <Link
              href={`/players/${matchData.momPlayerId._id || matchData.momPlayerId}`}
              style={{ color: '#334155', fontWeight: 700, marginLeft: '6px', textDecoration: 'underline' }}
            >
              {matchData.momPlayerId.name || 'Player'}
            </Link>
            {matchData.momPlayerId.role && (
              <span style={{ fontSize: '12px', color: '#334155', fontWeight: 500, marginLeft: '4px' }}>
                ({matchData.momPlayerId.role.replace('_', ' ')})
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#166534' }}>
              Organizer Cash Prize: Rs. {formatNumber(matchData.momPrizeMoney || 0)}
            </span>
            {matchData.momAwardDetails && (
              <span style={{ fontSize: '12px', color: '#1e293b', fontWeight: 500 }}>
                • {matchData.momAwardDetails}
              </span>
            )}
          </div>
        </div>
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={onEditMom}
        style={{
          height: '28px',
          fontSize: '11px',
          padding: '0 10px',
          borderColor: '#94a3b8',
          background: '#ffffff',
          color: '#334155',
        }}
      >
        Edit MOM
      </Button>
    </div>
  ) : (
    <div
      style={{
        marginTop: '14px',
        padding: '8px 14px',
        background: '#fafafa',
        border: '1px dashed #cbd5e1',
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#64748b' }}>
        <span>Won this match? Record organizer Man of the Match (MOM) cash prize.</span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onEditMom}
        style={{ height: '24px', fontSize: '11px', padding: '0 8px' }}
      >
        + Add MOM Award
      </Button>
    </div>
  );
}

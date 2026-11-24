'use client';

import React from 'react';
import { Button } from '../ui';
import type { TournamentTab } from './types';

export interface TournamentTabBarProps {
  activeTab: TournamentTab;
  onTabChange: (tab: TournamentTab) => void;
  matchesCount: number;
  extraPaymentsCount: number;
  sponsorsCount: number;
  onScheduleMatch: () => void;
}

export function TournamentTabBar({
  activeTab,
  onTabChange,
  matchesCount,
  extraPaymentsCount,
  sponsorsCount,
  onScheduleMatch,
}: TournamentTabBarProps) {
  return (
    <div
      className="detail-tabs-row"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '14px',
        paddingBottom: '10px',
        gap: '12px',
        flexWrap: 'wrap',
      }}
    >
      <div className="detail-tabs" style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          onClick={() => onTabChange('matches')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '7px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 700,
            border: activeTab === 'matches' ? '1px solid #475569' : '1px solid transparent',
            background: activeTab === 'matches' ? '#f8fafc' : '#ffffff',
            color: activeTab === 'matches' ? '#475569' : '#64748b',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span>Tournament Matches ({matchesCount})</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('extra_payments')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '7px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 700,
            border: activeTab === 'extra_payments' ? '1px solid #475569' : '1px solid transparent',
            background: activeTab === 'extra_payments' ? '#f8fafc' : '#ffffff',
            color: activeTab === 'extra_payments' ? '#475569' : '#64748b',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span>Extra Payments ({extraPaymentsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('sponsors')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '7px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 700,
            border: activeTab === 'sponsors' ? '1px solid #94a3b8' : '1px solid transparent',
            background: activeTab === 'sponsors' ? '#f8fafc' : '#ffffff',
            color: activeTab === 'sponsors' ? '#64748b' : '#64748b',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span>Dedicated Sponsors & Ledger ({sponsorsCount})</span>
        </button>
      </div>

      <div>
        {activeTab === 'matches' && (
          <Button
            variant="primary"
            size="sm"
            onClick={onScheduleMatch}
          >
            Schedule Match
          </Button>
        )}
      </div>
    </div>
  );
}

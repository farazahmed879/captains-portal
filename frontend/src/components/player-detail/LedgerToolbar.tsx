'use client';

import React from 'react';
import { formatNumber } from '../../lib/format';
import { Button, ViewSwitcher, SegmentedTabs } from '../ui';
import { Search } from '../icons';
import type { PlayerLedgerState } from './types';

export interface LedgerToolbarProps {
  ledger: PlayerLedgerState;
  playerName: string;
  canManage: boolean;
  pendingDue: number;
  onClearAllPendingDues: () => void;
}

/** Tournament Overview & Filter Controls Bar */
export function LedgerToolbar({ ledger, playerName, canManage, pendingDue, onClearAllPendingDues }: LedgerToolbarProps) {
  const {
    tournamentGroups,
    tourneyFilterTab,
    setTourneyFilterTab,
    groupsWithDue,
    groupsCleared,
    searchTerm,
    setSearchTerm,
    viewMode,
    setViewMode,
    toggleAll,
  } = ledger;

  return (
    <div
      style={{
        padding: '12px 16px',
        background: '#ffffff',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      }}
    >
      {/* Left: Section Title & Quick Status Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Tournament Ledgers ({tournamentGroups.length})
          </h2>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Individual ledger box for each tournament played by {playerName}
          </div>
        </div>

        {/* Status Tabs */}
        <SegmentedTabs
          value={tourneyFilterTab}
          onChange={setTourneyFilterTab}
          tabs={[
            { value: 'all', label: 'All', count: tournamentGroups.length },
            { value: 'due', label: 'Pending Due', count: groupsWithDue, tone: 'pending' },
            { value: 'cleared', label: 'Cleared', count: groupsCleared, tone: 'cleared' },
          ]}
        />
      </div>

      {/* Right: Search + Collapse/Expand + Clear All Dues */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div className="ledger-search-wrap" style={{ width: '200px' }}>
          <Search size={13} className="ledger-search-icon" />
          <input
            type="text"
            placeholder="Filter tourney, team..."
            className="ledger-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              className="ledger-clear-search"
              onClick={() => setSearchTerm('')}
            >
              ×
            </button>
          )}
        </div>

        <ViewSwitcher
          viewMode={viewMode}
          onChange={setViewMode}
          gridLabel="Boxes"
          tableLabel="Table"
        />

        {viewMode === 'table' && (
          <div style={{ display: 'inline-flex', gap: '4px' }}>
            <button
              type="button"
              onClick={() => toggleAll(false)}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', padding: '3px 8px' }}
              title="Expand all tournament boxes"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={() => toggleAll(true)}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', padding: '3px 8px' }}
              title="Collapse all tournament boxes"
            >
              Collapse All
            </button>
          </div>
        )}

        {canManage && pendingDue > 0 && (
          <Button
            variant="success"
            size="sm"
            onClick={onClearAllPendingDues}
            style={{ padding: '4px 10px', fontSize: '11px', whiteSpace: 'nowrap' }}
          >
            Clear All (Rs. {formatNumber(pendingDue)})
          </Button>
        )}
      </div>
    </div>
  );
}

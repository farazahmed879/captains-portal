'use client';

import React from 'react';
import { LedgerToolbar } from './LedgerToolbar';
import { LedgerGridCard } from './LedgerGridCard';
import { LedgerTableGroup } from './LedgerTableGroup';
import type { LedgerRowActions, PlayerLedgerState } from './types';

export interface TournamentLedgerSectionProps extends LedgerRowActions {
  ledger: PlayerLedgerState;
  playerName: string;
  pendingDue: number;
  handleClearAllPendingDues: () => void;
}

/** Tournament-Wise Separate Ledger Boxes */
export function TournamentLedgerSection({
  ledger,
  playerName,
  pendingDue,
  handleClearAllPendingDues,
  ...rowActions
}: TournamentLedgerSectionProps) {
  const { displayedGroups, viewMode, expandedMatches, collapsedGroups, toggleMatchExpansion, toggleGroup } = ledger;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
      {/* Tournament Overview & Filter Controls Bar */}
      <LedgerToolbar
        ledger={ledger}
        playerName={playerName}
        canManage={rowActions.canManage}
        pendingDue={pendingDue}
        onClearAllPendingDues={handleClearAllPendingDues}
      />

      {/* Render Tournament Boxes: Grid View (Default) or Table View */}
      {displayedGroups.length === 0 ? (
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            color: 'var(--text-muted)',
            fontSize: '13px',
          }}
        >
          No tournaments or matches found matching your filters.
        </div>
      ) : viewMode === 'grid' ? (
        /* ==========================================================
           GRID VIEW: CARDS / BOXES WITH TOP TOURNAMENT & BOTTOM PAYMENT
           ========================================================== */
        <div className="tournament-ledger-grid">
          {displayedGroups.map((grp) => (
            <LedgerGridCard
              key={grp.id}
              grp={grp}
              isExpanded={Boolean(expandedMatches[grp.id])}
              toggleMatchExpansion={toggleMatchExpansion}
              {...rowActions}
            />
          ))}
        </div>
      ) : (
        /* Table Mode */
        displayedGroups.map((grp) => (
          <LedgerTableGroup
            key={grp.id}
            grp={grp}
            isCollapsed={Boolean(collapsedGroups[grp.id])}
            toggleGroup={toggleGroup}
            playerName={playerName}
            {...rowActions}
          />
        ))
      )}
    </div>
  );
}

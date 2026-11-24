'use client';

import React from 'react';
import { formatNumber } from '../../lib/format';
import { Button, Badge } from '../ui';
import type { TournamentGroup } from './types';

export interface LedgerTableGroupHeaderProps {
  grp: TournamentGroup;
  isCollapsed: boolean;
  canManage: boolean;
  toggleGroup: (id: string) => void;
  handleClearGroupPendingDues: (grp: TournamentGroup) => void;
}

/** Tournament Box Header (table view): identity on the left, financials & actions on the right. */
export function LedgerTableGroupHeader({
  grp,
  isCollapsed,
  canManage,
  toggleGroup,
  handleClearGroupPendingDues,
}: LedgerTableGroupHeaderProps) {
  return (
    <div
      style={{
        padding: '12px 18px',
        background: grp.pendingDue > 0 ? '#fff8f8' : '#f8fafc',
        borderBottom: isCollapsed ? 'none' : '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
        cursor: 'pointer',
        userSelect: 'none',
      }}
      onClick={() => toggleGroup(grp.id)}
    >
      {/* Left: Tournament Identity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            background: grp.isFriendly ? '#f1f5f9' : '#f1f5f9',
            color: grp.isFriendly ? '#475569' : '#334155',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            flexShrink: 0,
            border: grp.isFriendly ? '1px solid #e2e8f0' : '1px solid #cbd5e1',
          }}
        >
          {grp.isFriendly ? 'F' : 'T'}
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h3
              style={{
                fontSize: '14.5px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0,
              }}
            >
              {grp.name}
            </h3>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: '#e2e8f0',
                color: 'var(--text-secondary)',
                padding: '2px 8px',
                borderRadius: '12px',
              }}
            >
              {grp.matches.length} {grp.matches.length === 1 ? 'Match' : 'Matches'}
            </span>
            {grp.totalReturned > 0 && (
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  background: '#e2e8f0',
                  border: '1px solid #94a3b8',
                  color: '#334155',
                  padding: '2px 8px',
                  borderRadius: '6px',
                }}
              >
                Rs. {formatNumber(grp.totalReturned)} Returned / Prize
              </span>
            )}
          </div>
          {grp.year && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Tournament Season: {grp.year}
            </div>
          )}
        </div>
      </div>

      {/* Right: Tournament Financials & Actions */}
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11.5px',
            flexWrap: 'wrap',
            background: '#ffffff',
            padding: '4px 10px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
          }}
        >
          <span style={{ color: 'var(--text-muted)' }}>
            Assigned: <strong style={{ color: 'var(--text-primary)' }}>Rs. {formatNumber(grp.totalAssigned)}</strong>
          </span>
          <span style={{ color: '#cbd5e1' }}>•</span>
          <span style={{ color: 'var(--text-muted)' }}>
            Paid: <strong style={{ color: 'var(--accent-green)' }}>Rs. {formatNumber(grp.totalPaid)}</strong>
          </span>
          <span style={{ color: '#cbd5e1' }}>•</span>
          <span style={{ color: 'var(--text-muted)' }}>
            Return:{' '}
            <strong
              style={{
                color: grp.totalReturned > 0 ? '#334155' : 'var(--text-muted)',
                background: grp.totalReturned > 0 ? '#e2e8f0' : 'transparent',
                padding: grp.totalReturned > 0 ? '1px 5px' : '0',
                borderRadius: '4px',
              }}
            >
              Rs. {formatNumber(grp.totalReturned)}
            </strong>
          </span>
          {!grp.isFriendly && grp.tourneyFinancials && (
            <>
              <span style={{ color: '#cbd5e1' }}>•</span>
              <span style={{ color: 'var(--text-muted)' }}>
                Profit / Loss:{' '}
                <strong
                  style={{
                    color: grp.tourneyFinancials.netPnl >= 0 ? '#166534' : '#dc2626',
                    background: grp.tourneyFinancials.netPnl >= 0 ? '#e2e8f0' : '#f1f5f9',
                    padding: '1px 6px',
                    borderRadius: '4px',
                    fontSize: '11px',
                  }}
                >
                  {grp.tourneyFinancials.netPnl >= 0 ? '+' : ''}Rs. {formatNumber(grp.tourneyFinancials.netPnl)}
                  <span
                    style={{
                      fontSize: '9.5px',
                      marginLeft: '3px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      opacity: 0.9,
                    }}
                  >
                    ({grp.tourneyFinancials.netPnl >= 0 ? 'Profit' : 'Loss'})
                  </span>
                </strong>
              </span>
              {((grp.tourneyFinancials.actualWinningPrizeWon || 0) + (grp.tourneyFinancials.matchPrizeWon || 0)) > 0 && (
                <>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Prize:{' '}
                    <strong style={{ color: '#334155' }}>
                      Rs. {formatNumber(((grp.tourneyFinancials.actualWinningPrizeWon || 0) + (grp.tourneyFinancials.matchPrizeWon || 0)))}
                    </strong>
                  </span>
                </>
              )}
            </>
          )}
        </div>

        <div>
          {grp.pendingDue > 0 ? (
            <Badge
              variant="danger"
              style={{ fontSize: '11px', padding: '3px 9px', fontWeight: 700 }}
            >
              Rs. {formatNumber(grp.pendingDue)} Due
            </Badge>
          ) : (
            <Badge
              variant="success"
              style={{ fontSize: '11px', padding: '3px 9px' }}
            >
              Fully Cleared
            </Badge>
          )}
        </div>

        {canManage && grp.pendingDue > 0 && (
          <Button
            variant="success"
            size="sm"
            onClick={() => handleClearGroupPendingDues(grp)}
            style={{ padding: '3px 8px', fontSize: '11px' }}
            title={`Clear all pending match dues for ${grp.name}`}
          >
            Clear Dues
          </Button>
        )}

        <button
          type="button"
          onClick={() => toggleGroup(grp.id)}
          style={{
            background: 'transparent',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            width: '26px',
            height: '26px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '10px',
            color: 'var(--text-secondary)',
          }}
          title={isCollapsed ? 'Expand Tournament Box' : 'Collapse Tournament Box'}
        >
          {isCollapsed ? '▼' : '▲'}
        </button>
      </div>
    </div>
  );
}

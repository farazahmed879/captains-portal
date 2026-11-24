'use client';

import React from 'react';
import Link from 'next/link';
import { formatNumber } from '../../lib/format';
import { Button } from '../ui';
import { LedgerGridMatchItem } from './LedgerGridMatchItem';
import type { LedgerRowActions, TournamentGroup } from './types';

export interface LedgerGridCardProps extends LedgerRowActions {
  grp: TournamentGroup;
  isExpanded: boolean;
  toggleMatchExpansion: (groupId: string) => void;
}

/** GRID VIEW: card / box with top tournament & bottom payment. */
export function LedgerGridCard({
  grp,
  isExpanded,
  toggleMatchExpansion,
  canManage,
  momAwards,
  handleQuickMarkPaid,
  setEditingPayment,
  handleClearGroupPendingDues,
}: LedgerGridCardProps) {
  const isAllPaid = grp.pendingDue <= 0;
  const matchesToShow = isExpanded ? grp.matches : grp.matches.slice(0, 2);

  return (
    <div
      className={`tourney-box-card ${!isAllPaid ? 'has-due' : 'is-cleared'}`}
    >
      {/* TOP: Tournament Details */}
      <div className="tourney-box-header">
        <div className="tourney-box-title-row">
          <div className="tourney-box-identity">
            <div className={`tourney-box-icon ${grp.isFriendly ? 'friendly' : 'tourney'}`}>
              {grp.isFriendly ? 'F' : 'T'}
            </div>
            <div className="tourney-box-info">
              {!grp.isFriendly ? (
                <Link href={`/tournaments/${grp.id}`} className="tourney-box-name">
                  <span>{grp.name}</span>
                </Link>
              ) : (
                <span className="tourney-box-name">{grp.name}</span>
              )}
              <div className="tourney-box-meta">
                <span className="tourney-pill-tag">
                  {grp.matches.length} {grp.matches.length === 1 ? 'Match' : 'Matches'}
                </span>
                {grp.format && <span className="tourney-pill-tag">{grp.format}</span>}
                {grp.year && <span className="tourney-pill-tag">Season {grp.year}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Tournament Financial ROI & Status Banner */}
        {!grp.isFriendly && grp.tourneyFinancials && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              paddingTop: '2px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                className={`tourney-roi-badge ${
                  grp.tourneyFinancials.netPnl >= 0 ? 'roi-profit' : 'roi-loss'
                }`}
              >
                {grp.tourneyFinancials.netPnl >= 0 ? '+' : ''}Rs. {formatNumber(grp.tourneyFinancials.netPnl)}{' '}
                {grp.tourneyFinancials.netPnl >= 0 ? 'Profit' : 'Loss'}
              </span>
              {((grp.tourneyFinancials.actualWinningPrizeWon || 0) + (grp.tourneyFinancials.matchPrizeWon || 0)) > 0 && (
                <span style={{ fontSize: '11px', color: 'var(--accent-blue)', fontWeight: 600 }}>
                  Prize: Rs. {formatNumber(((grp.tourneyFinancials.actualWinningPrizeWon || 0) + (grp.tourneyFinancials.matchPrizeWon || 0)))}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MIDDLE: Matches List */}
      <div className="tourney-box-matches-section">
        <div className="tourney-box-matches-label">
          <span>Squad Matches ({grp.matches.length})</span>
          {grp.matches.length > 2 && (
            <button
              type="button"
              onClick={() => toggleMatchExpansion(grp.id)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-blue)',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                padding: 0,
              }}
            >
              {isExpanded ? '▲ Show Less' : `▼ View All (${grp.matches.length})`}
            </button>
          )}
        </div>

        <div className="tourney-matches-list">
          {matchesToShow.map((rec: any) => (
            <LedgerGridMatchItem
              key={rec._id}
              rec={rec}
              canManage={canManage}
              momAwards={momAwards}
              handleQuickMarkPaid={handleQuickMarkPaid}
              setEditingPayment={setEditingPayment}
            />
          ))}
        </div>
      </div>

      {/* BOTTOM: Payment Details */}
      <div className="tourney-box-payment-section">
        <div className="tourney-payment-grid">
          <div className="tourney-pay-tile">
            <span className="tourney-pay-label">Assigned</span>
            <span className="tourney-pay-val">Rs. {formatNumber(grp.totalAssigned)}</span>
          </div>

          <div className="tourney-pay-tile">
            <span className="tourney-pay-label">Paid</span>
            <span className="tourney-pay-val paid">Rs. {formatNumber(grp.totalPaid)}</span>
          </div>

          <div className="tourney-pay-tile">
            <span className="tourney-pay-label">Returned</span>
            <span className={`tourney-pay-val ${grp.totalReturned > 0 ? 'returned' : ''}`}>
              Rs. {formatNumber(grp.totalReturned)}
            </span>
          </div>

          <div className={`tourney-pay-tile ${grp.pendingDue > 0 ? 'tile-due' : 'tile-cleared'}`}>
            <span className="tourney-pay-label">Due</span>
            <span className={`tourney-pay-val ${grp.pendingDue > 0 ? 'due' : 'paid'}`}>
              Rs. {formatNumber(grp.pendingDue)}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="tourney-box-footer-actions">
          <div>
            {grp.returns.length > 0 && (
              <span style={{ fontSize: '11px', color: '#334155', fontWeight: 600 }}>
                Rs. {formatNumber(grp.totalReturned)} returned/prize
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {canManage && grp.pendingDue > 0 && (
              <Button
                variant="success"
                size="sm"
                onClick={() => handleClearGroupPendingDues(grp)}
                style={{ fontWeight: 700 }}
              >
                Clear Dues (Rs. {formatNumber(grp.pendingDue)})
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { formatDate, formatNumber } from '../../lib/format';
import { Button, Badge } from '../ui';
import { PencilIcon } from '../icons';
import type { LedgerRowActions } from './types';

export interface LedgerGridMatchItemProps extends Pick<LedgerRowActions, 'canManage' | 'momAwards' | 'handleQuickMarkPaid' | 'setEditingPayment'> {
  rec: any;
}

/** One match row inside a grid-view tournament box. */
export function LedgerGridMatchItem({ rec, canManage, momAwards, handleQuickMarkPaid, setEditingPayment }: LedgerGridMatchItemProps) {
  const match = rec.matchId;
  const isMOM = momAwards.some((a) => a.matchId?._id === match?._id);
  const matchDue = (rec.feeAssigned || 0) - (rec.feePaid || 0);
  const isPaid = rec.paymentStatus === 'paid';

  return (
    <div
      className={`tourney-match-item ${!isPaid ? 'match-unpaid' : ''}`}
    >
      <div className="tourney-match-left">
        <div className="tourney-match-details">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {match ? (
              <Link href={`/matches/${match._id}`} className="tourney-match-opponent">
                <span>vs {match.opponentTeam || 'Opponent'}</span>
              </Link>
            ) : (
              <span style={{ fontWeight: 700 }}>Match</span>
            )}
            {match?.tournamentStage && match.tournamentStage !== 'regular' && (
              <Badge
                variant="primary"
                style={{ fontSize: '9.5px', padding: '1px 5px', textTransform: 'capitalize' }}
              >
                {match.tournamentStage.replace(/_/g, ' ')}
              </Badge>
            )}
            {isMOM && (
              <Badge
                variant="warning"
                style={{ fontSize: '9.5px', padding: '1px 5px' }}
              >
                MOM
              </Badge>
            )}
            {match?.result && (
              <Badge
                variant={match.result === 'won' ? 'success' : 'danger'}
                style={{ fontSize: '9.5px', padding: '1px 4px' }}
              >
                {match.result.toUpperCase()}
              </Badge>
            )}
          </div>

          <div className="tourney-match-sub">
            <span>
              {match?.matchDate
                ? formatDate(match.matchDate, 'N/A')
                : 'N/A'}
            </span>
            {match?.venue && (
              <>
                <span>•</span>
                <span>{match.venue}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="tourney-match-right">
        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: '12px',
              color: isPaid ? 'var(--accent-green)' : 'var(--accent-rose)',
            }}
          >
            {isPaid ? `Rs. ${formatNumber(rec.feePaid)}` : `Rs. ${formatNumber(matchDue)} Due`}
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            Fee: Rs. {formatNumber(rec.feeAssigned)}
          </div>
        </div>

        {canManage && <div style={{ display: 'flex', gap: '4px' }}>
          {!isPaid && (
            <Button
              variant="success"
              size="sm"
              onClick={() => handleQuickMarkPaid(rec._id, rec.feeAssigned)}
              title="Mark Match Fee as Paid"
              style={{ height: '26px', padding: '0 7px', fontSize: '11px' }}
            >
              Pay
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={<PencilIcon size={11} />}
            onClick={() => setEditingPayment(rec)}
            title="Edit Match Payment"
            style={{ height: '26px', padding: '0 6px' }}
          />
        </div>}
      </div>
    </div>
  );
}

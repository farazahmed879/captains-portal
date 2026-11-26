import React from 'react';
import { formatNumber } from '../lib/format';
import { cellMain, cellNum, cellSub } from './cellStyles';

/**
 * A match's cost (what the club paid for the ground/match), with a note for tournament matches
 * on whether it was reimbursed, i.e. deducted from the tournament entry fee.
 */
export function MatchCostCell({ match: m }: { match: any }) {
  const cost = m.totalMatchExpense || 0;
  const isTournament = Boolean(m.tournamentId) || m.matchType === 'tournament';
  const reimbursed = m.isReimbursed ? m.reimbursedAmount || 0 : 0;
  return (
    <div style={cellNum}>
      <div style={cellMain}>Rs. {formatNumber(cost)}</div>
      {isTournament && reimbursed > 0 ? (
        <div style={{ ...cellSub, color: '#15803d', whiteSpace: 'nowrap' }} title="Deducted from the tournament entry fee">
          Rs. {formatNumber(reimbursed)} reimbursed
        </div>
      ) : isTournament && cost > 0 ? (
        <div style={{ ...cellSub, whiteSpace: 'nowrap' }}>Not reimbursed</div>
      ) : null}
    </div>
  );
}

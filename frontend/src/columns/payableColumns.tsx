import { Badge } from '../components/ui';
import type { Column } from '../components/ui/DataTable';
import { getTournamentStatusVariant } from '../constants/badgeVariants';
import { formatNumber } from '../lib/format';
import { cellMain, cellNum, cellOneLine, cellSub } from './cellStyles';

/** One tournament's organizer account (backend dashboard.service PayableRow). */
export interface PayableRow {
  id: string;
  name: string;
  status: string;
  startDate: string | null;
  matches: number;
  entryFee: number;
  advance: number;
  matchCosts: number;
  reimbursed: number;
  extraPayments: number;
  tournamentPrize: number;
  matchPrizes: number;
  balance: number;
  excess: number;
}

const rs = (v: number) => `Rs. ${formatNumber(v)}`;

/** A deduction from the entry fee: "− Rs. X", or a dash when there is none. */
const minus = (v: number) =>
  v > 0 ? (
    <span style={{ ...cellNum, color: 'var(--text-secondary)' }}>− {rs(v)}</span>
  ) : (
    <span style={{ color: 'var(--text-muted)' }}>—</span>
  );

/** Payable to Organizers page: entry fee, what counts against it, and what is left. */
export const getPayableColumns = (): Column<PayableRow>[] => [
  {
    header: 'Tournament',
    mobile: 'primary',
    render: (r) => (
      <div>
        <div style={{ ...cellMain, ...cellOneLine, maxWidth: '220px' }} title={r.name}>
          {r.name}
        </div>
        <div style={{ ...cellSub, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Badge variant={getTournamentStatusVariant(r.status)}>{r.status}</Badge>
          <span>
            {r.matches} {r.matches === 1 ? 'match' : 'matches'}
          </span>
        </div>
      </div>
    ),
  },
  {
    header: 'Entry Fee',
    align: 'right',
    render: (r) => <span style={{ ...cellMain, ...cellNum }}>{rs(r.entryFee)}</span>,
  },
  { header: 'Advance', align: 'right', render: (r) => minus(r.advance) },
  { header: 'Match Costs', align: 'right', render: (r) => minus(r.matchCosts) },
  { header: 'Reimbursed', align: 'right', render: (r) => minus(r.reimbursed) },
  { header: 'Extra Payments', align: 'right', render: (r) => minus(r.extraPayments) },
  {
    header: 'Prizes',
    align: 'right',
    render: (r) => {
      const total = r.tournamentPrize + r.matchPrizes;
      return (
        <div style={cellNum}>
          {minus(total)}
          {total > 0 && (
            <div style={cellSub}>
              {r.tournamentPrize > 0 && `Tournament ${rs(r.tournamentPrize)}`}
              {r.tournamentPrize > 0 && r.matchPrizes > 0 && ' · '}
              {r.matchPrizes > 0 && `Matches ${rs(r.matchPrizes)}`}
            </div>
          )}
        </div>
      );
    },
  },
  {
    header: 'Balance Due',
    align: 'right',
    mobile: 'summary',
    render: (r) =>
      r.balance > 0 ? (
        <span style={{ ...cellMain, ...cellNum, color: 'var(--accent-rose)' }}>{rs(r.balance)}</span>
      ) : r.excess > 0 ? (
        // Paid more than the entry fee: the surplus counts against the other tournaments' dues.
        <span
          style={{ ...cellMain, ...cellNum, color: 'var(--accent-green)' }}
          title="Surplus: reduces the total payable"
        >
          +{rs(r.excess)}
        </span>
      ) : (
        <span style={{ ...cellMain, color: 'var(--accent-green)' }}>Settled</span>
      ),
  },
];

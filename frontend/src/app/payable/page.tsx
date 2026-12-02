'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../lib/api';
import { useAsUserParam, withAsUser } from '../../lib/viewAs';
import { formatNumber } from '../../lib/format';
import { Header } from '../../components/Header';
import { BackButton } from '../../components/BackButton';
import { DataTable } from '../../components/ui';
import { MultiSelect } from '../../components/ui/MultiSelect';
import { getPayableColumns, type PayableRow } from '../../columns/payableColumns';

interface PayableResponse {
  success: boolean;
  total: number;
  totalDue: number;
  totalOver: number;
  owing: number;
  rows: PayableRow[];
}

const rs = (v: number) => `Rs. ${formatNumber(v)}`;

/** Ledger behind the dashboard's "Payable to Organizers" card: how each tournament's balance is reached. */
export default function PayablePage() {
  const router = useRouter();
  const { asUser, ready } = useAsUserParam();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'ledger', 'payable', asUser],
    queryFn: () => fetchApi<PayableResponse>(withAsUser('/dashboard/ledger/payable', asUser)),
    enabled: ready,
  });
  const rows = useMemo(() => data?.rows || [], [data]);
  // Tournaments taken out of the calculation; everything else (including new ones) is included.
  const [excluded, setExcluded] = useState<string[]>([]);
  const visible = useMemo(() => rows.filter((r) => !excluded.includes(r.id)), [rows, excluded]);

  // Summed over the selected tournaments, these add up exactly to the (net) payable: a surplus on
  // one tournament is set against what is due on the others.
  const sum = useMemo(() => {
    const add = (f: (r: PayableRow) => number) => visible.reduce((acc, r) => acc + f(r), 0);
    return {
      entry: add((r) => r.entryFee),
      steps: [
        ['Advances', add((r) => r.advance)],
        ['Match costs', add((r) => r.matchCosts)],
        ['Reimbursed', add((r) => r.reimbursed)],
        ['Extra payments', add((r) => r.extraPayments)],
        ['Prizes', add((r) => r.tournamentPrize + r.matchPrizes)],
      ] as [string, number][],
      due: add((r) => r.balance),
      over: add((r) => r.excess),
      owing: visible.filter((r) => r.balance > 0).length,
    };
  }, [visible]);

  const total = sum.due - sum.over;
  const isAll = visible.length === rows.length;
  const amount = (v: number) => (v < 0 ? `${rs(-v)} in your favour` : rs(v));

  return (
    <>
      <Header
        title="Payable to Organizers"
        subtitle="What is still owed on each tournament's entry fee, and how it is worked out."
      />

      <div className="content-body">
        <div style={{ marginBottom: '16px' }}>
          <BackButton href="/dashboard" label="Back to Dashboard" />
        </div>

        <div className="card card-flat payable-summary" style={{ padding: '20px 22px', marginBottom: '16px' }}>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
            }}
          >
            Payable to Organizers
          </div>
          <div
            style={{
              fontSize: '28px',
              fontWeight: 700,
              color: total > 0 ? 'var(--accent-rose)' : total < 0 ? 'var(--accent-green)' : 'var(--text-primary)',
              marginTop: '2px',
            }}
          >
            {isLoading ? '…' : amount(total)}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Entry fees − advances − match costs − reimbursed − extra payments − prizes, across the selected
            tournaments. A surplus on one tournament reduces what is due on the others.
          </div>

          {rows.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '14px' }}>
              <MultiSelect
                label="tournaments"
                options={rows.map((r) => ({
                  value: r.id,
                  label: r.name,
                  hint: r.balance > 0 ? rs(r.balance) : r.excess > 0 ? `+${rs(r.excess)}` : 'Settled',
                }))}
                value={visible.map((r) => r.id)}
                onChange={(ids) => setExcluded(rows.filter((r) => !ids.includes(r.id)).map((r) => r.id))}
              />
              {!isAll && (
                <button type="button" className="multi-select-reset" onClick={() => setExcluded([])}>
                  Reset to all
                </button>
              )}
            </div>
          )}

          {!isLoading && sum.over > 0 && (
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '10px' }}>
              Due on {sum.owing} {sum.owing === 1 ? 'tournament' : 'tournaments'} <strong>{rs(sum.due)}</strong> −
              surplus on settled tournaments <strong>{rs(sum.over)}</strong> = <strong>{amount(total)}</strong>
            </div>
          )}

          {!isLoading && visible.length > 0 && (
            <div className="payable-equation" aria-label="How the total is reached">
              <span className="payable-eq-term">
                <span className="payable-eq-label">
                  Entry fees ({visible.length} {visible.length === 1 ? 'tournament' : 'tournaments'})
                </span>
                <strong>{rs(sum.entry)}</strong>
              </span>
              {sum.steps
                .filter(([, v]) => v > 0)
                .map(([label, v]) => (
                  <span key={label} className="payable-eq-term">
                    <span className="payable-eq-label">− {label}</span>
                    <strong>{rs(v)}</strong>
                  </span>
                ))}
              <span className="payable-eq-term payable-eq-result">
                <span className="payable-eq-label">= Payable</span>
                <strong>{amount(total)}</strong>
              </span>
            </div>
          )}

        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <DataTable<PayableRow>
            data={visible}
            loading={isLoading}
            keyExtractor={(r) => r.id}
            emptyMessage={rows.length > 0 ? 'No tournament selected.' : 'No tournaments yet.'}
            onRowClick={(r) => router.push(`/tournaments/${r.id}`)}
            columns={getPayableColumns()}
          />
        </div>
      </div>
    </>
  );
}

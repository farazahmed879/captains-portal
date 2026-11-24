import { SponsorLedgerSummary } from './types';

/**
 * Build ledger with running balance (chronological), then show newest first.
 */
export function buildSponsorLedger(transactions: any[] | undefined): SponsorLedgerSummary {
  const txs: any[] = [...(transactions || [])].sort((a, b) => {
    const d = new Date(a.date).getTime() - new Date(b.date).getTime();
    return d !== 0 ? d : new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
  });
  let running = 0;
  const ledgerRows = txs
    .map((t) => {
      running += t.type === 'investment' ? t.amount : -t.amount;
      return { ...t, balance: running };
    })
    .reverse();
  const investmentCount = txs.filter((t) => t.type === 'investment').length;
  const payoutCount = txs.length - investmentCount;

  return { txs, ledgerRows, investmentCount, payoutCount };
}

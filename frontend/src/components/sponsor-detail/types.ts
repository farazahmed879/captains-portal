import { SponsorTxType } from '../SponsorTransactionModal';

/** Sponsor document as returned by GET /sponsors/:id (kept loosely typed, as before). */
export type SponsorDetail = any;

/** A sponsor ledger transaction with its computed running balance. */
export type LedgerRow = any & { balance: number };

export interface TxModalState {
  open: boolean;
  type: SponsorTxType;
  tx: any | null;
}

export interface SponsorLedgerSummary {
  /** Transactions sorted oldest-first. */
  txs: any[];
  /** Transactions with running balance, newest-first. */
  ledgerRows: LedgerRow[];
  investmentCount: number;
  payoutCount: number;
}

import { formatDate } from '../../lib/format';

/** "2026-10-24T…" -> "24 Oct", for column labels. */
export const shortDate = (iso?: string | null) => formatDate(iso).split(' ').slice(0, 2).join(' ');

export const sum = <T,>(rows: T[], pick: (r: T) => number | undefined | null) =>
  rows.reduce((acc, r) => acc + (Number(pick(r)) || 0), 0);

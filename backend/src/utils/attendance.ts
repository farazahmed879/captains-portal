/**
 * A squad player who committed to a match but did not come ("topi"). Records from before the
 * `attendance` field were marked only by their note, so that still counts.
 */
export const isNoShow = (p: { attendance?: string | null; notes?: string | null }): boolean =>
  p.attendance ? p.attendance === 'no_show' : /\btopi\b/i.test(p.notes || '');

/** Reads `attendance` from a request body: only the two known values, anything else is ignored. */
export const parseAttendance = (v: unknown): 'played' | 'no_show' | undefined =>
  v === 'played' || v === 'no_show' ? v : undefined;

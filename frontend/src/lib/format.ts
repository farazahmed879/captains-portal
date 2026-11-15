/** Format a number with thousands separators, e.g. 15000 -> "15,000" */
export const formatNumber = (val?: number | null) => (val || 0).toLocaleString('en-US');

/** Format a number as Pakistani Rupees, e.g. 15000 -> "Rs. 15,000" */
export const formatCurrency = (val?: number | null) => `Rs. ${formatNumber(val)}`;

/** Convert snake_case enum values to Title Case, e.g. "all_rounder" -> "All Rounder" */
export const formatLabel = (val?: string | null) =>
  val ? val.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Format a date string, Date object, or timestamp with short month name, e.g. "03 Nov 2026"
 */
export const formatDate = (
  val?: string | Date | number | null,
  fallback = '-'
): string => {
  if (!val) return fallback;

  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    const [y, m, d] = val.trim().split('-').map(Number);
    const monthName = SHORT_MONTHS[m - 1];
    if (monthName && d && y) {
      return `${String(d).padStart(2, '0')} ${monthName} ${y}`;
    }
  }

  const date = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(date.getTime())) return fallback;

  const day = String(date.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
};

/**
 * Format a date with short weekday and short month name, e.g. "Tue, 03 Nov 2026"
 */
export const formatDateWithDay = (
  val?: string | Date | number | null,
  fallback = '-'
): string => {
  if (!val) return fallback;

  const date =
    typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())
      ? (() => {
          const [y, m, d] = val.trim().split('-').map(Number);
          return new Date(y, m - 1, d);
        })()
      : val instanceof Date
      ? val
      : new Date(val);

  if (Number.isNaN(date.getTime())) return fallback;

  const weekday = SHORT_WEEKDAYS[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
};

/** Short money figure for chart axes and labels, e.g. 1500 -> "1.5K", 250000 -> "250K", 1200000 -> "1.2M". */
export const formatCompact = (val?: number | null): string => {
  const n = val || 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  const trim = (x: number) => (x >= 100 ? Math.round(x).toString() : x.toFixed(1).replace(/\.0$/, ''));
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)}K`;
  return `${sign}${Math.round(abs)}`;
};

/** "2026-07" -> "Jul" (or "Jul 2026" with the year), for chart month labels. */
export const formatMonthKey = (key: string, withYear = false): string => {
  const [y, m] = key.split('-').map(Number);
  const name = SHORT_MONTHS[(m || 1) - 1] || key;
  return withYear ? `${name} ${y}` : name;
};

/** Signed money, sign before the currency: 9000 -> "+Rs. 9,000", -5400 -> "−Rs. 5,400", 0 -> "Rs. 0". */
export const formatSignedCurrency = (val?: number | null): string => {
  const n = val || 0;
  if (n === 0) return formatCurrency(0);
  return `${n > 0 ? '+' : '−'}${formatCurrency(Math.abs(n))}`;
};

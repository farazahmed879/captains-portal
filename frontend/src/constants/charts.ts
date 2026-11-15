/**
 * Chart colours. Each colour has one meaning across the whole dashboard:
 * blue = money in / profit, orange = money out, red = loss.
 * Checked with the dataviz palette validator (CVD-safe, >= 3:1 on white).
 */
export const CHART_COLORS = {
  moneyIn: '#2a78d6',
  moneyOut: '#eb6834',
  profit: '#2a78d6',
  loss: '#e34948',
  grid: '#e2e8f0',
  axis: '#cbd5e1',
} as const;

export const CHART_SIZES = {
  /** Plot height of the cash-flow column chart. */
  columnHeight: 190,
  /** Columns and bars never get thicker than this, so leftover space stays air. */
  maxBarThickness: 24,
  /** Gap between the two columns of one month. */
  pairGap: 2,
} as const;

/**
 * Categorical palette for parts of a whole (cost heads, tournaments, results), used in this fixed
 * order and never cycled. Validated adjacent-pair CVD-safe; aqua / yellow / magenta are below 3:1 on
 * white, so charts using them always show labels plus the table view.
 */
export const CATEGORICAL_COLORS = [
  '#2a78d6', // blue
  '#eb6834', // orange
  '#1baf7a', // aqua
  '#eda100', // yellow
  '#e87ba4', // magenta
  '#008300', // green
  '#6250d6', // violet
  '#e34948', // red
] as const;

/** Text colour for a label printed inside a categorical fill (near-black only on yellow). */
export const labelColorOn = (fill: string) => (fill === '#eda100' ? '#0b0b0b' : '#ffffff');

/** More parts than colours fold into one grey "Other" part. */
export const OTHER_COLOR = '#94a3b8';

/** Fixed colours per meaning on the detail pages (each set validated as a sequence). */
export const FEE_COLORS = { paid: '#2a78d6', due: '#e34948' } as const;
export const TOURNAMENT_IN_COLORS = {
  playerFees: '#2a78d6',
  sponsors: '#1baf7a',
  tournamentPrize: '#008300',
  matchPrizes: '#e87ba4',
} as const;
export const TOURNAMENT_OUT_COLORS = {
  advance: '#eb6834',
  matchCosts: '#6250d6',
  expenses: '#eda100',
} as const;
export const RESULT_COLORS = {
  won: '#2a78d6',
  lost: '#e34948',
  draw: '#eda100',
  tied: '#6250d6',
} as const;

/** How many matches / months the detail-page column charts show. */
export const DETAIL_CHART_LIMITS = {
  matches: 10,
  months: 12,
} as const;

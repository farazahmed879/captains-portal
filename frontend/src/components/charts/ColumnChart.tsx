'use client';

import React, { useState } from 'react';
import { useElementWidth } from '../../lib/useElementWidth';
import { formatCompact, formatCurrency } from '../../lib/format';
import { CHART_COLORS, CHART_SIZES } from '../../constants/charts';
import styles from './Charts.module.css';

export interface ColumnSeries {
  key: string;
  label: string;
  color: string;
}

export interface ColumnDatum {
  key: string;
  /** Short axis label, e.g. "Jul" or "24 Oct". */
  label: string;
  /** Tooltip heading, e.g. "Oct 2026" or "vs Lords CC · 24 Oct". */
  title?: string;
  values: Record<string, number>;
}

export interface ColumnChartProps {
  data: ColumnDatum[];
  series: ColumnSeries[];
  /** grouped = side-by-side columns; stacked = one column split into parts (total = sum). */
  mode?: 'grouped' | 'stacked';
  format?: 'money' | 'count';
  /** Extra tooltip lines below the series, e.g. a net figure. */
  tooltipExtra?: (d: ColumnDatum) => { label: string; value: string }[];
  ariaLabel: string;
  height?: number;
}

const PAD = { top: 8, right: 4, bottom: 24, left: 40 };
const TICK_COUNT = 4;
const GAP = CHART_SIZES.pairGap;

/** Rounds the axis up to a clean step (1, 2, 2.5, 5 × 10ⁿ) so ticks read 0 / 50K / 100K … */
const niceScale = (max: number, integer: boolean) => {
  if (max <= 0) return { top: TICK_COUNT, step: 1 };
  const raw = max / TICK_COUNT;
  const pow = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || raw;
  if (integer) step = Math.max(1, Math.ceil(step));
  return { top: step * TICK_COUNT, step };
};

/** Column with a 4px rounded data end and a square base (rounded = false for lower stacked parts). */
const columnPath = (x: number, y: number, w: number, h: number, rounded = true) => {
  if (h <= 0) return '';
  if (!rounded) return `M${x},${y} H${x + w} V${y + h} H${x} Z`;
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
};

/**
 * Vertical columns on one shared axis (never two y-scales). Hover / focus on a whole column band
 * (a bigger target than the marks) shows every series for it.
 */
export const ColumnChart: React.FC<ColumnChartProps> = ({
  data,
  series,
  mode = 'grouped',
  format = 'money',
  tooltipExtra,
  ariaLabel,
  height = CHART_SIZES.columnHeight,
}) => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const fmt = (v: number) => (format === 'money' ? formatCurrency(v) : `${v}`);
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const rowMax = (d: ColumnDatum) =>
    mode === 'stacked'
      ? series.reduce((acc, s) => acc + Math.max(0, d.values[s.key] || 0), 0)
      : Math.max(...series.map((s) => d.values[s.key] || 0));
  const { top, step } = niceScale(Math.max(0, ...data.map(rowMax)), format === 'count');
  const y = (v: number) => PAD.top + plotH - (Math.max(0, v) / top) * plotH;
  const band = data.length ? plotW / data.length : 0;
  const groups = mode === 'stacked' ? 1 : series.length;
  const colW = Math.max(4, Math.min(CHART_SIZES.maxBarThickness, (band * 0.62 - GAP * (groups - 1)) / groups));
  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => i * step);
  // Skip axis labels when they'd collide (roughly 34px per label).
  const labelEvery = Math.max(1, Math.ceil(34 / Math.max(band, 1)));
  const current = active !== null ? data[active] : null;

  return (
    <div ref={ref} className={styles.plot} onMouseLeave={() => setActive(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel}>
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke={t === 0 ? CHART_COLORS.axis : CHART_COLORS.grid}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className={styles.tick}>
                {format === 'money' ? formatCompact(t) : t}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const bandX = PAD.left + band * i;
            const cx = bandX + band / 2;
            let marks: React.ReactNode;
            if (mode === 'stacked') {
              // Bottom-up; a 2px surface gap separates parts; only the top part gets the rounded end.
              const visible = series.filter((s) => (d.values[s.key] || 0) > 0);
              let base = 0;
              marks = visible.map((s, k) => {
                const v = d.values[s.key] || 0;
                const yTop = y(base + v);
                const yBottom = y(base) - (k > 0 ? GAP : 0);
                base += v;
                return (
                  <path
                    key={s.key}
                    d={columnPath(cx - colW / 2, yTop, colW, yBottom - yTop, k === visible.length - 1)}
                    fill={s.color}
                  />
                );
              });
            } else {
              const groupW = colW * groups + GAP * (groups - 1);
              marks = series.map((s, k) => {
                const v = d.values[s.key] || 0;
                const x = cx - groupW / 2 + k * (colW + GAP);
                return <path key={s.key} d={columnPath(x, y(v), colW, y(0) - y(v))} fill={s.color} />;
              });
            }
            const summary = series.map((s) => `${s.label} ${fmt(d.values[s.key] || 0)}`).join(', ');
            return (
              <g key={d.key}>
                {active === i && <rect x={bandX} y={PAD.top} width={band} height={plotH} className={styles.bandWash} />}
                {marks}
                {i % labelEvery === 0 && (
                  <text x={cx} y={height - 6} textAnchor="middle" className={styles.tick}>
                    {d.label}
                  </text>
                )}
                <rect
                  x={bandX}
                  y={PAD.top}
                  width={band}
                  height={plotH + PAD.bottom}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${d.title || d.label}: ${summary}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={styles.hit}
                />
              </g>
            );
          })}
        </svg>
      )}

      {current && active !== null && (
        <div
          className={styles.tooltip}
          // Beside the hovered column, never on top of it: right of it in the left half, left of it otherwise.
          style={
            PAD.left + band * active + band / 2 < width / 2
              ? { left: PAD.left + band * (active + 1) + 4, top: PAD.top }
              : { right: width - (PAD.left + band * active) + 4, top: PAD.top }
          }
          role="status"
        >
          <div className={styles.tooltipTitle}>{current.title || current.label}</div>
          {series.map((s) => (
            <div key={s.key} className={styles.tooltipRow}>
              <span className={styles.swatch} style={{ background: s.color }} />
              {s.label} <strong>{fmt(current.values[s.key] || 0)}</strong>
            </div>
          ))}
          {tooltipExtra?.(current).map((line) => (
            <div key={line.label} className={`${styles.tooltipRow} ${styles.tooltipNet}`}>
              {line.label} <strong>{line.value}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

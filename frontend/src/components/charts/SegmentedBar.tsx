'use client';

import React from 'react';
import { useElementWidth } from '../../lib/useElementWidth';
import { formatCompact, formatCurrency } from '../../lib/format';
import { CATEGORICAL_COLORS, OTHER_COLOR, labelColorOn } from '../../constants/charts';
import styles from './Charts.module.css';

export interface Segment {
  label: string;
  value: number;
  /** Optional fixed colour; otherwise the next categorical colour in order. */
  color?: string;
}

export interface SegmentedBarProps {
  segments: Segment[];
  /** Stretch the bar to this total instead of its own (to compare two bars on one scale). */
  scaleTotal?: number;
  /** How values read in the legend and tooltips. */
  format?: 'money' | 'count';
  /** Name shown before the bar, e.g. "Money in". */
  caption?: string;
  /** Hide the legend (e.g. when a sibling bar already shows the same legend). */
  hideLegend?: boolean;
}

const MAX_PARTS = CATEGORICAL_COLORS.length;
const LABEL_MIN_PX = 34; // a block narrower than this prints no share label

/** Assigns colours in fixed order and folds anything past the palette into "Other". */
export const colorSegments = (segments: Segment[]): Required<Segment>[] => {
  const parts = segments.filter((s) => s.value > 0);
  const head = parts.length > MAX_PARTS ? parts.slice(0, MAX_PARTS - 1) : parts;
  const colored = head.map((s, i) => ({ ...s, color: s.color || CATEGORICAL_COLORS[i] }));
  if (parts.length > MAX_PARTS) {
    const rest = parts.slice(MAX_PARTS - 1).reduce((acc, s) => acc + s.value, 0);
    colored.push({ label: 'Other', value: rest, color: OTHER_COLOR });
  }
  return colored;
};

/**
 * One whole split into parts (tall segmented bar): widths proportional to the values, share printed
 * inside blocks that fit it, names and amounts in the legend. Hover / focus gives each part's details.
 */
export const SegmentedBar: React.FC<SegmentedBarProps> = ({
  segments,
  scaleTotal,
  format = 'money',
  caption,
  hideLegend = false,
}) => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const parts = colorSegments(segments);
  const total = parts.reduce((acc, s) => acc + s.value, 0);
  const scale = Math.max(scaleTotal || 0, total);
  const fmt = (v: number) => (format === 'money' ? formatCurrency(v) : `${v}`);
  const fmtShort = (v: number) => (format === 'money' ? formatCompact(v) : `${v}`);

  return (
    <div className={styles.segWrap}>
      {caption && (
        <div className={styles.segCaption}>
          <span>{caption}</span>
          <strong>{fmt(total)}</strong>
        </div>
      )}
      <div ref={ref} className={styles.segTrack} style={{ width: scale > 0 ? `${(total / scale) * 100}%` : 0 }}>
        {parts.map((p) => {
          const share = total > 0 ? Math.round((p.value / total) * 100) : 0;
          const px = total > 0 ? (p.value / total) * width : 0;
          const tip = `${p.label}: ${fmt(p.value)} (${share}%)`;
          return (
            <span
              key={p.label}
              className={styles.segBlock}
              style={{ flexGrow: p.value, background: p.color, color: labelColorOn(p.color) }}
              title={tip}
              aria-label={tip}
              tabIndex={0}
            >
              {px >= LABEL_MIN_PX ? `${share}%` : ''}
            </span>
          );
        })}
      </div>
      {!hideLegend && (
        <ul className={styles.segLegend}>
          {parts.map((p) => (
            <li key={p.label}>
              <span className={styles.swatch} style={{ background: p.color }} aria-hidden />
              <span className={styles.segLegendLabel}>{p.label}</span>
              <span className={styles.segLegendValue}>{fmtShort(p.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

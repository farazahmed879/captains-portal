'use client';

import React from 'react';
import { formatCompact, formatCurrency } from '../../lib/format';
import styles from './Charts.module.css';

export interface BarListItem {
  label: string;
  value: number;
}

export interface BarListProps {
  items: BarListItem[];
  color: string;
  /** Show each bar's share of the total next to its amount. */
  showShare?: boolean;
}

/**
 * Horizontal bars for one series (magnitude by category): one hue, biggest first,
 * value in its own column so bar lengths stay true to scale. Hover / focus shows the exact amount and share.
 */
export const BarList: React.FC<BarListProps> = ({ items, color, showShare = false }) => {
  const max = Math.max(...items.map((i) => i.value), 0);
  const total = items.reduce((acc, i) => acc + i.value, 0);

  return (
    <ul className={styles.barList}>
      {items.map((item) => {
        const pct = max > 0 ? (item.value / max) * 100 : 0;
        const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
        const tip = `${item.label}: ${formatCurrency(item.value)} (${share}% of total)`;
        return (
          <li
            key={item.label}
            className={`${styles.barRow} ${showShare ? styles.barRowShare : ''}`}
            title={tip}
            tabIndex={0}
            aria-label={tip}
          >
            <span className={styles.barLabel}>{item.label}</span>
            <span className={styles.barTrack}>
              <span className={styles.bar} style={{ width: `${pct}%`, background: color }} />
            </span>
            <span className={styles.barValue}>
              {formatCompact(item.value)}
              {showShare && <span className={styles.barShare}>{share === 0 && item.value > 0 ? '<1' : share}%</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

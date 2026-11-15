'use client';

import React from 'react';
import Link from 'next/link';
import { formatCompact, formatCurrency } from '../../lib/format';
import styles from './Charts.module.css';

export interface DivergingItem {
  id: string;
  label: string;
  value: number;
  href?: string;
  /** Extra text for the hover label, e.g. "in Rs. 25,300 · out Rs. 40,000". */
  detail?: string;
}

export interface DivergingBarListProps {
  items: DivergingItem[];
  positiveColor: string;
  negativeColor: string;
}

/**
 * Profit / loss bars from a shared zero line: gains grow right, losses grow left.
 * The signed value sits in its own column so it never runs off the card; rows link to the item.
 */
export const DivergingBarList: React.FC<DivergingBarListProps> = ({ items, positiveColor, negativeColor }) => {
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 0);

  return (
    <ul className={styles.barList}>
      {items.map((item) => {
        const pct = max > 0 ? (Math.abs(item.value) / max) * 50 : 0;
        const positive = item.value >= 0;
        const tip = `${item.label}: ${positive ? 'profit' : 'loss'} ${formatCurrency(Math.abs(item.value))}${
          item.detail ? ` (${item.detail})` : ''
        }`;
        const content = (
          <>
            <span className={styles.barLabel}>{item.label}</span>
            <span className={styles.divTrack}>
              <span className={styles.zeroLine} aria-hidden />
              <span
                className={`${styles.divBar} ${positive ? styles.divBarPos : styles.divBarNeg}`}
                style={{ width: `${pct}%`, background: positive ? positiveColor : negativeColor }}
              />
            </span>
            <span className={styles.divValue}>
              {item.value > 0 ? '+' : ''}
              {formatCompact(item.value)}
            </span>
          </>
        );
        return (
          <li key={item.id}>
            {item.href ? (
              <Link href={item.href} className={`${styles.divRow} ${styles.rowLink}`} title={tip} aria-label={tip}>
                {content}
              </Link>
            ) : (
              <span className={styles.divRow} title={tip} tabIndex={0} aria-label={tip}>
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
};

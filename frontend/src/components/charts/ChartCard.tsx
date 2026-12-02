'use client';

import React, { useState } from 'react';
import styles from './Charts.module.css';

export interface ChartLegendItem {
  label: string;
  color: string;
}

export interface ChartTable {
  columns: string[];
  /** Cells as display strings; the first column is the row name, the rest are numbers (right-aligned). */
  rows: string[][];
}

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  /** Shown for charts with two or more series. */
  legend?: ChartLegendItem[];
  /** Key figures for the whole chart, shown under the title (e.g. totals for the period). */
  summary?: { label: string; value: string; tone?: 'positive' | 'negative' }[];
  /** The same numbers as a table, for reading exact values (and for screen readers). */
  table: ChartTable;
  isEmpty?: boolean;
  emptyText?: string;
  className?: string;
  children: React.ReactNode;
}

/** Frame for every dashboard chart: title, legend, Chart / Table switch. */
export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  legend,
  summary,
  table,
  isEmpty = false,
  emptyText = 'No data yet.',
  className = '',
  children,
}) => {
  const [view, setView] = useState<'chart' | 'table'>('chart');

  return (
    <section className={`${styles.card} ${className}`.trim()}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h3 className={styles.title}>{title}</h3>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {!isEmpty && (
          <div className={styles.viewSwitch} role="group" aria-label={`${title} view`}>
            {(['chart', 'table'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={`${styles.viewBtn} ${view === v ? styles.viewBtnActive : ''}`}
                aria-pressed={view === v}
                onClick={() => setView(v)}
              >
                {v === 'chart' ? 'Chart' : 'Table'}
              </button>
            ))}
          </div>
        )}
      </header>

      {summary && summary.length > 0 && !isEmpty && (
        <dl className={styles.summary}>
          {summary.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd className={s.tone === 'positive' ? styles.toneUp : s.tone === 'negative' ? styles.toneDown : undefined}>
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {legend && legend.length > 1 && !isEmpty && view === 'chart' && (
        <ul className={styles.legend}>
          {legend.map((item) => (
            <li key={item.label}>
              <span className={styles.swatch} style={{ background: item.color }} aria-hidden />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <div className={styles.body}>
        {isEmpty ? (
          <p className={styles.empty}>{emptyText}</p>
        ) : view === 'chart' ? (
          children
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {table.columns.map((c, i) => (
                    <th key={c} className={i > 0 ? styles.num : undefined}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (
                      <td key={i} className={i > 0 ? styles.num : undefined}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

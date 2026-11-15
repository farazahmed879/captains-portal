import React from 'react';
import Link from 'next/link';
import { Badge } from '../ui';
import { formatCurrency, formatLabel } from '../../lib/format';
import { getMatchResultVariant } from '../../constants/badgeVariants';
import { MatchResult } from '../../constants/enums';
import styles from './SidePanelCard.module.css';

export interface RecentMatch {
  _id: string;
  matchDate: string;
  opponentTeam: string;
  venue?: string;
  matchType?: string;
  tournamentName?: string | null;
  tournamentStage?: string | null;
  result?: string;
  teamScore?: string | null;
  opponentScore?: string | null;
  squadSize?: number;
  collected?: number;
  pendingDue?: number;
  net?: number;
}

export interface RecentMatchesCardProps {
  matches: RecentMatch[];
  isLoading?: boolean;
}

/** How many rows the card shows (the API sends the same number). */
const RECENT_MATCHES_COUNT = 5;

const DECIDED_RESULTS: string[] = [MatchResult.WON, MatchResult.LOST, MatchResult.DRAW, MatchResult.TIED];

/** One-letter form guide, e.g. W L W W D. */
const FORM_LETTER: Record<string, string> = {
  [MatchResult.WON]: 'W',
  [MatchResult.LOST]: 'L',
  [MatchResult.DRAW]: 'D',
  [MatchResult.TIED]: 'T',
};

const dayAndMonth = (iso: string) => {
  const d = new Date(iso);
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleString('en-US', { month: 'short' }),
  };
};

/** Dashboard side panel: the last five matches played, newest first; each row opens its match page. */
export const RecentMatchesCard: React.FC<RecentMatchesCardProps> = ({ matches, isLoading = false }) => {
  const decided = matches.filter((m) => m.result && DECIDED_RESULTS.includes(m.result));

  return (
    <section className={styles.card} aria-labelledby="recent-matches-title">
      <header className={styles.header}>
        <div>
          <h3 id="recent-matches-title" className={styles.title}>
            Recent matches
          </h3>
          <p className={styles.subtitle}>Last {RECENT_MATCHES_COUNT} played</p>
        </div>
        {decided.length > 0 && (
          <div className={styles.form} aria-label="Recent form, newest first">
            {decided.map((m) => (
              <span
                key={m._id}
                className={`${styles.formDot} ${styles[`form_${m.result}`] || ''}`}
                title={formatLabel(m.result)}
              >
                {FORM_LETTER[m.result as string]}
              </span>
            ))}
          </div>
        )}
      </header>

      {isLoading ? (
        <ul className={styles.list}>
          {Array.from({ length: RECENT_MATCHES_COUNT }).map((_, i) => (
            <li key={i} className={styles.skeletonRow} />
          ))}
        </ul>
      ) : matches.length === 0 ? (
        <p className={styles.empty}>No matches played yet.</p>
      ) : (
        <ul className={styles.list}>
          {matches.map((m) => {
            const { day, month } = dayAndMonth(m.matchDate);
            const hasResult = Boolean(m.result && DECIDED_RESULTS.includes(m.result));
            const context = m.tournamentName
              ? [m.tournamentName, m.tournamentStage && formatLabel(m.tournamentStage)]
                  .filter(Boolean)
                  .join(' · ')
              : 'Friendly';
            const score =
              m.teamScore || m.opponentScore
                ? `${m.teamScore || '—'} vs ${m.opponentScore || '—'}`
                : null;
            const net = m.net || 0;

            return (
              <li key={m._id}>
                <Link href={`/matches/${m._id}`} className={styles.row}>
                  <span className={styles.date}>
                    <span className={styles.day}>{day}</span>
                    <span className={styles.month}>{month}</span>
                  </span>

                  <span className={styles.main}>
                    <span className={styles.opponent}>vs {m.opponentTeam}</span>
                    <span className={styles.meta}>{context}</span>
                    {score && <span className={styles.meta}>{score}</span>}
                  </span>

                  <span className={styles.side}>
                    {hasResult ? (
                      <Badge variant={getMatchResultVariant(m.result)} className={styles.result}>
                        {formatLabel(m.result)}
                      </Badge>
                    ) : (
                      <span className={styles.noResult}>No result</span>
                    )}
                    <span
                      className={`${styles.net} ${net < 0 ? styles.negative : ''}`}
                      title="Fees collected + prizes − match costs"
                    >
                      {net > 0 ? '+' : ''}
                      {formatCurrency(net)}
                    </span>
                    {(m.pendingDue || 0) > 0 && (
                      <span className={styles.due}>{formatCurrency(m.pendingDue)} due</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <footer className={styles.footer}>
        <Link href="/matches" className={styles.footerLink}>
          All matches →
        </Link>
      </footer>
    </section>
  );
};

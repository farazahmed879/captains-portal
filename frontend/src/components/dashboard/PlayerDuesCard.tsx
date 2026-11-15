import React, { useState } from 'react';
import Link from 'next/link';
import { Avatar } from '../ui';
import { formatCurrency } from '../../lib/format';
import { DASHBOARD_LIST_LIMIT } from '../../constants';
import styles from './SidePanelCard.module.css';

export interface PlayerWithDues {
  _id: string;
  name: string;
  phone?: string | null;
  jerseyNumber?: number | string | null;
  pendingDue: number;
  unpaidMatches: number;
}

export interface PlayerDuesCardProps {
  players: PlayerWithDues[];
  isLoading?: boolean;
}

/** Dashboard side panel: every player who still owes match fees, biggest due first. */
export const PlayerDuesCard: React.FC<PlayerDuesCardProps> = ({ players, isLoading = false }) => {
  const [showAll, setShowAll] = useState(false);
  const total = players.reduce((acc, p) => acc + (p.pendingDue || 0), 0);
  const visible = showAll ? players : players.slice(0, DASHBOARD_LIST_LIMIT);

  return (
    <section className={styles.card} aria-labelledby="player-dues-title">
      <header className={styles.header}>
        <div>
          <h3 id="player-dues-title" className={styles.title}>
            Pending dues
          </h3>
          <p className={styles.subtitle}>
            {players.length} {players.length === 1 ? 'player' : 'players'} owe match fees
          </p>
        </div>
        {total > 0 && (
          <div className={styles.headerTotal}>
            <div className={styles.headerTotalValue}>{formatCurrency(total)}</div>
            <div className={styles.headerTotalLabel}>total due</div>
          </div>
        )}
      </header>

      {isLoading ? (
        <ul className={styles.list}>
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className={styles.skeletonRow} />
          ))}
        </ul>
      ) : players.length === 0 ? (
        <p className={styles.empty}>Everyone has paid. No dues pending.</p>
      ) : (
        <ul className={styles.list}>
          {visible.map((p) => (
            <li key={p._id}>
              <Link href={`/players/${p._id}`} className={`${styles.row} ${styles.personRow}`}>
                <Avatar name={p.name} size="sm" />
                <span className={styles.main}>
                  <span className={styles.opponent}>{p.name}</span>
                  <span className={styles.meta}>
                    {p.unpaidMatches} unpaid {p.unpaidMatches === 1 ? 'match' : 'matches'}
                    {p.phone ? ` · ${p.phone}` : ''}
                  </span>
                </span>
                <span className={styles.amountDue}>{formatCurrency(p.pendingDue)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <footer className={`${styles.footer} ${styles.footerSplit}`}>
        {players.length > DASHBOARD_LIST_LIMIT ? (
          <button type="button" className={styles.textBtn} onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Show less' : `Show all ${players.length}`}
          </button>
        ) : (
          <span />
        )}
        <Link href="/players" className={styles.footerLink}>
          All players →
        </Link>
      </footer>
    </section>
  );
};

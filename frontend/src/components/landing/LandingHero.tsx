import React from 'react';
import Link from 'next/link';
import { LandingAuthButton } from './LandingAuthButton';
import { LandingPhoto } from './LandingPhoto';
import styles from './landing.module.css';

/** Illustration only: what a match's squad-fee card looks like inside the portal. */
const SAMPLE_SQUAD = [
  { name: 'Ali Raza', initials: 'AR', status: 'Paid', amount: 'Rs. 1,200' },
  { name: 'Hamza Khan', initials: 'HK', status: 'Paid', amount: 'Rs. 1,200' },
  { name: 'Usman Tariq', initials: 'UT', status: 'Due', amount: 'Rs. 1,200' },
];

function SampleFeeCard() {
  return (
    <div className={styles.mockCard} aria-hidden="true">
      <div className={styles.mockHead}>
        <div>
          <div className={styles.mockTitle}>Squad fees</div>
          <div className={styles.mockSub}>Match vs Lords CC · Sat</div>
        </div>
        <span className={styles.mockPill}>11 players</span>
      </div>
      <ul className={styles.mockList}>
        {SAMPLE_SQUAD.map((p) => (
          <li key={p.name} className={styles.mockRow}>
            <span className={styles.mockAvatar}>{p.initials}</span>
            <span className={styles.mockName}>{p.name}</span>
            <span className={p.status === 'Paid' ? styles.mockPaid : styles.mockDue}>{p.status}</span>
            <span className={styles.mockAmount}>{p.amount}</span>
          </li>
        ))}
      </ul>
      <div className={styles.mockFoot}>
        <span>
          Collected <strong>Rs. 9,600</strong>
        </span>
        <span className={styles.mockDueText}>Rs. 3,600 due</span>
      </div>
    </div>
  );
}

export function LandingHero() {
  return (
    <section className={styles.hero}>
      <div className={`${styles.container} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>For cricket captains, treasurers & players</p>
          <h1 className={styles.heroTitle}>Every rupee of your squad, accounted for.</h1>
          <p className={styles.heroLead}>
            Match fees, tournament entries, sponsors and player dues in one place. Captains see who has paid, and every
            player can check their own ledger on their phone.
          </p>
          <div className={styles.heroActions}>
            <LandingAuthButton size="hero" />
            <Link href="/register" className={`${styles.btn} ${styles.btnGhost} ${styles.btnLg}`}>
              Create a club account
            </Link>
          </div>
          <p className={styles.heroNote}>Works in the browser. Install it on your phone like an app.</p>
        </div>

        <div className={styles.heroVisual}>
          <div className={styles.heroPhotoFrame}>
            <LandingPhoto />
            <div className={styles.heroPhotoShade} />
          </div>
          <SampleFeeCard />
        </div>
      </div>
    </section>
  );
}

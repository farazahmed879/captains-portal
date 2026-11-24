import React from 'react';
import Link from 'next/link';
import { Bell, Smartphone, Trophy, Users, Wallet, Handshake, Phone, ListChecks } from 'lucide-react';
import { LandingAuthButton } from './LandingAuthButton';
import styles from './landing.module.css';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Match fees',
    text: 'Set the fee for each match, tick who paid, and see what is still due before the toss.',
  },
  {
    icon: Users,
    title: 'Player ledgers',
    text: 'Every player has a running ledger: fees, payments and refunds, grouped by tournament.',
  },
  {
    icon: Trophy,
    title: 'Tournament budgets',
    text: 'Entry fees, ground costs and prize money in one view, with profit or loss per tournament.',
  },
  {
    icon: Handshake,
    title: 'Sponsors',
    text: 'Record sponsor money in and payouts out, and see what each sponsor has funded.',
  },
  {
    icon: Bell,
    title: 'Reminders',
    text: 'Players hear when they are picked, and you can nudge anyone who owes, in the app or on WhatsApp.',
  },
  {
    icon: Smartphone,
    title: 'On every phone',
    text: 'Install it on Android or iPhone in one tap. It works the same on a laptop.',
  },
];

const STEPS = [
  { title: 'Add your squad', text: 'Create your club and add players with their phone numbers.' },
  { title: 'Record each match', text: 'Pick the squad, set the fee and mark payments as they come in.' },
  { title: 'Stay square', text: 'Dues, tournament costs and sponsor money stay up to date for everyone.' },
];

export function LandingFeatures() {
  return (
    <section id="features" className={styles.section}>
      <div className={styles.container}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrowDark}>Features</p>
          <h2 className={styles.sectionTitle}>Everything a club treasurer keeps track of</h2>
          <p className={styles.sectionLead}>No more spreadsheets or notebook pages after every match.</p>
        </div>
        <div className={styles.featureGrid}>
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className={styles.feature}>
              <span className={styles.featureIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className={styles.featureTitle}>{title}</h3>
              <p className={styles.featureText}>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingSteps() {
  return (
    <section id="how-it-works" className={`${styles.section} ${styles.sectionMuted}`}>
      <div className={styles.container}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrowDark}>How it works</p>
          <h2 className={styles.sectionTitle}>Set up once, then just play</h2>
        </div>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={styles.stepNum}>{i + 1}</span>
              <h3 className={styles.featureTitle}>{s.title}</h3>
              <p className={styles.featureText}>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LandingPlayers() {
  return (
    <section id="players" className={styles.section}>
      <div className={`${styles.container} ${styles.playersGrid}`}>
        <div>
          <p className={styles.eyebrowDark}>For players</p>
          <h2 className={styles.sectionTitle}>Your fees, on your phone</h2>
          <p className={styles.sectionLead}>
            When your captain turns on your sign-in, you can log in with your phone number and see only your own
            ledger: what you owe, what you have paid, and the matches you were picked for.
          </p>
          <div className={styles.heroActions}>
            <Link href="/login" className={`${styles.btn} ${styles.btnPrimary}`}>
              Player log in
            </Link>
          </div>
        </div>
        <ul className={styles.checkList}>
          <li>
            <Phone size={18} aria-hidden="true" />
            Sign in with the phone number your captain registered
          </li>
          <li>
            <ListChecks size={18} aria-hidden="true" />
            See your dues match by match, nobody else&apos;s
          </li>
          <li>
            <Bell size={18} aria-hidden="true" />
            Get a notification when you are picked in the squad
          </li>
        </ul>
      </div>
    </section>
  );
}

export function LandingCta() {
  return (
    <section className={styles.cta}>
      <div className={`${styles.container} ${styles.ctaInner}`}>
        <div>
          <h2 className={styles.ctaTitle}>Ready for the next match?</h2>
          <p className={styles.ctaText}>Log in to your club, or set up a new one in a minute.</p>
        </div>
        <div className={styles.heroActions}>
          <LandingAuthButton size="hero" />
          <Link href="/register" className={`${styles.btn} ${styles.btnOnDark} ${styles.btnLg}`}>
            Create a club account
          </Link>
        </div>
      </div>
    </section>
  );
}

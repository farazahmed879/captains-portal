import React from 'react';
import Link from 'next/link';
import { ASSETS, APP_INFO } from '../../constants';
import { LandingAuthButton } from './LandingAuthButton';
import styles from './landing.module.css';

const LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#players', label: 'For players' },
];

/** Sticky top bar of the public home page, with the Log in button on the right. */
export function LandingNav() {
  return (
    <header className={styles.nav}>
      <div className={`${styles.container} ${styles.navInner}`}>
        <Link href="/" className={styles.brand} aria-label={`${APP_INFO.name} home`}>
          <img src={ASSETS.LOGO} alt="" className={styles.brandLogo} />
          <span>{APP_INFO.name}</span>
        </Link>
        <nav className={styles.navLinks} aria-label="Page sections">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <LandingAuthButton />
      </div>
    </header>
  );
}

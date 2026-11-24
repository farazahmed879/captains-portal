import React from 'react';
import Link from 'next/link';
import { ASSETS, APP_INFO } from '../../constants';
import styles from './landing.module.css';

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.container} ${styles.footerInner}`}>
        <div className={styles.brand}>
          <img src={ASSETS.LOGO} alt="" className={styles.brandLogo} />
          <span>{APP_INFO.name}</span>
        </div>
        <nav className={styles.footerLinks} aria-label="Footer">
          <Link href="/login">Log in</Link>
          <Link href="/register">Create account</Link>
          <a href="mailto:support@captainsportal.local">Get help</a>
        </nav>
        <p className={styles.footerCopy}>© {new Date().getFullYear()} {APP_INFO.name}</p>
      </div>
    </footer>
  );
}

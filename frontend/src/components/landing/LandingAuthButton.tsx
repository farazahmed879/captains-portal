'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useAuth, homePathFor } from '../../lib/auth';
import styles from './landing.module.css';

interface LandingAuthButtonProps {
  /** 'nav': compact button in the top bar; 'hero': large call to action. */
  size?: 'nav' | 'hero';
}

/** "Log in" for visitors; "Open dashboard" (or a player's own ledger) once signed in. */
export function LandingAuthButton({ size = 'nav' }: LandingAuthButtonProps) {
  const { user, isLoading } = useAuth();
  const signedIn = !isLoading && !!user;
  const className = `${styles.btn} ${styles.btnPrimary} ${size === 'hero' ? styles.btnLg : ''}`;

  return (
    <Link href={signedIn ? homePathFor(user) : '/login'} className={className}>
      {signedIn ? (user?.role === 'player' ? 'Open my ledger' : 'Open dashboard') : 'Log in'}
      <ArrowRight size={size === 'hero' ? 18 : 16} aria-hidden="true" />
    </Link>
  );
}

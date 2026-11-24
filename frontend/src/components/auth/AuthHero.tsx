'use client';

import React from 'react';
import Link from 'next/link';
import { ASSETS } from '../../constants';
import { LOGIN_IMAGE_URL, usePhotoWithFallback } from '../../lib/appearance';

export interface AuthBadge {
  icon?: React.ReactNode;
  text: string;
}

export interface AuthHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description: string;
  /** Fixed photo; by default the admin-chosen one (Settings → Login screen), else the built-in one. */
  imageSrc?: string;
  imageAlt?: string;
  badges?: AuthBadge[];
}

/** Photo panel of the sign-in / register pages: brand on top, pitch line at the bottom. */
export const AuthHero: React.FC<AuthHeroProps> = ({
  eyebrow = 'Built for cricket captains & clubs',
  title,
  description,
  imageSrc,
  imageAlt = '',
  badges = [],
}) => {
  const photo = usePhotoWithFallback(imageSrc || LOGIN_IMAGE_URL, ASSETS.CRICKET_HERO);
  return (
    <aside className="auth-photo-panel">
      {/* Decorative: the panel's text says what the page is about */}
      <img ref={photo.ref} src={photo.src} onError={photo.onError} alt={imageAlt} className="auth-photo-img" />
      <div className="auth-photo-shade" aria-hidden="true" />

      <Link href="/" className="auth-photo-brand">
        <span className="auth-brand-badge">
          <img src={ASSETS.LOGO} alt="" className="auth-brand-img" />
        </span>
        <span className="auth-brand-name">Captains Portal</span>
      </Link>

      <div className="auth-photo-copy">
        {eyebrow && <div className="auth-eyebrow">{eyebrow}</div>}
        <h1 className="auth-hero-title">{title}</h1>
        <p className="auth-hero-desc">{description}</p>
        {badges.length > 0 && (
          <div className="auth-photo-badges">
            {badges.map((badge) => (
              <span key={badge.text} className="auth-cricket-badge">
                {badge.icon}
                {badge.text}
              </span>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};

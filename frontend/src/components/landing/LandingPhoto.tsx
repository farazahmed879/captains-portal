'use client';

import React from 'react';
import { ASSETS } from '../../constants';
import { LOGIN_IMAGE_URL, usePhotoWithFallback } from '../../lib/appearance';
import styles from './landing.module.css';

/** The same photo as the sign-in page: the admin's choice, else the built-in one. */
export function LandingPhoto() {
  const photo = usePhotoWithFallback(LOGIN_IMAGE_URL, ASSETS.CRICKET_HERO);
  return <img ref={photo.ref} src={photo.src} onError={photo.onError} alt="" className={styles.heroPhoto} />;
}

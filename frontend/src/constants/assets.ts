/**
 * Application Asset Paths
 * Centralized constant references for images, logos, and illustrations
 */

export const ASSETS = {
  /** Brand mark: "C" monogram with a ball seam (scalable SVG, used in the header, dock, auth screens and favicon) */
  LOGO: '/images/logo.svg',

  /** PNG copy of the brand mark for the Apple touch icon (iOS does not accept SVG) */
  LOGO_PNG: '/images/logo-180.png',

  /** Installed-app (PWA) icons. The maskable one is full-bleed for Android's adaptive icon shapes. */
  APP_ICON_192: '/images/icon-192.png',
  APP_ICON_512: '/images/icon-512.png',
  APP_ICON_MASKABLE: '/images/icon-maskable-512.png',

  /** Editorial Cricket Stadium & Floodlight Illustration */
  CRICKET_HERO: '/images/cricket-hero.jpg',
} as const;

export type AssetKey = keyof typeof ASSETS;

import type { MetadataRoute } from 'next';
import { APP_INFO, ASSETS, PWA } from '../constants';

/** Web app manifest: lets browsers install the portal as an app on desktop and phones. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: APP_INFO.name,
    short_name: APP_INFO.name,
    description: 'Players, match fees, tournaments, sponsors and expenses for your cricket team.',
    start_url: '/dashboard', // the installed app opens straight into the portal, not the website
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: PWA.backgroundColor,
    theme_color: PWA.themeColor,
    icons: [
      { src: ASSETS.APP_ICON_192, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: ASSETS.APP_ICON_512, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: ASSETS.APP_ICON_MASKABLE, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

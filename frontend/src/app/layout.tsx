import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Dock } from '../components/Dock';
import { MobileTabBar } from '../components/MobileTabBar';
import { TooltipLayer } from '../components/ui/TooltipLayer';
import { AuthProvider } from '../lib/auth';
import { QueryProvider } from '../lib/QueryProvider';
import { APP_INFO, ASSETS, PWA } from '../constants';
import '../lib/pwa'; // registers the service worker and captures the install prompt early

export const metadata: Metadata = {
  title: "Captains Portal | Sports Team, Matches & Finance Hub",
  description: "Comprehensive management portal for cricket and sports team captains: players ledger, match fees, tournament ROI, sponsors and expenditures.",
  icons: {
    icon: ASSETS.LOGO,
    shortcut: ASSETS.LOGO,
    apple: ASSETS.LOGO_PNG,
  },
  // iPhone / iPad: open full-screen from the home screen, with the app's name under the icon
  appleWebApp: { capable: true, title: APP_INFO.name, statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: PWA.themeColor,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <AuthProvider>
            <div className="app-container">
              <div className="main-content">
                {children}
              </div>
              <Dock />
              <MobileTabBar />
            </div>
            <TooltipLayer />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import {
  LandingNav,
  LandingHero,
  LandingFeatures,
  LandingSteps,
  LandingPlayers,
  LandingCta,
  LandingFooter,
} from '../components/landing';

export const metadata: Metadata = {
  title: 'Captains Portal | Cricket club fees, ledgers & tournaments',
  description:
    'Match fees, tournament entries, sponsors and player dues in one place. Captains see who has paid, and every player can check their own ledger on their phone.',
};

/** Public home page (the website). The signed-in portal starts at /dashboard. */
export default function HomePage() {
  return (
    <div className="landing-page">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingFeatures />
        <LandingSteps />
        <LandingPlayers />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}

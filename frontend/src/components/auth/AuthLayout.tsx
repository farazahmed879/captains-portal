import React from 'react';
import { AuthHero, AuthHeroProps } from './AuthHero';
import { AuthTopbar, AuthTopbarProps } from './AuthTopbar';
import { AuthFooter } from './AuthFooter';

export interface AuthLayoutProps {
  hero: AuthHeroProps;
  topbar: AuthTopbarProps;
  children: React.ReactNode;
}

/** Sign-in / register page shell: photo panel on the left, white form panel on the right (stacked on phones). */
export const AuthLayout: React.FC<AuthLayoutProps> = ({ hero, topbar, children }) => (
  <div className="auth-split-page">
    <AuthHero {...hero} />
    <div className="auth-form-panel">
      <AuthTopbar {...topbar} />
      <main className="auth-form-main">{children}</main>
      <AuthFooter />
    </div>
  </div>
);

import React from 'react';
import Link from 'next/link';

export interface AuthTopbarProps {
  actionText?: string;
  actionLinkText?: string;
  actionHref?: string;
  showHelpLink?: boolean;
}

/** Links above the form (the brand sits on the photo panel). */
export const AuthTopbar: React.FC<AuthTopbarProps> = ({
  actionText = 'Already have an account?',
  actionLinkText = 'Sign in',
  actionHref = '/login',
  showHelpLink = true,
}) => {
  return (
    <header className="auth-topbar">
      {showHelpLink && (
        <a href="mailto:support@captainsportal.local" className="auth-help-link auth-help-secondary">
          <span>Need a hand?</span>
          <strong>Get help</strong>
        </a>
      )}
      {actionHref && (
        <Link href={actionHref} className="auth-help-link">
          <span className="auth-help-lead">{actionText}</span>
          <strong>{actionLinkText}</strong>
        </Link>
      )}
    </header>
  );
};

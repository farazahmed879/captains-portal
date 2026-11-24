import React from 'react';
import { AlertCircle, Info } from 'lucide-react';

export interface AuthCardProps {
  topIcon?: React.ReactNode;
  title: string;
  subtitle?: string;
  /** Shown as a red alert (failed sign-in, validation from the server). */
  error?: string | null;
  /** Shown as a neutral note (e.g. how to reset a password). */
  notice?: string | null;
  children: React.ReactNode;
  footerPrompt?: React.ReactNode;
}

export const AuthCard: React.FC<AuthCardProps> = ({
  topIcon,
  title,
  subtitle,
  error,
  notice,
  children,
  footerPrompt,
}) => {
  return (
    <div className="auth-card-col">
      <div className="auth-glass-card">
        {topIcon && <div className="auth-card-top-icon">{topIcon}</div>}

        <div className="auth-card-header">
          <h2 className="auth-card-title">{title}</h2>
          {subtitle && <p className="auth-card-subtitle">{subtitle}</p>}
        </div>

        {error ? (
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : notice ? (
          <div className="auth-alert auth-alert-info" role="status">
            <Info size={16} aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {children}

        {footerPrompt}
      </div>
    </div>
  );
};

"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../lib/auth";
import { TopbarBrand, TopbarUserMenu } from "./topbar";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({ title }) => {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <TopbarBrand />

          <div className="topbar-heading">
            <h1 className="topbar-title">{title}</h1>
          </div>
        </div>

        <div className="topbar-actions">
          <TopbarUserMenu
            isAuthenticated={isAuthenticated}
            user={user}
            onOpenProfile={() => router.push("/settings")}
            onLogout={logout}
          />
        </div>
      </header>

      {/* A guessable default password, or one someone else chose: ask for a new one */}
      {user?.mustChangePassword && (
        <div
          className={`password-notice ${user.passwordNotice === 'default' ? 'password-notice-urgent' : ''}`}
          role={user.passwordNotice === 'default' ? 'alert' : 'status'}
        >
          <span>
            {user.passwordNotice === 'default'
              ? 'You are using a default password that others can guess. Change it now to keep the club’s data safe.'
              : 'Your password was set by your captain or club admin. Choose your own to keep your account private.'}
          </span>
          <Link href="/settings#security" className="password-notice-link">
            Change password
          </Link>
        </div>
      )}
    </>
  );
};

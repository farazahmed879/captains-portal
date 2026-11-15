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

      {/* Someone else chose this password (e.g. a captain enabling a player's sign-in) */}
      {user?.mustChangePassword && (
        <div className="password-notice" role="status">
          <span>Your password was set by your captain. Choose your own to keep your account private.</span>
          <Link href="/settings#security" className="password-notice-link">
            Set my password
          </Link>
        </div>
      )}
    </>
  );
};

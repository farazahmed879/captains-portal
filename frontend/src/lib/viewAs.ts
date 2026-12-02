'use client';

import { useEffect, useState } from 'react';

/**
 * A super admin has no teams of their own, so the dashboard and its money pages show one chosen
 * user's view (`?asUser=<id>` on the API). The choice is remembered on this device only.
 */
const STORAGE_KEY = 'cp_dashboard_view_as';

export function readViewAs(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveViewAs(id: string) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage blocked: the choice just isn't remembered */
  }
}

/** Appends `asUser` to an API path or page link when a user is chosen. */
export const withAsUser = (path: string, asUser?: string | null) =>
  asUser ? `${path}${path.includes('?') ? '&' : '?'}asUser=${encodeURIComponent(asUser)}` : path;

/** On a money page: the user chosen on the dashboard, from `?asUser=` in the page URL. */
export function useAsUserParam(): { asUser: string; ready: boolean } {
  const [state, setState] = useState({ asUser: '', ready: false });
  useEffect(() => {
    setState({ asUser: new URLSearchParams(window.location.search).get('asUser') || '', ready: true });
  }, []);
  return state;
}

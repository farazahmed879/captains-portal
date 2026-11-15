'use client';

import { useEffect, useState } from 'react';

export type DockPosition = 'bottom' | 'left' | 'right';
export interface DockPrefs {
  position: DockPosition;
  autoHide: boolean;
}

const STORAGE_KEY = 'cp-dock-prefs';
const DEFAULTS: DockPrefs = { position: 'bottom', autoHide: false };
const POSITIONS: DockPosition[] = ['bottom', 'left', 'right'];

// One shared copy so the dock and the Settings page always show (and change) the same values.
let prefs: DockPrefs = DEFAULTS;
let loaded = false;
const listeners = new Set<(p: DockPrefs) => void>();

const load = () => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    prefs = {
      position: POSITIONS.includes(saved.position) ? saved.position : DEFAULTS.position,
      autoHide: typeof saved.autoHide === 'boolean' ? saved.autoHide : DEFAULTS.autoHide,
    };
  } catch {
    /* private mode / bad JSON: keep defaults */
  }
};

export const setDockPrefs = (patch: Partial<DockPrefs>) => {
  load();
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* not persisted, still applied for this session */
  }
  listeners.forEach((fn) => fn(prefs));
};

/** Dock position / auto-hide, shared between the dock and the Settings page. */
export function useDockPrefs(): DockPrefs & { update: (patch: Partial<DockPrefs>) => void } {
  const [state, setState] = useState<DockPrefs>(DEFAULTS); // defaults on the server and first paint
  useEffect(() => {
    load();
    setState(prefs);
    listeners.add(setState);
    return () => {
      listeners.delete(setState);
    };
  }, []);
  return { ...state, update: setDockPrefs };
}

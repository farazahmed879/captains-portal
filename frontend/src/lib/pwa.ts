'use client';

import { useEffect, useState } from 'react';
import { PWA } from '../constants';

/** Chrome / Edge / Android event that lets us show the native install dialog from our own button. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// The browser fires `beforeinstallprompt` once, often before React mounts, so it is captured
// at module level (this file loads with the app shell) and shared with every hook instance.
let deferredPrompt: BeforeInstallPromptEvent | null = null;

/** Registers the app's service worker (safe to call again; the browser reuses the registration). */
export const registerServiceWorker = () => navigator.serviceWorker.register(PWA.serviceWorkerPath);
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true);

/** iPhone / iPad Safari has no install prompt; the user adds the app from the Share menu. */
const isIosDevice = () =>
  typeof navigator !== 'undefined' &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // keep the browser's mini-infobar quiet; our button shows the dialog
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    notify();
  });
  if ('serviceWorker' in navigator) {
    // This module can load after the window's load event has already fired (common with Next.js),
    // in which case a load listener would never run: register right away in that case.
    const register = () =>
      registerServiceWorker().catch(() => {
        /* installing is optional; the app works without the worker */
      });
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }
}

export interface InstallState {
  /** Show an install option at all (not already installed, and the browser supports it). */
  canInstall: boolean;
  /** iOS: no native dialog, so show "Add to Home Screen" steps instead. */
  needsIosSteps: boolean;
  /** Opens the native install dialog (Chrome, Edge, Android). Resolves true when accepted. */
  promptInstall: () => Promise<boolean>;
}

export function useInstallPrompt(): InstallState {
  const [, force] = useState(0);
  const [env, setEnv] = useState({ standalone: true, ios: false }); // assume installed until mounted (no SSR flash)

  useEffect(() => {
    const update = () => force((n) => n + 1);
    listeners.add(update);
    setEnv({ standalone: isStandalone(), ios: isIosDevice() });
    return () => {
      listeners.delete(update);
    };
  }, []);

  const alreadyInstalled = env.standalone || installed;
  const hasPrompt = Boolean(deferredPrompt);
  const needsIosSteps = !alreadyInstalled && !hasPrompt && env.ios;

  return {
    canInstall: !alreadyInstalled && (hasPrompt || needsIosSteps),
    needsIosSteps,
    promptInstall: async () => {
      if (!deferredPrompt) return false;
      const event = deferredPrompt;
      try {
        await event.prompt();
      } catch {
        return false; // browser refused (e.g. not from a tap); keep the event for the next try
      }
      deferredPrompt = null; // a shown prompt can't be reused
      const { outcome } = await event.userChoice;
      notify();
      return outcome === 'accepted';
    },
  };
}

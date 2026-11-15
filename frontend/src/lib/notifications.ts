'use client';

import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from './api';
import { registerServiceWorker } from './pwa';

export interface AppNotification {
  _id: string;
  type: 'match_added' | 'fee_reminder' | 'message';
  title: string;
  body: string;
  link?: string;
  readAt?: string | null;
  createdAt: string;
}

interface NotificationList {
  success: boolean;
  items: AppNotification[];
  unread: number;
}

export const NOTIFICATIONS_KEY = ['notifications'] as const;
/** How often the bell re-checks while the app is open (push covers the rest). */
const POLL_MS = 60_000;

/** The signed-in user's notifications and unread count. */
export function useNotifications(enabled = true) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => fetchApi<NotificationList>('/notifications'),
    enabled,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
  });
  const markRead = useMutation({
    mutationFn: (ids?: string[]) =>
      fetchApi<NotificationList>('/notifications/read', { method: 'POST', body: JSON.stringify({ ids }) }),
    onSuccess: (res) => {
      if (res.success) queryClient.setQueryData(NOTIFICATIONS_KEY, res);
    },
  });
  const data = query.data?.success ? query.data : null;
  return {
    items: data?.items || [],
    unread: data?.unread || 0,
    isLoading: query.isLoading,
    markRead: (ids?: string[]) => markRead.mutate(ids),
  };
}

/* ------------------------------------------------------------ Phone / desktop push */

export type PushState = 'unsupported' | 'denied' | 'off' | 'on' | 'unavailable';

const urlBase64ToUint8Array = (base64: string) => {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/**
 * Whether this device gets push notifications, and switches to turn them on / off.
 * 'unavailable' = the server has no push keys; 'denied' = blocked in browser settings.
 */
export function usePushNotifications() {
  const [state, setState] = useState<PushState>('off');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!pushSupported()) return setState('unsupported');
    if (Notification.permission === 'denied') return setState('denied');
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      // Re-register with the server every time: the first save may have failed, or another account
      // used this device since. The server upserts by endpoint, so this is harmless when nothing changed.
      const res = await fetchApi<{ success: boolean }>('/notifications/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: sub.toJSON() }),
      }).catch(() => null);
      if (!res?.success) return setState('off');
    }
    setState(sub ? 'on' : 'off');
  }, []);

  useEffect(() => {
    refresh().catch(() => setState('unsupported'));
  }, [refresh]);

  const enable = async (): Promise<string | null> => {
    setBusy(true);
    try {
      const keyRes = await fetchApi<{ success: boolean; publicKey: string | null }>('/notifications/push/key');
      if (!keyRes.publicKey) {
        setState('unavailable');
        return 'Phone notifications are not set up on the server yet.';
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'off');
        return 'Notifications were not allowed.';
      }
      // Make sure the worker exists and is active before subscribing (ready never resolves otherwise).
      if (!(await navigator.serviceWorker.getRegistration())) await registerServiceWorker();
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyRes.publicKey),
        }));
      const res = await fetchApi<{ success: boolean; message?: string }>('/notifications/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      if (!res.success) return res.message || 'Could not turn on notifications.';
      setState('on');
      return null;
    } catch (err: any) {
      return err?.message || 'Could not turn on notifications.';
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetchApi('/notifications/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState('off');
    } finally {
      setBusy(false);
    }
  };

  return { state, busy, enable, disable };
}

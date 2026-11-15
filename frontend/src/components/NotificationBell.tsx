'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { Button, Modal } from './ui';
import { useNotifications, usePushNotifications, type AppNotification } from '../lib/notifications';
import { showToast } from '../lib/alerts';

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days} d ago` : new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

const PUSH_HINT: Record<string, string> = {
  off: 'Get these on your phone even when the app is closed.',
  denied: 'Notifications are blocked for this site. Allow them in your browser settings.',
  unsupported: 'This browser can’t show phone notifications. On iPhone, install the app to the Home Screen first.',
  unavailable: 'Phone notifications are not set up on the server yet.',
};

/** Header bell: unread count, and a drawer with the latest notifications. */
export const NotificationBell: React.FC = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { items, unread, markRead } = useNotifications();
  const push = usePushNotifications();

  const openItem = (n: AppNotification) => {
    if (!n.readAt) markRead([n._id]);
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  const turnOnPush = async () => {
    const error = await push.enable();
    if (error) showToast.error(error);
    else showToast.success('Notifications are on for this device.');
  };

  return (
    <>
      <button
        type="button"
        className="notif-bell"
        onClick={() => setOpen(true)}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        title="Notifications"
      >
        <Bell size={17} aria-hidden />
        {unread > 0 && <span className="notif-bell-count">{unread > 9 ? '9+' : unread}</span>}
      </button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'You’re all caught up'}
        maxWidth="440px"
        closeOnOverlayClick
        footer={
          unread > 0 ? (
            <Button variant="secondary" onClick={() => markRead()}>
              Mark all read
            </Button>
          ) : undefined
        }
      >
        {push.state !== 'on' && (
          <div className="notif-push-card">
            <span>{PUSH_HINT[push.state]}</span>
            {push.state === 'off' && (
              <Button variant="primary" size="sm" loading={push.busy} onClick={turnOnPush}>
                Turn on
              </Button>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <p className="notif-empty">No notifications yet.</p>
        ) : (
          <ul className="notif-list">
            {items.map((n) => (
              <li key={n._id}>
                <button type="button" className={`notif-item ${n.readAt ? '' : 'is-unread'}`} onClick={() => openItem(n)}>
                  <span className="notif-dot" aria-hidden />
                  <span className="notif-text">
                    <span className="notif-title">{n.title}</span>
                    <span className="notif-body">{n.body}</span>
                    <span className="notif-time">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
};

/*
 * Captains Portal service worker.
 * Its job is to make the app installable and show a friendly page when there is no connection.
 * It deliberately does NOT cache pages or API data: team money must always come fresh from the server.
 */
const CACHE = 'cp-offline-v2';
const OFFLINE_URL = '/offline.html';
const OFFLINE_ASSETS = [OFFLINE_URL, '/images/logo.svg'];

self.addEventListener('install', (event) => {
  // The offline page is a nice-to-have: if storage is unavailable (full disk, some private modes),
  // install anyway so the app stays installable and push notifications still work.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(OFFLINE_ASSETS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Only page navigations get the offline fallback; everything else goes straight to the network.
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(async () => (await caches.match(OFFLINE_URL).catch(() => undefined)) || Response.error())
  );
});

// ---------------- Push notifications ----------------
// Payload from the API: { title, body, url, tag }. Same tag replaces an older notification
// (e.g. a second fee reminder for the same match) instead of stacking up.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Captains Portal', body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Captains Portal', {
      body: data.body || '',
      icon: '/images/icon-192.png',
      badge: '/images/icon-192.png',
      tag: data.tag,
      data: { url: data.url || '/dashboard' },
    })
  );
});

// Tapping a notification focuses an open app window on that page, or opens one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/dashboard', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const win of wins) {
        if (new URL(win.url).origin === self.location.origin && 'focus' in win) {
          win.navigate(url);
          return win.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

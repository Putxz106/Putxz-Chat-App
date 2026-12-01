const CACHE_NAME = 'putxz-chat-shell-v6_1';
const SHELL = ['/', '/index.html', '/styles.css', '/app.js', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put('/index.html', response.clone()));
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  if (SHELL.includes(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(url.pathname, response.clone()));
          return response;
        })
        .catch(() => caches.match(url.pathname))
    );
  }
});

self.addEventListener('notificationclick', event => {
  const notif = event.notification;
  const data = notif.data || {};
  const action = event.action;
  const replyText = event.reply || '';
  notif.close();

  event.waitUntil((async () => {
    const allClients = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    let targetClient = allClients[0];
    if (targetClient) {
      await targetClient.focus();
      targetClient.postMessage({
        type: 'NOTIFICATION_ACTION',
        action: action || 'open',
        replyText,
        data
      });
    } else if (clients.openWindow) {
      const params = new URLSearchParams();
      if (data.senderId) params.set('chat', data.senderId);
      if (action) params.set('callAction', action);
      if (data.callId) params.set('callId', data.callId);
      await clients.openWindow('/?' + params.toString());
    }
  })());
});

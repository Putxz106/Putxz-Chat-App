self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const data = notification?.data || {};
  const action = event.action || '';
  const replyText = (event.reply || '').trim();

  notification.close();

  // 1. Balas chat langsung dari notifikasi TANPA membuka web/APK
  if (action === 'reply' && replyText && data.supabaseUrl && data.publishableKey && data.accessToken && data.conversationId && data.userId) {
    event.waitUntil((async () => {
      try {
        await fetch(`${data.supabaseUrl}/rest/v1/messages`, {
          method: 'POST',
          headers: {
            apikey: data.publishableKey,
            Authorization: `Bearer ${data.accessToken}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal'
          },
          body: JSON.stringify({
            conversation_id: data.conversationId,
            sender_id: data.userId,
            kind: 'text',
            body: replyText
          })
        });
      } catch {}

      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of allClients) {
        client.postMessage({ type: 'BACKGROUND_REPLY_SENT', senderId: data.senderId });
      }
    })());
    return;
  }

  // 2. Tandai dibaca di background tanpa membuka web/APK
  if (action === 'mark_read' && data.supabaseUrl && data.publishableKey && data.accessToken && data.conversationId && data.userId) {
    event.waitUntil((async () => {
      try {
        await fetch(`${data.supabaseUrl}/rest/v1/messages?conversation_id=eq.${encodeURIComponent(data.conversationId)}&sender_id=neq.${encodeURIComponent(data.userId)}&read_at=is.null`, {
          method: 'PATCH',
          headers: {
            apikey: data.publishableKey,
            Authorization: `Bearer ${data.accessToken}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal'
          },
          body: JSON.stringify({ read_at: new Date().toISOString() })
        });
      } catch {}
    })());
    return;
  }

  // 3. Tolak panggilan di background tanpa membuka web/APK
  if (action === 'decline_call' && data.supabaseUrl && data.publishableKey && data.accessToken && data.callId) {
    event.waitUntil((async () => {
      try {
        await fetch(`${data.supabaseUrl}/rest/v1/calls?id=eq.${encodeURIComponent(data.callId)}`, {
          method: 'PATCH',
          headers: {
            apikey: data.publishableKey,
            Authorization: `Bearer ${data.accessToken}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal'
          },
          body: JSON.stringify({ status: 'rejected', ended_at: new Date().toISOString() })
        });
      } catch {}
    })());
    return;
  }

  // 4. Buka/fokuskan aplikasi hanya saat body notifikasi atau tombol "Angkat" diketuk
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of allClients) {
      if ('focus' in client) {
        await client.focus();
        client.postMessage({
          type: 'NOTIFICATION_ACTION',
          action,
          replyText,
          data
        });
        return;
      }
    }
    const targetUrl = data.senderId ? `/?chat=${encodeURIComponent(data.senderId)}` : '/';
    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl);
    }
  })());
});

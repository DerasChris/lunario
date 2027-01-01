// Muestra las notificaciones que envía el servidor, aunque la app esté cerrada.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data.json(); } catch { /* sin contenido */ }
  event.waitUntil(self.registration.showNotification(data.title || 'Lunario', {
    body: data.body || 'Tienes un recordatorio.',
    tag: data.tag,
    icon: '/icon-192.png',
    lang: 'es',
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    return open ? open.focus() : self.clients.openWindow('/');
  })());
});

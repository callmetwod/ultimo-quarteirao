// rede primeiro (sempre pega a versão nova); cache só quando estiver offline
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        // erro do servidor não entra no cache (o Three.js vem de outro site: chega como 'opaque')
        if (r.ok || r.type == 'opaque') {
          const c = r.clone();
          caches.open('uq').then((x) => x.put(e.request, c));
        }
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});

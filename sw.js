const CACHE = 'recla-shell-v399';
const SHELL = ['/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    const guncellenenler = await self.clients.matchAll({ type: 'window' });
    await self.clients.claim();
    for (const c of guncellenenler) c.postMessage({ type: 'recla-sw-updated', cache: CACHE });
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (
    url.pathname.startsWith('/functions/') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/webhook/') ||
    url.hostname.endsWith('.supabase.co') ||
    url.hostname.endsWith('.trycloudflare.com') ||
    url.hostname.endsWith('.ngrok.io') ||
    url.hostname.endsWith('.ngrok-free.app')
  ) {
    return;
  }

  if (url.hostname === 'esm.sh') return;

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const network = fetch(req).then((resp) => {
          if (resp.ok) cache.put(req, resp.clone());
          return resp;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  const isHtml = req.mode === 'navigate'
    || (req.destination === 'document')
    || url.pathname === '/'
    || url.pathname.endsWith('/index.html');
  if (isHtml && url.origin === self.location.origin) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-cache' });
        if (fresh.ok) {
          const clone = fresh.clone();
          caches.open(CACHE).then((cache) => cache.put(req, clone));
        }
        return fresh;
      } catch (_) {
        const cached = await caches.match(req);
        return cached || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((resp) => {
      if (resp.ok && url.origin === self.location.origin) {
        const clone = resp.clone();
        caches.open(CACHE).then((cache) => cache.put(req, clone));
      }
      return resp;
    }))
  );
});

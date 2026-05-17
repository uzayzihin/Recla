// Recla service worker — cache-first for shell, network-first for API.
// Bump CACHE when you ship a new HTML.
const CACHE = 'recla-shell-v13';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // API calls (Supabase + edge functions + n8n) — always network, no cache.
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

  // Supabase JS via esm.sh — let the browser handle caching, don't intercept.
  if (url.hostname === 'esm.sh') return;

  // Fonts (Google Fonts) — stale-while-revalidate.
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

  // Same-origin shell — cache first, network fallback.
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

// Recla service worker.
// HTML/document requests are network-first so every reload gets the
// freshest shell (no "Cmd+Shift+R / private window" dance after a
// deploy). Static assets (icons, fonts, manifest) stay cache-first so
// offline launch still works. Bump CACHE when SHELL contents change.
// v396: kök (`/`) artık kullanıcı sayfası, uygulama `/app/`e taşındı. Sürüm atlanmazsa
// eski ziyaretçide v395 önbelleğindeki ESKİ uygulama kabuğu `/` anahtarıyla kalır;
// activate sırasında eski anahtarlar siliniyor, yeni kök taze gelir.
// v397: manifest start_url `/app` (SHELL'deki manifest değişti; `/app/` → 308 idi) +
// güncelleme mesajı yalnız gerçek güncellemede (ilk kurulumda yollanınca Safari'de
// ilk ziyaret sayfayı kendiliğinden yeniliyordu).
// v398: SHELL'deki iki dosya değişti: `/icon.svg` "Rc" yazısından harfsiz üçgen işarete
// döndü (saydam zemin, marka rengi #E93957); manifest'e 192/512 PNG ikonları eklendi, zemin
// ve tema rengi site zeminine (#F6F4EF) eşitlendi. Sürüm atlanmazsa önbellekten
// (cache-first) eski ikon sunulmaya devam eder.
// v399: `/icon.svg` rengi #E93957 → #C85A3A (site vurgusu, başlık üçgeniyle aynı; kullanıcı
// 28 Eyl 00:0x "logo = yatay üçgen", renk 25 Eyl 19:39 "site vurgusuna dokunma"). Sürüm
// atlanmazsa önbellekten (cache-first) eski renkli simge sunulur.
// v400: Onay sistemi (0095): push + notificationclick işleyicileri eklendi (dosya sonu) ve /api/
// istekleri önbellek dışı (push-anahtar yanıtı cache-first'te donmasın). Sürüm atlanmazsa eski SW push'u işlemez.
const CACHE = 'recla-shell-v400';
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
    // claim()'den ÖNCE: yalnız önceki SW'nin kontrolündeki sekmeler döner
    // (includeUncontrolled yok). İlk kurulumda hiçbir sekme kontrollü değildir
    // → liste boş → mesaj yok → sayfa yenilenmez. Eskiden her kurulumda
    // yollanıyordu; Safari'de ilk ziyarette sayfa kendiliğinden yenileniyor,
    // uçuştaki esm.sh importu iptal oluyordu ("hydrate failed").
    const guncellenenler = await self.clients.matchAll({ type: 'window' });
    await self.clients.claim();
    // Güncelleme: önceki sürümün sekmelerine "yeni sürüm" de. Sayfa sürüm
    // başına en fazla bir kez yeniler (sessionStorage 'recla.sw_reload_v').
    for (const c of guncellenenler) c.postMessage({ type: 'recla-sw-updated', cache: CACHE });
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // API calls — always network, no caching, no SW interception.
  if (
    url.pathname.startsWith('/functions/') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/webhook/') ||
    url.pathname.startsWith('/api/') ||
    url.hostname.endsWith('.supabase.co') ||
    url.hostname.endsWith('.trycloudflare.com') ||
    url.hostname.endsWith('.ngrok.io') ||
    url.hostname.endsWith('.ngrok-free.app')
  ) {
    return;
  }

  // Supabase JS via esm.sh — let the browser handle caching.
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

  // Same-origin HTML / document requests — NETWORK-FIRST. Every reload
  // gets the freshest shell so deploys propagate automatically without
  // needing private windows or Cmd+Shift+R. Falls back to last-known-
  // good cached copy only when offline.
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

  // Other same-origin shell assets — cache first, network fallback (fast launches).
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

// ── Onay sistemi (0095) · v400 ────────────────────────────────────────────
// Robot dış eylemden önce onay ister; telefona Web Push gelir. Push içeriği bilerek küçük:
// {id, baslik, govde}; alıcı/metin burada yok, /app/onay/<id> girişten sonra okur (tasarım D12).
// iOS: her push'ta bildirim GÖSTERİLİR (userVisibleOnly); göstermeyen SW'nin aboneliği iptal edilir
// (WebKit "Meet Web Push"). Çözülemeyen içerikte bile genel bir bildirim basılır.
const ONAY_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = {}; }
  const id = ONAY_ID.test(String(d.id || '')) ? String(d.id).toLowerCase() : null;
  const baslik = (typeof d.baslik === 'string' && d.baslik.trim()) ? d.baslik.slice(0, 80) : 'Recla · onay bekliyor';
  const govde = (typeof d.govde === 'string' && d.govde.trim()) ? d.govde.slice(0, 160) : 'Dokun: içeriği gör, onayla ya da reddet.';
  event.waitUntil((async () => {
    await self.registration.showNotification(baslik, {
      body: govde,
      tag: id ? 'onay-' + id : 'onay',
      data: { url: id ? '/app/onay/' + id : '/app' },
      icon: '/icon-192.png',
      badge: '/icon-192.png',
    });
    try { if (self.navigator && self.navigator.setAppBadge) await self.navigator.setAppBadge(); } catch (_) {}
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hedef = new URL((event.notification.data && event.notification.data.url) || '/app', self.location.origin);
  // Yalnız kendi kökenimiz ve yalnız /app altı: bildirim verisi dışarıya yönlendiremez.
  if (hedef.origin !== self.location.origin || !(hedef.pathname === '/app' || hedef.pathname.startsWith('/app/'))) return;
  event.waitUntil((async () => {
    const pencereler = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of pencereler) {
      if (new URL(c.url).origin !== self.location.origin) continue;
      try {
        const yeni = ('navigate' in c) ? await c.navigate(hedef.href) : null;
        await (yeni || c).focus();
        return;
      } catch (_) { /* navigate desteklenmiyorsa yeni pencere açılır */ }
    }
    await self.clients.openWindow(hedef.href);
  })());
});

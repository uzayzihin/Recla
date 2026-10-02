// Recla service worker.
// HTML/document requests are network-first so every reload gets the
// freshest shell (no "Cmd+Shift+R / private window" dance after a
// deploy). Static assets (icons, fonts, manifest) stay cache-first so
// offline launch still works. Bump CACHE when SHELL contents change.
// activate sırasında eski anahtarlar siliniyor, yeni kök taze gelir.
// güncelleme mesajı yalnız gerçek güncellemede (ilk kurulumda yollanınca Safari'de
// ilk ziyaret sayfayı kendiliğinden yeniliyordu).
// döndü (saydam zemin, marka rengi #E93957); manifest'e 192/512 PNG ikonları eklendi, zemin
// ve tema rengi site zeminine (#F6F4EF) eşitlendi. Sürüm atlanmazsa önbellekten
// (cache-first) eski ikon sunulmaya devam eder.
// atlanmazsa önbellekten (cache-first) eski renkli simge sunulur.
const CACHE = 'recla-shell-v400';
const SHELL = ['/manifest.webmanifest', '/icon.svg'];
// Canlı veri (aynı kökenden .json: /robots/hareket.json, /robots/hareket-tam.json, /beyin/odul.json,
// /<ad>/hareket.json …) NETWORK-FIRST. Ağ cevabı varsa o döner ve önbellek tazelenir; ağ düşer ya da
// AG_SURE_MS içinde cevap gelmezse önbellekteki son kopya döner ve ONBELLEK_BASLIK o kopyanın önbelleğe
// yazıldığı anı (ISO) taşır. Sayfa bu başlığı görünce veriyi canlı saymaz ("çevrimdışı · son okuma …").
const AG_SURE_MS = 4000;
const ONBELLEK_BASLIK = 'X-Recla-Onbellek';

function canliVeriMi(url) {
  return url.origin === self.location.origin && url.pathname.endsWith('.json');
}

async function onbellegeYaz(req, resp) {
  const govde = await resp.arrayBuffer();
  const basliklar = new Headers(resp.headers);
  basliklar.set(ONBELLEK_BASLIK, new Date().toISOString());
  const cache = await caches.open(CACHE);
  await cache.put(req, new Response(govde, { status: resp.status, statusText: resp.statusText, headers: basliklar }));
}

async function canliVeri(event) {
  const req = event.request;
  const ag = fetch(req).then((resp) => {
    if (resp.ok) event.waitUntil(onbellegeYaz(req, resp.clone()).catch(() => {}));
    return resp;
  });
  let saat;
  const sure = new Promise((coz) => { saat = setTimeout(coz, AG_SURE_MS, null); });
  let cevap = null;
  try { cevap = await Promise.race([ag, sure]); } catch (_) { cevap = null; }
  clearTimeout(saat);
  if (cevap) return cevap;
  const eski = await caches.match(req);
  if (eski) return eski;
  return ag;
}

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

  // Canlı veri — network-first, önbellek yalnız ağ yokken (başlıkla işaretli).
  if (canliVeriMi(url)) {
    event.respondWith(canliVeri(event));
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

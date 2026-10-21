// /app Safari yenileme döngüsü kapısı (25 Eyl, 17-UCUSTA §0 0b).
//
// Ölçülen arıza (WebKit 26.6, scratchpad/app-titreme/webkit-dongu.js, main'e karşı): girişsiz ilk ziyarette
// sayfa kendiliğinden 1 kez yenileniyordu (ilk 20 sn'de navigasyon 2). Sebep: sw.js `activate` HER kurulumda
// (ilk kurulum dahil) `recla-sw-updated` yolluyor, sayfa korumasız `location.reload()` yapıyordu; yenileme
// uçuştaki esm.sh importunu iptal ediyor → konsol "[recla] hydrate failed TypeError: Importing a module script failed."
// Kullanıcı (25 Eyl): "recla.app/app sayfasi su an surekli yenileniyor ekran titiyor", "1 yerde açık safari de".
//
// Kapı (KİKS §EO sonrası) iki şeyi kilitler; 2 · 4 · 5 · 6 eski ikinci kabuğa (app/uygulama) özeldi, testleri arşivde
// (test/_arsiv/sw-yenileme-eski-uygulama). Eski maddeler:
//   1) sw.js: mesaj yalnız GÜNCELLEMEDE (önceki sürümün kontrolündeki sekmeler), ilk kurulumda 0 mesaj.
//   2) app/index.html SW dinleyicisi: sürüm (cache adı) başına en fazla 1 yenileme; ikinci mesaj bant.
//      sessionStorage yazılamıyorsa otomatik yenileme yok (sınırlanamayan yenileme = döngü riski).
//   3) manifest start_url `/app` (`/app/` canlıda 308 idi), kısayollar da.
//   4) esm.sh supabase-js sürümü sabit (x.y.z), `@2` yüzer sürüm değil.
//   5) storage owner dinleyicisi: aynı owner kimliği için en fazla 1 yenileme, sonra bant.
//   6) iki bant AYRI id (owner: rc-owner-band · SW: rc-sw-update): owner bandı ekrandayken gerçek yeni-sürüm
//      mesajı kaybolmaz (denetçi 25 Eyl 03:02, PR #65 incomplete: aynı id + erken dönüş = sessiz kayıp).
// Her kapının kırmızı örneği main'deki (6346334) eski kodun birebir kopyasıdır: kapı eskiyi yakalamalı
// (6. kapının kırmızı örneği d8cba5e'deki owner dinleyicisi: yalnız bant id'si farklı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SW = readFileSync(path.join(KOK, 'sw.js'), 'utf8');
const MANIFEST = JSON.parse(readFileSync(path.join(KOK, 'manifest.webmanifest'), 'utf8'));

// ---------- 1) sw.js: activate mesajı ----------
// sw.js'i sahte SW ortamında koşturur; activate'i verilen senaryoyla tetikler.
// kontrollu: activate anında (claim'den ÖNCE) bu SW'nin kontrolündeki sekmeler — ilk kurulumda [], güncellemede
// önceki sürümün sekmeleri (tarayıcı skipWaiting sonrası kontrolü yeni SW'ye geçirir).
// kontrolsuz: claim() ile alınacak sekmeler (ilk kurulumda açık sayfa).
async function swActivateKos(kaynak, { kontrollu, kontrolsuz }) {
  const dinleyiciler = {};
  const mesajlar = [];
  const sira = [];
  let claimed = false;
  const istemci = (ad) => ({ ad, postMessage: (m) => mesajlar.push({ ad, ...m }) });
  const self = {
    addEventListener: (tip, fn) => { dinleyiciler[tip] = fn; },
    skipWaiting: () => Promise.resolve(),
    location: { origin: 'https://recla.app' },
    clients: {
      matchAll: async (o = {}) => {
        sira.push('matchAll');
        const liste = (claimed ? [...kontrollu, ...kontrolsuz] : [...kontrollu]).map(istemci);
        return o.includeUncontrolled ? [...kontrollu, ...kontrolsuz].map(istemci) : liste;
      },
      claim: async () => { sira.push('claim'); claimed = true; },
    },
  };
  const caches = {
    keys: async () => ['recla-shell-v1', 'eski'],
    delete: async () => true,
    open: async () => ({ addAll: async () => {}, put: async () => {}, match: async () => undefined }),
    match: async () => undefined,
  };
  const ctx = vm.createContext({ self, caches, URL, Response, fetch: async () => new Response('') , console });
  vm.runInContext(kaynak, ctx, { filename: 'sw.js' });
  assert.ok(dinleyiciler.activate, 'activate dinleyicisi kayıtlı olmalı');
  let bekle;
  await dinleyiciler.activate({ waitUntil: (p) => { bekle = p; } });
  await bekle;
  return { mesajlar, sira, cache: /const CACHE = '([^']+)'/.exec(kaynak)?.[1] };
}

// main'deki (6346334) eski activate: claim'den SONRA herkese mesaj → ilk kurulumda da yenileme.
const ESKI_SW = SW.replace(/self\.addEventListener\('activate'[\s\S]*?\n\}\);\n/, `self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) c.postMessage({ type: 'recla-sw-updated', cache: CACHE });
  })());
});
`);
assert.notEqual(ESKI_SW, SW, 'kırmızı örnek üretilemedi: activate bloğu bulunamadı');

test('sw.js ilk kurulumda (kontrollü sekme yok) recla-sw-updated YOLLAMAZ', async () => {
  const { mesajlar, sira } = await swActivateKos(SW, { kontrollu: [], kontrolsuz: ['sekme-1'] });
  assert.equal(mesajlar.length, 0, `ilk kurulumda mesaj: ${JSON.stringify(mesajlar)}`);
  assert.ok(sira.indexOf('matchAll') < sira.indexOf('claim'), `matchAll claim'den önce olmalı: ${sira.join(' → ')}`);
});

test('sw.js güncellemede önceki sürümün sekmelerine tam 1 mesaj yollar, cache adı dolu', async () => {
  const { mesajlar, cache } = await swActivateKos(SW, { kontrollu: ['sekme-1'], kontrolsuz: [] });
  assert.equal(mesajlar.length, 1);
  assert.equal(mesajlar[0].type, 'recla-sw-updated');
  assert.equal(mesajlar[0].cache, cache);
  assert.match(cache, /^recla-shell-v\d+$/);
});

test('kırmızı: main\'deki eski activate ilk kurulumda mesaj yollar (kapı yakalar)', async () => {
  const { mesajlar } = await swActivateKos(ESKI_SW, { kontrollu: [], kontrolsuz: ['sekme-1'] });
  assert.equal(mesajlar.length, 1, 'eski kod ilk kurulumda 1 mesaj yollamalı (arızanın kendisi)');
});

test('sw.js CACHE sürümü main\'deki v396\'dan büyük (manifest SHELL\'de, içeriği değişti)', () => {
  const v = Number(/const CACHE = 'recla-shell-v(\d+)'/.exec(SW)[1]);
  assert.ok(v >= 397, `CACHE v${v}`);
});

// ---------- 3) manifest ----------
test('manifest start_url ve kısayollar /app (sondaki / yok; canlıda /app/ → 308)', () => {
  assert.equal(MANIFEST.start_url, '/app');
  for (const k of MANIFEST.shortcuts || []) {
    assert.ok(k.url.startsWith('/app?') || k.url === '/app', `kısayol ${k.url}`);
    assert.ok(!k.url.startsWith('/app/'), `kısayol sondaki / ile: ${k.url}`);
  }
});

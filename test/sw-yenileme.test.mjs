// /app Safari yenileme döngüsü kapısı (25 Eyl, 17-UCUSTA §0 0b).
//
// Ölçülen arıza (WebKit 26.6, scratchpad/app-titreme/webkit-dongu.js, main'e karşı): girişsiz ilk ziyarette
// sayfa kendiliğinden 1 kez yenileniyordu (ilk 20 sn'de navigasyon 2). Sebep: sw.js `activate` HER kurulumda
// (ilk kurulum dahil) `recla-sw-updated` yolluyor, sayfa korumasız `location.reload()` yapıyordu; yenileme
// uçuştaki esm.sh importunu iptal ediyor → konsol "[recla] hydrate failed TypeError: Importing a module script failed."
// Kullanıcı (25 Eyl): "recla.app/app sayfasi su an surekli yenileniyor ekran titiyor", "1 yerde açık safari de".
//
// Kapı beş şeyi kilitler:
//   1) sw.js: mesaj yalnız GÜNCELLEMEDE (önceki sürümün kontrolündeki sekmeler), ilk kurulumda 0 mesaj.
//   2) app/index.html SW dinleyicisi: sürüm (cache adı) başına en fazla 1 yenileme; ikinci mesaj bant.
//      sessionStorage yazılamıyorsa otomatik yenileme yok (sınırlanamayan yenileme = döngü riski).
//   3) manifest start_url `/app` (`/app/` canlıda 308 idi), kısayollar da.
//   4) esm.sh supabase-js sürümü sabit (x.y.z), `@2` yüzer sürüm değil.
//   5) storage owner dinleyicisi: aynı owner kimliği için en fazla 1 yenileme, sonra bant.
// Her kapının kırmızı örneği main'deki (6346334) eski kodun birebir kopyasıdır: kapı eskiyi yakalamalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SW = readFileSync(path.join(KOK, 'sw.js'), 'utf8');
const APP = readFileSync(path.join(KOK, 'app', 'index.html'), 'utf8');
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

// ---------- 2) sayfa: SW mesajıyla sürüm başına 1 yenileme ----------
// Dinleyici bloğunu kaynaktan keser (bayrak yardımcıları + addEventListener), sahte tarayıcıda koşturur.
function swDinleyiciKes(kaynak) {
  const bas = kaynak.indexOf("const SW_RELOAD_KEY = 'recla.sw_reload_v';");
  assert.ok(bas > 0, 'SW_RELOAD_KEY bulunamadı');
  const son = kaynak.indexOf('\n  checkRoute();', bas);
  assert.ok(son > bas, 'dinleyici bloğu sonu bulunamadı');
  return kaynak.slice(bas, son);
}

function sahteSayfa({ depo = new Map(), depoBozuk = false, taslak = '' } = {}) {
  const govde = [];
  const dinleyiciler = {};
  let yenileme = 0;
  const eleman = () => {
    const el = { id: '', innerHTML: '', _tik: {}, querySelector: (s) => ({ addEventListener: (t, f) => { el._tik[s] = f; } }), remove: () => { const i = govde.indexOf(el); if (i >= 0) govde.splice(i, 1); } };
    return el;
  };
  const ctx = {
    navigator: { serviceWorker: { addEventListener: (t, f) => { dinleyiciler[t] = f; } } },
    document: {
      getElementById: (id) => govde.find((e) => e.id === id) || null,
      querySelector: () => (taslak ? { value: taslak } : null),
      createElement: () => eleman(),
      body: { appendChild: (el) => govde.push(el) },
    },
    location: { reload: () => { yenileme++; } },
    sessionStorage: depoBozuk
      ? { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } }
      : { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) },
    console,
  };
  vm.runInContext(swDinleyiciKes(APP), vm.createContext(ctx), { filename: 'app-sw-dinleyici.js' });
  return {
    mesaj: (cache) => dinleyiciler.message({ data: { type: 'recla-sw-updated', cache } }),
    yenileme: () => yenileme,
    bant: () => govde.filter((e) => e.id === 'rc-sw-update').length,
    depo,
  };
}

test('sayfa: aynı sürümden 2 mesaj → 1 yenileme + 1 bant; bayrak sessionStorage\'da', () => {
  const s = sahteSayfa();
  s.mesaj('recla-shell-v397');
  assert.equal(s.yenileme(), 1);
  assert.equal(s.depo.get('recla.sw_reload_v'), 'recla-shell-v397');
  s.mesaj('recla-shell-v397');
  assert.equal(s.yenileme(), 1, 'aynı sürüm ikinci kez yenilememeli');
  assert.equal(s.bant(), 1, 'ikinci mesaj bant göstermeli');
  s.mesaj('recla-shell-v397');
  assert.equal(s.bant(), 1, 'bant çiftlenmemeli');
});

test('sayfa: yeni sürüm gelirse (farklı cache adı) bir kez daha yenilenir', () => {
  const s = sahteSayfa();
  s.mesaj('recla-shell-v397');
  s.mesaj('recla-shell-v398');
  assert.equal(s.yenileme(), 2);
});

test('sayfa: sessionStorage yazılamıyorsa otomatik yenileme YOK, bant var (sınırsız yenileme riski alınmaz)', () => {
  const s = sahteSayfa({ depoBozuk: true });
  s.mesaj('recla-shell-v397');
  s.mesaj('recla-shell-v397');
  assert.equal(s.yenileme(), 0);
  assert.equal(s.bant(), 1);
});

test('sayfa: composer\'da taslak varsa yenileme yok, bant var', () => {
  const s = sahteSayfa({ taslak: 'yarım mail' });
  s.mesaj('recla-shell-v397');
  assert.equal(s.yenileme(), 0);
  assert.equal(s.bant(), 1);
});

test('sayfa: yenileme sonrası (aynı oturum, bayrak dolu) aynı sürüm mesajı yenilemez', () => {
  const s = sahteSayfa({ depo: new Map([['recla.sw_reload_v', 'recla-shell-v397']]) });
  s.mesaj('recla-shell-v397');
  assert.equal(s.yenileme(), 0);
});

test('kırmızı: main\'deki korumasız dinleyici aynı sürümden 2 mesajda 2 kez yeniler (kapı yakalar)', () => {
  const eski = `const SW_RELOAD_KEY = 'recla.sw_reload_v';
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type !== 'recla-sw-updated') return;
    if (document.getElementById('rc-sw-update')) return;
    const composer = document.querySelector('#rc-composer, [data-composer], textarea, input[type="text"]');
    const hasDraft = composer && composer.value && composer.value.trim().length > 0;
    if (!hasDraft) { location.reload(); return; }
  });
  checkRoute();`;
  let yenileme = 0; const dinleyiciler = {};
  vm.runInContext(eski.slice(0, eski.indexOf('\n  checkRoute();')), vm.createContext({
    navigator: { serviceWorker: { addEventListener: (t, f) => { dinleyiciler[t] = f; } } },
    document: { getElementById: () => null, querySelector: () => null },
    location: { reload: () => { yenileme++; } },
  }));
  dinleyiciler.message({ data: { type: 'recla-sw-updated', cache: 'recla-shell-v396' } });
  dinleyiciler.message({ data: { type: 'recla-sw-updated', cache: 'recla-shell-v396' } });
  assert.equal(yenileme, 2, 'eski kod 2 kez yenilemeli (arızanın kendisi); kapı bunu 1\'e indirir');
});

test('sayfa kaynağında SW mesaj dinleyicisi tek ve bayraklı; "flag" yorumu gerçek koda bakıyor', () => {
  const dinleyici = (APP.match(/navigator\.serviceWorker\.addEventListener\('message'/g) || []).length;
  assert.equal(dinleyici, 1);
  const blok = swDinleyiciKes(APP);
  assert.match(blok, /rcSwYenilemeYapildi\(surum\)/);
  assert.match(blok, /rcSwYenilemeIsaretle\(surum\)/);
  assert.ok(!/Guarded by a flag/.test(APP), 'gerçekte olmayan "flag" yorumu kalmamalı');
});

// ---------- 3) manifest ----------
test('manifest start_url ve kısayollar /app (sondaki / yok; canlıda /app/ → 308)', () => {
  assert.equal(MANIFEST.start_url, '/app');
  for (const k of MANIFEST.shortcuts || []) {
    assert.ok(k.url.startsWith('/app?') || k.url === '/app', `kısayol ${k.url}`);
    assert.ok(!k.url.startsWith('/app/'), `kısayol sondaki / ile: ${k.url}`);
  }
});

// ---------- 4) esm.sh sürümü ----------
test('esm.sh supabase-js sürümü sabit (x.y.z), yüzer @2 değil', () => {
  const hepsi = APP.match(/esm\.sh\/@supabase\/supabase-js@[^'"\s)]+/g) || [];
  assert.equal(hepsi.length, 1, `esm.sh import sayısı: ${hepsi.length}`);
  assert.match(hepsi[0], /supabase-js@\d+\.\d+\.\d+$/, hepsi[0]);
  assert.ok(!/supabase-js@2['")]/.test(APP), 'kırmızı: @2 yüzer sürüm kalmamalı');
});

// ---------- 5) storage owner dinleyicisi ----------
function storageDinleyiciKes(kaynak) {
  const isaret = "window.addEventListener('storage', (e) => {";
  const bas = kaynak.indexOf(isaret);
  assert.ok(bas > 0, 'storage dinleyicisi bulunamadı');
  const son = kaynak.indexOf('\n          });\n        }', bas);
  assert.ok(son > bas, 'storage dinleyicisi sonu bulunamadı');
  return kaynak.slice(bas + isaret.length, son); // yalnız gövde
}

function sahteStorage({ depoBozuk = false } = {}) {
  const govde = [];
  let yenileme = 0;
  const depo = new Map();
  const eleman = () => {
    const el = { id: '', innerHTML: '', querySelector: () => ({ addEventListener: () => {} }), remove: () => {} };
    return el;
  };
  const ctx = vm.createContext({
    owner: { id: 'owner-A' },
    document: {
      getElementById: (id) => govde.find((e) => e.id === id) || null,
      createElement: () => eleman(),
      body: { appendChild: (el) => govde.push(el) },
    },
    location: { reload: () => { yenileme++; } },
    sessionStorage: depoBozuk
      ? { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } }
      : { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) },
  });
  const fn = vm.runInContext(`(function (e) {${storageDinleyiciKes(APP)}\n})`, ctx, { filename: 'app-storage-dinleyici.js' });
  return {
    olay: (yeni) => fn({ key: 'recla.last_owner_id', newValue: yeni }),
    yenileme: () => yenileme,
    bant: () => govde.filter((e) => e.id === 'rc-sw-update').length,
  };
}

test('storage: başka sekmede farklı owner → 1 yenileme; aynı owner ikinci olay → bant, yenileme yok', () => {
  const s = sahteStorage();
  s.olay('owner-B');
  assert.equal(s.yenileme(), 1);
  s.olay('owner-B');
  assert.equal(s.yenileme(), 1);
  assert.equal(s.bant(), 1);
  s.olay('owner-A'); // kendi owner'ı → hiçbir şey
  assert.equal(s.yenileme(), 1);
});

test('storage: sessionStorage bozuksa yenileme yok, bant var', () => {
  const s = sahteStorage({ depoBozuk: true });
  s.olay('owner-B');
  s.olay('owner-B');
  assert.equal(s.yenileme(), 0);
  assert.equal(s.bant(), 1);
});

test('kırmızı: main\'deki korumasız storage dinleyicisi aynı owner için 2 kez yeniler', () => {
  let yenileme = 0;
  const fn = vm.runInContext(`(function (e) {
    if (e.key === 'recla.last_owner_id' && e.newValue && e.newValue !== owner.id) { location.reload(); }
  })`, vm.createContext({ owner: { id: 'owner-A' }, location: { reload: () => { yenileme++; } } }));
  fn({ key: 'recla.last_owner_id', newValue: 'owner-B' });
  fn({ key: 'recla.last_owner_id', newValue: 'owner-B' });
  assert.equal(yenileme, 2, 'eski kod 2 kez yenilemeli (arızanın kendisi)');
});

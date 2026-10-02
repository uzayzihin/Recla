// sw.js canlı veri kapısı: aynı kökenden .json istekleri (robots/hareket.json, beyin/odul.json, <ad>/hareket.json …)
// NETWORK-FIRST sunulur. Önbellek yalnız ağ düşükken (ya da zaman aşımında) döner ve X-Recla-Onbellek başlığı taşır.
// Arıza: cache-first sunulan JSON, SW kurulu tarayıcıda saatlerce eski veriyi "canlı" diye gösteriyordu.
// Kırmızı örnek: aynı sw.js'in canlı veri dalı cache-first'e geri çevrilmiş kopyası; kapı onu yakalamalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SW = readFileSync(path.join(KOK, 'sw.js'), 'utf8');
const KOKEN = 'https://recla.app';

// Sahte önbellek: URL -> Response
function sahteCaches(ilk = {}) {
  const depo = new Map(Object.entries(ilk));
  const cache = {
    match: async (r) => { const v = depo.get(typeof r === 'string' ? r : r.url); return v ? v.clone() : undefined; },
    put: async (r, resp) => { depo.set(typeof r === 'string' ? r : r.url, resp); },
    addAll: async () => {},
  };
  return {
    depo,
    caches: {
      open: async () => cache,
      match: async (r) => cache.match(r),
      keys: async () => [],
      delete: async () => true,
    },
  };
}

// sw.js'i sahte SW ortamında koşturur, tek bir fetch olayı yollar, cevabı ve bekletilen işleri döndürür.
async function swFetch(kaynak, { yol, ag, onbellek = {}, sureMs }) {
  const dinleyiciler = {};
  const { depo, caches } = sahteCaches(onbellek);
  const self = {
    addEventListener: (tip, fn) => { dinleyiciler[tip] = fn; },
    skipWaiting: () => Promise.resolve(),
    location: { origin: KOKEN },
    clients: { matchAll: async () => [], claim: async () => {} },
  };
  let agCagri = 0;
  const fetch = async (req) => { agCagri++; return ag(req); };
  const kod = sureMs != null ? kaynak.replace(/const AG_SURE_MS = \d+;/, `const AG_SURE_MS = ${sureMs};`) : kaynak;
  const ctx = vm.createContext({ self, caches, URL, Request, Response, Headers, fetch, setTimeout, clearTimeout, console });
  vm.runInContext(kod, ctx, { filename: 'sw.js' });
  assert.ok(dinleyiciler.fetch, 'fetch dinleyicisi kayıtlı olmalı');
  const req = new Request(KOKEN + yol, { cache: 'no-store' });
  let cevapP = null;
  const bekleyen = [];
  dinleyiciler.fetch({ request: req, respondWith: (p) => { cevapP = p; }, waitUntil: (p) => bekleyen.push(p) });
  assert.ok(cevapP, `${yol}: SW bu isteğe cevap vermeli (respondWith)`);
  const cevap = await cevapP;
  await Promise.all(bekleyen);
  return { cevap, depo, agCagri };
}

const ESKI_GOVDE = JSON.stringify({ surum: 1, son_yazim: '2026-10-02T17:00:00Z', son: [] });
const YENI_GOVDE = JSON.stringify({ surum: 1, son_yazim: '2026-10-02T18:25:00Z', son: [] });
const ESKI_AN = '2026-10-02T17:01:00.000Z';
function eskiKopya(yol) {
  return { [KOKEN + yol]: new Response(ESKI_GOVDE, { headers: { 'Content-Type': 'application/json', 'X-Recla-Onbellek': ESKI_AN } }) };
}
const agCalisiyor = () => new Response(YENI_GOVDE, { status: 200, headers: { 'Content-Type': 'application/json' } });
const agDusuk = () => Promise.reject(new TypeError('Failed to fetch'));

// Kırmızı örnek: canlı veri dalı cache-first (eski davranış: önce önbellek, yoksa ağ).
const CACHE_FIRST_SW = SW.replace(/async function canliVeri\(event\) \{[\s\S]*?\n\}\n/, `async function canliVeri(event) {
  const req = event.request;
  const cached = await caches.match(req);
  return cached || fetch(req);
}
`);
assert.notEqual(CACHE_FIRST_SW, SW, 'kırmızı örnek üretilemedi: canliVeri gövdesi bulunamadı');

const YOLLAR = ['/robots/hareket.json', '/robots/hareket-tam.json', '/beyin/odul.json', '/bekirzade/hareket.json'];

// (a) ağ çalışıyorsa önbellekteki eski kopya değil ağ cevabı döner, önbellek tazelenir
async function agCevabiKontrol(kaynak, yol) {
  const { cevap, depo, agCagri } = await swFetch(kaynak, { yol, ag: agCalisiyor, onbellek: eskiKopya(yol) });
  assert.equal(agCagri, 1, `${yol}: ağa gidilmeli`);
  assert.equal(await cevap.text(), YENI_GOVDE, `${yol}: ağ çalışırken önbellekteki eski kopya dönmemeli`);
  assert.equal(cevap.headers.get('X-Recla-Onbellek'), null, `${yol}: ağ cevabı önbellek başlığı taşımamalı`);
  const yazilan = depo.get(KOKEN + yol);
  assert.equal(await yazilan.clone().text(), YENI_GOVDE, `${yol}: önbellek ağ cevabıyla tazelenmeli`);
  const an = yazilan.headers.get('X-Recla-Onbellek');
  assert.ok(an && !Number.isNaN(Date.parse(an)) && an !== ESKI_AN, `${yol}: önbelleğe yazılış anı başlıkta olmalı (${an})`);
}

for (const yol of YOLLAR) {
  test(`(a) ağ çalışıyor: ${yol} ağ cevabı döner, önbellek tazelenir`, async () => {
    await agCevabiKontrol(SW, yol);
  });
}

test('(b) kırmızı: cache-first kopya ağ çalışırken eski kopyayı verir → kapı KALIR', async () => {
  await assert.rejects(() => agCevabiKontrol(CACHE_FIRST_SW, '/robots/hareket.json'), assert.AssertionError);
  const { cevap } = await swFetch(CACHE_FIRST_SW, { yol: '/robots/hareket.json', ag: agCalisiyor, onbellek: eskiKopya('/robots/hareket.json') });
  assert.equal(await cevap.text(), ESKI_GOVDE, 'kırmızı örnek arızanın kendisini üretmeli (eski kopya)');
});

test('(c) ağ düşük: önbellek kopyası + X-Recla-Onbellek başlığı döner', async () => {
  const { cevap, agCagri } = await swFetch(SW, { yol: '/robots/hareket.json', ag: agDusuk, onbellek: eskiKopya('/robots/hareket.json') });
  assert.equal(agCagri, 1, 'önce ağ denenmeli');
  assert.equal(await cevap.text(), ESKI_GOVDE);
  assert.equal(cevap.headers.get('X-Recla-Onbellek'), ESKI_AN, 'önbellek kopyası yazılış anını taşımalı');
});

test('(c) zaman aşımı: ağ sürede cevap vermezse önbellek kopyası + başlık döner', async () => {
  const yavas = () => new Promise((coz) => setTimeout(() => coz(agCalisiyor()), 200));
  const { cevap } = await swFetch(SW, { yol: '/robots/hareket.json', ag: yavas, onbellek: eskiKopya('/robots/hareket.json'), sureMs: 20 });
  assert.equal(await cevap.text(), ESKI_GOVDE);
  assert.equal(cevap.headers.get('X-Recla-Onbellek'), ESKI_AN);
});

test('(c) ağ düşük + önbellek boş: sahte veri üretilmez, istek hata verir', async () => {
  await assert.rejects(() => swFetch(SW, { yol: '/robots/hareket.json', ag: agDusuk, onbellek: {} }));
});

test('ağ HTTP hata kodu verirse (ör. 502) o cevap aynen döner, önbelleğe yazılmaz', async () => {
  const { cevap, depo } = await swFetch(SW, { yol: '/robots/hareket.json', ag: () => new Response('x', { status: 502 }), onbellek: eskiKopya('/robots/hareket.json') });
  assert.equal(cevap.status, 502);
  assert.equal(depo.get(KOKEN + '/robots/hareket.json').headers.get('X-Recla-Onbellek'), ESKI_AN, 'hata cevabı önbelleği ezmemeli');
});

test('statik varlık (icon.svg) cache-first kalır: önbellek varsa ağa gidilmez', async () => {
  const { cevap, agCagri } = await swFetch(SW, { yol: '/icon.svg', ag: agCalisiyor, onbellek: { [KOKEN + '/icon.svg']: new Response('<svg/>') } });
  assert.equal(agCagri, 0);
  assert.equal(await cevap.text(), '<svg/>');
});

test('sw.js CACHE sürümü v400 ya da üstü (eski cache-first JSON kopyaları activate\'te silinir)', () => {
  const v = Number(/const CACHE = 'recla-shell-v(\d+)'/.exec(SW)[1]);
  assert.ok(v >= 400, `CACHE v${v}`);
  assert.match(SW, /keys\.filter\(\(k\) => k !== CACHE\)\.map\(\(k\) => caches\.delete\(k\)\)/, 'activate eski önbellek adlarını silmeli');
});

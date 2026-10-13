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
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SW = readFileSync(path.join(KOK, k22Eski('sw.js')), 'utf8');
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

// ---------- sayfa tarafı: beyin katmanı önbellek başlığını okur ----------
// Yayındaki prototip/beyin-katman.js'ten veri okuma parçaları (sonKayit · onbellek · durdu · al) kesilir, sahte fetch ile koşturulur.
const KATMAN = readFileSync(path.join(KOK, k22Eski('prototip'), 'beyin-katman.js'), 'utf8');
function katmanParca() {
  const bas = KATMAN.indexOf('  function sonKayit(v)');
  const son = KATMAN.indexOf('\n', KATMAN.indexOf('  function al(u)'));
  assert.ok(bas > 0 && son > bas, 'beyin-katman.js veri okuma parçası bulunamadı');
  let parca = KATMAN.slice(bas, son);
  // al() çok satırlı olabilir: kapanan parantez sayısı denkleşene kadar devam
  let i = son;
  const denk = (x) => (x.match(/\(/g) || []).length === (x.match(/\)/g) || []).length;
  while (!denk(parca) && i < KATMAN.length) { const j = KATMAN.indexOf('\n', i + 1); parca = KATMAN.slice(bas, j); i = j; }
  return parca;
}
async function katmanOku(basliklar) {
  const govde = JSON.stringify({ surum: 1, son: [{ zaman: new Date(Date.now() - 5 * 60000).toISOString(), robot: 'site' }] });
  // al() 8 sn zaman aşımı yarışı taşır (TUR 6): sayfadaki gibi setTimeout/clearTimeout kum bağlamında da var
  const ctx = vm.createContext({ fetch: async () => new Response(govde, { headers: basliklar }), DURDU_DK: 60, Date, Object, isNaN, setTimeout, clearTimeout });
  vm.runInContext(katmanParca(), ctx, { filename: 'beyin-katman-parca.js' });
  const v = await vm.runInContext('al("/robots/hareket.json")', ctx);
  return { onbellek: ctx.onbellek(v), durdu: ctx.durdu(v), anahtarlar: Object.keys(v) };
}

test('beyin katmanı: ağ cevabı (başlıksız) 5 dk önceki kayıtla canlı sayılır', async () => {
  const r = await katmanOku({});
  assert.equal(r.onbellek, null);
  assert.equal(r.durdu, false);
});

test('beyin katmanı: X-Recla-Onbellek başlıklı cevap canlı sayılmaz, okuma anı taşınır (JSON alanı eklenmez)', async () => {
  const r = await katmanOku({ 'X-Recla-Onbellek': ESKI_AN });
  assert.equal(r.onbellek, ESKI_AN);
  assert.equal(r.durdu, true, 'önbellek kopyası "canlı" gösterilmemeli');
  assert.ok(!r.anahtarlar.includes('__onbellek'), 'işaret sayılabilir alan olmamalı');
});

test('beyin katmanı: durum satırı ve tuval "çevrimdışı · son okuma" etiketini önbellek kopyasında basar', () => {
  assert.match(KATMAN, /cevrimdisi: "çevrimdışı · son okuma "/);
  assert.match(KATMAN, /cevrimdisi: "offline · last read "/);
  assert.match(KATMAN, /if \(onbellek\(v\)\) parca\.unshift\(t\.cevrimdisi \+ saat\(onbellek\(v\)\)\)/);
  assert.match(KATMAN, /onbellek\(v\) \? t\.cevrimdisi \+ saat\(onbellek\(v\)\)/);
  // TUR 3 (6 Eki): robotCanli yalnız kaydırmaya bağlı minik robotların canlılık ölçütüydü; o katman kaldırıldı (test/tek-cekmece 'minik robot 0')
  assert.doesNotMatch(KATMAN, /function robotCanli\(/);
});

// ---------- sayfa tarafı: /robots canlı hareket betiği ----------
const ROBOTS = readFileSync(path.join(KOK, k22Eski('robots.html')), 'utf8');
const ROBOTS_BETIK = [...ROBOTS.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.includes('RC_HAREKET={'));
function robotsKos(betik, basliklar) {
  const el = () => ({ textContent: '', a: {}, sinif: new Set(), classList: null, removeAttribute(k) { delete this.a[k]; }, setAttribute(k, v) { this.a[k] = v; } });
  const kutu = el(); kutu.classList = { add: (...x) => x.forEach((c) => kutu.sinif.add(c)), remove: (...x) => x.forEach((c) => kutu.sinif.delete(c)) };
  const yazi = el(); yazi.classList = { add() {}, remove() {} };
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'ozet' : '/robots/hareket.json'), querySelectorAll: () => [],
    querySelector: (q) => (q === '[data-hk-durum]' ? kutu : q === '[data-hk-durum-metin]' ? yazi : null) };
  const document = { hidden: false, documentElement: { lang: 'tr' }, addEventListener() {},
    querySelector: (q) => (q === '[data-hk]' ? K : null), querySelectorAll: () => [], createElement: () => el() };
  const simdi = new Date().toISOString();
  const anlik = JSON.parse(readFileSync(path.join(KOK, k22Eski('tools/kur/hareket-son.json')), 'utf8'));
  const cevap = { surum: 1, simdi, son_yazim: simdi, son: anlik.son.filter((r) => r.kaynak !== 'konusma').slice(0, 30), sayac: anlik.sayac };
  let bitti; const tamam = new Promise((r) => { bitti = r; });
  const ctx = { document, console: { error() {}, info() {} }, Intl, Date, Math, JSON, String, Object, isNaN, Array, Number, setInterval() {},
    fetch: () => { const p = Promise.resolve({ ok: true, headers: new Headers(basliklar), json: () => Promise.resolve(cevap) }); p.finally(() => setTimeout(bitti, 0)); return p; } };
  ctx.window = ctx;
  vm.runInNewContext(betik, ctx);
  return tamam.then(() => new Promise((r) => setTimeout(r, 0))).then(() => ({ metin: yazi.textContent, sinif: [...kutu.sinif] }));
}

test('/robots: ağ cevabı (başlıksız, taze) "Canlı" yazar', async () => {
  assert.ok(ROBOTS_BETIK, 'canlı hareket betiği yok');
  const r = await robotsKos(ROBOTS_BETIK, {});
  assert.match(r.metin, /^Hareket listesinin son kaydı: \d{1,2} \S+ \d{4}, \d\d:\d\d/, r.metin);   // B26 · METIN c-9 (canlı = hk-canli sınıfı)
  assert.deepEqual(r.sinif, ['hk-canli']);
});

test('/robots: önbellek kopyası "Canlı" değil "Çevrimdışı · son okuma <saat>" yazar, kutu durdu sınıfında', async () => {
  const r = await robotsKos(ROBOTS_BETIK, { 'X-Recla-Onbellek': ESKI_AN });
  assert.match(r.metin, /^Çevrimdışı · son okuma \d{1,2} \S{3} 20:01\./, r.metin);
  assert.deepEqual(r.sinif, ['hk-durdu']);
});

test('kırmızı: başlığı okumayan /robots betiği önbellek kopyasını "Canlı" diye gösterir (kapı yakalar)', async () => {
  const eski = ROBOTS_BETIK.replace(/\n\s*if\(ONBELLEK&&d\.kip!=="basili"\) d=\{kip:"cevrimdisi",dk:d\.dk\};/, '');
  assert.notEqual(eski, ROBOTS_BETIK, 'kırmızı örnek üretilemedi');
  const r = await robotsKos(eski, { 'X-Recla-Onbellek': ESKI_AN });
  assert.doesNotMatch(r.metin, /^Çevrimdışı/, 'eski betik arızanın kendisini üretmeli (önbellek güncel gibi)');
  assert.deepEqual(r.sinif, ['hk-canli'], 'eski betik önbelleği canlı sınıfıyla gösterir');
});

test('/robots/hareket sayfası ve üretici aynı başlık okumasını taşır', () => {
  const tam = readFileSync(path.join(KOK, k22Eski('robots/hareket/index.html')), 'utf8');
  const uretici = readFileSync(path.join(KOK, k22Eski('tools/kur/kur_hareket.py')), 'utf8');
  for (const [ad, s] of [['robots/hareket/index.html', tam], ['kur_hareket.py', uretici], ['robots.html', ROBOTS]]) {
    assert.ok(s.includes('r.headers.get("X-Recla-Onbellek")'), `${ad}: başlık okunmuyor`);
    assert.ok(s.includes('if(ONBELLEK&&d.kip!=="basili") d={kip:"cevrimdisi",dk:d.dk};'), `${ad}: çevrimdışı kipi yok`);
  }
});

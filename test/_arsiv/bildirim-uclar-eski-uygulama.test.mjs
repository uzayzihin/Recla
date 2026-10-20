// Onay sistemi (0095) · SW push/notificationclick + /api/push-anahtar + /app onay sayfası + vercel.json.
// Koşum: node --test test/bildirim-uclar.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => fs.readFileSync(path.join(KOK, y), 'utf8');
const SW = oku('sw.js');
// tek tam (4 Eki): canlı uygulama tek prototipte /app/uygulama'da (app/uygulama/index.html); /app prototip
const APP = oku('app/uygulama/index.html');
const VERCEL = JSON.parse(oku('vercel.json'));
const require = createRequire(import.meta.url);

// ---------- SW: sahte self ile push ve notificationclick ----------
function swKur({ pencereler = [] } = {}) {
  const dinleyiciler = {};
  const bildirimler = [];
  const acilan = [];
  const self = {
    addEventListener: (tip, fn) => { dinleyiciler[tip] = fn; },
    skipWaiting: () => Promise.resolve(),
    location: { origin: 'https://recla.app' },
    registration: { showNotification: async (b, o) => { bildirimler.push({ baslik: b, ...o }); } },
    navigator: {},
    clients: {
      matchAll: async () => pencereler,
      claim: async () => {},
      openWindow: async (u) => { acilan.push(u); return null; },
    },
  };
  const caches = { keys: async () => [], delete: async () => true, open: async () => ({ addAll: async () => {}, put: async () => {} }), match: async () => undefined };
  vm.runInContext(SW, vm.createContext({ self, caches, URL, Response, fetch: async () => new Response(''), console }));
  const bekle = [];
  const olay = (ek) => ({ waitUntil: (p) => bekle.push(p), ...ek });
  return { dinleyiciler, bildirimler, acilan, olay, bitir: () => Promise.all(bekle) };
}
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

test('sw: push → bildirim, dokununca /app/onay/<id>', async () => {
  const s = swKur();
  s.dinleyiciler.push(s.olay({ data: { json: () => ({ id: ID, baslik: 'Onay bekliyor: mail', govde: 'Supervise maili' }) } }));
  await s.bitir();
  assert.equal(s.bildirimler.length, 1);
  assert.equal(s.bildirimler[0].baslik, 'Onay bekliyor: mail');
  assert.equal(s.bildirimler[0].data.url, `/app/onay/${ID}`);
  assert.equal(s.bildirimler[0].tag, `onay-${ID}`);
});

test('kırmızı: bozuk/boş içerikte de bildirim gösterilir (sessiz push yok → iOS aboneliği düşmez)', async () => {
  for (const data of [null, { json: () => { throw new Error('bozuk'); } }, { json: () => ({ id: 'javascript:alert(1)' }) }]) {
    const s = swKur();
    s.dinleyiciler.push(s.olay({ data }));
    await s.bitir();
    assert.equal(s.bildirimler.length, 1, `data=${JSON.stringify(data)}`);
    assert.equal(s.bildirimler[0].data.url, '/app');
  }
});

test('sw: açık pencere yoksa yeni pencere; varsa onu yönlendirir', async () => {
  const s = swKur();
  const kapandi = [];
  s.dinleyiciler.notificationclick(s.olay({ notification: { close: () => kapandi.push(1), data: { url: `/app/onay/${ID}` } } }));
  await s.bitir();
  assert.deepEqual(s.acilan, [`https://recla.app/app/onay/${ID}`]);
  assert.equal(kapandi.length, 1);
  const gidilen = [];
  const pencere = { url: 'https://recla.app/app', navigate: async (u) => { gidilen.push(u); return pencere; }, focus: async () => {} };
  const s2 = swKur({ pencereler: [pencere] });
  s2.dinleyiciler.notificationclick(s2.olay({ notification: { close: () => {}, data: { url: `/app/onay/${ID}` } } }));
  await s2.bitir();
  assert.deepEqual(gidilen, [`https://recla.app/app/onay/${ID}`]);
  assert.equal(s2.acilan.length, 0);
});

test('kırmızı: bildirim verisi başka kökene ya da /app dışına yönlendiremez', async () => {
  for (const url of ['https://kotu.example/x', '//kotu.example/app', '/robots', '/api/push-anahtar']) {
    const s = swKur();
    s.dinleyiciler.notificationclick(s.olay({ notification: { close: () => {}, data: { url } } }));
    await s.bitir();
    assert.equal(s.acilan.length, 0, url);
  }
});

test('sw: CACHE v400+, /api/ önbelleğe alınmaz (anahtar yanıtı donmaz)', () => {
  const v = Number(/recla-shell-v(\d+)/.exec(SW)[1]);
  assert.ok(v >= 400, `CACHE v${v}`);
  assert.match(SW, /url\.pathname\.startsWith\('\/api\/'\)/);
});

// ---------- /api/push-anahtar ----------
function cagir(yontem, env) {
  const eski = process.env.VAPID_PUBLIC_KEY;
  if (env === undefined) delete process.env.VAPID_PUBLIC_KEY; else process.env.VAPID_PUBLIC_KEY = env;
  delete require.cache[require.resolve('../api/push-anahtar.js')];
  const h = require('../api/push-anahtar.js');
  const res = { basliklar: {}, statusCode: 0, govde: '', setHeader(k, v) { this.basliklar[k] = v; }, end(g) { this.govde = g || ''; } };
  h({ method: yontem }, res);
  if (eski === undefined) delete process.env.VAPID_PUBLIC_KEY; else process.env.VAPID_PUBLIC_KEY = eski;
  return { kod: res.statusCode, js: res.govde ? JSON.parse(res.govde) : null, basliklar: res.basliklar };
}
const ORNEK_ACIK = 'B' + 'A'.repeat(86);

test('api: anahtar varsa 200 ve yalnız açık anahtar; önbellek yok', () => {
  const r = cagir('GET', ORNEK_ACIK);
  assert.equal(r.kod, 200);
  assert.deepEqual(r.js, { ok: true, anahtar: ORNEK_ACIK });
  assert.equal(r.basliklar['Cache-Control'], 'no-store');
});

test('kırmızı: anahtar yok / biçimsiz / özel anahtar biçiminde → 500 config (kapalı arıza); POST 405', () => {
  for (const env of [undefined, '', 'abc', 'A'.repeat(43), 'B' + 'A'.repeat(85)]) {
    const r = cagir('GET', env);
    assert.equal(r.kod, 500, String(env));
    assert.deepEqual(r.js, { ok: false, reason: 'config' });
  }
  assert.equal(cagir('POST', ORNEK_ACIK).kod, 405);
});

// ---------- /app ----------
test('app: onay sayfası karar RPC\'sine ekranda gösterilen mührü yollar; izin yalnız düğmeyle', () => {
  const bas = APP.indexOf('<script id="rc-onay-js">');
  assert.ok(bas > 0, 'onay modülü yok');
  const blok = APP.slice(bas, APP.indexOf('</script>', bas));
  assert.match(blok, /sb\.rpc\('onay_karar', \{ p_id: r\.id, p_karar: karar, p_muhur: r\.content_hash \}\)/);
  assert.match(blok, /userVisibleOnly: true/);
  // requestPermission yalnız aboneOl içinde; aboneOl yalnız düğme tıklamasında çağrılır.
  assert.equal((blok.match(/requestPermission\(/g) || []).length, 1);
  assert.equal((blok.match(/aboneOl\(/g) || []).length, 2, 'tanım + tek çağrı');
  assert.match(blok, /addEventListener\('click', async \(ev\) => \{[\s\S]{0,200}aboneOl\(durumEl\)/);
  // metin kaçışsız basılmaz
  assert.ok(!/\$\{p\.metin\}|\$\{r\.summary\}|\$\{a\}<\/li>/.test(blok), 'kaçışsız alan');
  // SW güncelleme dinleyicisi tek kalır (sw-yenileme kapısı)
  assert.equal((APP.match(/navigator\.serviceWorker\.addEventListener\('message'/g) || []).length, 1);
});

test('app: ayarlar kartı kancası ve derin yol biçimi', () => {
  assert.match(APP, /rcBildirimAyarKarti\(/);
  const m = /const ONAY_YOLU = (\/.*\/i);/.exec(APP);
  assert.ok(m);
  const re = eval(m[1]);
  assert.ok(re.test(`/app/onay/${ID}`));
  for (const kotu of [`/onay/${ID}`, `/app/onay/${ID}/x`, '/app/onay/1', `/app/onay/${ID}?`.replace('?', '%3F')]) assert.ok(!re.test(kotu), kotu);
});

test('vercel: /app/onay/:id → canlı uygulama (tek tam: /app/uygulama)', () => {
  const r = VERCEL.rewrites.find((x) => x.source === '/app/onay/:id');
  assert.ok(r, 'rewrite yok');
  assert.equal(r.destination, '/app/uygulama');
});

// ---------- /app · onay sistemi (0095) ----------
const MODUL = (() => { const b = APP.indexOf('<script id="rc-onay-js">'); return APP.slice(b, APP.indexOf('</script>', b)); })();

test('app: Onay ekranı iki bölüm (dış işler · mesaj partileri); menü adı Onay (S4)', () => {
  assert.match(MODUL, /Recla'nın dış işleri/);
  assert.match(MODUL, /Mesaj partileri/);
  assert.match(MODUL, /\.from\('approvals'\)[\s\S]{0,200}\.like\('subject_type', 'dis_eylem:%'\)/);
  const f = APP.slice(APP.indexOf('async function showApprovalsSheet(){'), APP.indexOf('async function showApprovalsSheet(){') + 2000);
  assert.match(f, /window\.rcOnayIkiBolum\(sheet\.querySelector\("\.rc-ds__body"\)\)/, 'parti ekranı ikinci bölüme çizilmiyor');
  assert.match(f, /\.eq\("status", "awaiting_approval"\)/, 'parti bölümü batches okumuyor');
  assert.match(APP, /<\/svg>Onay<span class="v2-rozet" data-v2-onay-sayi/);
});

test('app: tek onay ayarı sunucuda; tarayıcı kopyaları kaldırıldı', () => {
  assert.match(MODUL, /sb\.rpc\('onay_ayari_oku'\)/);
  assert.match(MODUL, /sb\.rpc\('onay_ayari_yaz', \{ p_kip: i\.value \}\)/);
  for (const k of ['her_eylem', 'kritik', 'kural']) assert.ok(MODUL.includes(`['${k}',`), k);
  assert.match(MODUL, /Dışarıya giden her iş her kipte sorulur/);
  const ayar = APP.slice(APP.indexOf('async function showSettingsSheet(){'), APP.indexOf('async function showSettingsSheet(){') + 40000);
  assert.match(ayar, /rcOnayAyarKarti\?\.\(body\.querySelector\('\[data-onay-ayar\]'\)\)/);
  // kırmızı: sunucuda okuyan kodu olmayan iki eski anahtar geri gelmez
  assert.ok(!/auto_approve_cap_tl\s*:/.test(APP), 'auto_approve_cap_tl yazımı');
  assert.ok(!/data-f="auto_cap"/.test(APP), 'otomatik onay tavanı kutusu');
  assert.ok(!/toggleRow\("✓", lang\.set\.queue/.test(APP), 'localStorage onay kuyruğu anahtarı');
});

test('app: göç canlıda yoksa örnek veri yok, "kurulmadı" yazılır', () => {
  assert.match(MODUL, /const kurulmamis = \(e\) =>/);
  assert.match(MODUL, /göç 0095 bekliyor/);
  assert.ok(!/ornek|örnek satır|demo/i.test(MODUL.replace('Burada örnek veri gösterilmez', '')), 'örnek veri');
});

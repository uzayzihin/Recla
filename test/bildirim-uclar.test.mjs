// Onay sistemi (0095) · SW push/notificationclick + /api/push-anahtar + vercel.json. Eski ikinci kabuğun (app/uygulama) onay modülü
// testleri arşivde (test/_arsiv/bildirim-uclar-eski-uygulama); /app kabuğunda onay dokunuşu sonraki aşamada (KİKS §EO aşama planı).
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

test('vercel: /app/onay/:id → tek /app kabuğu (KİKS §EO; ikinci kabuk yok)', () => {
  const r = VERCEL.rewrites.find((x) => x.source === '/app/onay/:id');
  assert.ok(r, 'rewrite yok');
  assert.equal(r.destination, '/app');   // cleanUrls: .html hedefli yeniden yazma önizlemede 404 verdi (20 Eki ölçüm)
});

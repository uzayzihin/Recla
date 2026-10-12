// /robots: sayfada basılı saat ve elle yazılmış sayı yok (kural 12). İki satır:
//  1) Recla kartındaki "son hareket": basımda saat taşımaz; sayfanın canlı hareket betiği /robots/hareket.json'un en yeni
//     (sınama dışı) satırından doldurur, okunamazsa saat değil nedeni yazar. İkinci istek atılmaz (aynı cevap).
//  2) "İş ortakları ve portallar" satırı: sayılar diskten ölçülür (envanter.musteri_parcalari), elle yazılan sayı sınamada düşer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');

// ——— 1 · son hareket ———————————————————————————————————————————————————————————————————————————————
const SABIT_SAAT = /son hareket \d{1,2} [A-ZÇĞİÖŞÜa-zçğıöşü]{3} \d\d:\d\d|last activity [A-Z][a-z]{2} \d{1,2}, \d\d:\d\d/;
function sabitSaatSorunu(html) {
  const sorun = [];
  if (SABIT_SAAT.test(html)) sorun.push(`basılı sabit saat: ${html.match(SABIT_SAAT)[0]}`);
  const n = (html.match(/<span data-son-hareket>/g) || []).length;
  if (n < 3) sorun.push(`data-son-hareket yeri ${n} (görünür + TR + EN sözlük = 3 olmalı)`);
  return sorun;
}

test('robots.html: Recla kartında basılı "son hareket" saati yok, yerini canlı betik doldurur', () => {
  assert.deepEqual(sabitSaatSorunu(oku('robots.html')), []);
});

test('kırmızı: sayfaya elle saat yazılırsa sınama yakalar', () => {
  const s = oku('robots.html').replace('<span data-son-hareket>son hareket: canlı listeden okunuyor</span>', 'son hareket 30 Eyl 14:01');
  const sorun = sabitSaatSorunu(s);
  assert.ok(sorun.some((x) => x.includes('30 Eyl 14:01')), sorun.join(' | '));
  assert.ok(sorun.some((x) => x.includes('data-son-hareket yeri 2')), sorun.join(' | '));
  const en = oku('robots.html').replace('<span data-son-hareket>last activity: reading the live list</span>', 'last activity Sep 30, 14:01');
  assert.ok(sabitSaatSorunu(en).length > 0, 'İngilizce sabit saat kaçtı');
});

test('üretici: kur_kadro son hareketi basılı saatle yazmaz', () => {
  const src = oku('tools/kur/kur_kadro.py');
  assert.ok(!/son hareket %s|last activity %s/.test(src), 'kur_kadro hâlâ "son hareket %s" basıyor');
  assert.ok(src.includes('data-son-hareket'), 'kur_kadro canlı yer tutucuyu basmıyor');
  assert.ok(oku('tools/kur/kur_hareket.py').includes('function sonHareket('), 'kur_hareket betiğinde sonHareket yok');
});

function kos(cevap, { dus = false } = {}) {
  const s = oku('robots.html');
  const betik = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.includes('RC_HAREKET={'));
  assert.ok(betik, 'canlı hareket betiği yok');
  const el = (metin) => ({ textContent: metin, a: {}, classList: { add() {}, remove() {} }, removeAttribute(k) { delete this.a[k]; },
    setAttribute(k, v) { this.a[k] = v; }, hasAttribute(k) { return k in this.a; } });
  const yer = el('son hareket: canlı listeden okunuyor');
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'ozet' : '/robots/hareket.json'), querySelectorAll: () => [], querySelector: () => null };
  const document = { hidden: false, documentElement: { lang: 'tr' }, addEventListener() {},
    querySelector: (q) => (q === '[data-hk]' ? K : null), querySelectorAll: (q) => (q === '[data-son-hareket]' ? [yer] : []), createElement: () => el('') };
  let istek = 0, bitti;
  const tamam = new Promise((r) => { bitti = r; });
  const ctx = { document, console: { error() {}, info() {} }, Intl, Date, Math, JSON, String, Object, isNaN, Array, Number, setInterval() {},
    fetch: () => { istek++; const p = dus ? Promise.reject(new Error('ağ')) : Promise.resolve({ ok: true, json: () => Promise.resolve(cevap) });
      p.catch(() => {}).finally(() => setTimeout(bitti, 0)); return p; } };
  ctx.window = ctx;
  vm.runInNewContext(betik, ctx);
  return tamam.then(() => new Promise((r) => setTimeout(r, 0))).then(() => ({ metin: yer.textContent, zaman: yer.a['data-zaman'], istek }));
}
const ANLIK = JSON.parse(oku('tools/kur/hareket-son.json'));
const simdi = new Date().toISOString();
const ozet = (son) => ({ surum: 1, simdi, son_yazim: simdi, son, sayac: ANLIK.sayac });
const satirlar = ANLIK.son.filter((r) => r.kaynak !== 'konusma').slice(0, 30);

test('canlı cevap: son hareket en yeni sınama dışı satırın zamanından yazılır, tek istek', async () => {
  const beklenen = Math.max(...satirlar.filter((r) => r.tur !== 'sinama').map((r) => Date.parse(r.zaman)));
  const r = await kos(ozet(satirlar));
  assert.equal(r.istek, 1, 'aynı yükte ikinci istek atıldı');
  assert.match(r.metin, /^son hareket \d{1,2} \S{3} \d\d:\d\d$/, r.metin);
  assert.equal(r.zaman, new Date(beklenen).toISOString());
});

test('kırmızı: en yeni satır sınamaysa onun saati yazılmaz', async () => {
  const gercek = satirlar.find((r) => r.tur !== 'sinama');
  assert.ok(gercek, 'fikstürde sınama dışı satır yok: sınama boş geçer');
  const sinama = { ...gercek, tur: 'sinama', zaman: new Date(Date.now() + 3600e3).toISOString() };
  const r = await kos(ozet([sinama, ...satirlar]));
  assert.notEqual(r.zaman, sinama.zaman, 'sınama satırının saati son hareket diye yazıldı');
});

test('okunamazsa sahte saat değil açık neden', async () => {
  const r = await kos(null, { dus: true });
  assert.equal(r.metin, 'son hareket okunamadı: canlı liste cevap vermedi');
  assert.equal(r.zaman, undefined);
  const bos = await kos(ozet([]));
  assert.equal(bos.metin, 'son hareket yok: canlı listede satır yok');
});

// ——— 2 · iş ortağı portalı sayısı ——————————————————————————————————————————————————————————————————
const SATIR = /(\d+) iş ortağı kaydı · (\d+) iş ortağı portalı · (\d+) örnek portal · (\d+) vaka sayfası · (\d+) ödeyen iş ortağı/g;
function portalSorunu(html, olcum) {
  const sorun = [];
  const bulunan = [...html.matchAll(SATIR)];
  if (!bulunan.length) sorun.push('portal satırı yok');
  for (const m of bulunan) {
    const sayi = m.slice(1).map(Number);
    if (JSON.stringify(sayi) !== JSON.stringify(olcum)) sorun.push(`basılı ${sayi.join('/')} ≠ diskten ölçülen ${olcum.join('/')}`);
  }
  return sorun;
}
const DEFTER = path.join(process.env.RECLA_ENVANTER_KOK || path.join(os.homedir(), 'Documents', '$'), 'Robotlar/motor/musteri_defteri.py');
const olcumAl = () => {
  const r = spawnSync('python3', ['-c', 'import json,envanter as E; print(json.dumps([n for _, n in E.musteri_parcalari()]))'],
    { cwd: path.join(KOK, k22Eski('tools/kur')), encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, r.stderr.slice(-800));
  return JSON.parse(r.stdout.trim().split('\n').pop());
};

test('robots.html: iş ortağı portalı sayıları diskten ölçülenle aynı (elle sayı yok)', { skip: !existsSync(DEFTER) && 'defter bu makinede yok' }, () => {
  const olcum = olcumAl();
  assert.deepEqual(portalSorunu(oku('robots.html'), olcum), []);
  const blok = JSON.parse(oku('tools/kur/envanter-son.json')).ek.find((e) => e.id === 'musteri');
  assert.deepEqual(blok.parca.map((q) => q.sayi), olcum, 'envanter-son.json müşteri bloğu bugünkü diskten sapıyor');
});

test('kırmızı: portal sayısı elle yazılırsa sınama yakalar', () => {
  const s = oku('robots.html');
  const m = [...s.matchAll(SATIR)][0];
  assert.ok(m, 'portal satırı yok');
  const olcum = m.slice(1).map(Number);
  const elle = s.replace(m[0], m[0].replace(/ · (\d+) iş ortağı portalı/, (_, n) => ` · ${Number(n) + 2} iş ortağı portalı`));
  const sorun = portalSorunu(elle, olcum);
  assert.ok(sorun.some((x) => x.includes('≠ diskten ölçülen')), sorun.join(' | '));
});

test('EN: portal satırında "client" yok, business partner', () => {
  const s = oku('robots.html');
  const en = s.match(/"k\d+": "[^"]*\bsample portals?\b[^"]*"/);
  assert.ok(en, 'İngilizce portal satırı yok');
  assert.ok(!/client/i.test(en[0]), en[0]);
  assert.match(en[0], /business partner portals?/);
  assert.ok(!/"Clients and portals/.test(s), 'kart başlığı hâlâ Clients');
});

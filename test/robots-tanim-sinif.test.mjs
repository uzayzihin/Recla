// /robots iki tanım kartı + /robots ve /robots/hareket "Her şey hareket" dört sınıf sayacı (27 Eyl 2026).
// Sorun (canlı ölçüm 27 Eyl 23:0x): /robots'ta iki kart "████ tanım bekleniyor" basıyordu (envanter.py INSAN_METIN · TEPE_METIN);
// canlı okuyucu sınıf verisini veriyordu (okunan 49.163 · denenen 104.258 · yapılan 51.047 · üretilen 8.853) ama kur_hareket.py
// okumuyordu → /robots/hareket'te "okunan" 0 kez geçiyordu. Kullanıcı 27 Eyl 16:09: "uretilen hareket ayri · yapian hareket ayri ·
// denenen hareket ayri · okunan ayri". Ders XJUqWH34:15 "I don't recommend any of you pretend that something is implemented when
// it isn't." → ölçülemeyen sınıf 0 değil ████ + "ölçülemedi".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');
const SINIF = ['H1', 'H3', 'H5', 'H6', 'H4'];

test('/robots: iki tepe kartında "tanım bekleniyor" 0 (TR + EN sözlük dahil), tanım basılı', () => {
  const s = oku('robots.html');
  assert.equal((s.match(/tanım bekleniyor|definition pending/g) || []).length, 0);
  assert.ok(s.includes('One Key System'), 'One Key Robotu tanımı basılmadı');
  assert.ok(s.includes('This order is called One Key System.'), 'One Key Robotu İngilizce tanımı sözlükte yok');
  assert.ok(s.includes('yazıp Enter'), 'The Run Keyboard tanımı basılmadı');
  assert.ok(s.includes('types and sends with Enter to Recla'), 'The Run Keyboard İngilizce tanımı sözlükte yok');
});

test('envanter.py --sina: tanım kırmızısı dahil hepsi beklendiği gibi', () => {
  const r = spawnSync('python3', ['tools/kur/envanter.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr.slice(-1500));
  assert.match(r.stdout, /hepsi beklendiği gibi/);
});

for (const f of ['robots.html', 'robots/hareket/index.html']) {
  test(`${f}: Her şey hareket · beş sınıf kutusu, sayı ya da ████ (0 uydurulmaz)`, () => {
    const s = oku(f);
    const g = gorunur(s);
    const kutu = [...g.matchAll(/data-hk-sinif-sayac="(H\d+)">([^<]*)</g)];
    assert.deepEqual(kutu.map((x) => x[1]), SINIF, 'sınıf kutuları eksik ya da sırası kaymış');
    const olculemedi = kutu.every((x) => x[2] === '████');
    assert.ok(olculemedi || kutu.every((x) => /^\d+$/.test(x[2])), `kutu değeri ne sayı ne ████: ${kutu.map((x) => x[2])}`);
    if (olculemedi) assert.ok(g.includes('ölçülemedi'), 'ölçülemeyen sınıfın nedeni yazmıyor');
    else assert.ok(kutu.some((x) => Number(x[2]) > 0), 'hepsi 0: ölçüm yerine boş basım');
    const bolum = g.split('data-hk-sinif>')[1].split('data-hk-sinif-metin')[0].replace(/<[^>]+>/g, ' ');
    for (const ad of ['okunan', 'denenen', 'yapılan', 'üretilen']) assert.ok(bolum.includes(ad), `${ad} basılmadı`);
    // 0088: H3'ün alt dökümü araç adıdır, anon sayfaya çıkmaz
    assert.ok(!/data-hk-sinif[\s\S]*?(Bash|WebFetch|mcp__)/.test(g.split('data-hk-sinif-metin')[0]), 'alt döküm sızdı');
  });
}

// Denetçi #97 @4b98229 (tek bulgu): /robots'un özet cevabı "kaynaklar" taşımaz; betik okunamayan kaynak eki basılı diye pencere
// cümlesini de yazmadan dönüyordu → kutular yeni günün sayısını, not eski "son gün"ü söylüyordu. Basılı sayfanın KENDİ betiği
// sahte DOM'da koşar. Kırmızı: kaynaksız cevap + yeni son_gun → pencere cümlesi yeni günü söylemeli, basılı ek korunmalı.
function betikKos(f, cevap) {
  const s = oku(f);
  const betik = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.includes('RC_HAREKET={'));
  assert.ok(betik, `${f}: canlı hareket betiği yok`);
  const bolum = s.split('<div class="hk-sinif" data-hk-sinif>')[1].split('</p></div>')[0];
  // Basılı span'ı öznitelikleriyle al (4b98229'da ek ve pencere cümlesi tek span'daydı: <span data-hk-sinif-metin data-hk-sinif-kaynak>)
  const span = (ad) => { const m = bolum.match(new RegExp(`<span (${ad}[^>]*)>([\\s\\S]*?)</span> `)); return m ? { oz: m[1], metin: m[2].replace(/<[^>]+>/g, '') } : null; };
  const el = (metin, oz = '') => ({ textContent: metin, a: Object.fromEntries(oz.split(/\s+/).filter(Boolean).map((k) => [k.split('=')[0], ''])),
    classList: { add() {}, remove() {} }, removeAttribute(k) { delete this.a[k]; }, setAttribute(k, v) { this.a[k] = v; }, hasAttribute(k) { return k in this.a; } });
  const basili = (ad) => (span(ad) || {}).metin;
  const E = {};
  for (const ad of ['data-hk-sinif-metin', 'data-hk-sinif-kaynak']) { const x = span(ad); if (x) E[`[${ad}]`] = el(x.metin, x.oz); }
  for (const h of SINIF) { E[`[data-hk-sinif-sayac="${h}"]`] = el(''); E[`[data-hk-sinif-alt="${h}"]`] = el(''); }
  const kap = { querySelector: (q) => E[q] || null, querySelectorAll: () => [] };
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'ozet' : '/robots/hareket.json'), querySelectorAll: () => [],
    querySelector: (q) => (q === '[data-hk-sinif]' ? kap : E[q] || null) };
  const document = { hidden: false, documentElement: { lang: 'tr' }, addEventListener() {},
    querySelector: (q) => (q === '[data-hk]' ? K : null), createElement: () => el('') };
  let bitti;
  const tamam = new Promise((r) => { bitti = r; });
  const ctx = { document, window: {}, console: { error() {}, info() {} }, Intl, Date, Math, JSON, String, Object, isNaN, Array, Number,
    setInterval() {}, fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(cevap) }).finally(() => setTimeout(bitti, 0)) };
  ctx.window = ctx;
  vm.runInNewContext(betik, ctx);
  return tamam.then(() => ({ metin: E['[data-hk-sinif-metin]'].textContent, kaynak: (E['[data-hk-sinif-kaynak]'] || {}).textContent,
    h1: E['[data-hk-sinif-sayac="H1"]'].textContent, basiliKaynak: basili('data-hk-sinif-kaynak') }));
}
const ANLIK = JSON.parse(oku('tools/kur/hareket-son.json'));
const simdi = new Date().toISOString();
const sinif = { sv: 1, surum: 1, ilk_gun: '2026-08-31', son_gun: '2031-02-14',
  toplam: { H1: 777001, H3: 9, H4: 1, H5: 2, H6: 3 }, g7: { H1: 5 }, bugun: { H1: 293 } };
const ozet = { surum: 1, simdi, son_yazim: simdi, son: ANLIK.son.filter((r) => r.kaynak !== 'konusma').slice(0, 30), sayac: ANLIK.sayac, sinif };

test('robots.html: kaynaksız özet cevabı + yeni son gün → pencere cümlesi yeni günü söyler, okunamayan kaynak eki basılı kalır', async () => {
  const r = await betikKos('robots.html', ozet);
  assert.equal(r.h1, '777001', 'kutu canlı sayıyı yazmadı');
  assert.ok(r.metin.includes('son gün 14 Şubat') && r.metin.includes('Pencere 31 Ağustos – 14 Şubat'), `pencere cümlesi basılı kaldı: ${r.metin}`);
  assert.equal(r.kaynak, r.basiliKaynak, 'kaynak durumu taşımayan cevap eki silmemeli');
});

test('robots/hareket: kaynaklı cevap → ek canlı durumdan yazılır (yalnız dağıtım okunamıyor → tekil)', async () => {
  const tam = { ...ozet, kaynaklar: { dagitim: { durum: 'okunamadi' }, depo: { durum: 'okundu' } } };
  const r = await betikKos('robots/hareket/index.html', tam);
  assert.ok(r.metin.includes('son gün 14 Şubat'), r.metin);
  assert.equal(r.kaynak, 'Şu an okunamayan kaynak: dağıtım; bu kaynağın hareketi sayılara girmedi.');
  const r2 = await betikKos('robots/hareket/index.html', { ...ozet, kaynaklar: { dagitim: { durum: 'okundu' } } });
  assert.equal(r2.kaynak, '', 'kaynaklar okununca ek kalkmalı');
});

// Müşteri sayısı robotu (28 Eyl 00:5x, 20260928-MUSTERI-SAYISI-SONUC §5 D1): /robots "4 müşteri portalı" diyordu; p/ altındaki 4 dizinin
// 3'ü örnek (data-demo="1"), 1'i Recla'nın kendi portalı; tek gerçek müşteri portalı kökteki /supervise ve sayılmıyordu.
test('robots.html: örnek portal müşteri portalı sayılmaz (data-demo="1" ayrı), ödeyen müşteri kayıttan', () => {
  // F5 kelime haritası (tools/kur/kur_kelime.py:5-9): basılı satır 'N iş ortağı kaydı · N iş ortağı portalı · … · N ödeyen iş ortağı' (kur_kelime.donustur)
  const s = gorunur(oku('robots.html'));
  const demo = readdirSync(path.join(KOK, k22Eski('p'))).filter((d) => {
    try { return /data-demo="1"/.test(oku(`p/${d}/index.html`)); } catch { return false; }
  }).length;
  assert.ok(demo > 0, 'örnek portal yok: sınama boş geçer');
  const sat = (s.match(/\d+ iş ortağı kaydı · [^<]*/) || [''])[0];
  // Kullanıcı 28 Eyl 01:2x "hepsi musteri bu arada · sonsuza kadar herkesi musteri olarak yap.": sayı Müşteri defterinden (her
  // "müşteri" kartı, kendi-işi dahil; örnek-demo değil), ödeyen ayrı. Basılı sayılar = sayfanın kaynağı (envanter-son.json musteri bloğu).
  const tur = sat.match(/^(\d+) iş ortağı kaydı · (\d+) iş ortağı portalı · (\d+) örnek portal · (\d+) vaka sayfası · (\d+) ödeyen iş ortağı$/);
  assert.ok(tur, `defter biçimi değil: ${sat}`);
  const blok = JSON.parse(oku('tools/kur/envanter-son.json')).ek.find((e) => e.id === 'musteri');
  assert.deepEqual(tur.slice(1).map(Number), blok.parca.map((q) => q.sayi), 'basılı müşteri sayıları kaynaktan sapıyor');
  assert.deepEqual(blok.parca.map((q) => q.id), ['musteri_kaydi', 'portal', 'ornek_portal', 'vaka', 'odeyen']);
  assert.ok(sat.includes(`${demo} örnek portal`), `örnek portal ayrı sayılmıyor: ${sat}`);
  const portal = Number((sat.match(/(\d+) iş ortağı portalı/) || [])[1]);
  const pDizin = readdirSync(path.join(KOK, k22Eski('p'))).filter((d) => existsSync(path.join(KOK, k22Eski('p'), d, 'index.html'))).length;
  assert.ok(Number.isInteger(portal) && portal !== pDizin, `müşteri portalı p/ dizin sayısı (${pDizin}): örnekler sayılıyor`);
  assert.match(sat, /(\d+|████) ödeyen iş ortağı/, `ödeyen iş ortağı sayısı yok: ${sat}`);
  // Kartın büyük sayısı müşteri kaydıdır, parçaların toplamı değil ("8" müşteri sanılıyordu)
  const kart = (s.match(/<b>(\d+)<\/b><span><span data-i18n="k\d+">İş ortakları ve portallar/) || [])[1];
  assert.equal(Number(kart), Number(tur[1]), 'müşteri kartının büyük sayısı müşteri kaydı değil');
  assert.ok(!/\b1 (client portals|sample portals|case pages|paying clients|client records)\b/.test(oku('robots.html')), 'İngilizcede "1 … s"');
});

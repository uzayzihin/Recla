// DKS §BU6 + §BV1 (14 Eki 2026): ölçülmemiş "en az 5.000 $/ay" tabanı yayında 0 (K99: sabit taban düştü; fiyat görüşmede, yüzeyde yazılmaz).
// §BV1c desenleri: 5[.,]000 ?$ · $5,000 · $/ay · per month (izin listesi yok). "per month" yalnız fiyat bağlamında aranır (para birimi ya da
// "fee/subscription" ile aynı cümlede): sitede "customer calls per month" ölçüt cümlesi var (_dil/0b352e43fd k112/k235), fiyat değil.
// §BV1b: /randevu'da "Aylık abonelik ücreti … %10-20'si … performans payı." iki cümlesi TR + data-tr + data-en birlikte düşer; "Başlangıç'ın fiyatı
// kapsam yazıldıktan sonra görüşmede verilir" aynen kalır.
//   1 · yayına giden dosyalarda (sayfalar · _dil · llms.txt · prototip/asistan.js) "5.000 $" / "$5,000" 0; "%10-20" cümlesi duruyor
//   2 · dönüştürücünün kendi sınaması (tools/kur/fiyat_taban.py --sina) ve kalan sayımı yayın tarafında 0
//   3 · KIRMIZI: main 3d6ea8b4'te /randevu ve /satin-al "en az 5.000 $/ay" taşıyordu
// §BW (14 Eki): /old herkese açık (200); old/ taranan kümeye girer. Yayın HTML'lerinde (CH zincir/cryptohighway/ hariç) JSON-LD fiyat anahtarı
// ("price" · "minPrice" · "priceSpecification") 0; /old görünür fiyat yapısı cümleleri §BV1b gibi düştü; üretici kur_anasayfa_e --sina yeşil.
//   4 · yayın HTML'lerinde JSON-LD fiyat anahtarı 0 · old/index.html fiyat yapısı 0 · üretici kapısı geçer
//   5 · KIRMIZI: main 3d6ea8b4 old/index.html:306 JSON-LD Profesyonel Offer price/minPrice 5000 taşıyordu
//   node --test test/fiyat-taban.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABAN = /5[.,]000 ?\$|\$5,000|\$\/ay|(\$[\d.,]*|fee|subscription)[^.<"]{0,60}per month/;
const ANAHTAR = /"(?:price|minPrice|priceSpecification)"\s*:/;
const YAPI = /performans payı|performance share|%10-20|10-20%/;
const YAYIN = execSync(`git -C "${KOK}" ls-files`, { encoding: 'utf8' }).split('\n')
  .filter((f) => /\.(html|js|txt|xml)$/.test(f) && !/^(docs|_arsiv|test|tools|supabase|outputs|n8n-workflows|Robotlar)\//.test(f) && !f.includes('.onceki'));   // §BW: old/ dahil

test('1 · yayında §BV1c desenleri 0; /randevu fiyat yapısı cümleleri düştü, abonelik fiyat cümlesi kaldı', () => {
  const bulunan = YAYIN.filter((f) => TABAN.test(readFileSync(path.join(KOK, f), 'utf8')));
  assert.deepEqual(bulunan, []);
  const r = readFileSync(path.join(KOK, 'randevu.html'), 'utf8');
  assert.ok(!/Aylık abonelik ücreti|monthly subscription fee|performans payı|performance share/.test(r), '/randevu fiyat yapısı cümleleri duruyor');
  assert.equal((r.match(/Aboneliğin fiyatı kapsam yazıldıktan sonra görüşmede verilir/g) || []).length, 2, '/randevu abonelik fiyat cümlesi (metin + data-tr) kayboldu');
  assert.match(r, /The subscription(&#x27;|')s price is given in the call/);
});

test('2 · dönüştürücü sınaması geçer', () => {
  const r = spawnSync('python3', ['tools/kur/fiyat_taban.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('3 · KIRMIZI: main 3d6ea8b4 /randevu ve /satin-al tabanı taşıyordu', (t) => {
  let r, s;
  try { r = execSync(`git -C "${KOK}" show 3d6ea8b4:randevu.html`).toString(); s = execSync(`git -C "${KOK}" show 3d6ea8b4:satin-al/index.html`).toString(); }
  catch { t.skip('git geçmişi yok'); return; }
  assert.ok(TABAN.test(r) && TABAN.test(s));
  assert.ok(/at least \$5,000 per month/.test(r) && /Aylık abonelik ücreti/.test(r));   // bugünkü canlı cümle (TR + data-en)
  assert.ok(!TABAN.test('The metric is one of two: customer calls per month, or cost per customer.'), 'ölçüt cümlesi fiyat sayıldı');
});

test("4 · §BW: yayın HTML'lerinde JSON-LD fiyat anahtarı 0 (old/ dahil, CH hariç); /old fiyat yapısı 0; üretici kapısı geçer", () => {
  assert.ok(YAYIN.some((f) => f === 'old/index.html'), 'old/ taranan kümede değil');
  const bulunan = YAYIN.filter((f) => f.endsWith('.html') && !f.startsWith('zincir/cryptohighway/') && ANAHTAR.test(readFileSync(path.join(KOK, f), 'utf8')));
  assert.deepEqual(bulunan, []);
  const o = readFileSync(path.join(KOK, 'old/index.html'), 'utf8');
  assert.ok(!YAPI.test(o), '/old fiyat yapısı cümlesi duruyor');
  assert.match(o, /Başlangıç(&#x27;|')ın fiyatı kapsam yazıldıktan sonra görüşmede verilir/, '/old "Başlangıç" cümlesi kayboldu');
  const r = spawnSync('python3', ['tools/kur/kur_anasayfa_e.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('5 · KIRMIZI: main 3d6ea8b4 old/index.html:306 JSON-LD fiyatı ve fiyat yapısı taşıyordu', (t) => {
  let o;
  try { o = execSync(`git -C "${KOK}" show 3d6ea8b4:old/index.html`).toString(); }
  catch { t.skip('git geçmişi yok'); return; }
  const satir = o.split('\n')[305];
  assert.ok(ANAHTAR.test(satir) && /"minPrice":"5000"/.test(satir), 'kırmızı örnek bayat: :306 JSON-LD fiyatı yok');
  assert.ok(TABAN.test(o) && YAPI.test(o));
});

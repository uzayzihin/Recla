// /zincir/pcssoft (E dalgası · pcssoft) kapısı: yayına giden sayfada iç iz 0 · portal bağı 0 · "müşteri" 0 · #FF0033 0 ·
// bekleyen sayfa site haritasında yok ve noindex · SSS 10 = JSON-LD 10 · görünür son güncelleme tarihi var.
// Her denetim önce kırmızı örnekte sınanır (kapı kör değil), sonra gerçek sayfada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// E zincir-menu (2 Eki): sayfada / ve /app'in ortak ana menü bloğu var (rc-proto işaretli; kur_tek_sahne işareti zorunlu tutar).
//   Sayfanın kendi denetimi bloğu çıkarıp yapılır; çıkarılan parça test/e-zincir-menu.test.mjs'de ortak blokla bayt bayt eşit sınanır.
const BASILI = readFileSync(path.join(KOK, 'zincir/pcssoft/index.html'), 'utf8');
const SAYFA = BASILI.replace(/<!--rc-proto-->[\s\S]*?<!--\/rc-proto-->/, '').replace(/<!--rc-canli(-css)?-->[\s\S]*?<!--\/rc-canli(-css)?-->/g, '');
// Onarım 1 (3 Eki): marka sürümü de ana menüyü taşır → aynı şekilde blok çıkarılıp taranır.
const MARKA = readFileSync(path.join(KOK, 'zincir/pcssoft/marka/index.html'), 'utf8').replace(/<!--rc-proto-->[\s\S]*?<!--\/rc-proto-->/, '').replace(/<!--rc-canli(-css)?-->[\s\S]*?<!--\/rc-canli(-css)?-->/g, '');

const IC_IZ = [
  /Bilinc\//, /Robotlar\//, /\/Users\//, /eylem-defteri/, /plan-anlik/, /\(Mac'te\)/,
  /LOCAL ·/, /WORKTREE ·/, /DENETİM ·/, /TEK A\b/, /fiş(?:i|ler)?\s+\d{8}/, /\b[0-9a-f]{8}\b(?![0-9a-f-])/,
  /kullanıcı\s+\d{1,2}[:.]\d\d|kullanıcı\s+\d{1,2}:\dx/i, /Recla Move/, /Orkestra Şefi/, /Savaş Lordu/, /Lider robot/,
  /<!--/, /\/\*/, /recla-uretici/,
];
const icIz = (t) => IC_IZ.filter((r) => r.test(t)).map(String);
const portalBagi = (t) => /href="(?:https:\/\/recla\.app)?\/pcssoft(?:[/"#?])/.test(t);
const musteri = (t) => /[mM]üşteri/.test(t);
const ff0033 = (t) => /#?ff0033/i.test(t);
const sss = (t) => (t.match(/<details>/g) || []).length;
const jsonldSoru = (t) => {
  const m = t.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const g = JSON.parse(m[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
  return g ? g.mainEntity.length : 0;
};

test('kırmızı örnek: her denetim bozuk sayfayı yakalar', () => {
  assert.ok(icIz('<!-- not --> /Users/thereader/Documents/$/Bilinc/x.md · kullanıcı 06:5x · e08cb329').length >= 4);
  assert.ok(icIz('<p>Recla Move · Lider robot</p>').length === 2);
  assert.equal(portalBagi('<a href="/pcssoft">x</a>'), true);
  assert.equal(portalBagi('<a href="https://recla.app/pcssoft#a">x</a>'), true);
  assert.equal(portalBagi('<a href="/zincir/pcssoft">x</a>'), false);
  assert.equal(musteri('müşteriler'), true);
  assert.equal(ff0033('--vurgu:#FF0033'), true);
  assert.equal(sss('<details></details><details></details>'), 2);
});

test('sayfada iç iz 0 (yol · fiş · commit kısaltması · iç unvan · yorum)', () => {
  assert.deepEqual(icIz(SAYFA), []);
});

test('iş ortağı portalına (/pcssoft) bağ yok · "müşteri" 0 · #FF0033 0', () => {
  assert.equal(portalBagi(SAYFA), false);
  assert.equal(musteri(SAYFA), false);
  assert.equal(ff0033(SAYFA), false);
});

test('bekleyen sayfa: noindex + site haritasında yok', () => {
  assert.match(SAYFA, /<meta name="robots" content="noindex,nofollow">/);
  assert.equal(/zincir\/pcssoft/.test(readFileSync(path.join(KOK, 'sitemap.xml'), 'utf8')), false);
});

test('bulunabilirlik: 10 soru sayfada ve JSON-LD\'de eşit · görünür son güncelleme tarihi', () => {
  assert.equal(sss(SAYFA), 10);
  assert.equal(jsonldSoru(SAYFA), 10);
  assert.match(SAYFA, /<time datetime="\d{4}-\d\d-\d\d"/);
});

test('marka sürümü (/zincir/pcssoft/marka/): aynı kapılar · renk yalnız marka jetonları + PPB · varsayılan PPB sayfası marka rengini taşımaz', () => {
  assert.deepEqual(icIz(MARKA), []);
  assert.equal(portalBagi(MARKA), false);
  assert.equal(musteri(MARKA), false);
  assert.equal(ff0033(MARKA), false);
  assert.match(MARKA, /<meta name="robots" content="noindex,nofollow">/);
  assert.equal(/zincir\/pcssoft\/marka/.test(readFileSync(path.join(KOK, 'sitemap.xml'), 'utf8')), false);
  assert.equal(sss(MARKA), 10);
  assert.equal(jsonldSoru(MARKA), 10);
  assert.match(MARKA, /--pcs-buyuk:#C85A17/);
  assert.equal(/C85A17|C3550E/i.test(SAYFA), false, 'varsayılan sayfada marka rengi');
  assert.equal(/<select|data-palet|data-pp=/.test(MARKA), false, 'seçici');
});

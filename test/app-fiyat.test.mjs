// /app fiyat kapısı: eski SaaS plan fiyatları ($0 · $19 · $79) /app kaynağında geri gelmez.
//
// Neden (24 Eyl, FIYAT-YENIDEN §4 İş 4 · PR-2): /app girişsiz fiyat ekranı, JSON-LD Offer'ları, Ayarlar plan etiketi,
// kanal kilidi penceresi ve yükseltme penceresi "Classic $0 · Pro $19/ay · Business $79/ay" diyordu. Yeni fiyat yapısında
// sitede rakam yok (§3b); fiyat kapsam yazıldıktan sonra görüşmede verilir. Satırlar: 4.1 · 4.2 · 4.3 · 4.6 · 4.8 · 4.9.
// Ek (şef): og:url canonical ile aynı adres (PR #42 açık madde 12).
//
// Kaynak olduğu gibi okunur, betik silinmez: fiyatların çoğu betikteki şablon dizgisindeydi (4.3 · 4.6 · 4.8).
// Stripe sözü taşıyan satırlardaki rakamlar (4.4 Stripe kurulum bloğu · 4.7 Yardım cevabı) PR-ödeme'nin işi (§4 İş 5 düzeni
// kural 2); b13d4d3'te ölçülen 3 satır tavandır, PR-ödeme onları kaldırınca 0 olur. Tavan aşılırsa kapı durur.
// Okunan her kalıp en az bir kez bulunmalı: kaynak yeniden yazılır da kalıp tutmazsa kapı sessizce geçmez, durur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = 'app/index.html';
const KOK_SAYFA = 'index.html';
// "$0" · "$19" · "$79" ve boşluklu biçimi; ardından rakam, nokta ya da virgül gelmez ("~$0.04" WhatsApp mesaj maliyeti,
// "$10.000" müşteri eşiği, "$190" ayrı sayı).
const FIYAT = /\$\s?(?:0|19|79)(?![\d.,])/g;
const STRIPE_TAVAN = 3;   // satır: 4.4 `Payment Link` × 2 · 4.7 Yardım cevabı × 1
const TESHIS = '/#teshis-formu';

function denetle(app, kok) {
  const sorun = [];
  const satirlar = app.split('\n');
  let stripeli = 0;
  satirlar.forEach((satir, i) => {
    const bul = satir.match(FIYAT);
    if (!bul) return;
    if (/stripe/i.test(satir)) { stripeli += 1; return; }
    sorun.push(`${APP}:${i + 1} plan fiyatı: ${bul.join(' ')}`);
  });
  if (stripeli > STRIPE_TAVAN) sorun.push(`fiyatlı Stripe satırı ${stripeli} > tavan ${STRIPE_TAVAN}`);

  const ld = [...app.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (ld.length === 0) sorun.push('JSON-LD bloğu yok (kalıp tutmadı)');
  for (const m of ld) {
    let j;
    try { j = JSON.parse(m[1]); } catch (e) { sorun.push(`JSON-LD çözülmedi: ${e.message}`); continue; }
    const t = JSON.stringify(j);
    if (/"@type":"(?:Offer|AggregateOffer)"/.test(t) || /"offers":/.test(t)) sorun.push('JSON-LD Offer taşıyor');
    if (/"price(?:Currency)?":/.test(t)) sorun.push('JSON-LD price taşıyor');
  }

  const canon = app.match(/<link rel="canonical" href="([^"]+)"/);
  const og = app.match(/<meta property="og:url" content="([^"]+)"/);
  if (!canon || !og) sorun.push('canonical ya da og:url yok (kalıp tutmadı)');
  else if (canon[1] !== og[1]) sorun.push(`og:url ${og[1]} ≠ canonical ${canon[1]}`);

  if (/data-screen="pricing"/.test(app)) sorun.push('fiyat ekranı (data-screen="pricing") geri geldi');
  if (/showScreen\(\s*["']pricing["']\s*\)/.test(app)) sorun.push('#/pricing fiyat ekranını açıyor');
  const yon = app.split('\n').filter((s) => s.includes('"#/pricing"') && s.includes(`location.replace("${TESHIS}")`));
  if (yon.length < 2) sorun.push(`#/pricing → ${TESHIS} yönlendirmesi ${yon.length}/2 (boot + hashchange)`);
  if (!/id="teshis-formu"/.test(kok)) sorun.push(`${KOK_SAYFA}'de id="teshis-formu" yok: yönlendirme boşa düşer`);

  const kilit = app.match(/function showUpgradeSheet\([\s\S]*?\n}\n/);
  if (!kilit) sorun.push('showUpgradeSheet bulunamadı (kalıp tutmadı)');
  else if (/\$\{t\.price\}/.test(kilit[0]) || /\bprice\s*:/.test(kilit[0])) sorun.push('kanal kilidi penceresinde plan fiyat alanı var');
  return sorun;
}

const app = readFileSync(path.join(KOK, APP), 'utf8');
const kok = readFileSync(path.join(KOK, KOK_SAYFA), 'utf8');

test('yeşil: depodaki /app kaynağı fiyat kapısından geçer', () => {
  assert.deepEqual(denetle(app, kok), []);
});

test('yeşil (karşı örnek): WhatsApp mesaj maliyeti "~$0.04" ve "$10.000" eşiği fiyat sayılmaz', () => {
  const ek = app.replace('</body>', '<p>mesaj başı ~$0.04 · 30 günde $10.000 kâr · $190 bütçe</p></body>');
  assert.notEqual(ek, app);
  assert.deepEqual(denetle(ek, kok), []);
});

const KIRMIZI = [
  ['fiyat kartı geri gelir ($19)', (s) => s.replace('</body>', '<div class="pricing__price">$19<span>/ay</span></div></body>')],
  ['Ayarlar plan etiketi eski hâline döner', (s) => s.replace('pro: "Pro", business: "Business" })[o.plan]', 'pro: "Pro ($19/ay)", business: "Business ($79/ay)" })[o.plan]')],
  ['yükseltme penceresi etiketi eski hâline döner', (s) => s.replace('({ pro: "Pro", business: "Business" })[targetTier]', '({ pro: "Pro ($19/ay)", business: "Business ($79/ay)" })[targetTier]')],
  ['boşluklu "$ 0"', (s) => s.replace('</body>', '<p>Classic $ 0</p></body>')],
  ['JSON-LD Offer geri gelir', (s) => s.replace('"publisher": { "@id": "https://recla.app/#kurum" }', '"publisher": { "@id": "https://recla.app/#kurum" }, "offers": [{ "@type": "Offer", "name": "Pro", "price": "19", "priceCurrency": "USD" }]')],
  ['og:url ana sayfaya döner', (s) => s.replace('<meta property="og:url" content="https://recla.app/app" />', '<meta property="og:url" content="https://recla.app/" />')],
  ['#/pricing yeniden fiyat ekranını açar', (s) => s.replace('if(location.hash === "#/pricing") location.replace("/#teshis-formu");', 'if(location.hash === "#/pricing") showScreen("pricing");')],
  ['fiyat ekranı bölümü geri gelir', (s) => s.replace('</body>', '<section class="screen" data-screen="pricing"></section></body>')],
  ['kanal kilidi penceresine price alanı döner', (s) => s.replace('name: "Pro",      channels:', 'name: "Pro",      price: "Pro", channels:')],
  ['Stripe satırı tavanı aşar (4. geçiş)', (s) => s.replace('</body>', '<p>Stripe Payment Link: $79</p></body>')],
];

for (const [ad, bozan] of KIRMIZI) {
  test(`kırmızı: ${ad}`, () => {
    const bozuk = bozan(app);
    assert.notEqual(bozuk, app, 'bozucu kalıp tutmadı: kaynak değişmiş, kırmızı örneği güncelle');
    assert.ok(denetle(bozuk, kok).length > 0, 'kapı durmadı');
  });
}

test('kırmızı: kök sayfada teşhis formu çapası kalkar', () => {
  const bozuk = kok.replace(/id="teshis-formu"/g, 'id="baska"');
  assert.notEqual(bozuk, kok);
  assert.ok(denetle(app, bozuk).length > 0);
});

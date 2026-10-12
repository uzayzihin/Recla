// /app fiyat kapısı: eski SaaS plan fiyatları ($0 · $19 · $79) /app kaynağında geri gelmez.
//
// Neden (24 Eyl, FIYAT-YENIDEN §4 İş 4 · PR-2): /app girişsiz fiyat ekranı, JSON-LD Offer'ları, Ayarlar plan etiketi,
// kanal kilidi penceresi ve yükseltme penceresi "Classic $0 · Pro $19/ay · Business $79/ay" diyordu. Yeni fiyat yapısında
// sitede rakam yok (§3b); fiyat kapsam yazıldıktan sonra görüşmede verilir. Satırlar: 4.1 · 4.2 · 4.3 · 4.6 · 4.8 · 4.9.
// Ek (şef): og:url canonical ile aynı adres (PR #42 açık madde 12).
//
// Kaynak olduğu gibi okunur, betik silinmez: fiyatların çoğu betikteki şablon dizgisindeydi (4.3 · 4.6 · 4.8).
// Stripe sözü taşıyan satırlardaki rakamlar (4.4 Stripe kurulum bloğu · 4.7 Yardım cevabı) PR-ödeme'nin (#52) işiydi (§4 İş 5
// düzeni kural 2); o satırlar koşullu muafiyetle (b13d4d3'te ölçülen tavan 3 satır · 4 geçiş) bekledi. #52 onları kaldırdı;
// main ile birleşmede (24 Eyl, düzen kural 4) muafiyet kapandı: /app kaynağında her geçiş sorundur, "Stripe" satırı dahil.
// Eski satırların birebir işaretleri (ODEME_ISARET) yalnız kırmızı örnekte: geri gelirlerse kapı durur.
// Okunan her kalıp en az bir kez bulunmalı: kaynak yeniden yazılır da kalıp tutmazsa kapı sessizce geçmez, durur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = 'app/uygulama/index.html';
const KOK_SAYFA = 'teshis/index.html';   // KA22: formu taşıyan sayfa
// "$0" · "$19" · "$79" ve boşluklu biçimi. Ardından rakam ya da ondalık/binlik ayracı + rakam gelmez ("~$0.04" WhatsApp
// mesaj maliyeti, "$10.000" müşteri eşiği, "$190" ayrı sayı, "$19,99" başka tutar); cümle sonu noktası engel değil
// ("Pro $19." yakalanır; ilk sürüm onu kaçırıyordu, o günkü kırmızı "muaf PR-ödeme satırına fiyat eklenir" gösterdi).
const FIYAT = /\$\s?(?:0|19|79)(?!\d|[.,]\d)/g;
// Eski PR-ödeme satırlarının birebir işaretleri (b13d4d3 :11227 · :11228 · :9303); muafiyet yok, yalnız kırmızı örnek.
// Kaynaktaki uzun tire \u2014 kaçışıyla yazıldı (bu dosyada em dash yok).
const ODEME_ISARET = ["{ what: 'Payment Link \u2014 Pro plan (", "{ what: 'Payment Link \u2014 Business plan (", 'Settings → Plan → "Aboneliği yönet (Stripe portal)"'];
const TESHIS = '/teshis#teshis-formu';   // KA22: teşhis formu kökteki yeni ana sayfada değil /teshis'te

function denetle(app, kok) {
  const sorun = [];
  const satirlar = app.split('\n');
  satirlar.forEach((satir, i) => {
    const bul = satir.match(FIYAT);
    if (bul) sorun.push(`${APP}:${i + 1} plan fiyatı: ${bul.join(' ')}`);
  });

  const ld = [...app.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (ld.length === 0) sorun.push('JSON-LD bloğu yok (kalıp tutmadı)');
  for (const m of ld) {
    let j;
    try { j = JSON.parse(m[1]); } catch (e) { sorun.push(`JSON-LD çözülmedi: ${e.message}`); continue; }
    const t = JSON.stringify(j);
    if (/"@type":"(?:Offer|AggregateOffer)"/.test(t) || /"offers":/.test(t)) sorun.push('JSON-LD Offer taşıyor');
    // price · priceCurrency · priceRange · lowPrice · highPrice · priceSpecification: anahtarında "price" geçen her alan
    // (öz-denetim 1. tur bulgu 4).
    if (/"[A-Za-z]*[Pp]rice[A-Za-z]*":/.test(t)) sorun.push('JSON-LD fiyat alanı taşıyor');
  }

  const canon = app.match(/<link rel="canonical" href="([^"]+)"/);
  const og = app.match(/<meta property="og:url" content="([^"]+)"/);
  if (!canon || !og) sorun.push('canonical ya da og:url yok (kalıp tutmadı)');
  else if (canon[1] !== og[1]) sorun.push(`og:url ${og[1]} ≠ canonical ${canon[1]}`);

  if (/data-screen="pricing"/.test(app)) sorun.push('fiyat ekranı (data-screen="pricing") geri geldi');
  if (/showScreen\(\s*["']pricing["']\s*\)/.test(app)) sorun.push('#/pricing fiyat ekranını açıyor');
  const yon = satirlar.filter((s) => s.includes('"#/pricing"') && s.includes(`location.replace("${TESHIS}")`));
  if (yon.length < 2) sorun.push(`#/pricing → ${TESHIS} yönlendirmesi ${yon.length}/2 (boot + hashchange)`);
  // ?screen=pricing de aynı yere: yoksa showScreen("pricing") eşleşen ekran bulamaz, bütün ekranlar kapanır, boş kabuk
  // (öz-denetim 1. tur bulgu 3).
  if (!satirlar.some((s) => s.includes('forced === "pricing"') && s.includes(`location.replace("${TESHIS}")`)))
    sorun.push(`?screen=pricing → ${TESHIS} yönlendirmesi yok`);
  if (!/id="teshis-formu"/.test(kok)) sorun.push(`${KOK_SAYFA}'de id="teshis-formu" yok: yönlendirme boşa düşer`);

  const kilit = app.match(/function showUpgradeSheet\([\s\S]*?\n}\n/);
  if (!kilit) sorun.push('showUpgradeSheet bulunamadı (kalıp tutmadı)');
  else if (/\$\{t\.price\}/.test(kilit[0]) || /\bprice\s*:/.test(kilit[0])) sorun.push('kanal kilidi penceresinde plan fiyat alanı var');
  return sorun;
}

const app = readFileSync(path.join(KOK, k22Yeni(APP)), 'utf8');
const kok = readFileSync(path.join(KOK, k22Yeni(KOK_SAYFA)), 'utf8');

test('yeşil: depodaki /app kaynağı fiyat kapısından geçer', () => {
  assert.deepEqual(denetle(app, kok), []);
});

test('yeşil (karşı örnek): WhatsApp mesaj maliyeti "~$0.04" ve "$10.000" eşiği fiyat sayılmaz', () => {
  const ek = app.replace('</body>', '<p>mesaj başı ~$0.04 · 30 günde $10.000 kâr · $190 bütçe · $19,99 başka tutar</p></body>');
  assert.notEqual(ek, app);
  assert.deepEqual(denetle(ek, kok), []);
});

const KIRMIZI = [
  ['fiyat kartı geri gelir ($19)', (s) => s.replace('</body>', '<div class="pricing__price">$19<span>/ay</span></div></body>')],
  ['Ayarlar plan etiketi eski hâline döner', (s) => s.replace('pro: "Pro", business: "Business" })[o.plan]', 'pro: "Pro ($19/ay)", business: "Business ($79/ay)" })[o.plan]')],
  ['yükseltme penceresi etiketi eski hâline döner', (s) => s.replace('({ pro: "Pro", business: "Business" })[targetTier]', '({ pro: "Pro ($19/ay)", business: "Business ($79/ay)" })[targetTier]')],
  ['boşluklu "$ 0"', (s) => s.replace('</body>', '<p>Classic $ 0</p></body>')],
  ['cümle sonunda "$79."', (s) => s.replace('</body>', '<p>Business $79.</p></body>')],
  ['JSON-LD Offer geri gelir', (s) => s.replace('"publisher": { "@id": "https://recla.app/#kurum" }', '"publisher": { "@id": "https://recla.app/#kurum" }, "offers": [{ "@type": "Offer", "name": "Pro", "price": "19", "priceCurrency": "USD" }]')],
  ['og:url ana sayfaya döner', (s) => s.replace('<meta property="og:url" content="https://recla.app/app" />', '<meta property="og:url" content="https://recla.app/" />')],
  ['#/pricing yeniden fiyat ekranını açar', (s) => s.replace('if(location.hash === "#/pricing") location.replace("/teshis#teshis-formu");', 'if(location.hash === "#/pricing") showScreen("pricing");')],
  ['fiyat ekranı bölümü geri gelir', (s) => s.replace('</body>', '<section class="screen" data-screen="pricing"></section></body>')],
  ['kanal kilidi penceresine price alanı döner', (s) => s.replace('name: "Pro",      channels:', 'name: "Pro",      price: "Pro", channels:')],
  ['yeni bir "Stripe" satırı fiyat taşır (muaf değil)', (s) => s.replace('</body>', '<p>Stripe Payment Link: $79</p></body>')],
  ['eski PR-ödeme satırı fiyatıyla geri gelir: Payment Link Pro (muafiyet kapandı)', (s) => s.replace('</body>', `<script>[${ODEME_ISARET[0]}$19)', link: '' }]</script></body>`)],
  ['eski PR-ödeme satırı fiyatıyla geri gelir: Yardım cevabı (muafiyet kapandı)', (s) => s.replace('</body>', `<div>${ODEME_ISARET[2]}. Sonra Classic'e ($0) iner.</div></body>`)],
  ['JSON-LD priceRange döner', (s) => s.replace('"publisher": { "@id": "https://recla.app/#kurum" }', '"publisher": { "@id": "https://recla.app/#kurum" }, "priceRange": "$$"')],
  ['?screen=pricing yönlendirmesi kalkar', (s) => s.replace('if(location.hash === "#/pricing" || forced === "pricing"){', 'if(location.hash === "#/pricing"){')],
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

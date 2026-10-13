// =============================================================================
// Canlı doğruluk kapısı · 29 Eyl 2026 (fiş Bilinc/orkestra/fisler/uretilen/20260929-1741-canl-do-ruluk-eridi-recla-app.md;
// SONUC Bilinc/orkestra/plan-anlik/20260929-CANLI-DOGRULUK-SONUC.md). Ders XJUqWH34 02-ALTYAZI-ASR-SES.txt:78-80
// "Proof is best." / "Proxies are acceptable." / "Lying is never allowed."
//   İ02 · formdan ilk aramaya geçen süreyi tutan kayıt yok → "beş dakika" sözü basılı sayfalarda 0 (/robots ailesi ayrı şerit).
//   İ03 · "ilk proje ücretsiz" 0: "İlk Proje" ana sayfada ücretli Başlangıç'ın adı; ücretsiz olan "ilk vaka" (kur_landing :396).
//   Zincir vaka (29 Eyl 19:11, kullanıcı "ucretsiz yok artik … artık killer case bu zincir olacak"): İ03'ün "ilk vaka bir firma için
//   bir kez ücretsiz" sözü de kalktı; ücretsiz ilk vaka sözü geri gelirse kırmızı (ZINCIR). Ayrıntılı kapı: test/zincir-vaka.test.mjs.
//   İ04 · /hakkimizda ve /kosullar başka ürünü anlatmaz: SaaS · Onay Kuyruğu · WhatsApp · CryptoHighway 0; /hakkimizda üç soru.
//   İ05 · ana sayfanın #kanit bloğunda tek damga (sayılan kayıtların anı), "saptı/eksik" tanımlı, şema sayıları vekil diye yazılı.
//   node --test test/canli-dogruluk.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const say = (s, alt) => s.split(alt).length - 1;

// Sayfa başına yasak sözler (ham metin: betik, sözlük ve JSON-LD dahil). Bulunan her geçiş "dosya: söz ×N" olarak döner.
const BES_DAKIKA = ['Beş dakika içinde', 'beş dakika içinde bir insan', 'within five minutes'];
const ILK_PROJE = ['ilk proje ücretsiz', 'İlk proje ücretsiz', 'first project is free'];
const ZINCIR = ['bir kez ücretsiz', 'ücretsiz ilk', 'ilk vaka projesi ücretsiz', 'İlk vaka çalışması ücretsiz', 'first case is free',
  'first case study is free', 'free first case'];
const BASKA_URUN = ['SaaS', 'Onay Kuyruğu', 'WhatsApp', 'CryptoHighway'];
export function yasaklar(ad, html) {
  const liste = [...ILK_PROJE, ...ZINCIR, ...(ad === 'index.html' || ad.startsWith('cevap/') ? BES_DAKIKA : []),
    ...(ad === 'hakkimizda.html' || ad === 'kosullar.html' ? BASKA_URUN : [])];
  html = html.replace(/<!--rc-proto-->[\s\S]*?<!--\/rc-proto-->/g, '');   // tek tam: ortak menü bloğu (Zincir › CryptoHighway) sayfanın kendi metni değil
  html = html.replace(/<script(?![^>]*application\/ld\+json)[\s>][\s\S]*?<\/script>/g, ' ');   // KA22: magician betik kalıpları (kod_sar ad listesi) söz değil; JSON-LD kalır
  return liste.filter((y) => html.includes(y)).map((y) => `${ad}: ${y} ×${say(html, y)}`);
}
// Ana sayfa #kanit: tek damga + tanımlar + vekil cümlesi; form: sayısız cümle, görünür "CS Triage" çipi yok.
export function kanitSorunlari(html) {
  const s = [];
  const kanit = (html.match(/<section class="bolum" id="kanit">[\s\S]*?<\/section>/) || [''])[0];
  if (!kanit) return ['#kanit bölümü yok'];
  if (html.includes('Sayıların ölçüm günü')) s.push('eski damga "Sayıların ölçüm günü" duruyor');
  const damga = say(gorunur(kanit), 'durumunu gösterir');
  if (damga !== 1) s.push(`#kanit sayım damgası ${damga} (beklenen 1)`);
  if (/hükümden \d+'\S+ geçti \(/.test(gorunur(kanit))) s.push('denetçi satırında ikinci damga "(…)" duruyor');
  if (!gorunur(kanit).includes('saptı: fişin dışına çıktı') && !gorunur(kanit).includes('saptı: görevin dışına çıktı')) s.push('"saptı/eksik" tanımı yok');   // tek tam: iç terim katmanı 'fiş' → 'görev' (kur_kelime IC_TERIM)
  if (!gorunur(html).includes("Şemadaki sistem, kayıt ve koşu sayıları da Recla'nın kendi işinden")) s.push('şema vekil cümlesi yok');
  if (/<code class="k">CS Triage/.test(html)) s.push('görünür "CS Triage" çipi duruyor');
  if (!gorunur(html).includes('Bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.')) s.push('form altı sayısız cümle yok');
  return s;
}

const SAYFALAR = ['index.html', 'hakkimizda.html', 'kosullar.html', 'randevu.html', 'yatirimci.html', 'llms.txt',
  ...readdirSync(path.join(KOK, k22Yeni('cevap'))).filter((f) => f.endsWith('.html')).map((f) => `cevap/${f}`)];

test('İ02 · İ03 · İ04: basılı sayfalarda yanlış söz 0', () => {
  const bulunan = SAYFALAR.flatMap((f) => yasaklar(f, oku(f)));
  assert.deepEqual(bulunan, []);
});

test('İ05 · İ02: ana sayfa #kanit tek damga, tanımlar, vekil; form sayısız', () => {
  assert.deepEqual(kurucuAyikla('KB12', kanitSorunlari(oku('index.html'))), []);   // KA22 · DKS §AN3 (Y4)
});

const ucretsizKalan = (h, teshis) => /ücretsiz(?! kota)/i.test(h.split(teshis).join(' ').replace(/On beş dakikalık ücretsiz teşhisi al/g, ' '));   // DKS §AX3: §Y'nin düğmesi A3'e döndü
test('kırmızı (§Y → §AX3): düğme dışında ücretsiz sözü yakalanır, düğme ve teşhis cümlesi geçer', () => {
  assert.equal(ucretsizKalan('On beş dakikalık ücretsiz teşhisi al · T', 'T'), false);
  assert.equal(ucretsizKalan('On beş dakikalık ücretsiz teşhisi al · İlk iş ücretsiz.', 'T'), true);
  assert.equal(ucretsizKalan('İşletme profilini aç, ücretsiz teşhisi başlat · T', 'T'), true);   // §Y düğmesi artık izinli değil
  assert.equal(ucretsizKalan('Ücretsiz teşhisi başlat', 'T'), true);
});

test('İ04: /hakkimizda üç soruya cevap verir, /kosullar §1 Recla\'yı PCS ürünü olarak anlatır', () => {
  const h = gorunur(oku('hakkimizda.html'));
  for (const b of ['Kim kurdu', 'Ne satıyor', 'Neden var']) assert.ok(h.includes(b), `/hakkimizda "${b}" yok`);
  // Zincir vaka (29 Eyl 19:11): ücretsiz ilk vaka yok; vaka Recla'nın kendi zinciri, bağlantısıyla.
  assert.ok(h.includes("Recla'nın vakası kendi zinciri") && oku('hakkimizda.html').includes('href="/vaka/zincir"'), '/hakkimizda vakayı kendi zinciri diye söylemiyor');
  // Teşhis metni (29 Eyl 21:40 Kaynak İzi hükmü, kullanıcı 21:24): tek izinli "ücretsiz" teşhis görüşmesinin cümlesi (teshis_metin.py).
  const teshis = oku('tools/kur/teshis_metin.py').match(/^TESHIS_TR = "(.*)"$/m)[1];
  assert.ok(h.includes(teshis), '/hakkimizda teşhis cümlesini taşımıyor');
  // tek tam (4 Eki): PR #134 'Google Gemini (… bugün ücretsiz kota)' üçüncü tarafın kotası, teklif değil
  // KA22 · DKS §AX3 (13 Eki, §Y düzeltildi): çağrı düğmesi A3 "On beş dakikalık ücretsiz teşhisi al" izinli (zincir-vaka ile aynı izin); başka ücretsiz sözü 0
  assert.ok(!ucretsizKalan(h, teshis), '/hakkimizda görünür metinde teşhis cümlesi dışında ücretsiz sözü var');
  const k = gorunur(oku('kosullar.html'));
  assert.ok(k.includes("Recla , PCS Yazılım Organizasyon Limited Şirketi'nin ürünüdür.") || k.includes("Recla, PCS Yazılım Organizasyon Limited Şirketi'nin ürünüdür."),
    '/kosullar §1 ürün tanımı yok');
});

test('kırmızı örnek: kapı eski sözleri yakalar, yeşil örneğe dokunmaz', () => {
  assert.equal(yasaklar('cevap/x.html', '<p>Bu yüzden ilk proje ücretsiz, yalnız ilk vaka için.</p>').length, 1);
  assert.equal(yasaklar('index.html', '<small>Beş dakika içinde bir kez aranırsın</small>').length, 1);
  assert.equal(yasaklar('hakkimizda.html', '<p>bir SaaS ürünüdür. Onay Kuyruğu</p>').length, 2);
  // 29 Eyl 19:11'den sonra #117'nin yeşil örneği kırmızıdır: ücretsiz ilk vaka sözü geri gelirse kapı durur.
  assert.equal(yasaklar('cevap/x.html', '<p>İlk vaka bir firma için bir kez ücretsiz. Başlangıç: Otuz Günlük İlk Proje.</p>').length, 1);
  assert.equal(yasaklar('index.html', '<p>The first case is free, once for one firm.</p>').length, 1);
  assert.equal(yasaklar('cevap/x.html', "<p>Recla'nın ilk vakası kendi zinciri. Başlangıç: Otuz Günlük İlk Proje.</p>").length, 0);
  const eski = '<section class="bolum" id="kanit"><p>Sayıların ölçüm günü: 27 Eylül 2026</p><li>167 hükümden 95\'i geçti (29 Eyl 02:42), 11 saptı</li></section>'
    + '<small>Beş dakika içinde bir kez aranırsın <code class="k">CS Triage §3</code></small>';
  const s = kanitSorunlari(eski);
  for (const beklenen of ['eski damga', 'sayım damgası 0', 'ikinci damga', 'tanımı yok', 'vekil', 'CS Triage', 'sayısız']) {
    assert.ok(s.some((x) => x.includes(beklenen)), `kırmızı örnekte "${beklenen}" yakalanmadı: ${s.join(' | ')}`);
  }
});

test('dogruluk_metin --sina ve --say: tablo tutarlı, kaynakta ve basılıda eski söz 0', () => {
  const arac = path.join(KOK, k22Yeni('tools'), 'kur', 'dogruluk_metin.py');
  const s = spawnSync('python3', [arac, '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const k = spawnSync('python3', [arac, '--say'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(k.status, 0, k.stdout + k.stderr);
  assert.match(k.stdout, /kalan eski söz 0 dosyada/);
});

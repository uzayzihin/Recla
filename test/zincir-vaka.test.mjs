// =============================================================================
// Zincir vaka kapısı · 29 Eyl 2026 (fiş Bilinc/orkestra/fisler/uretilen/20260929-1913-zincir-vakas-cretsiz-ilk-i-kal.md;
// SONUC Bilinc/orkestra/plan-anlik/20260929-ZINCIR-VAKA-SONUC.md).
// Kullanıcı 29 Eyl 19:11 (birebir): "ucretsiz yok artik ilk ucretsiz proje haklarimizi / pcssoft.org / uzayzihin.com /
// cryptohighway.app / recla.app / … bu zincir interneti fetih ederken ucretsiz ilk iş kontejyanını doldurmuş oldu artık killer
// case bu zincir olacak." Ders vnigEOnG 00-ALTYAZI-en.vtt:33 "once you're the killer case study, you'll start to charge." ·
// XJUqWH34 02-ALTYAZI-ASR-SES.txt:80 "Lying is never allowed."
//   1 · Recla'nın teklifi olarak "ücretsiz/free" 0: sayfadaki HER geçiş izinli bir bağlamda olmalı (üçüncü tarafın ücretsiz denemesi,
//       n8n'in ücretsiz sürümü, öğrenciye "ilk işi ücretsiz yap" dersi, ders alıntısı, ölçülmüş sorgu kaydı). İzin listesi dışı = kırmızı.
//   2 · Teşhis için fiyat iddiası yok: JSON-LD #hizmet Teşhis teklifinde fiyat alanı yok.
//   3 · /vaka/zincir: dört site, her birinde önce/sonra tablosu; ölçülmeyen hücre ████ ve nedeni; kayıt bağlantıları; /, /vaka,
//       site haritası ve llms.txt ona bağlanır.
//   node --test test/zincir-vaka.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const TESHIS = ['TR', 'EN'].map((d) => oku('tools/kur/teshis_metin.py').match(new RegExp(`^TESHIS_${d} = "(.*)"$`, 'm'))[1]);
const coz = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\\"/g, '"')
  .replace(/\\u0026/g, '&').replace(/\s+/g, ' ');
const gorunur = (s) => coz(s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' '));

// İzinli bağlamlar: Recla'nın teklifi değil. [kalıp, neden, yalnız bu dosyalar (boş = her dosya)]
export const IZIN = [
  [/ücretsiz deneme|free trial/i, 'üçüncü tarafın kendi fiyat sayfası (GEO araçları karşılaştırması)', []],
  [/ücretsiz bir sürümü|free version/i, "n8n'in kendi fiyat sayfası", []],
  [/ilk işi[^.?]{0,70}ücretsiz|işi ücretsiz yapmak|first job for free|ücretsiz pazarlama yardımı|free marketing help/i,
    "öğrenciye/ajans kurana ders (hdeDjMxG · UlyZHxIs); Recla'nın teklifi değil", []],
  [/'free consultation' is not a name/i, 'ders alıntısı (BqtrxpjV), kaynak izi sözlüğü', []],
  [/free help with their marketing/i, 'ders alıntısı (AbonXM16), kaynak izi sözlüğü RC_SOZ (tek prototip: kaynağın kendi cümlesi)', []],
  [/ücretsiz katman|brand-free/i, 'Cal.com gömme betiğinin yorumu (A7xKdtVS · vi8KIeQK)', ['randevu.html']],
  // tek tam (4 Eki): açık PR #134 (copy/iki-soz-duzelt a8ddae46, kur_cerceve HAK/KOS/GIZ): Google Gemini API'nin ücretsiz kotası üçüncü taraf koşulu, Recla teklifi değil
  [/ücretsiz kota|free tier/i, "Google Gemini API'nin ücretsiz kotası (üçüncü taraf hizmet koşulu; PR #134)", ['hakkimizda.html', 'gizlilik.html', 'kosullar.html']],
  [/ücretsiz muayene/i, 'kurgusal örnek işletmenin kendi teklifi (teşhis örneği)', ['yatirimci.html']],
  [/recla ücretsiz teşhis|"ücretsiz teşhis" hizmeti|yapay zeka ücretsiz hangisi|programları ücretsiz/i,
    'ölçülmüş sorgu ve cevap kaydı (24-25 Eyl, Recla\'nın kendi GEO vakası)', ['vaka/recla-geo/index.html']],
  // Teşhis metni (29 Eyl 21:40 Kaynak İzi hükmü, kullanıcı 21:24 "derslerın talimatlari karar versin"): teşhis GÖRÜŞMESİ ücretsiz,
  // ücretsiz İŞ yok. İzinli olan yalnız tek kaynaktaki cümle (tools/kur/teshis_metin.py); pencere sözcükten sonra 70 harf gördüğü
  // için cümlenin ilk 60 harfi birebir aranır. Eski "BİLİNEN İSTİSNA" (teşhis aracının "Pilot · ücretsiz, yalnız ilk vaka için"
  // paketi, #120 SONUC K1) kalktı: araç ve örnekleri yeni paketi taşıyor.
  // Aşama 1 (3 Eki): ana sayfanın ilk ekranı COPY-SM taslağı A3 birebir (plan-anlik/20261003-COPY-SM/02-TASLAKLAR.md:21-22):
  // "ilk adım on beş dakikalık ücretsiz teşhis" + düğme "On beş dakikalık ücretsiz teşhisi al". Ücretsiz olan teşhis GÖRÜŞMESİ (21:40
  // hükmüyle aynı anlam); iş ücretli. Yalnız bu iki kalıp, yalnız ana sayfa ve onun özetini taşıyan llms.txt.
  // KA22 · DKS §Y (12 Eki): magician çağrı düğmesi izinli (çıplak "ücretsiz teşhis" kırmızı örneği aşağıda kalır)
  [/İşletme profilini aç, ücretsiz teşhisi başlat/i, 'çağrı düğmesi: teşhis görüşmesi ücretsiz, ücretsiz İŞ değil (SM düğme seçimi plan-anlik/20261008-SM-DUGME-TAKVIM-SONUC.md:20 · hafıza ucretsiz-ilk-is-yok · DKS §Y)', []],
  // Landing standartı (13 Eki, şef "landing page standartini etkinlestir"): tuş "Ücretsiz teşhisi başlat" SABİT, DKS onaylı
  // (Bilinc/orkestra/plan-anlik/20261013-LANDING-KANCA/03-TASLAK.md:18 · :313 · §AX1). Ücretsiz olan teşhis GÖRÜŞMESİ; yalnız ana sayfa.
  [/Ücretsiz teşhisi başlat/, 'landing tuşu: teşhis görüşmesi ücretsiz, ücretsiz İŞ değil (LANDING-KANCA 03-TASLAK:18 · :313 · DKS §AX1)', ['index.html']],
  [/takip programı: ücretsiz mi/i, 'cevap sayfası başlığı: üçüncü taraf takip programlarının ücreti soruluyor, Recla teklifi değil', []],
  [/on beş dakikalık ücretsiz teşhis|free fifteen-minute diagnosis/i, 'teşhis görüşmesi ücretsiz: COPY-SM A3 ilk ekranı ve düğmesi (Aşama 1)', ['index.html', 'llms.txt']],
  [new RegExp(TESHIS.map((c) => c.slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')), 'teşhis görüşmesinin ücret cümlesi (teshis_metin.py, 21:40 hükmü)', []],
];

export function ucretsizSorunlari(ad, ham) {
  const s = coz(ham);
  const out = [];
  for (const m of s.matchAll(/ücretsiz|\bfree\b|bedava/gi)) {
    const pencere = s.slice(Math.max(0, m.index - 90), m.index + 70);
    const izin = IZIN.find(([k, , yer]) => k.test(pencere) && (yer.length === 0 || yer.includes(ad)));
    if (!izin) out.push(`${ad}: "…${pencere.trim().slice(0, 120)}…"`);
  }
  return out;
}

const KAPSAM = ['index.html', 'hakkimizda.html', 'kosullar.html', 'randevu.html', 'yatirimci.html', 'llms.txt', 'geo/index.html',
  'cevaplar.html', ...readdirSync(path.join(KOK, k22Yeni('cevap'))).filter((f) => f.endsWith('.html')).map((f) => `cevap/${f}`),
  'vaka/index.html', ...readdirSync(path.join(KOK, k22Yeni('vaka')), { withFileTypes: true }).filter((d) => d.isDirectory())
    .map((d) => `vaka/${d.name}/index.html`).filter((f) => existsSync(path.join(KOK, k22Yeni(f))))];

test('1 · kapsamdaki sayfalarda Recla teklifi olarak "ücretsiz/free" 0 (her geçiş izinli bağlamda)', () => {
  assert.deepEqual(KAPSAM.flatMap((f) => ucretsizSorunlari(f, oku(f))), []);
});

test('1 · istisna hâlâ gerekli mi (tanı; düşürmez)', (t) => {
  const kullanilan = new Set();
  for (const f of KAPSAM) {
    const s = coz(oku(f));
    for (const m of s.matchAll(/ücretsiz|\bfree\b|bedava/gi)) {
      const p = s.slice(Math.max(0, m.index - 90), m.index + 70);
      IZIN.forEach(([k, , yer], i) => { if (k.test(p) && (yer.length === 0 || yer.includes(f))) kullanilan.add(i); });
    }
  }
  IZIN.forEach(([, neden], i) => t.diagnostic(`${kullanilan.has(i) ? 'kullanılıyor' : 'KULLANILMIYOR'} · ${neden}`));
});

test('1 · kırmızı örnek: ücretsiz ilk vaka ya da ücretsiz teşhis sözü geri gelirse durur; üçüncü taraf geçer', () => {
  assert.equal(ucretsizSorunlari('index.html', '<p>Teşhis ücretsiz. İlk vaka bir firma için bir kez ücretsiz.</p>').length, 2);
  assert.equal(ucretsizSorunlari('cevap/x.html', '<p>The first case is free, once for one firm.</p>').length, 1);
  assert.equal(ucretsizSorunlari('hakkimizda.html', '<meta content="Recla&#x27;da teşhis ücretsiz">').length, 1);
  assert.equal(ucretsizSorunlari('randevu.html', '<p>Ücretsiz, bir kez, yükümlülük yok.</p>').length, 1);
  // yalnız kendi dosyasında izinli: Cal.com yorumu başka sayfada kırmızı
  assert.equal(ucretsizSorunlari('index.html', '<!-- Cal.com ücretsiz katmanda -->').length, 1);
  assert.equal(ucretsizSorunlari('cevap/x.html', '<p>Dördünün sayfasında da ücretsiz deneme var.</p>').length, 0);
  assert.equal(ucretsizSorunlari('cevap/x.html', '<p>İlk işi ücretsiz yapmak doğru mu?</p>').length, 0);
});

// Denetçi #120 E1 (29 Eyl 20:2x): /yatirimci gelir modelinde "Teşhis · 0 $." kalmıştı; sıfır fiyat da ücretsiz iddiasıdır.
export const SIFIR = /(?<![\d.,])0\s*(?:\$|USD|TL|₺)|(?:\$|₺)\s*0(?![\d,]|\.\d)|Fiyat: 0|Price: 0|Teşhis sıfır|Diagnosis: zero/;
test('2 · sıfır fiyat sözü kapsamdaki sayfalarda 0 (görünür metin + sözlük)', () => {
  const bulunan = KAPSAM.filter((f) => SIFIR.test(coz(oku(f)))).map((f) => `${f}: ${coz(oku(f)).match(SIFIR)[0]}`);
  assert.deepEqual(bulunan, []);
  assert.ok(SIFIR.test('Teşhis · 0 $. Tek görüşme') && SIFIR.test('$0. One call') && !SIFIR.test('10 $ ve 20 $') && !SIFIR.test('0/19'));
});

test('2 · JSON-LD: teşhis teklifinde fiyat alanı yok, açıklamada ücretsiz yok', () => {
  const h = oku('index.html');
  // KA22: yeni sayfada birden çok JSON-LD bloğu var (data-kaynak öznitelikli); #hizmet düğümü hangisindeyse o
  const hizmet = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap((m) => JSON.parse(m[1])['@graph'] || []).find((n) => n['@id'] === 'https://recla.app/#hizmet');
  assert.ok(hizmet, '#hizmet düğümü yok');
  const teshis = hizmet.offers.find((o) => o.name === 'Teşhis');
  assert.ok(teshis, 'Teşhis teklifi yok');
  assert.deepEqual(Object.keys(teshis).filter((a) => /price/i.test(a)), []);
  assert.ok(!/ücretsiz/i.test(JSON.stringify(hizmet)));
});

test('3 · /vaka/zincir: dört site, önce/sonra tablosu, boş hücre ████ + neden, kayıt bağlantıları', () => {
  const h = oku('vaka/zincir/index.html');
  const g = gorunur(h);
  assert.deepEqual(h.match(/<meta name="robots" content="([^"]+)"/).slice(1), ['index,follow']);
  assert.equal((h.match(/<h1\b/g) || []).length, 1);
  for (const s of ['pcssoft', 'uzayzihin', 'cryptohighway', 'recla']) {
    const bol = (h.match(new RegExp(`<section class="bolum" id="${s}">[\\s\\S]*?</section>`)) || [''])[0];
    assert.ok(bol, `${s} bölümü yok`);
    const satir = (bol.match(/<tr><td/g) || []).length;
    assert.ok(satir >= 5, `${s}: satır ${satir} (en az 5)`);
    for (const ust of ['Ölçüt', 'Önce', 'Sonra', 'Sonrası nerede']) assert.ok(bol.includes(`>${ust}</th>`), `${s}: "${ust}" sütunu yok`);
  }
  // KA22: yeni sayfada ████ ortak maske sarmalayıcısında (<span class="m-maske">); hücre ve neden aynı
  const bos = [...h.matchAll(/<span class="bos">(?:<span class="m-maske">)?████(?:<\/span>)?<\/span> <small>([^<]*)<\/small>/g)].map((m) => m[1].trim());
  assert.ok(bos.length >= 1, 'ölçülmemiş hücre yok (dürüstlük: ölçülmeyen de yazılır)');
  assert.deepEqual(bos.filter((n) => n.length < 6), [], 'nedeni yazılmamış boş hücre');
  const tablolar = (h.match(/<tbody>[\s\S]*?<\/tbody>/g) || []).join(' ');
  assert.equal((tablolar.match(/████/g) || []).length, bos.length, 'tabloda nedeni olmayan ████');
  for (const a of ['/robots/hareket', '/robots/site/log', '/robots/kurulum/log', '/vaka/recla-geo']) assert.ok(h.includes(`href="${a}"`), `kayıt bağlantısı yok: ${a}`);
  assert.ok(g.includes('iş ortağı sonucu değil'), 'kendi işi olduğu yazmıyor');
  // KA22 · DKS §Y: site geneli çağrı düğmesi izinli; onun dışında vakada ücretsiz sözü 0
  assert.ok(!/ücretsiz|\bfree\b/i.test(g.replace(/İşletme profilini aç, ücretsiz teşhisi başlat/g, '')), 'vakada ücretsiz sözü');
});

test('3 · /vaka/zincir: /, /hakkimizda, /randevu, /yatirimci, /vaka, site haritası ve llms.txt ona bağlanır', () => {
  for (const f of ['index.html', 'hakkimizda.html', 'randevu.html', 'yatirimci.html', 'vaka/index.html']) {
    assert.ok(oku(f).includes('href="/vaka/zincir"'), `${f}: /vaka/zincir bağlantısı yok`);
  }
  assert.ok(oku('sitemap.xml').includes('<loc>https://recla.app/vaka/zincir</loc>'), 'site haritasında yok');
  assert.ok(oku('llms.txt').includes('(https://recla.app/vaka/zincir)'), 'llms.txt satırı yok');
});

test('araçlar: zincir_metin --sina/--say ve kur_zincir --sina yeşil (kırmızı örnekler durdurur)', () => {
  const py = (arac, a) => spawnSync('python3', [path.join(KOK, k22Yeni('tools'), 'kur', arac), a], { cwd: KOK, encoding: 'utf8' });
  for (const [arac, a, kalip] of [['zincir_metin.py', '--sina', /hata 0/], ['zincir_metin.py', '--say', /kalan ücretsiz teklif sözü 0 dosyada/],
    ['kur_zincir.py', '--sina', /(\d+)\/\1 geçti/]]) {
    const r = py(arac, a);
    assert.equal(r.status, 0, `${arac} ${a}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, kalip);
  }
});

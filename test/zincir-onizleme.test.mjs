// /zincir önizleme sayfası kapısı (E dalgası · zincir-onizleme): yayına giden dosyada gizlilik sızıntısı 0, izin dışı renk 0,
//   yasak kelime 0, iç bağlar beklenen yollarda, sitemap'te yok. Her denetçi kırmızı örnekle sınanır (kapı kör değil).
//   node --test test/zincir-onizleme.test.mjs
// Tek dil (TEK-DIL.md §3 K3): sayfa artık sözleşmenin koyu zeminini taşır; izinli renk kümesine sözleşme tokenları (assets/recla-dil.css) eklendi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tabloDisiMusteri } from './_musteri.mjs';   // DKS §AV: KA23 tablosu dışı "müşteri" (patronun müşterisi izinli)
import { k22Eski, k22Yeni } from './_ka22.mjs';

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = readFileSync(join(K, 'zincir/index.html'), 'utf8');

// GİZLİLİK: iç dosya yolu · "(Mac'te)" · iç defter/fiş başlığı · commit kısaltması · kullanıcı saat damgası · iç unvan
const GIZLI = [
  ['iç yol', /(Bilinc\/|Robotlar\/|eylem-defteri|plan-anlik|\/Users\/|cikti\/2026|\.md:\d+)/],
  ['Mac', /\bMac'?te\b|bu Mac|ustareader|thereader/i],
  ['defter başlığı', /\b(LOCAL ·|WORKTREE ·|DENETİM ·|TEK A\b|ÜRETİM ·|ONARIM ·|fiş )/],
  ['commit', /(?<![#\w])[0-9a-f]{7,12}(?![\w])/],
  ['kullanıcı saati', /(kullanıcı|senin|sözün)[^<]{0,40}\b\d{1,2}[:.]\d{2}|\b\d{1,2}:\d{1,2}x\b/i],
  ['iç karar tarihi', /\b\d{1,2} (Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\b[^<.]{0,40}(karar|kural)/i],
  ['iç unvan', /Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|First Systemized|(^|[^\p{L}])şef([^\p{L}]|$)/iu],  // Türkçe harfte \b YOK (CLAUDE.md §1)
];
const metin = h => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
const sizinti = h => GIZLI.filter(([, r]) => r.test(h)).map(([ad]) => ad);

test('gizlilik: sayfada iç yol, Mac, defter başlığı, commit, kullanıcı saati, iç unvan yok', () => {
  assert.deepEqual(sizinti(SAYFA), []);
});

test('gizlilik kırmızı örnek: her kalıp kendi sızıntısını yakalar', () => {
  const ornek = {
    'iç yol': 'kaynak Bilinc/orkestra/plan-anlik/x.md:12',
    'Mac': 'Kod bu Mac\'teki öbür kullanıcıda (ustareader)',
    'defter başlığı': 'LOCAL · Fişi uygula',
    'commit': 'uç 9aacc462 birleşti',
    'kullanıcı saati': 'senin 2 Ekim 01:55 sözün',
    'iç unvan': 'iki bağlantı şef kararıyla kaldı',
    'iç karar tarihi': 'çünkü 29 Eylül «ücretsiz yok» kuralı bunu da kapsıyor',
  };
  for (const [ad, s] of Object.entries(ornek)) assert.ok(sizinti(s).includes(ad), `${ad} yakalanmadı: ${s}`);
});

// RENK: yalnız PPB (Recla Beyni beyin/index.html ∪ Claude iPhone pb2_katman.src.css); #FF0033 / #E0002E hiçbir yerde yok
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
const IZIN = new Set([...hexler(gorunur(readFileSync(join(K, k22Eski('beyin/index.html')), 'utf8'))), ...hexler(readFileSync(join(K, 'tools/kur/pb2_katman.src.css'), 'utf8')), ...hexler(readFileSync(join(K, 'assets/recla-dil.css'), 'utf8')), 'F3F3F0', '111111', '6E6D68']);
const izinDisi = h => [...new Set(hexler(h))].filter(x => !IZIN.has(x));

test('renk: sayfadaki her hex PPB kümesinde; #FF0033 ve #E0002E yok', () => {
  assert.deepEqual(izinDisi(SAYFA), []);
  assert.ok(!/#FF0033|#E0002E/i.test(SAYFA));
  assert.ok(!/#000000|#000\b|rgba?\(0,\s*0,\s*0/i.test(SAYFA), 'saf siyah');
});

test('renk kırmızı örnek: zincir sitelerinin kendi renkleri ve kırmızı izin dışı sayılır', () => {
  assert.deepEqual(izinDisi('a{color:#C85A17}b{color:#2DD4A8}c{color:#FF0033}'), ['C85A17', '2DD4A8', 'FF0033']);
});

// DİL: "müşteri" yok · "ders" tabiri yok (Kaynak İzi) · uzun tire yok
const gorunenMetin = metin(SAYFA).replace(/<[^>]+>/g, ' ');
test('dil: tablo dışı "müşteri" 0 (KA23) · ders tabiri 0 · uzun tire 0 · Kaynak İzi var', () => {
  assert.deepEqual(tabloDisiMusteri(gorunenMetin), []);   // DKS §AV: patronun müşterisi izinli, iş ortağına "müşteri" değil
  assert.equal((gorunenMetin.match(/(^|[\s«(])ders/gi) || []).length, 0);
  assert.equal((SAYFA.match(/—/g) || []).length, 0);
  assert.ok((gorunenMetin.match(/Kaynak İzi/g) || []).length >= 10);
});

test('dil kırmızı örnek: ders tabiri ve müşteri yakalanır', () => {
  const s = 'Ders HmSdY9kP: alıntı · müşteri kelimesi';
  assert.ok(/(^|[\s«(])ders/i.test(s) && tabloDisiMusteri(s).length > 0);
  assert.deepEqual(tabloDisiMusteri("Recla'nın müşterisi"), ['müşterisi']);   // iş ortağına "müşteri" kırmızı
});

// GEZİNME: ana sayfa, /app ve üç zincir sitesi bağlı; görseller diskte var; sitemap'te /zincir yok; noindex var
test('gezinme: ana sayfa · /app · üç zincir sitesi bağlı, görseller var, sitemap dışı', () => {
  const baglar = new Set([...SAYFA.matchAll(/href="([^"]+)"/g)].map(m => m[1]));
  for (const y of ['/', '/app', '/zincir/pcssoft', '/zincir/cryptohighway', '/zincir/uzayzihin']) assert.ok(baglar.has(y), y);
  const gorseller = [...SAYFA.matchAll(/src="(\/zincir\/gorsel\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(gorseller.length, 12);
  assert.ok(!/prototip-hikaye/.test(SAYFA), 'hikâye görseli önizlemeden çıktı (onarım 1)');
  assert.ok(baglar.has('/zincir/uzayzihin/hikaye'));
  for (const g of gorseller) assert.ok(existsSync(join(K, g)), g);
  assert.ok(/<meta name="robots" content="noindex">/.test(SAYFA));
  assert.ok(!/<loc>https:\/\/recla\.app\/zincir[\/<]/.test(readFileSync(join(K, 'sitemap.xml'), 'utf8')));   // /vaka/zincir canlı vaka sayfası, /zincir önizlemesi değil
});

// GÖRSEL GİZLİLİK (onarım 1 · denetçi: HTML temizdi, görseller değildi): yayına giden her görselin metni macOS Vision ile okunur
//   (test/kanit/zincir-onizleme/ocr.py → ocr.json). Kayıt görselin sha256'sıyla bağlı: görsel değişip OCR yenilenmezse KALDI.
//   Kurallar: iç kod «(K1)» · «DERS» etiketi · okuma saati · söz tarihi (kaynak/güncelleme/ölçüm satırı dışında) · kişisel biyografi · iç iz.
const KANIT = join(K, 'test/kanit/zincir-onizleme');
const AY = 'Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık|Eki|Eyl';
const TARIH = new RegExp(`\\b\\d{1,2}\\s+(?:${AY})\\.?\\s+20\\d\\d\\b`);
const TARIH_IZINLI = /Kaynak|Source|Son güncelleme|ölçüm|App Store|founders|\.app|\.org|\.com/;
const GORSEL_KURAL = [
  ['iç kod', /\(\s*K\d{1,4}\s*\)|\bDERS[İI]?\b/],
  ['okuma saati', /\b\d{1,2}[:.]\d{2}\s*\)?\s*\/?\s*okuma/i],
  ['biyografi', /Yusuf|İslam Aydın|Islam Ayd[ıi]n|Özyeğin|Ozyegin|restoran|Tokyo|endüstri mühendis/i],
  ['iç iz', /Bilinc|Robotlar\/|\/Users|LOCAL ·|DENETİM ·|Mac'te|ustareader|eylem-defteri/],
];
function gorselIhlal(metin) {
  const bulgu = [];
  const sat = metin.split('\n');
  for (const [ad, r] of GORSEL_KURAL) if (r.test(metin.replace(/\n/g, ' / '))) bulgu.push(ad);
  sat.forEach((l, i) => { if (TARIH.test(l) && !TARIH_IZINLI.test(l) && !TARIH_IZINLI.test(sat[i - 1] || '')) bulgu.push('söz tarihi'); });
  return [...new Set(bulgu)];
}
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');

test('görsel gizlilik: yayına giden 12 görselin OCR kaydı güncel ve ihlal 0', () => {
  const ocr = JSON.parse(readFileSync(join(KANIT, 'ocr.json'), 'utf8'));
  const gorseller = [...SAYFA.matchAll(/src="\/zincir\/gorsel\/([^"]+)"/g)].map(m => m[1]);
  assert.equal(gorseller.length, 12);
  for (const g of gorseller) {
    assert.ok(ocr[g], `OCR kaydı yok: ${g}`);
    assert.equal(ocr[g].sha256, sha(join(K, 'zincir/gorsel', g)), `OCR kaydı eski (ocr.py yeniden koşmalı): ${g}`);
    assert.deepEqual(gorselIhlal(ocr[g].metin), [], g);
  }
  assert.deepEqual(readdirSync(join(K, 'zincir/gorsel')).filter(f => !gorseller.includes(f)), [], 'sayfada kullanılmayan yayın görseli');
});

test('görsel gizlilik kırmızı örnek: eski görseller (onarım 1 öncesi) KALDI', () => {
  const eski = JSON.parse(readFileSync(join(KANIT, 'ocr-eski.json'), 'utf8'));
  const onceki = readdirSync(join(KANIT, '_onceki'));
  const bek = {
    'prototip-hikaye-375.png': ['iç kod', 'biyografi', 'söz tarihi'],
    'prototip-hikaye-1280.png': ['iç kod', 'biyografi', 'söz tarihi'],
    'prototip-uzayzihin-375.png': ['iç kod', 'okuma saati', 'biyografi', 'söz tarihi'],
    'prototip-uzayzihin-1280.png': ['iç kod', 'okuma saati', 'biyografi', 'söz tarihi'],
    'prototip-cryptohighway-1280.png': ['okuma saati'],
    'prototip-pcssoft-375.jpg': ['biyografi'],
  };
  for (const [g, beklenen] of Object.entries(bek)) {
    const dosya = onceki.find(f => f.startsWith(g + '.onceki-'));
    assert.ok(dosya, `eski görsel taşınmamış: ${g}`);
    assert.equal(eski[g].sha256, sha(join(KANIT, '_onceki', dosya)), `kırmızı örnek gerçek eski görsel değil: ${g}`);
    const b = gorselIhlal(eski[g].metin);
    for (const x of beklenen) assert.ok(b.includes(x), `${g}: ${x} yakalanmadı (${b})`);
  }
  // izinli tarih bağlamı yanlış alarm vermez
  assert.deepEqual(gorselIhlal('Kaynak: pcssoft.org/tr • 1 Eki 2026\nSon güncelleme: 2 Ekim 2026'), []);
});

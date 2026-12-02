// =============================================================================
// K51 tek anlam · ders kararı 27 Eyl (Bilinc/orkestra/plan-anlik/20260927-ders-kararlari-9.md; şef 16:0x)
// Müşteri sayfasında (ana sayfa · cevap sayfaları · yatırımcı üstü · hakkımızda · llms.txt) robot sayısı ve araç adı basılmaz;
// akış "üç adım" diye anlatılır. "N robot" yalnız /robots ve yatırımcı KANIT bölümünde, kadro + sayım kuralı + koşuyla.
// Sitede niteleyicisiz "üç robot" 0. "Recla'yı kurdu" yalnız PCS Yazılım.
// Dayanak: BjdAwbAU vtt:101 "It creates confusion and confusion kills sales." · oAsDFGO7 vtt:265 "The first, no tool names."
//
// Kapı TEK: tools/kur/k51.py (kur_ortak.k51_kapisi → bas.py · kur_cerceve.py). Bu test:
//   1. her yasak ifade için kırmızı örnek DURUR (beklenen gerekçesiyle), izinli bağlam yeşil GEÇER (--sina)
//   2. basım gerçekten durur, yazılan dosya 0: bas.py (index) ve kur_cerceve.py (/hakkimizda) geçici hedefte
//   3. basılı sayfa taraması: müşteri sayfalarında yasak ifade 0 · sitede niteleyicisiz "üç robot" 0 · "Recla'yı kurdu" yalnız
//      PCS Yazılım öznesiyle · / robot sayısı 0 · yatırımcıda robot sayısı yalnız kanıt bölümünde
// Türkçe (Recla/CLAUDE.md §1-§2): katlanmış metin, \b YOK, harf dışı ön bakış; gövde araması.
//   node --test test/k51-tek-anlam.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { k22Eski, k22Yeni, k22Dil } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAPI = path.join(KOK, k22Yeni('tools'), 'kur', 'k51.py');
const py = (args, opt = {}) => spawnSync('python3', args, { cwd: KOK, encoding: 'utf8', ...opt });

// ——— 1 · kırmızı / yeşil külliyatı ————————————————————————————————————————————————————————————————————
const r = py([KAPI, '--sina', '--json']);
const SINA = (() => { try { return JSON.parse(r.stdout.split('\n')[0]); } catch { return null; } })();

test('k51.py --sina: çıkış 0, kalan 0', () => {
  assert.ok(SINA, r.stdout + r.stderr);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /· kalan 0$/m);
});

// K51 yasak ifade listesinin her maddesi en az bir kırmızı örnekle, kendi adıyla durmalı.
const YASAK = ['üç robot', 'three robots', "Recla'nın üç robotu", 'üç robotluk kadro', 'hizmet hattı', 'service line', 'ajan',
  "Recla'yı kuran robot", 'robotları kuruyor', 'Robotlar sırayla çalışır', "Recla'yı kurdu", 'rakamlı robot sayısı',
  'N robot kadro + sayım kuralı + koşu olmadan'];
test('her yasak ifade için en az bir kırmızı örnek var', () => {
  assert.ok(SINA);
  for (const y of YASAK) assert.ok(SINA.some((x) => x.tur === 'kırmızı' && x.beklenen === y), `kırmızı örneği yok: ${y}`);
});
for (const x of SINA || []) {
  if (x.tur === 'kırmızı') {
    test(`kırmızı (${x.sayfa}): ${x.ad} → DURDU, gerekçe "${x.beklenen}"`, () => {
      assert.equal(x.sonuc, 'DURDU', JSON.stringify(x));
      assert.ok(x.tutan, `durdu ama beklenen gerekçe yok: ${JSON.stringify(x.sorun)}`);
    });
  } else {
    test(`yeşil (${x.sayfa}): ${x.ad} → GEÇTİ`, () => assert.equal(x.sonuc, 'GEÇTİ', JSON.stringify(x.sorun)));
  }
}

// ——— 2 · basım gerçekten durur, yazılan dosya 0 ——————————————————————————————————————————————————————————————
// bas.py: kapı zinciri (bas.bas) basılı iki sayfayla koşar; index.html'e yasak cümle eklenir (üreticideki gerileme gibi).
// Üretici yerine basılı sayfa verilir: tam basım canlı ölçüm köküne bağlı (kesit dışında KatDurdu verebiliyor), kapı zinciri değil.
const BAS_KOS = `
import os, sys, pathlib
sys.path.insert(0, os.path.join(${JSON.stringify(KOK)}, 'tools', 'kur'))
import bas, ka22_yol as K22   # KA22: basılı eski sayfa old/
kok = pathlib.Path(${JSON.stringify(KOK)})
ek = sys.argv[1]
ix = K22.yol(kok, 'index.html').read_text(encoding='utf-8')
if ek: ix = ix.replace('</main>', '<p>' + ek + '</p></main>', 1)
yt = K22.yol(kok, 'yatirimci.html').read_text(encoding='utf-8')
try:
    bas.bas((('index.html', lambda: ix), ('yatirimci.html', lambda: yt)), os.environ['RECLA_HEDEF'])
    durum = 'GECTI'
except SystemExit as e:
    durum = 'DURDU ' + type(e).__name__ + ' ' + str(e)[:200]
print('SONUC', durum, len(list(pathlib.Path(os.environ['RECLA_HEDEF']).iterdir())))
`;
function basKos(ek) {
  const hedef = fs.mkdtempSync(path.join(os.tmpdir(), 'recla-k51-bas-'));
  const k = py(['-c', BAS_KOS, ek], { env: { ...process.env, RECLA_HEDEF: hedef } });
  const m = (k.stdout || '').match(/^SONUC (.*) (\d+)$/m);
  fs.rmSync(hedef, { recursive: true, force: true });
  return { m, cikti: k.stdout + k.stderr };
}
for (const [ad, ek] of [['niteleyicisiz "Üç robot sırayla çalışır"', 'Üç robot sırayla çalışır: biri kaçağı teşhis eder.'],
  ['sayaç "832 robot"', '<b data-sayac>832</b> <span>robot (27 Eyl · 1506 görev koşusu)</span>'],
  ['"Üç hizmet hattı"', 'Üç hizmet hattı sırayla çalışır.']]) {
  test(`bas.py: index.html'e ${ad} girerse basım DURUR (K51Durdu), yazılan dosya 0`, () => {
    const { m, cikti } = basKos(ek);
    assert.ok(m, cikti);
    assert.match(m[1], /^DURDU K51Durdu /, cikti);
    assert.equal(Number(m[2]), 0, cikti);
  });
}
// KA22 · DKS §AD: arşivde (test/_arsiv-ka22/k51-emekli-uretici.test.mjs · ESLEME.md)

// PR #130 onarım 5 (denetçi 4. tur madde 6a): son işleme kendi çıktısında eşgüçlü, f(f(x)) == f(x). Basılı sayfa zaten f'nin
// çıktısıdır: f(disk) == disk. Kırmızı: baloncuk satırı eski + yeni birlikte, eski iki kez, hiçbiri; puan kartı adı eski + Türkçe birlikte → DURUR.
const ESGUC_KOS = `
import os, sys, pathlib, json
sys.path.insert(0, os.path.join(${JSON.stringify(KOK)}, 'tools', 'kur'))
import bas, ka22_yol as K22   # KA22: basılı eski sayfa old/
kok = pathlib.Path(${JSON.stringify(KOK)})
def dur(f, x, ad):
    try:
        f(x, ad); return 'GECTI'
    except SystemExit as e:
        return 'DURDU ' + str(e)[:160]
out = {}
for ad, f in (('index.html', bas.son_isle), ('yatirimci.html', bas.son_isle_yatirimci)):
    x = (kok/ad).read_text(encoding='utf-8'); y = f(x, ad); z = f(y, ad)
    out[ad] = {'f_disk_esit': y == x, 'ff_esit': z == y,
               'eski_yeni': dur(f, x.replace(bas._BALONCUK_YENI, bas._BALONCUK_YENI + bas._BALONCUK_ESKI, 1), ad),
               'eski_iki': dur(f, x.replace(bas._BALONCUK_YENI, bas._BALONCUK_ESKI + bas._BALONCUK_ESKI, 1), ad),
               'hicbiri': dur(f, x.replace(bas._BALONCUK_YENI, '', 1), ad)}
y = K22.yol(kok, 'yatirimci.html').read_text(encoding='utf-8')
en, tr = bas.KARNE_AD_TR[0]
out['karne_eski_tr'] = dur(bas.son_isle_yatirimci, y.replace('<div class="karne-ad" lang="tr">%s ' % tr,
    '<div class="karne-ad" lang="tr">%s </div><div class="karne-ad">%s ' % (tr, en), 1), 'yatirimci.html')
print('ESGUC ' + json.dumps(out, ensure_ascii=False))
`;
// KA22 · DKS §AD: arşivde (test/_arsiv-ka22/k51-emekli-uretici.test.mjs · ESLEME.md)

// kur_cerceve.py: /hakkimizda'nın geçici kopyasına yasak cümle konur, sahneli basım durur, hedefte değişen dosya 0.
// KA22 · DKS §V V1: kur_cerceve emekli; /hakkimizda K51 basım sınaması arşivde (test/_arsiv-ka22/k51-emekli-uretici.test.mjs · ESLEME.md). K51 koşulu canlı sayfa taramasında (aşağıda).

// ——— 3 · basılı sayfa taraması ——————————————————————————————————————————————————————————————————————————
test('basılı müşteri sayfaları + llms.txt + /robots + /robots/kadro: K51 kapısı 0 sorun (k51.py, depo kopyası)', () => {
  const k = py([KAPI]);
  // KA22 · DKS §AN3: DURDU satırları "kurucu bekliyor" KB5 dışında 0; kapı başka sebeple çökerse (DURDU yokken status ≠ 0) yine kırmızı
  const durdu = [...k.stdout.matchAll(/^(DURDU  \S+: \d+ yerde · [^:]+?\))/gm)].map((m) => m[1]);
  assert.deepEqual(kurucuAyikla('KB5', durdu), [], k.stdout + k.stderr);
  assert.ok(k.status === 0 || durdu.length > 0, k.stdout + k.stderr);
  assert.match(k.stdout, new RegExp(`· durdu ${durdu.length}$`, 'm'));
  for (const f of ['index.html', 'yatirimci.html', 'hakkimizda.html', 'llms.txt', 'robots.html', 'robots/kadro/index.html']) {
    const y = k22Yeni(f);   // KA22: kapı canlı yolu basar (yatirimci/index.html)
    if (durdu.some((d) => d.startsWith(`DURDU  ${y}:`))) continue;
    assert.match(k.stdout, new RegExp(`^GEÇTİ  ${y.replaceAll('.', '\\.')} `, 'm'));
  }
});

// Bağımsız ikinci okuma (JS; Python kapısının aynası değil): katlama rcTrKatla reçetesi, yorum ve etiket düşer, sözlük kaçışı çözülür.
const katla = (x) => x.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘ʼ]/g, "'");
const duz = (s) => katla(s.replace(/<style[\s>][\s\S]*?<\/style>/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/\\"/g, '"').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' '));
// duz()'un harf koruyan eşi: yalnız büyük/küçük harf katlanır (Türkçe İ/I), aksan silinmez.
const duzHarfli = (s) => s.replace(/<style[\s>][\s\S]*?<\/style>/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/\\"/g, '"').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')
  .replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().normalize('NFC');
const oku = (f) => fs.readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const izli = spawnSync('git', ['ls-files', '*.html', 'llms.txt'], { cwd: KOK, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
const MUSTERI = ['index.html', 'yatirimci.html', 'hakkimizda.html', 'llms.txt', ...izli.filter((f) => /^cevap\/[^/]+\.html$/.test(f))];

test('sitede niteleyicisiz "üç robot" / "three robots" (yazıyla) 0: depodaki bütün sayfalar + llms.txt', () => {
  // Harfler korunarak aranır: katla() "uç" (arka uç = back end) ile "üç"ü aynı "uc" yapıyordu; 30 Eyl envanterindeki "K46 teşhis lead arka
  // uç robotu" görev adı yanlış alarm verdi (fiş 20260930-0804). ASCII yazılmış "uc robot" yine yakalanır; "uç robot" (ç'li, ü'süz) sayı değil.
  const YAZI = /(?<![\p{L}\p{N}])(üç|üc|uc|three)[\s-]+robot/gu;
  const harfli = (x) => duzHarfli(x);
  const kalan = [];
  for (const f of izli) for (const m of harfli(oku(f)).matchAll(YAZI)) kalan.push(`${f}: "${m[0]}"`);
  assert.equal([...harfli('<p>Üç robot</p> <p>UC ROBOT</p> <p>arka uç robotu</p>').matchAll(YAZI)].length, 2, 'kalıp üç/uc yakalar, uç değil');
  assert.deepEqual(kalan, []);
});

test('müşteri sayfalarında "Recla\'yı … kurdu/kuran" yalnız PCS Yazılım öznesiyle (soru "kim kurdu" geçer)', () => {
  const KUR = /recla'?yi\s+(?:[\p{L}\p{N}']+\s+){0,3}?kur(?:du|an|mus|acak)(?!\p{L})/gu;
  const kalan = [];
  let n = 0;
  for (const f of MUSTERI) {
    const t = duz(oku(f));
    for (const m of t.matchAll(KUR)) {
      n++;
      const bas = Math.max(...['.', '!', '?', ';', ':', '\n'].map((c) => t.lastIndexOf(c, m.index))) + 1;
      const cumle = t.slice(bas, m.index + m[0].length);
      if (!cumle.includes('pcs yazilim') && !/kim\s+kurdu$/.test(m[0])) kalan.push(`${f}: "${cumle.slice(-120)}"`);
    }
  }
  assert.deepEqual(kalan, []);
  assert.ok(n >= 3, `"Recla'yı … kurdu" geçişi ${n}; kalıp okunamadı (hakkimizda başlığı + açıklaması + llms.txt beklenir)`);
});

test('/robots ve /robots/kadro: "Recla\'yı … kurdu/kuruyor/kuran" yalnız PCS Yazılım öznesiyle; h1 "inşa ediyor" (27 Eyl, #87)', () => {
  const KUR = /recla'?yi\s+(?:[\p{L}\p{N}']+\s+){0,3}?kur(?:du|an|uyor|mus|acak)(?!\p{L})/gu;
  for (const f of ['robots.html', 'robots/kadro/index.html']) {
    const t = duz(oku(f));
    const kalan = [...t.matchAll(KUR)].filter((m) => !t.slice(Math.max(0, m.index - 80), m.index + m[0].length).includes('pcs yazilim'));
    assert.deepEqual(kalan.map((m) => m[0]), [], f);
    assert.doesNotMatch(t, /robotlari\s+kuruyor/, f);
  }
  assert.match(oku('robots.html'), /<h1 class="(?:giris|m-n-h1)"><span data-i18n="k\d+">Recla’yı Recla’nın probotları inşa ediyor\.<\/span><\/h1>/);
  assert.match(oku('robots.html') + k22Dil(oku('robots.html')), /"Recla’s probots are building Recla\."/);   // KA22: EN tembel sözlükte
});

test('/ robot sayısı 0; yatırımcıda robot sayısı yalnız kanıt bölümünde (id="kanit"), başlıkta yok', () => {
  const RAKAM = /(?<![\p{L}\p{N}.,])(\d{1,3}(?:[.,]\d{3})+|\d+)[\s-]*robot/gu;
  const g = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ');
  assert.deepEqual([...duz(oku('index.html')).matchAll(RAKAM)].map((m) => m[0]), [], 'index.html');
  const y = oku('yatirimci.html');
  const bas = y.search(/<section\b[^>]*\bid="kanit"/);
  assert.ok(bas > 0, 'yatirimci.html: kanıt bölümü yok');
  const son = y.indexOf('</section>', bas);
  const disi = g(y.slice(0, bas) + y.slice(son));
  assert.deepEqual([...duz(disi).matchAll(RAKAM)].map((m) => m[0]), [], 'yatirimci.html kanıt dışı (görünür)');
  const kanit = duz(y.slice(bas, son));
  const ic = [...kanit.matchAll(RAKAM)];
  // KA22 · DKS §AN3 KB6 (Y1): main'in kanıt cümlesi ("… N robotluk bir kadro inşa ediyor (…)" + sayım kuralı bağı) magician kanıt bölümünde
  // yer bekliyor → kurucu bekliyor. Kanıt dışında robot sayısı 0 ve başlıkta sayı yok koşulları aynen kalır.
  const y1 = [];
  if (ic.length !== 1) y1.push(`yatirimci.html: kanıt bölümünde görünür robot sayısı ${ic.length} (1 bekleniyor)`);
  if (!/robotluk bir kadro insa ediyor \([^)]*tek robot sayilir[^)]*gorev kosusu ayri sayilir\)/.test(kanit)) y1.push('yatirimci.html: kanıt cümlesi (kadro + sayım kuralı) yok');
  if (!/href="\/robots#sayim-kurali"/.test(y.slice(bas, son))) y1.push('yatirimci.html: /robots#sayim-kurali bağı yok');
  assert.deepEqual(kurucuAyikla('KB6', y1), []);
  assert.doesNotMatch(y.match(/<title>([^<]*)<\/title>/)[1], /\d+\s*robot/);
});

// llms_bolum muafiyeti (şef 9ee1f5db, 5 Eki 07:2x · PR #130): yalnız /cevap/llms-txt… sayfasında, llms.txt bölüm başlıklarının tam
// listesini basan 3 yerde. Muafsız "ajan" 3 · muaflı 0 · muaf parça 3; öteki her K51 sayfasında llms_bolum muaf parçası 0.
// KA22 · DKS §V V1: llms_bolum muafiyetinin eski kur_cevap çıktısındaki sayımı arşivde (test/_arsiv-ka22/k51-emekli-uretici.test.mjs); canlı sayfa K51 taramasında

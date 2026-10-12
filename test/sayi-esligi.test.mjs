// Sayı eşliği kapısı: / · /yatirimci · /robots yapım günlüklerine verdikleri sayılarda günlüklerin kendisiyle aynı.
//
// Neden (24 Eyl, PR #51 sınayıcı KALDI, head 704241e): /robots ve beş günlük o günkü diskten yeniden basıldı
// (161 · 24 · 72 · 222 · 96), / ile /yatirimci ise önceki sayımla kaldı (128 · 19 · 65 · 178 · 84 · 264). main'de üçü aynı
// anda basılmıştı ve tutuyordu. Kural: 12-MAGICIAN satır 4 (sayılar tek kaynaktan) ve kur_ortak.py "TEK KAYNAK" notu.
// Ayrıca /robots'un damgası günlüklerin en yeni satırından eski olamaz (öz-denetim B1 ve 4.1: sayfa "09:04 durumu" derken
// denetçi günlüğü 09:58'lik hüküm gösteriyordu; main bu kapıda durur).
//
// Okunan her kalıp en az bir kez bulunmalı: sayfa yeniden yazılır da kalıp tutmazsa kapı sessizce geçmez, durur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUNLUK = ['organizasyon', 'site', 'satis', 'kurulum', 'musteri-bulma'];
const SAYFA = ['index.html', 'yatirimci.html', 'robots.html'];
// Sayfanın günlüklere en az bu kadar AYRI bağlantısı olmalı (basılı hâlden sayıldı, 24 Eyl).
const EN_AZ_BAG = { 'index.html': 3, 'yatirimci.html': 2, 'robots.html': 5 };
const ROL = ['organized', 'optimized', 'systemized'];
const AY_KISA = { Oca: 1, 'Şub': 2, Mar: 3, Nis: 4, May: 5, Haz: 6, Tem: 7, 'Ağu': 8, Eyl: 9, Eki: 10, Kas: 11, Ara: 12 };
const AY_UZUN = { Ocak: 1, 'Şubat': 2, Mart: 3, Nisan: 4, 'Mayıs': 5, Haziran: 6, Temmuz: 7, 'Ağustos': 8, 'Eylül': 9,
  Ekim: 10, 'Kasım': 11, 'Aralık': 12 };
const UZUN_TARIH = new RegExp(`(\\d{1,2}) (${Object.keys(AY_UZUN).join('|')}) (\\d{4})`);

const gunlukYolu = (g) => `robots/${g}/log/index.html`;
const coz = (s) => s.replace(/\\"/g, '"');                     // sözlük JSON'undaki kaçışlı tırnak
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');

function yukle(kok) {
  const d = {};
  for (const f of [...SAYFA, ...GUNLUK.map(gunlukYolu)]) d[f] = readFileSync(path.join(kok, k22Eski(f)), 'utf8');   // KA22: sayı eşliği eski üretici sayfalarında (old/)
  return d;
}

function gunluk(s) {
  const h = s.match(/<h1><span data-i18n="(k\d+)">([^<]+?) · (\d+) (koşu|hüküm)<\/span><\/h1>/);
  if (!h) return null;
  const en = coz(s).match(new RegExp(`"${h[1]}": "[^"]*? · (\\d+) (?:runs?|verdicts?)"`));
  const rozet = s.match(/class="rozetli olcum"[^>]*><span data-i18n="k\d+">([^<]+)<\/span>/);
  const an = rozet && rozet[1].match(/\((\d{1,2}) (\S+) (\d\d):(\d\d)\)/);
  return {
    n: Number(h[3]), enN: en ? Number(en[1]) : null, rozet: rozet ? rozet[1] : null,
    an: an ? [AY_KISA[an[2]], Number(an[1]), Number(an[3]), Number(an[4])] : null,
  };
}

// Sayfanın günlüğe verdiği "(tamamı): N" sayıları: görünür bağlantı + TR/EN sözlük değeri. [günlük, sayı, yer]
function baglar(s) {
  const c = coz(s), out = [];
  // /robots kesit anını yazar: "(24 Eyl 10:02 kesiti)" / "(Sep 24, 10:02 snapshot)" (#73); / ve /yatirimci "(tamamı)".
  const L1 = /<a href="\/robots\/([a-z-]+)\/log"[^>]*>(?:<span data-i18n="k\d+">)?[^<]*?\((?:tamamı|all of it|[^()]{4,24} kesiti|[^()]{4,24} snapshot)\): (\d+) /g;
  for (const m of c.matchAll(L1)) out.push([m[1], Number(m[2]), 'bağlantı']);
  for (const m of c.matchAll(/<a href="\/robots\/([a-z-]+)\/log"><span data-i18n="(k\d+)">/g)) {
    const L2 = new RegExp(`"${m[2]}": "[^"]*?\\((?:tamamı|all of it|[^()]{4,24} kesiti|[^()]{4,24} snapshot)\\): (\\d+) `, 'g');
    for (const v of c.matchAll(L2)) out.push([m[1], Number(v[1]), `sözlük ${m[2]}`]);
  }
  return out;
}

function denetle(d) {
  const sorun = [];
  const G = {};
  for (const g of GUNLUK) {
    const v = gunluk(d[gunlukYolu(g)]);
    if (!v) { sorun.push(`${g}: günlük başlığı okunamadı`); continue; }
    if (v.enN !== v.n) sorun.push(`${g}: günlük başlığı TR ${v.n} ↔ EN ${v.enN}`);
    G[g] = v;
  }
  if (sorun.length) return sorun;

  // 1 · "(tamamı): N" bağlantıları
  for (const f of SAYFA) {
    const b = baglar(d[f]);
    const ayri = new Set(b.map(([g]) => g));
    if (ayri.size < EN_AZ_BAG[f]) sorun.push(`${f}: günlük bağlantısı ${ayri.size} (en az ${EN_AZ_BAG[f]}); kalıp okunamadı`);
    for (const [g, n, yer] of b) {
      if (!G[g]) sorun.push(`${f}: bilinmeyen günlük ${g}`);
      else if (n !== G[g].n) sorun.push(`${f}: ${g} günlüğüne ${n} diyor (${yer}), günlük ${G[g].n}`);
    }
  }

  // 2 · /robots rol bölümleri: bölümdeki günlüklerin toplamı; "toplam N" cümlesi (TR görünür + TR/EN sözlük)
  const rb = gorunur(d['robots.html']);
  const bas = [...rb.matchAll(/<section class="bolum" id="(organized|optimized|systemized)"/g)];
  const rol = {};
  for (const m of bas) {
    const son = rb.indexOf('<section', m.index + 1);
    const seg = rb.slice(m.index, son < 0 ? rb.length : son);
    const ads = [...new Set([...seg.matchAll(/href="\/robots\/([a-z-]+)\/log"/g)].map((x) => x[1]))];
    rol[m[1]] = ads.reduce((t, a) => t + (G[a] ? G[a].n : NaN), 0);
  }
  for (const r of ROL) if (!(r in rol) || !(rol[r] > 0)) sorun.push(`robots.html: #${r} bölümünün günlükleri okunamadı`);
  const TOPLAM = /(?:toplam (\d+) (?:kayıt|koşu|hüküm)|(\d+) (?:records|runs|verdicts) in total): ((?:(?!",|<\/p>)[\s\S])*)/g;
  let toplamCumle = 0;
  for (const m of coz(d['robots.html']).matchAll(TOPLAM)) {
    toplamCumle++;
    const n = Number(m[1] ?? m[2]);
    const ads = [...new Set([...m[3].matchAll(/href="\/robots\/([a-z-]+)\/log"/g)].map((x) => x[1]))];
    const bek = ads.reduce((t, a) => t + (G[a] ? G[a].n : NaN), 0);
    if (!ads.length || n !== bek) sorun.push(`robots.html: rol toplamı ${n} diyor, bağlandığı günlükler (${ads.join(', ')}) ${bek}`);
  }
  if (toplamCumle < 4) sorun.push(`robots.html: rol toplamı cümlesi ${toplamCumle} (en az 4: iki rol × TR/EN); kalıp okunamadı`);

  // 3 · / ve /yatirimci şema düğümleri "S sistem · N birim" → /robots#rol bölümünün toplamı
  for (const f of ['index.html', 'yatirimci.html']) {
    const c = coz(d[f]);
    let dugum = 0;
    const DUGUM = /<a href="\/robots#(organized|optimized|systemized)"(?:(?!<\/a>)[\s\S])*?data-i18n="(k\d+)">\d+ sistem · (\d+) (?:kayıt|koşu|hüküm)<\/text>/g;
    for (const m of c.matchAll(DUGUM)) {
      dugum++;
      if (Number(m[3]) !== rol[m[1]]) sorun.push(`${f}: #${m[1]} düğümü ${m[3]} diyor, /robots bölümünün günlükleri ${rol[m[1]]}`);
      const en = c.match(new RegExp(`"${m[2]}": "\\d+ systems? · (\\d+) (?:records|runs|verdicts)"`));
      if (!en || Number(en[1]) !== rol[m[1]]) sorun.push(`${f}: #${m[1]} düğümünün EN'si ${en ? en[1] : 'yok'}, /robots ${rol[m[1]]}`);
    }
    if (dugum !== 3) sorun.push(`${f}: şema düğümü ${dugum} (3 bekleniyor); kalıp okunamadı`);
  }

  // 4 · /yatirimci "N kayıt" = günlüklerin toplamı (TR + EN)
  const tum = GUNLUK.reduce((t, g) => t + G[g].n, 0);
  const yc = coz(d['yatirimci.html']);
  // 26 Eyl (kadro-tam-sayim): robot sayısı bu cümleden çıktı, kendi günüyle ayrı yazılır ("…; kadroda N robot (26 Eyl envanteri)");
  // robot sayısını aşağıdaki 7. kapı (robotSayisi) envanterle karşılaştırır.
  // Cümlenin başıyla: şema düğümünün aria-label'ı da "N kurulu sistem, M kayıt" der (rolün toplamı, 3. kapıda ölçülür).
  const ty = [...yc.matchAll(/Süreç kanıtım var: \d+ kurulu sistem, (\d+) kayıt/g), ...yc.matchAll(/I have process proof: \d+ built systems, (\d+) records/g)];
  if (ty.length < 3) sorun.push(`yatirimci.html: toplam kayıt cümlesi ${ty.length} (en az 3: görünür + TR + EN); kalıp okunamadı`);
  for (const m of ty) if (Number(m[1]) !== tum) sorun.push(`yatirimci.html: ${m[1]} kayıt diyor, günlüklerin toplamı ${tum}`);

  // 5 · / ve /yatirimci denetçi özeti = denetçi günlüğünün ölçüm rozeti
  const HUKUM = /(\d+) hükümden (\d+)'\S+ geçti \(([^)]+)\)/;
  const gr = G.organizasyon.rozet && G.organizasyon.rozet.match(HUKUM);
  if (!gr) sorun.push('organizasyon: günlük rozeti okunamadı');
  else for (const f of ['index.html', 'yatirimci.html']) {
    // / (canlı doğruluk İ05, 29 Eyl): #kanit bloğunda tek damga var, özet damgasız basılır; sayılar yine rozetle birebir.
    const kalip = f === 'index.html' ? /(\d+) hükümden (\d+)'\S+ geçti/ : HUKUM;
    const hs = [...coz(d[f]).matchAll(new RegExp(kalip.source, 'g'))];
    if (!hs.length) sorun.push(`${f}: denetçi özeti bulunamadı; kalıp okunamadı`);
    for (const m of hs) {
      const ayni = f === 'index.html' ? m[1] === gr[1] && m[2] === gr[2] : m[0] === gr[0];
      if (!ayni) sorun.push(`${f}: denetçi özeti "${m[0]}", günlük "${gr[0]}"`);
    }
  }

  // 6 · /robots damgası: üst ve alt cümle aynı günü yazar; alt cümlenin saati her günlüğün en yeni satırından eski değil
  const ust = rb.match(/(?:Bu sayıları robot|Bu sayılar dosya)[^<]*/), alt = rb.match(/Bu sayfadaki sayılar[^<]*/);
  const ut = ust && ust[0].match(UZUN_TARIH), at = alt && alt[0].match(new RegExp(UZUN_TARIH.source + ',? saat (\\d\\d):(\\d\\d)'));
  if (!ut || !at) sorun.push('robots.html: damga cümleleri okunamadı');
  else {
    if (ut[0] !== at[0].match(UZUN_TARIH)[0]) sorun.push(`robots.html: üst cümle ${ut[0]}, alt cümle ${at[0]}`);
    const damga = [AY_UZUN[at[2]], Number(at[1]), Number(at[4]), Number(at[5])];
    const kiyas = (a, b) => a.reduce((r, x, i) => r || x - b[i], 0);
    for (const g of GUNLUK) {
      if (G[g].an && kiyas(G[g].an, damga) > 0) {
        sorun.push(`robots.html: damga ${at[0]}, ${g} günlüğünün en yeni satırı ondan yeni (${G[g].rozet})`);
      }
    }
  }
  return sorun;
}

const TEMIZ = yukle(KOK);
const kopya = () => ({ ...TEMIZ });

test('yeşil: basılı sayfalar ve günlükler aynı sayımı söylüyor', () => {
  assert.deepEqual(denetle(TEMIZ), []);
});

test('kırmızı: günlük yeniden basılır, / ve /yatirimci eski sayıda kalırsa durur (704241e hâli)', () => {
  const d = kopya();
  const y = gunlukYolu('site');
  const n = gunluk(d[y]).n;
  d[y] = d[y].replaceAll(` · ${n} koşu`, ` · ${n + 33} koşu`).replaceAll(` · ${n} runs`, ` · ${n + 33} runs`);
  const s = denetle(d);
  // /yatirimci site günlüğüne bağlanmıyor (bağlantısı denetçi ve satış); onu düğüm ve toplam yakalar.
  for (const f of ['index.html', 'robots.html']) assert.ok(s.some((x) => x.startsWith(`${f}: site günlüğüne ${n} diyor`)), `${f} yakalanmadı:\n${s.join('\n')}`);
  assert.ok(s.some((x) => x.startsWith('yatirimci.html: #optimized düğümü')), s.join('\n'));
  assert.ok(s.some((x) => x.includes('#optimized düğümü')), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('robots.html: rol toplamı')), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('yatirimci.html:') && x.includes('kayıt diyor')), s.join('\n'));
});

test('kırmızı: denetçi günlüğü yeni hüküm alır, / ve /yatirimci eski özette kalırsa durur', () => {
  const d = kopya();
  const y = gunlukYolu('organizasyon');
  const r = gunluk(d[y]).rozet;
  d[y] = d[y].replaceAll(r, r.replace(/^(\d+)/, (x) => String(Number(x) + 7)));
  const s = denetle(d);
  assert.ok(s.some((x) => x.startsWith('index.html: denetçi özeti')), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('yatirimci.html: denetçi özeti')), s.join('\n'));
});

test('kırmızı: /robots damgası günlüğün en yeni satırından eskiyse durur (main hâli: 09:04 ↔ 09:58)', () => {
  const d = kopya();
  // Gün ve ay da geri alınır (1 Ocak 00:01): yalnız saat geri alınsaydı, günlüğün en yeni satırı önceki günde olan bir basımda
  // örnek kırmızı olmazdı.
  const ALT = new RegExp(`(Bu sayfadaki sayılar[^<]*?)${UZUN_TARIH.source}(,? saat )\\d\\d:\\d\\d`, 'g');
  d['robots.html'] = d['robots.html'].replace(ALT, (_, a, g, ay, y, s) => `${a}1 Ocak ${y}${s}00:01`);
  const s = denetle(d);
  assert.ok(s.some((x) => x.includes('günlüğünün en yeni satırı ondan yeni')), s.join('\n'));
});

test('kırmızı: /robots üst ve alt cümle ayrı gün yazarsa durur', () => {
  const d = kopya();
  // Ay adından bağımsız: üst cümlenin günü 1 yapılır (zaten 1 ise 2), alt cümle olduğu gibi kalır.
  const UST = new RegExp(`((?:Bu sayıları robot|Bu sayılar dosya)[^<]*?)${UZUN_TARIH.source}`);
  d['robots.html'] = d['robots.html'].replace(UST, (_, a, g, ay, y) => `${a}${g === '1' ? 2 : 1} ${ay} ${y}`);
  const s = denetle(d);
  assert.ok(s.some((x) => x.startsWith('robots.html: üst cümle')), s.join('\n'));
});

test('kırmızı: kalıp tutmazsa kapı sessizce geçmez', () => {
  const d = kopya();
  d['index.html'] = d['index.html'].replaceAll('(tamamı)', '(hepsi)').replaceAll('(all of it)', '(every one)');
  const s = denetle(d);
  assert.ok(s.some((x) => x.startsWith('index.html: günlük bağlantısı 0')), s.join('\n'));
});

// ——— 7 · Robot SAYISI ↔ kadro envanteri (26 Eyl, kadro-tam-sayim) ————————————————————————————————————————————
// Kullanıcı (25 Eyl, birebir): "robot sayisini yanlis soyluyon sirf benim bildigim 15 tane robot var sen siteye 3 yazmissin".
// /robots robotu kadro envanterinden sayarken (tools/kur/envanter-son.json · sayilar.robot) / "3 robot + 2 üst rol" ve
// "3 robotu çalıştırıyorum", /yatirimci başlıkta ve dört yerde "üç robot" / "3 robot", günlükler "üç robotluk kadroda sayılmaz"
// diyordu (kur_ortak KADRO sayımı). Kural: bu sayfalarda robot SAYISI olarak geçen her rakam envanterin sayısıyla birebir; yazıyla
// sayı ("üç robot", "three robots", "üç robotluk") her zaman DUR, çünkü envanterin sayısı rakamla basılır. Hizmet şemasının hatları
// ("üç hizmet hattı") robot değildir, sayılmaz. Türkçe harf: \b yok, katlanmış metinde harf dışı ön bakış (CLAUDE.md §1-§2).
// K51 (ders kararı 27 Eyl): / robot sayısı basmaz (sayaç "3 adım", Recla cümlesi "nasıl çalıştıkları kadro sayfasında"); /yatirimci
// sayıyı yalnız kanıt bölümünde basar. Yerin kapısı test/k51-tek-anlam.test.mjs + tools/kur/k51.py; burada kalan kural aynı:
// basılan her rakamlı robot sayısı envanterle birebir, yazıyla sayı DUR.
const ENV = JSON.parse(readFileSync(path.join(KOK, k22Yeni('tools/kur/envanter-son.json')), 'utf8'));
// En az bu kadar rakamlı robot sayısı okunmalı (görünür + TR + EN); kalıp tutmazsa kapı sessizce geçmez. Günlükler sayı basmaz.
const ROBOT_EN_AZ = { 'yatirimci.html': 3 };   // index.html: K51, robot sayısı 0 (k51-tek-anlam testi)
const katla = (x) => x.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Etiket düşer (sayaç "<b data-sayac>N</b> <span …>robot" bitişsin), JS/CSS yorumu düşer (sayaç betiğinin "0 robot" ara değeri
// notu sayı sözü değil), sözlük kaçışı çözülür.
const duzMetin = (s) => katla(coz(s).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' '));
// "1244 robot" · "1.244 robot" · "3 robotu" · "3-robot"; "6. Robot" (numaralı robotun adı) sayı değil.
const RAKAM = /(?<![\p{L}\p{N}.,])(\d{1,3}(?:[.,]\d{3})+|\d+)[\s-]*robot/gu;
// "bir robot(un)" belirsizlik sıfatıdır, sayı değil; "on" (10) İngilizce edatla karışır: ikisi de listede yok.
const YAZI = /(?<!\p{L})(iki|uc|dort|bes|alti|yedi|sekiz|dokuz|two|three|four|five|six|seven|eight|nine|ten)[\s-]+robot/gu;

function robotSorun(metin, robot) {
  const d = duzMetin(metin), sorun = [];
  let n = 0;
  for (const m of d.matchAll(RAKAM)) {
    n++;
    const v = Number(m[1].replace(/[.,]/g, ''));
    if (v !== robot) sorun.push(`"${m[0]}" robot sayısı ${v}, kadro envanteri ${robot}`);
  }
  for (const m of d.matchAll(YAZI)) sorun.push(`yazıyla robot sayısı "${m[0]}" (kadro envanteri ${robot}; rakamla, envanterden basılır)`);
  return { sorun, n };
}

function robotSayisi(d, env) {
  const robot = env.sayilar.robot, sorun = [];
  if (!Number.isInteger(robot) || robot <= 0) return [`envanter: sayilar.robot okunamadı (${robot})`];
  for (const f of ['index.html', 'yatirimci.html', ...GUNLUK.map(gunlukYolu)]) {
    const r = robotSorun(d[f], robot);
    for (const x of r.sorun) sorun.push(`${f}: ${x}`);
    if (r.n < (ROBOT_EN_AZ[f] ?? 0)) sorun.push(`${f}: rakamlı robot sayısı ${r.n} (en az ${ROBOT_EN_AZ[f]}); kalıp okunamadı`);
  }
  return sorun;
}

test('yeşil: / · /yatirimci · günlüklerdeki robot sayısı kadro envanteriyle birebir', () => {
  assert.deepEqual(robotSayisi(TEMIZ, ENV), []);
});

test('külliyat: robot sayısı kalıbı (eşleşmesi ve eşleşmemesi gerekenler)', () => {
  const R = ENV.sayilar.robot;
  const DUR = ['3 robot', '3 robotu çalıştırıyorum', 'Üç robot sırayla çalışır', 'ÜÇ ROBOT', 'Denetçi üç robotluk kadroda sayılmaz',
    'the three-robot crew', 'Three robots work', 'iki robot', '<b data-sayac>3</b> <span data-i18n="k6">robot</span>',
    `${R + 1} robot`, '1.245 robot'];
  const GECER = ['Üç hizmet hattı sırayla çalışır', "Recla'da bir robotun yaptığı", 'a robot', '6. Robot', 'Robotların hattı',
    '/* Küçük sayı sayılmaz: "0 robot" ya da "1 kurulu sistem" */', `${R} robot`, `<b data-sayac>${R}</b> <span>robot (26 Eyl)</span>`,
    `kadroda ${R} robot, üç hizmet hattı`, 'robots.txt', 'robot-adi', '24 Eyl) robot'];
  for (const x of DUR) assert.ok(robotSorun(x, R).sorun.length > 0, `kaçtı: ${x}`);
  for (const x of GECER) assert.deepEqual(robotSorun(x, R).sorun, [], `yanlış alarm: ${x}`);
});

test('kırmızı: eski hâl (802ccd6: "3 robot", "üç robot", "üç robotluk kadroda sayılmaz") durur', () => {
  const R = ENV.sayilar.robot, d = kopya();
  // (çapa F5 kelime haritasıyla çevrildi: tools/kur/kur_kelime.py:5-9 · donustur)
  // K51 sonrası hâl (landing v6, 27 Eyl): sayaç şeridine "3 robot" girer; misyonun sistem cümlesine eski "3 robotu
  // çalıştırıyorum" geri konur (görünür + TR sözlük). Önceki iğne eski sayfanın sayacına (<b data-sayac>3</b> adım) batıyordu.
  d['index.html'] = d['index.html'].replace(/(<span><span data-i18n="k\d+">)(adı gizli bir iş ortağının tabanı ölçüldü)/, '$13 robot · $2')   // A14 (onarım 2): eski çapa şeritten çıktı
    .replaceAll(/(\d+) sistem Recla'nın kendi içinde kurulu\./g, "$1 sistem Recla'nın kendi içinde kurulu, 3 robotu çalıştırıyorum.");
  d['yatirimci.html'] = d['yatirimci.html'].replaceAll('Yatırımcı sayfası · üç adım', 'Yatırımcı sayfası · üç robot')
    .replaceAll('Recla works in three steps', 'Three robots work in sequence');
  const org = gunlukYolu('organizasyon');
  d[org] = d[org].replaceAll('Denetçi de kadroda adlı robot olarak sayılır', 'Denetçi üç robotluk kadroda sayılmaz');
  const s = robotSayisi(d, ENV);
  // sayaç (görünür) + "3 robotu çalıştırıyorum" (görünür + TR sözlük)
  assert.ok(s.filter((x) => x.startsWith(`index.html: "3 robot" robot sayısı 3, kadro envanteri ${R}`)).length >= 3, s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('yatirimci.html: yazıyla robot sayısı "uc robot"')), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('yatirimci.html: yazıyla robot sayısı "three robot"')), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith(`${org}: yazıyla robot sayısı "uc robot"`)), s.join('\n'));
});

test('kırmızı: envanter yeniden ölçülür (robot +1), sayfalar eski sayıda kalırsa durur', () => {
  const v = JSON.parse(JSON.stringify(ENV));
  v.sayilar.robot += 1;
  const s = robotSayisi(TEMIZ, v);
  // K51: / robot sayısı basmaz; yatırımcı kanıt bölümü basar.
  for (const f of ['yatirimci.html']) assert.ok(s.some((x) => x.startsWith(`${f}: "${ENV.sayilar.robot} robot`)), s.join('\n'));
});

test('kırmızı: robot sayısı sayfadan düşerse (kalıp tutmazsa) kapı sessizce geçmez', () => {
  const R = ENV.sayilar.robot, d = kopya();
  for (const f of ['yatirimci.html']) d[f] = d[f].replaceAll(`${R} robot`, 'robot').replaceAll(`<b data-sayac>${R}</b>`, '<b data-sayac></b>');
  const s = robotSayisi(d, ENV);
  for (const f of ['yatirimci.html']) assert.ok(s.some((x) => x.startsWith(`${f}: rakamlı robot sayısı 0`)), s.join('\n'));
});

// Cevap sayfaları (12 hedef + 11 ek = 23) · /cevaplar · /vaka/recla-geo · ana sayfa SSS 10 · /robots vaka bağlantıları.
//   node --test test/cevap-sayfalari.test.mjs
//
// Neden (25 Eyl 2026, Cevap robotu · GEO Robotu'nun asistan robotu): kullanıcı birebir "aga ölçmek yetmez ordu kursun soksun bizi
// google search ai ve claude chatgpt ve geminiye". Taban (24 Eyl): marka adı geçmeyen 11 soruda Recla Claude, ChatGPT ve
// Perplexity'de 0/11. Sayfalar tools/kur/kur_cevap.py ile basılır; bu dosya basılı çıktıyı üreticiden BAĞIMSIZ ölçer:
//   (1) her sayfa: başlık 50-60 · açıklama 150-160 (TBhS34km) · canonical = site haritası adresi · html lang = og:locale = JSON-LD dili
//   (2) JSON-LD geçerli; Organization (künye) + WebSite + sayfa düğümü + BreadcrumbList; cevap sayfasında FAQPage, ilk sorusu H1,
//       ilk cevabı ilk paragraf ("answer-first"), her soru-cevap görünen metinde; dateModified = site haritası lastmod
//   (3) site haritasında ve llms.txt'de var; iç bağlantılar ölü değil
//   (4) kaynak izi çipleri: kimlikler3.js sözlüğünde + cevap-dayanak.json'da + ham derste (00-DERS.md kimliği taşır, alıntı birebir)
//   (5) hedef sorunun kendi sayfası (geo/kontrol.py kuralı) 12/12 · vaka sayıları ölçüm dosyasıyla (ozet.md) aynı
//   (6) em dash 0 · görünen metinde kişi adı 0 · eski tabir 0 · sonsuz animasyon 0
//   (7) ana sayfa FAQPage 10 soru = görünen akordeon 10 · /robots iki vakaya bağlanır
//   (8) varlık tanımı her sayfada TR + EN ("Recla (recla.app), PCS Yazılımın yapay zekâ ürünü"; koordinatör 25 Eyl), alıntı dışında
//       "Recla.app" yazımı 0 · JSON-LD sayfa konusu (about) adı "Recla" olan düğüm (PR #74 öncesi #kurum, sonrası #marka)
//   (9) vaka ad karışıklığı tablosu: her alıntı motorun marka sorusu ham cevabında birebir, her ad cevapta var; "N motorda karıştı"
//       sayısı tablodan, karıştırmayan tek motor ChatGPT (25 Eyl çürütmesi: özet "dört" diyordu, ham cevaplar beş)
//  (10) koordinatör 25 Eyl ("12 soru hiçbir canlı sayfada yazmıyor"): vakada 12 hedef soru birebir, her biri kendi cevap sayfasına
//       bağlı, yanında altı motorun tabanı (Claude · Gemini · Google yapay zekâ modu · özeti 25 Eyl, ChatGPT · Perplexity 24 Eyl; marka
//       dışı sorularda "anıldı" sayısı ozet.md paylarıyla aynı) · vakada ve dizinde kampüs ve fiyat sözcüğü 0 (soru metni hariç) ·
//       /recla Durum sayfasında "N hedef soru ve ölçüm" satırı /cevaplar'a bağlı (portal "vaka" demez: sızıntı kapısı)
// Ham ders ve ölçüm dosyaları depoda değil (RECLA_OLCUM_KOK ya da ~/Documents/$): yoksa test KIRMIZI olur, sessizce atlamaz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { k22Eski, k22Yeni, k22Dil } from './_ka22.mjs';
const DUGME_TR = 'Ücretsiz teşhisi başlat';   // DKS §AX-düzeltme (13 Eki): sitedeki tek izinli teşhis düğmesi (→ /teshis)
const DUGME_EN = 'Start the free diagnosis';
const DUGME_EN_M = 'Open business profile, start free diagnosis';
// tools/kur/ad_kural.py FIRMA: harf → ad kalıbı (tek kaynak)
const FIRMA = (() => { const r = spawnSync('python3', ['-c', "import sys, json; sys.path.insert(0, 'tools/kur'); import ad_kural as a; print(json.dumps({h: d for d, h in a.FIRMA}))"], { cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), encoding: 'utf8' }); return r.status === 0 ? JSON.parse(r.stdout) : {}; })();   // aynı izinli düğmenin magician çerçevesindeki EN karşılığı   // tools/kur/ka22_metin.py DUGME_EN (aynı tek kaynak)

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const oku = (y) => readFileSync(path.join(KOK, k22Yeni(y)), 'utf8');   // KA22: canlı adresin bugünkü dosyası (kök = magician)
const SITE = 'https://recla.app';

const cozVarlik = (s) => s.replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// Görünen metin: betik ve kaynak izi çipi (kimlik kodu, cümlenin parçası değil) düşer, etiket boşluğa iner.
const parcaMetin = (x) => cozVarlik(x.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/<code class="k"[^>]*>[^<]*<\/code>/g, ' ').replace(/<[^>]+>/g, ' '));
const govde = (h) => parcaMetin(h.split('</head>')[1]);
const bosluksuz = (s) => s.replace(/\s+/g, '');
const katla = (s) => s.replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i').replace(/ş/gi, 's').replace(/ğ/gi, 'g')
  .replace(/ç/gi, 'c').replace(/ö/gi, 'o').replace(/ü/gi, 'u').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function sozlukler(h) {
  const m = h.match(/var TR=(\{[\s\S]*?\}), EN=(\{[\s\S]*?\});/);
  const ic = m ? [JSON.parse(m[1]), JSON.parse(m[2])] : [{}, {}];
  const t = k22Dil(h);   // KA22: magician sayfası tembel sözlük (/_dil/<özet>.js = [TR, EN])
  if (!t.includes('=[')) { assert.ok(m, 'TR/EN sözlüğü yok'); return ic; }
  return JSON.parse(t.slice(t.indexOf('=[') + 1, t.lastIndexOf(']') + 1));   // içerik sözlüğü tembel olandır; satır içi yalnız çerçeve menüsü
}
function ldGraf(h) {
  const bloklar = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.ok(bloklar.length >= 1, 'JSON-LD yok');
  return bloklar.flatMap((b) => b['@graph'] || [b]);
}

const XML = oku('sitemap.xml');
const HARITA = Object.fromEntries([...XML.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const LLMS = oku('llms.txt');
// KA22: canlı cevap sayfaları kökte cevap/<ad>/index.html; eski 23 (old/cevap/<ad>.html) hepsi canlıda kalmalı, ad biçimi <ad>.html korunur
const ESKI_CEVAP = readdirSync(path.join(KOK, 'old/cevap')).filter((f) => f.endsWith('.html')).sort();
const CEVAP = readdirSync(path.join(KOK, 'cevap')).filter((f) => existsSync(path.join(KOK, 'cevap', f, 'index.html'))).map((f) => `${f}.html`).sort();
const SAYFALAR = [
  ...CEVAP.map((f) => ({ rel: `cevap/${f}`, url: `${SITE}/cevap/${f.slice(0, -5)}`, tur: 'cevap' })),
  { rel: 'cevaplar.html', url: `${SITE}/cevaplar`, tur: 'dizin' },
  { rel: 'vaka/recla-geo/index.html', url: `${SITE}/vaka/recla-geo`, tur: 'vaka' },
];
// Hedef sayfa = vakanın 12 soru tablosunun bağlandığı sayfa (ölçülen 12 sorgudan biri). Öz-denetim 2 A3-3 (27 Eyl): yol izindeki
// "Soru N" numarası kalktı (okur o numarayı hiçbir yerde görmüyordu); numara vaka tablosunun satırından okunur.
const HEDEF_NO = Object.fromEntries([...oku('vaka/recla-geo/index.html').split('id="v-soru"')[1].split('</table>')[0]
  .matchAll(/<tr><td[^>]*><span>(\d+)<\/span><\/td><td[^>]*><span><a href="\/cevap\/([^"]+)"/g)].map((m) => [`${m[2]}.html`, m[1]]));
const HEDEF = CEVAP.filter((f) => HEDEF_NO[f]);
const EK = CEVAP.filter((f) => !HEDEF.includes(f));

test('23 cevap sayfası (12 hedef + 11 ek) + dizin + vaka: site haritasında ve llms.txt\'de, dosyası var', () => {
  assert.equal(HEDEF.length, 12, 'hedef cevap sayfası 12 olmalı');
  for (const f of ESKI_CEVAP) assert.ok(CEVAP.includes(f), `${f}: eski cevap sayfası canlıda yok`);
  assert.equal(ESKI_CEVAP.length, 23, 'eski cevap sayfası 23');
  assert.equal(EK.length, CEVAP.length - 12, 'ek cevap = toplam − 12 hedef');   // KA22: 23 eski + 5 yeni (magician) = 28 · #817 ka22_yeni_cevap: 29
  for (const s of SAYFALAR) {
    assert.ok(HARITA[s.url], `${s.url} site haritasında yok`);
    assert.ok(LLMS.includes(`](${s.url})`), `${s.url} llms.txt'de yok`);
  }
  const haritaCevap = Object.keys(HARITA).filter((u) => u.startsWith(`${SITE}/cevap/`));
  assert.equal(haritaCevap.length, CEVAP.length, `site haritasında ${CEVAP.length} cevap adresi`);
  for (const u of haritaCevap) assert.ok(existsSync(path.join(KOK, k22Yeni(`cevap/${u.split('/').pop()}.html`))), `${u} dosyası yok`);
  assert.ok(/## Cevaplar\n/.test(LLMS), "llms.txt '## Cevaplar' bölümü");
});

test('başlık 50-60 · açıklama 150-160 · canonical · dil · robots', () => {
  for (const s of SAYFALAR) {
    const h = oku(s.rel);
    const title = cozVarlik(h.match(/<title>([^<]*)<\/title>/)[1]);
    const desc = cozVarlik(h.match(/<meta name="description" content="([^"]*)"/)[1]);
    assert.ok(title.length >= 50 && title.length <= 60, `${s.rel}: başlık ${title.length}`);
    assert.ok(desc.length >= 150 && desc.length <= 160, `${s.rel}: açıklama ${desc.length}`);
    assert.equal(h.match(/<link rel="canonical" href="([^"]+)"/)[1], s.url, `${s.rel}: canonical`);
    const lang = h.match(/<html lang="(tr|en)"[ >]/)[1];
    assert.equal(h.match(/<meta property="og:locale" content="([^"]+)"/)[1], lang === 'tr' ? 'tr_TR' : 'en_US', `${s.rel}: og:locale`);
    assert.match(h, /<meta name="robots" content="index,follow">/, `${s.rel}: index,follow`);
    assert.equal((h.split('</head>')[1].match(/<h1\b/g) || []).length, 1, `${s.rel}: tek h1`);
    // iki dil: aynı sayfada düğme (data-dil) ya da ikiz sayfaya bağlantı (dil-ikiz, hreflang; öz-denetim 2 A1-3, 27 Eyl)
    for (const d of ['tr', 'en']) assert.ok(h.includes(`data-dil="${d}"`) || new RegExp(`class="dil-ikiz"[^>]*hreflang="${d}"`).test(h), `${s.rel}: ${d} dili yok`);
  }
});

test('JSON-LD geçerli; cevap sayfasında FAQPage = H1 + ilk paragraf + görünen soru-cevap; tarih = site haritası', () => {
  for (const s of SAYFALAR) {
    const h = oku(s.rel);
    const g = ldGraf(h);
    const tip = (t) => g.find((n) => n['@type'] === t);
    const org = tip('Organization');
    assert.ok(org && org.legalName && org.taxID && org.address, `${s.rel}: Organization künyesi`);
    assert.ok(tip('WebSite') && tip('BreadcrumbList'), `${s.rel}: WebSite + BreadcrumbList`);
    const sayfa = tip('WebPage') || tip('CollectionPage');
    assert.ok(sayfa, `${s.rel}: sayfa düğümü`);
    assert.equal(sayfa.url, s.url);
    const lang = h.match(/<html lang="(tr|en)"[ >]/)[1];
    assert.equal(sayfa.inLanguage, lang, `${s.rel}: JSON-LD dili`);
    assert.equal(sayfa.dateModified, HARITA[s.url], `${s.rel}: dateModified = lastmod`);
    if (s.tur !== 'cevap') continue;
    const faq = tip('FAQPage');
    assert.ok(faq && faq.mainEntity.length >= 5, `${s.rel}: FAQPage en az 5 soru`);
    const h1 = parcaMetin(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[0]).replace(/\s+/g, ' ').trim();   // KA22: H1 içi satır etiketi (code.m-kod) çift boşluk bırakmasın
    assert.equal(faq.mainEntity[0].name, h1, `${s.rel}: FAQPage ilk sorusu H1`);
    const ilk = parcaMetin(h.match(/<p class="kisa"[^>]*>([\s\S]*?)<\/p>/)[0]);
    assert.equal(bosluksuz(ilk), bosluksuz(faq.mainEntity[0].acceptedAnswer.text),
      `${s.rel}: ilk paragraf soruyu cevaplamıyor (answer-first)`);
    const gor = bosluksuz(govde(h));
    for (const q of faq.mainEntity) {
      assert.ok(gor.includes(bosluksuz(q.name)), `${s.rel}: soru görünmüyor: ${q.name.slice(0, 50)}`);
      assert.ok(gor.includes(bosluksuz(q.acceptedAnswer.text)), `${s.rel}: cevap görünmüyor: ${q.acceptedAnswer.text.slice(0, 50)}`);
    }
  }
});

function dosyaVar(y) {
  const t = y.replace(/^\/+|\/+$/g, '');
  if (t === '') return true;
  return [`${t}.html`, `${t}/index.html`, t].some((a) => existsSync(path.join(KOK, a)));
}

test('iç bağlantılar ölü değil (görünen HTML + öbür dilin sözlüğü)', () => {
  for (const s of SAYFALAR) {
    const h = oku(s.rel);
    const [tr, en] = sozlukler(h);
    const kaynak = h.split('</head>')[1].replace(/<script\b[\s\S]*?<\/script>/g, ' ') + Object.values(tr).join(' ') + Object.values(en).join(' ');
    for (const m of kaynak.matchAll(/href="(\/[^"#?]*)/g)) assert.ok(dosyaVar(m[1]), `${s.rel}: ölü bağlantı ${m[1]}`);
  }
});

// Kaynak izi → ham ders (18-DERS-KAYNAKLARI §1): klasör $/Masters/<kampüs>/... altında, 00-DERS.md kimliği taşır, alıntı birebir.
const DAYANAK = JSON.parse(oku('tools/kur/cevap-dayanak.json')).kimlikler;
const KIM = JSON.parse(oku('tools/kur/kimlikler3.js').match(/window\.RC_KIMLIK = (\{[\s\S]*?\});\n/)[1]);
const katlaA = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();

// Öz-denetim 26 Eyl 171725 bulgu 6: 8 cevap sayfasına hiçbir kardeş cevap sayfasından bağlantı gelmiyordu.
test('her cevap sayfasına en az bir kardeş cevap sayfasından bağlantı gelir', () => {
  const gelen = Object.fromEntries(CEVAP.map((f) => [f.slice(0, -5), 0]));
  for (const f of CEVAP) {
    for (const h of new Set([...oku(`cevap/${f}`).matchAll(/href="\/cevap\/([^"#]+)"/g)].map((m) => m[1]))) {
      if (h in gelen && h !== f.slice(0, -5)) gelen[h] += 1;
    }
  }
  // KB9 (C3) kapandı, 21 Kas 2026 · recla-bilinc#797: üç sayfa ka22_seo «İlgili cevaplar» kümesiyle kardeşten bağ alıyor; muafiyet yok
  assert.deepEqual(Object.keys(gelen).filter((k) => gelen[k] === 0), []);
});

test('kaynak izi çipleri sözlükte, dayanakta ve ham derste var', () => {
  const masters = path.join(OLCUM_KOK, 'Masters');
  assert.ok(existsSync(masters), `ham ders kökü yok: ${masters} (RECLA_OLCUM_KOK)`);
  const kullanilan = new Set();
  for (const s of SAYFALAR) {
    for (const m of oku(s.rel).split('</head>')[1].matchAll(/<code class="k"[^>]*>([^<]+)<\/code>/g)) kullanilan.add(m[1]);
  }
  assert.ok(kullanilan.size >= 10, 'çip sayısı');
  let alinti = 0;
  // Klasör tek çözücüden (tools/kur/ders_cozucu.py): canlı yol, yoksa 00-SITEDEN-KALKAN; iki aday ya da hiç yok = hata.
  const ids = [...kullanilan].filter((id) => DAYANAK[id]);
  const cz = spawnSync('python3', [path.join(KOK, 'tools/kur/ders_cozucu.py'), 'toplu'], {
    input: JSON.stringify(ids.map((id) => ({ kimlik: DAYANAK[id].tam_kimlik, klasor: DAYANAK[id].klasor }))),
    encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: OLCUM_KOK } });
  assert.equal(cz.status, 0, cz.stderr);
  const COZ = Object.fromEntries(JSON.parse(cz.stdout).map((r, i) => [ids[i], r]));
  for (const id of kullanilan) {
    assert.ok(KIM[id], `${id}: kimlikler3.js sözlüğünde yok`);
    const e = DAYANAK[id];
    assert.ok(e, `${id}: cevap-dayanak.json'da yok`);
    assert.ok(!('/' + e.klasor).includes('/_'), `${id}: '_' ile başlayan kopya klasör`);
    assert.ok(COZ[id].yol, `${id}: ${COZ[id].hata}`);
    const d = COZ[id].yol;
    assert.ok(readFileSync(path.join(d, '00-DERS.md'), 'utf8').includes(e.tam_kimlik), `${id}: 00-DERS.md kimliği taşımıyor`);
    for (const a of e.alinti) {
      const t = readFileSync(path.join(d, a.dosya), 'utf8');
      const hedef = katlaA(a.metin);
      const var_ = a.dosya.endsWith('.jsonl')
        ? t.split('\n').some((l) => l.trim() && katlaA(JSON.parse(l).metin || '').includes(hedef))
        : katlaA(t).includes(hedef);
      assert.ok(var_, `${id}: "${a.metin}" ${a.dosya}'de birebir yok`);
      alinti += 1;
    }
  }
  assert.ok(alinti >= 30, `doğrulanan alıntı ${alinti}`);
});

// geo/kontrol.py sorgu_kapsama(): çekirdek = 3+ harfli, durak olmayan sözcüklerin ilk 5 harfi; kimlik = adresin son parçası + başlığın ilk
// '|' ya da ':' öncesi; hepsi kimlikte geçmeli. Sorgu metni vaka sayfasının 12 soru tablosundan (ölçülen sorgu, birebir).
const DURAK = new Set(['ve', 'ile', 'icin', 'veren', 'hizmeti', 'hizmet', 'hizmetleri', 'sirketler', 'sirketleri', 'firmalar',
  'firmalari', 'en', 'iyi', 'nedir', 'nasil', 'bir', 'the', 'of', 'for']);
test('hedef sorunun kendi sayfası 12/12 (geo/kontrol.py kuralı) · sorgular ölçülen sorgularla birebir', () => {
  const vaka = oku('vaka/recla-geo/index.html');
  const tablo = vaka.split('id="v-soru"')[1].split('</table>')[0];
  const sorgu = {};
  const sayfa = {};
  for (const m of tablo.matchAll(/<tr><td[^>]*><span>(\d+)<\/span><\/td><td[^>]*><span><a href="\/cevap\/([^"]+)" lang="(tr|en)">([^<]+)<\/a>/g)) {
    sorgu[m[1]] = cozVarlik(m[4]);
    sayfa[m[1]] = m[2];
  }
  assert.equal(Object.keys(sorgu).length, 12, 'vaka tablosunda 12 sorgu, her biri cevap sayfasına bağlı');
  const olcum = path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/sorgular.txt');
  assert.ok(existsSync(olcum), `ölçüm dosyası yok: ${olcum}`);
  assert.deepEqual(Object.values(sorgu), readFileSync(olcum, 'utf8').trim().split('\n'), 'sorgular ölçülen sorgularla birebir');
  let kendi = 0;
  for (const f of HEDEF) {
    const h = oku(`cevap/${f}`);
    const no = HEDEF_NO[f];
    const title = cozVarlik(h.match(/<title>([^<]*)<\/title>/)[1]);
    const cek = [...katla(sorgu[no]).matchAll(/[a-z0-9]+/g)].map((m) => m[0]).filter((w) => w.length >= 3 && !DURAK.has(w)).map((w) => w.slice(0, 5));
    const kim = katla(f.slice(0, -5).replace(/-/g, ' ') + ' ' + title.split(/[|:]/)[0]);
    const eksik = cek.filter((c) => !kim.includes(c));
    assert.deepEqual(eksik, [], `${f}: soru ${no} çekirdeği eksik`);
    assert.equal(sayfa[no], f.slice(0, -5), `vaka tablosunda soru ${no} başka sayfaya bağlı`);
    kendi += 1;
  }
  assert.equal(kendi, 12);
  const bagli = new Set(Object.values(sayfa));
  for (const f of EK) assert.ok(!bagli.has(f.slice(0, -5)), `${f}: ek sayfa vakanın 12 soru tablosunda olmamalı`);
});

// Ek sayfalar (99-URETICI-FISI m.1 · m.4 · m.12 · 98 m.2-m.3 · ders kararı K9)
test('ek sayfalar: dış bağlantı https + yeni sekme + noopener · ham "](" 0 · avukat/6563 0 · başka marka ayrıştırması 0', () => {
  for (const f of CEVAP) {
    const h = oku(`cevap/${f}`);
    const [TR, EN] = sozlukler(h);
    const html = [h.split('</head>')[1], ...Object.values(TR), ...Object.values(EN)].join('\n');
    for (const m of html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>/g)) {
      if (m[1].startsWith(SITE) || /class="r-sosyal"/.test(m[0])) continue;   // KA22: ortak çerçevenin sosyal kimlik bağları (rel="me") içerik değil
      assert.ok(m[1].startsWith('https://'), `${f}: dış bağlantı https değil: ${m[1]}`);
      assert.ok(/target="_blank"/.test(m[0]) && /rel="noopener"/.test(m[0]), `${f}: dış bağlantı yeni sekme + noopener değil: ${m[0]}`);
    }
    const metin = govde(h) + ' ' + [...Object.values(TR), ...Object.values(EN)].map((v) => parcaMetin(String(v))).join(' ');
    assert.ok(!metin.includes(']('), `${f}: görünen metinde ham bağlantı işareti`);
    if (EK.includes(f)) assert.ok(!/avukat|lawyer|attorney|6563/i.test(metin), `${f}: avukat/6563 cümlesi basılmaz`);
    // K9: başka markanın adını anan "X değildir / bağı yok" cümlesi yok (ders kapsamıyor)
    assert.ok(!/(Rekla\.?ai|Reclaim\.ai|recla\.org)[^.]{0,40}(bağı yok|değil|aynı mı)|no connection to|not (?:Rekla|Reclaim)|same as (?:Rekla|Reclaim)/i.test(metin),
      `${f}: başka marka adını anan ayrıştırıcı cümle (K9)`);
  }
});

test('görünürlük sayfalarında GEO düğmesi (öbürlerinde yok) · 107 kod bloğu robots.txt ile birebir', () => {
  const geo = 'Yapay zekâ görünürlüğü teşhisini iste';
  let say = 0;
  for (const f of CEVAP) {
    const h = oku(`cevap/${f}`);
    const [TR] = sozlukler(h);
    const gorunurluk = TR.c4 === 'Yapay zekâ görünürlüğü';
    // C5 (tek prototip onarım 2 · METIN §8 C5): İngilizce form yok → EN sayfada düğme forma değil e-postaya gider, metni «Contact us in English: …»
    const en = /^<!doctype html>\s*<html lang="en"/i.test(h) || h.slice(0, 400).includes('<html lang="en"');
    if (en) assert.ok(/<a class="pill" href="mailto:hello@recla\.app"><span data-i18n="c\d+">Contact us in English: hello@recla\.app<\/span><\/a>/.test(h)
      && !/href="\/#teshis-formu"/.test(h), `${f}: EN düğmesi Türkçe forma gidiyor`);
    // C10 (tek prototip onarım 2 · METIN-SONUC §6.2 E5 "aynı form, tek ad"): iki ayrı ad ("görünürlüğü teşhisini iste" · "alıcı kaçağı
    //   teşhisini al") kalktı; düğme E5'in dar biçimi «Teşhis al» (tam biçim "ücretsiz" taşır, kamusal sayfa kapısı onu 0 ister).
    //   C9: Recla'nın yapmadığı işi soran sayfada düğme yok. Görünürlük içeriği teşhisin içinde (C11 cümlesi).
    assert.ok(!Object.values(TR).includes(geo) && !h.includes('alıcı kaçağı teşhisini al'), `${f}: eski teşhis düğmesi adı`);
    const pill = h.match(/<a class="pill" href="\/#teshis-formu">(?:<span[^>]*>)?([^<]*)/);
    if (pill) assert.equal(pill[1], 'Teşhis al', `${f}: teşhis düğmesinin adı tek değil`);
    say += gorunurluk ? 1 : 0;
  }
  assert.equal(say, 7, 'görünürlük ekseni 7 sayfa (hedef 2 · 7 · 12 + ek 105 · 106 · 107 · 112)');
  const h = oku('cevap/llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo.html');
  const kod = [...h.matchAll(/<pre class="kod"[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => cozVarlik(m[1].replace(/<[^>]+>/g, '')));
  const robots = oku('robots.txt').split('\n').filter((l) => !/^# (recla\.app|Kök|robots\.txt taramayı|İndekslenmeyecek|ve burada)/.test(l)).join('\n').trim();
  assert.ok(kod.some((k) => k.trim() === robots), '107: robots.txt kod bloğu sitenin dosyasıyla birebir değil');
});

test('vaka sayıları ölçüm dosyasıyla aynı (ozet.md birebir)', () => {
  const ozet = readFileSync(path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/ozet.md'), 'utf8');
  const m = ozet.match(/marka dışı (\d+) sorguda: \*\*Claude (\d+\/\d+) · ChatGPT (\d+\/\d+) · Perplexity (\d+\/\d+)\*\*/);
  assert.ok(m, 'ozet.md marka dışı cümlesi');
  const vaka = govde(oku('vaka/recla-geo/index.html'));
  assert.ok(vaka.includes(`marka dışı ${m[1]} soruda: Claude ${m[2]} · ChatGPT ${m[3]} · Perplexity ${m[4]}`), 'vaka tablosu ozet.md ile aynı değil');
  const toplam = ozet.split('## Toplam')[1];
  for (const [ad, sayi] of [['Claude', '514'], ['ChatGPT', '339'], ['Perplexity', '210']]) {
    assert.ok(new RegExp(`\\| ${ad} ·[^\\n]*\\| ${sayi} \\|`).test(toplam), `ozet.md ${ad} tekil adres ${sayi}`);
  }
  const llm = govde(oku('cevap/what-is-an-llm-and-how-do-chatgpt-and-claude-decide-which-companies-to-recommend.html'));
  assert.ok(llm.includes('Claude 514, ChatGPT 339, Perplexity 210'), 'LLM sayfasındaki adres sayıları ozet.md ile aynı');
  assert.ok(vaka.includes('Kurulmadı'), "vaka: kurulmamış robot 'kurulmadı' der");
  // 4. ölçüm (Ölçüm robotu, 25 Eyl: Gemini + Google): vaka ve GEO fiyat sayfası aynı sayıları söyler
  const ozet4 = readFileSync(path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260925-2019-olcum-robotu-recla-4motor/ozet.md'), 'utf8');
  const m4 = ozet4.match(/\*\*Marka dışı (\d+) sorguda \(S1–S10, S12\) Recla: Claude (\d+\/\d+) · Gemini (\d+\/\d+) · Google AI Mode (\d+\/\d+) · Google AI Overview (\d+\/\d+)\*\*/);
  assert.ok(m4, '4. ölçüm ozet.md marka dışı cümlesi');
  assert.ok(vaka.includes(`marka dışı ${m4[1]} soruda: Claude ${m4[2]} · Gemini ${m4[3]} · Google yapay zekâ modu ${m4[4]} · Google yapay zekâ özeti ${m4[5]}`),
    'vaka 4. ölçüm satırı ozet.md ile aynı değil');
  const geo = parcaMetin(Object.values(sozlukler(oku('cevap/best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost.html'))[1]).join(' '));
  assert.ok(geo.includes(`Recla scored ${m4[3]} on Gemini, ${m4[4]} on Google's AI Mode and ${m4[5]} on its AI Overviews`),
    'GEO sayfasının Gemini/Google sayıları ozet.md ile aynı değil');
});

test('varlık tanımı her sayfada (TR + EN) · alıntı dışında "Recla.app" 0 · JSON-LD about → Recla', () => {
  for (const s of SAYFALAR) {
    const h = oku(s.rel);
    const [tr, en] = sozlukler(h);
    const alintisiz = h.replace(/<q\b[^>]*>[\s\S]*?<\/q>/g, ' ');
    const metin = govde(alintisiz) + ' ' + parcaMetin(Object.values(tr).join(' ')) + ' ' + parcaMetin(Object.values(en).join(' '));
    // sayfanın sunduğu her dilde (ikiz sayfa öbür dili ikizinde sunar, sözlüğü boş)
    const dil = h.match(/<html lang="(tr|en)"[ >]/)[1];
    if (dil === 'tr' || Object.keys(tr).length) assert.ok(metin.includes("Recla (recla.app), PCS Yazılımın yapay zekâ ürünü"), `${s.rel}: TR varlık tanımı`);
    if (dil === 'en' || Object.keys(en).length) assert.ok(metin.includes('Recla (recla.app), an AI product of PCS Yazılım'), `${s.rel}: EN varlık tanımı`);
    assert.ok(!metin.includes('Recla.app'), `${s.rel}: alan adı alıntı dışında "Recla.app" yazılmış (tutarlı yazım: recla.app)`);
    const g = ldGraf(h);
    const dugum = [];
    const gez = (n) => { if (n && typeof n === 'object') { if (n['@id'] && n.name) dugum.push(n); Object.values(n).forEach(gez); } };
    g.forEach(gez);
    const sayfa = g.find((n) => n['@type'] === 'WebPage' || n['@type'] === 'CollectionPage');
    const konu = dugum.find((n) => n['@id'] === sayfa.about['@id']);
    assert.ok(konu && konu.name === 'Recla' && ['Organization', 'Brand'].includes(konu['@type']),
      `${s.rel}: JSON-LD about Recla varlığına (Organization ya da Brand) varmıyor (${sayfa.about['@id']})`);
  }
});

test('vaka ad karışıklığı tablosu ham cevaplarla aynı · sayı tablodan · karıştırmayan tek motor ChatGPT', () => {
  const vaka = oku('vaka/recla-geo/index.html');
  const kayit = path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit');
  const o3 = JSON.parse(readFileSync(path.join(kayit, '20260924-0515-geo-recla-12sorgu/olcum.json'), 'utf8')).sonuclar;
  const o4 = JSON.parse(readFileSync(path.join(kayit, '20260925-2019-olcum-robotu-recla-4motor/olcum.json'), 'utf8')).sonuclar;
  const soruTablo = vaka.split('id="v-soru"')[1].split('</table>')[0];
  const marka = [...soruTablo.matchAll(/<tr><td[^>]*><span>(\d+)<\/span><\/td><td[^>]*><span><a href="\/cevap\/[^"]+" lang="(?:tr|en)">([^<]+)<\/a>/g)]
    .filter((m) => /recla/i.test(m[2])).map((m) => Number(m[1]));
  assert.equal(marka.length, 1, 'marka sorusu tek');
  const px = readFileSync(path.join(kayit, `20260924-0515-geo-recla-12sorgu/perplexity-ham/q${marka[0]}.txt`), 'utf8')
    .split('=== CEVAP ===\n')[1].split('=== KAYNAKLAR')[0];
  const motorAd = { Claude: 'claude', ChatGPT: 'chatgpt', Gemini: 'gemini-web', 'Google yapay zekâ modu': 'google-aimode', 'Google yapay zekâ özeti': 'google-aio' };
  const ham = (gun, motor) => {
    if (motor === 'Perplexity') return px;
    const r = (gun.startsWith('24') ? o3 : o4).filter((x) => x.no === marka[0] && x.motor === motorAd[motor]);
    assert.equal(r.length, 1, `${gun} ${motor}: ham cevap`);
    return r[0].cevap;
  };
  const duz = (s) => s.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  const tablo = vaka.split('aria-labelledby="v-ad"')[1].split('</table>')[0].split('<tbody>')[1];
  const satir = [...tablo.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]));
  assert.equal(satir.length, 7, 'altı motorun marka sorusu cevapları (Claude iki gün): 7 satır');
  const karisan = new Set(); const karismayan = new Set();
  for (const [m, g, q, a] of satir) {
    const motor = parcaMetin(m).trim(); const gun = parcaMetin(g).trim();
    const alinti = cozVarlik(q.match(/<q lang="(?:tr|en)">([\s\S]*?)<\/q>/)[1]);
    const cevap = duz(ham(gun, motor));
    // görünür ad kuralı: alıntıdaki "Firma X"/"Firm X" ham cevapta gerçek addır (ad_kural.FIRMA); geri kalan birebir
    const kalip = new RegExp(duz(alinti).split(/(Firma? [A-Z])(?![\w])/).map((p, i) => (i % 2 ? `(?:${FIRMA[p.slice(-1)] || p})` : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join(''), 'i');
    assert.ok(kalip.test(cevap), `${motor} ${gun}: alıntı ham cevapta birebir yok: ${alinti.slice(0, 50)}`);
    const adlar = parcaMetin(a).replace(/\([^)]*\)\s*$/, '').trim();
    if (adlar.startsWith('yok')) {
      assert.ok(!/reclaim|rekla|reclaw/i.test(cevap), `${motor}: "yok" denmiş ama cevapta başka ad var`);
      karismayan.add(motor);
    } else {
      for (const ad0 of adlar.split(' · ')) {
        const ad = ad0.replace(/\s*\(adı Recla'ya benzer\)\s*$/, '').trim();
        const harf = ad.match(/^Firma? ([A-Z])$/);   // görünür ad kuralı (9 Eki, tools/kur/ad_kural.py FIRMA): rakip adı harfle; ham cevapta gerçek ad aranır
        if (harf) assert.ok(FIRMA[harf[1]] && new RegExp(FIRMA[harf[1]], 'i').test(cevap), `${motor} ${gun}: ${ad0} (${FIRMA[harf[1]]}) cevapta yok`);
        else assert.ok(katla(cevap).includes(katla(ad)), `${motor} ${gun}: ${ad0} cevapta yok`);
      }
      karisan.add(motor);
    }
  }
  assert.deepEqual([...karismayan], ['ChatGPT'], 'karıştırmayan tek motor ChatGPT');
  const SAYI_TR = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'];
  const k = govde(vaka).match(/Marka sorusunda ad (\S+) motorda başka adlarla karıştı; karıştırmayan tek motor ChatGPT/);
  assert.ok(k, 'vaka "Kısacası" ad karışıklığı cümlesi');
  assert.equal(k[1], SAYI_TR[karisan.size], `karıştıran motor sayısı tablodan ${karisan.size}, metinde "${k[1]}"`);
});

test('vaka: 12 soru × altı motor; marka dışı sorularda "anıldı" sayısı ozet.md paylarıyla aynı; tarih sütun başlığında', () => {
  const vaka = oku('vaka/recla-geo/index.html');
  const tablo = vaka.split('id="v-soru"')[1].split('</table>')[0];
  const bas = [...tablo.matchAll(/<th scope="col">([\s\S]*?)<\/th>/g)].map((m) => parcaMetin(m[1]).trim());
  const beklenen = ['Claude · 25 Eylül', 'Gemini · 25 Eylül', 'Google yapay zekâ modu · 25 Eylül', 'Google yapay zekâ özeti · 25 Eylül',
    'ChatGPT · 24 Eylül', 'Perplexity · 24 Eylül'];
  assert.deepEqual(bas.slice(2), beklenen, 'altı motor ve ölçüm günü');
  const ozet3 = readFileSync(path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/ozet.md'), 'utf8');
  const ozet4 = readFileSync(path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260925-2019-olcum-robotu-recla-4motor/ozet.md'), 'utf8');
  const m3 = ozet3.match(/marka dışı (\d+) sorguda: \*\*Claude (\d+)\/\d+ · ChatGPT (\d+)\/\d+ · Perplexity (\d+)\/\d+\*\*/);
  const m4 = ozet4.match(/\*\*Marka dışı (\d+) sorguda \(S1–S10, S12\) Recla: Claude (\d+)\/\d+ · Gemini (\d+)\/\d+ · Google AI Mode (\d+)\/\d+ · Google AI Overview (\d+)\/\d+\*\*/);
  assert.ok(m3 && m4, 'ozet.md marka dışı cümleleri');
  const pay = [m4[2], m4[3], m4[4], m4[5], m3[3], m3[4]].map(Number);
  const satir = [...tablo.split('<tbody>')[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]));
  assert.equal(satir.length, 12, '12 satır');
  const disi = satir.filter((s) => !/recla/i.test(parcaMetin(s[1])));
  assert.equal(disi.length, Number(m4[1]), 'marka dışı soru sayısı');
  for (let j = 0; j < 6; j += 1) {
    const anildi = disi.filter((s) => parcaMetin(s[2 + j]).trim().startsWith('anıldı')).length;
    assert.equal(anildi, pay[j], `${beklenen[j]}: marka dışı sorularda anılma ${anildi}, ozet.md ${pay[j]}`);
  }
});

test('kamusal: vakada ve dizinde kampüs ve fiyat sözcüğü 0 (soru metni hariç) · /recla Durum satırı /cevaplar\'a bağlı', () => {
  const yasak = /(?<![0-9a-zçğıöşüâîû])(kamp[üu]s\S*|campus\S*|fiyat\S*|ücret\S*|dolar\S*|maliyet\S*|bütçe\S*|abonelik\S*|price\S*|pricing|costs?|fees?|free|paid|budgets?|subscriptions?|usd|tl)(?![0-9a-zçğıöşüâîû])|[$₺€]/i;
  for (const rel of ['vaka/recla-geo/index.html', 'cevaplar.html']) {
    // soru metni (bağlantı yazısı) muaf · Claude 100 soru tablosu da muaf: hücreleri ölçülen sorgu ve cevaptaki firma adı (veri);
    // tablonun kayıtla birebir olduğu ayrı testte ('vaka: Claude 100 soru') sınanır
    const h = oku(rel).split(DUGME_TR).join(' ').split(DUGME_EN_M).join(' ').replace(/<a href="\/cevap\/[^"]+"[^>]*>[\s\S]*?<\/a>/g, ' ')   // DKS §Y: izinli düğme metni
      .replace(/<table class="vaka-tablo genis" aria-labelledby="claude-100">[\s\S]*?<\/table>/, ' ');
    const [tr0, en0] = sozlukler(h);
    const izinsiz = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => ![DUGME_TR, DUGME_EN, DUGME_EN_M].includes(v)));
    const [tr, en] = [izinsiz(tr0), izinsiz(en0)];
    const bas = [...h.split('</head>')[0].matchAll(/<title>([^<]*)<\/title>|<meta name="description" content="([^"]*)"/g)].map((m) => m[1] || m[2]).join(' ');
    const metin = govde(h) + ' ' + parcaMetin(Object.values(tr).join(' ')) + ' ' + parcaMetin(Object.values(en).join(' ')) + ' ' + cozVarlik(bas);
    const b = metin.match(yasak);
    assert.ok(!b, `${rel}: kamusal sayfada "${b && b[0]}"`);
  }
  const r = oku('recla/index.html');
  const s = r.match(/<p class="m-not"[^>]*>(\d+) hedef soru ve ölçüm: <a class="m-yenile" href="\/cevaplar">\/cevaplar<\/a><\/p>/);
  assert.ok(s, '/recla Durum sayfasında hedef soru satırı');
  const sorgular = readFileSync(path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/sorgular.txt'), 'utf8').trim().split('\n');
  assert.equal(Number(s[1]), sorgular.length, '/recla satırındaki soru sayısı ölçülen sorgu sayısıyla aynı');
  assert.ok(!/href="\/vaka\//.test(r), '/recla vaka yoluna bağlanmaz (portal sızıntı kapısı)');
});

// Öz-denetim 26 Eyl 171725 E3: 112 ve /cevaplar Claude'a sorulan 100 soruyu anıyordu, ölçüm nesnesi yayımlı değildi. Vakadaki tablo
// ölçüm kaydıyla (olcum.json) satır satır aynı olmalı; ölçümü anan sayfa tabloya bağlanmalı.
test('vaka: Claude 100 soru tablosu ölçüm kaydıyla birebir · 112 ve /cevaplar tabloya bağlı', () => {
  const kayit = path.join(OLCUM_KOK, 'Robotlar/kurulum/kayit/20260926-0052-olcum-robotu-recla-4motor/olcum.json');
  assert.ok(existsSync(kayit), `ölçüm kaydı yok: ${kayit}`);
  const o = JSON.parse(readFileSync(kayit, 'utf8'));
  const h = oku('vaka/recla-geo/index.html');
  const tablo = h.match(/<table class="vaka-tablo genis" aria-labelledby="claude-100">([\s\S]*?)<\/table>/);
  assert.ok(tablo && /<h2 id="claude-100">/.test(h), 'vakada Claude 100 soru bölümü yok');
  const satir = [...tablo[1].split('<tbody>')[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*><span>([\s\S]*?)<\/span><\/td>/g)].map((x) => parcaMetin(x[1]).replace(/\s+/g, ' ').trim()));   // KA22: code.m-kod çift boşluk bırakmasın
  assert.equal(satir.length, o.sonuclar.length);
  const evet = (b) => (b ? 'evet' : 'hayır');
  for (const r of o.sonuclar) {
    const s = satir[r.no - 1];
    // #779 sözlük göçü vaka/recla-geo tablosunda Robot/robot → Probot/probot yaptı; Eylül olcum.json kaydı dondurulmuş durur
    const beklenenSorgu = r.sorgu.replace(/\b([Rr])obot/g, (_, h) => (h === 'R' ? 'Probot' : 'probot'));
    assert.deepEqual([s[0], s[1], s[2].split(/\s+·\s+/)[0], s[3]], [String(r.no), beklenenSorgu, evet(r.anildi_cevapta), evet(r.anildi_kaynakta)], `satır ${r.no}`);
    // öz-denetim 225517 E1-yeni: markalı "evet" şerhsiz basılmaz; şerh Claude'un ham cevabındaki kendi cümlesi (birebir önek)
    if (/recla/i.test(r.sorgu) && r.anildi_cevapta) {
      const q = s[2].split(/\s+·\s+/).slice(1).join(' · ').trim().replace(/…$/, '');
      assert.ok(q.length > 20 && r.cevap.replace(/\*\*/g, '').includes(q), `satır ${r.no}: markalı "evet" ham cevaptan alıntısız`);
    }
    assert.equal(s[4], r.firmalar.length ? `${r.firmalar.length} firma` : 'firma yok', `satır ${r.no} firmalar`);   // görünür ad kuralı (ad_kural._firma_hucre): adsız sayı
  }
  for (const rel of ['cevap/geo-araclari-ve-hizmetleri-karsilastirma.html', 'cevaplar.html']) {
    assert.ok(oku(rel).includes('href="/vaka/recla-geo#claude-100"'), `${rel}: ölçüm tablosuna bağlantı yok`);
  }
});

test('em dash 0 · görünen metinde kişi adı 0 · eski tabir 0 · sonsuz animasyon 0', () => {
  const eski = /(?<![a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ])(?:[Dd][Ee][Rr][Ss]|[Pp]rofesör)|\blessons?\b|\bprofessor/;
  for (const s of SAYFALAR) {
    const h = oku(s.rel);
    assert.ok(!h.includes('—') && !h.includes('&mdash;'), `${s.rel}: em dash`);
    const kurucu = ldGraf(h).find((n) => n['@type'] === 'Organization').founder.name;
    const [tr, en] = sozlukler(h);
    const metin = govde(h) + ' ' + Object.values(tr).join(' ') + ' ' + Object.values(en).join(' ');
    // C19 (METIN-SONUC §3.3 · Bilinc/recla/OLGULAR.md:8 kullanıcı 22 Eyl "kurucu adı kalsın"): "kim kurdu" sorusunun sayfası kurucunun adını söyler
    if (s.rel !== 'cevap/recla-nedir-kim-kurdu-nasil-calisir.html') assert.ok(!katla(metin).includes(katla(kurucu)), `${s.rel}: görünen metinde kişi adı`);
    assert.ok(!eski.test(metin.replace(/<[^>]+>/g, ' ')), `${s.rel}: eski tabir`);
    for (const st of h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) assert.ok(!/infinite/.test(st[1]), `${s.rel}: sonsuz animasyon`);
  }
});

// Öz-denetim 26 Eyl 171725 E1: "The CIA Method" gömülü baloncuk sözlüğünde 24 sayfada kapının dışındaydı. Liste elle kopyalanmaz:
// kur_insider.YASAK_AD ∪ kimlik_ekle.YASAK kaynak dosyadan okunur; tarama dosyanın TAMAMI (sözlük, JSON-LD, meta dahil).
test('kaynağın özel adı basılı dosyanın tamamında 0 (kur_insider.YASAK_AD ∪ kimlik_ekle.YASAK)', () => {
  const desen = (dosya, ad) => {
    const m = oku(`tools/kur/${dosya}`).match(new RegExp(`^${ad} = re\\.compile\\(r"(.*?)"(?:, re\\.I)?\\)`, 'm'));
    assert.ok(m, `${dosya}: ${ad} bulunamadı`);
    return new RegExp(m[1].replace(/^\(\?i\)/, ''), 'i');
  };
  const listeler = [desen('kur_insider.py', 'YASAK_AD'), desen('kimlik_ekle.py', 'YASAK')];
  assert.ok(listeler[0].test('The CIA Method') && listeler[0].test('bulmaca') && !listeler[0].test('Recla'), 'desen okunamadı');
  for (const s of SAYFALAR) {
    const h = oku(s.rel);
    for (const rx of listeler) {
      const m = h.match(rx);
      assert.ok(!m, `${s.rel}: kaynağın özel adı ${m && JSON.stringify(m[0])}`);
    }
  }
});

test('ana sayfa: FAQPage 18 soru = görünen akordeon; cevap sayfalarına ve vakaya bağlantı · /robots iki vakaya bağlanır', () => {
  const h = oku('index.html');
  const hs = oku('sss/index.html');   // KA22 (plan :3514 h2-ii): ana sayfanın SSS'i /sss gerçek sayfasında (FAQPage + görünür akordeon)
  const faq = ldGraf(hs).find((n) => n['@type'] === 'FAQPage');
  assert.equal(faq.mainEntity.length, 18, 'FAQPage 18 soru (#746 · #779)');
  assert.equal((hs.match(/<details\b/g) || []).length >= 18, true, 'görünen akordeon 18');
  const gor = bosluksuz(govde(hs));
  for (const q of faq.mainEntity) assert.ok(gor.includes(bosluksuz(q.name)) && gor.includes(bosluksuz(q.acceptedAnswer.text)), `SSS görünmüyor: ${q.name}`);
  assert.ok(faq.mainEntity.some((q) => q.name === 'Yaptığınız işin kanıtı nerede?'));
  const bag = [];   // KA22 · DKS §AN3 KB8 (C1 · C2): bağ cümleleri magician yerleşimi ister → kurucu bekliyor
  for (const y of ['/cevaplar', '/vaka/recla-geo', '/robots/hareket']) if (!h.includes(`href="${y}"`)) bag.push(`ana sayfa → ${y}`);
  const r = oku('robots/index.html');
  for (const y of ['/vaka/recla-geo', '/vaka/danismanlik-gorunurluk']) if (!r.includes(`href="${y}"`)) bag.push(`/robots → ${y}`);
  assert.deepEqual(kurucuAyikla('KB8', bag), []);
});

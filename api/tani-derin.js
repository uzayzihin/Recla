'use strict';
// =============================================================================
// /api/tani-derin — 15 saniyelik teşhisten SONRA arkada koşan derin ölçüm (Vercel serverless, aynı köken).
// İş kaydı: uzayzihin/recla-bilinc#833 (Final Liste System, Search kanalı; plan sınıfı «ardından» ve «sonradan»).
//
// Altı kol (hiz, alici, anilma, yerel, baslik, youtube), ziyaretçinin girdiği site için:
//   hiz     PageSpeed Insights mobil, TEK koşu (ücretsiz anahtar). Ortanca yalnız 3 bağımsız koşuda yazılır
//           (Robotlar/olcum/motor/isletme-analiz/MOTOR.md tuzak satırı «3'ten az bağımsız hız koşusu»; aynı
//           fetchTime tek sayılır; koşular arası ≥ 70 sn, PSI önbelleği). Ek koşu: POST {adim:'hiz_ek', is}.
//   alici   Google arama önerisi (ücretsiz): hizmet sözlüğü, kalıplar, ağırlıklar ve satın alma niyeti kuralı iş 16
//           `is-16/oneri-kosusu/olc.py`'den BİREBİR taşındı (tohum = hizmet sözü × kalıp; öneri hacim değildir).
//           BİREBİR olmayan üç yer (30 Kas, canlı ölçüm: bekirzade.com tohumu 'burger', recla.app tohumu 'reklam' çıkıp
//           öneriler rakip marka adlarıyla dolmuştu; olc.py işletmeyi tanımadan yalnız metin sayıyordu):
//           (1) hizmet sözü seçimi: işletmenin kendi adı, başlığı, H1'i ve JSON-LD adı sözlükten bir hizmet sözü
//               içeriyorsa tohum yalnız onlardan kurulur; yoksa meta açıklama ve JSON-LD @type (TUR_SOZ eşlemesi)
//               adaylarından; o da yoksa eski sayım aynen işler (olc.py: tüm sayfa metninin ağırlıklı sayımı; ad,
//               açıklama öncelikleri ve JSON-LD yoktu).
//           (2) işletmenin kendi adı ayrıca tohum olur ('<ad> yorum', '<ad> fiyat'); yalnız adın sitenin kendi başlık,
//               H1, açıklama, JSON-LD adı ya da alan adında da geçmesi şartıyla (istemciden gelen metin Google'a gitmesin);
//               sonuç 'marka_oneriler'de ayrı durur, müşteri niyetli listeye ve anılma sorularına girmez (olc.py'de yoktu).
//           Bilinen sınır: kalıp (b) yalnız tek sözcüklü markayı yakalar; çok sözcüklü ajans adları ('pam dijital reklam
//           ajansı yorumları') müşteri niyetli listede kalabilir; ZINCIR listesi de yalnız tek başına marka olan adlardır.
//           (3) başka markanın adını taşıyan öneri müşteri niyetli sayılmaz, 'rakip_adlari'nda ölçüldüğü gibi döner
//               (olc.py: öneri süzgeci yoktu). Satın alma niyeti kuralı (ALICI/NEGATIF) ve kalıplar değişmedi.
//   anilma  Yapay zekâ cevabında anılma (ÜCRETLİ, Gemini). OLCUM_TAVAN para kapısının arkasında
//           (olcum_motoru.py:23 ile aynı ad ve anlam: 0 = kapalı; kayıtlı karar: ilk ödeme gelene dek bekle).
//           Kapı açıkken bile günlük sayaç DB'de (tani_derin_anilma_hak); DB yoksa kapalı.
//   yerel   Haritalar: adla arama + teyit + 5 km içinde ilk 3 rakip (ÜCRETLİ kota, Places). YEREL_TAVAN kapısı, günlük
//           sayaç tani_derin_yerel_hak (göç 0121). Ayrıntı api/_tani-yerel.js.
//
//   youtube YouTube Data API v3 (ücretsiz kota; teşhis özetindeki izlerden kanal; en çok 3 birim). YOUTUBE_API_KEY yoksa kapalı,
//           izde YouTube yoksa 'YOK'. Ayrıntı api/_tani-youtube.js.
//   baslik  iş 10 · başlık taraması (ders kuralı T0982, Market Sophistication): işletmenin ve yerel koldaki en çok 3 rakibin ana sayfa
//           başlığı (title, h1, meta açıklama) sözcük kuralıyla düz/abartılı/mekanizma sınıflanır; pazar aşaması = rakip çoğunluğu.
//           Yerel koldan SONRA koşar (rakip site adresleri yalnız bellekte gelir, kayda yazılmaz). Göç 0123 ister (taslak); yokken
//           kol yanıtta kalır. Ayrıntı api/_tani-baslik.js.
//
// Akış: POST {site, teshis?} → imzalı hak + satır (göç 0120) → Vercel waitUntil varsa 202 {is} hemen döner, ölçüm
// arkada sürer; yoksa ölçüm biter, 200 {is, sonuc}. İstemci sonradan GET /api/tani-derin?is=<uuid> ile okur.
// Aynı alanın son 24 saatteki bitmiş ölçümü varsa yeni istek atılmaz, kayıtlı sonuç döner.
//
// Kapalıyken kapalı (_tani-kalkan.js ile aynı ilke): yayında imza anahtarı ya da göç 0120 yoksa 503 kapali; canlı
// istek yapılmaz. Yerelde (TANI_YEREL=1, Vercel dışı) kayıt bellekte + TANI_DERIN_KUTUK dosyasına JSONL satırı.
// Sır değerleri (PAGESPEED_API_KEY, GEMINI_API_KEY, GOOGLE_PLACES_API_KEY, YOUTUBE_API_KEY, TANI_IMZA_ANAHTARI) yalnız ortamdan, yalnız başlıkta; kayda,
// yanıta ve günlüğe yazılmaz. Ham IP yazılmaz (HMAC özeti).
// =============================================================================

const crypto = require('node:crypto');
const fs = require('node:fs');
const TANI = require('./tani.js')._ic;
const KALKAN = require('./_tani-kalkan.js');
const OGREN = require('./_tani-ogren.js');
const YEREL = require('./_tani-yerel.js'); // iş 13-14 · Places adla arama + yerel rakip (#836)
const YOUTUBE = require('./_tani-youtube.js'); // iş 18 · YouTube Data API v3 kanal bakışı (#833)
const BASLIK = require('./_tani-baslik.js'); // iş 10 · başlık taraması, pazar aşaması (#833, kural T0982)

const PSI_UC = process.env.PSI_UC || 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const ONERI_UC = 'https://suggestqueries.google.com/complete/search';
// #836 model kıyası (30 Kas; plan-anlik/20261130-GOOGLE-KREDI/KIYAS.md, kör puanlama): aramasız her model (3.1 Flash-Lite,
// 3.5 Flash-Lite, 3.8 Flash) işletmeyi 0/16 doğru tanıdı, 10-11/16 uydurdu; 3.5 Flash-Lite + Google araması 11/16 doğru, 1/16
// uydurma. Belirleyici model değil arama: kol aramalı. Tur 3 (Yetkili «önce 3.1 + arama ölç»): 3.1 Flash-Lite + arama 10/16 doğru,
// 0 uydurma (iki kör puanlayıcı 32/32 aynı), 3.5 + arama 10/16, 1-2 uydurma; 3.1 soru başı 0,0013 $ (3.5: 0,0022 $).
// Ayda ≈ 2,3 $ token + ≈ 2,1 arama sorgusu/soru (Gemini 3+ ayda 5.000 ücretsiz, sonra 14 $/1000); OLCUM_TAVAN=20 → ≈ 3.900 sorgu.
const GEMINI_MODEL = 'gemini-3.1-flash-lite';
const AJAN = 'ReclaOlcum/1.0 (+https://recla.app)';
const BUTCE_MS = 55000;          // vercel.json maxDuration 60
const PSI_MS = 50000;
const PSI_ARALIK_MS = 70000;      // MOTOR.md: aynı siteye koşular arası 70 sn
const PSI_EN_COK = 3;
const ONERI_SINIR = 12, ONERI_BEKLE_MS = 1500; // olc.py SINIR_SITE, BEKLE
const ANILMA_SORU = 3;
const ANILMA_EN_AZ_MS = 15000;   // anılma hakkı yalnız en az bu kadar süre kaldıysa alınır
const KOKEN_IZINLI = /^https:\/\/(recla\.app|www\.recla\.app|[a-z0-9-]+-uzayzihin\.vercel\.app)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Sınamalar bağımlılıkları değiştirebilir (ağ yok).
const D = {
  getir: (...a) => TANI.getir(...a),
  fetch: (...a) => globalThis.fetch(...a),
  bekle: ms => new Promise(r => setTimeout(r, ms)),
  waitUntil: () => { const b = globalThis[Symbol.for('@vercel/request-context')]; const c = b && b.get && b.get(); return c && typeof c.waitUntil === 'function' ? c.waitUntil.bind(c) : null; },
};
const yerel = new Map(); // yerel kip kaydı (yalnız Vercel dışı)
const hiz10 = new Map();  // örnek belleğinde ilk süzgeç; asıl sınır DB'de

const anahtarVar = () => !!process.env.TANI_IMZA_ANAHTARI;
const kayitAcik = () => anahtarVar() && !(process.env.TANI_YEREL === '1' && !process.env.VERCEL && process.env.TANI_DERIN_DB !== '1');

// ---------------------------------------------------------------- iş 16 kuralları (olc.py taşıma; değişen yerler dosya başında)
const TR_KALIP = ['{s}', '{s} fiyat', 'en iyi {s}', '{s} {yer}', '{s} nasıl seçilir', '{s} yakınımda', '{s} yorum', '{s} nasıl', '{s} ücretsiz', '{s} şirketi', '{s} önerileri', '{s} hizmeti'];
const EN_KALIP = ['{s}', '{s} price', 'best {s}', '{s} {yer}', 'how to choose {s}', '{s} near me', '{s} review', 'how to {s}', '{s} free', '{s} app', '{s} alternative', '{s} for beginners'];
const ALICI = /fiyat|ücret(?!siz)|kaç tl|en iyi|en ucuz|yakınımda|yakınında|nasıl seç|tavsiye|yorum|şikayet|firma|şirket|ajans|satın|sipariş|teklif|paket|bayilik|franchise|price|cost|best|cheap|near me|buy|review|\bvs\b|altern|hire|agency|company|top \d/i;
const NEGATIF = /iş ilan|maaş|nedir|ne iş yapar|kurulur|kurmak|çalışmak|taban puan|sıralama|üniversite|oyun|oyna|efsane|kapat|engelle|isim önerileri|isimleri|slogan|game of|reddit|kya hai|tracker|chart|calculator|beat|history|prediction|mop|saç|bıçağı|nasıl yapılır|stage|araba|hisse|dili|casino|gamecube|ps5|pc|mac|ever|all time|friends/i;
const alici = o => ALICI.test(o) && !NEGATIF.test(o);
const low = s => String(s).replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
const ILLER = 'adana adıyaman afyonkarahisar ağrı amasya ankara antalya artvin aydın balıkesir bilecik bingöl bitlis bolu burdur bursa çanakkale çankırı çorum denizli diyarbakır edirne elazığ erzincan erzurum eskişehir gaziantep giresun gümüşhane hakkari hatay ısparta mersin istanbul izmir kars kastamonu kayseri kırklareli kırşehir kocaeli konya kütahya malatya manisa kahramanmaraş mardin muğla muş nevşehir niğde ordu rize sakarya samsun siirt sinop sivas tekirdağ tokat trabzon tunceli şanlıurfa uşak van yozgat zonguldak aksaray bayburt karaman kırıkkale batman şırnak bartın ardahan ığdır yalova karabük kilis osmaniye düzce'.split(' ');
const IST = 'adalar arnavutköy ataşehir avcılar bağcılar bahçelievler bakırköy başakşehir bayrampaşa beşiktaş beykoz beylikdüzü beyoğlu büyükçekmece çatalca çekmeköy esenler esenyurt eyüpsultan fatih gaziosmanpaşa güngören kadıköy kağıthane kartal küçükçekmece maltepe pendik sancaktepe sarıyer silivri sultanbeyli sultangazi şile şişli tuzla ümraniye üsküdar zeytinburnu'.split(' ');
// Oto ve diş hizmetleri iki sözcüklü girdi (30 Kas 2026, #833): tek 'oto' öneki otomatik/otopark/otomasyon'a taşar; ilk sözcük TAM 'oto' olmalı.
const OTO_IKILI = { tr: ['oto servis', 'oto tamir', 'oto yedek parça', 'oto elektrik', 'diş hekimi', 'diş kliniği', 'diş implant', 'implant tedavisi', 'ortodonti'] };   // iki sözcüklülerde ilk sözcük tam; 'ortodonti' tek sözcük; yalın 'implant' göğüs implantı/saç ekimini de yakalardı
const SOZLUK = {
  tr: 'yazılım web uygulama mobil reklam pazarlama danışmanlık ajans seo döner burger restoran yemek lokanta franchise bayilik kafe eğitim kurs oyun kripto borsa emlak sigorta avukat klinik kuaför otel nakliyat temizlik inşaat mobilya giyim kargo muhasebe tasarım e-ticaret'.split(' ').concat(OTO_IKILI.tr),
  en: 'software app web game crypto trading simulator training course marketing ads advertising agency restaurant burger coaching bootcamp academy platform'.split(' '),
};
const AGIRLIK = [['title', 3], ['desc', 2], ['h1', 2], ['h23', 1], ['govde', 0.25]];
const varlik = s => String(s).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&([uUoOcCsSgG])(uml|cedil|breve);/g, (m, h, t) => ({ uuml: 'ü', Uuml: 'Ü', ouml: 'ö', Ouml: 'Ö', ccedil: 'ç', Ccedil: 'Ç', scedil: 'ş', Scedil: 'Ş', gbreve: 'ğ', Gbreve: 'Ğ' })[h + t] || m)
  .replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff))).replace(/&#(\d{1,7});/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff)));
const etiketsiz = s => varlik(String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim();

function alanlar(html) {
  const t = String(html).replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const g = re => [...t.matchAll(re)].map(m => varlik(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim());
  return {
    title: g(/<title[^>]*>([\s\S]*?)<\/title>/gi), desc: g(/<meta[^>]+name="description"[^>]+content="([^"]*)"/gi),
    h1: g(/<h1[^>]*>([\s\S]*?)<\/h1>/gi), h23: g(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi), govde: etiketsiz(t),
  };
}
const norm = x => low(x).replace(/ı/g, 'i');
const kelimeler = metin => low(metin).match(/[a-zçğıöşü-]+/g) || [];
const kelimelerS = metin => low(metin).match(/[a-zçğıöşü-]+|[^\sa-zçğıöşü-]/g) || [];   // ayraç ve noktalama kendi belirteci: iki sözcüklü eşleşme alan sınırını aşmaz
// Bir sözlük girdisinin sözcük dizisinde kaç kez geçtiği. Tek sözcük: önek + en çok 5 harf ek. İki+ sözcük: ilk sözcük tam, ötekiler önek + ek.
// 'uygulama galeri' bir uygulama hizmeti değil, sitenin iş örnekleri menüsüdür (akotootomotiv.com) → sayılmaz.
const ARDIL = { uygulama: /^galeri/ };
// Gövde birleştirme: poliklinik/kliniği → klinik (yumuşama ğ→k ve 'poli' ön eki), hekimi/hekimler → hekim.
// Her iki taraf (öneri ve sözlük girdisi) aynı fold ile katlanır (CLAUDE.md §2): ş→s ğ→g ı→i.
const govde = w => (w = fold(w).replace(/^poli(?=klini[kg])/, '').replace(/^klinig/, 'klinik'), w.startsWith('hekim') ? 'hekim' : w);
// nw: govde'den geçmiş sözcükler; ayraç ve noktalama kendi belirteci olduğundan eşleşme alan sınırını aşmaz. p: govde'den geçmiş girdi sözcükleri.
const esle = (nw, i, p) => {
  if (i + p.length > nw.length) return false;
  for (let j = 0; j < p.length; j++) {
    const w = nw[i + j];
    if (!(p.length > 1 && j === 0 ? w === p[0] : w.startsWith(p[j]) && w.length - p[j].length <= (p.length > 1 ? 8 : 5))) return false;
  }
  return !(p.length === 1 && ARDIL[p[0]] && nw[i + 1] && ARDIL[p[0]].test(nw[i + 1]));
};
const sayim = (ws, ad) => { const p = ad.split(' ').map(govde), nw = ws.map(govde); let n = 0; for (let i = 0; i < nw.length; i++) if (esle(nw, i, p)) n++; return n; };
const gecer = (ad, metin) => sayim(kelimelerS(metin), ad) > 0;
function hizmet(a, dil, ip) {
  const puan = new Map();
  for (const [k, w] of AGIRLIK) {
    const metin = k === 'govde' ? a.govde : a[k].join(' · ');
    const ws = kelimelerS(metin);
    for (const ad of SOZLUK[dil]) {
      const n = sayim(ws, ad);
      if (n) puan.set(ad, (puan.get(ad) || 0) + n * w);
    }
  }
  // Kimlik ipucu (olc.py'de yok): ad/başlık/H1/JSON-LD adı = A katmanı; açıklama ve JSON-LD türü = B katmanı.
  // Sözlükten bir hizmet A'da geçiyorsa yalnız A adayları, yoksa B'dekiler, yoksa eski sayım (tüm adaylar).
  let katman = 'govde', havuz = null;
  if (ip) {
    const A = (ip.A || []).join(' · '), B = (ip.B || []).join(' · ');
    const ada = SOZLUK[dil].filter(ad => gecer(ad, A)), adb = SOZLUK[dil].filter(ad => !ada.includes(ad) && gecer(ad, B));
    for (const ad of ada) if (!puan.has(ad)) puan.set(ad, 3);
    for (const ad of adb) if (!puan.has(ad)) puan.set(ad, 2);
    if (ada.length) { katman = 'ad_baslik'; havuz = new Set(ada); } else if (adb.length) { katman = 'aciklama_tur'; havuz = new Set(adb); }
  }
  // Counter.most_common: eşitlikte ilk ekleneni öne alır (Python sıralaması kararlı) → aynı kararlılık.
  const sirali = [...puan.entries()].sort((x, y) => y[1] - x[1]);
  const aday = sirali.filter(([ad]) => !havuz || havuz.has(ad));
  // Özel genele baskın: 'diş kliniği' puan almışsa tek başına 'klinik' tohum olmaz (iki sözcüklü girdinin parçası).
  const parca = ad => aday.some(([y]) => y.includes(' ') && y !== ad && y.split(' ').map(govde).some(w => w.startsWith(govde(ad))));
  const ust = aday.filter(([ad]) => ad.includes(' ') || !parca(ad)).slice(0, 2).filter(([, n]) => n >= 1);
  let ifade = ust.map(([x]) => x);
  if (ust.length === 2 && ust.some(([x]) => x.includes(' '))) ifade = [ust[0][0]];   // iki sözcüklü girdiler birleşmez: en güçlü tek girdi
  else if (ust.length === 2 && ust[1][1] >= 2) ifade = [ust[1][0] + ' ' + ust[0][0], ...ifade];
  return { ifade, puan: sirali.slice(0, 8), katman };
}
function yer(a) {
  const g = low(a.govde);
  const say = new Map();
  const sayi = s => (g.match(new RegExp('(?<![\\p{L}\\p{N}_])' + s + '(?![\\p{L}\\p{N}_])', 'gu')) || []).length; // Python re \b (Unicode) karşılığı
  for (const il of ILLER) say.set(il, (say.get(il) || 0) + sayi(il));
  for (const ilce of IST) say.set('istanbul', say.get('istanbul') + sayi(ilce));
  let il = ILLER[0], n = -1;
  for (const [k, v] of say) if (v > n) { il = k; n = v; }
  return n >= 2 ? il : null;
}
// JSON-LD (alanlar() betikleri attığı için ham HTML'den): işletme adı ve şema türü. Bozuk blok sessizce atlanır.
const TUR_SOZ = { restaurant: 'restoran yemek restaurant', fastfoodrestaurant: 'restoran yemek restaurant', foodestablishment: 'restoran yemek restaurant', cafeorcoffeeshop: 'kafe', cafe: 'kafe',
  hairsalon: 'kuaför', beautysalon: 'kuaför', legalservice: 'avukat', attorney: 'avukat', hotel: 'otel', lodgingbusiness: 'otel', realestateagent: 'emlak', insuranceagency: 'sigorta',
  medicalclinic: 'klinik', dentist: 'diş hekimi', physician: 'klinik', movingcompany: 'nakliyat', accountingservice: 'muhasebe', softwareapplication: 'yazılım uygulama software app',
  educationalorganization: 'eğitim kurs course', school: 'eğitim', autorepair: 'oto servis' };
function jsonLd(html) {
  const ad = [], tur = [];
  const gez = (d, derin) => {
    if (!d || typeof d !== 'object' || derin > 6) return;
    if (Array.isArray(d)) return d.slice(0, 50).forEach(x => gez(x, derin + 1));
    for (const t of [].concat(d['@type'] || [])) if (typeof t === 'string') tur.push(t);
    if (typeof d.name === 'string' && d['@type']) ad.push(d.name.slice(0, 160));
    for (const k of Object.keys(d).slice(0, 40)) if (d[k] && typeof d[k] === 'object') gez(d[k], derin + 1);
  };
  for (const m of String(html).matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    if (m[1].length > 200000) continue;
    try { gez(JSON.parse(m[1]), 0); } catch { /* bozuk blok */ }
  }
  return { ad, tur };
}
// İstekteki teşhis özetinden ipucu: istemci (teshis/huni.js derinOzet) yalnız kimlik.ad ve kok gönderir, yalnız onlar okunur.
function ipucuAl(teshis) {
  const k = teshis && typeof teshis === 'object' && teshis.kimlik && typeof teshis.kimlik === 'object' ? teshis.kimlik : {};
  const y = v => (typeof v === 'string' ? v.slice(0, 300) : '');
  return { ad: y(k.ad), kok: y(teshis && teshis.kok) };
}
const kokEtiket = kok => { try { return new URL(/^https?:/i.test(kok) ? kok : 'https://' + kok).hostname.replace(/^www\./, '').split('.')[0]; } catch { return ''; } };
// İşletmenin kendi adı tohumu: ad yoksa, 'işletme' yer tutucusuysa ya da harf içermiyorsa üretilmez. Ad istekten gelir
// (istemci uydurabilir, şahıs adı olabilir); Google'a yalnız sitenin kendi başlık, H1, açıklama ya da JSON-LD adında
// ya da alan adında da geçen ad gider (KVKK: tools/kur/isleyenler.json kaydı bu sınırla tutarlı kalır).
function markaAd(ipucu, siteMetin) {
  const ad = low(ipucu.ad || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!/\p{L}{2}/u.test(ad) || ad === 'işletme') return '';
  const f = fold(ad);
  const sitede = (' ' + siteMetin + ' ').includes(' ' + f + ' ') || fold(kokEtiket(ipucu.kok || '')).replace(/-/g, ' ') === f;
  return sitede ? ad : '';
}
const MARKA_KALIP = { tr: ['{s} yorum', '{s} fiyat'], en: ['{s} review', '{s} price'] };
function tohumlar(html, dil, ipucu) {
  const a = alanlar(html);
  const ip = ipucu || {};
  const jl = jsonLd(html);
  const ipA = [...a.title, ...a.h1, ...jl.ad, ip.ad].filter(Boolean);
  const ipB = [...a.desc, ...jl.tur.map(t => TUR_SOZ[String(t).toLowerCase()] || '')].filter(Boolean);
  const h = hizmet(a, dil, { A: ipA, B: ipB }); const y = yer(a);
  const kal = (dil === 'tr' ? TR_KALIP : EN_KALIP).filter(k => y || !k.includes('{yer}'));
  const per = Math.floor(ONERI_SINIR / Math.max(1, h.ifade.length));
  const out = [];
  for (const s of h.ifade) for (const k of kal.slice(0, per)) out.push(k.replace('{s}', s).replace('{yer}', y || ''));
  const ma = markaAd(ip, fold([...a.title, ...a.h1, ...a.desc, ...jl.ad].join(' · ').replace(/[^\p{L}\p{N}' ]+/gu, ' ')));
  const marka = ma ? MARKA_KALIP[dil].map(k => k.replace('{s}', ma)) : [];
  return { hizmet: h.ifade, puan: h.puan, katman: h.katman, yer: y, tohum: out.slice(0, ONERI_SINIR), marka_tohum: marka };
}

// Rakip marka süzgeci (olc.py'de yok). İki kalıp, ikisi de işletmenin kendi adını dışarıda bırakır:
// (a) bilinen zincir adı; (b) '<tek sözcük marka> <hizmet> [ajans|şirket|firma] yorum(ları)'.
// Zincir listesi gerekçesi: canlı ölçümde (30 Kas) yemek tohumuna gelen rakip adlar; yalnız ülkede yaygın, tek başına marka olan adlar.
const fold = s => low(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/['’`]/g, '').replace(/\s+/g, ' ').trim();
const ZINCIR = ['burger king', 'mcdonalds', 'mc donalds', 'kfc', 'dominos', 'popeyes', 'starbucks', 'pizza hut', 'little caesars', 'subway', 'wendys', 'baydoner', 'tavuk dunyasi',
  'komagene', 'simit sarayi', 'kofteci yusuf', 'usta donerci', 'arbys', 'tim hortons', 'espressolab', 'kahve dunyasi', 'gloria jeans', 'carls jr'];
// Marka sayılmayacak ilk sözcükler: niteleyiciler, il ve ilçe adları, yemek türleri (örn 'tavuk döner yorumları' markasız).
const MARKASIZ = new Set(['yetkili', 'en', 'iyi', 'ucuz', 'ucretsiz', 'kurumsal', 'profesyonel', 'online', 'dijital', 'yakin', 'yeni', 'eski', 'guzel', 'ozel', 'butik', 'sehir', 'merkez', 'tavuk', 'et', 'dana', 'kuzu',
  'kebap', 'pide', 'lahmacun', 'iskender', 'ev', 'yerel', 'gercek', 'klasik', 'organik', 'vegan', 'helal', 'turk', 'best', 'top', 'cheap', 'local', 'online', 'new', 'good', 'free',
  ...ILLER.map(fold), ...IST.map(fold)]);
const YORUM_SON = /^(yorum|yorumlar|yorumlari|yorumu|sikayet|sikayetleri|review|reviews)$/;
const ARA_SOZ = /^(ajans|ajansi|sirket|sirketi|firma|firmasi|restoran|restorani|review)/;
function rakipMi(oneri, dil, sahip) {
  const f = fold(oneri), w = f.split(' ');
  for (const z of ZINCIR) {
    if (!(' ' + f + ' ').includes(' ' + z + ' ')) continue;
    if (z.split(' ').every(t => sahip.has(t))) continue;
    return true;
  }
  // iki sözcüklü hizmet girdisi: «<marka> oto servis yorumları» (tek sözcüklüdeki gibi marka ilk sözcük, yorum son)
  if (w.length >= 4 && YORUM_SON.test(w[w.length - 1])) {
    const nw = w.map(govde);
    for (const ad of SOZLUK[dil]) {
      const p = ad.split(' ').map(govde);
      if (p.length < 2 || w.length !== p.length + 2 || !esle(nw, 1, p)) continue;
      if (!(MARKASIZ.has(w[0]) || sahip.has(w[0]) || /^\d/.test(w[0]) || w[0].length < 2 || SOZLUK[dil].some(x => !x.includes(' ') && w[0].startsWith(fold(x)) && w[0].length - fold(x).length <= 5))) return true;
    }
  }
  if (w.length < 3 || w.length > 4 || !YORUM_SON.test(w[w.length - 1])) return false;
  const hz = SOZLUK[dil].map(fold);
  const hizmetMi = x => hz.some(ad => x.startsWith(ad) && x.length - ad.length <= 5);
  if (!hizmetMi(w[1]) || (w.length === 4 && !ARA_SOZ.test(w[2]))) return false;
  if (hizmetMi(w[0]) || MARKASIZ.has(w[0]) || sahip.has(w[0]) || /^\d/.test(w[0]) || w[0].length < 2) return false;
  return true;
}
// İşletmenin kendi adı ve alan adı sözcükleri (rakip sayılmaz).
function sahipSozcukler(ipucu, kok) {
  const t = new Set();
  for (const x of [...fold(ipucu.ad || '').split(' '), ...fold(kokEtiket(kok || ipucu.kok || '')).split('-')]) if (x.length >= 2) t.add(x);
  return t;
}
const dilBul = html => (/<html[^>]*\slang=["']?en/i.test(String(html).slice(0, 4000)) ? 'en' : 'tr');

// ---------------------------------------------------------------- kollar
async function zamanli(url, secenek, ms) {
  const ac = new AbortController(); const z = setTimeout(() => ac.abort(), ms);
  try { return await D.fetch(url, { ...secenek, signal: ac.signal }); } finally { clearTimeout(z); }
}

async function psiKos(site) {
  const anahtar = (process.env.PAGESPEED_API_KEY || '').trim();
  if (!anahtar) return { durum: 'ANAHTAR-YOK', skor: null };
  const q = new URLSearchParams({ url: site, strategy: 'mobile', category: 'performance' });
  let r;
  try { r = await zamanli(PSI_UC + '?' + q, { headers: { 'user-agent': AJAN, 'x-goog-api-key': anahtar } }, PSI_MS); } catch (e) { return { durum: e.name === 'AbortError' ? 'ZAMAN-ASIMI' : 'AG-HATASI', skor: null }; }
  if (!r.ok) return { durum: 'HTTP-' + r.status, skor: null }; // gövde yazılmaz (sır yansıması olmasın)
  const v = await r.json().catch(() => null);
  const lr = (v && v.lighthouseResult) || {};
  const s = lr.categories && lr.categories.performance && lr.categories.performance.score;
  const den = lr.audits || {};
  const olcut = {};
  for (const [ad, k] of [['FCP', 'first-contentful-paint'], ['LCP', 'largest-contentful-paint'], ['TBT', 'total-blocking-time'], ['CLS', 'cumulative-layout-shift'], ['SI', 'speed-index']]) {
    olcut[ad] = den[k] ? den[k].displayValue || null : null;
    olcut[ad + '_sayi'] = den[k] && Number.isFinite(den[k].numericValue) ? den[k].numericValue : null;
  }
  return {
    durum: typeof s === 'number' ? 'OLCULDU' : 'SKORSUZ', skor: typeof s === 'number' ? Math.round(s * 100) : null, esik: 80, olcut,
    son_adres: lr.finalDisplayedUrl || lr.finalUrl || null, lighthouse: lr.lighthouseVersion || null, zaman: lr.fetchTime || null,
    hata: (lr.runtimeError && lr.runtimeError.code) || null, olculme: new Date().toISOString(),
  };
}
// hiz_ozet.py ile aynı: bağımsız koşu = farklı fetchTime; < 3 koşuda ortanca yazılmaz, değerler yazılır.
function hizOzet(kosular) {
  const tekil = [];
  for (const k of kosular) if (!(k.durum === 'OLCULDU' && tekil.some(x => x.durum === 'OLCULDU' && x.zaman === k.zaman))) tekil.push(k);
  const sk = tekil.filter(k => k.durum === 'OLCULDU' && k.skor != null).map(k => k.skor);
  const lcp = tekil.filter(k => k.durum === 'OLCULDU' && k.olcut && Number.isFinite(k.olcut.LCP_sayi)).map(k => k.olcut.LCP_sayi / 1000);
  const ort = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  return {
    kaynak: 'PageSpeed Insights · mobil', kosular, bagimsiz_kosu: sk.length, degerler: sk,
    ortanca: sk.length >= 3 ? ort(sk) : null, lcp_ortanca_sn: lcp.length >= 3 ? Math.round(ort(lcp) * 10) / 10 : null,
    aralik: sk.length ? [Math.min(...sk), Math.max(...sk)] : null,
    not: sk.length >= 3 ? null : '3 bağımsız koşudan az: ortanca yazılmaz, değerler yazılır',
  };
}

async function oneriKos(kok, son, teshis) {
  const sayfa = await D.getir(kok, { son: Math.min(son, Date.now() + 8000), ayniAlan: KALKAN.kayitliAlan(new URL(kok).hostname) });
  if (!sayfa.ok) return { durum: 'OLCULEMEDI', neden: 'site okunamadı: ' + (sayfa.neden || 'HTTP ' + sayfa.kod), istek: 0 };
  // robots.txt: tani.js robotsGetir ile aynı kural (aynı ağ kapısı, yalnız düz metin sayılır).
  const koken = new URL(sayfa.adres).origin;
  const rb = await D.getir(koken + '/robots.txt', { kabul: 'text/plain', sinir: 256 * 1024, son: Math.min(son, Date.now() + 5000), ayniAlan: KALKAN.kayitliAlan(new URL(koken).hostname) }).catch(() => ({}));
  const robots = rb.ok && /text\/plain/i.test(rb.tur || '') ? rb.metin : '';
  if (robots && !TANI.robotsIzin(robots, new URL(sayfa.adres).pathname || '/')) return { durum: 'OLCULEMEDI', neden: 'robots.txt ana sayfayı kapatıyor', istek: 0 };
  const dil = dilBul(sayfa.metin);
  const ipucu = ipucuAl(teshis);
  const p = tohumlar(sayfa.metin, dil, ipucu);
  const sahip = sahipSozcukler(ipucu, kok);
  const temel = { kaynak: 'Google arama önerisi', birim: 'arama önerisi sayısı (hacim değildir)', kural: 'iş 16 olc.py (hizmet sözlüğü, satın alma niyeti) + işletmeye özgü tohum ve rakip süzgeci', dil, hizmet: p.hizmet, hizmet_kaynagi: p.katman, yer: p.yer, tohum: p.tohum, marka_tohum: p.marka_tohum };
  if (!p.tohum.length) return { ...temel, durum: 'OLCULEMEDI', neden: 'sitede hizmet sözlüğünden ad bulunamadı', istek: 0 };
  const cevap = []; let istek = 0, dur = null;
  for (const [q, tur] of [...p.tohum.map(x => [x, 'hizmet']), ...p.marka_tohum.map(x => [x, 'marka'])]) {
    if (dur || Date.now() > son - 3000) break;
    const prm = new URLSearchParams({ client: 'firefox', hl: dil, q });
    if (dil === 'tr') prm.set('gl', 'tr');
    istek++;
    try {
      const r = await zamanli(ONERI_UC + '?' + prm, { headers: { 'user-agent': AJAN } }, 8000);
      if (!r.ok) { cevap.push({ tohum: q, tur, durum: r.status, oneri: [] }); if (r.status === 403 || r.status === 429) dur = r.status + ' geldi, durduruldu'; }
      else {
        const tampon = Buffer.from(await r.arrayBuffer());
        const cs = /charset=([\w-]+)/i.exec(r.headers.get('content-type') || '');
        let metin; try { metin = new TextDecoder(cs ? cs[1] : 'utf-8').decode(tampon); } catch { metin = tampon.toString('utf8'); }
        const j = JSON.parse(metin);
        cevap.push({ tohum: q, tur, durum: r.status, oneri: Array.isArray(j[1]) ? j[1].slice(0, 20).map(String) : [] });
      }
    } catch (e) { cevap.push({ tohum: q, tur, durum: e.name === 'AbortError' ? 'ZAMAN' : 'HATA', oneri: [] }); }
    if (!dur) await D.bekle(ONERI_BEKLE_MS);
  }
  // olc.py ozet(): tohum başına tekil (küçük harf) öneri; tohumun kendisi sayılmaz.
  // Marka tohumlarının önerileri ayrı sayılır (işletmenin kendi adı; müşteri niyetli listeye ve anılma sorularına girmez).
  const say = new Map(), msay = new Map();
  for (const r of cevap) for (const o of new Set(r.oneri.map(low))) if (low(r.tohum) !== o) { const h = r.tur === 'marka' ? msay : say; h.set(o, (h.get(o) || 0) + 1); }
  const sirala = m => [...m.entries()].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
  const sirali = sirala(say);
  const rakipler = sirali.filter(([o]) => rakipMi(o, dil, sahip)), rakipSet = new Set(rakipler.map(([o]) => o));
  return {
    ...temel, durum: cevap.some(r => r.durum === 200) ? 'OLCULDU' : 'OLCULEMEDI', istek, dur,
    tekil: say.size, alici_niyetli: sirali.filter(([o]) => alici(o) && !rakipSet.has(o)).map(([o, n]) => ({ oneri: o, tohum_sayisi: n })),
    rakip_adlari: rakipler.map(([o, n]) => ({ oneri: o, tohum_sayisi: n })),
    marka_oneriler: sirala(msay).slice(0, 20).map(([o, n]) => ({ oneri: o, tohum_sayisi: n })),
    oneriler: sirali.slice(0, 60).map(([o, n]) => ({ oneri: o, tohum_sayisi: n, alici: alici(o) && !rakipSet.has(o), ...(rakipSet.has(o) ? { rakip: true } : {}) })),
    olculme: new Date().toISOString(),
  };
}

// Anılma: marka sözü (alanın ilk etiketi) harf ve aksan duyarsız; tireli/boşluklu yazım da sayılır (makine `anildi`).
const katla = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[İIı]/g, 'i').toLowerCase();
function anildi(metin, alan) {
  const marka = katla(alan.split('.')[0]);
  if (marka.length < 3) return false;
  const m = katla(metin);
  const gevsek = marka.split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s-]?');
  return m.includes(katla(alan)) || new RegExp('(?<![a-z0-9])' + gevsek + '(?![a-z0-9])').test(m);
}
async function anilmaKos(alan, aliciSonuc, son) {
  const tavan = parseInt(process.env.OLCUM_TAVAN || '0', 10) || 0;
  if (tavan <= 0) return { durum: 'KAPALI', neden: 'para_kapisi', kapı: 'OLCUM_TAVAN=0' };
  const anahtar = (process.env.GEMINI_API_KEY || '').trim();
  if (!anahtar) return { durum: 'KAPALI', neden: 'anahtar_yok' };
  const sorular = ((aliciSonuc && aliciSonuc.alici_niyetli) || []).slice(0, ANILMA_SORU).map(x => x.oneri);
  if (!sorular.length) return { durum: 'OLCULEMEDI', neden: 'soru yok (arama önerisinden satın alma niyetli söz çıkmadı)' };
  if (son - Date.now() < ANILMA_EN_AZ_MS) return { durum: 'BEKLIYOR', neden: 'sure' }; // süre yetmezse hak harcanmaz
  if (!kayitAcik()) return { durum: 'KAPALI', neden: 'kayit_yok' }; // sayaç DB'de değilse ücretli çağrı yok
  const h = await OGREN.rpc('tani_derin_anilma_hak', { p_tavan: tavan, ...OGREN.imzala('derin_anilma|' + tavan) }, { zorunlu: true });
  if (!h.ok || h.veri !== true) return { durum: 'BEKLIYOR', neden: h.ok ? 'gunluk_tavan_doldu' : 'kayit_yok' };
  const sonuc = await Promise.all(sorular.map(async soru => {
    const kalan = Math.max(3000, son - Date.now() - 1500);
    try {
      const r = await zamanli(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': anahtar },
        body: JSON.stringify({ contents: [{ parts: [{ text: soru }] }], tools: [{ google_search: {} }] }),
      }, Math.min(25000, kalan));
      if (!r.ok) return { soru, http: r.status, anildi: null };
      const j = await r.json().catch(() => ({}));
      const aday = (j.candidates || [])[0] || {};
      const metin = ((aday.content || {}).parts || []).map(p => p.text || '').join('');
      const gm = aday.groundingMetadata || {};
      const u = j.usageMetadata || {}; // harcama kalkanı ölçümü (#836): soru başına gerçek token
      return { soru, http: r.status, anildi: anildi(metin, alan), cevap_ozet: metin.slice(0, 1500), uzunluk: metin.length,
        token: { girdi: u.promptTokenCount ?? null, cikti: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0) || null },
        arama_sorgu: (gm.webSearchQueries || []).length,
        kaynaklar: (gm.groundingChunks || []).slice(0, 5).map(c => ({ baslik: (c.web || {}).title || null, adres: (c.web || {}).uri || null })) };
    } catch (e) { return { soru, http: 0, anildi: null, hata: e.name === 'AbortError' ? 'zaman' : 'ag' }; }
  }));
  const gecerli = sonuc.filter(x => typeof x.anildi === 'boolean');
  return { durum: gecerli.length ? 'OLCULDU' : 'OLCULEMEDI', model: GEMINI_MODEL, kol: 'aramali', kaynak_turu: 'C (arama önerisi)', sorular: sonuc, anilan: gecerli.filter(x => x.anildi).length, gecerli: gecerli.length, token_cikti: sonuc.reduce((t, x) => t + ((x.token && x.token.cikti) || 0), 0), arama_sorgu: sonuc.reduce((t, x) => t + (x.arama_sorgu || 0), 0), olculme: new Date().toISOString() };
}

// ---------------------------------------------------------------- kayıt
function kutuk(satir) {
  const yol = process.env.TANI_DERIN_KUTUK;
  if (yol && !process.env.VERCEL) { try { fs.appendFileSync(yol, JSON.stringify(satir) + '\n'); } catch (e) { console.warn('[tani-derin] kütük yazılamadı:', e.code); } }
  console.log('[tani-derin]', JSON.stringify({ is: satir.is, alan: satir.alan, olay: satir.olay, kol: satir.kol, durum: satir.durum, ozet: satir.ozet }));
}
async function yaz(id, kol, deger, durum) {
  if (!kayitAcik()) { const r = yerel.get(id); if (r) { if (kol !== 'durum') r[kol] = deger; if (durum) r.durum = durum; r.guncelleme = new Date().toISOString(); } return { ok: !!r }; }
  // 'youtube' kolu göç 0122 ister (sütun + tani_derin_yaz kol izni). Göç canlıda yokken RPC {ok:false, neden:'girdi'} döner:
  // aşağıdaki uyarı günlüğe düşer, kol yanıtta ve kütükte kalır, yanıt ve öteki kollar bozulmaz (kol() yaz sonucuna bakmaz).
  const w = await OGREN.rpc('tani_derin_yaz', { p_id: id, p_kol: kol, p_deger: kol === 'durum' ? null : deger, p_durum: durum || null, ...OGREN.imzala('derin_yaz|' + id + '|' + kol) }, { zorunlu: true });
  if (!w.ok || !w.veri || !w.veri.ok) console.warn('[tani-derin] yazılamadı:', kol, w.neden || (w.veri && w.veri.neden));
  return { ok: !!(w.ok && w.veri && w.veri.ok) };
}
async function oku(id) {
  if (!kayitAcik()) return yerel.get(id) || null;
  const r = await OGREN.rpc('tani_derin_oku', { p_id: id }, { zorunlu: true });
  return r.ok ? r.veri || null : undefined; // undefined = kayıt kapalı
}
function ozet(kol, v) {
  if (!v) return null;
  if (kol === 'hiz') return { bagimsiz_kosu: v.bagimsiz_kosu, degerler: v.degerler, ortanca: v.ortanca, son: (v.kosular[v.kosular.length - 1] || {}).durum };
  if (kol === 'alici') return { durum: v.durum, istek: v.istek, tekil: v.tekil, alici_niyetli: (v.alici_niyetli || []).length, rakip_adlari: (v.rakip_adlari || []).length, hizmet: v.hizmet, dur: v.dur || null };
  if (kol === 'yerel') return { durum: v.durum, neden: v.neden, istek: v.istek, teyit: v.teyit, rakip: v.rakip_sayisi ?? null, yorumda_onde_rakip: v.yorumda_onde_rakip ?? null, rakip_neden: v.rakip_neden || null, yorum: v.yorum || null };
  if (kol === 'baslik') { const i = v.isletme || {}, a = v.pazar_asama || {}; return { durum: v.durum, neden: v.neden || null, sinif: i.sinif || null, asama: a.deger ?? null, asama_neden: a.neden || null, rakip: v.rakip_sayisi ?? null, okunan: v.rakip_okunan ?? null }; }
  if (kol === 'youtube') { const k = v.kanal || {}; return { durum: v.durum, neden: v.neden || null, istek: v.istek ?? 0, birim: v.birim ?? 0, abone: k.abone ?? null, video: k.video ?? null, son_yukleme: k.son_yukleme || null, bulgu: (v.bulgular || []).length }; }
  return { durum: v.durum, neden: v.neden, anilan: v.anilan, gecerli: v.gecerli, token_cikti: v.token_cikti };
}
// Yerel kol açık mı (para kapısı + anahtar); kayıt/hak denetimi yerelKos içinde.
const yerelAcik = () => (parseInt(process.env.YEREL_TAVAN || '0', 10) || 0) > 0 && !!(process.env.GOOGLE_PLACES_API_KEY || '').trim();
// Yerel kol (Places): hak günlük DB sayacından (tani_derin_yerel_hak, göç 0121); para kapısı YEREL_TAVAN.
function yerelKos(alan, al, son) {
  return YEREL.yerelKos(alan, al, son, {
    zamanli, kayitliAlan: KALKAN.kayitliAlan, kayitAcik,
    hakAl: tavan => OGREN.rpc('tani_derin_yerel_hak', { p_tavan: tavan, ...OGREN.imzala('derin_yerel|' + tavan) }, { zorunlu: true }),
  });
}

// Başlık kolu: kendi site + yerel kolun bellekteki rakip siteleri (kayda gitmez). Yerel kapalıysa yalnız kendi başlığı sınıflanır.
function baslikKos(site, rakipSiteleri, son, rakipAdlari, yerelOlculdu) {
  return BASLIK.baslikKos(site, rakipSiteleri, son, { getir: (...a) => D.getir(...a), robotsIzin: TANI.robotsIzin, kayitliAlan: KALKAN.kayitliAlan }, rakipAdlari, yerelOlculdu);
}

// YouTube kolu: teşhis özetindeki izlerden (teshis.izler, platform 'youtube'); anahtar yoksa ya da izde yoksa istek yok.
function youtubeKos(teshis, son) {
  return YOUTUBE.youtubeKos(teshis && Array.isArray(teshis.izler) ? teshis.izler.slice(0, 40) : [], son, { zamanli });
}

async function calis(id, alan, site, teshis) {
  const son = Date.now() + BUTCE_MS;
  const kol = async (ad, f) => {
    let v; try { v = await f(); } catch (e) { v = { durum: 'HATA', neden: 'motor' }; console.error('[tani-derin]', ad, e && e.message); }
    await yaz(id, ad, v);
    kutuk({ zaman: new Date().toISOString(), is: id, alan, olay: 'kol', kol: ad, durum: v.durum || (v.kosular && 'OLCULDU'), ozet: ozet(ad, v) });
    return v;
  };
  // hız ile (öneri → anılma + yerel) paralel: anılma ve yerel PSI'yi beklemez (süre bütçesi).
  // yerel biter bitmez baslik koşar; rakip site adresleri (_gecici_siteler) yalnız bu closure'da yaşar, yaz()/kütük/yanıta girmez.
  let geciciSiteler = [], geciciAdlar = [], geciciYorumlar = null; // geciciYorumlar: Places yorumu, yalnız bu closure ve yanıt; yaz()/kütüğe girmez
  const yerelKol = () => kol('yerel', async () => {
    const v = await yerelKos(alan, al0, son);
    const { _gecici_siteler, _gecici_adlar, _gecici_yorumlar, ...temiz } = v || {};
    geciciYorumlar = _gecici_yorumlar || null;
    geciciSiteler = Array.isArray(_gecici_siteler) ? _gecici_siteler : [];
    geciciAdlar = Array.isArray(_gecici_adlar) ? _gecici_adlar : [];
    return temiz;
  });
  let al0 = null;
  const [hiz, [al, an, ye, ba], yt] = await Promise.all([
    kol('hiz', async () => hizOzet([await psiKos(site)])),
    kol('alici', () => oneriKos(site, son, teshis)).then(async al => {
      al0 = al;
      const [an, [ye, ba]] = await Promise.all([
        kol('anilma', () => anilmaKos(alan, al, son)),
        yerelKol().then(async ye => [ye, await kol('baslik', () => baslikKos(site, geciciSiteler, son, geciciAdlar, !!(ye && ye.durum === 'OLCULDU' && typeof ye.rakip_sayisi === 'number')))]),
      ]);
      return [al, an, ye, ba];
    }),
    kol('youtube', async () => youtubeKos(teshis, son)),
  ]);
  // Hiçbir ücretsiz kol ölçemediyse 'hata': önbelleğe girmez, aynı adres yeniden denenebilir.
  const durum = (hiz.bagimsiz_kosu > 0 || al.durum === 'OLCULDU') ? 'bitti' : 'hata';
  await yaz(id, 'durum', null, durum);
  kutuk({ zaman: new Date().toISOString(), is: id, alan, olay: durum, durum, ozet: { hiz: ozet('hiz', hiz), alici: ozet('alici', al), anilma: ozet('anilma', an), yerel: ozet('yerel', ye), baslik: ozet('baslik', ba), youtube: ozet('youtube', yt) } });
  return { durum, hiz, alici: al, anilma: an, yerel: geciciYorumlar && ye ? { ...ye, google_yorumlari: geciciYorumlar } : ye, baslik: ba, youtube: yt };
}

// Ek hız koşusu: ortanca için 3 bağımsız koşuya dek (en çok 5 deneme), ≥ 70 sn arayla, yalnız bitmiş ölçümde.
// Hak DB'de satır kilidiyle alınır (tani_derin_hiz_hak): eşzamanlı iki çağrıdan yalnız biri PSI'ye gider.
function hizHakYerel(r) {
  if (r.durum !== 'bitti') return { ok: false, neden: 'suruyor' };
  const h = r.hiz || { kosular: [] };
  if ((h.bagimsiz_kosu || 0) >= PSI_EN_COK || h.kosular.length >= 5) return { ok: false, neden: 'tamam' };
  const sonAn = Math.max(Date.parse(r.hiz_ek_ani || 0) || 0, Date.parse(r.guncelleme || 0) || 0, ...h.kosular.map(k => Date.parse(k.olculme || 0) || 0));
  const bekle = Math.ceil((PSI_ARALIK_MS - (Date.now() - sonAn)) / 1000);
  if (bekle > 0) return { ok: false, neden: 'erken', bekle_sn: bekle };
  r.hiz_ek_ani = new Date().toISOString();
  return { ok: true };
}
async function hizEk(id) {
  let hak;
  if (kayitAcik()) {
    const w = await OGREN.rpc('tani_derin_hiz_hak', { p_id: id, ...OGREN.imzala('derin_hiz|' + id) }, { zorunlu: true });
    if (!w.ok || !w.veri) return [503, hataGovde('kapali')];
    hak = w.veri;
  } else {
    const y = yerel.get(id);
    hak = y ? hizHakYerel(y) : { ok: false, neden: 'yok' };
  }
  if (!hak.ok) {
    const kod = { yok: 404, suruyor: 409, erken: 429, tamam: 200 }[hak.neden] || 503;
    return [kod, kod === 200 ? { ok: true, is: id, ek: false } : hataGovde(hak.neden === 'imza' ? 'kapali' : hak.neden, hak.bekle_sn ? { bekle_sn: hak.bekle_sn } : null)];
  }
  const r = await oku(id);
  if (!r) return [r === undefined ? 503 : 404, hataGovde(r === undefined ? 'kapali' : 'yok')];
  const h = r.hiz || { kosular: [] };
  const yeni = hizOzet([...h.kosular, await psiKos(r.site)]);
  await yaz(id, 'hiz', yeni);
  kutuk({ zaman: new Date().toISOString(), is: id, alan: r.alan, olay: 'hiz_ek', kol: 'hiz', durum: 'OLCULDU', ozet: ozet('hiz', yeni) });
  return [200, { ok: true, is: id, hiz: yeni, ek: true }];
}

function hizAsildi(ip) {
  const s = Date.now(); const L = (hiz10.get(ip) || []).filter(t => s - t < 600000);
  L.push(s); hiz10.set(ip, L);
  if (hiz10.size > 5000) hiz10.clear();
  return L.length > 12;
}
function teshisTemiz(t) {
  if (t == null) return null;
  if (typeof t !== 'object' || Array.isArray(t)) return undefined;
  const s = JSON.stringify(t);
  return s.length <= 24000 ? JSON.parse(s) : undefined;
}

// Hata gövdesi /api/tani-site ile aynı: {ok:false, hata, mesaj}; reason geriye uyum için kalır.
const MESAJ = {
  is: 'Ölçüm kimliği tanınmadı.',
  yok: 'Bu ölçüm bulunamadı.',
  kapali: 'Derin ölçüm şu an kapalı. Kısa sonuç geçerli.',
  method: 'Yalnız GET ve POST kabul edilir.',
  origin: 'Bu istek bu siteden gelmedi.',
  rate: 'Çok sık denedin. Birkaç dakika sonra tekrar dene.',
  rate_ip: 'Bugünkü derin ölçüm hakkın doldu. Yarın tekrar dene.',
  rate_alan: 'Bu site bugün yeterince ölçüldü. Yarın tekrar dene.',
  rate_toplam: 'Bugünkü derin ölçüm sırası doldu. Yarın tekrar dene.',
  body: 'İstek okunamadı.',
  adim: 'İstenen adım tanınmadı.',
  adres_gecersiz: 'Adres tanınmadı. Örnek: ornek.com',
  sosyal: 'Sosyal medya hesabı değil, sitenin adresini yaz.',
  adres: 'Bu adres herkese açık bir site değil.',
  teshis: 'Teşhis özeti okunamadı.',
  suruyor: 'Ölçüm sürüyor. Bitince tekrar dene.',
  erken: 'Yeni hız koşusu için biraz bekle.',
  motor: 'Ölçüm şu an yapılamadı. Biraz sonra tekrar dene.',
};
function hataGovde(reason, ek) {
  return { ok: false, hata: reason, mesaj: MESAJ[reason] || MESAJ.motor, reason, ...(ek || {}) };
}
const red = (res, kod, reason, ek) => res.status(kod).json(hataGovde(reason, ek));

module.exports = async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method === 'GET') {
    const id = String((req.query && req.query.is) || new URL(req.url || '/', 'http://x').searchParams.get('is') || '').toLowerCase();
    if (!UUID.test(id)) return red(res, 400, 'is');
    const r = await oku(id);
    if (r === undefined) return red(res, 503, 'kapali');
    if (!r) return red(res, 404, 'yok');
    return res.status(200).json({ ok: true, ...r });
  }
  if (req.method !== 'POST') { res.setHeader('allow', 'GET, POST'); return red(res, 405, 'method'); }
  const koken = req.headers.origin;
  if (!koken || !KOKEN_IZINLI.test(koken)) return red(res, 403, 'origin');
  const ip = KALKAN.ipAl(req);
  if (hizAsildi(KALKAN.ipAnahtari(ip))) return red(res, 429, 'rate');
  let g;
  try { g = await TANI.govdeOku(req); } catch (e) { return red(res, e.kod || 400, 'body'); }
  if (!g || typeof g !== 'object') return red(res, 400, 'body');
  try {
    if (g.adim === 'hiz_ek') {
      const id = String(g.is || '').toLowerCase();
      if (!UUID.test(id)) return red(res, 400, 'is');
      const [kod, govde] = await hizEk(id);
      return res.status(kod).json(govde);
    }
    if (g.adim && g.adim !== 'baslat') return red(res, 400, 'adim');
    const gi = TANI.girdiAdres(g.site);
    if (gi.hata) return red(res, 400, gi.hata);
    if (gi.sosyal) return red(res, 400, 'sosyal');
    const engel = TANI.adresEngeli(gi.u);
    if (engel) return red(res, 400, 'adres', { neden: engel });
    const teshis = teshisTemiz(g.teshis);
    if (teshis === undefined) return red(res, 400, 'teshis');
    const site = gi.u.origin + '/';
    const alan = KALKAN.kayitliAlan(gi.u.hostname);
    let id;
    if (kayitAcik()) {
      const p_ip = KALKAN.ipOzet(ip);
      const w = await OGREN.rpc('tani_derin_baslat', { p_alan: alan, p_site: site, p_ip, p_teshis: teshis, ...OGREN.imzala('derin|' + alan + '|' + p_ip) }, { zorunlu: true });
      if (!w.ok || !w.veri) { console.warn('[tani-derin] başlatılamadı:', w.neden); return red(res, 503, 'kapali'); }
      if (!w.veri.ok) {
        const ret = { ip: [429, 'rate_ip'], alan: [429, 'rate_alan'], toplam: [429, 'rate_toplam'] }[w.veri.neden] || [503, 'kapali'];
        return red(res, ret[0], ret[1]);
      }
      id = w.veri.id;
      if (w.veri.onbellek) { const r = await oku(id); return res.status(200).json({ ok: true, is: id, onbellek: true, ...(r || {}) }); }
    } else if (KALKAN.yayinda() || !(process.env.TANI_YEREL === '1' && !process.env.VERCEL)) {
      return red(res, 503, 'kapali'); // yayında kayıt yoksa canlı istek yok
    } else {
      id = crypto.randomUUID();
      yerel.set(id, { id, alan, site, durum: 'basladi', teshis, hiz: null, alici: null, anilma: null, yerel: null, baslik: null, youtube: null, created_at: new Date().toISOString() });
    }
    kutuk({ zaman: new Date().toISOString(), is: id, alan, olay: 'basladi', durum: 'basladi', ozet: { site } });
    const wu = D.waitUntil();
    // Yerel kol (Places) açıkken POST sonucu bekler ve 200 döner: Google yorumu kalıcı saklanmaz, bu yüzden yalnız bu yanıtta ekrana ulaşır
    // (BUTCE_MS 55 sn < maxDuration 60 sn < istemci DERIN_POST_MS 65 sn). Kapalıyken eski yol: 202 + GET yoklaması.
    if (wu && !yerelAcik()) {
      wu(calis(id, alan, site, teshis).catch(e => { console.error('[tani-derin] arka', e && e.message); return yaz(id, 'durum', null, 'hata'); }));
      return res.status(202).json({ ok: true, is: id, durum: 'basladi' });
    }
    const sonuc = await calis(id, alan, site, teshis).catch(async e => { console.error('[tani-derin] bekleme', e && e.message); await yaz(id, 'durum', null, 'hata'); return null; });
    if (!sonuc) return red(res, 502, 'motor');
    return res.status(200).json({ ok: true, is: id, durum: 'bitti', ...sonuc });
  } catch (e) {
    console.error('[tani-derin]', e && e.message);
    return red(res, 502, 'motor');
  }
};
module.exports._ic = { D, hiz10, tohumlar, alanlar, hizmet, yer, alici, rakipMi, sahipSozcukler, ipucuAl, hizOzet, anildi, psiKos, oneriKos, anilmaKos, yerelKos, baslikKos, youtubeKos, calis, yerel, kayitAcik };

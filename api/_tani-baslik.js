'use strict';
// =============================================================================
// Derin ölçümün «baslik» kolu: Final Liste iş 10 (başlık taraması · pazar aşaması). İş kaydı: uzayzihin/recla-bilinc#833.
//
// Ders (tek dayanak): api/_tani-bilgi.json kuralı T0982 · Strategic Marketing · Tao of Marketing · Market Sophistication.
// Soru «Pazar hangi aşamada?» · kural «Pazardaki herkesin başlıklarına bakarak: düz iddia, abartılı iddia, yeni mekanizma.»
// · birebir «You just look at the headlines». Yanıtta Kaynak İzi olarak kural kimliği döner (kaynak_izi: 'T0982').
//
// Ne ölçer: işletmenin kendi sitesinin ve yerel koldaki en çok 3 rakip sitesinin ANA SAYFASINDAN <title>, ilk <h1>, meta
// açıklama okunur; her başlık deterministik sözcük kuralıyla 'duz' | 'abartili' | 'mekanizma' sınıflanır. Pazar aşaması =
// rakip başlıklarının çoğunluğu (1 düz iddia · 2 abartılı iddia · 3 yeni mekanizma); eşitlikte ileri aşama; rakip yoksa
// OLCULEMEDI (neden 'rakip_yok'; yerel kol rakip sayısını ölçmediyse rakip sayısı null ve neden 'yerel_olculmedi'). KABA OKUMADIR: anlam çözümlemesi yok, yalnız sözcük kuralı (yontem: 'sozcuk_kurali').
//
// Ağ: yeni ağ katmanı YOK. Okuma api/tani.js getir'i ile (SSRF kalkanı: özel IP, yönlendirme yalnız aynı alanda, 1,5 MB boyut
// sınırı, süre bütçesi) yapılır; o.getir olarak enjekte edilir. robots.txt rakip sitede de uygulanır.
// SAKLAMA: rakip site adresleri Places içeriğidir (api/_tani-yerel.js SAKLAMA notu) ve kalıcı saklanmaz; bu kol yalnız bellekten
// alır, kayda ve yanıta rakip ADI ya da ADRESİ yazmaz, yalnız sınıf listesi ve sayılar yazar. İşletmenin KENDİ başlık metni
// (kendi sitesi) yanıtta ve kayıtta durabilir.
// =============================================================================

const KAYNAK_IZI = 'T0982';
const RAKIP_EN_COK = 3;
const SITE_MS = 6000;       // site başına süre sınırı (robots + ana sayfa); toplam bütçe tani-derin'in `son` değeri
const EN_AZ_MS = 1500;      // bundan az süre kaldıysa istek yapılmaz
const METIN_SINIR = 200;    // kayda giren her başlık metni en çok bu kadar harf
const HTML_SINIR = 400 * 1024;

// Türkçe eşleştirme: \b YASAK (Türkçe harflerde yanlış sınır); iki taraf aynı katlamadan geçer (depo CLAUDE.md §1-2).
// Sunucuda rcTr* yok: İIı→i, ş→s, ğ→g, ç→c, ö→o, ü→u (+ â î û), küçült.
function katla(s) {
  return String(s == null ? '' : s).normalize('NFC')
    .replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u')
    .replace(/\s+/g, ' ').trim();
}

// Sınır: katlanmış metinde kelime başı/sonu harf-rakam değil (\b yerine). Türkçe ekler EK listesiyle sınırlı kabul edilir:
// 'lider' + 'imiz' eşleşir, 'liderlik' eşleşmez (liderlik koçluğu abartı değildir).
const B = '(?<![a-z0-9])';
const E = '(?![a-z0-9])';
const EK = '(?:i|u|e|a|in|un|nin|nun|de|da|den|dan|te|ta|ten|tan|lar|ler|si|su|leri|lari|ini|ni|ne|na|la|le|im|imiz|umuz|umiz|um|miz|muz|niz|iz|m)?';
const re = kaynak => new RegExp(kaynak);

// 'abartili': üstünlük, birincilik, garanti, yüzde ve sayı vaadi.
const ABARTILI = [
  `${B}en (?:iyi|ucuz|buyuk|buyug|hizli|kaliteli|guvenilir|populer|basarili|cok tercih edilen|onde)${EK}${E}`,
  `${B}(?:1|bir)\\s?numara(?:li|si)?${E}`, `${B}numara\\s?(?:1|bir)${E}`, `${B}(?:no|nr)\\.?\\s?1${E}`, `#\\s?1${E}`, `${B}birinci${EK}${E}`,
  `${B}lider${EK}${E}`, `${B}oncu${EK}${E}`,
  `${B}(?:essiz|rakipsiz|kusursuz|mukemmel|benzersiz|muhtesem|efsane|sampiyon|inanilmaz|harika|ustun)${EK}${E}`,
  `${B}garantili${E}`, `${B}garantisi${E}`, `${B}garanti ed(?:iyor|er|eriz)${E}`,
  `${B}(?:binlerce|milyonlarca)${E}`,
  '%\\s?\\d', '\\d\\s?%', `${B}yuzde\\s?(?:\\d|yuz)`,
  `${B}\\d[\\d.,]*\\s?x${E}`, // 'kat' kalıbı yok: «3 kat bahçeli ev» abartı değildir
  `${B}\\d[\\d.,]*\\s?\\+(?![a-z0-9])`,
  `${B}\\d+\\s?(?:gunde|saatte|dakikada|haftada|ayda)${E}`,
  // İngilizce
  `${B}(?:best|leading|leader|world[- ]class|unbeatable|guaranteed|guarantee|ultimate|unmatched|unrivall?ed|premier|award[- ]winning|finest|greatest|perfect|amazing|incredible)s?${E}`,
  `${B}number\\s?(?:1|one)${E}`, `${B}top[- ]rated${E}`, `${B}\\d[\\d.,]*\\s?times${E}`,
].map(re);

// 'mekanizma': yeni yöntem, teknoloji, sistem, patent, formül, algoritma (neden çalıştığını anlatan yapı).
const MEKANIZMA = [
  `${B}(?:yontem|teknoloji|sistem|patent|formul|algoritma|otomasyon|mekanizma|metod|metot|protokol|bulus)(?:li)?${EK}${E}`,
  `${B}yapay\\s?zeka${EK}${E}`, `${B}yeni\\s?(?:nesil|yontem|teknik|sistem|teknoloji)${EK}${E}`,
  `${B}ozel\\s?(?:formul|yontem|teknik)${EK}${E}`, `${B}bilimsel${E}`,
  `${B}(?:method|methodology|technology|technologies|system|systems|patented|patent[- ]pending|formula|algorithm|proprietary|mechanism|protocol|framework|breakthrough|machine learning)${E}`,
  `${B}ai[- ]powered${E}`, `${B}powered by${E}`,
].map(re);

// Sınıf: 'abartili' önce (üstünlük iddiası), sonra 'mekanizma', yoksa 'duz'; metin boşsa null (ölçülemedi).
function sinifla(metin) {
  const k = katla(metin);
  if (!k) return null;
  if (ABARTILI.some(r => r.test(k))) return 'abartili';
  if (MEKANIZMA.some(r => r.test(k))) return 'mekanizma';
  return 'duz';
}
const ASAMA = { duz: 1, abartili: 2, mekanizma: 3 };
const ASAMA_AD = { 1: 'duz_iddia', 2: 'abartili_iddia', 3: 'yeni_mekanizma' };

// Pazar aşaması: rakip sınıflarının çoğunluğu; eşitlikte ileri aşama. Sınıfı null olanlar sayılmaz.
function asamaBul(siniflar) {
  const say = { 1: 0, 2: 0, 3: 0 };
  let n = 0;
  for (const s of siniflar || []) { if (ASAMA[s]) { say[ASAMA[s]]++; n++; } }
  if (!n) return { durum: 'OLCULEMEDI', neden: 'rakip_okunamadi' };
  let en = 1;
  for (const a of [1, 2, 3]) if (say[a] >= say[en]) en = a;
  return { durum: 'OLCULDU', deger: en, ad: ASAMA_AD[en], dagilim: { duz: say[1], abartili: say[2], mekanizma: say[3] } };
}

// ---------------------------------------------------------------- html okuma (doğrusal, küçük kesit)
const varlik = s => String(s).replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff))).replace(/&#(\d{1,7});/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff)))
  .replace(/&amp;/g, '&');

// ReDoS'suz okuma: yalnız indexOf tabanlı doğrusal tarayıcılar (api/tani.js etiketsiz/metaAl/bloklar kalıbı); regex yalnız ≤2000 harflik kesitte.
const asciiKucuk = h => h.replace(/[A-Z]+/g, x => x.toLowerCase()); // uzunluğu korur (İ iki harfe açılmaz)
const AYRAC = c => c === 62 || c === 32 || c === 9 || c === 10 || c === 13 || c === 47;
function etiketsiz(h) {
  let cikti = '', i = 0;
  for (;;) {
    const b = h.indexOf('<', i);
    if (b < 0) { cikti += h.slice(i); break; }
    cikti += h.slice(i, b) + ' ';
    const k = h.indexOf('>', b);
    if (k < 0) break;
    i = k + 1;
  }
  return cikti;
}
const duzMetin = s => varlik(etiketsiz(String(s))).replace(/\s+/g, ' ').trim().slice(0, METIN_SINIR);
// Blok ayıklama (yorum, script, style, svg): kapanmayan blok sayfa sonunu götürür; her adım ilerler → doğrusal.
function kes(h, ac, kapa, etiketli) {
  const k = asciiKucuk(h); let cikti = '', i = 0;
  for (;;) {
    const b = k.indexOf(ac, i);
    if (b < 0) { cikti += h.slice(i); break; }
    if (etiketli && !AYRAC(k.charCodeAt(b + ac.length))) { cikti += h.slice(i, b + ac.length); i = b + ac.length; continue; }
    cikti += h.slice(i, b) + ' ';
    const c = k.indexOf(kapa, b + ac.length);
    if (c < 0) break;
    if (!etiketli) { i = c + kapa.length; continue; }
    const g = k.indexOf('>', c);
    if (g < 0) break;
    i = g + 1;
  }
  return cikti;
}
// İlk <ad ...>iç</ad>: kapanmayan etikette iç en çok 1000 harf.
function ilkBlok(h, k, ad) {
  const ac = '<' + ad; let i = 0;
  for (;;) {
    const b = k.indexOf(ac, i);
    if (b < 0) return '';
    if (!AYRAC(k.charCodeAt(b + ac.length))) { i = b + ac.length; continue; }
    const g = k.indexOf('>', b);
    if (g < 0) return '';
    const c = k.indexOf('</' + ad, g);
    return duzMetin(h.slice(g + 1, c < 0 ? g + 1001 : Math.min(c, g + 5001)));
  }
}
function baslikCikar(html) {
  let t = String(html || '').slice(0, HTML_SINIR);
  t = kes(t, '<!--', '-->', false); t = kes(t, '<script', '</script', true); t = kes(t, '<style', '</style', true); t = kes(t, '<svg', '</svg', true);
  const k = asciiKucuk(t);
  let aciklama = '', i = 0, n = 0;
  while (n++ < 2000) {
    const b = k.indexOf('<meta', i);
    if (b < 0) break;
    if (!AYRAC(k.charCodeAt(b + 5))) { i = b + 5; continue; }
    const g = k.indexOf('>', b);
    if (g < 0) break;
    i = g + 1;
    const e = t.slice(b, Math.min(g + 1, b + 2000));
    const ad = /(?:name|property)\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(e);
    if (!ad || String(ad[1] || ad[2]).toLowerCase() !== 'description') continue;
    const c = /content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(e);
    if (c) { aciklama = duzMetin(c[1] != null ? c[1] : c[2]); break; }
  }
  return { baslik: ilkBlok(t, k, 'title'), h1: ilkBlok(t, k, 'h1'), aciklama };
}

// Marka ayıklama (yanlış pozitif: «Lider Lojistik», «Formula 1» marka adıdır, iddia değil). Başlığın TAMAMI markaysa sınıf null, neden 'yalniz_marka' (ölçülemedi; sahte 'düz' denmez). Marka: işletme için alan adındaki söz,
// rakip için Places displayName (YALNIZ BELLEK; kayda/yanıta girmez) + alan adındaki söz. İki taraf aynı katlamadan geçer.
const AYIRAC = /\s[|\-–—·:]\s|[|·–—]/;
function markaSozu(adres, kayitliAlan) {
  try { return katla(String(kayitliAlan(new URL(adres).hostname) || '').split('.')[0]).replace(/[^a-z0-9]/g, ''); } catch (e) { return ''; }
}
// Marka: ayraçla ayrılmış her parçanın BAŞINDAKİ ardışık sözcükler katlanıp birleşince markaya eşitse yalnız o baştaki sözcükler atılır;
// parçanın geri kalanı sınıflanır («Lider Lojistik Nakliyat» → «nakliyat»). Parça marka sözüyle başlamıyorsa hiçbir sözcük elenmez
// («Harika | En harika pasta», alan harika.com → ikinci parça «en» ile başlar, abartı kalır).
function bastanAt(parca, markalar) {
  const jet = katla(parca).split(' ').filter(Boolean);
  for (const m of markalar) {
    let acc = '';
    for (let e = 0; e < jet.length && acc.length < m.length; e++) {
      acc += jet[e].replace(/[^a-z0-9]/g, '');
      if (acc === m) return jet.slice(e + 1).join(' ');
    }
  }
  return jet.join(' ');
}
function markasiz(metin, markalar) {
  const ms = markalar.map(m => katla(m).replace(/[^a-z0-9]/g, '')).filter(m => m.length >= 4);
  return String(metin || '').split(AYIRAC).map(p => bastanAt(p, ms)).filter(Boolean).join(' . ');
}

// Sınıflanan metin: başlık + h1; ikisi de boşsa meta açıklama. (Açıklama başlık değildir, yalnız yedektir.)
function sinifMetni(b, markalar) {
  const p = x => markasiz(x, markalar || []);
  return [p(b.baslik), p(b.h1)].filter(Boolean).join(' . ') || p(b.aciklama);
}

// Tek site: robots.txt (izin yoksa okunmaz) + ana sayfa. Dönen neden kodları genel kalır (alan adı yazılmaz).
async function siteOku(adres, son, o, adlar) {
  let u;
  try { u = new URL(adres); } catch (e) { return { ok: false, neden: 'adres' }; }
  const ayniAlan = o.kayitliAlan(u.hostname);
  const bitis = Math.min(son, Date.now() + SITE_MS); // site başına tek bitiş (robots + ana sayfa birlikte)
  const rb = await o.getir(u.origin + '/robots.txt', { kabul: 'text/plain', sinir: 256 * 1024, son: Math.min(bitis, Date.now() + 3000), ayniAlan }).catch(() => ({}));
  const robots = rb && rb.ok && /text\/plain/i.test(rb.tur || '') ? rb.metin : '';
  if (robots && !o.robotsIzin(robots, '/')) return { ok: false, neden: 'robots' };
  const s = await o.getir(u.origin + '/', { son: bitis, ayniAlan }).catch(() => null);
  if (!s || !s.ok) return { ok: false, neden: 'okunamadi' };
  if (s.tur && !/html/i.test(s.tur)) return { ok: false, neden: 'html_degil' };
  const b = baslikCikar(s.metin);
  const metin = sinifMetni(b, [markaSozu(adres, o.kayitliAlan), ...(adlar || [])]);
  return { ok: true, ...b, sinif: sinifla(metin), yalnizMarka: !metin && !!(b.baslik || b.h1 || b.aciklama) };
}

// Rakip site adresleri (Places websiteUri; yalnız bellekte): geçerli http/https, işletmenin kendi alanı değil, alan başına tek.
// adlar: aynı sırada Places displayName (yalnız marka ayıklamak için; kayda/yanıta girmez). Dönen: [{ adres, ad }].
function rakipAdresleri(liste, kendiAlan, kayitliAlan, adlar) {
  const gorulen = new Set([kendiAlan]), cikti = [];
  const dizi = Array.isArray(liste) ? liste : [];
  for (let n = 0; n < dizi.length; n++) {
    let u; try { u = new URL(String(dizi[n])); } catch (e) { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    const a = kayitliAlan(u.hostname);
    if (!a || gorulen.has(a)) continue;
    const ad = Array.isArray(adlar) && typeof adlar[n] === 'string' ? adlar[n] : '';
    gorulen.add(a); cikti.push({ adres: u.origin + '/', ad });
    if (cikti.length >= RAKIP_EN_COK) break;
  }
  return cikti;
}

// site: işletmenin ana sayfası (https://alan/) · rakipSiteleri, rakipAdlari: yerel kolun _gecici_siteler / _gecici_adlar listeleri (bellek)
// yerelOlculdu: yerel kol rakip sayısını ölçtü mü (değilse rakip sayısı null, aşama OLCULEMEDI 'yerel_olculmedi')
// o: { getir, robotsIzin, kayitliAlan } (sınamada sahte). Hiçbir yanıt alanına rakip adı ya da adresi girmez.
async function baslikKos(site, rakipSiteleri, son, o, rakipAdlari, yerelOlculdu = true) {
  const temel = { kaynak: 'sitelerin ana sayfa başlıkları (title, ilk h1, meta açıklama)', kaynak_izi: KAYNAK_IZI, yontem: 'sozcuk_kurali',
    ders: 'Strategic Marketing · Tao of Marketing · Market Sophistication', olculme: null };
  if (son - Date.now() < EN_AZ_MS) return { ...temel, durum: 'OLCULEMEDI', neden: 'sure', olculme: new Date().toISOString() };
  let kendiAlan;
  try { kendiAlan = o.kayitliAlan(new URL(site).hostname); } catch (e) { return { ...temel, durum: 'OLCULEMEDI', neden: 'adres', olculme: new Date().toISOString() }; }
  const rakipler = yerelOlculdu ? rakipAdresleri(rakipSiteleri, kendiAlan, o.kayitliAlan, rakipAdlari) : [];
  const [ben, ...rak] = await Promise.all([siteOku(site, son, o, []), ...rakipler.map(r => siteOku(r.adres, son, o, [r.ad]))]
    .map(p => p.catch(() => ({ ok: false, neden: 'okunamadi' }))));
  const siniflar = rak.map(r => (r.ok ? r.sinif : null));
  const asama = !yerelOlculdu ? { durum: 'OLCULEMEDI', neden: 'yerel_olculmedi' }
    : rakipler.length ? asamaBul(siniflar) : { durum: 'OLCULEMEDI', neden: 'rakip_yok' };
  const isletme = ben.ok
    ? { okundu: true, baslik: ben.baslik, h1: ben.h1, aciklama: ben.aciklama, sinif: ben.sinif }
    : { okundu: false, neden: ben.neden, sinif: null };
  if (ben.ok && ben.sinif == null) isletme.neden = ben.yalnizMarka ? 'yalniz_marka' : 'baslik_bos';
  const olculdu = isletme.sinif != null || asama.durum === 'OLCULDU';
  return {
    ...temel, durum: olculdu ? 'OLCULDU' : 'OLCULEMEDI', neden: olculdu ? null : (ben.ok ? (ben.yalnizMarka ? 'yalniz_marka' : 'baslik_bos') : ben.neden),
    isletme,
    rakip_sayisi: yerelOlculdu ? rakipler.length : null, rakip_okunan: yerelOlculdu ? siniflar.filter(Boolean).length : null,
    rakip_siniflari: siniflar.filter(Boolean), // okunamayan rakip listeye girmez; yalnız sınıf, ad ve adres yok
    pazar_asama: asama, olculme: new Date().toISOString(),
  };
}

module.exports = { baslikKos, sinifla, katla, asamaBul, baslikCikar, rakipAdresleri, siteOku, KAYNAK_IZI, RAKIP_EN_COK };

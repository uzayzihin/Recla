'use strict';
// =============================================================================
// Derin ölçümün «yerel» kolu: Final Liste iş 13 (adla arama ve teyit) + iş 14 (yerel rakip, Haritalar ilk 3).
// İş kaydı: uzayzihin/recla-bilinc#836 (Google AI Ultra aylık kredisi) · #833 (Final Liste System).
//
// Kaynak: Google Places API (New) Text Search, tek uç: POST places.googleapis.com/v1/places:searchText.
// Neden Places, neden Maps grounding değil (resmî sayfalar, 30 Kas 2026 ölçümü):
//   - Gemini «Grounding with Google Maps» yalnız metin + kaynak bağlantısı döner (puan, yorum sayısı, site alanı yok),
//     yalnız İngilizce ve görüntüde «Google Maps» atfı zorunlu → teyit ve rakip sayısı için yapısal veri vermiyor.
//   - Places Text Search Enterprise (websiteUri, rating, userRatingCount) faturalama hesabı başına ayda 1.000 istek
//     ücretsiz, sonrası 1.000 istekte 35 $; aşım Google AI Ultra 20x aylık 100 $ kredisinden düşer.
// Bir ölçüm en çok 3 istek (hepsi tek günlük hakkın ve YEREL_TAVAN kapısının içinde, `istek` sayacına girer):
// (1) adla ara + site alanıyla teyit, (2) teyit olursa aynı türde 5 km içinde ilk 3 rakip (locationBias yalnız tercih; 5 km sınırı
// burada haversine ile süzülür), (3) iş 17: teyitli yerin Place Details yorumları (en çok 3 gerçek yorum gösterilir).
// SAKLAMA: Google Maps Platform şartları Places içeriğinin (ad, adres, puan, yorum sayısı…) kalıcı saklanmasına
// izin vermiyor; yer kimliği (place id) süresiz saklanabilir. Bu yüzden kayda (DB, 90 gün, 24 sa önbellek) yalnız
// yer kimlikleri ve türetilmiş ölçüm (teyit, rakip sayısı, yorumda önde rakip sayısı) yazılır; gösterim anında
// ayrıntı kimlikle canlı çekilir (Place Details). `sade()` yalnız bellek içi karşılaştırma içindir.
// YORUMLAR (iş 17): Google «Derived content» (3.2.3(c)) yorumdan içerik türetmeyi yasaklar; bu yüzden öbek/özet ÇIKARILMAZ, en çok 3
// gerçek yorum olduğu gibi (yazar adı + yazar bağlantısı + Google Maps bağlantısı ile) gösterilir. Yorum metni ve yazar ADI/BAĞLANTISI
// kayda ve kütüğe yazılmaz: `_gecici_yorumlar` yalnız bellek, çağıran yanıta ekler. Kayda yalnız sayılar (yorum_sayisi, gosterilen).
//
// Para kapısı: YEREL_TAVAN (0 ya da yok = kapalı). Açıkken bile hak günlük DB sayacından alınır
// (tani_derin_yerel_hak, göç 0121); DB yoksa kapalı. Anahtar GOOGLE_PLACES_API_KEY yalnız ortamdan, yalnız başlıkta;
// gövdesi, yanıtı ve günlüğü kayda geçmez. Dış isteğe ziyaretçinin kişisel verisi girmez: yalnız site alanından
// türeyen marka sözü, sitede yazan il ve sitede yazan hizmet sözü.
// =============================================================================

const UC = 'https://places.googleapis.com/v1/places:searchText';
// iş 17: Place Details, yalnız gösterilecek yorum alanları (resmî şart: yazar adı + bağlantı + avatar birlikte; photoUri gösterilir, kayda yazılmaz). Ücretli SKU: adı ve fiyatı ████ (resmî belge okunmadı);
// istek aynı günlük hakkın ve YEREL_TAVAN kapısının içinde, istek sayacına girer.
const UC_DETAY = 'https://places.googleapis.com/v1/places/';
const MASKE_YORUM = ['reviews.text', 'reviews.originalText', 'reviews.rating', 'reviews.publishTime',
  'reviews.authorAttribution.displayName', 'reviews.authorAttribution.uri', 'reviews.authorAttribution.photoUri', 'reviews.googleMapsUri'].join(',');
const YORUM_GOSTER = 3, YORUM_HARF = 300;
const ATIF = 'Google yorumlarından';
// Bağlantı beyaz listesi: https ve Google alanları (yazar ve yorum bağlantıları Google'dan gelir; yine de doğrulanır).
function googleBaglanti(u) {
  try { const x = new URL(String(u)); return x.protocol === 'https:' && !x.username && !x.password && /^(?:[a-z0-9-]+\.)*(?:google\.com|goo\.gl)$/.test(x.hostname) ? x.href : null; } catch (e) { return null; }
}
// Avatar adresi: https + Google görsel alanı (googleusercontent.com dahil).
function googleResim(u) {
  try { const x = new URL(String(u)); return x.protocol === 'https:' && !x.username && !x.password && /^(?:[a-z0-9-]+\.)*(?:googleusercontent\.com|google\.com|ggpht\.com|gstatic\.com)$/.test(x.hostname) ? x.href : null; } catch (e) { return null; }
}
// Yorum olduğu gibi: metin tr ise özgün, değilse Google'ın çevirisi (çeviriyse notla). ~300 harfte kırpılır; devamı Google'da.
function yorumSade(y, yerHarita) {
  if (!y || typeof y !== 'object') return null;
  const t = y.text && typeof y.text === 'object' ? y.text : {}, ot = y.originalText && typeof y.originalText === 'object' ? y.originalText : null;
  const ozgunTr = ot && typeof ot.text === 'string' && /^tr(?:-|$)/i.test(String(ot.languageCode || ''));
  const kaynak = ozgunTr ? ot : t;
  let metin = typeof kaynak.text === 'string' ? kaynak.text.trim() : '';
  if (!metin) return null;
  const cevrildi = !ozgunTr && !!ot && !!ot.languageCode && !!t.languageCode && String(ot.languageCode).toLowerCase() !== String(t.languageCode).toLowerCase();
  const harfler = Array.from(metin), kisaltildi = harfler.length > YORUM_HARF;
  if (kisaltildi) metin = harfler.slice(0, YORUM_HARF).join('').replace(/\s+\S*$/, '').trimEnd();
  const a = y.authorAttribution && typeof y.authorAttribution === 'object' ? y.authorAttribution : {};
  const zaman = Date.parse(y.publishTime || '');
  return {
    metin, kisaltildi, cevrildi,
    puan: Number.isFinite(y.rating) && y.rating >= 1 && y.rating <= 5 ? Math.round(y.rating) : null,
    tarih: Number.isFinite(zaman) ? new Date(zaman).toISOString() : null,
    yazar: typeof a.displayName === 'string' ? a.displayName.trim().slice(0, 80) || null : null,
    yazar_uri: googleBaglanti(a.uri),
    yazar_foto: googleResim(a.photoUri),
    harita: googleBaglanti(y.googleMapsUri) || googleBaglanti(yerHarita),
  };
}
const YORUM_EN_AZ_MS = 2500;
const MASKE = [
  'places.id', 'places.displayName', 'places.formattedAddress', 'places.websiteUri', 'places.rating',
  'places.userRatingCount', 'places.primaryType', 'places.primaryTypeDisplayName', 'places.location',
  'places.googleMapsUri', 'places.businessStatus',
].join(',');
const RAKIP_YARICAP_M = 5000;
const RAKIP_SAYI = 3;
const EN_AZ_MS = 6000; // hak yalnız en az bu kadar süre kaldıysa alınır

function km(a, b) {
  const r = x => x * Math.PI / 180, R = 6371;
  const d = Math.sin(r(b.latitude - a.latitude) / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(d));
}
function sade(p) {
  return {
    ad: (p.displayName && p.displayName.text) || null,
    adres: p.formattedAddress || null,
    site: p.websiteUri || null,
    puan: typeof p.rating === 'number' ? p.rating : null,
    yorum: Number.isFinite(p.userRatingCount) ? p.userRatingCount : 0,
    tur: (p.primaryTypeDisplayName && p.primaryTypeDisplayName.text) || p.primaryType || null,
    harita: p.googleMapsUri || null,
    acik: p.businessStatus ? p.businessStatus === 'OPERATIONAL' : null,
  };
}

// Places'ten gelen site adresinin kayıtlı alanı ziyaretçinin girdiği alana eşit mi (www, yol ve dil öneki fark etmez).
function siteEslesir(websiteUri, alan, kayitliAlan) {
  if (!websiteUri) return false;
  try { return kayitliAlan(new URL(websiteUri).hostname) === alan; } catch (e) { return false; }
}

async function ara(zamanli, anahtar, govde, ms) {
  let r;
  try {
    r = await zamanli(UC, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': anahtar, 'x-goog-fieldmask': MASKE },
      body: JSON.stringify({ languageCode: 'tr', regionCode: 'TR', ...govde }),
    }, ms);
  } catch (e) { return { http: 0, hata: e.name === 'AbortError' ? 'zaman' : 'ag', yerler: [] }; }
  if (!r.ok) return { http: r.status, yerler: [] }; // gövde yazılmaz (sır yansıması olmasın)
  const j = await r.json().catch(() => ({}));
  return { http: r.status, yerler: Array.isArray(j.places) ? j.places : [] };
}

// iş 17: bir yerin yorumları (en çok 5 döner). Hata gövdesi yazılmaz.
async function yorumlar(zamanli, anahtar, yerId, ms) {
  let r;
  try {
    r = await zamanli(UC_DETAY + encodeURIComponent(yerId) + '?languageCode=tr&regionCode=TR', {
      method: 'GET', headers: { 'x-goog-api-key': anahtar, 'x-goog-fieldmask': MASKE_YORUM },
    }, ms);
  } catch (e) { return { http: 0, hata: e.name === 'AbortError' ? 'zaman' : 'ag' }; }
  if (!r.ok) return { http: r.status };
  const j = await r.json().catch(() => null);
  return { http: r.status, detay: j && typeof j === 'object' ? j : {} };
}

// alan: kayıtlı alan (bekirzade.com) · aliciSonuc: öneri kolunun sonucu (hizmet, yer) · son: süre sınırı (ms)
// o: { zamanli, kayitliAlan, kayitAcik, hakAl } (sınamada sahte)
async function yerelKos(alan, aliciSonuc, son, o) {
  const tavan = parseInt(process.env.YEREL_TAVAN || '0', 10) || 0;
  if (tavan <= 0) return { durum: 'KAPALI', neden: 'para_kapisi', kapı: 'YEREL_TAVAN=0' };
  const anahtar = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
  if (!anahtar) return { durum: 'KAPALI', neden: 'anahtar_yok' };
  const marka = String(alan || '').split('.')[0].replace(/-/g, ' ').trim();
  if (marka.length < 3) return { durum: 'OLCULEMEDI', neden: 'marka sözü kısa' };
  if (son - Date.now() < EN_AZ_MS) return { durum: 'BEKLIYOR', neden: 'sure' };
  if (!o.kayitAcik()) return { durum: 'KAPALI', neden: 'kayit_yok' }; // sayaç DB'de değilse ücretli çağrı yok
  const h = await o.hakAl(tavan);
  if (!h.ok || h.veri !== true) return { durum: 'BEKLIYOR', neden: h.ok ? 'gunluk_tavan_doldu' : 'kayit_yok' };

  const yer = (aliciSonuc && aliciSonuc.yer) || null;
  const hizmet = ((aliciSonuc && aliciSonuc.hizmet) || [])[0] || null;
  const sorgu = [marka, yer].filter(Boolean).join(' ');
  const kalan = () => Math.max(2000, Math.min(12000, son - Date.now() - 1000));
  const temel = { kaynak: 'Google Places API (New) · Text Search', istek: 0, sorgu, olculme: null };

  // iş 13 · adla ara ve teyit: sonuçlardan sitesi bu alana çıkan kayıt.
  const a = await ara(o.zamanli, anahtar, { textQuery: sorgu, pageSize: 5 }, kalan());
  temel.istek = 1;
  if (a.http !== 200) return { ...temel, durum: 'OLCULEMEDI', neden: a.hata || 'HTTP ' + a.http, olculme: new Date().toISOString() };
  const bulunan = a.yerler.find(p => siteEslesir(p.websiteUri, alan, o.kayitliAlan));
  if (!bulunan) {
    return { ...temel, durum: 'OLCULDU', teyit: false, yer_id: null, aday_sayisi: a.yerler.length, rakip_idler: [],
      rakip_sayisi: null, yorumda_onde_rakip: null,
      neden: a.yerler.length ? 'adla bulunan kayıtların hiçbirinin sitesi bu alan değil' : 'Haritalar\'da bu adla kayıt yok',
      olculme: new Date().toISOString() };
  }
  const isletme = sade(bulunan); // yalnız bellekte

  // iş 14 · yerel rakip: aynı türde (ya da sitedeki hizmet sözüyle) 5 km içinde, Haritalar sırasıyla ilk 3.
  const turSozu = isletme.tur || hizmet;
  let rakipler = [], rakipNeden = null;
  if (!turSozu || !bulunan.location) rakipNeden = 'tür ya da konum yok';
  else if (son - Date.now() < 3000) rakipNeden = 'sure';
  else {
    const r = await ara(o.zamanli, anahtar, {
      textQuery: turSozu, pageSize: RAKIP_SAYI + 2,
      locationBias: { circle: { center: { latitude: bulunan.location.latitude, longitude: bulunan.location.longitude }, radius: RAKIP_YARICAP_M } },
    }, kalan());
    temel.istek = 2;
    if (r.http !== 200) rakipNeden = r.hata || 'HTTP ' + r.http;
    else rakipler = r.yerler
      .filter(p => p.id !== bulunan.id && !siteEslesir(p.websiteUri, alan, o.kayitliAlan))
      .filter(p => p.location && km(bulunan.location, p.location) * 1000 <= RAKIP_YARICAP_M)
      .slice(0, RAKIP_SAYI);
  }
  const olculdu = rakipNeden === null;

  // iş 17 · Google yorumları: en çok 3 gerçek yorum olduğu gibi (bellek); kayda yalnız sayılar. Türetme (öbek, özet) YOK.
  let yorum = null, gecicidil = null;
  if (son - Date.now() < YORUM_EN_AZ_MS) yorum = { durum: 'BEKLIYOR', neden: 'sure' };
  else {
    const y = await yorumlar(o.zamanli, anahtar, bulunan.id, kalan());
    temel.istek++;
    if (y.http !== 200) yorum = { durum: 'OLCULEMEDI', neden: y.hata || 'HTTP ' + y.http };
    else {
      const hepsi = Array.isArray(y.detay.reviews) ? y.detay.reviews : [];
      const goster = hepsi.map(r => yorumSade(r, bulunan.googleMapsUri)).filter(Boolean).slice(0, YORUM_GOSTER);
      yorum = { durum: 'OLCULDU', yorum_sayisi: hepsi.length, gosterilen: goster.length };
      if (goster.length) gecicidil = { atif: ATIF, yorumlar: goster };
    }
  }
  return {
    ...temel, durum: 'OLCULDU', teyit: true, yer_id: bulunan.id, acik: isletme.acik,
    rakip_idler: rakipler.map(p => p.id), rakip_sayisi: olculdu ? rakipler.length : null,
    yorumda_onde_rakip: olculdu && Number.isFinite(bulunan.userRatingCount) ? rakipler.filter(p => (p.userRatingCount || 0) > isletme.yorum).length : null,
    yorum,
    rakip_sozu: turSozu, rakip_yaricap_m: RAKIP_YARICAP_M, rakip_neden: rakipNeden, olculme: new Date().toISOString(),
    // YALNIZ BELLEK (Places içeriği kalıcı saklanmaz): rakip site adresleri başlık koluna (api/_tani-baslik.js) gider.
    // Çağıran (api/tani-derin.js) yaz()/kütük/yanıt öncesi bu alanı ayıklar.
    _gecici_siteler: rakipler.map(p => p.websiteUri || null),
    _gecici_adlar: rakipler.map(p => (p.displayName && p.displayName.text) || null), // yalnız marka ayıklamak için; çağıran ayıklar
    // YALNIZ BELLEK: gerçek yorumlar (metin, yazar adı ve bağlantısı Places içeriğidir); çağıran kayda/kütüğe yazmaz, yanıta
    // «Google yorumlarından» atfıyla ekler.
    _gecici_yorumlar: gecicidil,
  };
}

module.exports = { yerelKos, siteEslesir, sade, km, yorumSade, googleBaglanti, googleResim, MASKE, MASKE_YORUM, UC };

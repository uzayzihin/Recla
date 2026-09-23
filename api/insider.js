'use strict';
// =============================================================================
// /api/insider · recla.app/insider-test sayfasının TEK arka kapısı (Vercel
// serverless, AYNI ORIGIN). İki tür istek alır:
//   tur 'secim' · ziyaretçi "Bunu seçerdim"e dokunduğu AN: seçim, rol, seçime
//                 kadar geçen süre, sıra, dokunulan kimlik → events insider.yanit
//   tur 'kazma' · "Neden?" ya da "Başka?" sorusuna yazılan tek cümle, aynı
//                 yanıt numarasıyla → events insider.kazma
// Seçim tek dokunuşla kaydedilir (rJ8kjd5C · 2. tur: seçip sayfayı kapatan kişi
// veriden düşmesin); kazma cevapları ayrı satırdır, seçim satırı değişmez.
//
// Kalıp teşhis formundan KOPYALANDI, yeniden icat edilmedi (api/teshis.js ·
// api/isletme.js). Neden araya bu katman giriyor (FDoOKmmI, üç gerekçe):
//   1. Tarayıcı yalnız kendi origin'iyle konuşur → CORS yok.
//   2. n8n webhook adresi ve paylaşılan anahtar istemciye inmez.
//   3. Ayrı bir backend gerekmez.
//
// Zincir: tarayıcı → bu uç → n8n `insider-test` (x-recla-secret) → Supabase
// `events` + hello@recla.app bildirimi (Resend).
// Akış: n8n-workflows/insider-test.json (üretici tools/kur/kur_insider.py).
//
// Hata akışı: n8n 2xx + ok:true + event_id → 200 · aksi → 502. SESSİZ BAŞARI
// YASAK (Recla/CLAUDE.md §3): 22 Eyl'de teşhis formunda bir düğüm patladığında
// n8n 2xx + boş gövde döndü; yalnız HTTP koduna bakan sürüm "alındı" yazdırdı.
// Bu yüzden satırın kendisi (event_id) aranır. Aynı yanıt numarası ikinci kez
// gelirse (zaman aşımından sonra "tekrar dene") n8n yeni satır YAZMAZ, var olanın
// numarasını döner; ikinci bildirim de gitmez.
//
// Kişisel veri: sayfa ad, telefon, e-posta İSTEMEZ. IP adresi n8n'e GİTMEZ,
// hiçbir özeti de gitmez; yalnız bu örneğin bellekteki hız sayacında durur.
// Serbest metinde e-posta ya da telefon kalıbı görülürse sunucu o kısmı siler.
//
// Ortam değişkenleri: YENİ env GEREKMEZ (api/isletme.js ile aynı karar).
//   N8N_INSIDER_WEBHOOK_URL  (opsiyonel) yoksa VARSAYILAN_WEBHOOK
//   INSIDER_WEBHOOK_SECRET   (opsiyonel) yoksa TESHIS_WEBHOOK_SECRET
//   · Production: TESHIS_WEBHOOK_SECRET tanımlı (vercel env ls, 23 Eyl 01:5x);
//     n8n'de aynı değer "Recla Teşhis Webhook Header Auth" credential'ında,
//     bu akışın webhook düğümü de onu kullanır.
//   · Preview: değişken BİLEREK boş → geçerli gövde 500 `config`, sayfa
//     "kaydedilemedi" der. Arıza değil; api/teshis.js ve api/isletme.js ile aynı.
// Sır politikası: bu dosyada hiçbir anahtar DEĞERİ yok, yalnız adları geçer.
// =============================================================================

const VARSAYILAN_WEBHOOK = 'https://n8n.recla.app/webhook/insider-test';
// Vercel varsayılanı 10 sn; pay bırakılır. n8n'deki bildirim düğümü 4 sn'de keser, akış
// bu sürenin içinde yanıt verir (2. tur: bildirim 15 sn beklerken uç 9 sn'de kesiyordu).
const N8N_ZAMAN_ASIMI_MS = 9000;
const EN_BUYUK_GOVDE = 4 * 1024;          // fiş: gövde ≤ 4 KB
const EN_UZUN_METIN = 200;                // fiş: serbest cümle en çok 200 karakter
const EN_UZUN_SURE_MS = 24 * 60 * 60 * 1000; // açık kalmış sekme de kaydedilir; bir günü aşan değer ölçüm değil
const HIZ_PENCERESI_MS = 10 * 60 * 1000;
const HIZ_ESIGI = 12;                     // IP başına 10 dakikada en çok 12 istek (örnek başına, en iyi çaba)
const GUN_MS = 24 * 60 * 60 * 1000;
// [TÜRETİLDİ] Tek bir IP'nin günlük ortak tavanı (n8n, 500) doldurup gerçek bir insider'ın
// kaydını o gün için engelleyememesi için: 60 istek/gün << 500. Bir kişi en çok 3 istek atar.
const GUNLUK_IP_ESIGI = 60;
const hizSayaci = new Map();

const TURLER = ['secim', 'kazma'];
const ROLLER = ['isletme', 'kurum', 'diger'];
const DUZENLER = ['yan-yana', 'alt-alta'];
const SIRA_KAYNAKLARI = ['baglanti', 'rastgele'];
const SORULAR = ['neden', 'baska'];

// Yayındaki testler ve seçenekleri. ELLE DÜZENLENMEZ: `python3 tools/kur/kur_insider.py`
// tools/kur/insider/*.json'dan basar; `--kontrol` bu bloğun kaynakla aynı olduğunu sınar.
// "hazırlanıyor" durumundaki test burada YOKTUR: yanıt kabul etmez.
const TESTLER = /*@@TESTLER*/{"mekanizma-adi":{"surum":2,"sinama":false,"secenekler":{"A":"kaynak izi","B":"usta talimatı"}},"sinama":{"surum":2,"sinama":true,"secenekler":{"A":"kurgusal kart A","B":"kurgusal kart B"}}}/*TESTLER@@*/;

function metin(v, enFazla) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, enFazla);
}

// Serbest metin. Sayfa "adınızı yazmayın" der; yine de e-posta ya da telefon kalıbı
// görülürse sunucu o kısmı siler (kişisel veri istenmez, saklanmaz).
function kisiselVeriSil(s) {
  return String(s)
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]{2,}/g, '████')
    .replace(/(?:\+|00)?\d[\d\s().-]{8,}\d/g, '████');
}

function dogrula(govde) {
  const g = govde && typeof govde === 'object' ? govde : {};
  const hatalar = {};

  const tur = metin(g.tur, 8);
  if (TURLER.indexOf(tur) < 0) hatalar.tur = 'tür tanınmadı';

  const test = metin(g.test, 40).toLowerCase();
  const t = Object.prototype.hasOwnProperty.call(TESTLER, test) ? TESTLER[test] : null;
  if (!t) hatalar.test = 'bilinmeyen test';

  const idler = t ? Object.keys(t.secenekler) : [];
  const secim = metin(g.secim, 2).toUpperCase();
  if (!t || idler.indexOf(secim) < 0) hatalar.secim = 'bilinmeyen seçim';

  // Yanıt numarası: sayfanın ürettiği 12 haneli rastgele sayı. Seçim satırını kazma
  // satırlarına bağlar ve "tekrar dene"de çift satırı önler. Kişiyi tanımlamaz.
  const yanit_no = metin(g.yanit_no, 12).toLowerCase();
  if (!/^[0-9a-f]{12}$/.test(yanit_no)) hatalar.yanit_no = 'yanıt no tanınmadı';

  // ?k= kısa etiket: kime gönderildiğini söyler, kişi adı değil. Tanınmazsa atılır
  // (ziyaretçinin elindeki bağlantı bozuk diye seçimi reddetmek yanlış olur).
  const kHam = metin(g.k, 24).toLowerCase();
  const k = /^[a-z0-9][a-z0-9-]{0,23}$/.test(kHam) ? kHam : '';
  const dil = /^en$/i.test(metin(g.dil, 4)) ? 'en' : 'tr';

  const ortak = {
    tur,
    test,
    test_surum: t ? t.surum : null,
    sinama: !!(t && t.sinama),
    secim,
    secim_ad: t && t.secenekler[secim] ? t.secenekler[secim] : '',
    yanit_no,
    k,
  };

  if (tur === 'kazma') {
    const soru = metin(g.soru, 8);
    if (SORULAR.indexOf(soru) < 0) hatalar.soru = 'soru tanınmadı';
    const ham = g.metin === null || g.metin === undefined ? '' : String(g.metin);
    if (ham.length > EN_UZUN_METIN * 2) hatalar.metin = 'çok uzun';
    const cevap = kisiselVeriSil(metin(ham, EN_UZUN_METIN));
    if (!cevap) hatalar.metin = 'boş';
    return { ok: Object.keys(hatalar).length === 0, hatalar, veri: Object.assign(ortak, { soru, metin: cevap, dil }) };
  }

  // Sol → sağ (mobilde üst → alt) sırası: seçeneklerin her biri tam bir kez ("AB" ya da "BA").
  const sira = metin(g.sira, 8).toUpperCase();
  if (!t || sira.length !== idler.length || sira.split('').sort().join('') !== idler.slice().sort().join('')) {
    hatalar.sira = 'sıra tanınmadı';
  }

  const sure = Number(g.sure_ms);
  if (!Number.isFinite(sure) || sure < 0 || sure > EN_UZUN_SURE_MS) hatalar.sure_ms = 'süre tanınmadı';

  const rol = metin(g.rol, 12);
  if (ROLLER.indexOf(rol) < 0) hatalar.rol = 'rol tanınmadı';

  // Oturum özeti: davranış, kimlik değil (dkgzCY1z "sözden çok davranışa bak"). Yalnız sayfanın KVKK
  // satırının saydığı alanlar; listede olmayan hiçbir alan kayda girmez.
  const duzenHam = metin(g.duzen, 10);
  const atamaHam = metin(g.atama, 10);
  const oturum_ozeti = {
    dil,
    duzen: DUZENLER.indexOf(duzenHam) >= 0 ? duzenHam : 'bilinmiyor',
    cip_acilan: Array.isArray(g.cip)
      ? g.cip.map((x) => metin(x, 2).toUpperCase()).filter((x, i, a) => idler.indexOf(x) >= 0 && a.indexOf(x) === i)
      : [],
    sira_kaynagi: SIRA_KAYNAKLARI.indexOf(atamaHam) >= 0 ? atamaHam : 'bilinmiyor',
  };

  return {
    ok: Object.keys(hatalar).length === 0,
    hatalar,
    veri: Object.assign(ortak, {
      sol_sag_sirasi: sira,
      sure_ms: Number.isFinite(sure) ? Math.round(sure) : null,
      rol,
      // Fişin alanı. Seçim anında boştur: cevap yazılırsa aynı yanit_no ile insider.kazma satırında.
      neden: '',
      oturum_ozeti,
    }),
  };
}

function yanit(res, kod, govde) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(govde));
}

function ipAl(req) {
  const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xf || String(req.headers['x-real-ip'] || '') || (req.socket && req.socket.remoteAddress) || 'bilinmiyor';
}

// İki pencere: 10 dakikada 12 ve günde 60. Liste en çok 61 damga tutar (bellek sınırlı).
function hizAsildiMi(ip) {
  const simdi = Date.now();
  const liste = (hizSayaci.get(ip) || []).filter((z) => simdi - z < GUN_MS);
  liste.push(simdi);
  if (liste.length > GUNLUK_IP_ESIGI + 1) liste.splice(0, liste.length - (GUNLUK_IP_ESIGI + 1));
  if (hizSayaci.size > 5000) hizSayaci.clear();
  hizSayaci.set(ip, liste);
  const son = liste.filter((z) => simdi - z < HIZ_PENCERESI_MS).length;
  return son > HIZ_ESIGI || liste.length > GUNLUK_IP_ESIGI;
}

// Vercel, application/json gövdeyi req.body'ye çözer; ham string ya da Buffer gelirse
// burada çözülür. Dönüş: nesne · 'buyuk' · 'bozuk'. Gövdesiz POST'u Vercel {} olarak
// veriyor (önizlemede ölçüldü, 23 Eyl): boş nesne de 'bozuk' sayılır, çünkü bu uçta
// boş gövdenin geçerli bir anlamı yok. 'bozuk' ve 'buyuk' hız sayacına girmez.
function govdeyiOku(req) {
  // Vercel bozuk JSON'da req.body okunurken HATA fırlatıyor (önizlemede ölçüldü 23 Eyl 02:27:
  // gövdesiz 400). Hata burada yakalanır; cevap uçun kendi biçiminde döner.
  let b;
  try { b = req.body; } catch (_) { return 'bozuk'; }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') {
    if (Buffer.byteLength(b, 'utf8') > EN_BUYUK_GOVDE) return 'buyuk';
    try { b = JSON.parse(b); } catch (_) { return 'bozuk'; }
  }
  if (b === null || b === undefined) return 'bozuk';
  if (typeof b !== 'object' || Array.isArray(b)) return 'bozuk';
  if (Object.keys(b).length === 0) return 'bozuk';
  if (Buffer.byteLength(JSON.stringify(b), 'utf8') > EN_BUYUK_GOVDE) return 'buyuk';
  return b;
}

// n8n cevabı: satır gerçekten yazıldı mı? event_id pozitif tam sayı olmalı.
function kayitVarMi(js) {
  if (!js || js.ok !== true) return false;
  const id = Number(js.event_id);
  return Number.isInteger(id) && id > 0;
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return yanit(res, 405, { ok: false, reason: 'method' });
  }
  if (!/application\/json/i.test(String(req.headers['content-type'] || ''))) {
    return yanit(res, 415, { ok: false, reason: 'content_type' });
  }
  // Aynı-origin kapısı: Origin başlığı varsa Host ile eşleşmek zorunda.
  const origin = req.headers.origin;
  if (origin) {
    let host = null;
    try { host = new URL(String(origin)).host; } catch (_) { host = null; }
    if (!host || host !== String(req.headers.host || '')) {
      return yanit(res, 403, { ok: false, reason: 'origin' });
    }
  }

  const govde = govdeyiOku(req);
  if (govde === 'buyuk') return yanit(res, 413, { ok: false, reason: 'body' });
  if (govde === 'bozuk') return yanit(res, 400, { ok: false, reason: 'body' });

  // Hız sınırı bal küpünden ÖNCE: bal küpünü dolduran bot da sayaca girer (öz-denetim 1. tur D4).
  const ip = ipAl(req);
  if (hizAsildiMi(ip)) return yanit(res, 429, { ok: false, reason: 'rate' });

  // Bal küpü: gizli alan yalnız botlar doldurur → sessiz kabul, iletilmez
  // (iki ad: api/teshis.js'te ölçülen tuzak).
  if (metin(govde.website, 10) || metin(govde.web, 10)) {
    return yanit(res, 200, { ok: true, dropped: true });
  }

  const d = dogrula(govde);
  if (!d.ok) return yanit(res, 400, { ok: false, reason: 'validation', hatalar: d.hatalar });

  const url = process.env.N8N_INSIDER_WEBHOOK_URL || VARSAYILAN_WEBHOOK;
  const gizli = process.env.INSIDER_WEBHOOK_SECRET || process.env.TESHIS_WEBHOOK_SECRET;
  if (!gizli) {
    // Kapalı arıza: anahtar yoksa sayfa sessizce "kaydedildi" DEMEZ.
    console.error('insider: yapılandırma eksik', { gizli: false, url: !!url });
    return yanit(res, 500, { ok: false, reason: 'config' });
  }

  const yuk = {
    ...d.veri,
    meta: { submitted_at: new Date().toISOString() },
  };

  const ctrl = new AbortController();
  const zamanlayici = setTimeout(() => ctrl.abort(), N8N_ZAMAN_ASIMI_MS);
  const t0 = Date.now();
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-recla-secret': gizli },
      body: JSON.stringify(yuk),
      signal: ctrl.signal,
    });
    const ham = await r.text();
    let js = {};
    try { js = JSON.parse(ham); } catch (_) { js = {}; }
    // n8n'in günlük ortak tavanı (rate_total) IP hız sınırından ayrı söylenir: biri birkaç
    // dakika, öbürü İstanbul gece yarısına kadar sürer (sayfa iki ayrı cümle basar).
    if (r.status === 429) return yanit(res, 429, { ok: false, reason: js && js.reason === 'rate_total' ? 'rate_total' : 'rate' });
    if (!r.ok) {
      console.error('insider: n8n HTTP', r.status, ham.slice(0, 300));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    if (!kayitVarMi(js)) {
      console.error('insider: n8n 2xx ama kayıt işareti yok', r.status, ham.slice(0, 300));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    const bildirim = js.notify || {};
    console.log('insider: kaydedildi', JSON.stringify({
      tur: d.veri.tur, test: d.veri.test, secim: d.veri.secim, event_id: js.event_id, tekrar: js.tekrar === true,
      bildirim: bildirim.sent === true, bildirim_id: bildirim.provider_id || null,
      sure_ms: Date.now() - t0,
    }));
    // Sonuç ziyaretçiye GÖSTERİLMEZ (yanlılık); yalnız "kaydedildi" işareti döner.
    return yanit(res, 200, { ok: true, success: true });
  } catch (e) {
    console.error('insider: n8n erişilemedi', e && e.name, e && e.message);
    return yanit(res, 502, { ok: false, reason: 'upstream' });
  } finally {
    clearTimeout(zamanlayici);
  }
}

module.exports = handler;
module.exports.dogrula = dogrula;
module.exports.govdeyiOku = govdeyiOku;
module.exports.kayitVarMi = kayitVarMi;
module.exports.kisiselVeriSil = kisiselVeriSil;
module.exports.TESTLER = TESTLER;

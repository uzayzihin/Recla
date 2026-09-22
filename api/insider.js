'use strict';
// =============================================================================
// /api/insider · recla.app/insider-test sayfasının TEK arka kapısı (Vercel
// serverless, AYNI ORIGIN). Ziyaretçi iki karttan birini seçer; seçim, rol,
// seçime kadar geçen süre ve isteğe bağlı tek cümle buradan n8n'e gider.
//
// Kalıp teşhis formundan KOPYALANDI, yeniden icat edilmedi (api/teshis.js ·
// api/isletme.js). Neden araya bu katman giriyor (FDoOKmmI, üç gerekçe):
//   1. Tarayıcı yalnız kendi origin'iyle konuşur → CORS yok.
//   2. n8n webhook adresi ve paylaşılan anahtar istemciye inmez.
//   3. Ayrı bir backend gerekmez.
//
// Zincir: tarayıcı → bu uç → n8n `insider-test` (x-recla-secret) → Supabase
// `events` (type insider.yanit) + hello@recla.app bildirimi (Resend).
// Akış: n8n-workflows/insider-test.json (üretici tools/kur/kur_insider.py).
//
// Hata akışı: n8n 2xx + ok:true + event_id → 200 · aksi → 502. SESSİZ BAŞARI
// YASAK (Recla/CLAUDE.md §3): 22 Eyl'de teşhis formunda bir düğüm patladığında
// n8n 2xx + boş gövde döndü; yalnız HTTP koduna bakan sürüm "alındı" yazdırdı.
// Bu yüzden satırın kendisi (event_id) aranır.
//
// Kişisel veri: sayfa ad, telefon, e-posta İSTEMEZ. IP adresi n8n'e GİTMEZ,
// hiçbir özeti de gitmez; yalnız bu örneğin bellekteki hız sayacında durur.
// "Neden" alanında e-posta ya da telefon kalıbı görülürse sunucu o kısmı siler.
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
const N8N_ZAMAN_ASIMI_MS = 9000;          // Vercel varsayılanı 10 sn; pay bırakılır
const EN_BUYUK_GOVDE = 4 * 1024;          // fiş: gövde ≤ 4 KB
const EN_UZUN_NEDEN = 200;                // fiş: "neden" en çok 200 karakter
const EN_UZUN_SURE_MS = 24 * 60 * 60 * 1000; // açık kalmış sekme de kaydedilir; bir günü aşan değer ölçüm değil
const HIZ_PENCERESI_MS = 10 * 60 * 1000;
const HIZ_ESIGI = 12;                     // IP başına 10 dakikada en çok 12 gönderim (örnek başına, en iyi çaba)
const hizSayaci = new Map();

const ROLLER = ['isletme', 'kurum', 'diger'];
const KANALLAR = ['buton', 'ayrilis']; // 'ayrilis' 23 Eyl 02:4x'ten beri sayfadan gelmez (eski istemci için tolerans)
const DUZENLER = ['yan-yana', 'alt-alta'];

// Yayındaki testler ve seçenekleri. ELLE DÜZENLENMEZ: `python3 tools/kur/kur_insider.py`
// tools/kur/insider/*.json'dan basar; `--kontrol` bu bloğun kaynakla aynı olduğunu sınar.
// "hazırlanıyor" durumundaki test burada YOKTUR: yanıt kabul etmez.
const TESTLER = /*@@TESTLER*/{"mekanizma-adi":{"surum":2,"sinama":false,"secenekler":{"A":"kaynak izi","B":"usta talimatı"}},"sinama":{"surum":1,"sinama":true,"secenekler":{"A":"kurgusal kart A","B":"kurgusal kart B"}}}/*TESTLER@@*/;

function metin(v, enFazla) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, enFazla);
}

// "Neden" alanı serbest metin. Sayfa "adını yazma" der; yine de e-posta ya da
// telefon kalıbı görülürse sunucu o kısmı siler (kişisel veri istenmez, saklanmaz).
function kisiselVeriSil(s) {
  return String(s)
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]{2,}/g, '████')
    .replace(/(?:\+|00)?\d[\d\s().-]{8,}\d/g, '████');
}

function dogrula(govde) {
  const g = govde && typeof govde === 'object' ? govde : {};
  const hatalar = {};

  const test = metin(g.test, 40).toLowerCase();
  const t = Object.prototype.hasOwnProperty.call(TESTLER, test) ? TESTLER[test] : null;
  if (!t) hatalar.test = 'bilinmeyen test';

  const idler = t ? Object.keys(t.secenekler) : [];
  const secim = metin(g.secim, 2).toUpperCase();
  if (!t || idler.indexOf(secim) < 0) hatalar.secim = 'bilinmeyen seçim';

  // Sol → sağ (mobilde üst → alt) sırası: seçeneklerin her biri tam bir kez ("AB" ya da "BA").
  const sira = metin(g.sira, 8).toUpperCase();
  if (!t || sira.length !== idler.length || sira.split('').sort().join('') !== idler.slice().sort().join('')) {
    hatalar.sira = 'sıra tanınmadı';
  }

  const sure = Number(g.sure_ms);
  if (!Number.isFinite(sure) || sure < 0 || sure > EN_UZUN_SURE_MS) hatalar.sure_ms = 'süre tanınmadı';

  const rol = metin(g.rol, 12);
  if (ROLLER.indexOf(rol) < 0) hatalar.rol = 'rol tanınmadı';

  const nedenHam = g.neden === null || g.neden === undefined ? '' : String(g.neden);
  if (nedenHam.length > EN_UZUN_NEDEN * 2) hatalar.neden = 'çok uzun';
  const neden = kisiselVeriSil(metin(nedenHam, EN_UZUN_NEDEN));

  // ?k= kısa etiket: kime gönderildiğini söyler, kişi adı değil. Tanınmazsa atılır
  // (ziyaretçinin elindeki bağlantı bozuk diye seçimi reddetmek yanlış olur).
  const kHam = metin(g.k, 24).toLowerCase();
  const k = /^[a-z0-9][a-z0-9-]{0,23}$/.test(kHam) ? kHam : '';

  // Oturum özeti: davranış, kimlik değil (dkgzCY1z "sözden çok davranışa bak").
  const kanalHam = metin(g.kanal, 10);
  const duzenHam = metin(g.duzen, 10);
  const yanitHam = metin(g.yanit_no, 16).toLowerCase();
  const onceki = Number(g.onceki);
  const oturum_ozeti = {
    dil: /^en$/i.test(metin(g.dil, 4)) ? 'en' : 'tr',
    duzen: DUZENLER.indexOf(duzenHam) >= 0 ? duzenHam : 'bilinmiyor',
    cip_acilan: Array.isArray(g.cip)
      ? g.cip.map((x) => metin(x, 2).toUpperCase()).filter((x, i, a) => idler.indexOf(x) >= 0 && a.indexOf(x) === i)
      : [],
    kanal: KANALLAR.indexOf(kanalHam) >= 0 ? kanalHam : 'buton',
    yanit_no: /^[0-9a-f]{8,16}$/.test(yanitHam) ? yanitHam : '',
    onceki: Number.isInteger(onceki) && onceki >= 0 ? Math.min(onceki, 99) : 0,
  };

  return {
    ok: Object.keys(hatalar).length === 0,
    hatalar,
    veri: {
      test,
      test_surum: t ? t.surum : null,
      sinama: !!(t && t.sinama),
      secim,
      secim_ad: t && t.secenekler[secim] ? t.secenekler[secim] : '',
      sol_sag_sirasi: sira,
      sure_ms: Number.isFinite(sure) ? Math.round(sure) : null,
      rol,
      neden,
      k,
      oturum_ozeti,
    },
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

function hizAsildiMi(ip) {
  const simdi = Date.now();
  const liste = (hizSayaci.get(ip) || []).filter((z) => simdi - z < HIZ_PENCERESI_MS);
  liste.push(simdi);
  if (hizSayaci.size > 5000) hizSayaci.clear();
  hizSayaci.set(ip, liste);
  return liste.length > HIZ_ESIGI;
}

// Vercel, application/json gövdeyi req.body'ye çözer; ham string ya da Buffer gelirse
// burada çözülür. Dönüş: nesne · 'buyuk' · 'bozuk'. (api/isletme.js ile aynı; boş gövde
// burada 'bozuk' sayılır, çünkü bu uçta boş gövdenin geçerli bir anlamı yok.)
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
    if (r.status === 429) return yanit(res, 429, { ok: false, reason: 'rate' });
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
      test: d.veri.test, secim: d.veri.secim, event_id: js.event_id,
      bildirim: bildirim.sent === true, bildirim_id: bildirim.provider_id || null,
      sure_ms: Date.now() - t0,
    }));
    // Sonuç ziyaretçiye GÖSTERİLMEZ (yanlılık, UavVPv1V); yalnız "kaydedildi" işareti döner.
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

'use strict';
// =============================================================================
// /api/isletme — "İşletmeni yaz" kutusunun TEK arka kapısı (Vercel serverless,
// AYNI ORIGIN). Ziyaretçi işletme + şehir yazar, ders kimlikli teşhis döner.
// Plan: v9.1 §6 (büyü, mod A) · v3 §7.1 (girişsiz uç kararları).
//
// Neden araya bu katman giriyor (ders FDoOKmmI, üç gerekçe birebir):
//   1. Tarayıcı yalnız kendi origin'iyle konuşur → CORS yok.
//   2. n8n webhook adresi ve paylaşılan anahtar istemciye inmez; Claude API
//      anahtarı ise hiç bu tarafta değil, n8n credential'ında durur.
//   3. Ayrı bir backend gerekmez.
//
// Hata akışı (aynı kart): n8n 2xx + ok:true → 200 · aksi → 502 + genel mesaj;
// ayrıntı YALNIZ sunucu logunda (console.error).
//
// Zincirin ikinci yarısı: n8n akışı `n8n-workflows/isletme-tanisi.json`
// (üretici `$/Robotlar/site/skills/isletme-tanisi/kur.py`). Günlük sert tavan
// (200/gün · IP başına 3/gün) orada, akışın kalıcı sayacında; buradaki sınır
// yalnız ani sel içindir (Vercel örneği başına bellekte, en iyi çaba).
//
// Ortam değişkenleri: YENİ env GEREKMEZ, ama sıfır env ile de çalışmaz.
//   N8N_ISLETME_WEBHOOK_URL   (opsiyonel) yoksa VARSAYILAN_WEBHOOK kullanılır → adres
//                             gerçekten kodda, Vercel'e yazılması gerekmiyor
//   ISLETME_WEBHOOK_SECRET    (opsiyonel) yoksa TESHIS_WEBHOOK_SECRET kullanılır
//
// ⚠️ Paylaşılan anahtar ŞART ve bilerek şart: n8n webhook'u Header Auth ile korunuyor.
// Anahtarsız çalışan bir sürüm, herkesin Recla'nın Claude bütçesini harcayabildiği bir
// uç demek olurdu. Bu yüzden anahtar yoksa uç 200 dönmez, 500 `config` döner.
//   · Production: `TESHIS_WEBHOOK_SECRET` TANIMLI (ölçüldü 22 Eyl 17:4x, `vercel env ls`:
//     "TESHIS_WEBHOOK_SECRET · Encrypted · Production"). Aynı değer n8n'de
//     `Recla Teşhis Webhook Header Auth` credential'ında; bu akışın webhook düğümü de
//     AYNI credential'ı kullanıyor. `api/teshis.js` de aynı değişkeni okuyor ve
//     üretimde n8n kapısını geçtiği ölçüldü (01-DURUM 22 Eyl: "kapı OK").
//   · Preview: değişken BİLEREK boş (önizlemeden gerçek çağrı düşmesin) → 500 `config`.
//     Bu bir arıza değil, `api/teshis.js` ile aynı davranış.
// Sır politikası: bu dosyada hiçbir anahtar DEĞERİ yok, yalnız adları geçer.
// =============================================================================

const crypto = require('crypto');

const VARSAYILAN_WEBHOOK = 'https://n8n.recla.app/webhook/isletme-tanisi';
const N8N_ZAMAN_ASIMI_MS = 26000;   // n8n içindeki Claude çağrısı 25 sn'de kesilir
const EN_BUYUK_GOVDE = 4 * 1024;    // iki alan; 4 KB'ı aşan gövde bu form değildir
const EN_UZUN_ALAN = 120;
// Ani sel koruması. GÜNLÜK tavan n8n'de (3/IP · 200 toplam); burası ondan GEVŞEK
// olmalı, yoksa "4. çağrıda 429" sebebi karışır ve kapı hangi katmanın
// reddettiğini söylemez.
const SEL_PENCERESI_MS = 2 * 60 * 1000;
const SEL_ESIGI = 6;
const selSayaci = new Map();

function metin(v, enFazla) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, enFazla);
}

// isletme + sehir zorunlu, site opsiyonel (plan v9.1 §6: "işletme + şehir (+ site)").
function dogrula(govde) {
  const g = govde && typeof govde === 'object' ? govde : {};
  const hatalar = {};
  const isletme = metin(g.isletme, EN_UZUN_ALAN);
  const sehir = metin(g.sehir, 80);
  const site = metin(g.site, 200);

  if (isletme.length < 2 || !/[\p{L}\p{N}]/u.test(isletme)) hatalar.isletme = 'İşletmenin adını yaz.';
  if (sehir.length < 2 || !/[\p{L}\p{N}]/u.test(sehir)) hatalar.sehir = 'Şehri yaz.';
  if (site && !/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(site.replace(/^https?:\/\//i, ''))) {
    hatalar.site = 'Site adresi tanınmadı.';
  }
  return { ok: Object.keys(hatalar).length === 0, hatalar, veri: { isletme, sehir, site } };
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

// IP'nin kendisi n8n'e GİTMEZ. Paylaşılan sırla anahtarlanmış kısa özet gider:
// sayaç çalışır, adres hiçbir yerde durmaz (plan v3 §7.1: girişsiz aşamada
// ad/e-posta/site istenmez, saklanmaz).
function ipOzeti(ip, gizli) {
  return crypto.createHmac('sha256', String(gizli)).update(String(ip)).digest('hex').slice(0, 24);
}

function selAsildiMi(ip) {
  const simdi = Date.now();
  const liste = (selSayaci.get(ip) || []).filter((t) => simdi - t < SEL_PENCERESI_MS);
  liste.push(simdi);
  if (selSayaci.size > 5000) selSayaci.clear();
  selSayaci.set(ip, liste);
  return liste.length > SEL_ESIGI;
}

// Vercel, Content-Type: application/json gövdeyi req.body'ye çözer. Ham string ya
// da Buffer gelirse burada çözülür. Dönüş: nesne · 'buyuk' · 'bozuk'
function govdeyiOku(req) {
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') {
    if (b.length > EN_BUYUK_GOVDE) return 'buyuk';
    try { b = JSON.parse(b); } catch (_) { return 'bozuk'; }
  }
  if (b === null || b === undefined) return {};
  if (typeof b !== 'object' || Array.isArray(b)) return 'bozuk';
  if (JSON.stringify(b).length > EN_BUYUK_GOVDE) return 'buyuk';
  return b;
}

// Sessiz başarı yasak (CLAUDE.md §3 · api/teshis.js'te ölçülen tuzak): n8n
// `responseMode: responseNode` ile kurulu, bir düğüm patladığında 2xx + boş gövde
// dönebiliyor. Bu yüzden HTTP kodu YETMEZ; teşhisin kendisi aranır.
function teshisMi(js) {
  if (!js || js.ok !== true || !js.teshis || typeof js.teshis !== 'object') return false;
  const t = js.teshis;
  return !!t.is_tipi && typeof t.is_tipi.sektor === 'string'
    && !!t.farkindalik && !!t.sofistikasyon && !!t.cita_gerekce
    && Array.isArray(t.gostergeler) && t.gostergeler.length === 3
    && !!t.proje && !!t.teklif_15sn && !!t.paket
    && Array.isArray(t.uyarilar) && t.uyarilar.length === 2;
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

  // Bal küpü: gizli alan yalnız botlar doldurur → sessiz kabul, iletilmez.
  // İKİ AD, `api/teshis.js`'teki ölçülmüş tuzak yüzünden: eski sayfa `website`,
  // üretici `web` gönderiyor.
  if (metin(govde.website, 10) || metin(govde.web, 10)) {
    return yanit(res, 200, { ok: true, dropped: true });
  }

  const ip = ipAl(req);
  if (selAsildiMi(ip)) return yanit(res, 429, { ok: false, reason: 'rate' });

  const d = dogrula(govde);
  if (!d.ok) return yanit(res, 400, { ok: false, reason: 'validation', hatalar: d.hatalar });

  const url = process.env.N8N_ISLETME_WEBHOOK_URL || VARSAYILAN_WEBHOOK;
  const gizli = process.env.ISLETME_WEBHOOK_SECRET || process.env.TESHIS_WEBHOOK_SECRET;
  if (!gizli) {
    // Kapalı arıza: yapılandırma yoksa kutu sessizce "teşhis yok" DEMEZ.
    console.error('isletme: yapılandırma eksik', { gizli: false, url: !!url });
    return yanit(res, 500, { ok: false, reason: 'config' });
  }

  const yuk = {
    isletme: d.veri.isletme,
    sehir: d.veri.sehir,
    site: d.veri.site,
    ip_hash: ipOzeti(ip, gizli),
    meta: {
      submitted_at: new Date().toISOString(),
      user_agent: metin(req.headers['user-agent'], 200),
      page: metin(govde.kaynak, 300) || 'https://recla.app/',
    },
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

    // Günlük tavan n8n'de tutulur; ziyaretçiye aynı kodla döner.
    if (r.status === 429) {
      console.log('isletme: günlük tavan', js && js.reason);
      return yanit(res, 429, { ok: false, reason: 'rate' });
    }
    if (r.status === 400) return yanit(res, 400, { ok: false, reason: 'validation' });
    if (!r.ok) {
      console.error('isletme: n8n HTTP', r.status, ham.slice(0, 500));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    if (!teshisMi(js)) {
      console.error('isletme: n8n 2xx ama teşhis yok', r.status, ham.slice(0, 500));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    const olcum = js.olcum || {};
    console.log('isletme: teşhis verildi', {
      sure_ms: Date.now() - t0, model: olcum.model,
      cikis_jeton: olcum.cikis_jeton, onbellek_okuma: olcum.onbellek_okuma,
    });
    return yanit(res, 200, {
      ok: true,
      teshis: js.teshis,
      olcum: { model: olcum.model || null, sure_ms: Date.now() - t0 },
    });
  } catch (e) {
    console.error('isletme: n8n erişilemedi', e && e.name, e && e.message);
    return yanit(res, 502, { ok: false, reason: 'upstream' });
  } finally {
    clearTimeout(zamanlayici);
  }
}

// Claude çağrısı ölçümde 10,9-12,8 sn sürüyor; Vercel'in 10 sn varsayılanı bunu
// keser. Node işlevi için süre bu alandan bildirilir (vercel.json'a DOKUNULMADI,
// o dosya başka oturumun sahipliğinde).
module.exports = handler;
module.exports.config = { maxDuration: 30 };
module.exports.dogrula = dogrula;
module.exports.govdeyiOku = govdeyiOku;
module.exports.teshisMi = teshisMi;
module.exports.ipOzeti = ipOzeti;

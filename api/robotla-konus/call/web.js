'use strict';
// =============================================================================
// /api/robotla-konus/call/web · recla.app/robotla-konus sayfasının TEK arka kapısı
// (Vercel serverless, AYNI ORIGIN). Tarayıcıdaki Vapi Web SDK'sı bu adrese
// `new Vapi(<boş>, location.origin + '/api/robotla-konus')` ile yönlenir; SDK'nın
// yaptığı TEK istek `POST {taban}/call/web`'dir (SDK 2.7.1 kaynağı okundu: başka
// uç çağrısı yok). Vapi'nin kendi belgesi bu kalıbı "proxy server" diye veriyor.
//
// Neden bu katman (ders FDoOKmmI, üç gerekçe birebir):
//   1. Tarayıcı yalnız kendi origin'iyle konuşur → CORS yok.
//   2. Vapi ÖZEL anahtarı ve n8n adresi istemciye inmez. Özel anahtar bu tarafta da
//      yok: n8n credential'ında ("Recla Vapi API"). Tarayıcıya ne anahtar, ne kısa
//      ömürlü jeton, ne de public key gider; yalnız açılmış görüşmenin katılım adresi.
//   3. Ayrı bir backend gerekmez.
//
// Tarayıcının gönderdiği gövde (asistan kimliği, süre, istem) BİLEREK YOK SAYILIR:
// hangi asistanın, kaç saniye konuşacağı n8n akışında sabittir (vapi-web.json).
// Sert tavanlar (a0GjG6td) n8n'de; defter Supabase events, işlem kilidi altında (static data yok):
// görüşme ≤ 180 sn · IP özeti başına günde 2 · toplam günde 30. Aynı anda görüşme sınırı Vapi hesabınınki
// (dolunca n8n 429 "mesgul" döner; görüşme bitince hemen boşalır).
// Buradaki sınır yalnız ani sel içindir (örnek başına bellekte, dakikada 4).
//
// Ortam değişkenleri: YENİ env YOK. `TESHIS_WEBHOOK_SECRET` (Production'da tanımlı,
// api/isletme.js ve api/teshis.js ile aynı) n8n webhook'unun Header Auth anahtarıdır.
// Preview'da BİLEREK boş → 500 `config` (önizlemeden gerçek görüşme açılmasın).
// Kill switch: `vapi_araci.py kapat --uygula` (skill) → n8n `vapi-web` pasif, bu uç 502 döner, sayfa
// "şu an açılamadı" der. Süren görüşme sunucudan KESİLEMEZ (asistanda istemci denetimi kapalı: ziyaretçi
// SDK ile robota söz söyletemesin diye); en geç 180 sn'de kendiliğinden biter.
// Sır politikası: bu dosyada hiçbir anahtar DEĞERİ yok, yalnız adları geçer.
// =============================================================================

const crypto = require('crypto');

const VARSAYILAN_WEBHOOK = 'https://n8n.recla.app/webhook/vapi-web';
const N8N_ZAMAN_ASIMI_MS = 20000;
const EN_BUYUK_GOVDE = 8 * 1024;
const SEL_PENCERESI_MS = 60 * 1000;
const SEL_ESIGI = 4;
const selSayaci = new Map();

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

// IP'nin kendisi n8n'e GİTMEZ; paylaşılan sırla anahtarlanmış kısa özet gider.
function ipOzeti(ip, gizli) {
  return crypto.createHmac('sha256', String(gizli)).update('robotla-konus:' + String(ip)).digest('hex').slice(0, 24);
}

function selAsildiMi(ip) {
  const simdi = Date.now();
  const liste = (selSayaci.get(ip) || []).filter((t) => simdi - t < SEL_PENCERESI_MS);
  liste.push(simdi);
  if (selSayaci.size > 5000) selSayaci.clear();
  selSayaci.set(ip, liste);
  return liste.length > SEL_ESIGI;
}

function govdeBuyukMu(req) {
  const b = req.body;
  if (b === null || b === undefined) return false;
  const s = Buffer.isBuffer(b) ? b.length : (typeof b === 'string' ? b.length : JSON.stringify(b).length);
  return s > EN_BUYUK_GOVDE;
}

// SDK'nın katılmak için okuduğu alanlar: id · webCallUrl · artifactPlan · assistant.voice.provider · transport.callToken
function webCallMi(w) {
  return !!w && typeof w === 'object' && typeof w.id === 'string' && /^https:\/\//.test(String(w.webCallUrl || ''));
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return yanit(res, 405, { ok: false, reason: 'method' });
  }
  if (!/application\/json/i.test(String(req.headers['content-type'] || ''))) {
    return yanit(res, 415, { ok: false, reason: 'content_type' });
  }
  // Aynı-origin kapısı: TARAYICI POST'ta Origin gönderir ve sayfa betiği onu değiştiremez; başka
  // bir sitedeki sayfa bu uçtan görüşme açamaz. Tarayıcı DIŞI bir istemci (curl, betik) Origin
  // başlığını elle yazıp bu kapıdan GEÇER (ölçüldü 23 Eyl 2. tur: önizlemede elle Origin → 403 değil
  // 500 config). Asıl sınır n8n'deki tavanlardır: bir betik IP başına günde 2, hepsi birlikte günde 30
  // görüşmeden fazlasını açamaz; ama o 30'u tüketirse gerçek ziyaretçi "sınır doldu" görür.
  let host = null;
  try { host = new URL(String(req.headers.origin || '')).host; } catch (_) { host = null; }
  if (!host || host !== String(req.headers.host || '')) {
    return yanit(res, 403, { ok: false, reason: 'origin' });
  }
  if (govdeBuyukMu(req)) return yanit(res, 413, { ok: false, reason: 'body' });

  const ip = ipAl(req);
  if (selAsildiMi(ip)) return yanit(res, 429, { ok: false, reason: 'rate' });

  const url = process.env.N8N_VAPI_WEB_WEBHOOK_URL || VARSAYILAN_WEBHOOK;
  const gizli = process.env.TESHIS_WEBHOOK_SECRET;
  if (!gizli) {
    console.error('robotla-konus: yapılandırma eksik', { gizli: false });
    return yanit(res, 500, { ok: false, reason: 'config' });
  }

  const yuk = {
    ip_hash: ipOzeti(ip, gizli),
    meta: {
      istek_zamani: new Date().toISOString(),
      user_agent: String(req.headers['user-agent'] || '').slice(0, 200),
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
    if (r.status === 429) {
      const neden = ['rate_ip', 'rate_total', 'mesgul'].includes(js && js.reason) ? js.reason : 'rate';
      console.log('robotla-konus: tavan', neden);
      return yanit(res, 429, { ok: false, reason: neden });
    }
    if (r.status < 200 || r.status >= 300) {
      console.error('robotla-konus: n8n HTTP', r.status, ham.slice(0, 300));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    if (!js || js.ok !== true || !webCallMi(js.webCall)) {
      console.error('robotla-konus: n8n 2xx ama görüşme yok', r.status, ham.slice(0, 300));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    console.log('robotla-konus: görüşme açıldı', { call_id: js.webCall.id, sure_ms: Date.now() - t0 });
    // SDK cevabın kendisini webCall nesnesi olarak okur (sarmalayıcı yok).
    return yanit(res, 200, js.webCall);
  } catch (e) {
    console.error('robotla-konus: n8n erişilemedi', e && e.name, e && e.message);
    return yanit(res, 502, { ok: false, reason: 'upstream' });
  } finally {
    clearTimeout(zamanlayici);
  }
}

module.exports = handler;
module.exports.config = { maxDuration: 25 };
module.exports.ipOzeti = ipOzeti;
module.exports.webCallMi = webCallMi;

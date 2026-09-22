// /api/teshis — recla.app/teshis formu → n8n /webhook/teshis-formu
//
// Neden bu katman var (KARAR-kurulum-form.md §b3, ders kaydı FDoOKmmI):
//   1) tarayıcı n8n'e doğrudan gitmez (CORS yok),
//   2) n8n adresi ve paylaşılan anahtar istemciye inmez (yalnız ortam değişkeni),
//   3) ayrı bir backend gerekmez (Vercel Node fonksiyonu, aynı origin).
// Hata akışı: n8n 2xx → 200 {success:true}; n8n 4xx/5xx ya da ağ hatası → 502 + genel
// mesaj; ayrıntı YALNIZ sunucu günlüğüne yazılır.
//
// Ortam değişkenleri (Vercel → Settings → Environment Variables):
//   N8N_TESHIS_WEBHOOK_URL  (isteğe bağlı) tam adres; yoksa N8N_WEBHOOK_URL kökü + /webhook/teshis-formu;
//                           o da yoksa VARSAYILAN_WEBHOOK (https://n8n.recla.app/webhook/teshis-formu)
//   N8N_TESHIS_SECRET       (isteğe bağlı) n8n Webhook düğümüne Header Auth eklenirse aynı değer;
//                           yoksa başlık boş gider ve n8n tarafında doğrulama yoktur
'use strict';

const SINIR = { ad: 80, telefon: 24, isletme: 120, eposta: 120, kaynak: 300, web: 200 };
const TEL = /^\+\d{10,15}$/;
const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const KONTROL = /[\x00-\x1f\x7f]/g;
const VARSAYILAN_WEBHOOK = 'https://n8n.recla.app/webhook/teshis-formu';

function metin(v, n) {
  return String(v == null ? '' : v).replace(KONTROL, ' ').trim().slice(0, n);
}

// Türkiye numaraları E.164'e: 05xx… → +905xx…; 5xx… → +905xx…; 90… → +90…; 00 → +
function telefonNormalize(t) {
  let x = metin(t, SINIR.telefon).replace(/[^\d+]/g, '');
  if (x.startsWith('00')) x = '+' + x.slice(2);
  if (/^0\d{10}$/.test(x)) x = '+90' + x.slice(1);
  else if (/^5\d{9}$/.test(x)) x = '+90' + x;
  else if (/^90\d{10}$/.test(x)) x = '+' + x;
  return x;
}

function govdeOku(req) {
  return new Promise((resolve) => {
    if (req.body !== undefined && req.body !== null) {
      if (typeof req.body === 'string') { try { return resolve(JSON.parse(req.body)); } catch (_) { return resolve(null); } }
      return resolve(req.body);
    }
    let d = '';
    req.setEncoding('utf8');
    req.on('data', (c) => { d += c; if (d.length > 20000) { d = ''; req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : null); } catch (_) { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}

function cevap(res, kod, obj) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return cevap(res, 405, { success: false });
  }
  const b = (await govdeOku(req)) || {};
  if (typeof b !== 'object') return cevap(res, 400, { success: false });

  // Bal küpü: gizli "web" alanını yalnız botlar doldurur → sessizce "başarılı", hiçbir yere gitmez.
  if (metin(b.web, SINIR.web)) return cevap(res, 200, { success: true });

  const ad = metin(b.ad, SINIR.ad);
  const isletme = metin(b.isletme, SINIR.isletme);
  const eposta = metin(b.eposta, SINIR.eposta).toLowerCase();
  const telefon = telefonNormalize(b.telefon);

  const hatali = [];
  if (ad.length < 2) hatali.push('ad');
  if (isletme.length < 2) hatali.push('isletme');
  if (!TEL.test(telefon)) hatali.push('telefon');
  if (eposta && !EPOSTA.test(eposta)) hatali.push('eposta');
  if (hatali.length) return cevap(res, 400, { success: false, alanlar: hatali });

  // Adres sır değil (n8n kökü index.html'de zaten açık); ortam değişkeni yalnız taşınabilirlik için.
  const kok = process.env.N8N_WEBHOOK_URL ? String(process.env.N8N_WEBHOOK_URL).replace(/\/+$/, '') : '';
  const url = process.env.N8N_TESHIS_WEBHOOK_URL || (kok ? kok + '/webhook/teshis-formu' : VARSAYILAN_WEBHOOK);

  const veri = {
    ad,
    telefon,
    isletme,
    eposta: eposta || null,
    iys_eposta: b.iys_eposta === true && !!eposta,
    dil: b.dil === 'en' ? 'en' : 'tr',
    kaynak: metin(b.kaynak, SINIR.kaynak) || 'https://recla.app/teshis',
    ulke: metin(req.headers && req.headers['x-vercel-ip-country'], 8) || null,
    alindi: new Date().toISOString(),
  };

  const ac = new AbortController();
  const sayac = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-recla-teshis-key': process.env.N8N_TESHIS_SECRET || '' },
      body: JSON.stringify(veri),
      signal: ac.signal,
    });
    if (!r.ok) {
      const m = (await r.text().catch(() => '')).slice(0, 300);
      console.error('[teshis] n8n ' + r.status + ': ' + m);
      return cevap(res, 502, { success: false });
    }
    return cevap(res, 200, { success: true });
  } catch (e) {
    console.error('[teshis] n8n erişilemedi: ' + (e && e.name === 'AbortError' ? 'zaman aşımı (9 sn)' : (e && e.message)));
    return cevap(res, 502, { success: false });
  } finally {
    clearTimeout(sayac);
  }
};

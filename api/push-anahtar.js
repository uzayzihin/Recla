'use strict';
// GET /api/push-anahtar — Web Push aboneliği için VAPID AÇIK anahtarı (Bildirim Robotu, 0095).
// Açık anahtar sır değildir; özel anahtar yalnız robotun kasasında (Robotlar/motor/kasa.sh vapid-ozel).
// Ortam: VAPID_PUBLIC_KEY (Vercel · recla · Production; kullanıcı adımı). Yoksa ya da biçimi yanlışsa
// kapalı arıza: 500 {ok:false, reason:'config'} — sayfa "anahtar henüz kurulmadı" der, abone olmaz.
// Biçim: base64url, 65 baytlık sıkıştırılmamış P-256 noktası (87 karakter, 0x04 ile başlar → "B").

const BICIM = /^B[A-Za-z0-9_-]{86}$/;

function yaz(res, kod, govde) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(govde));
}

function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return yaz(res, 405, { ok: false, reason: 'method' });
  }
  const anahtar = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  if (!BICIM.test(anahtar)) return yaz(res, 500, { ok: false, reason: 'config' });
  return yaz(res, 200, { ok: true, anahtar });
}

module.exports = handler;
module.exports.BICIM = BICIM;
module.exports.config = { maxDuration: 5 };

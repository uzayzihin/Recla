'use strict';
// =============================================================================
// /api/teshis — recla.app/teshis formunun TEK arka kapısı (Vercel serverless,
// AYNI ORIGIN). Kaynak karar: iç karar dosyası KARAR-kurulum-form §b3.
//
// Neden araya bu katman giriyor (ders FDoOKmmI, üç gerekçe birebir):
//   1. Tarayıcı yalnız kendi origin'iyle konuşur → CORS yok.
//   2. n8n webhook adresi ve gizli anahtar istemciye inmez
//      (N8N_WEBHOOK_URL, TESHIS_WEBHOOK_SECRET yalnız Vercel ortamında durur).
//   3. Ayrı bir backend gerekmez.
//
// Hata akışı (aynı kart): n8n 2xx → 200 {ok:true} · n8n 4xx/5xx ya da ağ
// hatası → 502 + genel mesaj; ayrıntı YALNIZ sunucu logunda (console.error).
//
// index.html fireScan() fetch iskeleti kopyalandı (POST · JSON · !ok → hata),
// ADRESİ kopyalanmadı: halka açık form n8n'e doğrudan gidemez (§b3 2. uyarı).
//
// Ortam değişkenleri (Vercel → Project → Settings → Environment Variables):
//   N8N_WEBHOOK_URL        https://n8n.recla.app/webhook/teshis-formu
//   TESHIS_WEBHOOK_SECRET  n8n ortamındaki aynı değer (x-recla-secret başlığı)
//   CAL_BOOKING_URL        (opsiyonel) Cal.com 15 dk etkinlik bağlantısı
// Sır politikası: bu dosyada hiçbir anahtar DEĞERİ yok, yalnız adları geçer.
// =============================================================================

const N8N_ZAMAN_ASIMI_MS = 8000;      // Vercel varsayılan süre 10 sn; pay bırakılır
const EN_BUYUK_GOVDE = 8 * 1024;      // form en çok 13 alan; 8 KB'ı aşan gövde form değildir
const HIZ_PENCERESI_MS = 10 * 60 * 1000;
const HIZ_ESIGI = 6;                  // 10 dakikada IP başına en fazla 6 gönderim
const hizSayaci = new Map();          // örnek (instance) başına, en iyi çaba

function metin(v, enFazla) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, enFazla);
}

// Telefonu E.164'e çevirir. Türkiye yazımları: "0535 207 26 06" · "+90 535 207 26 06"
// · "5352072606" · "0090 535..." · "+90 0535..." (fazla sıfır). TR alan kodu 2xx–4xx
// (sabit) ya da 5xx (mobil), 10 hane. Yabancı numara yalnız + ile verilirse kabul.
// Dönüş: normalize numara ya da null (tanınmadı).
function telefonNormalle(ham) {
  let s = String(ham === null || ham === undefined ? '' : ham).trim();
  if (!s) return null;
  s = s.replace(/[\s().\- ]/g, '');
  if (/^00\d+$/.test(s)) s = '+' + s.slice(2);            // 0090... → +90...
  if (/^\+?900\d{10}$/.test(s)) s = '+90' + s.replace(/^\+?900/, ''); // +90 0535... → +90535...
  if (/^\+?90\d{10}$/.test(s)) s = '+' + s.replace(/^\+/, '');        // 90535... → +90535...
  else if (/^0\d{10}$/.test(s)) s = '+90' + s.slice(1);   // 0535... → +90535...
  else if (/^[2-5]\d{9}$/.test(s)) s = '+90' + s;         // 535... (10 hane) → +90535...
  if (!/^\+[1-9]\d{7,14}$/.test(s)) return null;          // E.164 dışı
  if (s.startsWith('+90') && !/^\+90[2-5]\d{9}$/.test(s)) return null; // TR biçimi dışı
  return s;
}

// '' = verilmedi (opsiyonel alan) · null = verildi ama tanınmadı · aksi = normalize adres
function epostaNormalle(ham) {
  const s = metin(ham, 254).toLowerCase();
  if (!s) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null;
}

// Web sitesi adresi (DKS §AY-ek AYe1, 13 Eki: teşhis iş ortağının sitesine bakar; BitpU5y9 ASR:5 «add your email address and then
// your website URL»). Şemasız yazım kabul (başına https şeması eklenir); yalnız http/https, noktalı ana bilgisayar adı.
// '' = verilmedi · null = verildi ama tanınmadı · aksi = normalize adres. Bal küpü adları (`web`, `website`) bu alan İÇİN KULLANILMAZ.
function siteNormalle(ham) {
  let s = metin(ham, 300);
  if (!s) return '';
  if (/\s/.test(s)) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  let u;
  try { u = new URL(s); } catch (_) { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+$/u.test(host) || /\.\d+$/.test(host) && !/[a-z]/i.test(host.replace(/\./g, ''))) return null;
  const yol = u.pathname === '/' ? '' : u.pathname;
  return (u.protocol + '//' + u.host + yol + u.search).slice(0, 200);
}

// Alan kuralları: KARAR §b1 — 3 zorunlu (ad · telefon · işletme) + 1 opsiyonel (e-posta).
// DKS §AY-ek: + web sitesi adresi ya da "Sitem yok" kutusu. Seçimi FORM zorunlu tutar (teshis/prototip-form.js); burada
// yalnız biçim denetlenir (eski gövdeler ve sitesiz talepler kırılmasın): verilen adres tanınmazsa hata.

function dogrula(govde) {
  const g = govde && typeof govde === 'object' ? govde : {};
  const hatalar = {};
  const ad = metin(g.ad, 80);
  const isletme = metin(g.isletme, 120);
  const telefon = telefonNormalle(g.telefon);
  const eposta = epostaNormalle(g.eposta);

  if (ad.length < 2 || !/\p{L}/u.test(ad)) hatalar.ad = 'Adını yaz.';
  if (!telefon) hatalar.telefon = 'Telefon numarası tanınmadı. Örnek: 0535 207 26 06';
  if (isletme.length < 2 || !/[\p{L}\p{N}]/u.test(isletme)) hatalar.isletme = 'İşletmenin adını yaz.';
  if (eposta === null) hatalar.eposta = 'E-posta adresi tanınmadı.';
  const sitem_yok = g.sitem_yok === true || g.sitem_yok === 'true' || g.sitem_yok === 'on' || g.sitem_yok === 1;
  const site_adresi = sitem_yok ? '' : siteNormalle(g.site_adresi);
  if (site_adresi === null) hatalar.site_adresi = 'Web sitesi adresi tanınmadı.';

  // İYS kutusu (KARAR §b2): opsiyonel, işaretsiz. Adres yoksa onay yazılamaz.
  const kutu = g.iys_eposta === true || g.iys_eposta === 'true' || g.iys_eposta === 'on' || g.iys_eposta === 1;
  const iys_eposta = kutu && !!eposta;

  return {
    ok: Object.keys(hatalar).length === 0,
    hatalar,
    veri: { ad, telefon, isletme, eposta: eposta || '', iys_eposta, site_adresi: site_adresi || '', sitem_yok },
  };
}

// ── Form sürüm 2 (S3 huni iskeleti §2a · onarım fişi 13 Eki: K12 e-posta zorunlu · 3 soru · rıza) ──
// 4 adımlı teşhis TALEBİ formu: (1) sektör (2) darboğaz (3) ekip (4) ad · soyad · e-posta · telefon ·
// işletme · şehir · site adresi ya da "Sitem yok" · rıza. Kaynak İzi: FDoOKmmI ASR:124 "Then we need their
// first and last name and email." · QQgT5OU0 ASR:121 "So they specify the industry, the bottleneck, and the
// business size." · DKS §AY-ek (site adresi + "Sitem yok"). Sürüm 1 (bugünkü tek adımlı form) DEĞİŞMEDİ:
// `form_surum` yoksa eski kurallar geçer, böylece yeni form yayına girene dek canlı form kırılmaz.
// Site adresi alanının adı `site_adresi`: `website` ve `web` BAL KÜPÜ adları (aşağıda), gerçek alan olamaz.
// siteNormalle: #173'ün tanımı (yukarıda, tek tanım; 22da735c).

function evet(v) { return v === true || v === 'true' || v === 'on' || v === 1; }

function dogrula2(govde) {
  const g = govde && typeof govde === 'object' ? govde : {};
  const hatalar = {};
  const ad = metin(g.ad, 80);
  const soyad = metin(g.soyad, 80);
  const eposta = epostaNormalle(g.eposta);
  const telefon = telefonNormalle(g.telefon);
  const isletme = metin(g.isletme, 120);
  const sehir = metin(g.sehir, 80);
  const sektor = metin(g.sektor, 120);
  const darbogaz = metin(g.darbogaz, 120);
  const ekip = metin(g.ekip, 120);
  const sitem_yok = evet(g.sitem_yok);
  const site_adresi = sitem_yok ? '' : siteNormalle(g.site_adresi);
  const riza = evet(g.riza);

  if (ad.length < 2 || !/\p{L}/u.test(ad)) hatalar.ad = 'Adını yaz.';
  if (soyad.length < 2 || !/\p{L}/u.test(soyad)) hatalar.soyad = 'Soyadını yaz.';
  if (!eposta) hatalar.eposta = eposta === '' ? 'E-posta adresini yaz.' : 'E-posta adresi tanınmadı.';
  if (!telefon) hatalar.telefon = 'Telefon numarası tanınmadı. Örnek: 0535 207 26 06';
  if (isletme.length < 2 || !/[\p{L}\p{N}]/u.test(isletme)) hatalar.isletme = 'İşletmenin adını yaz.';
  if (sehir.length < 2 || !/\p{L}/u.test(sehir)) hatalar.sehir = 'Şehri yaz.';
  if (!sektor) hatalar.sektor = 'Sektörü seç.';
  if (!darbogaz) hatalar.darbogaz = 'Seni en çok tıkayan yeri seç.';
  if (!ekip) hatalar.ekip = 'Ekip büyüklüğünü seç.';
  if (site_adresi === null) hatalar.site_adresi = 'Site adresi tanınmadı.';
  else if (!sitem_yok && !site_adresi) hatalar.site_adresi = 'Site adresini yaz ya da "Sitem yok"u işaretle.';
  if (!riza) hatalar.riza = 'Devam etmek için onay kutusunu işaretle.';

  return {
    ok: Object.keys(hatalar).length === 0,
    hatalar,
    veri: {
      form_surum: 2, ad, soyad, eposta: eposta || '', telefon, isletme, sehir, sektor, darbogaz, ekip,
      site_adresi: site_adresi || '', sitem_yok, iys_eposta: evet(g.iys_eposta) && !!eposta,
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
  const liste = (hizSayaci.get(ip) || []).filter((t) => simdi - t < HIZ_PENCERESI_MS);
  liste.push(simdi);
  if (hizSayaci.size > 5000) hizSayaci.clear();           // bellek sınırı (en iyi çaba)
  hizSayaci.set(ip, liste);
  return liste.length > HIZ_ESIGI;
}

// Vercel, Content-Type: application/json gövdeyi req.body'ye çözer. Ham string ya da
// Buffer gelirse burada çözülür. Dönüş: nesne · 'buyuk' · 'bozuk'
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

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return yanit(res, 405, { ok: false, reason: 'method' });
  }
  if (!/application\/json/i.test(String(req.headers['content-type'] || ''))) {
    return yanit(res, 415, { ok: false, reason: 'content_type' });
  }
  // Aynı-origin kapısı: Origin başlığı varsa Host ile eşleşmek zorunda.
  // (recla.app ve Vercel önizleme adresleri kendi host'larıyla otomatik eşleşir.)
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
  // İKİ AD: eski `teshis.html` `website`, üretici (`kur_k.py` FORM_JS) `web` gönderiyor.
  // Tek ada bağlamak bal küpünü sessizce ölü bırakıyordu (ölçüldü 22 Eyl, F1).
  if (metin(govde.website, 10) || metin(govde.web, 10)) {
    return yanit(res, 200, { ok: true, success: true, dropped: true });
  }

  const ip = ipAl(req);
  if (hizAsildiMi(ip)) return yanit(res, 429, { ok: false, reason: 'rate' });

  const surum2 = govde.form_surum === 2 || govde.form_surum === '2';
  const d = surum2 ? dogrula2(govde) : dogrula(govde);
  if (!d.ok) return yanit(res, 400, { ok: false, reason: 'validation', hatalar: d.hatalar });

  const url = process.env.N8N_WEBHOOK_URL;
  const gizli = process.env.TESHIS_WEBHOOK_SECRET;
  if (!url || !gizli) {
    // Kapalı arıza: yapılandırma yoksa form sessizce "alındı" DEMEZ (CLAUDE.md §3).
    console.error('teshis: yapılandırma eksik', { N8N_WEBHOOK_URL: !!url, TESHIS_WEBHOOK_SECRET: !!gizli });
    return yanit(res, 500, { ok: false, reason: 'config' });
  }
  // Rıza metninin sürüm adı SUNUCU sabitidir, istemciden gelmez (0087 aydinlatma_surumu deseni). Metin
  // [RESMİ] belge fişinden; sürüm tanımlı değilse sürüm 2 formu kapalı arızayla durur (rızasız kayıt yok).
  const riza_surumu = metin(process.env.TESHIS_RIZA_SURUMU, 80);
  if (surum2 && !riza_surumu) {
    console.error('teshis: TESHIS_RIZA_SURUMU tanımsız; sürüm 2 formu kayıt açmaz');
    return yanit(res, 500, { ok: false, reason: 'config' });
  }
  const booking_url = metin(process.env.CAL_BOOKING_URL, 300) || null;

  const yuk = {
    ...d.veri,
    dil: /^en$/i.test(metin(govde.dil, 5)) ? 'en' : 'tr',   // sayfanın o anki dili (üretici gönderiyor)
    booking_url,
    meta: {
      submitted_at: new Date().toISOString(),
      user_agent: metin(req.headers['user-agent'], 200),
      referer: metin(req.headers.referer, 300),
      // Formun bulunduğu sayfa. F1'den sonra form kökte (`/`), `/teshis` oraya 308 ile döner;
      // üretici `kaynak` alanında gerçek adresi gönderiyor, yoksa kök varsayılır.
      page: metin(govde.kaynak, 300) || 'https://recla.app/',
      olay_yer: /^[a-z][a-z0-9_]{0,39}$/.test(String(govde.olay_yer || '')) ? govde.olay_yer : '',
    },
  };

  if (surum2) yuk.riza = { verildi: true, zaman: yuk.meta.submitted_at, surum: riza_surumu };

  const ctrl = new AbortController();
  const zamanlayici = setTimeout(() => ctrl.abort(), N8N_ZAMAN_ASIMI_MS);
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
    if (!r.ok) {
      console.error('teshis: n8n HTTP', r.status, ham.slice(0, 500));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    // ⚠️ 2xx YETMEZ. ÖLÇÜLDÜ 22 Eyl: akış `responseMode: responseNode` ile kurulu; bir düğüm
    // patladığında (canlıda Postgres "Host not found") n8n yine 2xx + BOŞ gövde döndü. Yalnız
    // HTTP koduna bakan sürüm, hiçbir şey kaydedilmemişken ziyaretçiye "Alındı" yazdırdı —
    // tam olarak CLAUDE.md §3'ün yasakladığı sessiz başarı. Akışın "Respond OK" düğümü
    // `{ok:true, lead_id, …}` basar; işaret yoksa bu bir arızadır.
    if (js.ok !== true) {
      console.error('teshis: n8n 2xx ama başarı işareti yok', r.status, ham.slice(0, 500));
      return yanit(res, 502, { ok: false, reason: 'upstream' });
    }
    console.log('teshis: alındı', { existed: js.existed === true, email_sent: !!(js.email && js.email.sent) });
    // `ok` ve `success` AYNI anlamda, ikisi de basılır: eski `teshis.html` `ok`e bakıyordu,
    // üreticinin sayfası (`kur_k.py` FORM_JS) `j.success !== true` ise hata gösteriyor.
    // Tek ad bırakmak, gönderim başarılıyken ziyaretçiye "Gönderilemedi" yazdırıyordu.
    return yanit(res, 200, {
      ok: true,
      success: true,
      booking_url,
      existed: js.existed === true,
      email: { sent: !!(js.email && js.email.sent) },
    });
  } catch (e) {
    console.error('teshis: n8n erişilemedi', e && e.name, e && e.message);
    return yanit(res, 502, { ok: false, reason: 'upstream' });
  } finally {
    clearTimeout(zamanlayici);
  }
}

module.exports = handler;
module.exports.telefonNormalle = telefonNormalle;
module.exports.epostaNormalle = epostaNormalle;
module.exports.dogrula = dogrula;
module.exports.dogrula2 = dogrula2;
module.exports.siteNormalle = siteNormalle;
module.exports.govdeyiOku = govdeyiOku;

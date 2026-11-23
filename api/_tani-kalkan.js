'use strict';
// =============================================================================
// /api/tani kalkanı · uzayzihin/recla-bilinc#591 (5 açık) ve #596 (karar katmanı istemciye açılmaz).
//
// Kaynak İzi dayanakları (AA = AI Automation; K = Masters/ai-automation/Live-Captions&Screens/AI Automation/
// (06) 5. Previous AI Awareness Cycles; ham dosya 00-ALTYAZI-yerel.vtt):
//  1 kalıcı hız sınırı · ████ birebir ders sözü bulunamadı (AA'da "rate limit" geçen her satır sağlayıcı
//    kotası; ölçüm: grep -rniE 'rate.?limit|brute.?force' AA .vtt). Dolaylı: AA · Build An AI Security Alert
//    System That Never Sleeps [01M61H114TQB72Z7T5QE70Y6DC] :1330 «But I hit it over 40 times today. So
//    that's why I have go I've been locked out of using it» (T0081) · AA · Loops For Agentic Systems
//    [01M3RZF8R7XQ1W065YDQMAMMQ9] :1258 «we are talking about the cost per run times» (T0707).
//  2 köken denetimi betikle aşılır → karar yolu üye kapısının arkasında; DB çağrıları sunucu imzalı.
//    AA · How-to Run A Website Security Check [01M61GZ681SGKF76CQSKB77S99] :1642 «Token should be sent in
//    the heathers of that webhook to make sure that only your website back end can actually send that
//    data» · 01-EKRAN.md:2948 «Access control tested» · The Reader #596 «Recla kaynak izi karar sitemine
//    sadece recla ulsabilir». Köken denetimi kalır ama güvenlik sayılmaz (CORS açıklaması derste yok: ████).
//  3 başkasının sitesine istek → kayıtlı alan adı başına günlük canlı okuma + 24 sa önbellek + ana sayfa
//    yönlendirmesi yalnız aynı kayıtlı alan içinde. AA · Security Alert System :1327 «if you hit it once a
//    day is fine» (T0081; ders bir veri API'si için, başkasının sitesi için birebir söz ████).
//  4 maliyet → günlük toplam tavan + acil durdurma (tani_ayar.durdur). AA · Security Check :1900 «Make sure
//    you specify a max cap. So no matter what happens» · AA · AI Graph Engineering [01M3RZCYF6S3M3NRZT99AFYSCM]
//    :2752 «That kill switch must be easily accessible for you, for the admin, not for anyone.» · Security
//    Check :2023 «And then the website goes into maintenance mode».
//  5 istatistik ucu kalkar; toplu oranlar yalnız yöneticiye (service_role). AA · Security Check :2920 «those
//    websites should only be visible by users that have the admin role» · :2938 «That would reveal the
//    existence of that page.» (T0109).
// Sınır sayıları (IP ya da IPv6 /64 başına 10/gün, alan 3/gün, toplam 300/gün, üye 20 strateji/gün) [yazarın];
// ders sayı vermiyor, tavanı The Reader yazar (tani_ayar sütunları, göç gerektirmeden değişir).
//
// Kapalıyken açık değil, kapalı: yayında (VERCEL_ENV production/preview) imza anahtarı ya da kayıt yoksa canlı
// okuma yapılmaz (503 kapali). Vercel dışında da varsayılan kapalı değil yalnız VERCEL/VERCEL_ENV yoksa (yerel test).
// =============================================================================

const crypto = require('node:crypto');
const net = require('node:net');
const OGREN = require('./_tani-ogren.js');

// Varsayılan kapalı (denetim 23 Kas, orta): Vercel'de (VERCEL=1, her ortam) ya da VERCEL_ENV varken yayında sayılır;
// yalnız bellek sınırıyla açık çalışma için açık söz gerekir: TANI_YEREL=1 ve Vercel dışı.
const yayinda = () => !(process.env.TANI_YEREL === '1' && !process.env.VERCEL) && !!(process.env.VERCEL || process.env.VERCEL_ENV);
const anahtarVar = () => !!(process.env.TANI_IMZA_ANAHTARI || '');

// Kayıtlı alan (yaklaşık): a.b.ornek.com → ornek.com · x.ornek.com.tr → ornek.com.tr. Alt alan adı çeşitlemesi
// hedef başına sınırı aşamasın diye. Tam kamu sonek listesi değil; ikinci düzey ülke sonekleri kapsanır.
const IKINCI = new Set(['com', 'net', 'org', 'gov', 'edu', 'co', 'ac', 'gen', 'web', 'bel', 'av', 'k12', 'biz', 'info', 'tv', 'name', 'pol', 'tsk', 'mil', 'dr', 'bbs', 'tel', 'nom', 'or', 'ne', 'go', 'gob', 'gv', 'mus', 'ltd', 'plc', 'me']);
// Herkesin alt alan adı açabildiği barındırma sonekleri (kamu sonek listesinin özel bölümünden, sık olanlar):
// her müşteri sitesi ayrı sayılır; yoksa bütün vercel.app siteleri tek sayacı paylaşır (denetim 23 Kas, orta).
const OZEL_SONEK = ['vercel.app', 'netlify.app', 'github.io', 'gitlab.io', 'pages.dev', 'workers.dev', 'web.app', 'firebaseapp.com', 'herokuapp.com', 'onrender.com', 'fly.dev', 'railway.app', 'blogspot.com', 'wordpress.com', 'wixsite.com', 'myshopify.com', 'squarespace.com', 'webflow.io', 'framer.website', 'carrd.co', 'azurewebsites.net', 'cloudfront.net', 'appspot.com', 'ticimax.com', 'ideasoft.com.tr', 'tsoft.com.tr', 'business.site', 'sites.google.com'];
function kayitliAlan(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (net.isIP(h)) return h; // IP adresi kendi başına hedeftir
  const p = h.split('.').filter(Boolean);
  const ozel = OZEL_SONEK.find(o => h.endsWith('.' + o));
  if (ozel) return p.slice(-(ozel.split('.').length + 1)).join('.');
  if (p.length <= 2) return p.join('.');
  const n = p[p.length - 1].length === 2 && IKINCI.has(p[p.length - 2]) ? 3 : 2;
  return p.slice(-n).join('.');
}

// Ziyaretçi IP'si: Vercel'in kendi yazdığı başlık önce (istemci x-forwarded-for'u uyduramaz).
function ipAl(req) {
  const h = req.headers || {};
  return String(h['x-real-ip'] || h['x-vercel-forwarded-for'] || h['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}
// Ham IP kayda yazılmaz: anahtarlı özet (64 hex).
// IPv6'da tek bağlantı /64 bloğunun tamamını kullanabilir: sayaç /64 önekine yazılır (denetim 23 Kas, yüksek).
function ipAnahtari(ip) {
  const s = String(ip || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (m) return m[1];
  if (net.isIPv6(s)) {
    const [bas, son = ''] = s.split('::');
    const a = bas ? bas.split(':') : [], b = son ? son.split(':') : [];
    const tam = s.includes('::') ? [...a, ...Array(8 - a.length - b.length).fill('0'), ...b] : a;
    return tam.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
  }
  return s;
}
const ipOzet = ip => crypto.createHmac('sha256', process.env.TANI_IMZA_ANAHTARI || 'yerel').update('ip|' + ipAnahtari(ip)).digest('hex');

// Önbellek anahtarı: alan adı (www'süz) + yol; sorgu ve parça yok.
function onbellekAnahtari(u) {
  const host = u.hostname.toLowerCase().replace(/\.+$/, '').replace(/^www\./, '');
  return (u.protocol + '//' + host + (u.port ? ':' + u.port : '') + (u.pathname || '/').replace(/\/+$/, '')).slice(0, 600);
}

// Canlı okuma hakkı. Dönüş: { ok:true, onbellek|null, yerel? } ya da { ok:false, neden: kapali|durdu|ip|alan|toplam }.
async function hakAl(ip, u) {
  if (!anahtarVar()) return yayinda() ? { ok: false, neden: 'kapali', iz: 'TANI_IMZA_ANAHTARI yok' } : { ok: true, onbellek: null, yerel: true };
  const p_ip = ipOzet(ip), p_alan = kayitliAlan(u.hostname), p_anahtar = onbellekAnahtari(u);
  const w = await OGREN.rpc('tani_hak_al', { p_ip, p_alan, p_anahtar, ...OGREN.imzala('hak|' + p_ip + '|' + p_alan + '|' + p_anahtar) }, { zorunlu: true });
  if (!w.ok || !w.veri) return yayinda() ? { ok: false, neden: 'kapali', iz: w.neden || 'boş yanıt' } : { ok: true, onbellek: null, yerel: true, iz: w.neden };
  const v = w.veri;
  if (v.ok) return { ok: true, onbellek: v.onbellek && typeof v.onbellek === 'object' ? v.onbellek : null };
  if (v.neden === 'imza' || v.neden === 'girdi') return { ok: false, neden: 'kapali', iz: v.neden };
  return { ok: false, neden: ['durdu', 'ip', 'alan', 'toplam'].includes(v.neden) ? v.neden : 'kapali' };
}

async function onbellekYaz(u, tarama) {
  if (!anahtarVar()) return { ok: false, neden: 'anahtar yok' };
  const { imzaZaman, imza, ...temiz } = tarama || {};
  const p_anahtar = onbellekAnahtari(u);
  return OGREN.rpc('tani_onbellek_yaz', { p_anahtar, p_tarama: temiz, ...OGREN.imzala('onbellek|' + p_anahtar) }, { zorunlu: true });
}

// Üye kapısı (#596): karar yolu (strateji, sonuç) yalnız Recla üyesinin oturum jetonuyla. Jeton Supabase'e
// sorulur (/auth/v1/user); service role kullanılmaz (T0097 «Don't give the service role key»).
async function uyeDogrula(req) {
  const m = /^Bearer ([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+)$/.exec(String((req.headers || {}).authorization || ''));
  if (!m || m[1].length > 4096) return { ok: false };
  const ac = new AbortController(); const z = setTimeout(() => ac.abort(), 4000);
  try {
    const r = await fetch(`${OGREN.SUPA_URL}/auth/v1/user`, { signal: ac.signal, headers: { apikey: OGREN.SUPA_ANON, authorization: 'Bearer ' + m[1] } });
    if (!r.ok) return { ok: false };
    const j = await r.json().catch(() => null);
    if (!j || typeof j.id !== 'string' || !j.id) return { ok: false };
    // Anonim oturum ve e-postası onaylanmamış hesap üye sayılmaz (denetim 23 Kas, orta).
    if (j.is_anonymous === true || !(j.email_confirmed_at || j.phone_confirmed_at || j.confirmed_at)) return { ok: false };
    return { ok: true, uid: j.id };
  } catch { return { ok: false, ag: true }; } finally { clearTimeout(z); }
}

// Üye başına kalıcı günlük sınır + acil durdurma karar yolunda da (denetim 23 Kas, orta).
async function uyeHakAl(uid) {
  if (!anahtarVar()) return yayinda() ? { ok: false, neden: 'kapali' } : { ok: true, yerel: true };
  const p_uye = crypto.createHmac('sha256', process.env.TANI_IMZA_ANAHTARI).update('uye|' + uid).digest('hex');
  const w = await OGREN.rpc('tani_uye_hak_al', { p_uye, ...OGREN.imzala('uye|' + p_uye) }, { zorunlu: true });
  if (!w.ok || !w.veri) return yayinda() ? { ok: false, neden: 'kapali' } : { ok: true, yerel: true };
  if (w.veri.ok) return { ok: true };
  return { ok: false, neden: ['durdu', 'uye'].includes(w.veri.neden) ? w.veri.neden : 'kapali' };
}

module.exports = { uyeHakAl, ipAnahtari, yayinda, kayitliAlan, ipAl, ipOzet, onbellekAnahtari, hakAl, onbellekYaz, uyeDogrula };

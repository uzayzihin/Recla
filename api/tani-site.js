'use strict';
// =============================================================================
// /api/tani-site — Final Liste iş 5-9 · "siteni oku" ucu (Vercel serverless, AYNI ORIGIN).
// Ziyaretçi bir site adresi yazar; bu uç siteyi ÇEKER, ÖLÇER, bulguları sıralar.
// Deterministiktir: model çağrısı YOK, yalnız sayfanın kendisi kanıt (her bulguya kanit yazılır).
//
//   POST /api/tani-site   gövde {"site":"<metin>"}  (≤ 2 KB)
//   200 {ok:true, surum:'tani-site-1', site, kimlik, izler, teknik, baglar, bulgular, tek_sey, adimlar}
//   400 {ok:false, hata:'adres', mesaj}        adres bozuk / yerel / izinsiz port
//   422 {ok:false, hata, mesaj}               hata: 'erisim_engelli' (401/403/429 ya da bot engeli) · 'sayfa_yok' (404/410)
//                                             · 'html_degil' · 'ulasilamadi' (DNS, bağlantı, zaman aşımı, TLS, 5xx)
//   500 {ok:false, hata:'ic_hata', mesaj}     bizim beklenmeyen hatamız (mesaj nötr)
//   429 {ok:false, hata:'sel', mesaj}          10 dakikada 20 istek (IP başına, bellekte)
//   405 yalnız POST · 403 başka köken · 413 büyük gövde
//
// GÜVENLİK (SSRF kalkanı):
//   1. Adres normalleştirilir: yalnız http/https, port yalnız 80/443/boş, kullanıcı:parola yok,
//      localhost ve .local/.internal gibi adlar adı çözülmeden reddedilir.
//   2. Alan adı dns.lookup({all:true}) ile çözülür; BİR tane bile özel/yerel/ayrılmış adres
//      varsa 400. IPv4-eşlemeli IPv6 (::ffff:127.0.0.1) ve NAT64/6to4 gömülü adresleri açılıp bakılır.
//   3. Yönlendirmeler elle izlenir (en çok 4 adım) ve HER adımda aynı denetim yapılır.
//   4. DNS yeniden bağlama (rebinding) kapısı: bağlantı, denetlenen adrese SABİTLENİR
//      (http(s).request `lookup` seçeneği). Denetim ile bağlantı arasında ikinci bir çözümleme olmaz.
//      Bu yüzden istek `fetch` ile değil `https.request` ile atılır; `fetch` adresi sabitleyemez.
//   5. Okunan gövde 1,5 MB'ta kesilir (açılmış hâli üzerinden; sıkıştırma bombası etkisiz). Ağırlık ölçümü için
//      kesilen kısım saklanmadan 3 MB'a kadar SAYILIR; site.bayt = sayılan açılmış bayt (3 MB'ı aşınca sayım durur,
//      yani "en az" o kadar). Başlıktaki Content-Length sıkıştırılmış boyuttur, bayt için kullanılmaz.
//   6. Şema yazılmadan girilen adres https ile açılamazsa (bağlantı reddi ya da TLS/sertifika hatası) aynı denetimle
//      http bir kez denenir; olursa site.https=false ve "https" bulgusunun kanıtına hata yazılır.
//
// ÖLÇÜLEMEDİ ≠ YOK: /robots.txt, /llms.txt, /sitemap.xml için cevap 404/410 ya da içerik geçersizse "yok" sayılır;
// zaman aşımı, bağlantı kopması, 5xx, 401/403/429 ise "ölçülemedi" sayılır ve o dosyaya dayanan bulgu YAZILMAZ.
// adimlar[].durum: tamam · yok · zaman_asimi · baglanti_hatasi · sunucu_hatasi · engellendi · adres_engellendi · yonlendirme
//
// Sır yok, ortam değişkeni yok, bağımlılık yok. Sessiz başarı yasak: sayfa okunamadıysa 422.
// Türkçe eşleştirme: CLAUDE.md §1-2 gereği \b kullanılmaz; karşılaştırma `katla()` ile (rcTrKatla eşi).
// =============================================================================

const dns = require('dns');
const net = require('net');
const http = require('http');
const https = require('https');
const zlib = require('zlib');

const SURUM = 'tani-site-1';
const UA = 'ReclaTani/1.0 (+https://recla.app/teshis)';
const EN_BUYUK_GOVDE = 2 * 1024;
const EN_UZUN_ADRES = 300;
const ANA_ZAMAN_ASIMI_MS = 6000;
const YAN_ZAMAN_ASIMI_MS = 3000;
const ANA_EN_COK_BAYT = 1.5 * 1024 * 1024;
const YAN_EN_COK_BAYT = 256 * 1024;
const EN_COK_YONLENDIRME = 4;
const AGIR_SAYFA_BAYT = 3 * 1024 * 1024;
const YAVAS_YANIT_MS = 3000;
const GORUNUR_SINIR = 400000;
const BETIK_BUTCE_MS = 8000;      // betik taraması dahil toplam bütçe
const BETIK_ZAMAN_ASIMI_MS = 2000;
const BETIK_EN_COK_BAYT = 200 * 1024;
const BETIK_EN_COK_SAYI = 3;
const IC_SAYFA_EN_COK = 3;        // ana sayfadan sonra okunacak iç sayfa sayısı
const IC_SAYFA_ZAMAN_ASIMI_MS = 3000;
const IC_SAYFA_EN_COK_BAYT = 800 * 1024;
const IC_SAYFA_EN_AZ_KALAN_MS = 1500;
const TOPLAM_BUTCE_MS = 7500;     // yanıt 8 sn içinde dönsün: ikinci deneme (http) bu bütçenin kalanıyla sınırlı

const SEL_PENCERESI_MS = 10 * 60 * 1000;
const SEL_ESIGI = 20;
const selSayaci = new Map();

const AI_BOTLARI = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot',
  'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'];

class AdresHatasi extends Error { constructor(m) { super(m); this.name = 'AdresHatasi'; } }
// neden: zaman_asimi · baglanti_reddedildi · sertifika · tls · baglanti · ad_bulunamadi (https'e düşme kararı bunlara bakar)
// kod: ziyaretçiye dönen hata kodu (erisim_engelli · sayfa_yok · html_degil · ulasilamadi)
class ErisimHatasi extends Error { constructor(m, neden, kod) { super(m); this.name = 'ErisimHatasi'; this.neden = neden || 'baglanti'; this.kod = kod || 'ulasilamadi'; } }

// ---------------------------------------------------------------------------
// Küçük yardımcılar
// ---------------------------------------------------------------------------

// rcTrKatla eşi (CLAUDE.md §2): iki tarafa da uygulanır; aksan silinir, İ I ı hepsi i olur.
function katla(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/[İIı]/g, 'i').replace(/[Şş]/g, 's').replace(/[Ğğ]/g, 'g')
    .replace(/[Çç]/g, 'c').replace(/[Öö]/g, 'o').replace(/[Üü]/g, 'u')
    .toLowerCase();
}

const VARLIKLAR = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', hellip: '…',
  ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü',
  scedil: 'ş', Scedil: 'Ş', gbreve: 'ğ', Gbreve: 'Ğ', imath: 'ı', Idot: 'İ',
};
function coz(s) {
  return String(s === null || s === undefined ? '' : s).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (t, k) => {
    if (k[0] === '#') {
      const n = k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : t;
    }
    return Object.prototype.hasOwnProperty.call(VARLIKLAR, k) ? VARLIKLAR[k] : t;
  });
}
function duzMetin(s) {
  return coz(String(s || '').replace(/<[^<>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}
function kisalt(s, n) {
  const t = String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}
function benzersiz(liste) { return Array.from(new Set(liste)); }

// ---------------------------------------------------------------------------
// Adres normalleştirme + SSRF kalkanı
// ---------------------------------------------------------------------------

function v4Parcala(s) {
  const p = String(s).split('.');
  if (p.length !== 4) return null;
  const n = p.map((x) => (/^\d{1,3}$/.test(x) ? parseInt(x, 10) : -1));
  return n.some((x) => x < 0 || x > 255) ? null : n;
}
function v4Ozel(p) {
  const [a, b, c] = p;
  return a === 0 || a === 10 || a === 127
    || (a === 100 && b >= 64 && b <= 127)
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168)
    || (a === 192 && b === 0 && (c === 0 || c === 2))
    || (a === 198 && (b === 18 || b === 19))
    || (a === 198 && b === 51 && c === 100)
    || (a === 203 && b === 0 && c === 113)
    || a >= 224;
}
// 8 grup (0..65535) ya da null
function v6Gruplar(ham) {
  let s = String(ham).split('%')[0].toLowerCase();
  const m = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (m) {
    const p = v4Parcala(m[2]);
    if (!p) return null;
    s = m[1] + ((p[0] << 8) | p[1]).toString(16) + ':' + ((p[2] << 8) | p[3]).toString(16);
  }
  const cift = s.split('::');
  if (cift.length > 2) return null;
  const sol = cift[0] ? cift[0].split(':') : [];
  const sag = cift.length === 2 && cift[1] ? cift[1].split(':') : [];
  let g;
  if (cift.length === 1) {
    if (sol.length !== 8) return null;
    g = sol;
  } else {
    const eksik = 8 - sol.length - sag.length;
    if (eksik < 1) return null;
    g = sol.concat(Array(eksik).fill('0'), sag);
  }
  if (!g.every((x) => /^[0-9a-f]{1,4}$/.test(x))) return null;
  return g.map((x) => parseInt(x, 16));
}
function v6Ozel(g) {
  const bastaSifir = (n) => g.slice(0, n).every((x) => x === 0);
  if (bastaSifir(8)) return true;                                    // ::
  if (bastaSifir(7) && g[7] === 1) return true;                      // ::1
  if ((g[0] & 0xfe00) === 0xfc00) return true;                       // fc00::/7
  if ((g[0] & 0xffc0) === 0xfe80) return true;                       // fe80::/10
  if ((g[0] & 0xff00) === 0xff00) return true;                       // ff00::/8
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true;               // belge
  if (g[0] === 0x2001 && g[1] === 0) return true;                    // Teredo
  const gomulu = (a, b) => [a >> 8, a & 255, b >> 8, b & 255];
  if (bastaSifir(5) && (g[5] === 0xffff || g[5] === 0)) return v4Ozel(gomulu(g[6], g[7]));   // ::ffff:v4 · ::v4
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) {
    return v4Ozel(gomulu(g[6], g[7]));                               // NAT64
  }
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 1) return true;   // yerel NAT64 (RFC 8215): yerel kullanım, herkese açık değil
  if (g[0] === 0x100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true;   // 100::/64 discard
  if (g[0] === 0x2002) return v4Ozel(gomulu(g[1], g[2]));            // 6to4
  return false;
}
// IP ise özel/yerel/ayrılmış mı. IP olmayan ya da çözülemeyen girdi ESKİ SAYILIR (kapalı arıza).
function ozelAdresMi(adres) {
  const s = String(adres === null || adres === undefined ? '' : adres).trim().replace(/^\[|\]$/g, '');
  const tur = net.isIP(s);
  if (tur === 4) { const p = v4Parcala(s); return p ? v4Ozel(p) : true; }
  if (tur === 6) { const g = v6Gruplar(s); return g ? v6Ozel(g) : true; }
  return true;
}

function yerelAdMi(ad) {
  return ad === 'localhost' || /\.(localhost|local|localdomain|internal|lan|intranet|corp|home|private|test|invalid|example)$/.test(ad)
    || ad === 'home.arpa' || /\.home\.arpa$/.test(ad);
}

// Platform eşlemesi (alan adına göre). path/arama gerektiğinde URL nesnesi verilir.
const PLATFORM_ALANLARI = [
  ['instagram', ['instagram.com', 'instagr.am']],
  ['facebook', ['facebook.com', 'fb.com', 'fb.me', 'fb.watch']],
  ['x', ['twitter.com', 'x.com']],
  ['youtube', ['youtube.com', 'youtu.be']],
  ['linkedin', ['linkedin.com', 'lnkd.in']],
  ['tiktok', ['tiktok.com']],
  ['whatsapp', ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com', 'chat.whatsapp.com', 'wa.link']],
  ['telegram', ['t.me', 'telegram.me']],
  ['google_isletme', ['g.page', 'business.google.com']],
  ['app_store', ['apps.apple.com', 'itunes.apple.com']],
  ['google_play', ['play.google.com']],
  ['yemeksepeti', ['yemeksepeti.com']],
  ['getir', ['getir.com']],
  ['trendyol', ['trendyol.com']],
  ['hepsiburada', ['hepsiburada.com']],
  ['amazon', ['amazon.com', 'amazon.com.tr']],
  ['n11', ['n11.com']],
  ['sahibinden', ['sahibinden.com']],
];
const SOSYAL_PLATFORMLAR = new Set(['instagram', 'facebook', 'x', 'youtube', 'linkedin', 'tiktok', 'telegram']);
const PAYLASIM_YOLLARI = new Set(['sharer', 'sharer.php', 'share', 'share.php', 'intent', 'dialog', 'plugins', 'tr',
  'login', 'signup', 'policies', 'privacy', 'help', 'hashtag', 'legal', 'sharing', 'sharearticle', 'home']);
// Platforma özgü hesap olmayan yollar (ilk yol parçası). youtube: 'watch' video bağlantısıdır ve sayılır, 'embed' sayılmaz.
const PLATFORM_DISI_YOLLAR = {
  youtube: new Set(['embed', 'oembed', 'redirect', 'results', 'iframe_api']),
  linkedin: new Set(['feed', 'jobs', 'uas', 'legal']),
  facebook: new Set(['tr.php', 'l.php', 'groups']),
};

function alanEslesir(host, alan) { return host === alan || host.endsWith('.' + alan); }

// Yalnız alan adı (ve harita için yol) — yol zorunluluğu YOK. Girdi denetimi bunu kullanır.
function platformAlani(u) {
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  const yol = u.pathname.toLowerCase();
  if (/^maps\.google\.[a-z.]+$/.test(host) || host === 'maps.app.goo.gl') return 'google_harita';
  if (/^(www\.)?google\.[a-z.]+$/.test(host) && /^\/maps(\/|$)/.test(yol)) return 'google_harita';
  if (host === 'goo.gl' && /^\/maps(\/|$)/.test(yol)) return 'google_harita';
  for (const [ad, alanlar] of PLATFORM_ALANLARI) {
    if (alanlar.some((a) => alanEslesir(host, a))) return ad;
  }
  return null;
}
// Sayfadaki bir bağlantı için: hesap/sayfa yolu da olmalı, paylaşım düğmeleri sayılmaz.
function platformBul(adres, taban) {
  let u;
  try { u = adres instanceof URL ? adres : new URL(String(adres), taban); } catch (_) { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const p = platformAlani(u);
  if (!p) return null;
  if (p === 'google_harita') return p;
  const parcalar = u.pathname.split('/').filter(Boolean);
  if (!parcalar.length) return null;
  const ilk = parcalar[0].toLowerCase();
  if (SOSYAL_PLATFORMLAR.has(p) && (PAYLASIM_YOLLARI.has(ilk) || (PLATFORM_DISI_YOLLAR[p] && PLATFORM_DISI_YOLLAR[p].has(ilk)))) return null;
  return p;
}

// Girdi → {ok, url, host, girilen, sosyal} ya da {ok:false, mesaj}
function normalle(ham, yonlendirme) {
  const girilen = String(ham === null || ham === undefined ? '' : ham).trim();
  const hata = (mesaj) => ({ ok: false, mesaj });
  if (!girilen) return hata('Site adresini yaz.');
  if (!yonlendirme) {
    if (girilen.length > EN_UZUN_ADRES) return hata('Adres ' + EN_UZUN_ADRES + ' karakteri geçemez.');
    if (/\s/.test(girilen)) return hata('Adres tanınmadı. Örnek: ornek.com');
  } else if (girilen.length > 4000) {
    return hata('Yönlendirme adresi çok uzun.');
  }
  let s = girilen;
  const semaVar = /^[a-z][a-z0-9+.-]*:\/\//i.test(s);
  if (!semaVar) {
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s)) return hata('Yalnız http ve https adresleri okunur.');
    s = 'https://' + s.replace(/^\/\//, '');
  }
  let u;
  try { u = new URL(s); } catch (_) { return hata('Adres tanınmadı. Örnek: ornek.com'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return hata('Yalnız http ve https adresleri okunur.');
  if (u.username || u.password) return hata('Adreste kullanıcı adı ya da parola olamaz.');
  if (u.port !== '' && u.port !== '80' && u.port !== '443') return hata('Adreste yalnız 80 ve 443 portu kullanılabilir.');
  u.hash = '';
  const host = u.hostname.toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  if (!host || host.length > 253) return hata('Adres tanınmadı. Örnek: ornek.com');
  const ipTuru = net.isIP(host);
  if (ipTuru) {
    if (ozelAdresMi(host)) return hata('Bu adres herkese açık bir site değil.');
  } else {
    if (yerelAdMi(host)) return hata('Bu adres herkese açık bir site değil.');
    if (!/^[a-z0-9¡-￿.-]+$/.test(host) || /\.\./.test(host)) return hata('Adres tanınmadı. Örnek: ornek.com');
    if (!/\.([a-z]{2,}|xn--[a-z0-9-]+)$/.test(host)) return hata('Adres tanınmadı. Örnek: ornek.com');
  }
  const sosyal = yonlendirme ? null : platformAlani(u);
  const girdiSosyal = sosyal && (sosyal === 'instagram' || sosyal === 'facebook' || sosyal === 'google_harita' || sosyal === 'google_isletme')
    ? sosyal : null;
  return { ok: true, url: u.href, host, girilen, sosyal: girdiSosyal, semaVar };
}

function hostAl(u) { return u.hostname.replace(/^\[|\]$/g, ''); }

function sinyalleYaris(p, sinyal) {
  if (!sinyal) return p;
  return new Promise((cozuldu, reddet) => {
    const k = () => reddet(new ErisimHatasi('Site zamanında cevap vermedi.', 'zaman_asimi'));
    if (sinyal.aborted) return k();
    sinyal.addEventListener('abort', k, { once: true });
    p.then(cozuldu, reddet).finally(() => sinyal.removeEventListener('abort', k));
  });
}

// Adresi denetler ve çözülmüş [{address,family}] listesini döner. Özel adres → AdresHatasi (400);
// çözülemeyen ad → ErisimHatasi (422). `cozucu` test için enjekte edilebilir (ağ gerekmez).
async function adresDenetle(adres, cozucu, sinyal, onbellek) {
  let u;
  try { u = adres instanceof URL ? adres : new URL(String(adres)); } catch (_) { throw new AdresHatasi('Adres tanınmadı. Örnek: ornek.com'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new AdresHatasi('Yalnız http ve https adresleri okunur.');
  const host = hostAl(u).toLowerCase().replace(/\.$/, '');
  const tur = net.isIP(host);
  if (tur) {
    if (ozelAdresMi(host)) throw new AdresHatasi('Bu adres herkese açık bir site değil.');
    return [{ address: host, family: tur }];
  }
  if (yerelAdMi(host)) throw new AdresHatasi('Bu adres herkese açık bir site değil.');
  const defter = onbellek || new Map();
  let p = defter.get(host);
  if (!p) {
    const coz = cozucu || dns.promises.lookup;
    p = (async () => {
      let liste;
      try { liste = await coz(host, { all: true, verbatim: true }); } catch (_) { throw new ErisimHatasi('Bu alan adı bulunamadı.', 'ad_bulunamadi'); }
      liste = Array.isArray(liste) ? liste : [liste];
      if (!liste.length) throw new ErisimHatasi('Bu alan adı bulunamadı.', 'ad_bulunamadi');
      if (liste.some((a) => !a || ozelAdresMi(a.address))) throw new AdresHatasi('Bu adres herkese açık bir site değil.');
      return liste.map((a) => ({ address: a.address, family: a.family || net.isIP(a.address) }));
    })();
    defter.set(host, p);
  }
  return sinyalleYaris(p, sinyal);
}

// ---------------------------------------------------------------------------
// Çekme (adrese sabitlenmiş, yönlendirmeyi elle izleyen)
// ---------------------------------------------------------------------------

function sabitLookup(liste) {
  return (host, secenek, cb) => {
    if (typeof secenek === 'function') { cb = secenek; secenek = {}; }
    const f = secenek && secenek.family;
    let l = liste;
    if (f === 4 || f === 6) { const s = liste.filter((a) => a.family === f); if (s.length) l = s; }
    if (secenek && secenek.all) return cb(null, l.map((a) => ({ address: a.address, family: a.family })));
    return cb(null, l[0].address, l[0].family);
  };
}

// [neden, mesaj]
function hataSinifi(e, sinyal) {
  if (sinyal && sinyal.aborted) return ['zaman_asimi', 'Site zamanında cevap vermedi.'];
  const k = String((e && e.code) || '');
  if (k === 'ENOTFOUND' || k === 'EAI_AGAIN') return ['ad_bulunamadi', 'Bu alan adı bulunamadı.'];
  if (k === 'ECONNREFUSED') return ['baglanti_reddedildi', 'Site bağlantıyı reddetti.'];
  if (/CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ALTNAME/i.test(k)) return ['sertifika', 'Sitenin güvenlik sertifikası geçersiz.'];
  if (/TLS|SSL|EPROTO/i.test(k)) return ['tls', 'Güvenli bağlantı (TLS) kurulamadı.'];
  return ['baglanti', 'Siteye bağlanılamadı.'];
}
function erisimHatasi(e, sinyal) { const [n, m] = hataSinifi(e, sinyal); return new ErisimHatasi(m, n); }

function istek(u, adresler, secenek, sinyal) {
  return new Promise((coz2, reddet) => {
    const modul = u.protocol === 'https:' ? https : http;
    let bitti = false;
    const bitir = (fn, v) => { if (bitti) return; bitti = true; fn(v); };
    const t0 = Date.now();
    let istekNesnesi;
    let kurtar = () => false;
    try {
      istekNesnesi = modul.request({
        protocol: u.protocol,
        hostname: hostAl(u),
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method: 'GET',
        agent: false,
        lookup: sabitLookup(adresler),
        signal: sinyal,
        headers: {
          'User-Agent': UA,
          Accept: secenek.kabul || '*/*',
          'Accept-Encoding': 'gzip, deflate, br',
          'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.5',
          Connection: 'close',
        },
      }, (r) => {
        r.on('error', () => {});
        const durum = r.statusCode;
        const bas = r.headers || {};
        const parcalar = [];
        let toplam = 0;      // saklanan bayt (en çok enCokBayt)
        let gorulen = 0;     // sayılan açılmış bayt (kesilen kısım dahil, en çok sayimSiniri)
        let kesildi = false;
        const sonuc = () => ({
          durum, basliklar: bas, govde: Buffer.concat(parcalar), kesildi,
          bayt: gorulen,     // Content-Length sıkıştırılmış boyuttur: kullanılmaz
          sure_ms: Date.now() - t0,
        });
        // Kesilmeye başlayan gövde ölçülmüş sayılır: sonradan gelen kopma ya da zaman aşımı sonucu çöpe atmaz.
        kurtar = () => (kesildi && toplam > 0 ? (bitir(coz2, sonuc()), true) : false);
        if (durum >= 300 && durum < 400) { r.resume(); return bitir(coz2, sonuc()); }
        const kodlama = String(bas['content-encoding'] || '').toLowerCase().trim();
        let akis = r;
        if (kodlama === 'gzip' || kodlama === 'x-gzip') akis = r.pipe(zlib.createGunzip());
        else if (kodlama === 'deflate') akis = r.pipe(zlib.createInflate());
        else if (kodlama === 'br') akis = r.pipe(zlib.createBrotliDecompress());
        else if (kodlama && kodlama !== 'identity') { r.destroy(); return bitir(reddet, new ErisimHatasi('Siteye bağlanılamadı.', 'icerik')); }
        if (akis !== r) akis.on('error', (e) => { if (!kurtar()) bitir(reddet, erisimHatasi(e, sinyal)); });
        const sayimSiniri = Math.max(secenek.sayimSiniri || 0, secenek.enCokBayt);
        akis.on('data', (p) => {
          if (bitti) return;
          gorulen += p.length;
          if (toplam < secenek.enCokBayt) {
            const al = p.subarray(0, secenek.enCokBayt - toplam);
            parcalar.push(al);
            toplam += al.length;
          }
          if (gorulen > secenek.enCokBayt) kesildi = true;
          if (gorulen > sayimSiniri) {
            bitir(coz2, sonuc());
            try { r.destroy(); if (akis !== r) akis.destroy(); } catch (_) { /* kapanış */ }
          }
        });
        akis.on('end', () => bitir(coz2, sonuc()));
        r.on('aborted', () => { if (!kurtar()) bitir(reddet, erisimHatasi(null, sinyal)); });
      });
    } catch (e) {
      return reddet(erisimHatasi(e, sinyal));
    }
    istekNesnesi.on('error', (e) => { if (!kurtar()) bitir(reddet, erisimHatasi(e, sinyal)); });
    istekNesnesi.end();
  });
}

function yonlendirmeAdresi(u, konum) {
  let h;
  try { h = new URL(String(konum), u); } catch (_) { throw new ErisimHatasi('Yönlendirme adresi bozuk.'); }
  const n = normalle(h.href, true);
  if (!n.ok) throw new AdresHatasi(n.mesaj);
  return n.url;
}

async function getir(baslangic, secenek) {
  const sinyal = secenek.sinyal;
  let adres = baslangic;
  for (let adim = 0; adim <= EN_COK_YONLENDIRME; adim += 1) {
    if (sinyal && sinyal.aborted) throw new ErisimHatasi('Site zamanında cevap vermedi.', 'zaman_asimi');   // iptalden sonra yeni istek yok
    const u = new URL(adres);
    const adresler = await adresDenetle(u, secenek.cozucu, sinyal, secenek.onbellek);
    const y = await istek(u, adresler, secenek, sinyal);
    if ([301, 302, 303, 307, 308].includes(y.durum) && y.basliklar.location) {
      if (adim === EN_COK_YONLENDIRME) throw new ErisimHatasi('Site çok fazla yönlendiriyor.');
      adres = yonlendirmeAdresi(u, y.basliklar.location);
      if (secenek.yonlendirmeIzni && !secenek.yonlendirmeIzni(adres)) {
        y.durum = 0; y.yonlendirme_engellendi = true; y.son_adres = adres;
        return y;
      }
      continue;
    }
    y.son_adres = u.href;
    return y;
  }
  throw new ErisimHatasi('Site çok fazla yönlendiriyor.');
}

function govdeCoz(buf, basliklar) {
  let etiket = (/charset\s*=\s*["']?([\w-]+)/i.exec(String((basliklar && basliklar['content-type']) || '')) || [])[1];
  if (!etiket) etiket = (/<meta[^<>]{0,300}charset\s*=\s*["']?([\w-]+)/i.exec(buf.subarray(0, 4096).toString('latin1')) || [])[1];
  try { return new TextDecoder(etiket || 'utf-8').decode(buf); } catch (_) { return new TextDecoder('utf-8').decode(buf); }
}

// ---------------------------------------------------------------------------
// Çözümleme (saf; regex + tek geçişli etiket tarayıcı, DOM yok)
// ---------------------------------------------------------------------------

function ozellikler(ic) {
  const o = Object.create(null);
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(ic))) {
    const ad = m[1].toLowerCase();
    if (!(ad in o)) o[ad] = coz(m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : '')));
  }
  return o;
}

function yorumSil(s) {
  let cikti = '';
  let i = 0;
  for (;;) {
    const a = s.indexOf('<!--', i);
    if (a < 0) { cikti += s.slice(i); break; }
    cikti += s.slice(i, a) + ' ';
    const b = s.indexOf('-->', a + 4);
    if (b < 0) break;
    i = b + 3;
  }
  return cikti;
}

// Tek geçiş: her '<' bir sonraki '<' ya da '>' ile sınırlandığından süre doğrusaldır.
function sayfaTara(s) {
  const o = {
    meta: new Map(), htmlOz: null, baslik: null, h1: '', hrefler: [], iframeler: [], ldBloklari: [], form: false, gorunur: '', altBasliklar: [],
    betikler: [], aksiyonlar: [], formIpuclari: [], dugmeler: [], altbilgiHrefler: [], altbilgiAjansHrefler: [],
  };
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^<>]*)>/g;
  const ham = { script: /<\/script\s*>/gi, style: /<\/style\s*>/gi, title: /<\/title\s*>/gi };
  const parca = [];
  let gorunurUzun = 0;
  let son = 0;
  let h1Acik = false;
  let h1Parca = [];
  let hAlt = null;       // açık h2/h3 başlığı: {parcalar}; hizmet/ürün başlıkları (en çok 20)
  let svgDerin = 0;
  let altbilgiDerin = 0;  // açık <footer> sayısı: altbilgideki bağlantılar ayrıca toplanır (bağ çıkarımı)
  let formAcik = false;
  let etkin = null;      // açık <a>/<button>: {href, parcalar}
  const etkinKapat = () => {
    if (!etkin) return;
    const metin = duzMetin(etkin.parcalar.join(' '));
    if (etkin.altbilgi && etkin.href && AJANS_IMZASI.test(katla(etkin.on + ' ' + metin + ' ' + etkin.baslik)) && o.altbilgiAjansHrefler.length < 300) o.altbilgiAjansHrefler.push(etkin.href);
    if (metin && o.dugmeler.length < 200) o.dugmeler.push({ metin: metin.slice(0, 120), href: etkin.href });
    etkin = null;
  };
  const hAltKapat = () => {
    const t = duzMetin(hAlt.join(' ')).slice(0, 120);
    if (t && 20 > o.altBasliklar.length) o.altBasliklar.push(t);
    hAlt = null;
  };
  let m;
  while ((m = re.exec(s))) {
    const arada = s.slice(son, m.index);
    if (arada) {
      if (gorunurUzun < GORUNUR_SINIR) { parca.push(arada); gorunurUzun += arada.length; }
      if (h1Acik) h1Parca.push(arada);
      if (hAlt && 40 > hAlt.length) hAlt.push(arada);
      if (etkin && etkin.parcalar.length < 40) etkin.parcalar.push(arada);
    }
    son = re.lastIndex;
    const ad = m[2].toLowerCase();
    if (m[1] === '/') {
      if (ad === 'svg' && svgDerin > 0) svgDerin -= 1;
      if (ad === 'footer' && altbilgiDerin > 0) altbilgiDerin -= 1;
      if (ad === 'main' || ad === 'article') altbilgiDerin = 0;
      if (ad === 'a' || ad === 'button') etkinKapat();
      if (ad === 'form') formAcik = false;
      if ((ad === 'h2' || ad === 'h3') && hAlt) hAltKapat();
      if (ad === 'h1' && h1Acik) {
        h1Acik = false;
        if (!o.h1) { const t = duzMetin(h1Parca.join(' ')); if (t) o.h1 = t; }
        h1Parca = [];
      }
      continue;
    }
    if (ad === 'script' || ad === 'style' || ad === 'title') {
      const oz = ozellikler(m[3]);
      const kap = ham[ad];
      kap.lastIndex = re.lastIndex;
      const k = kap.exec(s);
      const icerik = s.slice(re.lastIndex, k ? k.index : s.length);
      if (ad === 'script' && /ld\+json/i.test(oz.type || '') && o.ldBloklari.length < 10) o.ldBloklari.push(icerik.slice(0, 200000));
      if (ad === 'script' && oz.src && o.betikler.length < 60) o.betikler.push(oz.src);
      if (ad === 'title' && o.baslik === null && svgDerin === 0) o.baslik = duzMetin(icerik);
      if (!k) { son = s.length; break; }
      re.lastIndex = kap.lastIndex;
      son = kap.lastIndex;
      continue;
    }
    if (ad !== 'iframe' && /\sdata-(?:url|src|href)\s*=/i.test(m[3])) {
      // gömme kapsayıcıları (ör. calendly-inline-widget data-url): randevu aracı host eşlemesine girer
      const oz = ozellikler(m[3]);
      for (const k of ['data-url', 'data-src', 'data-href']) if (/^(?:https?:)?\/\//i.test(oz[k] || '') && o.iframeler.length < 50) o.iframeler.push(oz[k]);
    }
    if (ad === 'svg') svgDerin += 1;
    else if (ad === 'footer') altbilgiDerin += 1;
    else if (ad === 'main' || ad === 'article') altbilgiDerin = 0;   // kapanmamış <footer> ana içeriğe taşmasın
    else if (ad === 'html') { if (!o.htmlOz) o.htmlOz = ozellikler(m[3]); }
    else if (ad === 'meta') {
      const oz = ozellikler(m[3]);
      const anahtar = String(oz.name || oz.property || oz['http-equiv'] || '').toLowerCase();
      if (anahtar && !o.meta.has(anahtar)) o.meta.set(anahtar, oz.content || '');
    } else if (ad === 'a') {
      const oz = ozellikler(m[3]);
      if (oz.href && o.hrefler.length < 3000) o.hrefler.push(oz.href);
      if (oz.href && altbilgiDerin > 0 && o.altbilgiHrefler.length < 300) o.altbilgiHrefler.push(oz.href);
      etkinKapat();
      etkin = { href: oz.href || '', parcalar: [], altbilgi: altbilgiDerin > 0, on: duzMetin(arada).slice(-80), baslik: String(oz.title || oz['aria-label'] || '') };
    } else if (ad === 'button') {
      const oz = ozellikler(m[3]);
      etkinKapat();
      etkin = { href: '', parcalar: [] };
      if (formAcik) o.formIpuclari.push([oz.name, oz.id, oz.value].filter(Boolean).join(' '));
    } else if (ad === 'input' || ad === 'select' || ad === 'textarea') {
      const oz = ozellikler(m[3]);
      const tur = String(oz.type || '').toLowerCase();
      if (ad === 'input' && (tur === 'submit' || tur === 'button' || tur === 'image') && oz.value && o.dugmeler.length < 200) {
        o.dugmeler.push({ metin: oz.value.slice(0, 120), href: '' });
      }
      if (formAcik) o.formIpuclari.push([oz.name, oz.id, oz.placeholder].filter(Boolean).join(' '));
    } else if (ad === 'iframe') {
      const oz = ozellikler(m[3]);
      const kaynak = oz.src || oz['data-src'];
      if (kaynak && o.iframeler.length < 50) o.iframeler.push(kaynak);
    } else if (ad === 'form') {
      o.form = true;
      formAcik = true;
      const oz = ozellikler(m[3]);
      if (oz.action && o.aksiyonlar.length < 20) o.aksiyonlar.push(oz.action);
      o.formIpuclari.push([oz.id, oz.name, oz.class].filter(Boolean).join(' '));
    } else if (ad === 'h1' && !o.h1) { h1Acik = true; h1Parca = []; }
    else if (ad === 'h2' || ad === 'h3') { if (hAlt) hAltKapat(); hAlt = []; }   // iç içe/kapanmamış başlıkta dış metin kaybolmaz
  }
  const kalan = s.slice(son);
  if (hAlt && kalan) hAlt.push(kalan);
  if (hAlt) hAltKapat();
  if (kalan && gorunurUzun < GORUNUR_SINIR) parca.push(kalan);
  etkinKapat();
  o.gorunur = coz(parca.join(' ')).replace(/\s+/g, ' ').trim();
  return o;
}

// TR telefon: +90 / 0090 / 90 / 0 ön eki ve ayırıcılar isteğe bağlı; yalnız 2-5 ile başlayan alan kodu.
const TR_TEL = /(?<![\d+])(?:\+90|0090|90)?[ .-]{0,3}0?[ ]?\(?[ ]?([2-5]\d{2})[ ]?\)?[ .-]{0,3}(\d{3})[ .-]{0,3}(\d{2})[ .-]{0,3}(\d{2})(?!\d)/g;

function telNormalle(ham) {
  const s = String(ham || '').trim();
  let d = s.replace(/\D/g, '');
  if (s.startsWith('+') && !d.startsWith('90')) return d.length >= 8 && d.length <= 15 ? '+' + d : null;   // yabancı numara
  if (d.startsWith('0090')) d = d.slice(4);
  else if (d.length === 12 && d.startsWith('90')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10 && /^[2-5]/.test(d)) return '+90' + d;
  if (s.startsWith('+') && d.length >= 8 && d.length <= 15) return '+' + d;
  return null;
}

function metindenTelefonlar(metin) {
  const bulunan = [];
  const t = String(metin || '').slice(0, GORUNUR_SINIR);
  const re = new RegExp(TR_TEL.source, 'g');
  let m;
  while ((m = re.exec(t)) && bulunan.length < 20) bulunan.push('+90' + m[1] + m[2] + m[3] + m[4]);
  return bulunan;
}

const EPOSTA_YEREL = /[a-z0-9._%+-]/i;
const EPOSTA_ALAN = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
const EPOSTA_DOSYA_UZANTISI = /\.(png|jpe?g|gif|svg|webp|avif|ico|css|js|woff2?|ttf|mp4|pdf)$/i;
function metindenEpostalar(metin) {
  const t = String(metin || '').slice(0, GORUNUR_SINIR);
  const cikti = [];
  let i = t.indexOf('@');
  while (i >= 0 && cikti.length < 20) {
    let b = i;
    while (b > 0 && i - b < 64 && EPOSTA_YEREL.test(t[b - 1])) b -= 1;
    let e = i + 1;
    while (e < t.length && e - i < 255 && /[a-z0-9.-]/i.test(t[e])) e += 1;
    const yerel = t.slice(b, i);
    const alan = t.slice(i + 1, e).replace(/^[.-]+|[.-]+$/g, '');
    if (yerel && EPOSTA_ALAN.test(alan) && !EPOSTA_DOSYA_UZANTISI.test(alan)) cikti.push((yerel + '@' + alan).toLowerCase());
    i = t.indexOf('@', i + 1);
  }
  return cikti;
}

// ---- JSON-LD ----------------------------------------------------------------
const ISLETME_TURLERI = new Set(['LocalBusiness', 'Organization', 'Corporation', 'Store', 'Restaurant', 'CafeOrCoffeeShop',
  'BarOrPub', 'Bakery', 'Dentist', 'Physician', 'MedicalBusiness', 'MedicalClinic', 'Hospital', 'Pharmacy', 'BeautySalon',
  'HairSalon', 'NailSalon', 'DaySpa', 'HealthClub', 'GymOrHealthClub', 'AutoRepair', 'AutoDealer', 'RealEstateAgent',
  'LegalService', 'Attorney', 'Hotel', 'LodgingBusiness', 'ProfessionalService', 'FinancialService', 'AccountingService',
  'HomeAndConstructionBusiness', 'Electrician', 'Plumber', 'Locksmith', 'MovingCompany', 'TravelAgency', 'School',
  'EducationalOrganization', 'Florist', 'FoodEstablishment', 'Service']);
const ISLETME_SONEKI = /(Business|Store|Shop|Salon|Clinic|Restaurant|Dentist|Physician|Hotel|Agency|School|Gym|Repair|Contractor|Establishment|Pharmacy|Hospital|Organization)$/;

function turAdi(t) { return String(t || '').split(/[/#]/).filter(Boolean).pop() || ''; }
function isletmeTuruMu(t) { return ISLETME_TURLERI.has(t) || ISLETME_SONEKI.test(t); }

function jsonldDugumleri(bloklar) {
  const dugumler = [];
  for (const blok of bloklar) {
    let veri;
    try { veri = JSON.parse(blok.trim()); } catch (_) { continue; }
    const kuyruk = [[veri, 0]];
    for (let i = 0; i < kuyruk.length && dugumler.length < 2000; i += 1) {
      const [d, derin] = kuyruk[i];
      if (Array.isArray(d)) { if (derin < 8) for (const x of d) kuyruk.push([x, derin + 1]); continue; }
      if (!d || typeof d !== 'object') continue;
      dugumler.push(d);
      if (derin < 8) for (const k of Object.keys(d)) { const v = d[k]; if (v && typeof v === 'object') kuyruk.push([v, derin + 1]); }
    }
  }
  return dugumler;
}
function dugumTurleri(d) {
  const t = d['@type'];
  return (Array.isArray(t) ? t : [t]).filter((x) => typeof x === 'string').map(turAdi).filter(Boolean);
}
function liste(v) { return (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim()); }

function jsonldCozumle(bloklar) {
  const dugumler = jsonldDugumleri(bloklar);
  const sonuc = { turler: [], isletmeVar: false, ad: '', sehir: '', adres: '', telefonlar: [], epostalar: [], sameAs: [], sirketler: [], markalar: [], kurumsalNo: false, legalNameVar: false };
  const baglar = jsonldBaglari(dugumler);
  sonuc.sirketler = baglar.sirketler;
  sonuc.markalar = baglar.markalar;
  sonuc.kurumsalNo = baglar.kurumsalNo;
  sonuc.legalNameVar = baglar.legalNameVar;
  let isletmeAdi = '';
  let siteAdi = '';
  for (const d of dugumler) {
    const turler = dugumTurleri(d);
    sonuc.turler.push(...turler);
    const isletme = turler.some(isletmeTuruMu);
    if (isletme) sonuc.isletmeVar = true;
    const ad = typeof d.name === 'string' ? d.name.trim() : '';
    if (ad && isletme && !isletmeAdi) isletmeAdi = ad;
    if (ad && turler.includes('WebSite') && !siteAdi) siteAdi = ad;
    sonuc.telefonlar.push(...liste(d.telephone));
    sonuc.epostalar.push(...liste(d.email));
    sonuc.sameAs.push(...liste(d.sameAs));
    const adr = d.address;
    if (adr && !sonuc.adres) {
      if (typeof adr === 'string') sonuc.adres = adr.trim();
      else if (typeof adr === 'object') {
        const loc = typeof adr.addressLocality === 'string' ? adr.addressLocality.trim() : '';
        const bol = typeof adr.addressRegion === 'string' ? adr.addressRegion.trim() : '';
        const sok = typeof adr.streetAddress === 'string' ? adr.streetAddress.trim() : '';
        sonuc.adres = [sok, loc, bol].filter(Boolean).join(', ');
        if (!sonuc.sehir) sonuc.sehir = loc || bol;
      }
    }
  }
  sonuc.ad = isletmeAdi || siteAdi;
  sonuc.turler = benzersiz(sonuc.turler).slice(0, 20);
  return sonuc;
}

// ---- Bağ çıkarımı (JSON-LD): şirket adları, markalar. Kişi (Person) adları ALINMAZ; vergi/MERSİS değeri okunmaz, yalnız varlığı not edilir. ----
// Altbilgideki ajans / altyapı imzası bağlantıları kardeş site sayılmaz ('Tasarım: x.com', 'Powered by ...').
const AJANS_IMZASI = /tasarim|design|powered|yazilim|developed|gelistir|made\s*by|web\s*ajans|software/;
const BAG_ANAHTARLARI = ['parentOrganization', 'subOrganization', 'brand', 'founder'];
function bagDegerleri(v) { return (Array.isArray(v) ? v : [v]).filter((x) => x !== null && x !== undefined && x !== ''); }
function jsonldBaglari(dugumler) {
  const sirketler = [];
  const markalar = [];
  let kurumsalNo = false;
  let legalNameVar = false;
  const idHaritasi = new Map();
  for (const d of dugumler) if (typeof d['@id'] === 'string' && !idHaritasi.has(d['@id']) && (d.name || d.legalName)) idHaritasi.set(d['@id'], d);
  // Bir bağ anahtarıyla başka bir düğümden gösterilen düğümler: kendi legalName'leri sitenin şirketi sayılmaz.
  const gosterilen = new Set();
  for (const d of dugumler) {
    for (const k of BAG_ANAHTARLARI) {
      for (const v of bagDegerleri(d[k])) {
        if (v && typeof v === 'object') gosterilen.add(v);
      }
    }
  }
  const ekle = (liste3, ad, nereden, kanit) => {
    const a = kisalt(duzMetin(ad), 120);
    if (!a || liste3.length >= 10) return;
    if (liste3.some((x) => katla(x.ad) === katla(a))) return;
    liste3.push(kanit === undefined ? { ad: a, nereden } : { ad: a, nereden, kanit: kisalt(kanit, 160) });
  };
  for (const d of dugumler) {
    const turler = dugumTurleri(d);
    if (!turler.some(isletmeTuruMu)) continue;
    if (typeof d.taxID === 'string' && d.taxID.trim()) kurumsalNo = true;
    if (typeof d.vatID === 'string' && d.vatID.trim()) kurumsalNo = true;
    if (typeof d.legalName === 'string' && d.legalName.trim() && !gosterilen.has(d)) {
      legalNameVar = true;   // listeye girmese de (başka bağ anahtarıyla önce eklenmiş olabilir) iz vardır
      ekle(sirketler, d.legalName, 'jsonld_legalName', 'legalName: "' + kisalt(duzMetin(d.legalName), 100) + '"');
    }
    for (const k of BAG_ANAHTARLARI) {
      for (let v of bagDegerleri(d[k])) {
        if (typeof v === 'string') {
          if (k === 'founder') continue;                               // düz metin kurucu: kişi olabilir, alınmaz
          if (k === 'brand') ekle(markalar, v, 'jsonld_brand'); else ekle(sirketler, v, 'jsonld_' + k, k + ': "' + kisalt(duzMetin(v), 100) + '"');
          continue;
        }
        if (!v || typeof v !== 'object') continue;
        if (typeof v['@id'] === 'string' && !v.name && !v.legalName && idHaritasi.has(v['@id'])) v = idHaritasi.get(v['@id']);
        const vt = dugumTurleri(v);
        if (vt.includes('Person')) continue;                           // kişi adı kişisel veridir
        const vAd = typeof v.legalName === 'string' && v.legalName.trim() ? v.legalName : (typeof v.name === 'string' ? v.name : '');
        if (k === 'founder') { if (!vt.some(isletmeTuruMu)) continue; }   // yalnız Organization olan kurucu
        if (k === 'brand') ekle(markalar, vAd, 'jsonld_brand');
        else ekle(sirketler, vAd, 'jsonld_' + k, k + ': "' + kisalt(duzMetin(vAd), 100) + '"');
      }
    }
  }
  return { sirketler, markalar, kurumsalNo, legalNameVar };
}

// ---- Bağ çıkarımı (altbilgi ©, alan adları) ----
// '© 2025 Ad A.Ş.' kalıbı. Eşleşme katlanmış metinde yapılır (İ/I/ı, Ş, Ğ... sorunsuz); katla uzunluğu korur, ad özgün metinden kesilir.
const SIRKET_TURU = '(?:anonim\\s+sirketi|limited\\s+sirketi|a\\.?s\\.?|ltd\\.?\\s*sti\\.?|ltd\\.?|inc\\.?|gmbh|llc|limited|corp\\.?)';
const NUMARA_ETIKETI = /^(mersis|vergi|tel|telefon|fax|faks|gsm|no|vkn|tckn|numarasi|numaras[ıi])$/;
const SIRKET_KISALTMA = /^(tic|san|ith|ihr|paz|tur|ins|ve|co|dis|ic)\.?$/;
const TELIF_KALIBI = new RegExp('((?:©|\\(c\\)|copyright)\\s*(?:©\\s*)?(?:\\d{4}(?:\\s*[-–]\\s*\\d{4})?)?\\s*[,:\\-–]?\\s*)'
  + '((?:[a-z0-9&\'’\\-]+[.,]?\\s+){1,6}?' + SIRKET_TURU + ')(?![a-z0-9])', 'g');
function telifSirketleri(gorunur) {
  const metin = String(gorunur || '');
  const k = katla(metin);
  const sonuc = [];
  TELIF_KALIBI.lastIndex = 0;
  let m;
  while ((m = TELIF_KALIBI.exec(k)) && sonuc.length < 10) {
    let bas = m.index + m[1].length;
    const bitis = bas + m[2].length;
    // Numara/etiket sözcükleri (MERSİS, vergi, telefon, 5+ rakam) ad değildir: sonuncusundan sonrası ad sayılır.
    const parcalar = [...k.slice(bas, bitis).matchAll(/\S+/g)];
    let ilk = 0;
    parcalar.forEach((p2, i) => { if ((p2[0].match(/\d/g) || []).length >= 5 || NUMARA_ETIKETI.test(p2[0].replace(/[.,:;]+$/, ''))) ilk = i + 1; });
    const kesildi = ilk > 0;
    if (ilk > 0) { if (parcalar.length - ilk < 2) continue; bas += parcalar[ilk].index; }
    const ad = metin.slice(bas, bitis).trim();
    const sozcukler = k.slice(bas, bitis).trim().split(/\s+/).map((x) => x.replace(/,$/, ''));
    // nokta ile biten sözcük (cümle sonu) yalnız bilinen kısaltma ya da şirket türü ise ad sayılır
    const tur = new RegExp('^' + SIRKET_TURU + '$');
    const gecerli = sozcukler.every((x, i) => !/\.$/.test(x) || SIRKET_KISALTMA.test(x) || (i >= sozcukler.length - 2 && (tur.test(x) || /^(ltd|sti)\.?$/.test(x))));
    if (!gecerli || sozcukler.length < 2) continue;
    if (/^(all|tum|her|copyright)$/.test(sozcukler[0])) continue;
    sonuc.push({ ad, kanit: kisalt(kesildi ? m[1].replace(/\s+$/, '') + ' ' + ad : metin.slice(m.index, bitis), 140) });
  }
  return sonuc;
}
// MERSİS / vergi numarası: DEĞER döndürülmez, yalnız var mı.
function kurumsalNoVarMi(gorunur) {
  const k = katla(gorunur);
  return /mersis[^0-9]{0,24}\d{16}/.test(k.replace(/(?<=\d)[ .-](?=\d)/g, ''))
    || /vergi\s*(?:no|numarasi|kimlik\s*no|kimlik\s*numarasi|dairesi[^0-9]{0,40}no)[^0-9]{0,24}\d{10,11}(?!\d)/.test(k.replace(/(?<=\d)[ .-](?=\d)/g, ''));
}

const IKI_PARCALI_SONEK = new Set(['com', 'net', 'org', 'gov', 'edu', 'co', 'av', 'web', 'k12', 'bel', 'gen', 'biz', 'info', 'name', 'ac', 'or', 'ne', 'gv', 'tsk', 'pol', 'dr']);
function kokAlan(host) {
  const p = String(host || '').toLowerCase().replace(/\.$/, '').split('.');
  if (p.length <= 2) return p.join('.');
  if (p[p.length - 1].length === 2 && IKI_PARCALI_SONEK.has(p[p.length - 2])) return p.slice(-3).join('.');
  return p.slice(-2).join('.');
}
// Kardeş site sayılmayacak ortak/altyapı alanları (platform eşlemesine ek; tanıma/kaynak siteleri, kamu siteleri).
const KARDES_DISI_ALANLAR = ['schema.org', 'w3.org', 'wikipedia.org', 'wikidata.org', 'goo.gl', 'bit.ly', 'gstatic.com', 'googleapis.com',
  'apple.com', 'microsoft.com', 'cloudflare.com', 'creativecommons.org', 'iyzico.com', 'paytr.com', 'visa.com', 'mastercard.com',
  // rehber, yorum ve dizin siteleri
  'tripadvisor.com', 'tripadvisor.com.tr', 'foursquare.com', 'yelp.com', 'sikayetvar.com', 'g.co', 'pinterest.com', 'crunchbase.com',
  'trustpilot.com', 'yandex.com', 'yandex.com.tr', 'bing.com', 'booking.com', 'hepsiburada.com', 'trendyol.com', 'sahibinden.com',
  'maps.app.goo.gl', 'linktr.ee', 'bio.link', 'about.me',
  // meslek odaları ve birlikler
  'tursab.org.tr', 'tobb.org.tr', 'tesk.org.tr', 'ttb.org.tr', 'barobirlik.org.tr', 'tmmob.org.tr', 'tgk.org.tr', 'tym.org.tr',
  // e-ticaret ve site altyapıları
  'ticimax.com', 'ideasoft.com.tr', 'ikas.com', 'shopify.com', 'myshopify.com', 'wix.com', 'wixsite.com', 'wordpress.com', 'wordpress.org',
  'squarespace.com', 'weebly.com', 'webflow.com', 'godaddy.com', 'tsoft.com.tr', 'tsoft.biz', 'woocommerce.com', 'elementor.com',
  'jotform.com', 'typeform.com', 'mailchimp.com', 'hubspot.com'];
function kardesDisiMi(host) {
  if (/\.(?:org|or)\.tr$/.test(host) && /(?:^|\.)(?:oda|odasi|birlik|birligi|federasyon|konfederasyon|baro|tso|tobb|ito)[a-z0-9-]*\./.test(host)) return true;
  if (/(^|\.)google\.[a-z.]+$/.test(host)) return true;
  if (/\.(gov|edu|bel|k12)\.tr$/.test(host) || /\.gov$/.test(host)) return true;
  return KARDES_DISI_ALANLAR.some((a) => alanEslesir(host, a));
}
const ALTYAPI_ONEKI = /^(?:cdn\d*|static\d*|img\d*|images?|assets?|media|mail|smtp|imap|pop3?|mx\d*|ns\d*|files?|storage|fonts?|api|analytics|track(?:ing)?|webmail|cpanel|autodiscover)\./;
function baglantiAlanlari(adres, taban) {
  const h = String(adres || '').trim();
  if (!/^(https?:)?\/\//i.test(h)) return null;
  let u;
  try { u = new URL(h, taban); } catch (_) { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || !host.includes('.') || net.isIP(host)) return null;
  return { u, host };
}

// ---- robots.txt -------------------------------------------------------------
const HTML_GIBI = /^\s*<(!doctype|html|head|body|\?xml)/i;

function robotsCozumle(metin) {
  const bos = { var: false, ai_yasak: [], ai_izinli: [], sitemap: false };
  if (typeof metin !== 'string' || !metin.trim()) return bos;
  if (HTML_GIBI.test(metin) || !/^\s*(user-agent|disallow|allow|sitemap)\s*:/im.test(metin)) return bos;
  const gruplar = [];
  let g = null;
  let sitemap = false;
  for (const satir of metin.slice(0, 500000).split(/\r?\n/)) {
    const t = satir.replace(/#.*$/, '').trim();
    if (!t) continue;
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(t);
    if (!m) continue;
    const alan = m[1].toLowerCase();
    const deger = m[2].trim();
    if (alan === 'user-agent') {
      if (!g || g.kuralVar) { g = { ajanlar: [], kuralVar: false, disallow: [], allow: [] }; gruplar.push(g); }
      g.ajanlar.push(deger.toLowerCase());
    } else if (alan === 'disallow' || alan === 'allow') {
      if (g) { g.kuralVar = true; (alan === 'disallow' ? g.disallow : g.allow).push(deger); }
    } else if (alan === 'sitemap') sitemap = true;
  }
  const hepsiniYasakla = (x) => x.disallow.some((d) => d === '/' || d === '/*') && !x.allow.some((a) => a === '/' || a === '/*');
  const yildiz = gruplar.filter((x) => x.ajanlar.includes('*'));
  const yasak = [];
  const izinli = [];
  for (const bot of AI_BOTLARI) {
    const kendi = gruplar.filter((x) => x.ajanlar.includes(bot.toLowerCase()));
    const kapali = (kendi.length ? kendi : yildiz).some(hepsiniYasakla);
    (kapali ? yasak : izinli).push(bot);
  }
  return { var: true, ai_yasak: yasak, ai_izinli: izinli, sitemap };
}

// ---- randevu izi ------------------------------------------------------------
// Görünür metinde "randevu" kelimesinin geçmesi YETMEZ ("Randevu almanıza gerek yok" bir randevu yolu değildir). Sayılanlar:
//  · randevu aracı: bağlantının/gömülü kaynağın/form aksiyonunun ALAN ADI bilinen bir randevu aracı olmalı (alt alan dahil);
//    alt dize araması YANLIŞ pozitif verir (cal.com ⊂ medical.com, booking ⊂ booking.com oteli);
//  · randevu/rezervasyon/booking yolu: yalnız sitenin KENDİ bağlantı ve form aksiyonlarında (göreli ya da aynı alan adı);
//  · form: kimliği, adı, sınıfı, alanları ya da düğmesi bu sözcüklerden birini taşıyan form (sıradan iletişim formu sayılmaz);
//  · düğme: <button>, submit düğmesi ya da kısa bağlantı metni (≤ 60 karakter) bu sözcüklerden birini taşır ve bağlantı başka bir siteye gitmez.
const RANDEVU_ARACLARI = ['calendly.com', 'cal.com', 'setmore.com', 'simplybook.me', 'simplybook.it', 'acuityscheduling.com',
  'youcanbook.me', 'tidycal.com', 'savvycal.com', 'booksy.com', 'fresha.com', 'doktortakvimi.com', 'doctolib.com'];
const MESAJ_HOSTLARI = ['wa.me', 'whatsapp.com', 'm.me', 't.me', 'telegram.me'];
const RANDEVU_YOLU = /randevu|rezervasyon|booking/;
const RANDEVU_DUGME_EN_UZUN = 60;
// katla edilmiş metin: randevu/rezervasyon gövdesi ya da ayrı sözcük olarak booking (booking.com değil)
function randevuSozu(k) {
  return /randevu|rezervasyon/.test(k) || /(?:^|[^a-z0-9.@/-])booking(?![a-z0-9-]|\.[a-z])/.test(k);
}
function randevuIziVar(t, taban) {
  const siteHost = taban.hostname.toLowerCase().replace(/^www\./, '');
  const cozHost = (ham) => {
    let u;
    try { u = new URL(String(ham).trim(), taban); } catch (_) { return null; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u;
  };
  for (const ham of t.hrefler.concat(t.iframeler, t.aksiyonlar, t.betikler)) {
    const u = cozHost(ham);
    if (!u) continue;
    const host = u.hostname.toLowerCase().replace(/\.$/, '');
    if (RANDEVU_ARACLARI.some((a) => alanEslesir(host, a))) return true;
    if (host.replace(/^www\./, '') === siteHost && RANDEVU_YOLU.test(katla(u.pathname + ' ' + u.search))) return true;
  }
  for (const ip of t.formIpuclari) if (randevuSozu(katla(ip))) return true;
  for (const d of t.dugmeler) {
    if (d.metin.length > RANDEVU_DUGME_EN_UZUN || !randevuSozu(katla(d.metin))) continue;
    if (d.href) {
      const h = String(d.href).trim();
      const dis = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(h);
      if (dis) {
        const u = cozHost(h);
        // başka sitenin bağlantısı sayılmaz; mesajlaşma ana makineleri (WhatsApp, Messenger, Telegram) randevu düğmesinin olağan yoludur
        if (!u) continue;
        const dh = u.hostname.toLowerCase().replace(/^www\./, '');
        if (dh !== siteHost && !MESAJ_HOSTLARI.some((a) => alanEslesir(dh, a))) continue;
      }
    }
    return true;
  }
  return false;
}

// ---- analitik ---------------------------------------------------------------
const ANALITIK_IZLERI = [
  ['google_analitik', /googletagmanager\.com|gtag\(|google-analytics\.com|\bga\(\s*['"]create|\bdata-gtm(?:-id)?\s*=\s*["']?GTM-[A-Z0-9]+|\bdata-(?:ga|gtag)(?:-id)?\s*=\s*["']?(?:G|UA|AW)-[A-Z0-9-]+/i],
  ['meta_piksel', /fbq\(|connect\.facebook\.net/i],
  ['clarity', /clarity\.ms|\bdata-clarity\s*=\s*["']?[a-z0-9]{6,16}/i],
  ['hotjar', /hotjar\.com|static\.hotjar|\bhjid\b/i],
  ['yandex', /mc\.yandex\./i],
  ['tiktok_piksel', /analytics\.tiktok\.com|ttq\.load/i],
  ['vercel_analitik', /_vercel\/(?:insights|speed-insights)|va\.vercel-scripts\.com/i],
];

// ---- bulgular ---------------------------------------------------------------
const AGIRLIK_SIRASI = { yuksek: 0, orta: 1, dusuk: 2 };
const ONCELIK = ['web_sitesi_yok', 'https', 'viewport', 'telefon', 'google_harita', 'jsonld', 'ai_yasak', 'baslik', 'meta',
  'form', 'analitik', 'sitemap', 'sosyal', 'agir_sayfa', 'kurumsal_kimlik', 'llms'];

function bulguSirala(liste2) {
  return liste2.slice().sort((a, b) => (AGIRLIK_SIRASI[a.agirlik] - AGIRLIK_SIRASI[b.agirlik])
    || (ONCELIK.indexOf(a.kod) - ONCELIK.indexOf(b.kod)));
}

function tekSeyBul(bulgular, olculmeyenler) {
  if (!bulgular.length) {
    const ek = olculmeyenler && olculmeyenler.length ? ' (ölçülemeyen: ' + olculmeyenler.join(', ') + ')' : '';
    return {
      kod: 'olcum-ac',
      baslik: 'Aramadaki görünürlüğünü ölç',
      neden: 'Siten temel kontrollerden geçti; asıl kaçak arama ve yapay zekâ cevaplarında, onu ölçmek gerekiyor' + ek,
    };
  }
  const b = bulguSirala(bulgular)[0];
  return { kod: b.kod, baslik: b.baslik, neden: b.aciklama };
}

function bosKimlik() { return { ad: '', aciklama: '', dil: '', sehir: '', telefonlar: [], epostalar: [], adres: '' }; }
function bosTeknik() {
  return {
    baslik: '', h1: '', meta_aciklama: '', viewport: false, jsonld_turleri: [],
    'robots': { var: false, ai_yasak: [], ai_izinli: [] }, llms_txt: false, sitemap: false,
    analitik: [], form_var: false, randevu_var: false,
  };
}

// Girilen platform bağlantısından {kok, ad}: kok = host+yol (www, sondaki / ve sorgu atılır); ad = profil adı ya da yer adı ('' olabilir).
const INSTAGRAM_AD_DEGIL = new Set(['p', 'reel', 'reels', 'explore', 'stories', 'accounts', 'tv', 'direct', 'about', 'legal', 'web', 'developer']);
const FACEBOOK_AD_DEGIL = new Set(['profile.php', 'pages', 'people', 'groups', 'sharer', 'sharer.php', 'share', 'share.php', 'login', 'login.php',
  'watch', 'events', 'marketplace', 'policies', 'help', 'public', 'permalink.php', 'story.php', 'photo', 'photo.php', 'plugins', 'dialog', 'hashtag']);
function yolParcasi(s) { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')).trim(); } catch (_) { return String(s).trim(); } }
function platformGirdiBilgisi(adres, platform) {
  let u;
  try { u = new URL(String(adres)); } catch (_) { return { kok: '', ad: '' }; }
  const host = u.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  const yol = u.pathname.replace(/\/+$/, '');
  const kok = host + yol;
  const parcalar = u.pathname.split('/').filter(Boolean);
  let ad = '';
  if (platform === 'instagram') {
    const ilk = parcalar[0] ? yolParcasi(parcalar[0]) : '';
    if (ilk && !INSTAGRAM_AD_DEGIL.has(ilk.toLowerCase()) && /^[A-Za-z0-9._]{1,30}$/.test(ilk)) ad = '@' + ilk;
  } else if (platform === 'facebook') {
    let ilk = parcalar[0] ? yolParcasi(parcalar[0]) : '';
    if (ilk.toLowerCase() === 'pages' && parcalar[1]) ilk = yolParcasi(parcalar[1]);   // /pages/<ad>/<kimlik>
    if (ilk && !FACEBOOK_AD_DEGIL.has(ilk.toLowerCase()) && /^[^\s/?#]{1,80}$/.test(ilk)) ad = ilk;
  } else if (platform === 'google_harita') {
    const q = u.searchParams.get('q') || u.searchParams.get('query') || '';
    let yer = '';
    const k = parcalar.indexOf('place');
    const a = parcalar.indexOf('search');
    if (k >= 0 && parcalar[k + 1]) yer = yolParcasi(parcalar[k + 1]);
    else if (a >= 0 && parcalar[a + 1]) yer = yolParcasi(parcalar[a + 1]);
    ad = q.trim() || yer;
    if (/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(ad) || /^@-?\d/.test(ad)) ad = '';   // yalnız koordinat ad değildir
  }
  return { kok, ad: kisalt(ad, 120) };
}

// Sosyal medya / harita bağlantısı girildi: siteyi ÇEKME, "web sitesi yok" de.
function sosyalYanit(girilen, platform, url) {
  const bulgu = {
    kod: 'web_sitesi_yok',
    agirlik: 'yuksek',
    baslik: 'Web sitesi yok',
    aciklama: 'Girdiğin adres bir sosyal medya ya da harita sayfası, kendi web siteni göstermiyor. Seni arayan müşteri arama sonuçlarında ve yapay zekâ cevaplarında bulacağı bir site adresi görmüyor.',
    kanit: 'girilen adres ' + (platform || 'sosyal sayfa') + ' bağlantısı: ' + kisalt(url || girilen, 120),
  };
  const bilgi = platformGirdiBilgisi(url || girilen, platform);
  const kimlik = bosKimlik();
  kimlik.ad = bilgi.ad;
  return {
    ok: true,
    surum: SURUM,
    site: {
      girilen: String(girilen || ''), kok: bilgi.kok, son_adres: String(url || ''), https: false, durum_kodu: 0, sure_ms: 0, bayt: 0,
      platform_girdisi: true,
    },
    kimlik,
    izler: [{ platform, url: String(url || girilen || ''), nereden: 'baglanti' }],
    teknik: bosTeknik(),
    bulgular: [bulgu],
    tek_sey: {
      kod: 'site_kur',
      baslik: 'Önce kendi web siteni kur',
      neden: 'Sosyal medya sayfası site yerine geçmiyor; arama ve yapay zekâ cevapları kendi adresin olan bir siteyi okur.',
    },
    adimlar: [],
  };
}


// ---- iç sayfalar ------------------------------------------------------------
// Telefon, WhatsApp, e-posta, form, randevu ve sosyal bağlantılar çoğu sitede iletişim/hakkımızda sayfasında durur.
// Ana sayfadaki aynı alan adı (www ile ya da www'suz) bağlantılardan en çok 3 sayfa seçilir. Sıra: iletişim > randevu > hakkımızda.
// Yol deseni yolun İLK ya da SON parçasının başına bağlanır ("/urun/contact-lens", "/blog/kahve-hakkinda" seçilmez);
// bağlantı metni (≤40 karakter) ise serbest aranır. /blog/, /urun/, /kategori/ altındaki yollar hiç seçilmez.
const IC_SAYFA_SINIFLARI = [
  /^(?:iletisim|contact|bize[\s_-]*ulas)/,
  /^(?:randevu|rezervasyon|booking|appointment)/,
  /^(?:hakkimizda|hakkinda|about|kurumsal|sube)/,
];
const IC_SAYFA_METIN_SINIFLARI = [
  /iletisim|contact|bize[\s_-]*ulas/,
  /randevu|rezervasyon|booking|appointment/,
  /hakkimizda|hakkinda|about|kurumsal|sube/,
];
const IC_SAYFA_DISLANAN_KOK = new Set(['blog', 'urun', 'urunler', 'kategori', 'kategoriler']);
const IC_SAYFA_UZANTI = /\.(?:pdf|jpe?g|png|gif|webp|svg|ico|zip|rar|docx?|xlsx?|pptx?|mp[34]|avi|mov|css|js|json|xml|txt)$/i;
function wwwsiz(h) { return String(h || '').toLowerCase().replace(/\.$/, '').replace(/^www\./, ''); }
function icSayfaSinifi(yol, metin) {
  const y = katla(yol);
  const parcalar = y.split('/').filter(Boolean);
  if (parcalar.length && IC_SAYFA_DISLANAN_KOK.has(parcalar[0])) return -1;
  const sinirlar = parcalar.length ? [parcalar[0], parcalar[parcalar.length - 1]] : [];
  const m = metin && metin.length <= 40 ? katla(metin) : '';
  for (let i = 0; i < IC_SAYFA_SINIFLARI.length; i += 1) {
    if (sinirlar.some((p) => IC_SAYFA_SINIFLARI[i].test(p)) || (m && IC_SAYFA_METIN_SINIFLARI[i].test(m))) return i;
  }
  return -1;
}
function icSayfaSec(html, sonAdres) {
  let taban;
  try { taban = new URL(String(sonAdres)); } catch (_) { return []; }
  const t = sayfaTara(yorumSil(String(html || '')));
  const kendi = wwwsiz(taban.hostname);
  const anahtarDuz = (u) => u.protocol + '//' + wwwsiz(u.hostname) + (u.pathname.replace(/\/+$/, '') || '/');
  const kendiAnahtar = anahtarDuz(taban);
  const kaynak = t.dugmeler.filter((d) => d.href).map((d) => [d.href, d.metin]).concat(t.hrefler.map((h) => [h, '']));
  const adaylar = new Map();
  kaynak.forEach(([ham, metin], sira) => {
    const h = String(ham).trim();
    if (!h || h[0] === '#' || /^(?:tel|mailto|javascript|sms|data|whatsapp):/i.test(h)) return;
    let u;
    try { u = new URL(h, taban); } catch (_) { return; }
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || wwwsiz(u.hostname) !== kendi) return;
    if (u.port && u.port !== taban.port) return;
    let yol = u.pathname;
    try { yol = decodeURIComponent(yol); } catch (_) { /* ham yol */ }
    if (IC_SAYFA_UZANTI.test(yol)) return;
    const a = anahtarDuz(u);
    if (a === kendiAnahtar) return;
    const sinif = icSayfaSinifi(yol, metin);
    if (sinif < 0) return;
    u.hash = '';
    const onceki = adaylar.get(a);
    if (!onceki || sinif < onceki.sinif) adaylar.set(a, { url: u.href, yol: u.pathname.slice(0, 60), sinif, sira: onceki ? onceki.sira : sira });
  });
  return Array.from(adaylar.values()).sort((x, y) => (x.sinif - y.sinif) || (x.sira - y.sira)).slice(0, IC_SAYFA_EN_COK);
}

// robots.txt yol kuralları: ReclaTani grubu varsa o, yoksa * grubu. En uzun eşleşen kural kazanır; eşitlikte Allow.
function robotsYolKurallari(metin) {
  if (typeof metin !== 'string' || !metin.trim() || HTML_GIBI.test(metin)) return [];
  const gruplar = [];
  let g = null;
  for (const satir of metin.slice(0, 500000).split(/\r?\n/)) {
    const t = satir.replace(/#.*$/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(t);
    if (!m) continue;
    const alan = m[1].toLowerCase();
    const deger = m[2].trim();
    if (alan === 'user-agent') {
      if (!g || g.kuralVar) { g = { ajanlar: [], kuralVar: false, kurallar: [] }; gruplar.push(g); }
      g.ajanlar.push(deger.toLowerCase());
    } else if ((alan === 'disallow' || alan === 'allow') && g) {
      g.kuralVar = true;
      if (deger) g.kurallar.push({ izin: alan === 'allow', desen: deger });
    }
  }
  const benim = gruplar.filter((x) => x.ajanlar.some((a) => a.includes('reclatani')));
  const secilen = benim.length ? benim : gruplar.filter((x) => x.ajanlar.includes('*'));
  return secilen.reduce((acc, x) => acc.concat(x.kurallar), []);
}
// Doğrusal joker eşleyici (RegExp yok: desen uzaktan gelir, geri izleme ile olay döngüsü kilitlenmesin).
const ROBOTS_DESEN_EN_COK = 512;
const ROBOTS_JOKER_EN_COK = 24;
// Yüzde kodlama eşitleme (desen ve yol karşılaştırmadan önce): ASCII dışı karakter UTF-8 yüzde koduna çevrilir
// ('*' ve '$' ASCII olduğundan korunur), %xx dizileri büyük harfe alınır.
function robotsYolNormalle(s) {
  let c = '';
  for (const ch of String(s)) {
    if (ch.charCodeAt(0) < 128) { c += ch; continue; }
    for (const b of Buffer.from(ch, 'utf8')) c += '%' + (b < 16 ? '0' : '') + b.toString(16).toUpperCase();
  }
  return c.replace(/%[0-9a-fA-F]{2}/g, (x) => x.toUpperCase());
}
// Sınırı aşan desen (512 karakter / 24 joker) güvenle yorumlanamaz: Disallow ise "eşleşmiş" sayılır (belirsizde istek atılmaz).
function robotsDesenSinirAsar(desen) {
  const d = String(desen);
  return d.length > ROBOTS_DESEN_EN_COK || d.split('*').length - 1 > ROBOTS_JOKER_EN_COK;
}
function robotsYolEslesir(desen, yol) {
  if (robotsDesenSinirAsar(desen)) return true;
  desen = robotsYolNormalle(desen);
  yol = robotsYolNormalle(yol);
  const sonaKadar = desen.endsWith('$');
  const govde = sonaKadar ? desen.slice(0, -1) : desen;
  const parcalar = govde.split('*');
  if (parcalar.length === 1) return sonaKadar ? yol === govde : yol.startsWith(govde);
  if (!yol.startsWith(parcalar[0])) return false;
  let konum = parcalar[0].length;
  for (let i = 1; i < parcalar.length - 1; i += 1) {
    const k = yol.indexOf(parcalar[i], konum);
    if (k < 0) return false;
    konum = k + parcalar[i].length;
  }
  const son = parcalar[parcalar.length - 1];
  if (sonaKadar) return yol.length - son.length >= konum && yol.endsWith(son);
  return yol.indexOf(son, konum) >= 0;
}
function robotsYolaIzin(kurallar, yol) {
  let en = null;
  for (const k of kurallar) {
    if (robotsDesenSinirAsar(k.desen)) {
      if (!k.izin) return false;   // sınırı aşan Disallow: belirsiz, yasak say
      continue;                    // sınırı aşan Allow: izin vermek için güvenilmez, yok say
    }
    if (!robotsYolEslesir(k.desen, yol)) continue;
    if (!en || k.desen.length > en.desen.length || (k.desen.length === en.desen.length && k.izin)) en = k;
  }
  return !en || en.izin;
}

// Ana sayfadaki aynı kökenden betik adresleri (en çok BETIK_EN_COK_SAYI): ölçüm adı taşıyanlar önce.
function betikAdresleri(html, sonAdres) {
  let taban;
  try { taban = new URL(String(sonAdres)); } catch (_) { return []; }
  const t = sayfaTara(yorumSil(String(html || '')));
  const aday = [];
  for (const ham of t.betikler) {
    let u;
    try { u = new URL(String(ham).trim(), taban); } catch (_) { continue; }
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.origin !== taban.origin) continue;
    u.hash = '';
    if (!aday.includes(u.href)) aday.push(u.href);
  }
  const oncelik = (a) => (/olcum|analit|track|stat|metric|gtag|gtm|pixel|clarity|insight|izle/i.test(a) ? 0 : 1);
  return aday.map((a, i) => [a, i]).sort((x, y) => (oncelik(x[0]) - oncelik(y[0])) || (x[1] - y[1])).map((x) => x[0]).slice(0, BETIK_EN_COK_SAYI);
}

// Saf çözümleme: html + ekler → tam yanıt gövdesi. Ağ yok.
// ekler: {girilen, son_adres, durum_kodu, sure_ms, bayt, robots_metni, llms_metni, sitemap_metni, olculemedi:{robots_txt|llms|sitemap:neden},
//         https_hata, adimlar}   (adimlar[] = {ad, ms, durum})
function cozumle(html, ekler) {
  const e = ekler && typeof ekler === 'object' ? ekler : {};
  let taban;
  try { taban = new URL(String(e.son_adres || e.girilen || '')); } catch (_) { taban = new URL('http://ornek.invalid/'); }   // iç yedek taban (sağlayıcı değil; hukuk-isleyenler https adreslerini sayar)
  const https_ = taban.protocol === 'https:';
  const ham = String(html === null || html === undefined ? '' : html);
  const yorumsuz = yorumSil(ham);
  const t = sayfaTara(yorumsuz);

  const meta = (ad) => t.meta.get(ad) || '';
  const baslik = (t.baslik || '').slice(0, 200);
  const h1 = t.h1.slice(0, 200);
  const metaAciklama = duzMetin(meta('description')).slice(0, 300);
  const viewport = t.meta.has('viewport');
  const dil = String((t.htmlOz && t.htmlOz.lang) || '').toLowerCase().split(/[-_]/)[0].slice(0, 8);

  const ld = jsonldCozumle(t.ldBloklari);

  // Bağlantılar → izler
  const izler = [];
  const goruldu = new Set();
  const izEkle = (platform, adres, nereden, tb) => {
    if (!platform || izler.length >= 40) return;
    let u;
    try { u = new URL(adres, tb || taban); } catch (_) { return; }
    const anahtar = platform + '|' + u.host.toLowerCase() + u.pathname.replace(/\/+$/, '');
    if (goruldu.has(anahtar)) return;
    goruldu.add(anahtar);
    izler.push({ platform, url: u.href.slice(0, 300), nereden });
  };
  const telHam = [];
  const epostaHam = [];
  const baglantilariIsle = (tt, tb, nereden) => {
    for (const href of tt.hrefler) {
      const h = href.trim();
      if (/^tel:/i.test(h)) { const n = telNormalle(decodeURIComponent_(h.slice(4))); if (n) telHam.push(n); continue; }
      if (/^mailto:/i.test(h)) {
        const a = decodeURIComponent_(h.slice(7)).split('?')[0].trim().toLowerCase();
        if (a && a.includes('@')) epostaHam.push(a);
        continue;
      }
      if (!/^(https?:)?\/\//i.test(h) && !/^[a-z][a-z0-9+.-]*:/i.test(h)) continue;   // göreli yol: platform değil
      izEkle(platformBul(h, tb), h, nereden || 'baglanti', tb);
    }
    for (const src of tt.iframeler) {
      let u;
      try { u = new URL(src, tb); } catch (_) { continue; }
      if (platformAlani(u) === 'google_harita') izEkle('google_harita', u.href, nereden || 'gomulu', tb);
    }
  };
  baglantilariIsle(t, taban, null);
  for (const s2 of ld.sameAs) izEkle(platformBul(s2, taban), s2, 'jsonld_sameAs');

  // İç sayfalar (ana sayfadan sonra ayrıca çekilenler): yalnız telefon, e-posta, iz, form, randevu ve gömülü harita birleşir.
  // Başlık, H1, meta, JSON-LD ve viewport ana sayfadan kalır.
  const icSayfalar = (Array.isArray(e.ic_sayfalar) ? e.ic_sayfalar : []).filter((x) => x && typeof x.html === 'string' && x.url).slice(0, IC_SAYFA_EN_COK);
  const icBakilan = [];
  let icForm = false;
  let icRandevu = false;
  const icMetinTel = [];
  const icMetinEposta = [];
  const icLdTel = [];
  const icLdEposta = [];
  const icTaramalar = [];   // bağ çıkarımı için: {t, ld, tb}
  for (const sy of icSayfalar) {
    let tb;
    try { tb = new URL(sy.url); } catch (_) { continue; }
    const ti = sayfaTara(yorumSil(sy.html));
    icBakilan.push(kisalt(tb.pathname || '/', 40));
    baglantilariIsle(ti, tb, 'ic_sayfa');
    if (ti.form) icForm = true;
    if (randevuIziVar(ti, tb)) icRandevu = true;
    icMetinTel.push(...metindenTelefonlar(ti.gorunur));
    icMetinEposta.push(...metindenEpostalar(ti.gorunur));
    const li = jsonldCozumle(ti.ldBloklari);
    icLdTel.push(...li.telefonlar.map(telNormalle).filter(Boolean));
    icLdEposta.push(...li.epostalar.map((x) => x.trim().toLowerCase()));
    icTaramalar.push({ t: ti, ld: li, tb });
  }

  const telefonlar = benzersiz([
    ...telHam,
    ...ld.telefonlar.map(telNormalle).filter(Boolean),
    ...metindenTelefonlar(t.gorunur),
    ...icLdTel, ...icMetinTel,
  ]).slice(0, 5);
  const epostalar = benzersiz([
    ...epostaHam,
    ...ld.epostalar.map((x) => x.trim().toLowerCase()),
    ...metindenEpostalar(t.gorunur),
    ...icLdEposta, ...icMetinEposta,
  ]).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)).slice(0, 5);

  // kimlik.ad: JSON-LD name > og:site_name > başlığın '|' ya da '-' öncesi
  let ad = ld.ad;
  if (!ad) ad = duzMetin(meta('og:site_name'));
  if (!ad && baslik) {
    const parcalar = baslik.split(/\s*\|\s*|\s+[-–—]\s+/).map((x) => x.trim()).filter(Boolean);
    const genel = new Set(['ana sayfa', 'anasayfa', 'home', 'hos geldiniz', 'hosgeldiniz', 'welcome']);
    ad = parcalar.length > 1 && genel.has(katla(parcalar[0])) ? parcalar[1] : (parcalar[0] || baslik);
  }
  const kimlik = {
    ad: kisalt(ad, 120),
    aciklama: metaAciklama || kisalt(duzMetin(meta('og:description')), 300),
    dil,
    sehir: kisalt(ld.sehir, 80),
    telefonlar,
    epostalar,
    adres: kisalt(ld.adres, 200),
  };

  // Bağlar (deterministik; yeni istek yok): şirket adları, markalar, alt alanlar, kardeş siteler. Kişi adı ve numara değeri alınmaz.
  const kaynaklar = [{ t, ld, tb: taban, nereden: 'ana' }].concat(icTaramalar.map((x) => ({ ...x, nereden: 'ic_sayfa' })));
  const sirket = [];
  const markalar = [];
  const sirketEkle = (liste3, o2) => {
    if (liste3.length >= 10 || !o2.ad || liste3.some((x) => katla(x.ad) === katla(o2.ad))) return;
    liste3.push(o2);
  };
  let legalNameVar = false;
  let telifVar = false;
  let kurumsalKimlikVar = false;
  for (const k of kaynaklar) {
    if (k.ld.legalNameVar) legalNameVar = true;
    for (const x of k.ld.sirketler) { if (x.nereden === 'jsonld_legalName') legalNameVar = true; sirketEkle(sirket, x); }
    for (const x of k.ld.markalar) sirketEkle(markalar, x);
    if (k.ld.kurumsalNo) kurumsalKimlikVar = true;
  }
  for (const k of kaynaklar) {
    for (const x of telifSirketleri(k.t.gorunur)) {
      telifVar = true;
      sirketEkle(sirket, { ad: kisalt(x.ad, 120), nereden: k.nereden === 'ana' ? 'altbilgi' : 'altbilgi_ic_sayfa', kanit: x.kanit });
    }
    if (kurumsalNoVarMi(k.t.gorunur)) kurumsalKimlikVar = true;
  }
  const siteKoku = kokAlan(taban.hostname);
  const siteHosta = wwwsiz(taban.hostname);
  const altAlanlar = [];
  const kardesler = [];
  const hostEkle = (liste3, host, nereden) => {
    if (liste3.length >= 10 || liste3.some((x) => x.host === host)) return;
    liste3.push({ host, nereden });
  };
  for (const k of kaynaklar) {
    const altbilgiKumesi = new Set(k.t.altbilgiHrefler);
    const ajansKumesi = new Set(k.t.altbilgiAjansHrefler || []);
    for (const href of k.t.hrefler) {
      const b = baglantiAlanlari(href, k.tb);
      if (!b || platformAlani(b.u)) continue;
      const kok2 = kokAlan(b.host);
      if (kok2 === siteKoku) {
        if (b.host.startsWith('www.') || wwwsiz(b.host) === siteHosta) continue;
        if (ALTYAPI_ONEKI.test(b.host)) continue;   // cdn / static / img / assets / mail: dosya ve altyapı adresi, sitenin kolu değil
        hostEkle(altAlanlar, b.host, k.nereden === 'ana' ? 'baglanti' : 'ic_sayfa');
      } else if (altbilgiKumesi.has(href) && !ajansKumesi.has(href) && !kardesDisiMi(b.host)) {
        hostEkle(kardesler, wwwsiz(b.host), k.nereden === 'ana' ? 'altbilgi' : 'altbilgi_ic_sayfa');
      }
    }
    for (const s3 of k.ld.sameAs) {
      const b = baglantiAlanlari(s3, k.tb);
      if (!b || platformAlani(b.u) || kardesDisiMi(b.host) || kokAlan(b.host) === siteKoku) continue;
      hostEkle(kardesler, wwwsiz(b.host), 'jsonld_sameAs');
    }
  }
  const baglar = { sirket, markalar, alt_alanlar: altAlanlar, kardes_siteler: kardesler, kurumsal_kimlik_var: kurumsalKimlikVar };

  // Teknik
  // e.olculemedi: {robots_txt|llms|sitemap: neden} — dosya istenirken hata/zaman aşımı/5xx oldu. "Yok" DEĞİL, "bilinmiyor":
  // o dosyaya dayanan bulgu yazılmaz. Alan hiç verilmemişse (örn. doğrudan çağrı) dosya ölçülmüş ve yok sayılır.
  const ol = e.olculemedi && typeof e.olculemedi === 'object' ? e.olculemedi : {};
  const rkural = robotsCozumle(typeof e.robots_metni === 'string' ? e.robots_metni : null);
  const llmsMetni = typeof e.llms_metni === 'string' ? e.llms_metni : '';
  const llmsVar = !!llmsMetni.trim() && !HTML_GIBI.test(llmsMetni);
  const sitemapMetni = typeof e.sitemap_metni === 'string' ? e.sitemap_metni : '';
  const sitemapVar = /<(urlset|sitemapindex)[\s>]/i.test(sitemapMetni.slice(0, 20000)) || rkural.sitemap;
  // Site haritası "yok" denebilmesi için hem /sitemap.xml hem tarama kuralı dosyası ölçülmüş olmalı (Sitemap satırı orada olabilir).
  const sitemapOlculemedi = !sitemapVar && !!(ol.sitemap || ol.robots);
  const llmsOlculemedi = !llmsVar && !!ol.llms;
  const olculmeyenler = [];
  if (sitemapOlculemedi) olculmeyenler.push('site haritası');
  if (llmsOlculemedi) olculmeyenler.push('llms.txt');
  if (ol.robots) olculmeyenler.push('tarama kuralları');
  // Ana HTML + aynı kökenden çekilen betikler (ekler.betik_metinleri): bazı siteler ölçümü bir betik dosyası üzerinden yükler.
  const betikMetni = Array.isArray(e.betik_metinleri) ? e.betik_metinleri.filter((x) => typeof x === 'string').join('\n') : '';
  const analitikKaynagi = betikMetni ? yorumsuz + '\n' + betikMetni : yorumsuz;
  const analitik = ANALITIK_IZLERI.filter(([, re]) => re.test(analitikKaynagi)).map(([k]) => k);
  const randevuVar = randevuIziVar(t, taban) || icRandevu;
  const formVar = t.form || icForm;

  const teknik = {
    baslik, h1, meta_aciklama: metaAciklama, viewport,
    jsonld_turleri: ld.turler,
    'robots': { var: rkural.var, ai_yasak: rkural.ai_yasak, ai_izinli: rkural.ai_izinli },
    llms_txt: llmsVar, sitemap: sitemapVar, analitik, form_var: formVar, randevu_var: randevuVar,
  };

  // Bulgular: yalnız ölçülene dayanır; her birinde kanıt var.
  const bulgular = [];
  // İç sayfa okunduysa "bulunamadı" kanıtı hangi sayfalara bakıldığını söyler.
  const bakilanCumle = icBakilan.length
    ? 'ana sayfada' + (icBakilan.length === 1 ? ' ve ' + icBakilan[0] + ' sayfasında'
      : ', ' + icBakilan.slice(0, -1).join(', ') + ' ve ' + icBakilan[icBakilan.length - 1] + ' sayfalarında') + ' bulunamadı'
    : '';
  const yok = (x) => (bakilanCumle ? x + ' — ' + bakilanCumle : 'bulunamadı: ' + x);
  const ekle = (kod, agirlik, baslik2, aciklama, kanit) => bulgular.push({ kod, agirlik, baslik: baslik2, aciklama, kanit: kisalt(kanit, 280) });
  const whatsappVar = izler.some((x) => x.platform === 'whatsapp');
  const sureMs = Number(e.sure_ms) || 0;
  const bayt = Number(e.bayt) || Buffer.byteLength(ham);

  if (!https_) {
    ekle('https', 'yuksek', 'Tarayıcı siteni “güvenli değil” diye gösteriyor',
      'Siten kilitli bağlantıyla (https) açılmıyor; bu uyarıyı gören müşteri sana güvenmekte zorlanır.',
      (e.https_hata ? 'https bağlantısı kurulamadı: ' + e.https_hata + ' · ' : '') + 'son adres: ' + taban.href);
  }
  if (!viewport) {
    ekle('viewport', 'yuksek', 'Siten telefona göre ayarlanmamış',
      'Telefondan açan müşteri yazıyı küçük, sayfayı bozuk görür.',
      'bulunamadı: <meta name="viewport">');
  }
  if (!telefonlar.length && !whatsappVar) {
    ekle('telefon', 'yuksek', 'Seni arayacak numara görünmüyor',
      'Sitende dokununca arayan bir numara ya da WhatsApp yolu yok; müşteri sana kısa yoldan ulaşamıyor.',
      yok('tel: bağlantısı, WhatsApp bağlantısı, sayfada telefon numarası'));
  }
  if (!izler.some((x) => x.platform === 'google_harita' || x.platform === 'google_isletme')) {
    ekle('google_harita', 'yuksek', 'Sitende Google Haritalar izi yok',
      'Yakında arayan müşteri haritaya bakar; siten oradaki kaydına bağlanmıyor.',
      yok('Google Haritalar bağlantısı, gömülü harita, Google İşletme bağlantısı'));
  }
  if (!ld.turler.length) {
    ekle('jsonld', 'yuksek', 'Google ve yapay zekâ işletmeni tanıyamıyor',
      'Sayfanda işletmenin adını, işini ve yerini makinenin okuyacağı biçimde anlatan bölüm (yapılandırılmış veri) yok.',
      'bulunamadı: <script type="application/ld+json">');
  } else if (!ld.isletmeVar) {
    ekle('jsonld', 'yuksek', 'Google ve yapay zekâ işletmeni tanıyamıyor',
      'Sayfanda yapılandırılmış veri var ama işletmenin türünü anlatan bölüm yok.',
      'bulunan türler: ' + ld.turler.join(', '));
  }
  if (rkural.ai_yasak.length) {
    ekle('ai_yasak', 'yuksek', 'Yapay zekâ arama botlarına kapın kapalı',
      'Sitenin tarama kuralları ' + rkural.ai_yasak.join(', ') + ' botlarını geri çeviriyor; yapay zekâ cevaplarında adın geçemez.',
      'Disallow: / → ' + rkural.ai_yasak.join(', '));
  }
  if (baslik.length < 10 || h1.length < 3) {
    ekle('baslik', 'orta', 'Sayfanın adı ya da ana başlığı eksik',
      'Aramada ve sayfanın tepesinde ilk görünen satır boş ya da çok kısa; müşteri kim olduğunu anlamıyor.',
      'başlık: ' + (baslik ? '"' + kisalt(baslik, 60) + '"' : 'bulunamadı') + ' · H1: ' + (h1 ? '"' + kisalt(h1, 60) + '"' : 'bulunamadı'));
  }
  if (!metaAciklama) {
    ekle('meta', 'orta', 'Google\'da adının altında görünen açıklama yok',
      'Arama sonucunda seni anlatan satırı sen yazmamışsın; Google sayfandan kendi seçtiği bir parçayı gösteriyor.',
      'bulunamadı: <meta name="description">');
  }
  if (!formVar && !randevuVar) {
    ekle('form', 'orta', 'Sana yazacak ya da randevu alacak yer yok',
      'Müşteri sayfadan ayrılmadan mesaj bırakamıyor, randevu alamıyor.',
      yok('<form>, randevu ya da rezervasyon bağlantısı'));
  }
  if (!analitik.length) {
    ekle('analitik', 'orta', 'Siteye kimin, nereden geldiğini ölçmüyorsun',
      'Hangi yolun müşteri getirdiğini görmeden neyi büyüteceğini seçemezsin.',
      'bulunamadı: Google Analytics, Etiket Yöneticisi, Meta piksel, Clarity, Hotjar, Yandex, TikTok piksel, Vercel Analytics');
  }
  if (!sitemapVar && !sitemapOlculemedi) {
    ekle('sitemap', 'orta', 'Google sayfalarının listesini bulamıyor',
      'Site haritası (sitemap.xml) yok; arama motoru bazı sayfalarını hiç görmeyebilir.',
      'bulunamadı: /sitemap.xml ve tarama kuralı dosyasında Sitemap satırı');
  }
  if (!izler.some((x) => SOSYAL_PLATFORMLAR.has(x.platform))) {
    ekle('sosyal', 'orta', 'Sitende sosyal medya bağlantın yok',
      'Müşteri seni Instagram ya da başka bir hesapta doğrulayamıyor.',
      yok('Instagram, Facebook, X, YouTube, LinkedIn, TikTok, Telegram bağlantısı'));
  }
  if (bayt > AGIR_SAYFA_BAYT || sureMs > YAVAS_YANIT_MS) {
    ekle('agir_sayfa', 'orta', 'Sayfan geç açılıyor',
      (sureMs > YAVAS_YANIT_MS
        ? 'Sayfa ' + (sureMs / 1000).toFixed(1).replace('.', ',') + ' saniyede açıldı; bekleyen müşteri neler sunduğunu görmeden gider.'
        : 'Sayfan geç açılıyor; bekleyen müşteri neler sunduğunu görmeden gider.'),
      'boyut: ' + (bayt > AGIR_SAYFA_BAYT ? 'en az ' : '') + (bayt / (1024 * 1024)).toFixed(1) + ' MB · cevap süresi: ' + (sureMs / 1000).toFixed(1) + ' sn');
  }
  if (!legalNameVar && !telifVar) {
    ekle('kurumsal_kimlik', 'dusuk', 'Sitede şirketin resmî adı görünmüyor',
      'Google ve yapay zekâ işletmeni kimin işlettiğini doğrulayamıyor.',
      yok('JSON-LD legalName, altbilgide © <yıl> <şirket adı> A.Ş. / Ltd. Şti. / Inc. / GmbH'));
  }
  if (!llmsVar && !llmsOlculemedi) {
    ekle('llms', 'dusuk', 'Yapay zekâya siteni özetleyen dosya (llms.txt) yok',
      'Bu dosya tek başına seni cevaba sokmaz; yapay zekânın siteni kısa yoldan okumasını sağlar.',
      'bulunamadı: /llms.txt');
  }
  const sirali = bulguSirala(bulgular);

  return {
    ok: true,
    surum: SURUM,
    site: {
      girilen: String(e.girilen || ''),
      kok: taban.hostname.replace(/^www\./, ''),
      son_adres: taban.href,
      https: https_,
      durum_kodu: Number(e.durum_kodu) || 0,
      sure_ms: sureMs,
      bayt,
    },
    kimlik,
    izler,
    teknik,
    baglar,
    bulgular: sirali,
    tek_sey: tekSeyBul(sirali, olculmeyenler),
    adimlar: Array.isArray(e.adimlar) ? e.adimlar : [],
  };
}

function decodeURIComponent_(s) { try { return decodeURIComponent(s); } catch (_) { return s; } }

// ---------------------------------------------------------------------------
// HTTP katmanı
// ---------------------------------------------------------------------------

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

const SEL_EN_COK_IP = 5000;
// Tabloyu topluca silmek bir istemcinin herkesin sayacını sıfırlamasına yol açar: önce süresi dolanlar, sonra en eskiler gider.
function selBuda(simdi) {
  for (const [k, v] of selSayaci) { if (!v.length || simdi - v[v.length - 1] >= SEL_PENCERESI_MS) selSayaci.delete(k); }
  for (const k of selSayaci.keys()) { if (selSayaci.size <= SEL_EN_COK_IP) break; selSayaci.delete(k); }
}
function selAsildiMi(ip) {
  const simdi = Date.now();
  const l = (selSayaci.get(ip) || []).filter((x) => simdi - x < SEL_PENCERESI_MS);
  l.push(simdi);
  selSayaci.delete(ip);       // ekleme sırası = son istek sırası: en eski kayıt Map'in başında kalır
  selSayaci.set(ip, l);
  if (selSayaci.size > SEL_EN_COK_IP) selBuda(simdi);
  return l.length > SEL_ESIGI;
}
function selSifirla() { selSayaci.clear(); }

// nesne · 'buyuk' · 'bozuk'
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

// 401/403/429 ya da bilinen bot koruması sınav sayfası (Cloudflare vb.): site okumamıza kapalı.
function botEngeliMi(y) {
  if (y.durum === 401 || y.durum === 403 || y.durum === 429) return true;
  const b = y.basliklar || {};
  if (b['cf-mitigated']) return true;
  if (y.durum === 503 && /cloudflare|ddos-guard|sucuri|akamai/i.test(String(b.server || ''))) {
    return /just a moment|attention required|captcha|checking your browser/i.test(String(y.govde || '').slice(0, 20000));
  }
  return false;
}
function sayfaMi(basliklar) {
  const tur = String((basliklar && basliklar['content-type']) || '').toLowerCase();
  return !tur || /html|xml|text\/plain/.test(tur);
}
// Yan dosya (robots.txt, llms.txt, sitemap.xml) ölçümü → {durum, metin, olculemedi}.
//   yok: 404/410 ya da 200 ama sayfa (HTML) döndü · ölçülemedi: hata, zaman aşımı, 5xx, 401/403/429, çözülmemiş yönlendirme.
function yanSonuc(o) {
  if (!o || o.hata) {
    const h = o && o.hata;
    const durum = h instanceof AdresHatasi ? 'adres_engellendi' : (h && h.neden === 'zaman_asimi' ? 'zaman_asimi' : 'baglanti_hatasi');
    return { durum, metin: null, olculemedi: true };
  }
  const y = o.deger;
  if (y.durum === 200) {
    const tur = String((y.basliklar && y.basliklar['content-type']) || '').toLowerCase();
    if (/text\/html/.test(tur)) return { durum: 'yok', metin: null, olculemedi: false };
    return { durum: 'tamam', metin: govdeCoz(y.govde, y.basliklar), olculemedi: false };
  }
  if (y.durum === 401 || y.durum === 403 || y.durum === 429) return { durum: 'engellendi', metin: null, olculemedi: true };
  if (y.durum >= 500) return { durum: 'sunucu_hatasi', metin: null, olculemedi: true };
  if (y.durum >= 300 && y.durum < 400) return { durum: 'yonlendirme', metin: null, olculemedi: true };
  return { durum: 'yok', metin: null, olculemedi: false };
}

// https'e düşme: bağlantı reddi, TLS/sertifika sorunu ya da kopma. Zaman aşımı ve ad bulunamadı http ile düzelmez.
function httpDenenebilir(h) {
  return h instanceof ErisimHatasi && ['baglanti_reddedildi', 'sertifika', 'tls', 'baglanti'].includes(h.neden);
}

// Test kancası: ağ gerektirmeden uç davranışını sınamak için çekici ve DNS çözücü değiştirilebilir.
const ic = { getir, cozucu: undefined };

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return yanit(res, 405, { ok: false, hata: 'yontem', mesaj: 'Yalnız POST kabul edilir.' });
  }
  const origin = req.headers && req.headers.origin;
  if (origin) {
    let host = null;
    try { host = new URL(String(origin)).host; } catch (_) { host = null; }
    if (!host || host !== String(req.headers.host || '')) {
      return yanit(res, 403, { ok: false, hata: 'koken', mesaj: 'Bu istek bu siteden gelmedi.' });
    }
  }
  const govde = govdeyiOku(req);
  if (govde === 'buyuk') return yanit(res, 413, { ok: false, hata: 'govde', mesaj: 'İstek çok büyük.' });
  if (govde === 'bozuk') return yanit(res, 400, { ok: false, hata: 'adres', mesaj: 'İstek okunamadı.' });

  const ip = ipAl(req);
  if (selAsildiMi(ip)) {
    return yanit(res, 429, { ok: false, hata: 'sel', mesaj: 'Çok sık denedin. Birkaç dakika sonra tekrar dene.' });
  }

  const n = normalle(typeof govde.site === 'string' ? govde.site : '');
  if (!n.ok) return yanit(res, 400, { ok: false, hata: 'adres', mesaj: n.mesaj });
  if (n.sosyal) return yanit(res, 200, sosyalYanit(n.girilen, n.sosyal, n.url));

  const r = await oku(n);
  return yanit(res, r.kod, r.govde);
}

// Ölçümün çekirdeği (HTTP kabuğundan ayrı): /api/isletme aynı okumayı sunucu içinde yeniden kullanır.
// `n` = normalle() çıktısı (ok, sosyal olmayan). {kod, govde, html, ic_sayfalar}: html/ic_sayfalar yalnız başarıda.
async function oku(n, secenek) {
  const dis = secenek && secenek.sinyal;                 // dıştan iptal (ör. /api/isletme bütçesi)
  const yalnizAna = !!(secenek && secenek.yalnizAna);   // iç sayfa ve betik okunmaz
  const sn = (ms) => (dis ? AbortSignal.any([AbortSignal.timeout(ms), dis]) : AbortSignal.timeout(ms));
  const iptal = () => !!(dis && dis.aborted);
  const t0 = Date.now();
  const onbellek = new Map();
  const ortak = { onbellek, cozucu: ic.cozucu };
  try {
    // İlk denetim: özel adres → 400, çözülemeyen ad → 422. Hiçbir istek bundan önce çıkmaz.
    await adresDenetle(n.url, ic.cozucu, sn(ANA_ZAMAN_ASIMI_MS), onbellek);

    const olc = async (fn) => {
      const t = Date.now();
      let deger = null;
      let hata = null;
      try { deger = await fn(); } catch (err) { hata = err; }
      return { deger, hata, ms: Date.now() - t };
    };
    // Dört istek paralel: ana sayfa + üç yan dosya (aynı kökenden).
    const topla = (anaUrl, anaMs, yanMs) => {
      const kok = new URL(anaUrl).origin;
      const yan = (yol) => olc(() => ic.getir(kok + yol, {
        ...ortak, sinyal: sn(yanMs), enCokBayt: YAN_EN_COK_BAYT, kabul: 'text/plain,*/*;q=0.5',
      }));
      return Promise.all([
        olc(() => ic.getir(anaUrl, {
          ...ortak, sinyal: sn(anaMs), enCokBayt: ANA_EN_COK_BAYT, sayimSiniri: AGIR_SAYFA_BAYT + 1,
          kabul: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
        })),
        yan('/robots.txt'), yan('/llms.txt'), yan('/sitemap.xml'),
      ]);
    };

    const adimlar = [];
    let [ana, robots, llms, sitemap] = await topla(n.url, ANA_ZAMAN_ASIMI_MS, YAN_ZAMAN_ASIMI_MS);
    let httpsHata = '';
    // Şema yazılmadan girilen adres https ile açılmadıysa http bir kez denenir (aynı SSRF denetimiyle, kalan süre içinde).
    if (ana.hata && !iptal() && !n.semaVar && n.url.startsWith('https:') && httpDenenebilir(ana.hata)) {
      const kalan = Math.min(ANA_ZAMAN_ASIMI_MS, TOPLAM_BUTCE_MS - (Date.now() - t0));
      if (kalan >= 1500) {
        const u2 = new URL(n.url);
        u2.protocol = 'http:';
        if (u2.port === '443') u2.port = '';
        const ikinci = await topla(u2.href, kalan, Math.min(YAN_ZAMAN_ASIMI_MS, kalan));
        adimlar.push({ ad: 'https_deneme', ms: ana.ms, durum: ana.hata.neden === 'zaman_asimi' ? 'zaman_asimi' : 'baglanti_hatasi' });
        if (!ikinci[0].hata) { httpsHata = ana.hata.message; [ana, robots, llms, sitemap] = ikinci; }
      }
    }
    if (ana.hata) throw ana.hata;
    const y = ana.deger;
    if (botEngeliMi(y)) throw new ErisimHatasi('Bu site okumamıza kapalı, bu yüzden ölçülemedi.', 'engel', 'erisim_engelli');
    if (y.durum === 404 || y.durum === 410) throw new ErisimHatasi('Bu adreste sayfa bulunamadı (' + y.durum + '). Adresi kontrol et.', 'yok', 'sayfa_yok');
    if (y.durum >= 400) throw new ErisimHatasi('Site ' + y.durum + ' cevabı verdi, bu yüzden ölçülemedi.', 'durum', 'ulasilamadi');
    if (y.durum >= 300) throw new ErisimHatasi('Site yönlendirmeyi tamamlamadı.', 'yonlendirme', 'ulasilamadi');
    if (!sayfaMi(y.basliklar)) throw new ErisimHatasi('Bu adres bir web sayfası değil, bu yüzden ölçülemedi.', 'icerik', 'html_degil');

    const html = govdeCoz(y.govde, y.basliklar);
    // Ölçüm betiği ayrı dosyada olabilir (ör. /assets/olcum.js): aynı kökenden en çok 3 betik, aynı SSRF/sabit adres kalkanıyla.
    const betikMetinleri = [];
    let betikAdimi = null;
    let icAdimi = null;
    let icSayfalar = [];
    const betikIsle = async () => {
      const betikAdaylari = betikAdresleri(html, y.son_adres);
      const betikKalan = Math.min(BETIK_ZAMAN_ASIMI_MS, BETIK_BUTCE_MS - (Date.now() - t0) - 200);
      if (!yalnizAna && !iptal() && betikAdaylari.length && betikKalan >= 500) {
        const tb = Date.now();
        const sonuclar = await Promise.all(betikAdaylari.map((a) => olc(() => ic.getir(a, {
          ...ortak, sinyal: sn(betikKalan), enCokBayt: BETIK_EN_COK_BAYT, kabul: 'application/javascript,text/javascript,*/*;q=0.5',
        })).then((o) => yanSonuc(o))));
        for (const r of sonuclar) if (r.durum === 'tamam' && r.metin) betikMetinleri.push(r.metin);
        const ilkHata = sonuclar.find((r) => r.durum !== 'tamam');
        betikAdimi = { ad: 'betikler', ms: Date.now() - tb, durum: betikMetinleri.length || !ilkHata ? 'tamam' : ilkHata.durum };
      }
    };
    // İç sayfalar (iletişim, randevu, hakkımızda): en çok 3, paralel; robots.txt Disallow'una uyar; aynı SSRF/sabit adres kalkanı.
    const icIsle = async () => {
      if (yalnizAna || iptal()) return;
      const adaylar = icSayfaSec(html, y.son_adres);
      if (!adaylar.length) return;
      const kalan0 = Math.min(IC_SAYFA_ZAMAN_ASIMI_MS, TOPLAM_BUTCE_MS - (Date.now() - t0) - 400);   // 400 ms: çözümleme payı
      if (kalan0 < IC_SAYFA_EN_AZ_KALAN_MS) { icAdimi = { ad: 'ic_sayfalar', ms: 0, durum: 'atlandi', sayfa: 0 }; return; }
      // robots.txt sonucu Google belirtimine göre: 429/5xx/zaman aşımı/bağlantı hatası/çözülmemiş yönlendirme → iç sayfa atlanır;
      // 401/403/404 (429 dışı 4xx) → kısıt yok sayılır. robots.txt ana sayfanın son kökeninden gelmediyse de atlanır.
      const robotsBelirsiz = () => {
        if (robots.hata || !robots.deger) return true;
        const d = robots.deger.durum;
        if (d === 429 || d >= 500 || (d >= 300 && d < 400)) return true;
        try { return new URL(robots.deger.son_adres).origin !== new URL(y.son_adres).origin; } catch (_) { return true; }
      };
      if (robotsBelirsiz()) { icAdimi = { ad: 'ic_sayfalar', ms: 0, durum: 'atlandi', sayfa: 0 }; return; }
      const kurallar = robotsYolKurallari(yanSonuc(robots).metin);
      const izinli = (adres) => { const u = new URL(adres); return robotsYolaIzin(kurallar, u.pathname + u.search); };
      const secilen = adaylar.filter((a) => izinli(a.url));
      if (!secilen.length) { icAdimi = { ad: 'ic_sayfalar', ms: 0, durum: 'robots_yasak', sayfa: 0 }; return; }
      const tb = Date.now();
      const kok = wwwsiz(new URL(y.son_adres).hostname);
      const sonuclar = await Promise.all(secilen.map((a) => olc(() => ic.getir(a.url, {
        ...ortak, sinyal: sn(kalan0), enCokBayt: IC_SAYFA_EN_COK_BAYT,
        yonlendirmeIzni: (adres) => { try { const u = new URL(adres); return wwwsiz(u.hostname) === kok && izinli(u.href); } catch (_) { return false; } },
        kabul: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      }))));
      for (const r of sonuclar) {
        const d = r.deger;
        if (r.hata || !d || d.durum !== 200 || !sayfaMi(d.basliklar) || botEngeliMi(d)) continue;
        let son;
        try { son = new URL(d.son_adres); } catch (_) { continue; }
        if (wwwsiz(son.hostname) !== kok || !izinli(son.href)) continue;   // yönlendirme başka alan adına ya da yasak yola gittiyse okunmaz
        icSayfalar.push({ url: son.href, html: govdeCoz(d.govde, d.basliklar) });
      }
      icAdimi = { ad: 'ic_sayfalar', ms: Date.now() - tb, durum: icSayfalar.length ? 'tamam' : 'okunamadi', sayfa: icSayfalar.length };
    };
    await Promise.all([betikIsle(), icIsle()]);
    const t1 = Date.now();
    const yr = yanSonuc(robots);
    const yl = yanSonuc(llms);
    const ys = yanSonuc(sitemap);
    const olculemedi = {};
    if (yr.olculemedi) olculemedi.robots = yr.durum;
    if (yl.olculemedi) olculemedi.llms = yl.durum;
    if (ys.olculemedi) olculemedi.sitemap = ys.durum;
    const sonuc = cozumle(html, {
      girilen: n.girilen,
      son_adres: y.son_adres,
      durum_kodu: y.durum,
      sure_ms: y.sure_ms,
      bayt: y.bayt,
      robots_metni: yr.metin,
      llms_metni: yl.metin,
      sitemap_metni: ys.metin,
      betik_metinleri: betikMetinleri,
      ic_sayfalar: icSayfalar,
      olculemedi,
      https_hata: httpsHata,
      adimlar: [],
    });
    sonuc.adimlar = adimlar.concat([
      { ad: 'ana_sayfa', ms: ana.ms, durum: 'tamam' },
      { ad: 'robots', ms: robots.ms, durum: yr.durum },
      { ad: 'llms', ms: llms.ms, durum: yl.durum },
      { ad: 'sitemap', ms: sitemap.ms, durum: ys.durum },
    ].concat(betikAdimi ? [betikAdimi] : [], icAdimi ? [icAdimi] : [], [
      { ad: 'cozumle', ms: Date.now() - t1, durum: 'tamam' },
    ]));
    console.log('tani-site: tamam', { sure_ms: Date.now() - t0, bulgu: sonuc.bulgular.length, kesildi: !!y.kesildi, olculemedi: Object.keys(olculemedi).length });
    return { kod: 200, govde: sonuc, html, ic_sayfalar: icSayfalar };
  } catch (e) {
    if (e instanceof AdresHatasi) return { kod: 400, govde: { ok: false, hata: 'adres', mesaj: e.message } };
    if (e instanceof ErisimHatasi) {
      console.log('tani-site: ulaşılamadı', e.kod, e.message);
      return { kod: 422, govde: { ok: false, hata: e.kod || 'ulasilamadi', mesaj: e.message } };
    }
    console.error('tani-site: beklenmeyen hata', e && e.name, e && e.message);
    return { kod: 500, govde: { ok: false, hata: 'ic_hata', mesaj: 'Ölçüm sırasında beklenmeyen bir aksilik oldu. Biraz sonra tekrar dene.' } };
  }
}

// Ana sayfa 6 sn + çözümleme; Vercel'in varsayılan 10 sn sınırı içinde kalır.
module.exports = handler;
module.exports.config = { maxDuration: 10 };
module.exports.cozumle = cozumle;
module.exports.oku = oku;
module.exports.sayfaTara = sayfaTara;
module.exports.yorumSil = yorumSil;
module.exports.normalle = normalle;
module.exports.ozelAdresMi = ozelAdresMi;
module.exports.adresDenetle = adresDenetle;
module.exports.platformBul = platformBul;
module.exports.robotsCozumle = robotsCozumle;
module.exports.sosyalYanit = sosyalYanit;
module.exports.betikAdresleri = betikAdresleri;
module.exports.icSayfaSec = icSayfaSec;
module.exports.robotsYolKurallari = robotsYolKurallari;
module.exports.robotsYolaIzin = robotsYolaIzin;
module.exports.botEngeliMi = botEngeliMi;
module.exports.jsonldCozumle = jsonldCozumle;
module.exports.telNormalle = telNormalle;
module.exports.govdeyiOku = govdeyiOku;
module.exports.selSifirla = selSifirla;
module.exports.AdresHatasi = AdresHatasi;
module.exports.ErisimHatasi = ErisimHatasi;
module.exports.AI_BOTLARI = AI_BOTLARI;
module.exports.yanSonuc = yanSonuc;
module.exports.httpDenenebilir = httpDenenebilir;
module.exports._ic = ic;
module.exports.selAsildiMi = selAsildiMi;
module.exports._selSayaci = selSayaci;
module.exports._istek = istek;

'use strict';
// =============================================================================
// /api/tani — Müşteri tanıma motoru (Vercel serverless, AYNI ORIGIN).
// İş kaydı: uzayzihin/recla-bilinc#552 (Mustafa hattı). Dayanak: Final Liste 21
// (#253: iş 5 iç sayfalar · 6 iz toplama · 8 izleme izi · 18 platform bakışı ·
// 21 teşhis) ve CTA planı «yalnız web sitesi» (recla-cta-plan 17 Kas).
//
// Girdi → işleme → çıktı. Tek istek tek adımdır; adımları tarayıcıdaki ajan
// döngüsü sırayla çağırır (uzun soluklu, her adım ekranda satır satır görünür):
//   POST {adim:"oku", site}                      → ana sayfa + robots.txt + iç sayfalar,
//                                                   kimlik, izleme izi, sosyal hesap adayları
//   POST {adim:"linkler", site, linkler[], tarama} → verilen hesaplar: platform, sitede
//                                                   neden bulunamadı (ölçülmüş), ne yapılmalı
//   POST {adim:"strateji", tarama, hesaplar[]}   → yedi soru, ara aday kaçak, strateji,
//                                                   video önerileri, pazarlama seçenekleri
//
// Kaynak İzi kuralı: her öneri satırı `api/_tani-bilgi.json` kataloğundan bir kurala
// (ders kimliği · ham dosya · satır · birebir alıntı; dogrulama=GECTI) bağlıdır. Kurala
// bağlanmayan hüküm yazılmaz; ölçülemeyen "ölçülemedi: <neden>" diye döner.
//
// Güvenlik: yalnız http/https · özel/yerel IP yok (DNS çözülür, her yönlendirmede yeniden
// denetlenir) · en çok 3 yönlendirme · 7 sn zaman aşımı · gövde en çok 1,5 MB · robots.txt'e
// uyulur. Sosyal platformlara (Instagram, Facebook, TikTok, LinkedIn, X) robotla GİRİLMEZ
// (#351 madde 6: hesap riski); hesap içeriği yalnız sahibinin bağladığı resmî yoldan okunur.
// Model yok, ücretli API yok, anahtar yok.
// =============================================================================

const dns = require('node:dns').promises;
const net = require('node:net');
const http = require('node:http');
const https = require('node:https');
const BILGI = require('./_tani-bilgi.json');
const OGREN = require('./_tani-ogren.js');
const KALKAN = require('./_tani-kalkan.js'); // #591 kalıcı sınır, önbellek, tavan, durdurma, üye kapısı

const AJAN = 'ReclaTaniBot/1.0 (+https://recla.app/tani)';
const ZAMAN_ASIMI_MS = 7000;
const EN_BUYUK_SAYFA = 1.5 * 1024 * 1024;
const EN_BUYUK_GOVDE = 64 * 1024;
const IC_SAYFA_SINIRI = 4;
const ADIM_BUTCE_MS = 22000; // oku adımının toplam süresi (vercel.json maxDuration 30 sn)
const HIZ_PENCERESI_MS = 10 * 60 * 1000;
const HIZ_ESIGI = 40; // 10 dakikada IP başına adım (bir tanıma ≈ 3-4 adım)
// Bellek sayacı yalnız ani sele karşı ilk süzgeç; asıl sınır kalıcı (KALKAN.hakAl, tani_sayac; #591 madde 1).
const hizSayaci = new Map();

// ---------------------------------------------------------------- platformlar
const PLATFORMLAR = [
  { k: 'instagram', ad: 'Instagram', alan: /(^|\.)instagram\.com$/, yol: /^\/([A-Za-z0-9._]{1,30})\/?$/, hari: /^(p|reel|reels|explore|accounts|stories|tv|about|legal|developer)$/i, sosyal: true },
  { k: 'facebook', ad: 'Facebook', alan: /(^|\.)(facebook|fb)\.com$/, yol: /^\/((?:profile\.php)|[A-Za-z0-9.\-]{2,80})\/?$/, hari: /^(sharer|sharer\.php|share|dialog|plugins|tr|login|policies|help|events|groups|watch|photo\.php|marketplace|gaming|reel|reels|stories|hashtag|pages|privacy|business|ads)$/i, sosyal: true },
  { k: 'x', ad: 'X (Twitter)', alan: /(^|\.)(twitter|x)\.com$/, yol: /^\/([A-Za-z0-9_]{1,15})\/?$/, hari: /^(intent|share|home|search|hashtag|i|privacy|tos|login|explore|notifications|messages|settings|compose|signup)$/i, sosyal: true },
  { k: 'youtube', ad: 'YouTube', alan: /(^|\.)youtube\.com$/, yol: /^\/(@[A-Za-z0-9._\-]{1,100}|channel\/[A-Za-z0-9_\-]{10,40}|c\/[^/]{1,100}|user\/[^/]{1,100})\/?/, hari: /^(watch|embed|results|shorts|playlist)$/i, sosyal: true },
  { k: 'tiktok', ad: 'TikTok', alan: /(^|\.)tiktok\.com$/, yol: /^\/(@[A-Za-z0-9._]{2,24})\/?$/, hari: /^$/, sosyal: true },
  { k: 'linkedin', ad: 'LinkedIn', alan: /(^|\.)linkedin\.com$/, yol: /^\/((?:company|in|school)\/[^/?#]{2,100})\/?/, hari: /^(shareArticle|sharing)$/i, sosyal: true },
  { k: 'pinterest', ad: 'Pinterest', alan: /(^|\.)pinterest\.(com|com\.tr)$/, yol: /^\/([A-Za-z0-9_]{3,30})\/?$/, hari: /^(pin|search)$/i, sosyal: true },
  { k: 'threads', ad: 'Threads', alan: /(^|\.)threads\.(net|com)$/, yol: /^\/(@[A-Za-z0-9._]{1,30})\/?$/, hari: /^$/, sosyal: true },
  { k: 'whatsapp', ad: 'WhatsApp', alan: /(^|\.)(wa\.me|whatsapp\.com|api\.whatsapp\.com)$/, yol: /^\/(\+?\d{8,15}|send|message\/[A-Za-z0-9]+)\/?/, hari: /^$/, sosyal: false },
  { k: 'telegram', ad: 'Telegram', alan: /(^|\.)(t\.me|telegram\.me)$/, yol: /^\/([A-Za-z0-9_]{4,32})\/?$/, hari: /^(share)$/i, sosyal: false },
  { k: 'harita', ad: 'Google Haritalar', alan: /^(maps\.google\.(com|com\.tr)|google\.(com|com\.tr)|maps\.app\.goo\.gl|goo\.gl)$/, yol: /^\/(maps\b.*|[A-Za-z0-9_\-]{6,})$/, hari: /^$/, sosyal: false },
  { k: 'yemeksepeti', ad: 'Yemeksepeti', alan: /(^|\.)yemeksepeti\.com$/, yol: /^\/.+/, hari: /^$/, sosyal: false },
  { k: 'getir', ad: 'Getir', alan: /(^|\.)getir\.com$/, yol: /^\/.+/, hari: /^$/, sosyal: false },
  { k: 'trendyol', ad: 'Trendyol', alan: /(^|\.)trendyol\.com$/, yol: /^\/.+/, hari: /^$/, sosyal: false },
  { k: 'hepsiburada', ad: 'Hepsiburada', alan: /(^|\.)hepsiburada\.com$/, yol: /^\/.+/, hari: /^$/, sosyal: false },
  { k: 'appstore', ad: 'App Store', alan: /(^|\.)apps\.apple\.com$/, yol: /^\/.+/, hari: /^$/, sosyal: false },
  { k: 'playstore', ad: 'Google Play', alan: /(^|\.)play\.google\.com$/, yol: /^\/store\/apps/, hari: /^$/, sosyal: false },
];

function platformBul(href) {
  let u;
  try { u = new URL(href); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase().replace(/^www\.|^m\.|^mobile\.|^tr-tr\.|^tr\./, '');
  for (const p of PLATFORMLAR) {
    if (!p.alan.test(host)) continue;
    if (p.k === 'harita' && !(/^maps\./.test(host) || u.pathname.startsWith('/maps') || (host === 'goo.gl' && u.pathname.startsWith('/maps')))) return null;
    const m = u.pathname.match(p.yol);
    if (!m) return null;
    const ilk = (m[1] || '').split('/')[0];
    if (p.hari.test(ilk)) return null;
    let tutamac = m[1] || '';
    if (p.k === 'facebook' && tutamac === 'profile.php') tutamac = 'id=' + (u.searchParams.get('id') || '');
    if (p.k === 'facebook' && tutamac === 'id=') return null;
    // Hesap adresi tutamaktan kurulur: /company/x/about ile /company/x aynı hesaptır.
    const yolu = p.sosyal ? '/' + (p.k === 'facebook' && tutamac.startsWith('id=') ? 'profile.php?' + tutamac : tutamac) : u.pathname.replace(/\/+$/, '');
    return { platform: p.k, ad: p.ad, sosyal: p.sosyal, tutamac, adres: 'https://' + u.hostname.toLowerCase().replace(/^(m|mobile|tr-tr|tr)\./, 'www.') + yolu };
  }
  return null;
}

// ---------------------------------------------------------------- ağ güvenliği
// Yasak ağlar (özel, yerel, ayrılmış, belge, NAT64, IPv4-eşlenmiş IPv6). Denetim bağlantı ANINDA,
// soket açılırken çözülen IP üzerinde yapılır (lookup kancası): DNS yeniden bağlamaya karşı TOCTOU yok.
const YASAK4 = new net.BlockList(), YASAK6 = new net.BlockList();
for (const [a, b] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) YASAK4.addSubnet(a, b, 'ipv4');
for (const [a, b] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64], ['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8], ['::ffff:0:0:0', 96]]) YASAK6.addSubnet(a, b, 'ipv6');
function ozelIp(ip) {
  const tur = net.isIP(ip);
  if (!tur) return true;
  if (tur === 4) return YASAK4.check(ip, 'ipv4');
  const tam = new URL('http://[' + ip + ']').hostname.slice(1, -1).toLowerCase();
  // IPv4-eşlenmiş (::ffff:a.b.c.d ya da ::ffff:7f00:1) ve uyumlu (::a.b.c.d) biçimler: gömülü IPv4 denetlenir, hepsi yasak
  if (/^::(ffff:)?[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(tam) || /^::(ffff:)?\d+\.\d+\.\d+\.\d+$/.test(tam)) return true;
  return YASAK6.check(ip, 'ipv6');
}

function guvenliLookup(host, secenek, cb) {
  if (typeof secenek === 'function') { cb = secenek; secenek = {}; }
  const zaman = setTimeout(() => cb(Object.assign(new Error('dns zaman aşımı'), { code: 'ETIMEOUT' })), 3000);
  dns.lookup(host, { all: true }).then(kayitlar => {
    clearTimeout(zaman);
    const temiz = kayitlar.filter(k => !ozelIp(k.address));
    if (!kayitlar.length || temiz.length !== kayitlar.length) return cb(Object.assign(new Error('özel ağ adresi'), { code: 'EOZEL' }));
    if (secenek && secenek.all) return cb(null, temiz);
    cb(null, temiz[0].address, temiz[0].family);
  }, e => { clearTimeout(zaman); cb(e); });
}

function adresEngeli(u) {
  if (!/^https?:$/.test(u.protocol)) return 'yalnız http/https';
  if (u.username || u.password) return 'adreste kullanıcı bilgisi var';
  if (u.port && !['80', '443'].includes(u.port)) return 'standart dışı kapı';
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) return ozelIp(host) ? 'özel ağ adresi' : null;
  if (host === 'localhost' || /\.(local|localhost|internal|lan|home|corp|arpa)$/i.test(host) || !/\./.test(host)) return 'yerel ad';
  return null;
}

function tekIstek(u, kabul, sinir, kalanMs) {
  return new Promise(coz => {
    const modul = u.protocol === 'https:' ? https : http;
    const bas = Date.now();
    const sure = Math.max(500, Math.min(ZAMAN_ASIMI_MS, kalanMs));
    const istek = modul.request(u, { method: 'GET', lookup: guvenliLookup, headers: { 'user-agent': AJAN, accept: kabul, 'accept-language': 'tr,en;q=0.8', 'accept-encoding': 'identity' }, timeout: sure }, yanit => {
      const parcalar = []; let boy = 0, kesik = false;
      const bitir = () => { clearTimeout(tavan); coz({ kod: yanit.statusCode, konum: yanit.headers.location, tur: String(yanit.headers['content-type'] || ''), metin: Buffer.concat(parcalar).toString('utf8'), ms: Date.now() - bas, kesik }); };
      const tavan = setTimeout(() => { kesik = true; yanit.destroy(); bitir(); }, sure);
      yanit.on('data', d => { boy += d.length; if (boy > sinir) { kesik = true; yanit.destroy(); bitir(); return; } parcalar.push(d); });
      yanit.on('end', bitir);
      yanit.on('error', () => { if (!kesik) bitir(); });
    });
    istek.on('timeout', () => istek.destroy(Object.assign(new Error('zaman'), { code: 'ETIMEDOUT' })));
    istek.on('error', e => coz({ hata: e.code === 'EOZEL' ? 'özel ağ adresine çözülüyor' : e.code === 'ETIMEDOUT' || e.code === 'ETIMEOUT' ? 'zaman aşımı' : e.code === 'ENOTFOUND' ? 'alan adı çözülmedi' : 'bağlanılamadı' }));
    istek.end();
  });
}

// Bitiş zamanı (son) bütün adımın ortak bütçesidir; aşan istek yapılmaz.
// ayniAlan: yönlendirme yalnız aynı kayıtlı alan adı içinde izlenir (#591 madde 3: motor yönlendirici üzerinden
// başka bir hedefe istek atan araca dönüşmesin).
async function getir(adres, { kabul = 'text/html,application/xhtml+xml', sinir = EN_BUYUK_SAYFA, son = Date.now() + ZAMAN_ASIMI_MS, koken = null, ayniAlan = null } = {}) {
  let u = new URL(adres);
  const zincir = [];
  for (let i = 0; i <= 3; i++) {
    const engel = adresEngeli(u);
    if (engel) return { ok: false, neden: engel, adres: u.href, zincir };
    const kalan = son - Date.now();
    if (kalan < 500) return { ok: false, neden: 'süre bütçesi doldu', adres: u.href, zincir };
    const r = await tekIstek(u, kabul, sinir, kalan);
    if (r.hata) return { ok: false, neden: r.hata, adres: u.href, zincir };
    if (r.kod >= 300 && r.kod < 400 && r.konum) {
      zincir.push(u.href + ' → ' + r.kod);
      try { u = new URL(r.konum, u); } catch { return { ok: false, neden: 'bozuk yönlendirme', adres: u.href, zincir }; }
      if (koken && u.origin !== koken) return { ok: false, neden: 'başka siteye yönlendirdi (' + u.hostname + '), okunmadı', adres: u.href, zincir };
      if (ayniAlan && KALKAN.kayitliAlan(u.hostname) !== ayniAlan) return { ok: false, neden: 'başka siteye yönlendirdi (' + u.hostname + '); o adresi yazarak yeniden dene', adres: u.href, zincir };
      continue;
    }
    return { ok: r.kod >= 200 && r.kod < 300, kod: r.kod, tur: r.tur, metin: r.metin, adres: u.href, zincir, ms: r.ms };
  }
  return { ok: false, neden: 'çok fazla yönlendirme', adres: u.href, zincir };
}

// ---------------------------------------------------------------- html okuma
const kod = n => (Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ');
const coz = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => kod(parseInt(n, 16))).replace(/&#(\d{1,7});/g, (_, n) => kod(+n));
// Etiket sökücü doğrusal: '<' görünce bir sonraki '>'a atlar; kapanmayan '<' metnin sonunu atar.
function etiketsiz(h) {
  let cikti = '', i = 0;
  for (;;) {
    const b = h.indexOf('<', i);
    if (b < 0) { cikti += h.slice(i); break; }
    cikti += h.slice(i, b) + ' ';
    const k = h.indexOf('>', b);
    if (k < 0) break;
    i = k + 1;
  }
  return cikti;
}
const temiz = s => coz(etiketsiz(String(s || ''))).replace(/\s+/g, ' ').trim();

// <meta> etiketleri doğrusal taranır; her etiket en çok 2000 harf.
function metaAl(html, ad) {
  const kucuk = asciiKucuk(html);
  let i = 0, n = 0;
  while (n++ < 2000) {
    const b = kucuk.indexOf('<meta', i);
    if (b < 0) return '';
    const k = kucuk.indexOf('>', b);
    if (k < 0) return '';
    const etiket = html.slice(b, Math.min(k + 1, b + 2000));
    const ozAd = (ozellik(etiket, 'name') || ozellik(etiket, 'property')).toLowerCase();
    if (ozAd === ad) return ozellik(etiket, 'content');
    i = k + 1;
  }
  return '';
}

// Uzunluğu koruyan küçültme: toLowerCase 'İ' harfini iki karaktere açar ve konumları kaydırır.
const asciiKucuk = h => h.replace(/[A-Z]+/g, x => x.toLowerCase());
// Doğrusal tarama (ReDoS yok): etiket bloklarını indexOf ile çıkarır; kapanmayan blok sayfa sonuna kadar sayılır.
function bloklar(html, ad, fn) {
  const kucuk = asciiKucuk(html), ac = '<' + ad, kapa = '</' + ad;
  let i = 0, n = 0;
  while (n < 5000) {
    const b = kucuk.indexOf(ac, i);
    if (b < 0) break;
    const sonrakiHarf = kucuk.charCodeAt(b + ac.length);
    if (!(sonrakiHarf === 62 || sonrakiHarf === 32 || sonrakiHarf === 9 || sonrakiHarf === 10 || sonrakiHarf === 13 || sonrakiHarf === 47)) { i = b + ac.length; continue; }
    const etiketSon = kucuk.indexOf('>', b);
    if (etiketSon < 0) break;
    const k = kucuk.indexOf(kapa, etiketSon);
    const ic = k < 0 ? html.slice(etiketSon + 1) : html.slice(etiketSon + 1, k);
    fn(html.slice(b, Math.min(etiketSon + 1, b + 2000)), ic);
    i = k < 0 ? html.length : k + kapa.length;
    n++;
  }
}
function bloksuz(html, adlar) {
  const kucuk = asciiKucuk(html);
  let cikti = '', i = 0;
  const sonraki = Object.fromEntries(adlar.map(a => [a, -2])); // -2: aranmadı · -1: yok · n: konum
  for (;;) {
    let en = -1, ad = '';
    for (const a of adlar) {
      // Konum önbelleği: aynı etiket yalnız imleç onu geçtiyse yeniden aranır → toplam tarama doğrusal.
      if (sonraki[a] === -2 || (sonraki[a] >= 0 && sonraki[a] < i)) sonraki[a] = kucuk.indexOf('<' + a, i);
      const bb = sonraki[a];
      if (bb >= 0 && (en < 0 || bb < en)) { en = bb; ad = a; }
    }
    if (en < 0) { cikti += html.slice(i); break; }
    cikti += html.slice(i, en) + ' ';
    const k = kucuk.indexOf('</' + ad, en);
    if (k < 0) break;
    i = k + ad.length + 3;
  }
  return cikti;
}
const ozellik = (etiket, ad) => { const m = etiket.match(new RegExp('\\s' + ad + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? coz(m[1] ?? m[2] ?? m[3]).trim() : ''; };

function sayfaOku(html, taban) {
  const govdeYok = bloksuz(html, ['script', 'style', 'noscript']);
  const baglantilar = [];
  bloklar(html, 'a', (etiket, ic) => {
    const href = ozellik(etiket, 'href');
    if (!href || href.startsWith('#')) return;
    if (baglantilar.length >= 800 && (baglantilar.length >= 1500 || !platformBul(href))) return; // altbilgideki hesaplar kaçmasın
    try { baglantilar.push({ href: new URL(href, taban).href, yazi: temiz(ic.slice(0, 600)).slice(0, 80) }); } catch { /* bozuk adres */ }
  });
  const jsonld = [];
  bloklar(html, 'script', (etiket, ic) => { if (/application\/ld\+json/i.test(ozellik(etiket, 'type'))) { try { jsonld.push(JSON.parse(ic.trim())); } catch { jsonld.push(null); } } });
  const sameAs = [];
  const gez = (o, d = 0) => { if (!o || typeof o !== 'object' || d > 40) return; if (Array.isArray(o)) return o.forEach(x => gez(x, d + 1)); for (const [k, v] of Object.entries(o)) { if (k === 'sameAs') [].concat(v).forEach(x => typeof x === 'string' && sameAs.length < 100 && sameAs.push(x)); else gez(v, d + 1); } };
  jsonld.forEach(gez);
  const adlar = [];
  const gezA = (o, d = 0) => { if (!o || typeof o !== 'object' || d > 40) return; if (Array.isArray(o)) return o.forEach(x => gezA(x, d + 1)); const t = [].concat(o['@type'] || []).join(' '); if (/Organization|LocalBusiness|Restaurant|Store|Brand|WebSite/.test(t) && typeof o.name === 'string') adlar.push(o.name.slice(0, 120)); Object.values(o).forEach(x => gezA(x, d + 1)); };
  jsonld.forEach(gezA);
  const turler = [];
  const gezT = (o, d = 0) => { if (!o || typeof o !== 'object' || d > 40) return; if (Array.isArray(o)) return o.forEach(x => gezT(x, d + 1)); if (o['@type']) [].concat(o['@type']).forEach(t => turler.length < 50 && turler.push(String(t).slice(0, 60))); Object.values(o).forEach(x => gezT(x, d + 1)); };
  jsonld.forEach(gezT);
  const metin = temiz(govdeYok);
  const h1 = []; bloklar(govdeYok, 'h1', (e, ic) => { if (h1.length < 3) { const t = temiz(ic.slice(0, 2000)); if (t) h1.push(t.slice(0, 200)); } });
  const tel = [...new Set([...html.matchAll(/href=["']tel:([^"'<>]{1,40})["']/gi)].map(x => coz(x[1]).replace(/[^\d+]/g, '')))].slice(0, 3);
  const eposta = [...new Set([...html.matchAll(/href=["']mailto:([^"'?<>\s]{1,120})/gi)].map(x => coz(x[1]).trim().toLowerCase()))].slice(0, 3);
  return {
    baslik: (() => { let t = ''; bloklar(html, 'title', (e, ic) => { if (!t) t = temiz(ic.slice(0, 1000)); }); return t.slice(0, 160); })(),
    aciklama: (metaAl(html, 'description') || metaAl(html, 'og:description')).slice(0, 300),
    ogAd: metaAl(html, 'og:site_name').slice(0, 80),
    jsonldAd: adlar.find(a => !/website/i.test(a)) || adlar[0] || '',
    h1, tel, eposta, baglantilar, sameAs, jsonldSayisi: jsonld.length, jsonldBozuk: jsonld.filter(x => x === null).length,
    turler: [...new Set(turler)].slice(0, 12),
    metinBoyu: metin.length, betikSayisi: (html.match(/<script\b/gi) || []).length,
    ozet: metin.slice(0, 600),
    izler: {
      analitik: /googletagmanager\.com\/gtag|google-analytics\.com|gtag\(|GTM-[A-Z0-9]{4,}|plausible\.io|umami|matomo|clarity\.ms|yandex\.ru\/metrika|vercel-insights|_vercel\/insights/i.test(html),
      metaPiksel: /connect\.facebook\.net\/[^"'\s<>]{0,120}fbevents\.js|fbq\(['"]init/i.test(html),
      tiktokPiksel: /analytics\.tiktok\.com|ttq\.load/i.test(html),
      googleReklam: /googleadservices\.com|AW-\d{6,}|gclid/i.test(html),
      form: /<form\b/i.test(html),
      randevu: /(?:href|action)=["'][^"'\s<>]{0,300}?(?:calendly\.com|cal\.com\/|randevu|booking|appointment|rezervasyon)/i.test(html),
      whatsapp: /wa\.me\/|api\.whatsapp\.com|whatsapp:\/\//i.test(html),
    },
  };
}

function robotsIzin(robots, yol) {
  if (robots === null) return false; // robots.txt 5xx: okumayız (temkinli)
  if (!robots) return true;
  const gruplar = []; let g = null, ajanSirasi = false;
  for (const satir of robots.split(/\r?\n/)) {
    const m = satir.replace(/#.*/, '').trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const ad = m[1].toLowerCase(), deger = m[2].trim();
    if (ad === 'user-agent') { if (!ajanSirasi) { g = { ajanlar: [], kurallar: [] }; gruplar.push(g); } g.ajanlar.push(deger.toLowerCase()); ajanSirasi = true; continue; }
    ajanSirasi = false;
    if (g && (ad === 'allow' || ad === 'disallow')) g.kurallar.push({ izin: ad === 'allow', desen: deger });
  }
  const bizim = gruplar.filter(x => x.ajanlar.some(a => a.includes('reclatanibot') || a.includes('recla')));
  const secili = bizim.length ? bizim : gruplar.filter(x => x.ajanlar.includes('*'));
  let enUzun = -1, izin = true;
  for (const grup of secili) for (const k of grup.kurallar) {
    if (!k.desen) continue;
    if (!jokerEslesir(k.desen.slice(0, 300), yol.slice(0, 2000))) continue;
    if (k.desen.length > enUzun || (k.desen.length === enUzun && k.izin)) { enUzun = k.desen.length; izin = k.izin; }
  }
  return izin;
}

// robots.txt deseni: '*' her şey, sondaki '$' yolun sonu; önek eşleşmesi. Geri izlemesiz iki işaretçili eşleştirme.
function jokerEslesir(desen, yol) {
  const sonda = desen.endsWith('$');
  const d = sonda ? desen.slice(0, -1) : desen;
  let i = 0, j = 0, yildiz = -1, iz = 0;
  while (j < yol.length) {
    if (i < d.length && d[i] === '*') { yildiz = i++; iz = j; }
    else if (i < d.length && d[i] === yol[j]) { i++; j++; }
    else if (i >= d.length && !sonda) return true; // önek eşleşti
    else if (yildiz >= 0) { i = yildiz + 1; j = ++iz; }
    else return false;
  }
  while (i < d.length && d[i] === '*') i++;
  return i >= d.length;
}

async function robotsGetir(koken, son) {
  const rb = await getir(koken + '/robots.txt', { kabul: 'text/plain', sinir: 256 * 1024, son, ayniAlan: KALKAN.kayitliAlan(new URL(koken).hostname) });
  if (rb.kod >= 500) return { metin: null, durum: `HTTP ${rb.kod}` };
  if (rb.ok && /text\/plain/i.test(rb.tur)) return { metin: rb.metin, durum: 'ok' };
  return { metin: '', durum: rb.kod ? 'HTTP ' + rb.kod : rb.neden };
}

const IC_SAYFA = /(iletisim|iletişim|contact|hakkimizda|hakkımızda|hakkinda|about|kunye|künye|biz-kimiz|kurumsal|bize-ulasin|ulasim)/i;

// ---------------------------------------------------------------- bilgi (katalog)
function kural(id) { const k = BILGI.kurallar.find(x => x.id === id); return k ? kaynak(k) : null; }
// Herkese açık yanıtta kurs ve ders dosyası adı yok (recla-bilinc#24: «ham HTML kurs adı 0»): yalnız kural kimliği,
// ders kimliği, satır, kural ve birebir alıntı. Ham dosya yolu sunucuda kalır (api/_tani-bilgi.json, denetim için).
function kaynak(k) {
  return { id: k.id, ders: k.d, soru: k.s, kural: k.r, alinti: k.a, satir: k.l };
}

// ---------------------------------------------------------------- adım 1: oku
// Girdi çözümü: uç (kalkan) ile adimOku aynı adresi görsün diye tek yerde.
function girdiAdres(site) {
  let girdi = String(site || '').trim().slice(0, 2000);
  if (!/^https?:\/\//i.test(girdi)) girdi = 'https://' + girdi;
  let u;
  try { u = new URL(girdi); } catch { return { hata: 'adres_gecersiz' }; }
  if (!/\./.test(u.hostname)) return { hata: 'adres_gecersiz' };
  return { u, sosyal: platformBul(u.href) };
}

async function adimOku(site, gunluk) {
  const son = Date.now() + ADIM_BUTCE_MS;
  const gi = girdiAdres(site);
  if (gi.hata) return { hata: gi.hata };
  const u = gi.u;
  const sosyalGirdi = gi.sosyal;
  if (sosyalGirdi) {
    gunluk('girdi', 'uyari', `Verilen adres bir web sitesi değil, ${sosyalGirdi.ad} hesabı. Platforma otomatik araçla girilmez; hesap teyit listesine alındı.`);
    return { kok: null, girdiHesap: sosyalGirdi, sayfalar: [], adaylar: [Object.assign({ kaynak: 'girdi', sayfa: 'ziyaretçinin yazdığı adres' }, sosyalGirdi)], nedenler: ['web sitesi verilmedi'] };
  }
  const kok = u.origin;
  gunluk('girdi', 'tamam', `Adres alındı: ${u.hostname}`);

  let rb = await robotsGetir(kok, son);
  gunluk('robots', rb.durum === 'ok' ? 'tamam' : 'bilgi', rb.durum === 'ok' ? `robots.txt okundu (${rb.metin.split('\n').length} satır)` : rb.metin === null ? `robots.txt sunucu hatası verdi (${rb.durum}); temkinli davranıp okumuyoruz` : `robots.txt yok (${rb.durum}); kısıt yok sayıldı`);
  if (!robotsIzin(rb.metin, u.pathname || '/')) {
    gunluk('robots', 'uyari', 'robots.txt ana sayfayı okumamıza izin vermiyor; sayfaya girilmedi.');
    return { kok, sayfalar: [], adaylar: [], nedenler: ['robots.txt izin vermedi'], robotsEngel: true };
  }

  const ana = await getir(u.href, { son, ayniAlan: KALKAN.kayitliAlan(u.hostname) });
  if (!ana.ok || !/html/i.test(ana.tur)) {
    gunluk('ana', 'hata', `Ana sayfa okunamadı: ${ana.kod ? 'HTTP ' + ana.kod : ana.neden}`);
    return { kok, sayfalar: [], adaylar: [], nedenler: ['ana sayfa okunamadı: ' + (ana.kod ? 'HTTP ' + ana.kod : ana.neden)], erisim: false };
  }
  const anaO = sayfaOku(ana.metin, ana.adres);
  const sonKok = new URL(ana.adres).origin;
  if (sonKok !== kok) { rb = await robotsGetir(sonKok, son); gunluk('robots', 'bilgi', `Site ${new URL(sonKok).hostname} adresine yönlendirdi; onun robots.txt'i geçerli (${rb.durum})`); }
  const robots = rb.metin;
  gunluk('ana', 'tamam', `Ana sayfa okundu: «${anaO.baslik || 'başlık yok'}» · ${anaO.baglantilar.length} bağlantı · ${ana.ms} ms`);
  const sayfalar = [{ adres: ana.adres, tur: 'ana', ...anaO }];

  const icAdaylar = [...new Map(anaO.baglantilar.filter(b => {
    try { const x = new URL(b.href); return x.origin === sonKok && (IC_SAYFA.test(x.pathname) || IC_SAYFA.test(b.yazi)); } catch { return false; }
  }).map(b => [new URL(b.href).pathname.replace(/\/+$/, ''), b.href])).values()].slice(0, IC_SAYFA_SINIRI);
  for (const adr of icAdaylar) {
    const yol = new URL(adr).pathname;
    if (!robotsIzin(robots, yol)) { gunluk('ic', 'bilgi', `${yol}: robots.txt izin vermedi, okunmadı`); continue; }
    if (son - Date.now() < 1500) { gunluk('ic', 'bilgi', `${yol} okunmadı: adımın süre bütçesi doldu`); continue; }
    const s = await getir(adr, { son, koken: sonKok });
    if (s.ok && /html/i.test(s.tur)) {
      const o = sayfaOku(s.metin, s.adres);
      sayfalar.push({ adres: s.adres, tur: 'ic', ...o });
      gunluk('ic', 'tamam', `İç sayfa okundu: ${yol} · ${o.baglantilar.length} bağlantı`);
    } else gunluk('ic', 'bilgi', `${yol} okunamadı (${s.kod ? 'HTTP ' + s.kod : s.neden})`);
  }
  if (!icAdaylar.length) gunluk('ic', 'bilgi', 'Ana sayfada iletişim ya da hakkımızda sayfasına bağlantı görülmedi.');

  const adaylar = new Map();
  for (const s of sayfalar) {
    for (const b of s.baglantilar) {
      const p = platformBul(b.href);
      if (p && !adaylar.has(p.adres)) adaylar.set(p.adres, { ...p, kaynak: 'bağlantı', sayfa: new URL(s.adres).pathname || '/' });
    }
    for (const x of s.sameAs) {
      const p = platformBul(x);
      if (p && !adaylar.has(p.adres)) adaylar.set(p.adres, { ...p, kaynak: 'yapısal veri (sameAs)', sayfa: new URL(s.adres).pathname || '/' });
    }
  }
  const liste = [...adaylar.values()];
  const sosyalSayi = liste.filter(a => a.sosyal).length;
  gunluk('iz', sosyalSayi ? 'tamam' : 'uyari', sosyalSayi
    ? `${sosyalSayi} sosyal hesap adayı bulundu: ${liste.filter(a => a.sosyal).map(a => a.ad + ' ' + a.tutamac).join(' · ')}`
    : 'Sitede sosyal medya hesabına giden bağlantı bulunamadı.');
  const diger = liste.filter(a => !a.sosyal);
  if (diger.length) gunluk('iz', 'bilgi', `Öteki izler: ${diger.map(a => a.ad).join(' · ')}`);

  const iz = { analitik: false, metaPiksel: false, tiktokPiksel: false, googleReklam: false, form: false, randevu: false, whatsapp: false };
  sayfalar.forEach(s => Object.keys(iz).forEach(k => { iz[k] = iz[k] || s.izler[k]; }));
  gunluk('olcum', 'tamam', `İzleme izi: analitik ${iz.analitik ? 'var' : 'görülmedi'} · Meta pikseli ${iz.metaPiksel ? 'var' : 'görülmedi'} · form ${iz.form ? 'var' : 'görülmedi'} · randevu ${iz.randevu ? 'var' : 'görülmedi'}`);

  const nedenler = [];
  const disBag = sayfalar.reduce((t, s) => t + s.baglantilar.filter(b => { try { return new URL(b.href).origin !== sonKok; } catch { return false; } }).length, 0);
  if (!sosyalSayi) {
    nedenler.push(`okunan ${sayfalar.length} sayfada ${disBag} dış bağlantı var, hiçbiri sosyal hesaba gitmiyor`);
    if (!sayfalar.some(s => s.jsonldSayisi)) nedenler.push('sayfada yapısal veri (JSON-LD) yok; işletmenin hesaplarını bildiren sameAs alanı da yok');
    else if (!sayfalar.some(s => s.sameAs.length)) nedenler.push('yapısal veri var ama sameAs alanı yok');
    if (anaO.metinBoyu < 400 && anaO.betikSayisi > 5) nedenler.push(`ana sayfanın yazısı çok kısa (${anaO.metinBoyu} harf) ve ${anaO.betikSayisi} betik var: içerik tarayıcıda sonradan çiziliyor olabilir, arama motorları ve yapay zekâ tarayıcıları bağlantıları göremeyebilir`);
    if (!icAdaylar.length) nedenler.push('iletişim ya da hakkımızda sayfası bulunamadı');
  }

  const kimlik = {
    ad: anaO.ogAd || anaO.jsonldAd || (anaO.baslik.split(/[|·\-–—]/)[0] || '').trim() || u.hostname,
    baslik: anaO.baslik, aciklama: anaO.aciklama, h1: anaO.h1,
    tel: [...new Set(sayfalar.flatMap(s => s.tel))].slice(0, 3),
    eposta: [...new Set(sayfalar.flatMap(s => s.eposta))].slice(0, 3),
    turler: [...new Set(sayfalar.flatMap(s => s.turler))].slice(0, 8),
    alan: new URL(sonKok).hostname,
  };
  gunluk('kimlik', 'tamam', `Kimlik: ${kimlik.ad}${kimlik.aciklama ? ' · «' + kimlik.aciklama.slice(0, 90) + (kimlik.aciklama.length > 90 ? '…' : '') + '»' : ' · açıklama yok'}`);

  return {
    ...OGREN.taramaImzala(kimlik.alan),
    kok: sonKok, kimlik, iz, adaylar: liste, nedenler,
    sayfalar: sayfalar.map(s => ({ adres: s.adres, tur: s.tur, baslik: s.baslik, baglanti: s.baglantilar.length, sameAs: s.sameAs.length, jsonld: s.jsonldSayisi, metinBoyu: s.metinBoyu, betik: s.betikSayisi })),
    baglantiHaritasi: sayfalar.flatMap(s => s.baglantilar.map(b => b.href)).filter(h => !h.startsWith(sonKok)).slice(0, 300),
    sameAsTum: [...new Set(sayfalar.flatMap(s => s.sameAs))].slice(0, 40),
  };
}

// ---------------------------------------------------------------- istemci girdisi
// tarama nesnesi tarayıcıdan geri gelir: güvenilmez. Yalnız bilinen alanlar, türüyle ve sınırla alınır.
const yazi = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
const yaziListe = (v, n, m) => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').slice(0, n).map(x => x.slice(0, m));
function taramaTemizle(t) {
  t = t && typeof t === 'object' ? t : {};
  const k = t.kimlik && typeof t.kimlik === 'object' ? t.kimlik : {};
  const iz = t.iz && typeof t.iz === 'object' ? t.iz : {};
  let alan = yazi(k.alan, 253).toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(alan)) alan = '';
  let kok = null;
  try { if (typeof t.kok === 'string') { const u = new URL(t.kok); if (/^https?:$/.test(u.protocol)) kok = u.origin; } } catch { /* yok */ }
  return {
    kok,
    kimlik: { ad: yazi(k.ad, 120) || alan || 'işletme', alan, baslik: yazi(k.baslik, 160), aciklama: yazi(k.aciklama, 300), h1: yaziListe(k.h1, 3, 200), tel: yaziListe(k.tel, 3, 20), eposta: yaziListe(k.eposta, 3, 120) },
    iz: Object.fromEntries(['analitik', 'metaPiksel', 'tiktokPiksel', 'googleReklam', 'form', 'randevu', 'whatsapp'].map(x => [x, iz[x] === true])),
    sayfalar: (Array.isArray(t.sayfalar) ? t.sayfalar : []).slice(0, 10),
    baglantiHaritasi: yaziListe(t.baglantiHaritasi, 300, 500),
    sameAsTum: yaziListe(t.sameAsTum, 40, 500),
    nedenler: yaziListe(t.nedenler, 10, 300),
    imzaZaman: Number.isInteger(t.imzaZaman) ? t.imzaZaman : null,
    imza: yazi(t.imza, 64),
  };
}

// ---------------------------------------------------------------- adım 2: linkler
function adimLinkler(linkler, taramaHam, gunluk) {
  const tarama = taramaTemizle(taramaHam);
  const sonuc = [];
  const harita = (tarama && tarama.baglantiHaritasi) || [];
  const sameAs = (tarama && tarama.sameAsTum) || [];
  for (const ham of (Array.isArray(linkler) ? linkler : []).slice(0, 10)) {
    let s = String(ham || '').trim();
    if (!s) continue;
    if (/^@[\w.]{2,30}$/.test(s)) s = 'https://www.instagram.com/' + s.slice(1);
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    const p = platformBul(s);
    if (!p) { sonuc.push({ girdi: ham, gecerli: false, neden: 'tanınan bir sosyal hesap ya da platform adresi değil' }); gunluk('link', 'uyari', `${ham}: tanınan platform adresi değil`); continue; }
    const ayni = h => { const q = platformBul(h); return !!q && q.platform === p.platform && q.tutamac.replace(/^@/, '').toLowerCase() === p.tutamac.replace(/^@/, '').toLowerCase(); };
    const sitede = harita.some(ayni);
    const yapisal = sameAs.some(ayni);
    const nedenler = [];
    if (!tarama.kok) nedenler.push('web sitesi okunmadı; hesabı siteden bulmanın yolu yoktu');
    else {
      if (!sitede) nedenler.push(`okunan ${tarama.sayfalar.length} sayfada bu hesaba giden bağlantı yok`);
      if (!yapisal) nedenler.push(tarama.sameAsTum.length ? 'sayfanın yapısal verisindeki sameAs listesinde bu hesap yok' : 'sayfada sameAs (hesap bildirimi) alanı yok');
      (tarama.nedenler || []).filter(n => /çiziliyor|robots|okunamadı/.test(n)).forEach(n => nedenler.push(n));
    }
    const bulunmaliydi = [
      'Müşteri siteden hesaba, hesaptan siteye geçebilmeli: altbilgiye ve iletişim sayfasına bu hesabın bağlantısını koy.',
      'Sayfanın yapısal verisine (JSON-LD Organization) "sameAs": ["' + p.adres + '"] ekle; Google ve yapay zekâ cevapları işletmeyi hesaplarına bu alanla bağlar.',
      'Hesabın bio bağlantısı aynı siteye dönmeli; iki yön de aynı adı ve aynı telefonu taşımalı.',
    ];
    // Kaynak İzi kuralı herkese açık adımda istemciye inmez (#596); kurallı çıktı yalnız üye yolunda (strateji).
    sonuc.push({ girdi: ham, gecerli: true, ...p, sitede, yapisal, nedenler, bulunmaliydi });
    gunluk('link', sitede ? 'tamam' : 'uyari', `${p.ad} ${p.tutamac}: ${sitede ? 'sitede bağlantısı var' : 'sitede bağlantısı yok, bu yüzden bulunamadı'}`);
  }
  return { hesaplar: sonuc };
}

// ---------------------------------------------------------------- adım 3: strateji
async function adimStrateji(taramaHam, hesaplarHam, gunluk) {
  const tarama = taramaTemizle(taramaHam);
  const iz = tarama.iz;
  const kim = tarama.kimlik;
  const sosyal = (Array.isArray(hesaplarHam) ? hesaplarHam : []).slice(0, 20).map(h => h && platformBul(String(h.adres || ''))).filter(h => h && h.sosyal);
  const platformlar = [...new Set(sosyal.map(h => h.platform))];
  const talepKanali = iz.form || iz.randevu || iz.whatsapp || (kim.tel && kim.tel.length) || (kim.eposta && kim.eposta.length);

  // Yedi soru (katalog T0019: "run the seven questions, mark every gap and find the leak that's worth the most.")
  const yedi = [
    { soru: 'Trafik: insanlar işletmeyi nereden duyuyor?', durum: platformlar.length ? `${platformlar.length} sosyal hesap teyitli` : 'sosyal hesap teyitli değil', bosluk: platformlar.length === 0, kaynak: [kural('T0194'), kural('T0452')].filter(Boolean) },
    { soru: 'Talep yakalama: ilgilenen kişi nasıl iletişime geçiyor?', durum: talepKanali ? [iz.form && 'form', iz.randevu && 'randevu', iz.whatsapp && 'WhatsApp', kim.tel && kim.tel.length && 'telefon', kim.eposta && kim.eposta.length && 'e-posta'].filter(Boolean).join(' · ') : 'okunan sayfalarda form, randevu, WhatsApp, telefon ya da e-posta görülmedi', bosluk: !talepKanali, kaynak: [kural('T0015')].filter(Boolean) },
    { soru: 'Talep yönetimi, müşteri deneyimi, işletim', durum: 'ölçülemedi: siteden okunmaz, sahibin sözü gerekir', bosluk: null, kaynak: [] },
    { soru: 'Satış: ilgilenen kişi nasıl ödeyen müşteriye dönüşüyor?', durum: kim.aciklama ? 'sitede vaat cümlesi var; metin denetimi görüşmede' : 'sitede açıklama (meta description) yok', bosluk: !kim.aciklama, kaynak: [kural('T0254')].filter(Boolean) },
    { soru: 'Bilgi: işletme kendi sayılarını biliyor mu?', durum: iz.analitik ? 'sitede analitik izi var; sayıların okunduğu ölçülemedi' : 'analitik izi görülmedi (bu, sayıların bilinmediğini söylemez)', bosluk: null, kaynak: [kural('T0007')].filter(Boolean) },
  ];
  const adaylar = yedi.filter(y => y.bosluk === true);
  const ilk = !talepKanali ? 'talep' : platformlar.length === 0 ? 'trafik' : !kim.aciklama ? 'satis' : 'icerik';
  const ilkCumle = {
    talep: 'Önce talep yakalama: siteye gelen kişinin tek dokunuşla yazabileceği bir kanal (WhatsApp ya da kısa form). Gelen trafik şu an yakalanmadan geri sızıyor.',
    trafik: 'Önce trafik: işletmenin sosyal hesapları siteye bağlı değil ya da yok. Hesaplar siteye ve siteden hesaplara bağlanınca içerik motoru düzenli trafik üretebilir.',
    satis: 'Önce satış metni: sitede ne sattığını ve kime sattığını söyleyen bir açıklama yok. Ziyaretçi ilk saniyede «bana göre mi?» sorusunun cevabını görmeli.',
    icerik: 'Temel kanallar yerinde. Sıradaki darboğaz düzenli içerik: hesaplarda düzenli ve ölçülen video akışı.',
  }[ilk];
  gunluk('teshis', 'tamam', `Yedi soru tarandı: ${adaylar.length} boşluk · ilk düzeltme adayı: ${{ talep: 'talep yakalama', trafik: 'trafik', satis: 'satış metni', icerik: 'içerik akışı' }[ilk]}`);

  const strateji = [];
  strateji.push({ adim: 1, baslik: { talep: 'Talebi yakala', trafik: 'Hesapları siteye bağla', satis: 'Açılış metnini yaz', icerik: 'Düzenli video akışını başlat' }[ilk], metin: ilkCumle, kaynak: [kural('T0019'), ...(ilk === 'talep' ? [kural('T0030') || kural('T0052')] : ilk === 'trafik' ? [kural('T0194')] : ilk === 'satis' ? [kural('T0254')] : [])].filter(Boolean) });
  if (ilk !== 'trafik') strateji.push({ adim: strateji.length + 1, baslik: 'Hesapları siteye bağla', metin: platformlar.length ? 'Teyit edilen hesapların bağlantıları altbilgide ve yapısal veride (sameAs) dursun; hesapların bio bağlantısı siteye dönsün.' : 'Sosyal hesap teyit edilmedi. Önce kitlenin bulunduğu tek platformda hesap aç ya da var olanı bağla.', kaynak: [kural('T0133'), kural('T0194')].filter(Boolean) });
  strateji.push({ adim: strateji.length + 1, baslik: 'Video ile görünür ol', metin: 'Kısa dikey videolar (9:16, 15-30 sn), aynı kalıpta tek değişkenle denenir; tutan kalıp çoğaltılır. Reklamda kreatif olarak da aynı videolar kullanılır.', kaynak: [kural('T0159'), kural('T0166')].filter(Boolean) });
  if (iz.metaPiksel || iz.googleReklam) strateji.push({ adim: strateji.length + 1, baslik: 'Reklamı ölçerek büyüt', metin: 'Sitede reklam izi var. Reklam yalnız talep ya da satış hedefiyle ve dönüşüm verisiyle yürüsün; edinme maliyeti tutmadan bütçe büyütülmesin.', kaynak: [kural('T0153'), kural('T0857')].filter(Boolean) });
  else strateji.push({ adim: strateji.length + 1, baslik: 'Reklamdan önce ölçümü kur', metin: 'Sitede reklam pikseli görülmedi. Ücretli reklamdan önce piksel ve dönüşüm olayı kurulmalı; yoksa reklam neyin işe yaradığını öğrenemez.', kaynak: [kural('T0356'), kural('T0153')].filter(Boolean) });
  gunluk('strateji', 'tamam', `Strateji: ${strateji.length} adım, her adım katalog kuralına bağlı`);

  // Video önerileri: Viral Video Makinesi motor sırası (#494)
  const motorlarKaynak = 'recla-bilinc#494 (Viral Video Makinesi motor sırası)';
  const motorlar = ['kaynak izleyici ve çözümleyici', 'model seçici', 'üretim izleyici', 'ekran hizalama', 'müzik', 'ses denetimi', 'hook', 'kalite kapısı', 'takvim ve paylaşım', 'sonuç kaydı'];
  const ad = kim.ad || 'işletme';
  const konu = (kim.aciklama || kim.h1[0] || kim.baslik || ad).slice(0, 120);
  const hedefPlatform = platformlar.includes('instagram') ? 'Instagram Reels' : platformlar.includes('tiktok') ? 'TikTok' : platformlar.includes('youtube') ? 'YouTube Shorts' : 'Instagram Reels';
  const videolar = [
    { k: 'soru_cevap', kaynak: [kural('T0450'), kural('T0468')].filter(Boolean), ad: 'Soru → cevap', platform: hedefPlatform, sure: '15-20 sn', oran: '9:16', hook: `«${ad}: en çok sorulan soru ne?»`, akis: ['ilk 2 sn: açılış cümlesi ekranda yazılı', 'cevap: tek cümle, ürünün ya da hizmetin kendisi görünür', 'son: siteye ya da WhatsApp\'a tek çağrı'], konu },
    { k: 'once_sonra', kaynak: [kural('T0468'), kural('T0385')].filter(Boolean), ad: 'Önce / sonra', platform: hedefPlatform, sure: '20-30 sn', oran: '9:16', hook: '«Bunu böyle yapıyorduk, sonra şunu değiştirdik.»', akis: ['önce: sorunlu hâl', 'geçiş: tek değişiklik', 'sonra: sonuç, sayıyla'], konu },
    { k: 'sahip_konusur', kaynak: [kural('T0159')].filter(Boolean), ad: 'Kameraya konuşan sahip', platform: platformlar.includes('youtube') ? 'YouTube Shorts' : hedefPlatform, sure: '25-30 sn', oran: '9:16', hook: '«Bu işi neden yapıyorum, bir cümleyle.»', akis: ['sahip kameraya konuşur', 'altyazı ekranda', 'son: siteye çağrı'], konu },
  ];
  gunluk('video', 'tamam', `${videolar.length} video önerisi: ${hedefPlatform} için, Viral Video Makinesi motor sırasıyla`);

  const secenekler = [
    { k: 'recla-otomatik', ana: true, baslik: 'Recla ile otomatik sosyal medyadan pazarla', metin: `Recla, ${platformlar.length ? platformlar.length + ' bağlı hesabın' : 'bağlayacağın hesabın'} için videoları üretir, kalite kapısından geçirir, takvime koyar ve sonuçları ölçer. Yayından önce son onay sende kalır.`, adimlar: ['hesabı resmî yolla bağla', 'video önerilerinden birini seç', 'Recla üretir ve kapıdan geçirir', 'onayınla paylaşılır', '+1 sa, +24 sa, +7 gün sayıları kayda girer'], kaynak: [kural('T0159'), kural('T0166')].filter(Boolean) },
    { k: 'meta', baslik: 'Meta reklamı (Instagram ve Facebook)', metin: iz.metaPiksel ? 'Piksel var: talep ya da satış hedefli reklam, aynı videolar kreatif olarak.' : 'Önce piksel ve dönüşüm olayı, sonra talep ya da satış hedefli reklam.', kaynak: [kural('T0153'), kural('T0356')].filter(Boolean) },
    { k: 'harita', baslik: 'Google Haritalar görünürlüğü', metin: 'Bölgede temel hizmet için Haritalar\'da ilk 3\'teki işletmelerle karşılaştırma; işletme profili ve yorumlar.', kaynak: [kural('T0724')].filter(Boolean) },
    { k: 'google', baslik: 'Google arama reklamı', metin: 'Müşterinin aradığı kelimelerle; hedef edinme maliyetine tutarlı ulaşmadan ölçeklenmez.', kaynak: [kural('T0857')].filter(Boolean) },
    { k: 'karsilama', baslik: 'Reklamlı karşılama ya da randevu sayfası', metin: 'Reklamın getirdiği kişiyi tek işe yönelten sayfa: Recla\'nın Otuz Günlük İlk Proje kapsamı.', kaynak: [kural('T0915')].filter(Boolean) },
  ];


  // Öğrenme: kollar Thompson örneklemesiyle seçilir, koşu kaydedilir (göç 0119).
  const okunan = await OGREN.sayimOku();
  // Kol seçimi derslerden: tek değişken (T0071), sıra kanca → kalıp → teklif (T0385), test/ölçek dönüşümlü (T0749).
  const secim = OGREN.kollariSec(okunan.sayim || {});
  const kollar = secim.kollar;
  gunluk('pazarlama', 'tamam', `${secenekler.length} pazarlama yolu; «Recla ile otomatik sosyal medyadan pazarla» her zaman listede, bu koşuda ilk sırada: «${secenekler[0].baslik}»`);
  videolar.sort((a, b) => (b.k === kollar.video_kalibi) - (a.k === kollar.video_kalibi));
  secenekler.sort((a, b) => (b.k === kollar.ilk_teklif) - (a.k === kollar.ilk_teklif));
  secenekler.forEach(x => { x.ana = x.k === 'recla-otomatik'; x.ilk = x.k === kollar.ilk_teklif; });
  // Açılış biçimleri: kanca kaydırmayı durduran kalıp kırıcıdır (T0450); kanca tutmadıysa kaydırma oranı düşer (T0463).
  const hookBicim = { soru: videolar[0].hook, sayi: `«${ad}: tek bir sayıyla anlatayım.»`, kalip_kirici: '«Herkes bunu yanlış yapıyor; işte doğrusu.»' };
  if (hookBicim[kollar.hook_bicimi]) videolar[0].hook = hookBicim[kollar.hook_bicimi];
  videolar[0].kaynak = [...videolar[0].kaynak, kural('T0463')].filter(Boolean);
  let kosuId = null, kayitNeden = okunan.neden || null;
  if (kayitNeden) console.warn('[tani] öğrenme kaydı kapalı:', kayitNeden);
  if (okunan.acik && tarama.kimlik.alan && OGREN.taramaDogru(tarama.kimlik.alan, tarama.imzaZaman, tarama.imza)) {
    const w = await OGREN.kosuYaz(tarama.kimlik.alan, ilk, kollar, platformlar.length);
    if (w.ok) kosuId = w.veri; else kayitNeden = w.neden;
  }
  gunluk('ogrenme', kosuId ? 'tamam' : 'bilgi', kosuId
    ? `Deney kaydı açıldı: ${secim.evre === 'test' ? 'test haftası, denenen tek değişken «' + secim.denenen + '» → «' + kollar[secim.denenen] + '»' : 'ölçek haftası, kanıtlı kazananlar'} (T0071 · T0385 · T0749)`
    : 'Öğrenme kaydı henüz açılmadı; öneriler öncelik değerleriyle verildi, sayı uydurulmadı.');

  // Toplu oranlar (istatistik) ve öğrenme yöntemi yanıtta yok (#591 madde 5): yalnız yönetici okur (service_role).
  return { yedi, ilk, strateji, videolar, motorlar, motorlarKaynak, secenekler, bilgi: BILGI.meta, ogrenme: { acik: !!kosuId, neden: kosuId ? null : 'öğrenme kaydı henüz açılmadı', kosu_id: kosuId, kollar, evre: secim.evre, denenen: secim.denenen } };
}

// ---------------------------------------------------------------- uç
const ipAl = KALKAN.ipAl;
function hizAsildi(ip) {
  const simdi = Date.now();
  const k = hizSayaci.get(ip) || [];
  const taze = k.filter(t => simdi - t < HIZ_PENCERESI_MS);
  taze.push(simdi);
  hizSayaci.set(ip, taze);
  if (hizSayaci.size > 5000) for (const [ip2, t] of hizSayaci) if (!t.length || simdi - t[t.length - 1] > HIZ_PENCERESI_MS) hizSayaci.delete(ip2);
  return taze.length > HIZ_ESIGI;
}

async function govdeOku(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const parcalar = []; let boy = 0;
  for await (const p of req) { boy += p.length; if (boy > EN_BUYUK_GOVDE) throw Object.assign(new Error('buyuk'), { kod: 413 }); parcalar.push(p); }
  return JSON.parse(Buffer.concat(parcalar).toString('utf8') || '{}');
}

// Köken denetimi: Origin başlığı zorunlu ve izinli listede. Bu yalnız tarayıcı kolaylığıdır, güvenlik sınırı
// DEĞİLDİR (betik başlığı uydurur; #591 madde 2). Asıl koruma: kalıcı sınır + tavan (KALKAN.hakAl) ve karar
// yolunun üye kapısı (KALKAN.uyeDogrula).
const KOKEN_IZINLI = /^https:\/\/(recla\.app|www\.recla\.app|[a-z0-9-]+-uzayzihin\.vercel\.app)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const HAK_RET = {
  kapali: [503, 'kapali'], durdu: [503, 'kapali'],
  ip: [429, 'rate_ip'], alan: [429, 'rate_alan'], toplam: [429, 'rate_toplam'],
};

module.exports = async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-robots-tag', 'noindex');
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return res.status(405).json({ ok: false, reason: 'method' }); }
  if (!/application\/json/i.test(req.headers['content-type'] || '')) return res.status(415).json({ ok: false, reason: 'content_type' });
  const koken = req.headers.origin;
  if (!koken || !KOKEN_IZINLI.test(koken)) return res.status(403).json({ ok: false, reason: 'origin' });
  if (hizAsildi(ipAl(req))) return res.status(429).json({ ok: false, reason: 'rate' });
  let g;
  try { g = await govdeOku(req); } catch (e) { return res.status(e.kod || 400).json({ ok: false, reason: 'body' }); }
  if (!g || typeof g !== 'object') return res.status(400).json({ ok: false, reason: 'body' });
  const gunlukSatir = [];
  const gunluk = (adim, durum, metin) => gunlukSatir.push({ adim, durum, metin, zaman: new Date().toISOString() });
  try {
    if (g.adim === 'oku') {
      const gi = girdiAdres(g.site);
      if (gi.hata) return res.status(400).json({ ok: false, reason: gi.hata });
      if (!gi.sosyal) {
        // #591 madde 1, 3, 4: canlı okumadan önce kalıcı hak (IP, hedef alan, günlük tavan, durdurma) + 24 sa önbellek.
        const hak = await KALKAN.hakAl(ipAl(req), gi.u);
        if (!hak.ok) {
          if (hak.iz) console.warn('[tani] kalkan kapalı:', hak.iz);
          const [kod, neden] = HAK_RET[hak.neden] || HAK_RET.kapali;
          return res.status(kod).json({ ok: false, reason: neden });
        }
        if (hak.onbellek) {
          gunluk('onbellek', 'bilgi', 'Bu adres son 24 saatte okundu; kayıtlı sonuç gösteriliyor, siteye yeniden istek atılmadı.');
          const t = hak.onbellek;
          return res.status(200).json({ ok: true, gunluk: gunlukSatir, tarama: { ...t, ...OGREN.taramaImzala(t.kimlik && t.kimlik.alan) } });
        }
      }
      const sonuc = await adimOku(g.site, gunluk);
      if (sonuc.hata) return res.status(400).json({ ok: false, reason: sonuc.hata });
      if (!gi.sosyal && sonuc.kok && Array.isArray(sonuc.sayfalar) && sonuc.sayfalar.length) {
        const w = await KALKAN.onbellekYaz(gi.u, sonuc).catch(e => ({ ok: false, neden: e && e.message }));
        if (!w.ok && KALKAN.yayinda()) console.warn('[tani] önbellek yazılamadı:', w.neden);
      }
      return res.status(200).json({ ok: true, gunluk: gunlukSatir, tarama: sonuc });
    }
    if (g.adim === 'linkler') return res.status(200).json({ ok: true, gunluk: gunlukSatir, ...adimLinkler(g.linkler, g.tarama, gunluk) });
    if (g.adim === 'strateji' || g.adim === 'sonuc') {
      // #596: Kaynak İzi kararı (strateji, video, pazarlama, öğrenme sonucu) yalnız Recla üyesine; ziyaretçiye olgu.
      const uye = await KALKAN.uyeDogrula(req);
      if (!uye.ok) return res.status(uye.ag ? 503 : 401).json({ ok: false, reason: uye.ag ? 'kapali' : 'uye' });
      const uh = await KALKAN.uyeHakAl(uye.uid);
      if (!uh.ok) return res.status(uh.neden === 'uye' ? 429 : 503).json({ ok: false, reason: uh.neden === 'uye' ? 'rate_uye' : 'kapali' });
    }
    if (g.adim === 'strateji') return res.status(200).json({ ok: true, gunluk: gunlukSatir, ...(await adimStrateji(g.tarama, g.hesaplar, gunluk)) });
    if (g.adim === 'sonuc') {
      if (!/^[0-9a-f-]{36}$/.test(String(g.kosu_id || '')) || !OGREN.KARARLAR[g.karar] || typeof g.uygulandi !== 'boolean') return res.status(400).json({ ok: false, reason: 'validation' });
      const metrik = {}; for (const [k, v] of Object.entries(g.metrik || {}).slice(0, 8)) if (/^[a-z_]{2,30}$/.test(k) && Number.isFinite(+v)) metrik[k] = +v;
      const w = await OGREN.sonucYaz(g.kosu_id, g.karar, g.uygulandi, typeof g.basari === 'boolean' ? g.basari : null, metrik);
      const tamam = w.ok && w.veri && w.veri.ok;
      if (tamam) OGREN.onbellekSil();
      if (!tamam) console.warn('[tani] sonuç yazılamadı:', w.neden || (w.veri && w.veri.neden));
      return res.status(tamam ? 200 : 503).json({ ok: !!tamam, reason: tamam ? undefined : 'kayit', neden: tamam ? undefined : 'kayıt alınamadı', sonuc: tamam ? { kol: w.veri.kol } : undefined });
    }
    // #591 madde 5: «istatistik» adımı yok; toplu oranlar yalnız yöneticiye (service_role).
    return res.status(400).json({ ok: false, reason: 'adim' });
  } catch (e) {
    console.error('[tani]', g && g.adim, e && e.message);
    return res.status(502).json({ ok: false, reason: 'motor', gunluk: gunlukSatir });
  }
};
module.exports._ic = { girdiAdres, platformBul, sayfaOku, robotsIzin, adimLinkler, adimStrateji, ozelIp, kural, OGREN, getir, adresEngeli, govdeOku }; // getir · adresEngeli · govdeOku: api/tani-derin.js (#833) aynı ağ kapısını kullanır

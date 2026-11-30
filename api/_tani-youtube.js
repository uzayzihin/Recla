'use strict';
// =============================================================================
// Derin ölçümün «youtube» kolu: Final Liste iş 18 (platform bakışı · YouTube). İş kaydı: uzayzihin/recla-bilinc#833.
//
// Resmî kaynak: YouTube Data API v3 (developers.google.com/youtube/v3), yalnız herkese açık kanal verisi, işletmenin
// izni gerekmez, yalnız API anahtarı. Kazıma yok. Ölçüm: plan-anlik/20261130-FINAL-LISTE-SYSTEM/platform-yolu/PLATFORM-YOLU.md.
// Kota (her çağrı 1 birim, search.list KULLANILMAZ): channels.list (part=snippet,statistics,contentDetails) 1 birim,
// uploads listesinden playlistItems.list (maxResults=1) 1 birim. Bir teşhiste en çok 3 birim (BIRIM_TAVAN):
// /c/ad ve /user/ad adreslerinde ilk arama boş dönerse ikinci kanal araması da bu 3'ün içindedir.
//
// Girdi: teşhisteki izler (platform 'youtube'); /@handle, /channel/UC…, /c/ad, /user/ad. Video, kısa video, oynatma
// listesi, gömme ve arama adresleri kanal değildir, atlanır.
// Kapalıyken kapalı: YOUTUBE_API_KEY yoksa kol 'KAPALI' (neden 'anahtar_yok'), hiçbir istek atılmaz. Anahtar yalnız
// istek başlığında (x-goog-api-key) gider; adrese, kayda, günlüğe ve hata iletisine yazılmaz. Zaman aşımı 4 sn, yanıt
// gövdesi en çok 200 KB. Dış isteğe işletmenin kendi herkese açık kanal kimliği ya da handle'ı dışında veri girmez.
// SAKLAMA: YouTube Geliştirici Politikaları (III.E.4.c) saklanan API verisinin 30 günde silinmesini ya da tazelenmesini ister.
// =============================================================================

const UC = 'https://www.googleapis.com/youtube/v3';
const BIRIM_TAVAN = 3;
const ISTEK_MS = 4000;
const GOVDE_EN_COK = 200 * 1024;
const EN_AZ_MS = 3000;           // kol yalnız en az bu kadar süre kaldıysa başlar
const SESSIZ_GUN = 90;
const SESSIZ_METIN = 'YouTube kanalın 90 günden uzun süredir sessiz';

const BAZ = ['https:', '', 'www.youtube.com', ''].join('/'); // yalnız yol biçimindeki izleri çözmek için; bu adrese istek ATILMAZ
const YT_ALAN = /(^|\.)youtube\.com$/;
const HANDLE = /^@[\p{L}\p{N}._-]{1,100}$/u;
const KANAL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const AD = /^[\p{L}\p{N}._ -]{1,100}$/u;
const HARI = /^(watch|embed|results|shorts|playlist|live|feed|hashtag|post|clip)$/i;

// Bir iz kaydından ya da adresten kanal ölçütü: {tur:'handle'|'id'|'c'|'user', deger} ya da null.
function kanalCikar(girdi) {
  let s = typeof girdi === 'string' ? girdi : (girdi && (girdi.adres || girdi.href || girdi.url || (girdi.tutamac && BAZ + String(girdi.tutamac).replace(/^\/+/, '')))) || '';
  s = String(s).trim().slice(0, 400);
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : BAZ + s.replace(/^\/+/, '')); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !YT_ALAN.test(u.hostname.toLowerCase())) return null;
  let yol;
  try { yol = decodeURIComponent(u.pathname); } catch { return null; }
  const p = yol.split('/').filter(Boolean);
  if (!p.length || HARI.test(p[0])) return null;
  if (p[0].startsWith('@')) return HANDLE.test(p[0]) ? { tur: 'handle', deger: p[0] } : null;
  if (p.length < 2) return null;
  if (p[0] === 'channel') return KANAL_ID.test(p[1]) ? { tur: 'id', deger: p[1] } : null;
  if (p[0] === 'c' || p[0] === 'user') return AD.test(p[1]) ? { tur: p[0], deger: p[1] } : null;
  return null;
}
function izdenKanal(izler) {
  for (const z of Array.isArray(izler) ? izler : []) {
    if (!z || typeof z !== 'object' || z.platform !== 'youtube') continue;
    const k = kanalCikar(z);
    if (k) return k;
  }
  return null;
}

// Gövdeyi en çok GOVDE_EN_COK bayta kadar okur; aşarsa null.
async function govdeOku(r) {
  // Gövde okuması da ISTEK_MS ile sınırlı (yavaş akan gövde kolu uzatamaz).
  let z; const sinir = new Promise(res => { z = setTimeout(() => res(null), ISTEK_MS); });
  try { return await Promise.race([govdeOku1(r), sinir]); } finally { clearTimeout(z); }
}
async function govdeOku1(r) {
  try {
    if (r.body && typeof r.body.getReader === 'function') {
      const o = r.body.getReader(), parca = []; let n = 0;
      for (;;) {
        const { done, value } = await o.read();
        if (done) break;
        n += value.length;
        if (n > GOVDE_EN_COK) { try { await o.cancel(); } catch { /* yok */ } return null; }
        parca.push(Buffer.from(value));
      }
      return JSON.parse(Buffer.concat(parca).toString('utf8'));
    }
    const t = await r.text();
    return t.length > GOVDE_EN_COK ? null : JSON.parse(t);
  } catch { return null; }
}

// o: { zamanli } (sınamada sahte). Adrese anahtar girmez; hata iletisinde adres yazılmaz.
async function youtubeKos(izler, son, o) {
  const kanal = izdenKanal(izler);
  if (!kanal) return { durum: 'YOK', neden: 'izde_youtube_yok' };
  const anahtar = (process.env.YOUTUBE_API_KEY || '').trim();
  if (!anahtar) return { durum: 'KAPALI', neden: 'anahtar_yok' };
  if (son - Date.now() < EN_AZ_MS) return { durum: 'BEKLIYOR', neden: 'sure' };

  const temel = { kaynak: 'YouTube Data API v3 · channels.list + playlistItems.list', istek: 0, birim: 0, kanal_olcut: kanal.tur === 'id' ? 'id' : kanal.tur, olculme: null };
  const bitir = (d, neden, ek) => ({ ...temel, ...(ek || {}), durum: d, ...(neden ? { neden } : {}), olculme: new Date().toISOString() });
  const git = async (yol, prm) => {
    if (temel.birim >= BIRIM_TAVAN) return { http: 0, hata: 'kota_tavani' };
    temel.istek++; temel.birim++;
    const q = new URLSearchParams(prm).toString();
    let r;
    try {
      r = await o.zamanli(UC + '/' + yol + '?' + q, { headers: { 'x-goog-api-key': anahtar, accept: 'application/json' } }, ISTEK_MS);
    } catch (e) { return { http: 0, hata: e && e.name === 'AbortError' ? 'zaman' : 'ag' }; }
    if (!r.ok) return { http: r.status }; // gövde yazılmaz
    const j = await govdeOku(r);
    return j ? { http: r.status, j } : { http: r.status, hata: 'govde' };
  };
  const KANAL_PRM = { part: 'snippet,statistics,contentDetails', maxResults: '1' };
  const deneme = {
    handle: [{ forHandle: kanal.deger }],
    id: [{ id: kanal.deger }],
    c: [{ forHandle: '@' + kanal.deger.replace(/\s+/g, '') }, { forUsername: kanal.deger }],
    user: [{ forUsername: kanal.deger }, { forHandle: '@' + kanal.deger.replace(/\s+/g, '') }],
  }[kanal.tur];

  let ogeler = null;
  for (const ek of deneme) {
    const k = await git('channels', { ...KANAL_PRM, ...ek });
    if (k.http !== 200 || !k.j) return bitir('OLCULEMEDI', k.hata || 'HTTP ' + k.http);
    if (Array.isArray(k.j.items) && k.j.items[0]) { ogeler = k.j.items[0]; break; }
    if (temel.birim >= BIRIM_TAVAN - 1) break; // playlistItems için 1 birim kalsın
  }
  if (!ogeler) return bitir('OLCULDU', 'kanal_bulunamadi', { kanal: null });

  const st = ogeler.statistics || {}, sn = ogeler.snippet || {};
  const say = v => { const n = Number(v); return v !== undefined && v !== null && Number.isFinite(n) ? n : null; };
  const gizli = st.hiddenSubscriberCount === true;
  const kayit = {
    kimlik: typeof ogeler.id === 'string' ? ogeler.id : null,
    ad: typeof sn.title === 'string' ? sn.title.slice(0, 160) : null,
    olusturma: typeof sn.publishedAt === 'string' ? sn.publishedAt : null,
    abone: gizli ? 'gizli' : say(st.subscriberCount),
    video: say(st.videoCount),
    izlenme: say(st.viewCount),
    son_yukleme: null,
  };
  let sonNeden = null;
  const up = ogeler.contentDetails && ogeler.contentDetails.relatedPlaylists && ogeler.contentDetails.relatedPlaylists.uploads;
  if (typeof up === 'string' && /^[A-Za-z0-9_-]{10,60}$/.test(up) && kayit.video !== 0) {
    const p = await git('playlistItems', { part: 'contentDetails', playlistId: up, maxResults: '1' });
    const it = p.j && Array.isArray(p.j.items) && p.j.items[0];
    const t = it && it.contentDetails && (it.contentDetails.videoPublishedAt || null);
    if (p.http === 200 && t && !Number.isNaN(Date.parse(t))) kayit.son_yukleme = t;
    else if (p.http !== 200) sonNeden = p.hata || 'HTTP ' + p.http;
  } else if (kayit.video !== 0) sonNeden = 'yukleme_listesi_yok';

  // Bulgu yalnız ölçülenden: son yükleme 90 günden eskiyse (bilgi). Abone gizliyse yazılmaz.
  const bulgular = [];
  if (!gizli && kayit.son_yukleme) {
    const gun = (Date.now() - Date.parse(kayit.son_yukleme)) / 86400000;
    if (gun > SESSIZ_GUN) bulgular.push({ kod: 'youtube_sessiz', seviye: 'bilgi', metin: SESSIZ_METIN, gun: Math.floor(gun) });
  }
  return bitir('OLCULDU', null, { kanal: kayit, son_yukleme_neden: sonNeden, bulgular });
}

module.exports = { youtubeKos, kanalCikar, izdenKanal, BIRIM_TAVAN, SESSIZ_METIN };

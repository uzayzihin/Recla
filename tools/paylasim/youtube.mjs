// YouTube taraması: resmî YouTube Data API v3 (anahtarlı). The Reader, 18 Kas 2026: «Gerçek insta taraması youtube taraması
// linked in taramasknı ölç» · kalıcı söz: «hile yapmadan tekniğe dönüşmüş motorları olmalı».
// Denetçi #258 B1: kanalın açık akışı (/feeds/videos.xml) YouTube robots.txt'te bütün botlara yasak (18 Kas ölçüldü: "User-agent: *
// · Disallow: /feeds/videos.xml"); kanal sayfası okumak ve tarayıcı kimliği taklidi de yok. Yalnız resmî API:
//   @kanal → kanal ve yüklemeler listesi: channels.list (forHandle ya da id; part=id,contentDetails) · 1 birim
//   son 50 video: playlistItems.list (part=contentDetails) · 1 birim
//   izlenme, beğeni, süre: videos.list (part=statistics,contentDetails) · 1 birim
// Günlük ücretsiz kota 10.000 birim (kanal başına tarama 2 birim). Başlık ve açıklama istenmez (part=snippet yok), video indirilmez.
// Shorts işareti API'de yok: süre ≤ 180 sn Shorts sayılır (yaklaşık; YouTube Shorts en çok 3 dakika).
// Anahtar: işçide Vault (ekranda Bağlantılar → YouTube API anahtarı → YOUTUBE_ANAHTAR), Mac'te anahtar zinciri recla-paylasim-youtube.
import { execFileSync } from 'node:child_process'
import { KopruHatasi, gizliEkle, ortanca } from './ortak.mjs'

const TABAN = () => (process.env.YOUTUBE_API_TABAN || 'https://www.googleapis.com/youtube/v3').replace(/\/$/, '')
const KANAL = /^UC[0-9A-Za-z_-]{22}$/
const YUKLEME = /^UU[0-9A-Za-z_-]{22}$/
const VIDEO = /^[A-Za-z0-9_-]{6,20}$/
const YEDI = 7 * 86400000
export const YT_ESIK = { hit: 3, guclu: 5, erken: 3 } // Instagram puanla() ile aynı eşikler (meta.mjs ERKEN_ESIK)
export const SHORTS_SN = 180

export function ytAnahtar() {
  const e = String(process.env.YOUTUBE_ANAHTAR || '').trim()
  if (e) { gizliEkle(e); return e }
  if (process.env.PAYLASIM_ANAHTAR_ZINCIRI === '0') throw new KopruHatasi('YOUTUBE_ANAHTAR_YOK', 'YouTube API anahtarı yok. Ekranda Bağlantılar → YouTube API anahtarı ile kaydet.') // işçi: yedek yok (Ö2)
  try {
    const t = execFileSync('security', ['find-generic-password', '-s', 'recla-paylasim-youtube', '-a', 'anahtar', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (t) { gizliEkle(t); return t }
  } catch {}
  throw new KopruHatasi('YOUTUBE_ANAHTAR_YOK', `YouTube API anahtarı yok. Ekranda Bağlantılar → YouTube API anahtarı ile kaydet (bu Mac'te: anahtar zinciri recla-paylasim-youtube).`)
}

// Girdi: @kanal, kanal bağlantısı (youtube.com/@kanal ya da /channel/UC…) ya da UC… kimliği.
export function kanalGirdisi(g) {
  const s = String(g || '').trim()
  let m
  if ((m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/channel\/(UC[0-9A-Za-z_-]{22})(?:[/?#].*)?$/))) return { kanal_kimligi: m[1] }
  if (KANAL.test(s)) return { kanal_kimligi: s }
  if ((m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/@([A-Za-z0-9._-]{3,30})(?:[/?#].*)?$/)) || (m = s.match(/^@?([A-Za-z0-9._-]{3,30})$/))) return { tutamac: m[1].toLowerCase() }
  throw new KopruHatasi('GIRDI', 'YouTube kanalı: @kanaladı, kanal bağlantısı ya da UC… kimliği yaz.')
}

// Anahtar adreste değil başlıkta (X-goog-api-key): adreslere ve ara günlüklere girmez (denetçi #258 r2 küçük bulgu).
async function api(yol, parametre, anahtar) {
  const q = new URLSearchParams(parametre)
  let r
  try { r = await fetch(`${TABAN()}/${yol}?${q}`, { headers: { accept: 'application/json', 'x-goog-api-key': anahtar }, signal: AbortSignal.timeout(20000) }) }
  catch (e) { throw new KopruHatasi('YOUTUBE', `YouTube API'ye ulaşılamadı (${e && e.name === 'TimeoutError' ? 'zaman aşımı' : (e && e.message) || e}).`) }
  let j = {}
  try { j = await r.json() } catch {}
  if (r.ok) return j
  const er = (j && j.error) || {}
  const neden = `${((er.errors || [])[0] || {}).reason || ''} ${er.status || ''} ${(er.details || []).map(x => x.reason || '').join(' ')}`
  if (/keyInvalid|API_KEY_INVALID|badRequest.*key/i.test(neden) || /API key not valid/i.test(er.message || '')) throw new KopruHatasi('YOUTUBE_ANAHTAR', 'YouTube API anahtarı geçersiz.')
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(neden)) throw new KopruHatasi('YOUTUBE_ANAHTAR', 'Bu anahtarın Google Cloud projesinde YouTube Data API v3 açık değil.')
  if (/quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(neden)) throw new KopruHatasi('YOUTUBE_KOTA', 'YouTube API günlük kotası doldu; yarın sürer.')
  if (/playlistNotFound|channelNotFound/i.test(neden) || r.status === 404) throw new KopruHatasi('GIRDI', 'YouTube kanalı bulunamadı.')
  throw new KopruHatasi('YOUTUBE', `YouTube API HTTP ${r.status}${neden.trim() ? ` (${neden.trim()})` : ''}.`)
}

// @kanal ya da UC… → kanal kimliği ve yüklemeler listesi (kanalın var olduğu da böyle doğrulanır).
export async function kanalCoz(girdi, anahtar = null) {
  const g = kanalGirdisi(girdi)
  const k = anahtar || ytAnahtar()
  const j = await api('channels', g.kanal_kimligi ? { part: 'id,contentDetails', id: g.kanal_kimligi } : { part: 'id,contentDetails', forHandle: `@${g.tutamac}` }, k)
  const it = (j.items || [])[0] || {}
  const yuklemeler = it.contentDetails && it.contentDetails.relatedPlaylists && it.contentDetails.relatedPlaylists.uploads
  if (!KANAL.test(String(it.id || '')) || !YUKLEME.test(String(yuklemeler || ''))) throw new KopruHatasi('GIRDI', 'YouTube kanalı bulunamadı.')
  return { kanal_kimligi: it.id, yuklemeler, kullanici: g.tutamac || it.id }
}

// ISO 8601 süre (PT1H2M3S, P1DT…) → saniye
export function sureSn(s) {
  const m = String(s || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/)
  if (!m) return null
  return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + Math.round(+(m[4] || 0))
}
const sayi = v => (v == null || v === '' || !isFinite(+v) ? null : +v)

// Puan: izlenme / aynı türden (Shorts ya da uzun video) olgun (7 günden eski) videoların ortancası. Bir türde en az 3 olgun video
// yoksa o tür puanlanmaz (kat yok): Shorts ile uzun video birbirine kıyaslanmaz (18 Kas ölçümü: @YouTube'da 13,7 milyonluk uzun
// video, Shorts ortancası 45 bine göre "erken" çıkıyordu). ≥3 hit, ≥5 güçlü hit; 7 günden yeni ve kendi türünün ortancasının 3 katını
// geçmiş olan erken.
export function ytPuanla({ kullanici, medya, simdi = Date.now() }) {
  const olgun = medya.filter(m => m.zaman && simdi - Date.parse(m.zaman) >= YEDI && typeof m.izlenme === 'number')
  const tumOrt = ortanca(olgun.map(m => m.izlenme))
  const turOrt = {}
  for (const t of ['SHORTS', 'VIDEO']) { const l = olgun.filter(m => m.tur === t); turOrt[t] = l.length >= 3 ? ortanca(l.map(m => m.izlenme)) : null }
  const puanli = olgun.map(m => {
    const ort = turOrt[m.tur]
    const kat = ort ? Math.round((m.izlenme / ort) * 10) / 10 : null
    return { ...m, ortanca: ort, kat, olcu: kat == null ? null : 'izlenme', sinif: kat == null ? 'olculmedi' : kat >= YT_ESIK.guclu ? 'guclu_hit' : kat >= YT_ESIK.hit ? 'hit' : 'olagan' }
  })
  const hitler = puanli.filter(m => m.sinif === 'hit' || m.sinif === 'guclu_hit').sort((a, b) => b.kat - a.kat)
  const erkenler = medya.filter(m => m.zaman && simdi - Date.parse(m.zaman) < YEDI && typeof m.izlenme === 'number' && turOrt[m.tur] && m.izlenme >= YT_ESIK.erken * turOrt[m.tur])
    .sort((a, b) => b.izlenme - a.izlenme).slice(0, 10).map(m => ({ ...m, ortanca: turOrt[m.tur], kat: null, olcu: null, sinif: 'erken', erken: true }))
  return {
    kullanici, okunan: medya.length, olgun: olgun.length, shorts: medya.filter(m => m.tur === 'SHORTS').length,
    ortanca_izlenme: tumOrt, ortanca_shorts: turOrt.SHORTS, ortanca_video: turOrt.VIDEO,
    hitler: hitler.slice(0, 10), erkenler,
    not: 'Resmî YouTube API: kanalın son 50 videosu. Kat: izlenme, kanalın aynı türden (Shorts ya da uzun) her zamanki videosuna göre; bir türde 7 günden eski 3 video yoksa o tür ölçülmez. 7 günden yeni video erken. Shorts = süre ≤ 180 sn (yaklaşık).',
  }
}

// Kanal taraması: yüklemeler listesi kayıtta yoksa önce kanal çözülür (1 birim), sonra 2 birim.
export async function kanalTara(iz, { simdi = Date.now(), anahtar = null } = {}) {
  const k = anahtar || ytAnahtar()
  let yuklemeler = iz.yuklemeler
  if (!YUKLEME.test(String(yuklemeler || ''))) {
    if (!KANAL.test(String(iz.kanal_kimligi || ''))) throw new KopruHatasi('GIRDI', 'YouTube kanal kimliği geçersiz.')
    yuklemeler = (await kanalCoz(iz.kanal_kimligi, k)).yuklemeler
  }
  const pl = await api('playlistItems', { part: 'contentDetails', playlistId: yuklemeler, maxResults: '50' }, k)
  const yayin = new Map()
  for (const i of pl.items || []) { const c = i.contentDetails || {}; if (VIDEO.test(String(c.videoId || ''))) yayin.set(c.videoId, c.videoPublishedAt || null) }
  if (!yayin.size) throw new KopruHatasi('YOUTUBE', 'Kanalda video yok.')
  const v = await api('videos', { part: 'statistics,contentDetails', id: [...yayin.keys()].join(','), maxResults: '50' }, k)
  const medya = (v.items || []).filter(x => VIDEO.test(String(x.id || ''))).map(x => {
    const sn = sureSn(x.contentDetails && x.contentDetails.duration)
    const kisa = sn != null && sn > 0 && sn <= SHORTS_SN
    const st = x.statistics || {}
    return {
      kimlik: x.id, zaman: yayin.get(x.id) || null, tur: kisa ? 'SHORTS' : 'VIDEO', sure: sn,
      izlenme: sayi(st.viewCount), begeni: sayi(st.likeCount),
      baglanti: `https://www.youtube.com/${kisa ? 'shorts/' : 'watch?v='}${x.id}`, kucuk_resim: `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`,
    }
  })
  return ytPuanla({ kullanici: iz.kullanici, medya, simdi })
}

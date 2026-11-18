// YouTube taraması (anahtarsız). The Reader, 18 Kas 2026: «Gerçek insta taraması youtube taraması linked in taramasknı ölç».
// Kaynak: kanalın herkese açık akışı (RSS; son 15 video, izlenme ve beğeni sayısıyla) ve @kanal → kanal kimliği (kanal sayfasının
// canonical bağlantısı). Ölçüm 18 Kas: Mac'ten ve sunucudan (DE) akış HTTP 200 (15 video, media:statistics views), @YouTube sayfası
// HTTP 200 + canonical. API anahtarı gerekmez. Video başlığı ve açıklaması saklanmaz (Instagram bulucusuyla aynı kural).
import { KopruHatasi, ortanca } from './ortak.mjs'

const TABAN = () => (process.env.YOUTUBE_TABAN || 'https://www.youtube.com').replace(/\/$/, '')
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
const KANAL = /^UC[0-9A-Za-z_-]{22}$/
const YEDI = 7 * 86400000
export const YT_ESIK = { hit: 3, guclu: 5, erken: 3 } // Instagram puanla() ile aynı eşikler (meta.mjs ERKEN_ESIK)

// Girdi: @kanal, kanal bağlantısı (youtube.com/@kanal ya da /channel/UC…) ya da UC… kimliği.
export function kanalGirdisi(g) {
  const s = String(g || '').trim()
  let m
  if ((m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/channel\/(UC[0-9A-Za-z_-]{22})(?:[/?#].*)?$/))) return { kanal_kimligi: m[1] }
  if (KANAL.test(s)) return { kanal_kimligi: s }
  if ((m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/@([A-Za-z0-9._-]{3,30})(?:[/?#].*)?$/)) || (m = s.match(/^@?([A-Za-z0-9._-]{3,30})$/))) return { tutamac: m[1].toLowerCase() }
  throw new KopruHatasi('GIRDI', 'YouTube kanalı: @kanaladı, kanal bağlantısı ya da UC… kimliği yaz.')
}

async function getir(yol, sure = 20000) {
  let r
  try { r = await fetch(TABAN() + yol, { headers: { 'user-agent': UA, 'accept-language': 'en' }, redirect: 'follow', signal: AbortSignal.timeout(sure) }) }
  catch (e) { throw new KopruHatasi('YOUTUBE', `YouTube'a ulaşılamadı (${e && e.name === 'TimeoutError' ? 'zaman aşımı' : (e && e.message) || e}).`) }
  if (r.status === 404) throw new KopruHatasi('GIRDI', 'YouTube kanalı bulunamadı.')
  if (!r.ok) throw new KopruHatasi('YOUTUBE', `YouTube HTTP ${r.status}.`)
  return r.text()
}

// @kanal → kanal kimliği (UC…). Kimlik verilmişse ağa çıkılmaz.
export async function kanalCoz(girdi) {
  const g = kanalGirdisi(girdi)
  if (g.kanal_kimligi) return { kanal_kimligi: g.kanal_kimligi, kullanici: g.kanal_kimligi }
  const html = await getir(`/@${encodeURIComponent(g.tutamac)}`)
  const m = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[0-9A-Za-z_-]{22})"/)
  if (!m) throw new KopruHatasi('YOUTUBE', 'Kanal kimliği sayfadan okunamadı; kanal bağlantısını (youtube.com/channel/UC…) yapıştır.')
  return { kanal_kimligi: m[1], kullanici: g.tutamac }
}

const ac = s => String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
// Akış (Atom) ayrıştırma: başlık ve açıklama okunmaz.
export function akisiOku(xml) {
  return (String(xml).match(/<entry>[\s\S]*?<\/entry>/g) || []).map(e => {
    const al = re => { const m = e.match(re); return m ? ac(m[1]) : null }
    const id = al(/<yt:videoId>([^<]+)<\/yt:videoId>/)
    const baglanti = al(/<link rel="alternate" href="([^"]+)"/)
    const izlenme = al(/<media:statistics views="(\d+)"/)
    const begeni = al(/<media:starRating count="(\d+)"/)
    return {
      kimlik: id, zaman: al(/<published>([^<]+)<\/published>/),
      tur: /\/shorts\//.test(baglanti || '') ? 'SHORTS' : 'VIDEO',
      izlenme: izlenme == null ? null : +izlenme, begeni: begeni == null ? null : +begeni,
      baglanti, kucuk_resim: al(/<media:thumbnail url="([^"]+)"/),
    }
  }).filter(v => v.kimlik && /^[A-Za-z0-9_-]{6,20}$/.test(v.kimlik))
}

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
    not: 'YouTube akışı kanalın son 15 videosunu verir. Kat: izlenme, kanalın aynı türden (Shorts ya da uzun) her zamanki videosuna göre; bir türde 7 günden eski 3 video yoksa o tür ölçülmez. 7 günden yeni video erken.',
  }
}

export async function kanalTara({ kanal_kimligi, kullanici }, { simdi = Date.now() } = {}) {
  if (!KANAL.test(String(kanal_kimligi || ''))) throw new KopruHatasi('GIRDI', 'YouTube kanal kimliği geçersiz.')
  const xml = await getir(`/feeds/videos.xml?channel_id=${kanal_kimligi}`)
  const medya = akisiOku(xml)
  if (!medya.length) throw new KopruHatasi('YOUTUBE', 'Kanal akışında video yok.')
  return ytPuanla({ kullanici, medya, simdi })
}

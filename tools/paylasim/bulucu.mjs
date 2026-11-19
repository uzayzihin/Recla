// Meme ve tutan video bulucu (köprü tarafı, sürüm 0). Yalnız resmî kaynak: Instagram Business Discovery (izlenen hesaplar).
// Akış: izlenen hesaplar → tarama (hit: izlenme / hesabın ortancası, yalnız Reels) → yaşam evresi (taramalar arası büyüme)
//       → Claude karelere bakıp biçim kartı yazar → biçimden kunduzlu tarz (kopyalamadan) → onay ve takvim.
// Başkasının videosu saklanmaz ve yeniden yayınlanmaz (arastirma/BULUCU-TASARIM.md:8): kare çıkarmak için geçici indirilir
// (gecici/<pid>-<kimlik>.mp4), kareler belleğe okununca video da kare klasörü de silinir. Süreç sinyalle kapanırsa mcp-sunucu.mjs kendi
// geçicilerini siler; sunucu açılışında ve her kare isteğinin başında sahibi yaşamayan geçiciler süpürülür (denetim K10).
// Kareler Claude'a MCP görseli olarak döner; Claude Code araç sonuçlarındaki görselleri oturum dökümüne base64 yazar. Kareler köprünün
// diskinde tutulmaz ama o dökümde kalır; bu yüzden az ve küçük döner: varsayılan 3 kare, 240 px (denetim K06; README "Saklama").
// Ham sayılar (BT:9, Meta Platform Terms 3.d): açıklama metni tutulmaz; medya başına yalnız son 3 anlık (evre 3 anlıkla, D6) ve 7 günden yenisi kalır;
// tarza çevrilince anlıklar ve video adresi silinir (denetim K13). Tarama iki adımlı: dış istekler kilit dışında, kayıt kısa kilitte (K02).
import fs from 'node:fs'
import path from 'node:path'
import { KopruHatasi, VERI, canli, gunluk, kimlik } from './ortak.mjs'
import { gorselKucult, kareCikar } from './video.mjs'
import { kanalTara } from './youtube.mjs'

export const ANLIK = { enCok: 3, gun: 7 }
export const EVRE_EN_AZ = 3 // evre en az 3 taramadan sonra, 3 anlıkla; daha azında veri_az (BULUCU-TASARIM:45; KOPRU_FARK D6)
export const BULUNAN_KARE = { adet: 3, enCok: 4, genislik: 240 }
// Ekrandan yüklenen video (hedef 4, The Reader 18 Kas 2026: «bir video attıgımda çıkartabilsin»): istemi çıkarmak için
// daha çok ve daha büyük kare; video köprüde kalır (karelere yeniden bakılabilir), diskte en çok son 10 yükleme tutulur.
// Boyut 50 MB: Supabase'in varsayılan genel yükleme sınırı (proje sınırı ölçülemedi: yönetim jetonunda storage_config_read yok,
// 18 Kas); kova, ekran, işçi ve köprü aynı sayıyı söyler. Reddedilen yüklemelerden yalnız son 5'i tutulur (denetçi #256 önerisi 3).
// Görsel (recla-bilinc#390 madde 15, Mustafa 17 Kas: «görsel atıp 'bu tarzda' deme»): jpg, png, webp; en çok 15 MB (ekran, işçi ve
// köprü aynı sayıyı söyler; kova 0116). Görsel tek kare sayılır: ffmpeg gerekmez, kare çıkarılmaz. Claude'a doğrudan gösterilebilen
// sınır 3,5 MB (base64 ile görsel başına 5 MB); üstündeyse ffmpeg varsa 1280 px'e küçültülür, yoksa nedeni söylenir.
export const YUKLEME = { enCokBoyut: 50 * 1024 * 1024, enCokSure: 600, diskte: 10, reddedilenTut: 5, kare: { adet: 6, enCok: 8, genislik: 360 },
  gorselEnCok: 15 * 1024 * 1024, gorselEnCokKenar: 8000, gorselEnCokPiksel: 40e6, gorselDogrudan: 3.5 * 1024 * 1024, gorselKucuk: 1280 }
export const yuklenenDizini = () => path.join(VERI(), 'yuklenen')
export const GORSEL_UZANTI = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
// Görselin türü ve boyu dosyanın başından okunur (uzantıya güvenilmez): PNG IHDR, JPEG SOF, WebP VP8/VP8L/VP8X. Okunamazsa null.
export function gorselBilgi(dosya) {
  let b
  const fd = fs.openSync(dosya, 'r')
  try {
    const n = Math.min(fs.fstatSync(fd).size, 512 * 1024)
    b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, 0)
  } finally { fs.closeSync(fd) }
  const boyut = fs.statSync(dosya).size
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a && b.toString('latin1', 12, 16) === 'IHDR') {
    return { mime: 'image/png', en: b.readUInt32BE(16), boy: b.readUInt32BE(20), boyut }
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue }
      const m = b[i + 1]
      if (m === 0xff) { i++; continue }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue }
      const uz = b.readUInt16BE(i + 2)
      if ((m >= 0xc0 && m <= 0xcf) && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { mime: 'image/jpeg', en: b.readUInt16BE(i + 7), boy: b.readUInt16BE(i + 5), boyut }
      i += 2 + uz
    }
    return null
  }
  if (b.length >= 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const t = b.toString('latin1', 12, 16)
    if (t === 'VP8X') return { mime: 'image/webp', en: 1 + b.readUIntLE(24, 3), boy: 1 + b.readUIntLE(27, 3), boyut }
    if (t === 'VP8L' && b[20] === 0x2f) { const v = b.readUInt32LE(21); return { mime: 'image/webp', en: (v & 0x3fff) + 1, boy: ((v >> 14) & 0x3fff) + 1, boyut } }
    if (t === 'VP8 ' && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) return { mime: 'image/webp', en: b.readUInt16LE(26) & 0x3fff, boy: b.readUInt16LE(28) & 0x3fff, boyut }
  }
  return null
}
// Reddedilen yüklemeler (başkasının videosu olabilir) sınırsız birikmez: en yeni `tut` dosya kalır, eskisi silinir.
export function reddedilenBuda(dizin, tut = YUKLEME.reddedilenTut) {
  let l = []
  try { l = fs.readdirSync(dizin, { withFileTypes: true }).filter(f => f.isFile()).map(f => { const y = path.join(dizin, f.name); return { y, z: fs.statSync(y).mtimeMs } }) } catch { return 0 }
  l.sort((a, b) => b.z - a.z)
  for (const f of l.slice(tut)) fs.rmSync(f.y, { force: true })
  return Math.max(0, l.length - tut)
}

export function bulucuDurum(d) {
  d.izlenenler = d.izlenenler || {}   // hesap → [{ kullanici, eklenme }]
  d.bulunanlar = d.bulunanlar || []   // tekil medya kayıtları
  return d
}

export const IZLENEN_PLATFORM = ['instagram', 'youtube']
const YT_KANAL = /^UC[0-9A-Za-z_-]{22}$/
// İzlenen hesap: Instagram (Business Discovery; ad küçük harf) ya da YouTube (kanal kimliği köprüde çözülmüş gelir; ad @kanal ya da UC…).
// Instagram kaydı eskisi gibi platform alanı taşımaz (geriye uyum); her platformda hesap başına en çok 25.
export function izlenenEkle(d, hesap, kullanici, { platform = 'instagram', kanal_kimligi = null, yuklemeler = null } = {}) {
  bulucuDurum(d)
  if (!IZLENEN_PLATFORM.includes(platform)) throw new KopruHatasi('GIRDI', 'Platform instagram ya da youtube olmalı.')
  const ham = String(kullanici || '').trim().replace(/^@/, '')
  const ad = platform === 'youtube' && YT_KANAL.test(ham) ? ham : ham.toLowerCase() // Instagram ve YouTube @adları küçük harf; UC… kimliği büyük-küçük duyarlı
  const desen = platform === 'youtube' ? /^([a-z0-9._-]{3,30}|UC[0-9A-Za-z_-]{22})$/ : /^[a-z0-9._]{1,30}$/
  if (!desen.test(ad)) throw new KopruHatasi('GIRDI', 'Kullanıcı adı geçersiz.')
  if (platform === 'youtube' && !YT_KANAL.test(String(kanal_kimligi || ''))) throw new KopruHatasi('GIRDI', 'YouTube kanal kimliği çözülemedi.')
  const l = d.izlenenler[hesap] = d.izlenenler[hesap] || []
  const pl = x => x.platform || 'instagram'
  const ayni = x => pl(x) === platform && (String(x.kullanici).toLowerCase() === ad.toLowerCase() || (platform === 'youtube' && x.kanal_kimligi === kanal_kimligi))
  if (l.some(ayni)) throw new KopruHatasi('GIRDI', `@${ad} zaten izleniyor.`) // eski büyük harfli kayıt da (denetçi #257 c)
  if (l.filter(x => pl(x) === platform).length >= 25) throw new KopruHatasi('GIRDI', platform === 'youtube' ? 'Hesap başına en çok 25 YouTube kanalı.' : 'Hesap başına en çok 25 izlenen hesap (Meta saatlik istek sınırı).')
  const o = { kullanici: ad, eklenme: new Date().toISOString(), ...(platform === 'youtube' ? { platform, kanal_kimligi, ...(/^UU[0-9A-Za-z_-]{22}$/.test(String(yuklemeler || '')) ? { yuklemeler } : {}) } : {}) }
  l.push(o)
  return o
}

// İzlenen hesabı listeden çıkarır (ekrandaki Kaldır); ondan bulunan videolar ve biçim kartları kalır.
export function izlenenKaldir(d, hesap, kullanici, platform = null) {
  bulucuDurum(d)
  const ad = String(kullanici || '').trim().replace(/^@/, '').toLowerCase()
  const l = d.izlenenler[hesap] || []
  const es = l.map((x, i) => [x, i]).filter(([x]) => (!platform || (x.platform || 'instagram') === platform) && (String(x.kullanici).toLowerCase() === ad || String(x.kanal_kimligi || '').toLowerCase() === ad))
  if (!es.length) throw new KopruHatasi('GIRDI', `@${ad} ${hesap} için izlenmiyor.`)
  if (es.length > 1) throw new KopruHatasi('GIRDI', `@${ad} birden çok platformda izleniyor; platformu da yaz (instagram ya da youtube).`)
  const [x, i] = es[0]
  l.splice(i, 1)
  return { kaldirildi: `@${ad}`, platform: x.platform || 'instagram', hesap, kalan: l.length }
}

// Yaşam evresi: en az 3 taramadan sonra, son 3 anlıkla (KOPRU_FARK D6). Saatlik izlenme artışı, hesabın ortancasına oranla; son aralık
// ilk aralıktan belirgin yavaşsa (yarısının altı) yükselen video zirvede sayılır. 3 taramadan az ya da 3 anlık yoksa veri_az.
function hizi(a, b) {
  const saat = Math.max((Date.parse(b.zaman) - Date.parse(a.zaman)) / 3600000, 1 / 60)
  return (b.izlenme - a.izlenme) / saat
}
function evre(anliklar, tarama) {
  const son = anliklar.slice(-EVRE_EN_AZ)
  if ((tarama || 0) < EVRE_EN_AZ || son.length < EVRE_EN_AZ || son.some(a => a.izlenme == null)) return 'veri_az'
  const [a, b, c] = son
  const ort = c.ortanca || 0
  const goreli = ort ? hizi(a, c) / ort : 0
  const yavasladi = hizi(b, c) < hizi(a, b) / 2
  if (goreli >= 0.05) return yavasladi ? 'zirvede' : 'yukseliyor'   // saatte ortancanın %5'i ve üstü
  if (goreli >= 0.005) return 'zirvede'
  return 'dusuyor'
}
const evreAdi = e => (e === 'yeni' ? 'veri_az' : e) // eski kayıt: yeni → veri_az
// Erkenlik yayın tarihinden (denetim K5-D6): kayıttaki bayrağa güvenilmez; yayını 7 günü geçen kayıt erken değildir (kat yoksa kat süzgecine takılır).
const YEDI_GUN = 7 * 86400000
export function erkenMi(b, simdi = new Date()) {
  const y = Date.parse(b.yayin)
  if (!isFinite(y)) return !!b.erken
  return simdi.getTime() - y < YEDI_GUN
}

// Anlık budama: yalnız son ANLIK.enCok ve ANLIK.gun günden yenisi (evre için bir önceki tarama yeter).
function budanmis(anliklar, simdi) {
  const sinir = simdi.getTime() - ANLIK.gun * 86400000
  return anliklar.filter(a => Date.parse(a.zaman) >= sinir).slice(-ANLIK.enCok)
}

// 1. adım (kilit dışında): izlenen hesapları Business Discovery ile oku.
// Instagram (Business Discovery, Meta jetonu) ve YouTube (resmî Data API v3, YouTube anahtarı) kayıt kayıt; birinin hatası ötekini
// durdurmaz. jetonHata / ytHata: o platformun anahtarı alınamadıysa yalnız o platformun kayıtları bu hatayla düşer.
export async function taramaTopla({ liste, metaIstemci, token, igId, adet = 60, jetonHata = null, ytHata = null, ytTara = kanalTara, simdi = Date.now() }) {
  const toplanan = []
  for (const iz of liste) {
    const platform = iz.platform || 'instagram'
    try {
      if (platform === 'youtube') { if (ytHata) throw ytHata; toplanan.push({ kullanici: iz.kullanici, platform, r: await ytTara(iz, { simdi }) }) }
      else {
        if (jetonHata) throw jetonHata
        if (!igId) throw new KopruHatasi('GIRDI', 'Bu hesabın Instagram kimliği yok; Instagram taraması için hesaba Instagram kimliği ekle.')
        toplanan.push({ kullanici: iz.kullanici, platform, r: await metaIstemci.incele({ igId, token, kullanici: iz.kullanici, adet }) })
      }
    } catch (e) { toplanan.push({ kullanici: iz.kullanici, platform, hata: { kod: e.kod, ileti: e.message } }) }
  }
  return toplanan
}

// 2. adım (kısa kilitte): sonuçları duruma işle.
export function taramaIsle(d, { hesap, toplanan, simdi = new Date() }) {
  bulucuDurum(d)
  const ozet = { taranan: 0, hata: [], yeni: 0, guncellenen: 0, erken: 0, olgunlasan: 0 }
  const donen = new Set()
  for (const t of toplanan) {
    if (t.hata) { ozet.hata.push({ kullanici: t.kullanici, platform: t.platform || 'instagram', kod: t.hata.kod, ileti: t.hata.ileti }); continue }
    const iz = (d.izlenenler[hesap] || []).find(x => x.kullanici === t.kullanici && (x.platform || 'instagram') === (t.platform || 'instagram'))
    if (!iz) continue // bu arada çıkarılmış
    const r = t.r
    ozet.taranan++
    iz.son_tarama = simdi.toISOString(); iz.ortanca_izlenme = r.ortanca_izlenme
    // 7 günden eski hit'ler katıyla; 0-7 günlük olanlar erken (kat yazılmaz, 7. günde yazılır; KOPRU_FARK D6)
    for (const h of [...r.hitler, ...(r.erkenler || [])]) {
      const erken = !!h.erken
      const anlik = { zaman: simdi.toISOString(), izlenme: h.izlenme, kat: erken ? null : h.kat, ortanca: h.ortanca ?? r.ortanca_izlenme } // YouTube: videonun kendi türünün ortancası
      let b = d.bulunanlar.find(x => x.medya === h.kimlik && x.hesap === hesap)
      donen.add(h.kimlik)
      if (!b) {
        b = { kimlik: kimlik('bulunan'), hesap, kaynak: t.platform || 'instagram', kullanici: iz.kullanici, ...(h.tur ? { tur: h.tur } : {}), medya: h.kimlik, baglanti: h.baglanti, kucuk_resim: h.kucuk_resim, video_adresi: h.video_adresi, yayin: h.zaman, ilk_gorulme: anlik.zaman, anliklar: [anlik], tarama: 1, evre: 'veri_az', erken, kat: erken ? null : h.kat, sinif: h.sinif, bicim_karti: null, durum: 'yeni' }
        d.bulunanlar.push(b); ozet.yeni++
        if (erken) ozet.erken++
      } else {
        b.tarama = (b.tarama || b.anliklar.length || 0) + 1
        b.erken = erken
        if (b.durum === 'tarza_cevrildi') { b.kat = erken ? null : h.kat; b.sinif = h.sinif; b.evre = evreAdi(b.evre); ozet.guncellenen++; continue } // iş bitti: ham sayı tutulmaz
        b.anliklar = budanmis([...b.anliklar, anlik], simdi)
        b.evre = evre(b.anliklar, b.tarama)
        b.kat = erken ? null : h.kat; b.sinif = h.sinif
        if (erken) ozet.erken++
        if (h.video_adresi) b.video_adresi = h.video_adresi
        delete b.metin // eski kayıtlardan açıklama metni kalkar
        ozet.guncellenen++
      }
    }
  }
  for (const b of d.bulunanlar) {
    if (b.hesap !== hesap) continue
    if (Array.isArray(b.anliklar)) b.anliklar = budanmis(b.anliklar, simdi)
    if (b.erken && !donen.has(b.medya) && !erkenMi(b, simdi)) { b.erken = false; ozet.olgunlasan++ } // 7 günü geçti, hit olarak dönmedi: kat yok, aday değil
  }
  gunluk('bulucu-tara', { hesap, ...ozet })
  return ozet
}

// Erken (0-7 gün) kayıtlar kat süzgecine takılmaz (katları yok), ölçülenlerden sonra gelir; evre 3 taramadan azsa veri_az (D6).
export function bulunanlar(d, { hesap, en_az_kat = 3, evreler = null, erken = true, adet = 20, simdi = new Date() } = {}) {
  bulucuDurum(d)
  const ev = evreler && evreler.map(evreAdi)
  const er = b => !!b.erken && erkenMi(b, simdi) // bayrak ve yayın tarihi birlikte: olgunlaşan kayıt erken sayılmaz
  return d.bulunanlar
    .filter(b => (!hesap || b.hesap === hesap) && (er(b) ? erken : (b.kat ?? 0) >= en_az_kat) && (!ev || ev.includes(evreAdi(b.evre))) && b.durum !== 'gizlendi')
    .sort((a, b) => (er(a) - er(b)) || (b.evre === 'yukseliyor') - (a.evre === 'yukseliyor') || (b.kat ?? 0) - (a.kat ?? 0))
    .slice(0, adet)
    .map(b => ({ kimlik: b.kimlik, kaynak: b.kaynak || 'instagram', kullanici: b.kullanici, kat: er(b) ? null : b.kat, erken: er(b), ...(er(b) ? { erken_not: 'Erken: yayını 7 günden yeni; kat 7. günde yazılır.' } : {}), sinif: b.sinif, evre: evreAdi(b.evre), tarama: b.tarama ?? (b.anliklar || []).length, baglanti: b.baglanti, yayin: b.yayin, bicim_karti: b.bicim_karti, durum: b.durum, video_var: !!b.video_adresi }))
}

// Geçici süpürge: gecici/ altında sahibi yaşamayan (ya da adı pid taşımayan, eski biçim) her şey silinir; başka canlı sürecin
// geçicisine ve bu süreçte o an kullanılana dokunulmaz. yalnizBenim: yalnız bu sürecinkiler (sinyalle kapanışta).
const SUREN = new Set()
export function geciciSupur({ yalnizBenim = false } = {}) {
  const dz = path.join(VERI(), 'gecici')
  let adlar = []
  try { adlar = fs.readdirSync(dz) } catch { return 0 }
  let silinen = 0
  for (const ad of adlar) {
    const m = ad.match(/^(\d+)-/)
    const pid = m ? +m[1] : null
    let sil
    if (yalnizBenim) sil = pid === process.pid
    else if (pid === process.pid) sil = !SUREN.has(ad)
    else sil = !(pid && canli(pid))
    if (!sil) continue
    fs.rmSync(path.join(dz, ad), { recursive: true, force: true })
    silinen++
  }
  return silinen
}

// Kareler: video geçici indirilir, kareler geçici klasöre çıkar ve belleğe okunur; sonra video da kare klasörü de silinir.
// d yalnız okunur (kilit gerekmez). Video adresi yoksa küçük resim döner.
export async function bulunanKareleri(d, kim, { adet, genislik = BULUNAN_KARE.genislik } = {}) {
  bulucuDurum(d)
  const b = d.bulunanlar.find(x => x.kimlik === kim)
  if (!b) throw new KopruHatasi('GIRDI', `Bulunan kayıt yok: ${kim}`)
  if (b.kaynak === 'yukleme') return (b.yukleme || {}).tur === 'gorsel' ? yuklenenGorsel(b) : yuklenenKareleri(b, { adet })
  adet = adet || BULUNAN_KARE.adet
  if (b.kaynak === 'youtube') return { not: 'YouTube videosu indirilmez (kullanım koşulları); yalnız küçük resim ve bağlantı var. Biçimi küçük resimden ve bağlantıdan yaz.', kucuk_resim: b.kucuk_resim || null, baglanti: b.baglanti || null }
  if (!b.video_adresi) return { not: 'Meta bu video için dosya vermiyor (lisanslı müzik ya da indirme kapalı) ya da biçim tarza çevrildi; yalnız küçük resim ve bağlantı var.', kucuk_resim: b.kucuk_resim || null }
  geciciSupur() // önceki yarıda kalmış süreçlerin artığı
  const dz = path.join(VERI(), 'gecici')
  const ad = `${process.pid}-${b.kimlik}`
  const gecici = path.join(dz, `${ad}.mp4`)
  const kareDizini = path.join(dz, `${ad}-kareler`)
  fs.mkdirSync(dz, { recursive: true })
  SUREN.add(`${ad}.mp4`); SUREN.add(`${ad}-kareler`)
  try {
    const y = await fetch(b.video_adresi)
    if (!y.ok) throw new KopruHatasi('INDIRME', `Video adresi açılmadı (${y.status}); adres süreli olabilir, yeniden tara.`)
    fs.writeFileSync(gecici, Buffer.from(await y.arrayBuffer()))
    const yollar = await kareCikar({ dosya: gecici, adet: Math.min(adet, BULUNAN_KARE.enCok), genislik, cikti: kareDizini })
    return { kareler: yollar.map(y => ({ ad: path.basename(y), veri: fs.readFileSync(y) })) }
  } finally {
    fs.rmSync(gecici, { force: true }) // başkasının videosu saklanmaz
    fs.rmSync(kareDizini, { recursive: true, force: true }) // ondan çıkan kareler de saklanmaz
    SUREN.delete(`${ad}.mp4`); SUREN.delete(`${ad}-kareler`)
    gunluk('bulucu-kare', { kimlik: b.kimlik, silindi: true })
  }
}

// Yüklenen video: kareler yerel dosyadan çıkar; video silinmez (yeniden bakılabilir), yalnız kare klasörü silinir.
async function yuklenenKareleri(b, { adet }) {
  if (!b.dosya || !fs.existsSync(b.dosya)) return { not: b.not || 'Yüklenen video artık köprüde yok; karelere bakmak için videoyu yeniden yükle.' }
  geciciSupur()
  const dz = path.join(VERI(), 'gecici')
  const ad = `${process.pid}-${b.kimlik}-kareler`
  const kareDizini = path.join(dz, ad)
  fs.mkdirSync(dz, { recursive: true })
  SUREN.add(ad)
  try {
    const n = Math.min(Math.max(1, adet || YUKLEME.kare.adet), YUKLEME.kare.enCok)
    const yollar = await kareCikar({ dosya: b.dosya, adet: n, genislik: YUKLEME.kare.genislik, cikti: kareDizini })
    return { kareler: yollar.map(y => ({ ad: path.basename(y), veri: fs.readFileSync(y) })), saklama: 'Kareler köprünün diskinden silindi; yüklenen video köprüde kalır (son 10 yükleme). Görseller bu yanıtla Claude oturum dökümüne yazılır.' }
  } finally {
    fs.rmSync(kareDizini, { recursive: true, force: true })
    SUREN.delete(ad)
    gunluk('yuklenen-kare', { kimlik: b.kimlik })
  }
}

// Yüklenen görsel: kendisi tek karedir (ffmpeg gerekmez). Görsel köprüde kalır; çok büyükse küçültülmüş kopyası geçici klasörde
// çıkar ve hemen silinir.
async function yuklenenGorsel(b) {
  if (!b.dosya || !fs.existsSync(b.dosya)) return { not: b.not || 'Yüklenen görsel artık köprüde yok; bakmak için görseli yeniden yükle.' }
  const saklama = 'Görsel köprüde kalır (son 10 yükleme). Görsel bu yanıtla Claude oturum dökümüne yazılır.'
  const mime = b.yukleme.mime || 'image/jpeg'
  if (fs.statSync(b.dosya).size <= YUKLEME.gorselDogrudan) {
    gunluk('yuklenen-gorsel', { kimlik: b.kimlik })
    return { kareler: [{ ad: path.basename(b.dosya), veri: fs.readFileSync(b.dosya), mime }], saklama }
  }
  geciciSupur()
  const dz = path.join(VERI(), 'gecici')
  const ad = `${process.pid}-${b.kimlik}-kucuk.jpg`
  const kucuk = path.join(dz, ad)
  SUREN.add(ad)
  try {
    try { await gorselKucult({ dosya: b.dosya, genislik: YUKLEME.gorselKucuk, cikti: kucuk }) }
    catch (e) { return { not: `Görsel ${Math.round(fs.statSync(b.dosya).size / 1048576)} MB; bu boyutta doğrudan gösterilemiyor ve küçültülemedi (${e.message}). 3 MB altında bir görsel yükle.` } }
    return { kareler: [{ ad: 'gorsel.jpg', veri: fs.readFileSync(kucuk), mime: 'image/jpeg' }], saklama: saklama + ' Büyük olduğu için küçültülmüş kopyası gösterildi; kopya silindi.' }
  } finally {
    fs.rmSync(kucuk, { force: true })
    SUREN.delete(ad)
    gunluk('yuklenen-gorsel', { kimlik: b.kimlik, kucultuldu: true })
  }
}

// Ekrandan yüklenen videonun ya da görselin kaydı (köprü yuklenen_ekle; video ölçülmüş: b = video.mjs bilgi). Hesap boş olabilir:
// biçim tarza çevrilirken istenen hesaba bağlanır. Diskte en çok YUKLEME.diskte yüklenen video kalır; eskisi silinir
// (başkasının videosu olabilir; bulunan videolar gibi saklanmaz), kaydı ve biçim kartı kalır.
export function yuklenenEkle(d, { dosya, hesap = null, b, gorsel = null }) {
  bulucuDurum(d)
  const simdi = new Date().toISOString()
  const y = {
    kimlik: kimlik('yuklenen'), hesap, kaynak: 'yukleme', dosya, ilk_gorulme: simdi, anliklar: [],
    yukleme: gorsel
      ? { tur: 'gorsel', cozunurluk: `${gorsel.en}x${gorsel.boy}`, boyut: gorsel.boyut, mime: gorsel.mime, alinma: simdi }
      : { sure: Math.round(b.sure * 10) / 10, cozunurluk: `${b.en}x${b.boy}`, boyut: b.boyut, ses: !!b.akodek, alinma: simdi },
  }
  d.bulunanlar.push(y)
  const diskte = d.bulunanlar.filter(x => x.kaynak === 'yukleme' && x.dosya).sort((p, q) => String(p.ilk_gorulme).localeCompare(String(q.ilk_gorulme)))
  const kaldirilan = []
  for (const x of diskte.slice(0, Math.max(0, diskte.length - YUKLEME.diskte))) {
    try { fs.rmSync(x.dosya, { force: true }) } catch {}
    delete x.dosya
    x.not = (x.yukleme || {}).tur === 'gorsel'
      ? `Görsel köprüden kaldırıldı (yalnız son ${YUKLEME.diskte} yükleme tutulur); biçim kartı duruyor. Yeniden bakmak için yeniden yükle.`
      : `Video köprüden kaldırıldı (yalnız son ${YUKLEME.diskte} yükleme tutulur); biçim kartı duruyor. Karelere yeniden bakmak için yeniden yükle.`
    kaldirilan.push(x.kimlik)
  }
  return {
    kimlik: y.kimlik, ...y.yukleme, hesap,
    sonra: gorsel
      ? `bulunan_kareleri { kimlik: "${y.kimlik}" } ile görsele bak (tek kare), görselin tarzında video istemi çıkar; bicim_karti_yaz ile kaydet.`
      : `bulunan_kareleri { kimlik: "${y.kimlik}", adet: ${YUKLEME.kare.adet} } ile karelere bak, istemi çıkar; bicim_karti_yaz ile kaydet.`,
    ...(kaldirilan.length ? { kaldirilan } : {}),
  }
}

export function bicimKartiYaz(d, kim, kart) {
  bulucuDurum(d)
  const b = d.bulunanlar.find(x => x.kimlik === kim)
  if (!b) throw new KopruHatasi('GIRDI', `Bulunan kayıt yok: ${kim}`)
  b.bicim_karti = { ...kart, yazilma: new Date().toISOString() }
  b.durum = 'karti_var'
  return b.bicim_karti
}

// Biçimden tarz: biçim kartının ilkeleri kunduzla kendi sahnemize çevrilir; kaynak videonun metni, görüntüsü, sesi kullanılmaz.
// Tarza çevrilince iş biter: anlık sayılar ve video adresi silinir (BT:9).
export function tarzaCevir(d, kim, { hesap, ad }) {
  bulucuDurum(d)
  const b = d.bulunanlar.find(x => x.kimlik === kim)
  if (!b) throw new KopruHatasi('GIRDI', `Bulunan kayıt yok: ${kim}`)
  if (!b.bicim_karti) throw new KopruHatasi('KART_YOK', 'Önce biçim kartı yazılmalı (bulunan_kareleri ile bak, bicim_karti_yaz ile yaz).')
  // Biçim bir kez tarz olunca bir daha yapılmaz; tarz bulunanın kendi hesabına eklenir (prototip bulTarzi, tarzEkle(b.hesap); denetim K7-D7).
  if (b.hesap && hesap !== b.hesap) throw new KopruHatasi('GIRDI', `Bu biçim ${b.hesap} hesabının ${b.kaynak === 'yukleme' ? 'yüklemesinden' : 'bulucusundan'}; tarz yalnız o hesaba eklenir.`)
  if (b.durum === 'tarza_cevrildi') {
    const ad0 = Object.values(d.tarzlar).flat().find(t => t.kaynak_bicim === b.kimlik || (t.kaynak && t.kaynak.bulunan === b.kimlik))
    throw new KopruHatasi('YINELENME', `Bu biçim zaten tarzın: ${ad0 ? ad0.ad : (b.tarz || 'adı bulunamadı')}.`, { tarz: ad0 ? ad0.ad : null })
  }
  const k = b.bicim_karti
  const not = [`Kaynak biçim (kopyalanmaz): ${k.kurgu || ''}`, k.kanca ? `Kanca: ${k.kanca}` : '', k.sure ? `Süre: ${k.sure}` : '', 'Kendi sahnemiz; karakter Recla kunduzu. Başkasının görüntüsü, metni ya da sesi kullanılmaz.'].filter(Boolean).join(' ')
  d.tarzlar[hesap] = d.tarzlar[hesap] || []
  // Yinelenme denetimi kaynak biçim kimliğiyle (KOPRU_FARK D7; prototip bulTarzi): aynı biçimden ad farklı olsa da ikinci tarz yapılmaz.
  const es = d.tarzlar[hesap].find(t => t.kaynak_bicim === b.kimlik || (t.kaynak && (t.kaynak.bulunan === b.kimlik || (b.medya && t.kaynak.medya === b.medya))))
  if (es) throw new KopruHatasi('YINELENME', `Bu biçim zaten tarzın: ${es.ad}.`, { tarz: es.ad })
  if (d.tarzlar[hesap].some(t => t.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new KopruHatasi('GIRDI', `"${ad}" ${hesap} hesabında zaten var; başka ad yaz.`)
  const t = { ad, not, sure: parseInt(k.sure, 10) || 8, kaynak_bicim: b.kimlik, kaynak: b.kaynak === 'yukleme' ? { bulunan: b.kimlik, yukleme: true } : { bulunan: b.kimlik, medya: b.medya, kullanici: b.kullanici, baglanti: b.baglanti }, olusturma: new Date().toISOString() }
  d.tarzlar[hesap].push(t)
  b.durum = 'tarza_cevrildi'
  b.tarz = ad
  b.anliklar = []
  delete b.video_adresi
  delete b.metin
  if (b.kaynak === 'yukleme') { // iş bitti: yüklenen video da saklanmaz
    if (b.dosya) { try { fs.rmSync(b.dosya, { force: true }) } catch {} }
    delete b.dosya
    if (!b.hesap) b.hesap = hesap
  }
  return t
}

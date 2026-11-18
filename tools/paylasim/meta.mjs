// Meta köprüsü: Instagram Reels (yerel dosya, resumable; deneme Reels, kapak anı) · Facebook Sayfa Reels (hemen ya da Meta'da zamanlı;
// zamanlanmış videoyu kaldırma) · yayın sınırı · kendi medyanın iç görüleri · Business Discovery incelemesi.
// Uçlar 17 Kas 2026 ölçümünden (olcum/OZET.md §2-3; Graph v27.0). Jeton POST'ta form gövdesinde, yüklemede OAuth başlığında,
// GET ve DELETE'te sorgu dizisinde gider; Meta'nın her yanıtı kullanılmadan önce maskeden geçer (jeton yanıtta yankılansa da
// hata iletisine, kayda ve MCP yanıtına açık düşmez; denetim K09).
import fs from 'node:fs'
import { KopruHatasi, bekle, gizliEkle, gunluk, maskeliNesne, ortanca } from './ortak.mjs'

const HATALAR = [
  // [koşul, kod, Türkçe ileti]
  [e => e.code === 190, 'META_JETON', 'Meta bağlantısının süresi dolmuş ya da geçersiz. Bağlantılar\'dan yeniden bağla.'],
  [e => [4, 17, 32, 613].includes(e.code), 'META_HIZ', 'Meta hız sınırına takıldı. Bir süre sonra yeniden denenecek.'],
  [e => e.error_subcode === 2207042 || e.code === 9, 'META_KOTA', 'Bu hesabın 24 saatlik yayın sınırı doldu.'],
  [e => e.error_subcode === 2207026, 'META_BICIM', 'Meta video biçimini kabul etmedi (kodek, oran ya da süre).'],
  [e => e.code === 10 || e.code === 200, 'META_IZIN', 'Bu işlem için Meta izni yok (uygulama izinleri ya da hesap rolü).'],
]

// Araştırma kaynakları (journal wf_c8a22576-5fa satır 13, kısa-video öncüsü; özet arastirma/UYARLAMALAR.md):
// Deneme Reels · B02, UYARLAMALAR.md:37 — IG Content Publishing `trial_params.graduation_strategy` = SS_PERFORMANCE (iyi giderse kendisi açılır) | MANUAL
//   (yalnız Instagram uygulamasından açılır); changelog 3 Ara 2025. Yeni tarzın ilk 3 videosunda varsayılan açık (karar mcp-sunucu.mjs'de, tarz başına sayaç).
// Kapak · B06 — `thumb_offset` kapak karesinin milisaniyesi; Meta varsayılanı 0 (ilk kare); kapak paylaşımdan sonra değişmez.
//   Bizim varsayılan son 3 kare (UYARLAMALAR.md:38 "varsayılan kapak son 3 karede"; ders öncüsü journal satır 15 jVK4fajK "Reel kapağı
//   son üç kareye konur"; sentez journal satır 19 "Kapak son 3 kareden (thumb_offset)"; "ilk kare = kapak" kuralı alınmadı, UYARLAMALAR.md:87).
//   Seçilen an son üç karenin ortancası: süre×1000 − 2×(1000/fps); fps bilinmezse 30 (üretim 30 fps, B01). Üretim istemi de son karelere
//   kapak karesi koyar (mcp-sunucu.mjs tamIstem). Denetim K07.
// FB zamanlama · B07, UYARLAMALAR.md:29 — video_reels finish: video_state DRAFT | SCHEDULED | PUBLISHED; scheduled_publish_time en erken 10 dk, en geç 29 gün sonra.
// İç görü · B03, UYARLAMALAR.md:51 — REELS ölçüleri; reels_skip_rate = ilk 3 sn'de geçilen izlenmelerin yüzdesi (tahmini); ig_reels_avg_watch_time ms;
//   veri 48 saate dek gecikir, eksik veri 0 değil boş döner.
export const DENEME_STRATEJILERI = ['SS_PERFORMANCE', 'MANUAL']
export const FB_ZAMAN = { enErken: 10 * 60000, enGec: 29 * 86400000 }
export const IG_REELS_METRIKLERI = ['views', 'reach', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time', 'reels_skip_rate', 'likes', 'comments', 'shares', 'saved', 'reposts', 'total_interactions']
export function kapakVarsayilan(sure, fps = 30) {
  if (typeof sure !== 'number' || !(sure > 0)) return null
  const f = typeof fps === 'number' && fps > 0 ? fps : 30
  return Math.max(0, Math.floor(sure * 1000 - 2 * (1000 / f))) // son üç karenin ortancası
}

function metaHatasi(govde, adim) {
  const e = (govde && govde.error) || {}
  for (const [kosul, kod, ileti] of HATALAR) if (kosul(e)) return new KopruHatasi(kod, ileti, { adim, meta: { code: e.code, error_subcode: e.error_subcode, message: e.message } })
  return new KopruHatasi('META_HATA', `Meta isteği başarısız (${adim}): ${e.message || 'bilinmeyen hata'}`, { adim, meta: { code: e.code, error_subcode: e.error_subcode } })
}

export function metaIstemci({
  taban = process.env.META_TABAN || 'https://graph.facebook.com',
  rupload = process.env.META_RUPLOAD || 'https://rupload.facebook.com',
  surum = 'v27.0',
  sorguAraligi = +(process.env.META_SORGU_ARALIGI || 60000), // belge: dakikada bir
  sorguSiniri = +(process.env.META_SORGU_SINIRI || 5 * 60000), // belge: en çok 5 dakika
} = {}) {
  const url = yol => `${taban}/${surum}/${yol}`

  async function istek(adim, adres, { yontem = 'GET', form, baslik = {}, govde } = {}) {
    const secenek = { method: yontem, headers: { ...baslik } }
    if (form) { secenek.body = new URLSearchParams(form); secenek.headers['content-type'] = 'application/x-www-form-urlencoded' }
    if (govde) secenek.body = govde
    let yanit
    try { yanit = await fetch(adres, secenek) } catch (e) { throw new KopruHatasi('META_AG', `Meta'ya ulaşılamadı (${adim}).`, { adim, neden: String(e.message || e) }) }
    let veri = null
    try { veri = await yanit.json() } catch { veri = null }
    veri = maskeliNesne(veri) // jeton yanıtta yankılanırsa (hata iletisi, uyarı) buradan ileriye açık geçmez
    if (!yanit.ok || (veri && veri.error)) throw metaHatasi(veri, adim)
    gunluk('meta', { adim, durum: yanit.status })
    return veri
  }

  async function yukle(adres, token, dosya) {
    const bayt = fs.readFileSync(dosya)
    return istek('yukleme', adres, { yontem: 'POST', govde: bayt, baslik: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(bayt.length) } })
  }

  return {
    // Ekrandan eklenen hesabın kimlik doğrulaması: Instagram kullanıcı adı ve Sayfa adı
    async hesapBilgisi({ igId, token }) {
      gizliEkle(token)
      return istek('hesap', url(`${igId}?fields=username&access_token=${encodeURIComponent(token)}`))
    },
    async sayfaBilgisi({ sayfaId, token }) {
      gizliEkle(token)
      return istek('sayfa', url(`${sayfaId}?fields=name&access_token=${encodeURIComponent(token)}`))
    },
    async yayinSiniri({ igId, token }) {
      gizliEkle(token)
      const v = await istek('sinir', url(`${igId}/content_publishing_limit?fields=config,quota_usage&access_token=${encodeURIComponent(token)}`))
      const d = (v.data && v.data[0]) || {}
      return { kullanilan: d.quota_usage ?? 0, toplam: (d.config && d.config.quota_total) ?? null }
    },

    // Instagram Reels: kapsayıcı (resumable) → rupload → durum → media_publish
    // deneme: trial_params (önce takip etmeyenlere) · kapakMs: thumb_offset; verilmezse son 3 saniyeden (sure bilinirse)
    async igReels({ igId, token, dosya, altyazi = '', akisaPaylas = true, yzEtiketi = true, deneme = false, denemeStratejisi = 'SS_PERFORMANCE', kapakMs = null, sure = null, fps = null }) {
      gizliEkle(token)
      if (deneme && !DENEME_STRATEJILERI.includes(denemeStratejisi)) throw new KopruHatasi('GIRDI', `Deneme açılışı ${denemeStratejisi} geçersiz (${DENEME_STRATEJILERI.join(' | ')}).`)
      const kapak = kapakMs ?? kapakVarsayilan(sure, fps)
      if (kapak != null && (!Number.isInteger(kapak) || kapak < 0)) throw new KopruHatasi('GIRDI', `Kapak anı (thumb_offset) geçersiz: ${kapak}`)
      const form = {
        media_type: 'REELS', upload_type: 'resumable', caption: altyazi, share_to_feed: String(akisaPaylas), is_ai_generated: String(yzEtiketi), access_token: token,
      }
      if (deneme) form.trial_params = JSON.stringify({ graduation_strategy: denemeStratejisi }) // nesne parametresi Graph formunda JSON metni
      if (kapak != null) form.thumb_offset = String(kapak)
      const k = await istek('kapsayici', url(`${igId}/media`), { yontem: 'POST', form })
      if (!k.id || !k.uri) throw new KopruHatasi('META_HATA', 'Kapsayıcı oluşturuldu ama yükleme adresi dönmedi.', { adim: 'kapsayici' })
      const yuklemeAdresi = k.uri.replace('https://rupload.facebook.com', rupload)
      await yukle(yuklemeAdresi, token, dosya)
      const bitis = Date.now() + sorguSiniri
      let durum = null
      while (Date.now() < bitis) {
        const s = await istek('durum', url(`${k.id}?fields=status_code,status&access_token=${encodeURIComponent(token)}`))
        durum = s.status_code
        if (durum === 'FINISHED') break
        if (durum === 'ERROR' || durum === 'EXPIRED') throw new KopruHatasi('META_ISLEME', `Instagram videoyu işleyemedi (${durum}${s.status ? ': ' + s.status : ''}).`, { adim: 'durum', kapsayici: k.id })
        await bekle(sorguAraligi)
      }
      if (durum !== 'FINISHED') throw new KopruHatasi('META_ZAMAN', 'Instagram işlemesi beklenen sürede bitmedi; kapsayıcı 24 saat içinde yeniden yayınlanabilir.', { adim: 'durum', kapsayici: k.id })
      const y = await istek('yayin', url(`${igId}/media_publish`), { yontem: 'POST', form: { creation_id: k.id, access_token: token } })
      return { platform: 'instagram', medya: y.id, kapsayici: k.id, deneme: deneme ? denemeStratejisi : null, kapak_ms: kapak, uyarilar: y.config_issue ? [y.config_issue] : [] }
    },

    // Facebook Sayfa Reels: start → rupload → finish. zaman gelecekteyse video_state=SCHEDULED + scheduled_publish_time (unix sn):
    // Meta kendi zamanlayıcısıyla yayınlar (Mac kapalıyken de). Zaman yoksa ya da geçmişse PUBLISHED (hemen).
    // baslatildi(video_id): start döner dönmez çağrılır; süreç yarıda kapanırsa zamanlanmış olabilecek videonun kimliği kayıtta kalır.
    async fbReels({ sayfaId, sayfaToken, dosya, aciklama = '', yzEtiketi = true, zaman = null, simdi = Date.now(), baslatildi = null }) {
      gizliEkle(sayfaToken)
      let durum = 'PUBLISHED', unix = null
      if (zaman != null) {
        const t = typeof zaman === 'number' ? zaman : Date.parse(zaman)
        if (!isFinite(t)) throw new KopruHatasi('GIRDI', `Zaman okunamadı: ${zaman}`)
        if (t > simdi) {
          if (t - simdi < FB_ZAMAN.enErken || t - simdi > FB_ZAMAN.enGec) throw new KopruHatasi('GIRDI', 'Facebook zamanlaması en erken 10 dakika, en geç 29 gün sonrası olabilir.', { zaman: new Date(t).toISOString() })
          durum = 'SCHEDULED'
          unix = Math.floor(t / 1000)
        }
      }
      const b = await istek('fb-baslat', url(`${sayfaId}/video_reels`), { yontem: 'POST', form: { upload_phase: 'start', access_token: sayfaToken } })
      if (!b.video_id) throw new KopruHatasi('META_HATA', 'Facebook video kimliği dönmedi.', { adim: 'fb-baslat' })
      if (baslatildi) baslatildi(b.video_id)
      const adres = (b.upload_url || `${rupload}/video-upload/${surum}/${b.video_id}`).replace('https://rupload.facebook.com', rupload)
      await yukle(adres, sayfaToken, dosya)
      const form = { video_id: b.video_id, upload_phase: 'finish', video_state: durum, description: aciklama, is_ai_generated: String(yzEtiketi), access_token: sayfaToken }
      if (unix != null) form.scheduled_publish_time = String(unix)
      const f = await istek('fb-bitir', url(`${sayfaId}/video_reels`), { yontem: 'POST', form })
      if (f.success === false) throw new KopruHatasi('META_HATA', `Facebook ${durum === 'SCHEDULED' ? 'zamanlaması' : 'yayını'} tamamlanmadı.`, { adim: 'fb-bitir' })
      return { platform: 'facebook', video: b.video_id, gonderi: f.post_id || null, durum, zaman: unix != null ? new Date(unix * 1000).toISOString() : null }
    },

    // Facebook'ta Meta'da zamanlanmış (henüz yayınlanmamış) videoyu kaldırma: DELETE /{video-id} (Sayfa jetonu) → {success: true}.
    // Ret ve revizede zamanlanmış video saatinde çıkmasın diye (denetim K01). Uç biçimi Graph API Video düğümü referansından (silme);
    // bu işin araştırmasında ölçülmedi (UYARLAMALAR.md ve journal'da yok) → canlıda ilk kaldırma tek denemeyle ölçülür (README "Canlıda ölçülecekler").
    async fbVideoSil({ videoId, sayfaToken }) {
      gizliEkle(sayfaToken)
      if (!/^[A-Za-z0-9_]{1,64}$/.test(String(videoId || ''))) throw new KopruHatasi('GIRDI', `Facebook video kimliği geçersiz: ${videoId}`)
      const v = await istek('fb-sil', url(`${videoId}?access_token=${encodeURIComponent(sayfaToken)}`), { yontem: 'DELETE' })
      if (!v || v.success !== true) throw new KopruHatasi('META_HATA', 'Facebook video kaldırma onaylanmadı (success yok).', { adim: 'fb-sil' })
      return { platform: 'facebook', video: String(videoId), kaldirildi: true }
    },

    // Kendi Instagram medyamızın iç görüleri (instagram_manage_insights). Boş dönen ölçü null kalır, 0 sayılmaz.
    async icgoruler({ medya, token, metrikler = IG_REELS_METRIKLERI }) {
      gizliEkle(token)
      if (!/^[A-Za-z0-9_]{1,64}$/.test(String(medya || ''))) throw new KopruHatasi('GIRDI', `Medya kimliği geçersiz: ${medya}`)
      const v = await istek('icgoru', url(`${medya}/insights?metric=${metrikler.join(',')}&access_token=${encodeURIComponent(token)}`))
      const deger = ad => {
        const m = ((v && v.data) || []).find(x => x.name === ad)
        if (!m) return null
        if (m.total_value && typeof m.total_value.value === 'number') return m.total_value.value
        const d = (m.values || [])[0]
        return d && typeof d.value === 'number' ? d.value : null
      }
      const ham = Object.fromEntries(metrikler.map(ad => [ad, deger(ad)]))
      const bir = x => (x == null ? null : Math.round(x * 10) / 10)
      return {
        medya, okuma: new Date().toISOString(),
        izlenme: ham.views, erisim: ham.reach,
        ortalama_izleme_sn: ham.ig_reels_avg_watch_time == null ? null : bir(ham.ig_reels_avg_watch_time / 1000),
        toplam_izleme_sn: ham.ig_reels_video_view_total_time == null ? null : bir(ham.ig_reels_video_view_total_time / 1000),
        atlama_yuzde: bir(ham.reels_skip_rate), kaldi_yuzde: ham.reels_skip_rate == null ? null : bir(100 - ham.reels_skip_rate), // "Kaldı %": ilk 3 sn'yi geçmeyenler
        begeni: ham.likes, yorum: ham.comments, paylasim: ham.shares, kaydetme: ham.saved, yeniden_paylasim: ham.reposts, etkilesim: ham.total_interactions,
        ham,
      }
    },

    // Business Discovery: herkese açık profesyonel bir hesabın son gönderileri ve ölçüleri
    async incele({ igId, token, kullanici, adet = 60 }) {
      gizliEkle(token)
      if (!/^[A-Za-z0-9._]{1,30}$/.test(kullanici)) throw new KopruHatasi('GIRDI', 'Kullanıcı adı geçersiz.')
      const alanlar = `business_discovery.username(${kullanici}){followers_count,media_count,media.limit(${adet}){id,timestamp,media_type,media_product_type,like_count,comments_count,view_count,permalink,thumbnail_url,media_url,caption}}`
      const v = await istek('inceleme', url(`${igId}?fields=${encodeURIComponent(alanlar)}&access_token=${encodeURIComponent(token)}`))
      const bd = v.business_discovery || {}
      const medya = ((bd.media && bd.media.data) || []).map(m => ({
        kimlik: m.id, zaman: m.timestamp, tur: m.media_product_type || m.media_type,
        izlenme: m.view_count ?? null, begeni: m.like_count ?? null, yorum: m.comments_count ?? null,
        baglanti: m.permalink, kucuk_resim: m.thumbnail_url || null, video_adresi: m.media_url || null, metin: (m.caption || '').slice(0, 300),
      }))
      return puanla({ kullanici, takipci: bd.followers_count ?? null, medya })
    },
  }
}

// Hit ölçütü (ölçüm önerisi): Reels'te izlenme / ortanca; 7 günden yeni medya ortancaya ve puana girmez; ≥3 hit, ≥5 güçlü hit.
export const ERKEN_ESIK = 3
export function puanla({ kullanici, takipci, medya, simdi = Date.now() }) {
  const yedi = 7 * 24 * 3600 * 1000
  const olgun = medya.filter(m => m.zaman && simdi - Date.parse(m.zaman) >= yedi)
  const reels = olgun.filter(m => m.tur === 'REELS' && typeof m.izlenme === 'number')
  const ortIzlenme = ortanca(reels.map(m => m.izlenme))
  const ortEtk = ortanca(olgun.filter(m => typeof m.begeni === 'number').map(m => m.begeni + (m.yorum || 0)))
  const puanli = olgun.map(m => {
    let kat = null, olcu = null
    if (m.tur === 'REELS' && typeof m.izlenme === 'number' && ortIzlenme) { kat = m.izlenme / ortIzlenme; olcu = 'izlenme' }
    else if (typeof m.begeni === 'number' && ortEtk) { kat = (m.begeni + (m.yorum || 0)) / ortEtk; olcu = 'etkilesim' }
    return { ...m, kat: kat == null ? null : Math.round(kat * 10) / 10, olcu, sinif: kat == null ? 'olculmedi' : kat >= 5 ? 'guclu_hit' : kat >= 3 ? 'hit' : 'olagan' }
  })
  // Bulucu video biçimi arar: hit listesi yalnız Reels (izlenmeyle ölçülen); fotoğraflar sayılır ama listeye girmez
  const hitler = puanli.filter(m => m.tur === 'REELS' && m.olcu === 'izlenme' && (m.sinif === 'hit' || m.sinif === 'guclu_hit')).sort((a, b) => b.kat - a.kat)
  // Erken (0-7 gün; KOPRU_FARK D6, BULUCU-TASARIM §3): kat yazılmaz, 7. günde yazılır. Erken kat (aynı yaştaki videolara göre) yaş tabanı
  // birikince gelir. Ön eleme (köprü varsayılanı, eşik ölçülecek): izlenmesi şimdiden olgun Reels ortancasının ERKEN_ESIK katı ve üstü.
  // Oran yanıta ve kayda yazılmaz; sıra yalnız ham izlenmeyle.
  const erkenler = ortIzlenme ? medya.filter(m => m.zaman && simdi - Date.parse(m.zaman) < yedi && m.tur === 'REELS' && typeof m.izlenme === 'number' && m.izlenme >= ERKEN_ESIK * ortIzlenme)
    .sort((a, b) => b.izlenme - a.izlenme).slice(0, 10).map(m => ({ ...m, kat: null, olcu: null, sinif: 'erken', erken: true })) : []
  return {
    kullanici, takipci,
    okunan: medya.length, olgun: olgun.length, reels: reels.length,
    ortanca_izlenme: ortIzlenme, ortanca_etkilesim: ortEtk,
    hitler: hitler.slice(0, 10),
    erkenler,
    izlenmesiz: puanli.filter(m => m.tur === 'REELS' && m.izlenme == null).length,
    not: 'Kat: izlenme, hesabın her zamanki (ortanca) videosuna göre. Gizlenmiş sayılar 0 sayılmaz, ölçülmedi diye geçer.',
  }
}

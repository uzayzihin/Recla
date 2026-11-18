// Sahte Meta Graph sunucusu (yalnız sınama): v27.0 Reels (resumable; trial_params, thumb_offset), Facebook video_reels (PUBLISHED | SCHEDULED),
// zamanlanmış videoyu kaldırma (DELETE /{video-id}), yayın sınırı, kendi medyanın iç görüleri (/insights), Business Discovery.
// Uç biçimleri olcum/OZET.md §2-3'teki ölçümden ve arastirma/UYARLAMALAR.md:29, :37, :38, :51 (kısa-video öncüsü B02, B03, B06, B07);
// DELETE /{video-id} → {success: true} Graph API Video düğümü referansından (araştırmada ölçülmedi; README "Canlıda ölçülecekler").
// Arıza enjeksiyonu: POST /__ariza {tur} ya da ariza(tur): token · hiz · kota · kapsayici_hata · yukleme_kesik · fb_yukleme · icgoru_eksik ·
//   silme_hata (kaldırma 500) · yansit_hata / yansit_basari (jetonu hata iletisinde ya da başarılı yanıtta yankılar; maske sınaması).
// Kayıt: GET /__kayit; gelen her parametre `kayit`ta (jeton yalnız "(var)").
import fs from 'node:fs'
import http from 'node:http'

const IG_METRIKLER = ['views', 'reach', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time', 'reels_skip_rate', 'likes', 'comments', 'shares', 'saved', 'reposts', 'total_interactions']

// Yayınlanan medya için belirlenimci iç görü (sınamada beklenen değer buradan hesaplanır)
export function sahteIcgoru(medyaId) {
  const n = parseInt(String(medyaId).replace(/\D/g, ''), 10) || 1
  const views = 1000 + ((n * 7919) % 4000)
  const avg = 2500 + ((n * 131) % 3000)
  const likes = Math.round(views * 0.06), comments = Math.round(views * 0.005), shares = Math.round(views * 0.012), saved = Math.round(views * 0.009), reposts = Math.round(views * 0.002)
  return { views, reach: Math.round(views * 0.82), ig_reels_avg_watch_time: avg, ig_reels_video_view_total_time: views * avg, reels_skip_rate: 20 + ((n * 17) % 50) + 0.5, likes, comments, shares, saved, reposts, total_interactions: likes + comments + shares + saved + reposts }
}

export function sahteMeta({ beklenenToken = 'sahte-jeton-0123456789', kotaToplam = 50, medyaDosyasi = null } = {}) {
  const taramaSayaci = {}
  const kayit = []
  const kapsayicilar = new Map()
  const videolar = new Map()
  const medyalar = new Map() // yayınlanan IG medyası → { kapsayici, form }
  let sayac = 0, kotaKullanilan = 0, ariza = null, adres = ''

  const hata = (res, kod, govde) => { res.writeHead(kod, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: govde })) }
  const tamam = (res, govde) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(govde)) }
  const OAUTH = { message: 'Error validating access token: Session has expired.', type: 'OAuthException', code: 190, error_subcode: 463, fbtrace_id: 'sahte' }

  function tokenDogru(res, token) {
    if (ariza === 'token') { hata(res, 400, OAUTH); return false }
    if (token !== beklenenToken) { hata(res, 400, { message: 'Invalid OAuth access token.', type: 'OAuthException', code: 190, fbtrace_id: 'sahte' }); return false }
    if (ariza === 'hiz') { hata(res, 400, { message: 'Application request limit reached', type: 'OAuthException', code: 4, fbtrace_id: 'sahte' }); return false }
    return true
  }

  const sunucu = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x')
    const parcalar = []
    req.on('data', p => parcalar.push(p))
    req.on('end', () => {
      const govde = Buffer.concat(parcalar)
      const form = req.headers['content-type'] === 'application/x-www-form-urlencoded' ? Object.fromEntries(new URLSearchParams(govde.toString())) : {}
      const sorgu = Object.fromEntries(u.searchParams)
      const token = form.access_token || sorgu.access_token || (req.headers.authorization || '').replace(/^OAuth\s+/, '')
      const k = { yontem: req.method, yol: u.pathname, form: { ...form, access_token: form.access_token ? '(var)' : undefined }, sorgu: { ...sorgu, access_token: sorgu.access_token ? '(var)' : undefined }, baslik: { offset: req.headers.offset, file_size: req.headers.file_size, yetki: req.headers.authorization ? 'OAuth (var)' : undefined }, bayt: govde.length }
      kayit.push(k)
      let m
      if (req.method === 'POST' && u.pathname === '/__ariza') { ariza = JSON.parse(govde.toString() || '{}').tur || null; return tamam(res, { ariza }) }
      if (req.method === 'GET' && u.pathname === '/__kayit') return tamam(res, { kayit, kotaKullanilan })

      // IG kapsayıcı
      if (req.method === 'POST' && (m = u.pathname.match(/^\/v27\.0\/(\d+)\/media$/))) {
        if (!tokenDogru(res, token)) return
        if (ariza === 'yansit_hata') return hata(res, 400, { message: `(#100) Invalid request https://graph.facebook.com/v27.0/${m[1]}/media?access_token=${token} (jeton ${token})`, code: 100 })
        if (form.media_type !== 'REELS' || form.upload_type !== 'resumable') return hata(res, 400, { message: 'media_type=REELS ve upload_type=resumable gerekli', code: 100 })
        if (form.trial_params !== undefined) {
          let t = null
          try { t = JSON.parse(form.trial_params) } catch {}
          if (!t || !['MANUAL', 'SS_PERFORMANCE'].includes(t.graduation_strategy)) return hata(res, 400, { message: '(#100) Invalid parameter: trial_params.graduation_strategy must be MANUAL or SS_PERFORMANCE', code: 100 })
        }
        if (form.thumb_offset !== undefined && !/^\d+$/.test(form.thumb_offset)) return hata(res, 400, { message: '(#100) Invalid parameter: thumb_offset (ms, integer)', code: 100 })
        sayac++; const id = `C${sayac}`
        kapsayicilar.set(id, { igId: m[1], durum: 'YUKLENMEDI', sorgu: 0, form, bayt: 0 })
        return tamam(res, { id, uri: `https://rupload.facebook.com/ig-api-upload/v27.0/${id}` })
      }
      // IG yükleme
      if (req.method === 'POST' && (m = u.pathname.match(/^\/ig-api-upload\/v27\.0\/(C\d+)$/))) {
        if (!tokenDogru(res, token)) return
        const c = kapsayicilar.get(m[1]); if (!c) return hata(res, 404, { message: 'kapsayıcı yok', code: 100 })
        if (req.headers.offset !== '0' || +req.headers.file_size !== govde.length) return hata(res, 400, { message: 'offset ya da file_size tutarsız', code: 100 })
        if (ariza === 'yukleme_kesik') return hata(res, 500, { message: 'upload interrupted', code: 2 })
        c.bayt = govde.length; c.durum = 'IN_PROGRESS'
        c.mp4 = govde.slice(4, 8).toString() === 'ftyp'
        return tamam(res, { success: true, message: 'Upload successful.' })
      }
      // IG durum
      if (req.method === 'GET' && (m = u.pathname.match(/^\/v27\.0\/(C\d+)$/))) {
        if (!tokenDogru(res, token)) return
        const c = kapsayicilar.get(m[1]); if (!c) return hata(res, 404, { message: 'kapsayıcı yok', code: 100 })
        c.sorgu++
        if (ariza === 'kapsayici_hata' || !c.mp4) return tamam(res, { status_code: 'ERROR', status: 'Error: 2207026 video format' })
        if (c.durum === 'IN_PROGRESS' && c.sorgu >= 2) c.durum = 'FINISHED'
        return tamam(res, { status_code: c.durum, id: m[1] })
      }
      // IG yayın
      if (req.method === 'POST' && (m = u.pathname.match(/^\/v27\.0\/(\d+)\/media_publish$/))) {
        if (!tokenDogru(res, token)) return
        if (ariza === 'kota' || kotaKullanilan >= kotaToplam) return hata(res, 400, { message: 'Application request limit reached', code: 9, error_subcode: 2207042, error_user_title: 'Max posts reached' })
        const c = kapsayicilar.get(form.creation_id); if (!c || c.durum !== 'FINISHED') return hata(res, 400, { message: 'Media ID is not available', code: 9007, error_subcode: 2207027 })
        c.durum = 'PUBLISHED'; kotaKullanilan++; sayac++
        medyalar.set(`M${sayac}`, { kapsayici: form.creation_id, form: c.form })
        if (ariza === 'yansit_basari') return tamam(res, { id: `M${sayac}`, config_issue: `uyarı: istek access_token=${token} ile geldi; jeton ${token}` })
        return tamam(res, { id: `M${sayac}` })
      }
      // IG medya iç görüleri (kendi medyamız)
      if (req.method === 'GET' && (m = u.pathname.match(/^\/v27\.0\/(M\d+)\/insights$/))) {
        if (!tokenDogru(res, token)) return
        if (!medyalar.has(m[1])) return hata(res, 400, { message: 'Unsupported get request.', code: 100, error_subcode: 33 })
        const istenen = (sorgu.metric || '').split(',').filter(Boolean)
        if (!istenen.length) return hata(res, 400, { message: '(#100) The value must be a valid insights metric', code: 100 })
        const yanlis = istenen.find(x => !IG_METRIKLER.includes(x))
        if (yanlis) return hata(res, 400, { message: `(#100) metric[${istenen.indexOf(yanlis)}] must be one of the following values: ${IG_METRIKLER.join(', ')}`, code: 100 })
        const d = sahteIcgoru(m[1])
        const eksik = ariza === 'icgoru_eksik' ? ['reels_skip_rate', 'ig_reels_avg_watch_time'] : [] // belge: eksik veri boş döner
        const data = istenen.filter(x => !eksik.includes(x)).map(x => ({ name: x, period: 'lifetime', values: [{ value: d[x] }], title: x, id: `${m[1]}/insights/${x}/lifetime` }))
        return tamam(res, { data })
      }
      // IG sınır
      if (req.method === 'GET' && (m = u.pathname.match(/^\/v27\.0\/(\d+)\/content_publishing_limit$/))) {
        if (!tokenDogru(res, token)) return
        return tamam(res, { data: [{ quota_usage: ariza === 'kota' ? kotaToplam : kotaKullanilan, config: { quota_total: kotaToplam, quota_duration: 86400 } }] })
      }
      // FB Reels başlat / bitir
      if (req.method === 'POST' && (m = u.pathname.match(/^\/v27\.0\/(\d+)\/video_reels$/))) {
        if (!tokenDogru(res, token)) return
        if (form.upload_phase === 'start') { sayac++; const vid = `V${sayac}`; videolar.set(vid, { sayfa: m[1], bayt: 0 }); return tamam(res, { video_id: vid, upload_url: `https://rupload.facebook.com/video-upload/v27.0/${vid}` }) }
        if (form.upload_phase === 'finish') {
          const v = videolar.get(form.video_id); if (!v || !v.bayt) return hata(res, 400, { message: 'video yüklenmedi', code: 100 })
          if (!['PUBLISHED', 'SCHEDULED'].includes(form.video_state)) return hata(res, 400, { message: 'video_state', code: 100 })
          if (form.video_state === 'SCHEDULED') {
            const t = Number(form.scheduled_publish_time), simdi = Math.floor(Date.now() / 1000)
            if (!/^\d+$/.test(form.scheduled_publish_time || '') || t < simdi + 600 - 60 || t > simdi + 29 * 86400 + 60) return hata(res, 400, { message: '(#100) The specified scheduled publish time is invalid (10 minutes to 29 days).', code: 100 })
            v.bitti = true; v.form = form; v.durum = 'SCHEDULED'; v.zaman = t
            return tamam(res, { success: true })
          }
          if (form.scheduled_publish_time !== undefined) return hata(res, 400, { message: '(#100) scheduled_publish_time requires video_state=SCHEDULED', code: 100 })
          v.bitti = true; v.form = form; v.durum = 'PUBLISHED'
          return tamam(res, { success: true, post_id: `${m[1]}_${form.video_id.slice(1)}` })
        }
        return hata(res, 400, { message: 'upload_phase', code: 100 })
      }
      // FB video kaldırma (zamanlanmış, yayınlanmamış): DELETE /v27.0/{video-id}
      if (req.method === 'DELETE' && (m = u.pathname.match(/^\/v27\.0\/(V\d+)$/))) {
        if (!tokenDogru(res, token)) return
        const v = videolar.get(m[1]); if (!v || v.durum === 'SILINDI') return hata(res, 404, { message: '(#100) Unsupported delete request.', code: 100 })
        if (ariza === 'silme_hata') return hata(res, 500, { message: 'An unknown error occurred', code: 1 })
        if (v.durum === 'PUBLISHED') v.yayindan_kaldirildi = true
        v.onceki_durum = v.durum; v.durum = 'SILINDI'
        return tamam(res, { success: true })
      }
      // FB yükleme
      if (req.method === 'POST' && (m = u.pathname.match(/^\/video-upload\/v27\.0\/(V\d+)$/))) {
        if (!tokenDogru(res, token)) return
        const v = videolar.get(m[1]); if (!v) return hata(res, 404, { message: 'video yok', code: 100 })
        if (req.headers.offset !== '0' || +req.headers.file_size !== govde.length) return hata(res, 400, { message: 'offset ya da file_size tutarsız', code: 100 })
        if (ariza === 'fb_yukleme') return hata(res, 500, { message: 'An unknown error occurred', code: 1 })
        v.bayt = govde.length
        return tamam(res, { success: true })
      }
      // Bulunan videoların dosyası (süreli CDN adresi yerine)
      if (req.method === 'GET' && (m = u.pathname.match(/^\/medya\/([\w.-]+)\.mp4$/))) {
        if (!medyaDosyasi) return hata(res, 404, { message: 'medya yok', code: 100 })
        res.writeHead(200, { 'content-type': 'video/mp4' }); return res.end(fs.readFileSync(medyaDosyasi))
      }
      // Ekrandan eklenen hesabın kimlik doğrulaması (hesap_ekle): Instagram kullanıcı adı, Sayfa adı; 404404404 bulunamaz
      if (req.method === 'GET' && (m = u.pathname.match(/^\/v27\.0\/(\d+)$/)) && (sorgu.fields === 'username' || sorgu.fields === 'name')) {
        if (!tokenDogru(res, token)) return
        if (m[1] === '404404404') return hata(res, 400, { message: 'Unsupported get request. Object with ID does not exist', type: 'GraphMethodException', code: 100, fbtrace_id: 'sahte' })
        return tamam(res, sorgu.fields === 'username' ? { username: 'recla.app', id: m[1] } : { name: 'Recla', id: m[1] })
      }
      // Business Discovery
      if (req.method === 'GET' && (m = u.pathname.match(/^\/v27\.0\/(\d+)$/)) && (sorgu.fields || '').startsWith('business_discovery')) {
        if (!tokenDogru(res, token)) return
        const ad = (sorgu.fields.match(/username\(([^)]+)\)/) || [])[1]
        if (ad === 'kisisel.hesap') return hata(res, 400, { message: 'Invalid user id', code: 110, error_subcode: 2207013 })
        const simdi = Date.now()
        const tur = (taramaSayaci[ad] = (taramaSayaci[ad] || 0) + 1)
        const onek = ad.replace(/[^a-z]/g, '').slice(0, 6)
        const medya = []
        for (let i = 0; i < 60; i++) {
          const gun = 2 + i * 1.5
          const reels = i % 3 !== 2
          const temel = 20000 + (i * 7919) % 15000
          const hit = [4, 10, 19].includes(i) ? [6.8, 5.2, 4.4][[4, 10, 19].indexOf(i)] : (i === 5 ? 7 : i === 1 ? 6 : 1) // i=5 fotoğraf: hit listesine girmemeli · i=1 3,5 günlük: erken (D6)
          const o = { id: `${onek}-B${i}`, timestamp: new Date(simdi - gun * 86400000).toISOString(), media_type: reels ? 'VIDEO' : 'IMAGE', media_product_type: reels ? 'REELS' : 'FEED', like_count: Math.round(temel * 0.05 * hit), comments_count: Math.round(temel * 0.004 * hit), permalink: `https://www.instagram.com/reel/B${i}/`, caption: (reels ? 'kısa sahne · karakter değişiyor' : 'fotoğraf') + (ariza === 'yansit_basari' ? ` · jeton ${token}` : '') }
          const buyume = i === 4 ? 1 + 0.4 * (tur - 1) : 1 // ikinci taramada B4 yükselir
          if (reels) { o.view_count = Math.round(temel * hit * buyume); o.thumbnail_url = `${adres}/k/B${i}.jpg`; if (i % 4 !== 0) o.media_url = `${adres}/medya/B${i}.mp4` }
          if (i === 7) { delete o.like_count; delete o.view_count } // sahibi gizlemiş
          medya.push(o)
        }
        return tamam(res, { business_discovery: { followers_count: 48200, media_count: 312, media: { data: medya } }, id: m[1] })
      }
      hata(res, 404, { message: `Unknown path components: ${u.pathname}`, code: 2500 })
    })
  })

  return {
    async baslat() { await new Promise(r => sunucu.listen(0, '127.0.0.1', r)); adres = `http://127.0.0.1:${sunucu.address().port}`; return adres },
    durdur: () => new Promise(r => sunucu.close(r)),
    kayit, ariza: t => { ariza = t }, kapsayicilar, videolar, medyalar,
    get adres() { return adres }, get kotaKullanilan() { return kotaKullanilan },
  }
}

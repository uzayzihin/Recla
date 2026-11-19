// Sınama için sahte Supabase (bellekte): 0111 işçi RPC'leri, 0095 onay_iste / onay_tuket, approvals okuması,
// Storage yükleme ve imzalı adres. Gerçek Supabase'e bağlanmaz. Mühür: içeriğin kanonik JSON'unun sha256'sı
// (Postgres jsonb metni anahtarları sıralar; aynı içerik aynı mühür).
import crypto from 'node:crypto'
import http from 'node:http'

const kanonik = v => (Array.isArray(v) ? `[${v.map(kanonik).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${kanonik(v[k])}`).join(',')}}` : JSON.stringify(v))
const muhur = v => crypto.createHash('sha256').update(kanonik(v)).digest('hex')

const AA = '00000000-0000-0000-0000-0000000000aa'
export function sahteSupabase({ anahtar }) {
  const s = { isler: [], parcalar: {}, durumlar: {}, durumYazimi: 0, baglantiYazimlari: [], anahtarlar: {}, anahtarZamanlari: {}, kiracilar: [AA], anahtarOkumalari: [], nabizlar: [], onaylar: [], depo: {}, kayit: [], acik: true, yetkisiz: 0, yuklemeler: {}, yuklemeZamani: {}, kaldirilan: [] }
  const is = id => s.isler.find(x => x.id === id)
  const RPC = {
    icerik_acik_mi: () => s.acik,
    icerik_is_al: ({ p_isci, p_azami = 1, p_tur = null }) => {
      if (!s.acik) return []
      const al = s.isler.filter(x => x.durum === 'open' && (!p_tur || x.tur === p_tur)).slice(0, p_azami)
      for (const x of al) { x.durum = 'calisiyor'; x.isci = p_isci }
      return al.map(x => ({ run_id: x.id, owner_id: x.owner, tur: x.tur, oturum: x.oturum, girdi: x.girdi, istendi_at: x.zaman }))
    },
    icerik_parca_yaz: ({ p_run_id, p_sira, p_veri }) => {
      const x = is(p_run_id)
      if (!x || x.durum !== 'calisiyor') throw Object.assign(new Error('iş çalışmıyor'), { kod: 400 })
      ;(s.parcalar[p_run_id] ||= [])[p_sira] = p_veri
      return true
    },
    icerik_is_bitir: ({ p_run_id, p_durum, p_cikti, p_sebep }) => {
      const x = is(p_run_id)
      if (!x) throw Object.assign(new Error('iş yok'), { kod: 404 })
      if (x.durum !== 'calisiyor') return x.durum
      Object.assign(x, { durum: p_durum, cikti: p_cikti, sebep: p_sebep, bitti: Date.now() })
      return p_durum
    },
    icerik_durum_yaz: ({ p_isci, p_owner_id, p_durum, p_yazim_no }) => {
      if (!p_owner_id) throw Object.assign(new Error('işletme yok'), { kod: 400 })
      const d = s.durumlar[p_owner_id]
      if (d && p_yazim_no < d.yazim_no) return false
      s.durumlar[p_owner_id] = { durum: p_durum, yazim_no: p_yazim_no, isci: p_isci }
      s.durumYazimi++
      s.baglantiYazimlari.push({ owner: p_owner_id, baglanti: p_durum && p_durum.baglanti }) // işçi yeniden başlayınca bağlantı sonucu boşla ezilmesin diye
      return true
    },
    icerik_durum_al: ({ p_owner_id }) => { const d = s.durumlar[p_owner_id]; return d ? [{ durum: d.durum, yazim_no: d.yazim_no }] : [] },
    icerik_anahtar_oku: ({ p_owner_id, p_tur }) => { s.anahtarOkumalari.push(p_owner_id); return (s.anahtarlar[p_owner_id] || {})[p_tur] ?? null },
    icerik_kiracilar: () => s.kiracilar.map(owner_id => ({ owner_id })),
    icerik_yonetici_isletmesi_mi: ({ p_owner_id }) => (s.yoneticiIsletmeleri || []).includes(p_owner_id),
    icerik_nabiz: g => { s.nabizlar.push(g); return null },
    onay_iste: ({ p_owner_id, p_tur, p_ozet, p_icerik, p_sure }) => {
      const id = crypto.randomUUID()
      const o = { id, owner_id: p_owner_id, subject_type: `dis_eylem:${p_tur}`, summary: p_ozet, payload: p_icerik, content_hash: muhur(p_icerik),
        status: 'pending', expires_at: new Date(Date.now() + parseInt(p_sure, 10) * 1000).toISOString(), tuketildi_at: null }
      s.onaylar.push(o)
      return [{ id, content_hash: o.content_hash, expires_at: o.expires_at }]
    },
    onay_tuket: ({ p_id, p_icerik }) => {
      const o = s.onaylar.find(x => x.id === p_id)
      const sebep = !o ? 'bulunamadi' : o.tuketildi_at ? 'zaten_kullanildi' : o.status !== 'approved' ? `onaylanmadi_${o.status}` : muhur(p_icerik) !== o.content_hash ? 'icerik_degisti' : null
      if (sebep) return [{ izin: false, sebep }]
      o.tuketildi_at = new Date().toISOString()
      return [{ izin: true, sebep: 'onaylandi' }]
    },
  }
  const govdeOku = q => new Promise(c => { const p = []; q.on('data', d => p.push(d)); q.on('end', () => c(Buffer.concat(p))) })
  const sunucu = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x')
    const yetkili = q.headers.apikey === anahtar && q.headers.authorization === `Bearer ${anahtar}`
    s.kayit.push({ yontem: q.method, yol: u.pathname, yetkili })
    const yanit = (kod, v) => { r.writeHead(kod, { 'content-type': 'application/json' }); r.end(v === undefined ? '' : JSON.stringify(v)) }
    if (!yetkili) { s.yetkisiz++; return yanit(401, { message: 'yetkisiz' }) }
    try {
      const govde = await govdeOku(q)
      let m
      if (q.method === 'POST' && (m = u.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/))) {
        if (!RPC[m[1]]) return yanit(404, { message: `rpc yok: ${m[1]}` })
        return yanit(200, RPC[m[1]](govde.length ? JSON.parse(govde) : {}) ?? null)
      }
      if (q.method === 'GET' && u.pathname === '/rest/v1/icerik_baglanti') { // kaydın zamanı (aynı anahtar yeniden kaydedilince değişir)
        const owner = (u.searchParams.get('owner_id') || '').replace(/^eq\./, '')
        return yanit(200, Object.entries(s.anahtarZamanlari[owner] || {}).map(([tur, guncellendi_at]) => ({ tur, guncellendi_at })))
      }
      if (q.method === 'GET' && u.pathname === '/rest/v1/approvals') {
        const ids = ((u.searchParams.get('id') || '').match(/^in\.\((.*)\)$/) || [, ''])[1].split(',').filter(Boolean)
        return yanit(200, s.onaylar.filter(o => ids.includes(o.id)).map(({ id, status, tuketildi_at, expires_at }) => ({ id, status, tuketildi_at, expires_at })))
      }
      if (q.method === 'POST' && (m = u.pathname.match(/^\/storage\/v1\/object\/sign\/icerik-video\/(.+)$/))) {
        return yanit(200, { signedURL: `/object/sign/icerik-video/${m[1]}?token=imza-${crypto.randomUUID()}` })
      }
      if (q.method === 'POST' && (m = u.pathname.match(/^\/storage\/v1\/object\/icerik-video\/(.+)$/))) {
        s.depo[decodeURIComponent(m[1])] = govde.length
        return yanit(200, { Key: `icerik-video/${m[1]}` })
      }
      // Ekrandan yüklenen video (0111 icerik-yukleme): işçi indirir, sonra kovadan kaldırır (storage-js remove: DELETE + prefixes)
      if (q.method === 'GET' && (m = u.pathname.match(/^\/storage\/v1\/object\/icerik-yukleme\/(.+)$/))) {
        const v = s.yuklemeler[decodeURIComponent(m[1])]
        if (!v) return yanit(400, { statusCode: '404', error: 'not_found', message: 'Object not found' })
        r.writeHead(200, { 'content-type': 'video/mp4', 'content-length': v.length }); return r.end(v)
      }
      if (q.method === 'POST' && u.pathname === '/storage/v1/object/list/icerik-yukleme') { // storage-js list: klasör satırının id'si null
        const { prefix = '' } = govde.length ? JSON.parse(govde) : {}
        const adlar = Object.keys(s.yuklemeler)
        if (!prefix) return yanit(200, [...new Set(adlar.map(n => n.split('/')[0]))].map(name => ({ name, id: null })))
        return yanit(200, adlar.filter(n => n.startsWith(prefix)).map(n => ({ name: n.slice(prefix.length), id: `nesne-${n}`, created_at: s.yuklemeZamani[n] || new Date().toISOString() })))
      }
      if (q.method === 'DELETE' && u.pathname === '/storage/v1/object/icerik-yukleme') {
        const { prefixes = [] } = govde.length ? JSON.parse(govde) : {}
        for (const n of prefixes) { if (s.yuklemeler[n]) { delete s.yuklemeler[n]; s.kaldirilan.push(n) } }
        return yanit(200, prefixes.map(name => ({ name })))
      }
      return yanit(404, { message: 'yok' })
    } catch (e) { return yanit(e.kod || 500, { message: e.message }) }
  })
  return {
    s,
    baslat: () => new Promise(c => sunucu.listen(0, '127.0.0.1', () => c(`http://127.0.0.1:${sunucu.address().port}`))),
    kapat: () => new Promise(c => { sunucu.closeAllConnections(); sunucu.close(c) }),
    ekle: (tur, girdi, oturum = null, owner = AA) => { const id = crypto.randomUUID(); s.isler.push({ id, owner, tur, oturum, girdi, durum: 'open', zaman: new Date().toISOString() }); return id },
    karar: (id, status) => { const o = s.onaylar.find(x => x.id === id); o.status = status },
    is,
  }
}

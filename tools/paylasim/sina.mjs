// Köprülerin uçtan uca sınaması: sahte Meta sunucusu + gerçek MCP sunucuları (alt süreç, stdio) + sahte video (ffmpeg) + sahte Higgsfield CLI.
// Koşu: node kopru/sina.mjs   → kopru/rapor/sina-<zaman>/ altına rapor.json, günlük ve veriler.
// Kredi harcamaz (HIGGSFIELD_KIP=sahte; CLI kipi yalnız sahte-higgsfield.mjs ile); Meta'ya istek gitmez (META_TABAN yerel sahte sunucu); ağa çıkmaz.
// Denetim bulguları (K01-K13) ve prototip 3.2 ayrışmaları (KOPRU_FARK D1, D2, D3, D6, D7, B-D6) sınamanın adında; iki süreçli sınamalar aynı veri klasörünü paylaşan iki CLI kipli sunucuyla (A, B) koşar.
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import http from 'node:http'
import { KAYNAK, KOK, PROTOTIP, TOHUM, durumIslem, durumOku, durumYaz, gizliEkle, gunluk, maskele, ortanca } from './ortak.mjs'
import { sahteIcgoru, sahteMeta } from './sahte-meta.mjs'
import { TAVAN_VARSAYILAN, higgsfield } from './higgsfield.mjs'
import { metaIstemci } from './meta.mjs'
import { FFMPEG, bilgi, reelsUygun, sahteVideo } from './video.mjs'
import { jpegBaslik, pngBaslik, pngYap, webpBaslik } from './sahte-gorsel.mjs'

const TOKEN = 'sahte-jeton-0123456789'
const zaman = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const KOSU = path.join(KOK, 'rapor', `sina-${zaman}`)
const VERI_D = path.join(KOSU, 'veri')
fs.mkdirSync(VERI_D, { recursive: true })
process.env.PAYLASIM_VERI = VERI_D // bu süreçteki doğrudan çağrıların günlüğü de koşu klasörüne düşer
const KUNDUZ = path.join(KAYNAK, 'recla-kunduz-isaret.png')
const IG_RECLA = '17841400000000001', IG_PCS = '17841400000000002'

const sonuclar = []
async function sina(ad, fn) {
  const t0 = Date.now()
  try { const not = await fn(); sonuclar.push({ ad, sonuc: 'GECTI', sure_ms: Date.now() - t0, not: not || '' }) }
  catch (e) { sonuclar.push({ ad, sonuc: 'KALDI', sure_ms: Date.now() - t0, not: String(e && e.message || e) }) }
}
function esit(a, b, ileti) { if (a !== b) throw new Error(`${ileti}: beklenen ${JSON.stringify(b)}, gelen ${JSON.stringify(a)}`) }
function dogru(k, ileti) { if (!k) throw new Error(ileti) }
const bir = x => Math.round(x * 10) / 10
// JPEG SOF işaretinden genişlik ve yükseklik
function jpegBoyut(b64) {
  const b = Buffer.from(b64, 'base64')
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xFF) { i++; continue }
    const m = b[i + 1]
    if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { boy: b.readUInt16BE(i + 5), en: b.readUInt16BE(i + 7) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  return null
}

// ---- MCP istemcisi ----
const YANITLAR = [] // bütün sunuculardan gelen her JSON-RPC satırı: jeton taraması bunlara da bakar (K09)
const SUNUCULAR = []
function mcpBaslat(env) {
  const c = spawn(process.execPath, [path.join(KOK, 'mcp-sunucu.mjs')], { env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'] })
  let tampon = '', no = 0, stderr = ''
  const bekleyen = new Map()
  const cikis = new Promise(r => c.on('exit', (kod, sinyal) => {
    for (const [, b] of bekleyen) { clearTimeout(b.t); b.coz({ error: { code: -1, message: `sunucu kapandı (${kod ?? sinyal})` } }) }
    bekleyen.clear()
    r({ kod, sinyal })
  }))
  c.stdout.on('data', d => {
    tampon += d
    let i
    while ((i = tampon.indexOf('\n')) >= 0) {
      const satir = tampon.slice(0, i); tampon = tampon.slice(i + 1)
      if (!satir.trim()) continue
      YANITLAR.push(satir)
      const m = JSON.parse(satir)
      if (m.id != null && bekleyen.has(m.id)) { const b = bekleyen.get(m.id); clearTimeout(b.t); bekleyen.delete(m.id); b.coz(m) }
    }
  })
  c.stderr.on('data', d => { stderr += d })
  c.stdin.on('error', () => {})
  const istek = (method, params) => new Promise((coz, red) => {
    const id = ++no
    const t = setTimeout(() => { bekleyen.delete(id); red(new Error(`zaman aşımı: ${method}`)) }, 120000)
    bekleyen.set(id, { coz, t })
    c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
  })
  const bildir = (method, params) => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n')
  const ham = satir => new Promise((coz, red) => {
    const t = setTimeout(() => red(new Error('zaman aşımı: ham')), 10000)
    const dinle = d => { const s = String(d); if (s.includes('"error"')) { c.stdout.off('data', dinle); clearTimeout(t); coz(JSON.parse(s.trim().split('\n').find(x => x.includes('"error"')))) } }
    c.stdout.on('data', dinle)
    c.stdin.write(satir + '\n')
  })
  const arac = async (name, args = {}) => {
    const m = await istek('tools/call', { name, arguments: args })
    if (m.error) throw new Error(`JSON-RPC hata: ${JSON.stringify(m.error)}`)
    const r = m.result
    const metin = (r.content.find(x => x.type === 'text') || {}).text || ''
    let veri = null; try { veri = JSON.parse(metin) } catch {}
    return { hata: !!r.isError, veri, metin, icerik: r.content, yapisal: r.structuredContent }
  }
  const ac = async () => { await istek('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'sina', version: '1' } }); bildir('notifications/initialized') }
  const s = { c, istek, bildir, arac, ham, ac, cikis, kapat: () => { c.stdin.end() }, get stderr() { return stderr } }
  SUNUCULAR.push(s)
  return s
}
const bekleKosul = async (fn, ms = 5000, aralik = 10) => { const son = Date.now() + ms; while (Date.now() < son) { if (await fn()) return true; await new Promise(r => setTimeout(r, aralik)) } return false }
const durumDosyasi = dz => JSON.parse(fs.readFileSync(path.join(dz, 'durum.json'), 'utf8'))
const ogeBul = (dz, kim) => durumDosyasi(dz).kuyruk.find(o => o.kimlik === kim)

const MEDYA = await sahteVideo({ cikti: path.join(KOSU, 'kaynak-medya.mp4'), sure: 6, zemin: '0x203040' })
const meta = sahteMeta({ beklenenToken: TOKEN, medyaDosyasi: MEDYA })
const adres = await meta.baslat()
const ORTAM = { PAYLASIM_TOKEN: TOKEN, META_TABAN: adres, META_RUPLOAD: adres, META_SORGU_ARALIGI: '50', META_SORGU_SINIRI: '5000', PAYLASIM_SINAMA: '1' }
// Ana sunucu sahte kipte çok video üretir: gün tavanı yüksek (tavanın kendisi ayrı sınamada).
const mcp = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: VERI_D, HIGGSFIELD_KIP: 'sahte', HIGGSFIELD_GUN_TAVANI: '1000000' })

// sahte Meta kaydından süzgeçler
const igKapsayicilar = igId => meta.kayit.filter(x => x.yontem === 'POST' && x.yol === `/v27.0/${igId}/media`)
const igYayinlar = () => meta.kayit.filter(x => x.yol.endsWith('/media_publish'))
const fbBitisler = () => meta.kayit.filter(x => x.yol.endsWith('/video_reels') && x.form.upload_phase === 'finish')
const deneme = x => (x.form.trial_params ? JSON.parse(x.form.trial_params).graduation_strategy : null)
async function otomatikte(hesap, fn) { // hesabı geçici otomatik kipe alır, sonunda geri koyar
  const k = await mcp.arac('paylasim_kipi', { hesap, onay_iste: false })
  if (k.hata) throw new Error(k.metin)
  try { return await fn() } finally { await mcp.arac('paylasim_kipi', { hesap, onay_iste: true }) }
}

let araclar = []
await sina('MCP el sıkışması ve araç listesi', async () => {
  const i = await mcp.istek('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'sina', version: '1' } })
  esit(i.result.protocolVersion, '2025-06-18', 'protokol sürümü')
  esit(i.result.serverInfo.name, 'recla-paylasim', 'sunucu adı')
  mcp.bildir('notifications/initialized')
  const l = await mcp.istek('tools/list', {})
  araclar = l.result.tools
  dogru(araclar.length >= 22, `araç sayısı ${araclar.length}`)
  for (const ad of ['paylas', 'onayla', 'paylasim_kipi', 'uretimi_yeniden_gonder']) {
    const t = araclar.find(x => x.name === ad)
    dogru(t && t._meta && t._meta['anthropic/requiresUserInteraction'] === true, `${ad} insan onayı işareti taşımıyor`)
  }
  dogru(araclar.every(t => t.inputSchema && t.inputSchema.type === 'object'), 'giriş şeması eksik')
  const vu = araclar.find(x => x.name === 'video_uret').inputSchema.properties
  dogru(vu.deneme && vu.deneme_acilis && vu.kapak_ms, 'video_uret yeni alanları (deneme, kapak_ms) yok')
  dogru(!('taslak' in vu), 'video_uret şemasında taslak var (K9-D1: şemadan çıktı)')
  return `${araclar.length} araç; paylas, onayla, paylasim_kipi, uretimi_yeniden_gonder insan onaylı`
})

await sina('Bilinmeyen yöntem ve araç doğru hata döner', async () => {
  const m = await mcp.istek('yok/boyle', {})
  esit(m.error && m.error.code, -32601, 'bilinmeyen yöntem kodu')
  const r = await mcp.arac('olmayan_arac')
  dogru(r.hata, 'bilinmeyen araç isError değil')
  const p = await mcp.ham('{bozuk json')
  esit(p.error.code, -32700, 'bozuk JSON kodu')
})

await sina('Hesapları ve tarzları listeler', async () => {
  const h = await mcp.arac('hesaplari_listele')
  dogru(!h.hata && h.veri.length === 2, 'iki hesap beklenirdi')
  esit(h.veri.find(x => x.hesap === '@recla.app').kip, 'onay ister', '@recla.app kipi')
  const t = await mcp.arac('tarzlari_listele', { hesap: '@pcssoft' })
  esit(t.veri.length, 2, '@pcssoft tarz sayısı')
})

await sina('Başka hesabı resmî yoldan inceler, hitleri izlenmeye göre sıralar', async () => {
  const r = await mcp.arac('hesabi_incele', { hesap: '@recla.app', kullanici: '@ornek.hesap' })
  dogru(!r.hata, r.metin)
  const v = r.veri
  dogru(v.ortanca_izlenme > 0, 'ortanca izlenme yok')
  dogru(v.hitler.length >= 3, `hit sayısı ${v.hitler.length}`)
  dogru(v.hitler[0].kat >= 5 && v.hitler[0].sinif === 'guclu_hit', `en üst hit ${v.hitler[0].kat}`)
  dogru(v.hitler.every(h => h.olcu === 'izlenme'), 'ölçü izlenme değil')
  dogru(v.izlenmesiz >= 1, 'gizlenmiş izlenme 0 sayılmış olabilir')
  dogru(!v.hitler.some(h => h.kimlik === 'B5'), 'fotoğraf hit listesine girdi')
  dogru(!v.hitler.some(h => Date.now() - Date.parse(h.zaman) < 7 * 86400000), '7 günden yeni medya puanlandı')
  const istek = meta.kayit.find(k => k.yol.endsWith(`/${IG_RECLA}`) && k.sorgu.fields)
  dogru(istek && istek.sorgu.fields.includes('view_count'), 'view_count istenmedi')
  return `ortanca ${v.ortanca_izlenme}, en üst ${v.hitler[0].kat} kat, ${v.hitler.length} hit`
})

await sina('K13 · İncelemenin ham verisi diske yazılmaz (yalnız yanıtta döner)', async () => {
  dogru(!fs.existsSync(path.join(VERI_D, 'incelemeler')), 'incelemeler/ klasörü yazıldı')
  const kalan = []
  const gez = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, f.name); if (f.isDirectory()) gez(y); else if (fs.readFileSync(y).includes('karakter değişiyor')) kalan.push(path.relative(VERI_D, y)) } }
  gez(VERI_D)
  esit(kalan.join(', '), '', 'incelenen hesabın açıklama metni diskte')
  return 'incelemeler/ yok; açıklama metni hiçbir dosyada yok'
})

await sina('Kişisel (profesyonel olmayan) hesapta anlaşılır hata', async () => {
  const r = await mcp.arac('hesabi_incele', { hesap: '@recla.app', kullanici: 'kisisel.hesap' })
  dogru(r.hata && /Meta/.test(r.veri.ileti), r.metin)
})

await sina('Tarz ekler; aynı adı iki kez eklemez', async () => {
  const r = await mcp.arac('tarz_ekle', { hesap: '@recla.app', ad: 'Kunduz mutfakta', not: 'Mutfakta kısa bir sahne, 8 sn.', sure: 8 })
  dogru(!r.hata, r.metin)
  const r2 = await mcp.arac('tarz_ekle', { hesap: '@recla.app', ad: 'kunduz MUTFAKTA' })
  dogru(r2.hata, 'yinelenen tarz kabul edildi')
})

await sina('Takvim kuralı: Instagram\'da 3. video ve 6 saatten yakın saat reddedilir', async () => {
  const r = await mcp.arac('saat_ekle', { hesap: '@recla.app', saat: '09:00', tarzlar: ['Ürün tanıtımı'], yerler: ['instagram'] })
  dogru(r.hata && r.veri.hata === 'KURAL', `beklenen KURAL, gelen ${r.metin}`)
  const r2 = await mcp.arac('saat_ekle', { hesap: '@pcssoft', saat: '15:00', tarzlar: ['Ekip arkası'], yerler: ['instagram'] })
  dogru(r2.hata && /6 saat/.test(r2.veri.ileti), `beklenen 6 saat kuralı, gelen ${r2.metin}`)
  const r3 = await mcp.arac('saat_ekle', { hesap: '@pcssoft', saat: '19:00', tarzlar: ['Ekip arkası', 'Ürün tanıtımı'], secim: 'recla_secsin', yerler: ['instagram'] })
  dogru(!r3.hata, r3.metin)
  const r4 = await mcp.arac('saat_ekle', { hesap: '@pcssoft', saat: '21:00', tarzlar: ['Ekip arkası'], yerler: ['facebook'] })
  dogru(r4.hata && /bağlı değil/.test(r4.veri.ileti), 'bağlı olmayan platform kabul edildi')
})

// ---- Üretim: taslak → onay → kesinleştir → paylaş ----
let neon = null
await sina('Video üretir (iç taslak işlevi, yalnız sınamada; şemada yok, K9-D1): onay isteyen hesapta 480p taslak, krediler ayrı, taslak paylaşılamaz', async () => {
  const r = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', altyazi: 'Gece yarısı ilk ödeme bildirimi düştü. #recla', taslak: true })
  dogru(!r.hata, r.metin)
  neon = r.veri
  esit(neon.durum, 'onay_bekliyor', 'durum')
  esit(neon.cozunurluk, '480x854', 'taslak çözünürlüğü')
  dogru(/Son 3 kare kapak karesidir/.test(neon.istem), 'üretim isteminde son karelerin kapak karesi yok (K07)')
  dogru(neon.taslak && neon.taslak.kimlik && neon.taslak.gecerlilik && !neon.taslak.kesinlesti, `taslak kaydı ${JSON.stringify(neon.taslak)}`)
  const gun = (Date.parse(neon.taslak.gecerlilik) - Date.now()) / 86400000
  dogru(gun > 6.9 && gun <= 7, `taslak geçerliliği ${gun.toFixed(2)} gün`)
  esit(neon.kredi.taslak, 24, 'taslak kredisi (8 sn × 3)')
  esit(neon.kredi.son, null, 'son hâl kredisi onaydan önce')
  esit(neon.kredi.son_tahmini, 128, 'son hâl tahmini (8 sn × 16)')
  esit(neon.kredi.toplam, 24, 'toplam kredi')
  const b = await bilgi(neon.dosya)
  dogru(Math.abs(b.sure - 8) < 0.2 && b.en === 480 && b.boy === 854 && b.vkodek === 'h264' && b.akodek === 'aac', `video bilgisi ${JSON.stringify(b)}`)
  const u = reelsUygun(b, { platformlar: neon.yerler })
  dogru(!u.uygun && u.sorunlar.some(s => /540x960/.test(s)), `taslak Reels'e uygun sayıldı: ${u.sorunlar.join('; ')}`)
  const q = await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })
  const satir = q.veri.bekleyen.find(x => x.kimlik === neon.kimlik)
  dogru(satir && satir.taslak === true && satir.kredi.son_tahmini === 128 && satir.cozunurluk === '480x854', `kuyruk satırı ${JSON.stringify(satir)}`)
  return `taslak ${b.en}x${b.boy}, ${b.sure} sn · kredi taslak ${neon.kredi.taslak}, son hâl tahmini ${neon.kredi.son_tahmini}`
})

await sina('Claude için videodan kare çıkarır (görsel içerik döner)', async () => {
  const r = await mcp.arac('kare_cikar', { kuyruk_kimligi: neon.kimlik, adet: 4 })
  dogru(!r.hata, r.metin)
  const g = r.icerik.filter(x => x.type === 'image')
  esit(g.length, 4, 'kare sayısı')
  dogru(g.every(x => x.mimeType === 'image/jpeg' && x.data.length > 1000), 'kare verisi boş')
})

await sina('Onay isteyen hesapta onaysız video paylaşılmaz', async () => {
  const once = meta.kayit.length
  const r = await mcp.arac('paylas', { kuyruk_kimligi: neon.kimlik })
  dogru(r.hata && r.veri.hata === 'ONAY_YOK', r.metin)
  esit(meta.kayit.length, once, 'onaysızken Meta\'ya istek gitti')
})

let neonSon = null
await sina('Onaylayınca taslak 1080p\'ye kesinleşir; Instagram ve Facebook\'a yapay zekâ etiketi, kapak ve deneme parametresiyle gider', async () => {
  const o = await mcp.arac('onayla', { kuyruk_kimligi: neon.kimlik })
  dogru(!o.hata, o.metin)
  neonSon = o.veri
  esit(o.veri.cozunurluk, '1080x1920', 'kesinleşen çözünürlük')
  esit(o.veri.kredi.taslak, 24, 'taslak kredisi')
  esit(o.veri.kredi.son, 128, 'son hâl kredisi (8 sn × 16)')
  esit(o.veri.kredi.toplam, 152, 'toplam kredi (taslak + son hâl)')
  dogru(o.veri.kesinlestirme && o.veri.dosya !== neon.dosya && fs.existsSync(o.veri.dosya), 'son hâl dosyası yok')
  const b = await bilgi(o.veri.dosya)
  dogru(b.en === 1080 && b.boy === 1920 && Math.abs(b.sure - 8) < 0.2, `son hâl ${JSON.stringify(b)}`)
  dogru(reelsUygun(b, { platformlar: neon.yerler }).uygun, 'son hâl Reels\'e uygun değil')
  const r = await mcp.arac('paylas', { kuyruk_kimligi: neon.kimlik })
  dogru(!r.hata, r.metin)
  esit(r.veri.durum, 'paylasildi', 'durum')
  const k = meta.kayit
  const kaps = igKapsayicilar(IG_RECLA)[0]
  esit(kaps.form.is_ai_generated, 'true', 'IG yapay zekâ etiketi')
  esit(kaps.form.media_type, 'REELS', 'media_type')
  const kapak = Number(kaps.form.thumb_offset)
  const kare = 1000 / (b.fps || 30) // kare düzeyinde: son 3 karenin içinde (denetim K07)
  dogru(kapak > b.sure * 1000 - 3 * kare && kapak < b.sure * 1000, `thumb_offset ${kaps.form.thumb_offset} son 3 karede değil (süre ${b.sure} sn, ${b.fps} fps)`)
  esit(deneme(kaps), 'SS_PERFORMANCE', 'deneme Reels (yeni tarzın 1. videosu)')
  const ykl = k.find(x => x.yol.startsWith('/ig-api-upload/'))
  const boyut = fs.statSync(o.veri.dosya).size
  esit(ykl.bayt, boyut, 'IG\'ye 1080p son hâl yüklendi')
  esit(ykl.baslik.file_size, String(boyut), 'file_size başlığı')
  dogru(k.some(x => x.yol.endsWith('/media_publish')), 'media_publish çağrılmadı')
  const bitir = fbBitisler()[0]
  esit(bitir.form.is_ai_generated, 'true', 'FB yapay zekâ etiketi')
  esit(bitir.form.video_state, 'PUBLISHED', 'FB video_state')
  esit(bitir.form.scheduled_publish_time, undefined, 'saatsiz videoda FB zamanı')
  const fby = k.find(x => x.yol.startsWith('/video-upload/'))
  esit(fby.bayt, boyut, 'FB yüklenen bayt')
  return `IG ${r.veri.sonuc.instagram.medya} (thumb_offset ${kapak}, deneme SS_PERFORMANCE) · FB ${r.veri.sonuc.facebook.gonderi}`
})

await sina('Aynı video ikinci kez paylaşılmaz', async () => {
  const once = meta.kayit.length
  const r = await mcp.arac('paylas', { kuyruk_kimligi: neon.kimlik })
  dogru(!r.hata && r.veri.zaten === true, r.metin)
  esit(meta.kayit.length, once, 'yinelenen yayın isteği')
})

async function onayliVideo(tarz, yerler) {
  const r = await mcp.arac('video_uret', { hesap: '@recla.app', tarz, ...(yerler ? { yerler } : {}) })
  const o = await mcp.arac('onayla', { kuyruk_kimligi: r.veri.kimlik })
  if (o.hata) throw new Error(o.metin)
  return r.veri
}

await sina('Süresi dolmuş jeton: anlaşılır hata, video kuyrukta kalır', async () => {
  const v = await onayliVideo('Kunduz günlüğü')
  meta.ariza('token')
  const r = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  meta.ariza(null)
  dogru(r.hata && r.veri.hata === 'META_JETON' && /yeniden bağla/.test(r.veri.ileti), r.metin)
  const q = await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })
  dogru(q.veri.zamanlanan.some(x => x.kimlik === v.kimlik && x.durum === 'onaylandi'), 'video kuyruktan düştü')
  const r2 = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  dogru(!r2.hata && r2.veri.durum === 'paylasildi', `yeniden deneme: ${r2.metin}`)
})

await sina('Yayın sınırı doluyken yükleme yapılmaz', async () => {
  const v = await onayliVideo('Kunduz günlüğü', ['instagram'])
  meta.ariza('kota')
  const once = meta.kayit.filter(x => x.yol.startsWith('/ig-api-upload/')).length
  const r = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  meta.ariza(null)
  dogru(r.hata && /sınır/.test(r.veri.ileti), r.metin)
  esit(meta.kayit.filter(x => x.yol.startsWith('/ig-api-upload/')).length, once, 'sınır doluyken yükleme yapıldı')
})

await sina('Instagram videoyu işleyemezse yayın çağrılmaz', async () => {
  const v = await onayliVideo('Ürün tanıtımı', ['instagram'])
  meta.ariza('kapsayici_hata')
  const yayinOnce = igYayinlar().length
  const r = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  meta.ariza(null)
  dogru(r.hata && r.veri.hata === 'META_ISLEME', r.metin)
  esit(igYayinlar().length, yayinOnce, 'hatalı kapsayıcı yayınlandı')
})

await sina('Bir platform düşerse öbürü tekrar gönderilmez (kısmi başarı)', async () => {
  const v = await onayliVideo('Neon gece')
  const ig0 = igYayinlar().length, fb0 = fbBitisler().length
  meta.ariza('fb_yukleme')
  const r = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  meta.ariza(null)
  dogru(!r.hata && r.veri.durum === 'kismen' && r.veri.sonuc.instagram && !r.veri.sonuc.facebook, `ilk deneme: ${r.metin}`)
  esit(igYayinlar().length, ig0 + 1, 'IG yayın sayısı (ilk deneme)')
  const r2 = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  dogru(!r2.hata && r2.veri.durum === 'paylasildi', `ikinci deneme: ${r2.metin}`)
  esit(igYayinlar().length, ig0 + 1, 'IG ikinci kez yayınlandı')
  esit(fbBitisler().length, fb0 + 1, 'FB bitiş sayısı')
  return 'ilk deneme: IG tamam, FB hata → kısmen; ikinci deneme yalnız FB'
})

await sina('Taslak → onay → kesinleştir → zamanla: Facebook Meta\'da SCHEDULED; Instagram saatinde yerel takvimle gider', async () => {
  const yarin = new Date(); yarin.setDate(yarin.getDate() + 1); yarin.setHours(3, 0, 0, 0) // takvim saatlerinden uzak bir an
  const saat = yarin.toISOString()
  const r = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Yüz değiştirme', yerler: ['instagram', 'facebook'], saat, altyazi: 'Zamanlı paylaşım', taslak: true, zorla: true }) // zorla: @recla.app takviminde her gün 2 Instagram saati var (12:00, 19:30); bu sınama Instagram kuralını sınamıyor
  dogru(!r.hata && r.veri.taslak, r.metin)
  const fb0 = fbBitisler().length, ig0 = igKapsayicilar(IG_RECLA).length
  const o = await mcp.arac('onayla', { kuyruk_kimligi: r.veri.kimlik })
  dogru(!o.hata, o.metin)
  esit(o.veri.cozunurluk, '1080x1920', 'kesinleşen çözünürlük')
  dogru(/SCHEDULED/.test(o.veri.zamanlama.facebook || '') && /yerel takvim/.test(o.veri.zamanlama.instagram || ''), `zamanlama: ${JSON.stringify(o.veri.zamanlama)}`)
  esit(fbBitisler().length, fb0 + 1, 'FB bitiş sayısı')
  const son = fbBitisler()[fb0]
  esit(son.form.video_state, 'SCHEDULED', 'video_state')
  esit(son.form.scheduled_publish_time, String(Math.floor(Date.parse(saat) / 1000)), 'scheduled_publish_time (unix sn)')
  esit(son.form.is_ai_generated, 'true', 'FB yapay zekâ etiketi')
  esit(meta.kayit.filter(x => x.yol.startsWith('/video-upload/')).pop().bayt, fs.statSync(o.veri.dosya).size, 'FB\'ye 1080p son hâl yüklendi')
  esit(igKapsayicilar(IG_RECLA).length, ig0, 'Instagram saatinden önce gönderildi')
  const q = await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })
  dogru(q.veri.zamanlanan.some(x => x.kimlik === r.veri.kimlik && x.facebook_meta_zamanli && x.durum === 'onaylandi'), 'kuyrukta Meta zamanlı görünmüyor')
  const t = await mcp.arac('takvimi_isle', { simdi: new Date(Date.parse(saat) + 60000).toISOString() })
  const p = t.veri.olaylar.find(x => x.kimlik === r.veri.kimlik)
  dogru(p && p.olay === 'paylasildi' && p.durum === 'paylasildi', `saatinde paylaşım: ${JSON.stringify(t.veri.olaylar)}`)
  esit(igKapsayicilar(IG_RECLA).length, ig0 + 1, 'Instagram saatinde bir kez gitmedi')
  esit(fbBitisler().length, fb0 + 1, 'Facebook ikinci kez gönderildi')
  return `FB SCHEDULED scheduled_publish_time=${son.form.scheduled_publish_time} · IG saatinde yerelden`
})

// ---- K01: ret ve revize Meta'daki Facebook zamanlamasını kaldırır ----
const yarinSaat = sa => { const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(sa, 0, 0, 0); return t.toISOString() } // takvim saatlerinden uzak
async function fbZamanliVideo(sa) {
  const saat = yarinSaat(sa)
  const r = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Yüz değiştirme', yerler: ['instagram', 'facebook'], saat, zorla: true }) // zorla: @recla.app takviminde her gün 2 Instagram saati var (12:00, 19:30); bu sınama Instagram kuralını sınamıyor
  if (r.hata) throw new Error(r.metin)
  const fb0 = fbBitisler().length
  const o = await mcp.arac('onayla', { kuyruk_kimligi: r.veri.kimlik })
  if (o.hata || !/SCHEDULED/.test(o.veri.zamanlama.facebook || '') || fbBitisler().length !== fb0 + 1) throw new Error(`zamanlanmadı: ${o.metin}`)
  const vid = fbBitisler().pop().form.video_id
  esit(meta.videolar.get(vid).durum, 'SCHEDULED', 'Meta\'da zamanlı')
  return { kim: r.veri.kimlik, vid, saat }
}

await sina('K01 · Ret: Meta\'da zamanlanmış Facebook videosu Meta\'dan kaldırılır (DELETE /{video-id}); SCHEDULED kalmaz, saatinde hiçbir yerde paylaşılmaz', async () => {
  const { kim, vid, saat } = await fbZamanliVideo(4)
  const red = await mcp.arac('reddet', { kuyruk_kimligi: kim, neden: 'sınama: ret' })
  dogru(!red.hata && red.veri.durum === 'reddedildi' && red.veri.facebook_kaldirildi === vid && /kaldırıldı/.test(red.veri.not), red.metin)
  esit(meta.kayit.filter(x => x.yontem === 'DELETE' && x.yol === `/v27.0/${vid}`).length, 1, 'DELETE isteği')
  esit(meta.videolar.get(vid).durum, 'SILINDI', 'Meta\'daki video')
  const q = await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })
  const satir = q.veri.sonuclanan.find(x => x.kimlik === kim)
  dogru(satir && satir.durum === 'reddedildi' && satir.facebook_meta_zamanli === false && satir.kaldirilanlar && satir.kaldirilanlar[0].video === vid, `kuyruk satırı ${JSON.stringify(satir)}`)
  const ig0 = igKapsayicilar(IG_RECLA).length, fb0 = fbBitisler().length
  const t = await mcp.arac('takvimi_isle', { simdi: new Date(Date.parse(saat) + 60000).toISOString() })
  dogru(!t.hata && !t.veri.olaylar.some(x => x.kimlik === kim), `reddedilen video takvimde işlendi: ${JSON.stringify(t.veri.olaylar)}`)
  esit(igKapsayicilar(IG_RECLA).length, ig0, 'reddedilen video Instagram\'a gönderildi')
  esit(fbBitisler().length, fb0, 'reddedilen video Facebook\'a gönderildi')
  return `FB ${vid} SCHEDULED → reddet → DELETE /v27.0/${vid} → SILINDI; saatinde paylaşım yok`
})

await sina('K01 · Revize: zamanlı Facebook videosu revizeye düşünce Meta\'dan kaldırılır; yeniden onayda yeniden zamanlanır', async () => {
  const { kim, vid } = await fbZamanliVideo(5)
  const rv = await mcp.arac('revize_iste', { kuyruk_kimligi: kim, ne_degissin: 'Kanca daha hızlı olsun' })
  dogru(!rv.hata && rv.veri.durum === 'revize' && rv.veri.facebook_kaldirildi === vid, rv.metin)
  esit(meta.videolar.get(vid).durum, 'SILINDI', 'revizede Meta\'daki video')
  const fb0 = fbBitisler().length
  const o = await mcp.arac('onayla', { kuyruk_kimligi: kim })
  dogru(!o.hata && /SCHEDULED/.test(o.veri.zamanlama.facebook || '') && fbBitisler().length === fb0 + 1, `yeniden onay: ${o.metin}`)
  const vid2 = fbBitisler().pop().form.video_id
  dogru(vid2 !== vid && meta.videolar.get(vid2).durum === 'SCHEDULED', `yeni zamanlama ${vid2}`)
  const red = await mcp.arac('reddet', { kuyruk_kimligi: kim, neden: 'sınama: temizlik' })
  dogru(!red.hata && red.veri.facebook_kaldirildi === vid2 && meta.videolar.get(vid2).durum === 'SILINDI', red.metin)
  return `revize → ${vid} kaldırıldı · yeniden onay → ${vid2} SCHEDULED · ret → kaldırıldı`
})

await sina('K01 · Meta\'daki zamanlama kaldırılamazsa ret tamamlanmaz: durum değişmez, yanıt açıkça yazar; yeniden denemede tamamlanır', async () => {
  const { kim, vid } = await fbZamanliVideo(6)
  meta.ariza('silme_hata')
  const red = await mcp.arac('reddet', { kuyruk_kimligi: kim, neden: 'sınama: kaldırma düşer' })
  meta.ariza(null)
  dogru(red.hata && red.veri.hata === 'META_KALDIRMA' && /Ret tamamlanmadı/.test(red.veri.ileti) && red.veri.video === vid, red.metin)
  esit(meta.videolar.get(vid).durum, 'SCHEDULED', 'Meta\'daki video')
  const q = await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })
  const satir = q.veri.zamanlanan.find(x => x.kimlik === kim)
  dogru(satir && satir.durum === 'onaylandi' && satir.facebook_meta_zamanli === true && satir.kaldirma_hatasi, `kuyruk satırı ${JSON.stringify(satir)}`)
  const red2 = await mcp.arac('reddet', { kuyruk_kimligi: kim, neden: 'sınama: yeniden' })
  dogru(!red2.hata && red2.veri.durum === 'reddedildi' && meta.videolar.get(vid).durum === 'SILINDI', red2.metin)
  return 'kaldırma 500 → META_KALDIRMA, durum onaylandi, Meta SCHEDULED · yeniden → reddedildi, SILINDI'
})

await sina('Facebook zamanlaması 10 dakikadan yakınsa Meta\'ya istek gitmeden reddedilir', async () => {
  const m = metaIstemci({ taban: adres, rupload: adres })
  const once = meta.kayit.length
  let h = null
  try { await m.fbReels({ sayfaId: '100000000000001', sayfaToken: TOKEN, dosya: neonSon.dosya, zaman: new Date(Date.now() + 5 * 60000).toISOString() }) } catch (e) { h = e }
  dogru(h && h.kod === 'GIRDI' && /10 dakika/.test(h.message), `gelen: ${h && h.kod} ${h && h.message}`)
  esit(meta.kayit.length, once, 'Meta\'ya istek gitti')
})

await sina('Otomatik hesapta video doğrudan 1080p üretilir (taslak yok)', () => otomatikte('@pcssoft', async () => {
  const r = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', taslak: true })
  dogru(!r.hata, r.metin)
  esit(r.veri.durum, 'zamanlandi', 'durum')
  esit(r.veri.taslak, null, 'otomatik hesapta taslak')
  esit(r.veri.cozunurluk, '1080x1920', 'çözünürlük')
  esit(r.veri.kredi.taslak, null, 'taslak kredisi')
  esit(r.veri.kredi.son, 160, 'son hâl kredisi (10 sn × 16)')
  const b = await bilgi(r.veri.dosya)
  dogru(b.en === 1080 && b.boy === 1920 && reelsUygun(b).uygun, `video ${JSON.stringify(b)}`)
  return `1080x1920 doğrudan, ${r.veri.kredi.son} kredi`
}))

await sina('K12 · Hesabın bağlı olmadığı platforma video üretilmez (yalnız Instagram\'a bağlı hesapta Facebook)', async () => {
  const mp4 = () => fs.readdirSync(path.join(VERI_D, 'uretim')).filter(f => f.endsWith('.mp4')).length
  const u0 = mp4(), k0 = durumOku().kuyruk.length
  const r = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', yerler: ['facebook'] })
  dogru(r.hata && r.veri.hata === 'GIRDI' && /bağlı değil: facebook/.test(r.veri.ileti), r.metin)
  esit(mp4(), u0, 'video üretildi (kredi düştü)')
  esit(durumOku().kuyruk.length, k0, 'kuyruğa öğe yazıldı')
  return r.veri.ileti
})

await sina('Deneme Reels: yeni tarzın ilk 3 videosunda trial_params var, 4.de yok; elle açılış MANUAL', () => otomatikte('@pcssoft', async () => {
  const t = await mcp.arac('tarz_ekle', { hesap: '@pcssoft', ad: 'Deneme sırası', not: 'Kısa sahne, 4 sn.', sure: 4 })
  dogru(!t.hata, t.metin)
  const once = igKapsayicilar(IG_PCS).length
  for (let i = 1; i <= 4; i++) {
    const v = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası' })
    dogru(!v.hata, v.metin)
    const p = await mcp.arac('paylas', { kuyruk_kimligi: v.veri.kimlik })
    dogru(!p.hata && p.veri.durum === 'paylasildi', `${i}. paylaşım: ${p.metin}`)
  }
  const k = igKapsayicilar(IG_PCS).slice(once)
  esit(JSON.stringify(k.map(deneme)), JSON.stringify(['SS_PERFORMANCE', 'SS_PERFORMANCE', 'SS_PERFORMANCE', null]), 'deneme parametresi (1-4. video)')
  const v5 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası', deneme: true, deneme_acilis: 'elle' })
  const p5 = await mcp.arac('paylas', { kuyruk_kimligi: v5.veri.kimlik })
  dogru(!p5.hata, p5.metin)
  esit(deneme(igKapsayicilar(IG_PCS).pop()), 'MANUAL', '5. video (deneme: true, elle)')
  const l = await mcp.arac('tarzlari_listele', { hesap: '@pcssoft' })
  esit(l.veri.find(x => x.ad === 'Deneme sırası').ig_paylasim, 5, 'tarz sayacı')
  return 'trial_params: 1-3 SS_PERFORMANCE · 4 yok · 5 (elle) MANUAL'
}))

await sina('Kapak: kapak_ms thumb_offset olarak gider; videodan uzunsa üretimden (kredi düşmeden) önce reddedilir', () => otomatikte('@pcssoft', async () => {
  const v = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası', kapak_ms: 1200 })
  const p = await mcp.arac('paylas', { kuyruk_kimligi: v.veri.kimlik })
  dogru(!p.hata, p.metin)
  esit(igKapsayicilar(IG_PCS).pop().form.thumb_offset, '1200', 'thumb_offset')
  const uretim = () => fs.readdirSync(path.join(VERI_D, 'uretim')).filter(f => f.endsWith('.mp4')).length
  const u0 = uretim(), once = meta.kayit.length
  const v2 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası', kapak_ms: 99000 })
  dogru(v2.hata && v2.veri.hata === 'GIRDI' && /Kapak/.test(v2.veri.ileti), v2.metin)
  const v3 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası', deneme_acilis: 'yanlis' })
  dogru(v3.hata && v3.veri.hata === 'GIRDI' && /deneme_acilis/.test(v3.veri.ileti), v3.metin)
  const v4 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası', saat: 'yarın akşam' })
  dogru(v4.hata && v4.veri.hata === 'GIRDI' && /Saat okunamadı/.test(v4.veri.ileti), v4.metin)
  esit(uretim(), u0, 'geçersiz seçenekle video üretildi (kredi düştü)')
  esit(meta.kayit.length, once, 'geçersiz seçenekle Meta\'ya istek gitti')
  return 'kapak_ms 1200 → thumb_offset 1200 · 99000 ms, geçersiz deneme_acilis ve okunamayan saat üretimden önce reddedildi'
}))

await sina('Deneme sayacı eski durum dosyasında da doğru: sayaç yoksa önceki Instagram paylaşımları sayılır', () => otomatikte('@pcssoft', async () => {
  durumIslem(d => { delete d.tarzlar['@pcssoft'].find(t => t.ad === 'Deneme sırası').ig_paylasim })
  const v = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Deneme sırası' })
  const p = await mcp.arac('paylas', { kuyruk_kimligi: v.veri.kimlik })
  dogru(!p.hata, p.metin)
  esit(deneme(igKapsayicilar(IG_PCS).pop()), null, 'sayaç yokken 6 kez paylaşılmış tarz deneme sayıldı')
  const l = await mcp.arac('tarzlari_listele', { hesap: '@pcssoft' })
  esit(l.veri.find(x => x.ad === 'Deneme sırası').ig_paylasim, 7, 'sayaç kuyruktan yeniden kuruldu')
}))

await sina('4K dikey video (2160x3840) paylaşılmaz, Meta\'ya istek gitmez', async () => {
  const k4 = await sahteVideo({ cikti: path.join(KOSU, 'dikey-4k.mp4'), sure: 3, en: 2160, boy: 3840 })
  const b = await bilgi(k4)
  esit(`${b.en}x${b.boy}`, '2160x3840', '4K dosyası')
  const v = await onayliVideo('Kunduz günlüğü', ['instagram'])
  durumIslem(d => { d.kuyruk.find(x => x.kimlik === v.kimlik).dosya = k4 }) // sunucu durumu her çağrıda dosyadan okur; kilitli yazım
  const once = meta.kayit.length
  const r = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  dogru(r.hata && r.veri.hata === 'VIDEO_UYGUN_DEGIL' && /genişlik 2160 px.*1920/.test(r.veri.ileti), r.metin)
  esit(meta.kayit.length, once, '4K videoyla Meta\'ya istek gitti')
  await mcp.arac('reddet', { kuyruk_kimligi: v.kimlik, neden: 'sınama: 4K' })
  return r.veri.ileti
})

await sina('Reels uygunluğu kaynağa göre: Instagram genişlik ≤1920 (dikey 4K girmez, 1440x2560 girer), en az 540x960, FB 24-60 fps, IG 23-60 fps', async () => {
  const temel = { vkodek: 'h264', akodek: 'aac', sure: 8, boyut: 5e6, fps: 30 }
  const durumlar = [
    [2160, 3840, 30, ['instagram'], false], [2160, 3840, 30, ['instagram', 'facebook'], false], [1440, 2560, 30, ['instagram', 'facebook'], true],
    [480, 854, 30, ['instagram'], false], [1080, 1920, 30, ['instagram', 'facebook'], true], [720, 1280, 30, ['instagram'], true], [540, 960, 30, ['facebook'], true],
    [1080, 1920, 23, ['instagram'], true], [1080, 1920, 23, ['facebook'], false], [1080, 1920, 24, ['facebook'], true], [1080, 1920, 61, ['instagram'], false],
  ]
  const sonuc = durumlar.map(([en, boy, fps, platformlar, beklenen]) => {
    const u = reelsUygun({ ...temel, en, boy, fps }, { platformlar })
    esit(u.uygun, beklenen, `${en}x${boy} ${fps} fps ${platformlar.join('+')} (${u.sorunlar.join('; ')})`)
    return `${en}x${boy}@${fps} ${platformlar.map(x => x[0]).join('')} ${u.uygun ? 'uygun' : 'değil'}`
  })
  return sonuc.join(' · ')
})

await sina('Takvim: onay isteyen hesapta saatinde onaylanmayan video atlanır', async () => {
  const r1 = await mcp.arac('takvimi_isle', { simdi: '2026-11-18T11:30:00' })
  dogru(!r1.hata, r1.metin)
  const u = r1.veri.olaylar.find(o => o.anahtar.startsWith('@recla.app|2026-11-18|12:00'))
  dogru(u && u.olay === 'uretildi' && u.durum === 'onay_bekliyor', `üretim olayı: ${JSON.stringify(r1.veri.olaylar)}`)
  const r2 = await mcp.arac('takvimi_isle', { simdi: '2026-11-18T12:05:00' })
  const a = r2.veri.olaylar.find(o => o.anahtar.startsWith('@recla.app|2026-11-18|12:00'))
  dogru(a && a.olay === 'atlandi', `atlama olayı: ${JSON.stringify(r2.veri.olaylar)}`)
})

await sina('Takvim: otomatik hesapta saatinde kendiliğinden paylaşır, ikinci kez işlemez', async () => {
  const k = await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false })
  dogru(!k.hata, k.metin)
  const r1 = await mcp.arac('takvimi_isle', { simdi: '2026-11-19T12:00:00' })
  const u = r1.veri.olaylar.find(o => o.anahtar.startsWith('@pcssoft|2026-11-19|12:30'))
  dogru(u && u.olay === 'uretildi' && u.durum === 'zamanlandi', `üretim: ${JSON.stringify(r1.veri.olaylar)}`)
  const once = igYayinlar().length
  const r2 = await mcp.arac('takvimi_isle', { simdi: '2026-11-19T12:31:00' })
  const p = r2.veri.olaylar.find(o => o.anahtar.startsWith('@pcssoft|2026-11-19|12:30'))
  dogru(p && p.olay === 'paylasildi', `paylaşım: ${JSON.stringify(r2.veri.olaylar)}`)
  const r3 = await mcp.arac('takvimi_isle', { simdi: '2026-11-19T12:40:00' })
  dogru(!r3.veri.olaylar.some(o => o.anahtar.startsWith('@pcssoft|2026-11-19|12:30')), 'aynı saat ikinci kez işlendi')
  esit(igYayinlar().length, once + 1, 'yayın sayısı')
  await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true })
})

await sina('Takvim: hafta sonu @pcssoft için üretim yok (yalnız hafta içi)', async () => {
  const r = await mcp.arac('takvimi_isle', { simdi: '2026-11-22T12:00:00' })
  dogru(!r.veri.olaylar.some(o => o.anahtar.startsWith('@pcssoft')), 'pazar günü üretim yapıldı')
})

await sina('İç görüler: kendi Reels ölçüleri okunur; hangisi tutuyor kat, kaldı % ve ortalama izlemeyle döner', async () => {
  const r = await mcp.arac('hangisi_tutuyor', { hesap: '@recla.app' })
  dogru(!r.hata, r.metin)
  const g = r.veri.icgoru
  dogru(g.okunan >= 3 && g.okunan === g.video && !g.hata, `iç görü özeti ${JSON.stringify(g)}`)
  const istek = meta.kayit.filter(x => /^\/v27\.0\/M\d+\/insights$/.test(x.yol))
  esit(istek.length, g.okunan, 'iç görü isteği sayısı')
  const metrik = istek[0].sorgu.metric.split(',')
  for (const m of ['views', 'reach', 'reels_skip_rate', 'ig_reels_avg_watch_time', 'shares', 'saved']) dogru(metrik.includes(m), `${m} istenmedi`)
  const videolar = r.veri.tarzlar.flatMap(t => t.videolar.filter(v => v.medya))
  esit(videolar.length, g.okunan, 'video sayısı')
  const ort = ortanca(videolar.map(v => sahteIcgoru(v.medya).views))
  for (const v of videolar) {
    const s = sahteIcgoru(v.medya)
    esit(v.izlenme, s.views, `${v.medya} izlenme`)
    esit(v.kat, bir(s.views / ort), `${v.medya} kat`)
    esit(v.kaldi_yuzde, bir(100 - s.reels_skip_rate), `${v.medya} kaldı %`)
    esit(v.ortalama_izleme_sn, bir(s.ig_reels_avg_watch_time / 1000), `${v.medya} ortalama izleme sn`)
  }
  for (const t of r.veri.tarzlar.filter(x => x.videolar.some(v => v.medya))) esit(t.kat, bir(ortanca(t.videolar.map(v => v.kat))), `${t.tarz} tarz katı`)
  const ilkBos = r.veri.tarzlar.findIndex(t => t.kat == null)
  dogru(ilkBos === -1 || r.veri.tarzlar.slice(ilkBos).every(t => t.kat == null), 'verisiz tarz sonda değil')
  return `${g.okunan} video okundu · en iyi: ${r.veri.tarzlar[0].tarz} ${r.veri.tarzlar[0].kat} kat, kaldı %${r.veri.tarzlar[0].kaldi_yuzde}`
})

await sina('İç görü eksikse ölçü null döner, 0 sayılmaz', async () => {
  const mid = [...meta.medyalar.keys()][0]
  meta.ariza('icgoru_eksik')
  try {
    const g = await metaIstemci({ taban: adres, rupload: adres }).icgoruler({ medya: mid, token: TOKEN })
    esit(g.kaldi_yuzde, null, 'kaldı %')
    esit(g.atlama_yuzde, null, 'atlama %')
    esit(g.ortalama_izleme_sn, null, 'ortalama izleme')
    esit(g.izlenme, sahteIcgoru(mid).views, 'izlenme')
  } finally { meta.ariza(null) }
})

await sina('Hangisi tutuyor: veri olmayan tarz "yeni" olarak sonda', async () => {
  const r = await mcp.arac('hangisi_tutuyor', { hesap: '@recla.app' })
  dogru(!r.hata && Array.isArray(r.veri.tarzlar) && r.veri.tarzlar.length >= 4, r.metin)
  const mutfak = r.veri.tarzlar.find(t => t.tarz === 'Kunduz mutfakta')
  dogru(mutfak && mutfak.video === 0 && mutfak.kat === null && mutfak.kaldi_yuzde === null, `verisiz tarz: ${JSON.stringify(mutfak)}`)
})

await sina('K09 · Jeton maskesi: Meta yanıtında yankılanan jeton hata iletisine, yanıta (metin ve structuredContent), kayda ve günlüğe açık düşmez', async () => {
  const ozel = 'sahte"jeton+ÖZEL/değer=&0123' // türevleri ayrışan bir gizli değer
  gizliEkle(ozel)
  const m = maskele(`ham ${ozel} · adres ?access_token=${encodeURIComponent(ozel)}&x=1 · json ${JSON.stringify({ t: ozel })} · OAuth ${ozel}`)
  for (const bicim of [ozel, encodeURIComponent(ozel), JSON.stringify(ozel).slice(1, -1)]) dogru(!m.includes(bicim), `maskede açık kaldı: ${m}`)
  gunluk('sina-maske', { deger: ozel, adres: `https://ornek.invalid/?access_token=${ozel}` })
  const gun = fs.readFileSync(path.join(VERI_D, 'gunluk.jsonl'), 'utf8')
  dogru(!gun.includes(ozel) && !gun.includes(encodeURIComponent(ozel)), 'günlükte açık')
  const v = await onayliVideo('Kunduz günlüğü', ['instagram'])
  meta.ariza('yansit_hata') // Meta hata iletisinde jetonu yankılar
  const r = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  meta.ariza(null)
  dogru(r.hata && r.metin.includes('████') && !r.metin.includes(TOKEN), `hata yanıtı: ${r.metin}`)
  meta.ariza('yansit_basari') // Meta başarılı yanıtta jetonu yankılar (uyarı alanı)
  const r2 = await mcp.arac('paylas', { kuyruk_kimligi: v.kimlik })
  meta.ariza(null)
  dogru(!r2.hata && r2.veri.durum === 'paylasildi', r2.metin)
  const yapisal = JSON.stringify(r2.yapisal)
  dogru(yapisal.includes('████') && !yapisal.includes(TOKEN) && !r2.metin.includes(TOKEN), `structuredContent: ${yapisal.slice(0, 300)}`)
  const dm = fs.readFileSync(path.join(VERI_D, 'durum.json'), 'utf8')
  dogru(!dm.includes(TOKEN) && dm.includes('████'), 'durum dosyasında jeton açık ya da yankı kayda geçmedi')
  meta.ariza('yansit_basari') // durum dosyasından geçmeyen yanıt: Business Discovery açıklamasında yankı
  const r3 = await mcp.arac('hesabi_incele', { hesap: '@recla.app', kullanici: 'ornek.hesap' })
  meta.ariza(null)
  const y3 = JSON.stringify(r3.yapisal)
  dogru(!r3.hata && y3.includes('████') && !y3.includes(TOKEN) && r3.metin.includes('████') && !r3.metin.includes(TOKEN), `inceleme yanıtı: ${r3.metin.slice(0, 200)}`)
  return 'birim maske (ham, adres kodlu, JSON kaçışlı) · hata, başarı ve inceleme yankısı maskeli (metin + structuredContent) · durum ve günlük temiz'
})

await sina('JETON · Sayfa çağrıları PAYLASIM_SAYFA_TOKEN verilirse onu, yoksa PAYLASIM_TOKEN\'ı alır; Instagram çağrıları her zaman PAYLASIM_TOKEN (Meta kurulum hattının 18 Kas uyarısı)', async () => {
  const { spawnSync } = await import('node:child_process')
  const kos = env => JSON.parse(spawnSync(process.execPath, ['--input-type=module', '-e', `import { jetonAl } from ${JSON.stringify(path.join(KOK, 'ortak.mjs'))}; console.log(JSON.stringify([jetonAl('@recla.app', 'kullanici'), jetonAl('@recla.app', 'sayfa')]))`], { env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env }, encoding: 'utf8' }).stdout)
  const iki = kos({ PAYLASIM_TOKEN: 'kullanici-jetonu', PAYLASIM_SAYFA_TOKEN: 'sayfa-jetonu' })
  esit(JSON.stringify(iki), JSON.stringify(['kullanici-jetonu', 'sayfa-jetonu']), 'iki jeton')
  const tek = kos({ PAYLASIM_TOKEN: 'kullanici-jetonu' })
  esit(JSON.stringify(tek), JSON.stringify(['kullanici-jetonu', 'kullanici-jetonu']), 'tek jeton')
  return 'iki jetonla: Instagram kullanıcı, Sayfa sayfa · tek jetonla ikisi de aynı'
})

await sina('BASSIZ · Sunucudaki başsız Claude yalnız izin listesini görür: insan onayı isteyen araçlar ve takvimi_isle kapalı, zorla yok, video her hesapta Onay\'a düşer, otomatik hesabın takvimi açılmaz (K4, 18 Kas; #245 denetimi)', async () => {
  const dz = path.join(KOSU, 'veri-bassiz')
  fs.mkdirSync(dz, { recursive: true })
  const tohum = JSON.parse(JSON.stringify(TOHUM)); tohum.hesaplar['@pcssoft'].onay_iste = false // otomatik kipte bir hesap
  fs.writeFileSync(path.join(dz, 'durum.json'), JSON.stringify(tohum))
  const yayinSay = () => meta.kayit.filter(x => x.yol.endsWith('/media_publish') || (x.yol.endsWith('/video_reels') && x.form.upload_phase === 'finish')).length
  const yayinOnce = yayinSay()
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_BASSIZ: '1', PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte' })
  try {
    await s.ac()
    const adlar = (await s.istek('tools/list', {})).result.tools.map(t => t.name)
    const kapali = araclar.map(t => t.name).filter(a => !adlar.includes(a))
    for (const ad of ['paylas', 'onayla', 'paylasim_kipi', 'saat_kaldir', 'saati_degistir', 'uretimi_yeniden_gonder', 'takvimi_isle']) dogru(kapali.includes(ad), `başsız listede ${ad} var`)
    for (const t of araclar.filter(t => t._meta)) dogru(kapali.includes(t.name), `onaylı ${t.name} başsızda açık`)
    dogru(adlar.includes('video_uret') && adlar.includes('disaridan_al') && adlar.includes('onay_kuyrugu'), 'başsız listede üretim ve okuma araçları yok')
    for (const ad of [...kapali, 'yeni_bir_arac']) { // listede olmayan ad da kapalı (izin listesi varsayılan kapalı)
      const r = await s.arac(ad, { kuyruk_kimligi: 'yok', hesap: '@recla.app', onay_iste: false })
      dogru(r.hata && r.veri.hata === 'BASSIZ', `${ad}: ${r.metin}`)
    }
    const z = await s.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', saat: '2030-01-07T12:00:00+03:00', zorla: true })
    dogru(z.hata && z.veri.hata === 'BASSIZ' && /zorla/.test(z.veri.ileti), `zorla: ${z.metin}`)
    const tz = TOHUM.tarzlar['@pcssoft'][0].ad
    const u = await s.arac('video_uret', { hesap: '@pcssoft', tarz: tz })
    dogru(!u.hata && u.veri.durum === 'onay_bekliyor', `otomatik hesapta başsız video: ${u.metin}`)
    for (const [ad, g] of [['saat_ekle', { hesap: '@pcssoft', saat: '07:15', tarzlar: [tz], yerler: ['instagram'] }], ['gunleri_ayarla', { hesap: '@pcssoft', gunler: [1, 2, 3, 4, 5, 6, 7] }], ['tarz_duraklat', { hesap: '@pcssoft', tarz: tz, duraklat: false }]]) {
      const r = await s.arac(ad, g)
      dogru(r.hata && r.veri.hata === 'BASSIZ' && /otomatik/.test(r.veri.ileti), `${ad} otomatik hesapta açıldı: ${r.metin}`)
    }
    const sb = await s.arac('saat_ekle', { hesap: '@recla.app', saat: '07:15', tarzlar: ['Neon gece'], yerler: ['facebook'] })
    dogru(!sb.hata, `onay isteyen hesapta saat eklenemedi: ${sb.metin}`)
    esit(yayinSay() - yayinOnce, 0, 'başsız kipte Meta yayın çağrısı')
    return `${adlar.length} araç açık, ${kapali.length} kapalı (${kapali.join(', ')}) · bilinmeyen ad kapalı · zorla BASSIZ · otomatik hesapta video onay_bekliyor, takvimi açılmadı (saat, gün, tarz) · onay isteyen hesapta saat eklendi · yayın 0`
  } finally { s.kapat(); await s.cikis }
})

await sina('SINIRSIZ · video_uret yol sinirsiz kredi düşürmeden tarif döner; disaridan_al Higgsfield adresinden videoyu indirir, ölçer ve Onay\'a koyar, onaylanınca paylaşılır; aynı iş iki kez alınmaz; izinsiz adres, http, video olmayan ve Reels\'e uygun olmayan reddedilir; saatine kadar gelmeyen atlanır', async () => {
  const dz = path.join(KOSU, 'veri-sinirsiz')
  const iyi = await sahteVideo({ cikti: path.join(KOSU, 'dis-iyi.mp4'), sure: 6, zemin: '0x302010' })
  const genis = await sahteVideo({ cikti: path.join(KOSU, 'dis-genis.mp4'), sure: 4, en: 1920, boy: 1080 })
  const dosyalar = { '/iyi.mp4': path.join(KOSU, 'dis-iyi.mp4'), '/user_t/hf_20261118_074635_11111111-2222-3333-4444-555555555555.mp4': path.join(KOSU, 'dis-iyi.mp4'), '/genis.mp4': path.join(KOSU, 'dis-genis.mp4') }
  const sunucu = http.createServer((q, r) => {
    if (q.url === '/sayfa') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<html></html>') }
    if (q.url === '/askida') { r.writeHead(200, { 'content-type': 'video/mp4' }); return r.write('x') } // hiç bitmez
    const d = dosyalar[q.url]
    if (!d) { r.writeHead(404); return r.end() }
    r.writeHead(200, { 'content-type': 'video/mp4', 'content-length': fs.statSync(d).size }); fs.createReadStream(d).pipe(r)
  })
  await new Promise(c => sunucu.listen(0, '127.0.0.1', c))
  const kok = `http://127.0.0.1:${sunucu.address().port}`
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte', HIGGSFIELD_CDN: 'cdn.ornek.test', DIS_INDIRME_SURE: '1500' })
  try {
    await s.ac()
    const t = await s.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', yol: 'sinirsiz', altyazi: 'Gece mesaisi #recla' })
    dogru(!t.hata && t.veri.durum === 'sinirsiz_bekliyor' && t.veri.kredi == null, `sınırsız satır: ${t.metin}`)
    const tf = t.veri.tarif
    dogru(tf.model === 'seedance_2_5' && tf.aspect_ratio === '9:16' && tf.resolution === '1080p' && tf.mode === 'omni_reference' && /recla-kunduz-isaret\.png$/.test(tf.image_references[0]) && tf.prompt && tf.sonra.includes(t.veri.kimlik), `tarif: ${JSON.stringify(tf)}`)
    dogru(!fs.existsSync(path.join(dz, 'uretim')) || !fs.readdirSync(path.join(dz, 'uretim')).some(x => x.includes(t.veri.kimlik)), 'sınırsız yolda köprü video üretti')
    const q0 = await s.arac('onay_kuyrugu', {})
    dogru(q0.veri.uretimde.some(x => x.kimlik === t.veri.kimlik && x.tarif), 'satır üretimde görünmüyor')
    const al = g => s.arac('disaridan_al', { kuyruk_kimligi: t.veri.kimlik, ...g }) // ekranın girdisi: iş kimliği yok (denetçi #255 B1)
    for (const [g, kod] of [[{ url: 'https://baska.ornek.com/v.mp4' }, 'GIRDI'], [{ url: 'http://cdn.ornek.test/v.mp4' }, 'GIRDI'], [{ url: `${kok}/sayfa` }, 'INDIRME'], [{ url: `${kok}/yok.mp4` }, 'INDIRME'], [{ url: `${kok}/genis.mp4` }, 'VIDEO'], [{ url: `${kok}/askida` }, 'INDIRME']]) {
      const r = await al(g)
      dogru(r.hata && r.veri.hata === kod, `${g.url} → ${r.metin}`)
    }
    esit(ogeBul(dz, t.veri.kimlik).durum, 'sinirsiz_bekliyor', 'reddedilen alımdan sonra satır')
    const rv = await s.arac('revize_iste', { kuyruk_kimligi: t.veri.kimlik, ne_degissin: 'daha hızlı' })
    dogru(rv.hata && rv.veri.hata === 'DURUM' && ogeBul(dz, t.veri.kimlik).durum === 'sinirsiz_bekliyor', `videosuz satıra revize: ${rv.metin}`)
    const oy = await s.arac('onayla', { kuyruk_kimligi: t.veri.kimlik })
    dogru(oy.hata && oy.veri.hata === 'DURUM', `videosuz satır onaylandı: ${oy.metin}`)
    const say0 = durumDosyasi(dz).kuyruk.length
    const yk = await s.arac('disaridan_al', { hesap: '@recla.app', tarz: 'Neon gece', url: `${kok}/yok.mp4`, uretim_kimligi: 'hf-is-3' })
    dogru(yk.hata && yk.veri.hata === 'INDIRME' && durumDosyasi(dz).kuyruk.length === say0, `başarısız satırsız alım satır bıraktı: ${yk.metin}`)
    const a = await al({ url: `${kok}/iyi.mp4` })
    dogru(!a.hata && a.veri.durum === 'onay_bekliyor' && a.veri.cozunurluk === '1080x1920', `alım: ${a.metin}`)
    const o = ogeBul(dz, t.veri.kimlik)
    dogru(fs.existsSync(o.dosya) && o.dis_uretim.kimlik === null && o.dis_uretim.adres_ozu && o.uretim.onay_iste === true && o.kredi.son == null, `kayıt: ${JSON.stringify(o.dis_uretim)}`)
    const y = await s.arac('disaridan_al', { hesap: '@recla.app', tarz: 'Neon gece', url: `${kok}/iyi.mp4`, uretim_kimligi: 'hf-is-1' })
    dogru(y.hata && y.veri.hata === 'YINELENME', `aynı iş: ${y.metin}`)
    const y2 = await s.arac('disaridan_al', { hesap: '@recla.app', tarz: 'Neon gece', url: `${kok}/iyi.mp4`, uretim_kimligi: 'hf-is-1b' })
    dogru(y2.hata && y2.veri.hata === 'YINELENME' && durumDosyasi(dz).kuyruk.length === say0, `aynı adres başka kimlikle: ${y2.metin}`)
    const p = await s.arac('paylas', { kuyruk_kimligi: t.veri.kimlik })
    dogru(p.hata, 'onaysız dışarıdan video paylaşıldı')
    const on = await s.arac('onayla', { kuyruk_kimligi: t.veri.kimlik })
    dogru(!on.hata, `onay: ${on.metin}`)
    const pp = await s.arac('paylas', { kuyruk_kimligi: t.veri.kimlik })
    dogru(!pp.hata && pp.veri.durum === 'paylasildi', `paylaşım: ${pp.metin}`)
    const n = await s.arac('disaridan_al', { hesap: '@recla.app', tarz: 'Kunduz günlüğü', url: `${kok}/user_t/hf_20261118_074635_11111111-2222-3333-4444-555555555555.mp4` })
    dogru(!n.hata && n.veri.durum === 'onay_bekliyor' && ogeBul(dz, n.veri.kimlik).dis_uretim.kimlik === '11111111-2222-3333-4444-555555555555', `satırsız alım (iş kimliği Higgsfield adından): ${n.metin} · ${JSON.stringify(n.veri.kimlik && ogeBul(dz, n.veri.kimlik).dis_uretim)}`)
    const say1 = durumDosyasi(dz).kuyruk.length
    const y3 = await s.arac('disaridan_al', { hesap: '@recla.app', tarz: 'Kunduz günlüğü', url: `${kok}/genis.mp4`, uretim_kimligi: '11111111-2222-3333-4444-555555555555' })
    dogru(y3.hata && y3.veri.hata === 'YINELENME' && durumDosyasi(dz).kuyruk.length === say1, `aynı iş kimliği başka adresle: ${y3.metin}`)
    const g = await s.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', yol: 'sinirsiz', saat: '2030-01-08T03:00:00+03:00', yerler: ['facebook'] })
    dogru(!g.hata, g.metin)
    const ti = await s.arac('takvimi_isle', { simdi: '2030-01-08T03:05:00+03:00' })
    dogru(ti.veri.olaylar.some(x => x.kimlik === g.veri.kimlik && x.olay === 'atlandi' && /sınırsız/.test(x.neden)), `gelmeyen satır atlanmadı: ${JSON.stringify(ti.veri.olaylar)}`)
    return 'tarif (seedance_2_5 · 9:16 · 1080p · omni_reference · kunduz), köprü üretmedi, kredi yok · izinsiz adres, http, html, 404, 16:9 ve takılan indirme (zaman aşımı) reddedildi, satır bekliyor kaldı · videosuz satıra revize ve onay yok · başarısız satırsız alım satır bırakmadı · aynı adres başka kimlikle YINELENME · ekrandan yalnız bağlantıyla (iş kimliksiz) alım 1080x1920 → onay_bekliyor · aynı adres YINELENME · aynı iş kimliği başka adresle YINELENME · onaysız paylaşılmadı, onaylanınca paylaşıldı · satırsız alımda iş kimliği Higgsfield dosya adından çıkarıldı · gelmeyen satır saatinde atlandı'
  } finally { s.kapat(); await s.cikis; sunucu.closeAllConnections(); sunucu.close() }
})

await sina('DOCKERFILE · işçi imajı, işçinin ve köprünün içe aktardığı her yerel modülü taşır (eksik modül sunucuda açılışta çöker)', async () => {
  const df = fs.readFileSync(path.join(KOK, 'isci', 'Dockerfile'), 'utf8')
  const kopya = new Set((df.match(/^COPY ([^\n]+) \.\/$/m) || [, ''])[1].split(/\s+/).filter(Boolean))
  const gerek = new Set(), sira = ['isci.mjs', 'mcp-sunucu.mjs']
  while (sira.length) {
    const f = sira.pop()
    if (gerek.has(f)) continue
    gerek.add(f)
    for (const m of fs.readFileSync(path.join(KOK, f), 'utf8').matchAll(/(?:^|\n)\s*import\s[^;\n]*?from\s+'\.\/([^']+\.mjs)'/g)) sira.push(m[1])
  }
  const eksik = [...gerek].filter(f => !kopya.has(f))
  dogru(!eksik.length, `Dockerfile COPY'de eksik: ${eksik.join(', ')}`)
  return `${gerek.size} modül gerekli, hepsi imajda (${[...gerek].sort().join(', ')})`
})

await sina('YOUTUBE · yalnız resmî YouTube Data API (akış ve sayfa yok, anahtar her istekte, başlık istenmez, tarayıcı taklidi yok): @kanal kanal ve yüklemeler listesine çözülür, aynı kanal iki kez izlenmez; anahtar yoksa ve geçersizse açık hata; tarama anahtarsızken yalnız YouTube kayıtları düşer; Shorts (≤180 sn) ve uzun video ayrı ortanca, 7 günden yeni erken; kare yok; iki platformda aynı ad platformla kaldırılır', async () => {
  const dz = path.join(KOSU, 'veri-youtube')
  const KANAL = 'UCabcdefghijklmnopqrstuv', YUK = 'UUabcdefghijklmnopqrstuv', ANAHTAR = 'AIza-sinama-anahtari-1234567890123456789'
  const simdi = Date.parse('2030-01-20T12:00:00Z')
  const gun = n => new Date(simdi - n * 86400000).toISOString()
  // olgun Shorts: 1000..1700 + 6000 + 9000 (ortanca hit'lerle 1450): 6000 = 4,1 kat, 9000 = 6,2 kat (güçlü)
  // olgun uzun: 10000, 12000, 50000 (ortanca 12000; 50000 = 4,2 kat) · genç Shorts: 5000 (erken) ve 500 (erken değil) · 180 sn = Shorts
  const v = []
  for (let i = 0; i < 8; i++) v.push({ id: `kisa${i}aaaaa`, d: 'PT45S', g: 8 + i, w: 1000 + i * 100 })
  v.push({ id: 'kisaHit1aaa', d: 'PT3M', g: 9, w: 6000 }, { id: 'kisaGuclu1a', d: 'PT59S', g: 10, w: 9000 })
  v.push({ id: 'uzun1aaaaaa', d: 'PT10M5S', g: 12, w: 10000 }, { id: 'uzun2aaaaaa', d: 'PT1H2M', g: 13, w: 12000 }, { id: 'uzunHit1aaa', d: 'PT3M1S', g: 14, w: 50000 })
  v.push({ id: 'gencErken1a', d: 'PT30S', g: 2, w: 5000 }, { id: 'gencSakin1a', d: 'PT20S', g: 1, w: 500 })
  const istekler = []
  const kanalYanit = { items: [{ id: KANAL, contentDetails: { relatedPlaylists: { uploads: YUK } } }] }
  const sunucu = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x')
    istekler.push({ yol: u.pathname, p: Object.fromEntries(u.searchParams), ua: q.headers['user-agent'] || '', anahtar: q.headers['x-goog-api-key'] || '' })
    const js = (kod, o) => { r.writeHead(kod, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)) }
    if (q.headers['x-goog-api-key'] !== ANAHTAR) return js(400, { error: { code: 400, message: 'API key not valid. Please pass a valid API key.', errors: [{ reason: 'badRequest' }], status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] } })
    if (u.pathname === '/channels') return js(200, u.searchParams.get('forHandle') === '@deneme.kanal' || u.searchParams.get('id') === KANAL ? kanalYanit : { items: [] })
    if (u.pathname === '/playlistItems' && u.searchParams.get('playlistId') === YUK) return js(200, { items: v.map(e => ({ contentDetails: { videoId: e.id, videoPublishedAt: gun(e.g) } })) })
    if (u.pathname === '/videos') { const ids = (u.searchParams.get('id') || '').split(','); return js(200, { items: v.filter(e => ids.includes(e.id)).map(e => ({ id: e.id, statistics: { viewCount: String(e.w), likeCount: '12' }, contentDetails: { duration: e.d } })) }) }
    js(404, { error: { code: 404, errors: [{ reason: 'playlistNotFound' }] } })
  })
  await new Promise(c => sunucu.listen(0, '127.0.0.1', c))
  const taban = `http://127.0.0.1:${sunucu.address().port}`
  const ortak = { ...ORTAM, PAYLASIM_TOKEN: '', PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte', YOUTUBE_API_TABAN: taban }
  const s = mcpBaslat({ ...ortak, YOUTUBE_ANAHTAR: ANAHTAR })
  const a = mcpBaslat({ ...ortak, YOUTUBE_ANAHTAR: '' })
  const y = mcpBaslat({ ...ortak, YOUTUBE_ANAHTAR: 'AIza-yanlis-anahtar-000000000000000000000' })
  try {
    await s.ac(); await a.ac(); await y.ac()
    const i0 = istekler.length
    const ay0 = await a.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: '@deneme.kanal', platform: 'youtube' })
    dogru(ay0.hata && ay0.veri.hata === 'YOUTUBE_ANAHTAR_YOK' && istekler.length === i0, `anahtarsız ekleme: ${ay0.metin}`)
    const yz = await y.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: '@deneme.kanal', platform: 'youtube' })
    dogru(yz.hata && yz.veri.hata === 'YOUTUBE_ANAHTAR' && /geçersiz/.test(yz.veri.ileti), `yanlış anahtar: ${yz.metin}`)
    const e = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: '@Deneme.Kanal', platform: 'youtube' })
    dogru(!e.hata && e.veri.kullanici === 'deneme.kanal' && e.veri.kanal_kimligi === KANAL && e.veri.yuklemeler === YUK && e.veri.platform === 'youtube', `ekle: ${e.metin}`)
    const ay = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: `https://www.youtube.com/channel/${KANAL}`, platform: 'youtube' })
    dogru(ay.hata && /zaten izleniyor/.test(ay.veri.ileti), `aynı kanal bağlantıyla: ${ay.metin}`)
    const yok = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: '@yok.kanal', platform: 'youtube' })
    dogru(yok.hata && yok.veri.hata === 'GIRDI' && /bulunamadı/.test(yok.veri.ileti), `olmayan kanal: ${yok.metin}`)
    const bz = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'bozuk ad!', platform: 'youtube' })
    dogru(bz.hata && bz.veri.hata === 'GIRDI', `bozuk girdi: ${bz.metin}`)
    await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'ornek.hesap' }) // Instagram: Meta jetonu yok
    const ta = await a.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2030-01-20T12:00:00Z' })
    dogru(!ta.hata && ta.veri.taranan === 0 && ta.veri.hata.some(h => h.platform === 'youtube' && h.kod === 'YOUTUBE_ANAHTAR_YOK') && ta.veri.hata.some(h => h.platform === 'instagram' && h.kod === 'JETON_YOK'), `anahtarsız tarama: ${ta.metin}`)
    const t = await s.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2030-01-20T12:00:00Z' })
    dogru(!t.hata && t.veri.taranan === 1 && t.veri.hata.length === 1 && t.veri.hata[0].platform === 'instagram', `tarama: ${t.metin}`)
    const yt = durumDosyasi(dz).bulunanlar.filter(b => b.kaynak === 'youtube')
    const bul = id => yt.find(b => b.medya === id)
    dogru(bul('kisaHit1aaa') && bul('kisaHit1aaa').kat === 4.1 && bul('kisaHit1aaa').tur === 'SHORTS' && /\/shorts\/kisaHit1aaa$/.test(bul('kisaHit1aaa').baglanti), `Shorts (180 sn) hit: ${JSON.stringify(bul('kisaHit1aaa'))}`)
    dogru(bul('kisaGuclu1a') && bul('kisaGuclu1a').kat === 6.2 && bul('kisaGuclu1a').sinif === 'guclu_hit', `güçlü hit: ${JSON.stringify(bul('kisaGuclu1a'))}`)
    dogru(bul('uzunHit1aaa') && bul('uzunHit1aaa').kat === 4.2 && bul('uzunHit1aaa').tur === 'VIDEO' && /watch\?v=uzunHit1aaa$/.test(bul('uzunHit1aaa').baglanti), `uzun video (181 sn) kendi ortancasıyla: ${JSON.stringify(bul('uzunHit1aaa'))}`)
    dogru(bul('gencErken1a') && bul('gencErken1a').erken === true && bul('gencErken1a').kat == null && !bul('gencSakin1a') && !bul('kisa0aaaaa'), `erken ve olağan: ${yt.map(b => b.medya).join(',')}`)
    // hilesiz erişim: yalnız resmî uçlar, her istekte anahtar, başlık (snippet) yok, tarayıcı taklidi yok
    dogru(istekler.every(r => ['/channels', '/playlistItems', '/videos'].includes(r.yol)), `resmî olmayan uç: ${istekler.map(r => r.yol).join(',')}`)
    dogru(istekler.every(r => r.anahtar && !('key' in r.p)) && istekler.every(r => !/snippet/.test(r.p.part || '')) && istekler.every(r => !/Mozilla|Chrome|Safari/.test(r.ua)), 'anahtar başlıkta değil (ya da adreste), snippet ya da tarayıcı taklidi')
    const birim = istekler.filter(r => r.anahtar === ANAHTAR && r.yol !== '/channels').length
    dogru(birim === 2, `tarama birimi (playlistItems + videos): ${birim}`)
    const l = await s.arac('bulunanlari_listele', { hesap: '@recla.app' })
    dogru(l.veri.some(b => b.kaynak === 'youtube' && b.kat === 6.2), `liste: ${l.metin.slice(0, 300)}`)
    const kr = await s.arac('bulunan_kareleri', { kimlik: bul('kisaHit1aaa').kimlik })
    dogru(!kr.hata && /YouTube videosu indirilmez/.test(kr.veri.not) && /^https:\/\/www\.youtube\.com\/shorts\//.test(kr.veri.baglanti), `kareler: ${kr.metin}`)
    await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'deneme.kanal' }) // aynı ad Instagram'da
    const ik = await s.arac('izlenen_kaldir', { hesap: '@recla.app', kullanici: 'deneme.kanal' })
    dogru(ik.hata && /platformu da yaz/.test(ik.veri.ileti), `iki platformda aynı ad: ${ik.metin}`)
    const kk = await s.arac('izlenen_kaldir', { hesap: '@recla.app', kullanici: 'deneme.kanal', platform: 'youtube' })
    dogru(!kk.hata && kk.veri.platform === 'youtube' && durumDosyasi(dz).izlenenler['@recla.app'].some(z => z.kullanici === 'deneme.kanal' && !z.platform), `platformlu kaldırma: ${kk.metin}`)
    return 'anahtarsız ekleme ağa çıkmadan YOUTUBE_ANAHTAR_YOK · yanlış anahtar "geçersiz" · @kanal → UC + UU · bağlantıyla yinelenme, olmayan ve bozuk kanal reddedildi · anahtarsız tarama: YouTube ve Instagram kayıtları kendi hatasıyla düştü · anahtarlı tarama: Shorts (180 sn) 4,1 ve 6,2 kat, uzun (181 sn) 4,2 kat, genç video erken · yalnız /channels /playlistItems /videos, anahtar her istekte başlıkta (adreste değil), snippet yok, tarayıcı taklidi yok, tarama 2 birim · kare yok · platformla kaldırma'
  } finally { s.kapat(); a.kapat(); y.kapat(); await s.cikis; await a.cikis; await y.cikis; sunucu.closeAllConnections(); sunucu.close() }
})

await sina('İZLENEN · ekrandan izlenen hesap: küçük harfe çevrilir, aynısı (büyük harfle de) reddedilir, kaldırılır, olmayan kaldırılamaz, olmayan hesapta hata; başsız Claude da kaldırabilir', async () => {
  const dz = path.join(KOSU, 'veri-izlenen')
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte' })
  const b = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte', PAYLASIM_BASSIZ: '1' })
  try {
    await s.ac(); await b.ac()
    const e = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: '@Ornek.Hesap' })
    dogru(!e.hata && e.veri.kullanici === 'ornek.hesap', `ekle: ${e.metin}`)
    const ay = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'ORNEK.HESAP' })
    dogru(ay.hata && /zaten izleniyor/.test(ay.veri.ileti), `aynısı büyük harfle: ${ay.metin}`)
    const gz = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'bosluk var' })
    dogru(gz.hata && gz.veri.hata === 'GIRDI', `geçersiz ad: ${gz.metin}`)
    const k = await s.arac('izlenen_kaldir', { hesap: '@recla.app', kullanici: '@ornek.hesap' })
    dogru(!k.hata && k.veri.kaldirildi === '@ornek.hesap' && k.veri.kalan === 0 && durumDosyasi(dz).izlenenler['@recla.app'].length === 0, `kaldır: ${k.metin}`)
    const k2 = await s.arac('izlenen_kaldir', { hesap: '@recla.app', kullanici: 'ornek.hesap' })
    dogru(k2.hata && /izlenmiyor/.test(k2.veri.ileti), `ikinci kaldırma: ${k2.metin}`)
    const kh = await s.arac('izlenen_kaldir', { hesap: '@olmayan.hesap', kullanici: 'ornek.hesap' })
    dogru(kh.hata, `olmayan hesap: ${kh.metin}`)
    await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'diger.hesap' })
    const bk = await b.arac('izlenen_kaldir', { hesap: '@recla.app', kullanici: 'diger.hesap' })
    dogru(!bk.hata, `başsız kaldırma: ${bk.metin}`)
    const dd = durumDosyasi(dz); dd.izlenenler['@recla.app'] = [{ kullanici: 'Eski.Hesap', eklenme: '2026-11-01T00:00:00Z' }] // eski büyük harfli kayıt
    fs.writeFileSync(path.join(dz, 'durum.json'), JSON.stringify(dd))
    const eb = await s.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'eski.hesap' })
    dogru(eb.hata && /zaten izleniyor/.test(eb.veri.ileti), `eski büyük harfli kayıt yanına kopya: ${eb.metin}`)
    return 'küçük harf · büyük harfli yinelenme ve eski büyük harfli kayıt reddedildi · geçersiz ad GIRDI · kaldırıldı (kalan 0) · ikinci kaldırma ve olmayan hesap hata · başsızda kaldırma açık'
  } finally { s.kapat(); b.kapat(); await s.cikis; await b.cikis }
})

await sina('YÜKLEME · ekrandan yüklenen video (hedef 4): yalnız yükleme klasöründen alınır, ölçülür; video olmayan taşınır; kareler (6, en çok 8, 360 px) yerel dosyadan çıkar, video kalır; biçim kartı ve tarz; tarza çevrilince video kalkar; diskte en çok 10 yükleme; başsızda kapalı', async () => {
  const dz = path.join(KOSU, 'veri-yukleme')
  const yk = path.join(dz, 'yuklenen')
  fs.mkdirSync(yk, { recursive: true })
  const kaynak = await sahteVideo({ cikti: path.join(KOSU, 'yukleme-kaynak.mp4'), sure: 6, en: 1920, boy: 1080, zemin: '0x405060' }) // yatay da çözümlenir
  const koy = ad => { fs.copyFileSync(kaynak, path.join(yk, ad)); return path.join(yk, ad) }
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte' })
  try {
    await s.ac()
    const tanim = (await s.istek('tools/list', {})).result.tools.find(t => t.name === 'yuklenen_ekle')
    dogru(tanim && tanim.inputSchema.required.join() === 'dosya', 'yuklenen_ekle tanımı')
    // yol kaçışı ve klasör dışı
    fs.writeFileSync(path.join(dz, 'disarida.mp4'), fs.readFileSync(kaynak))
    for (const dosya of ['../disarida.mp4', path.join(dz, 'disarida.mp4'), '/etc/hosts', 'alt/x.mp4']) {
      const r = await s.arac('yuklenen_ekle', { dosya })
      dogru(r.hata && r.veri.hata === 'GIRDI', `${dosya} → ${r.metin}`)
    }
    const yok = await s.arac('yuklenen_ekle', { dosya: 'yok.mp4' })
    dogru(yok.hata && yok.veri.hata === 'VIDEO_YOK', `olmayan dosya: ${yok.metin}`)
    const hh = await s.arac('yuklenen_ekle', { dosya: koy('h.mp4'), hesap: '@olmayan.hesap' })
    dogru(hh.hata && !fs.existsSync(path.join(yk, 'h.mp4')) && fs.existsSync(path.join(yk, 'reddedilen', 'h.mp4')), `olmayan hesap: ${hh.metin}`)
    fs.writeFileSync(path.join(yk, 'metin.mp4'), 'bu bir video değil')
    const mv = await s.arac('yuklenen_ekle', { dosya: path.join(yk, 'metin.mp4') })
    dogru(mv.hata && mv.veri.hata === 'VIDEO' && !fs.existsSync(path.join(yk, 'metin.mp4')) && fs.existsSync(path.join(yk, 'reddedilen', 'metin.mp4')), `video olmayan: ${mv.metin}`)
    const buyuk = path.join(yk, 'buyuk.mp4'); fs.writeFileSync(buyuk, ''); fs.truncateSync(buyuk, 51 * 1024 * 1024) // seyrek dosya
    const bv = await s.arac('yuklenen_ekle', { dosya: buyuk })
    dogru(bv.hata && bv.veri.hata === 'VIDEO' && /en çok 50 MB/.test(bv.veri.ileti) && !fs.existsSync(buyuk), `50 MB üstü: ${bv.metin}`)
    for (let i = 0; i < 4; i++) { const y = path.join(yk, `cop${i}.mp4`); fs.writeFileSync(y, 'x'); const z = new Date(Date.now() + (i + 1) * 60000); fs.utimesSync(y, z, z); await s.arac('yuklenen_ekle', { dosya: y }) }
    const rd = fs.readdirSync(path.join(yk, 'reddedilen'))
    dogru(rd.length === 5 && rd.includes('cop3.mp4') && rd.includes('cop0.mp4') && !rd.includes('h.mp4'), `reddedilen tavanı (son 5): ${rd.join(', ')}`)
    // geçerli yükleme
    const a = await s.arac('yuklenen_ekle', { dosya: koy('a.mp4') })
    dogru(!a.hata && /^yuklenen-/.test(a.veri.kimlik) && a.veri.cozunurluk === '1920x1080' && Math.abs(a.veri.sure - 6) < 0.6 && a.veri.ses === true && a.veri.hesap === null && /bulunan_kareleri/.test(a.veri.sonra), `yükleme: ${a.metin}`)
    const b = durumDosyasi(dz).bulunanlar.find(x => x.kimlik === a.veri.kimlik)
    dogru(b && b.kaynak === 'yukleme' && b.dosya === path.join(yk, 'a.mp4'), `kayıt: ${JSON.stringify(b)}`)
    const l = await s.arac('bulunanlari_listele', {})
    dogru(!l.hata && !l.veri.some(x => x.kimlik === a.veri.kimlik), 'yüklenen video trend listesine (bulunanlar) karıştı')
    // kareler
    const k = await s.arac('bulunan_kareleri', { kimlik: a.veri.kimlik })
    const g = k.icerik.filter(x => x.type === 'image')
    esit(g.length, 6, 'yüklenen videoda varsayılan kare')
    dogru(g.every(x => (jpegBoyut(x.data) || {}).en === 360), `kare genişliği ${JSON.stringify(g.map(x => jpegBoyut(x.data)))}`)
    dogru(fs.existsSync(path.join(yk, 'a.mp4')) && /video köprüde kalır/.test(k.veri.saklama), `video silindi ya da saklama metni: ${k.veri.saklama}`)
    const k8 = await s.arac('bulunan_kareleri', { kimlik: a.veri.kimlik, adet: 8 })
    esit(k8.icerik.filter(x => x.type === 'image').length, 8, 'en çok 8 kare')
    const gecici = path.join(dz, 'gecici')
    esit(fs.existsSync(gecici) ? fs.readdirSync(gecici).length : 0, 0, 'kare klasörü kaldı')
    // biçim kartı → tarz (hesap boş yüklemede istenen hesaba), video kalkar
    const kart = await s.arac('bicim_karti_yaz', { kimlik: a.veri.kimlik, kanca: 'ilk saniyede yakın çekim', kurgu: 'üç hızlı kesme, sonda ürün', sure: '6 sn' })
    dogru(!kart.hata, kart.metin)
    const tz = await s.arac('bulunandan_tarz', { kimlik: a.veri.kimlik, hesap: '@recla.app', ad: 'Yüklemeden üç kesme' })
    dogru(!tz.hata && tz.veri.kaynak.yukleme === true && !fs.existsSync(path.join(yk, 'a.mp4')), `tarz: ${tz.metin}`)
    const b2 = durumDosyasi(dz).bulunanlar.find(x => x.kimlik === a.veri.kimlik)
    dogru(b2.hesap === '@recla.app' && !b2.dosya && b2.durum === 'tarza_cevrildi', `tarzdan sonra kayıt: ${JSON.stringify(b2)}`)
    const kz = await s.arac('bulunan_kareleri', { kimlik: a.veri.kimlik })
    dogru(!kz.hata && /yeniden yükle/.test(kz.veri.not), `videosuz kayıtta kare: ${kz.metin}`)
    // hesaplı yükleme başka hesaba tarz olmaz
    const c = await s.arac('yuklenen_ekle', { dosya: koy('c.mp4'), hesap: '@recla.app' })
    await s.arac('bicim_karti_yaz', { kimlik: c.veri.kimlik, kurgu: 'tek plan' })
    const ct = await s.arac('bulunandan_tarz', { kimlik: c.veri.kimlik, hesap: '@pcssoft', ad: 'Başka hesap' })
    dogru(ct.hata && ct.veri.hata === 'GIRDI' && /yüklemesinden/.test(ct.veri.ileti), `başka hesaba tarz: ${ct.metin}`)
    // disk tavanı: 10'dan fazla yüklemede en eskinin videosu kalkar, kaydı kalır
    let son = null
    for (let i = 0; i < 10; i++) son = await s.arac('yuklenen_ekle', { dosya: koy(`t${i}.mp4`) })
    const d = durumDosyasi(dz)
    const diskte = d.bulunanlar.filter(x => x.kaynak === 'yukleme' && x.dosya)
    esit(diskte.length, 10, 'diskteki yükleme sayısı')
    dogru(son.veri.kaldirilan && son.veri.kaldirilan.includes(c.veri.kimlik) && !fs.existsSync(path.join(yk, 'c.mp4')), `en eski kalkmadı: ${son.metin}`)
    const cKayit = d.bulunanlar.find(x => x.kimlik === c.veri.kimlik)
    dogru(cKayit && cKayit.bicim_karti && /son 10 yükleme/.test(cKayit.not), 'kaldırılanın kaydı ya da kartı gitti')
    return 'klasör dışı, ../, mutlak yol, alt klasör GIRDI · olmayan VIDEO_YOK · olmayan hesap reddedildi, dosya reddedilen/ klasörüne taşındı · metin dosyası VIDEO ve reddedilen/ klasörüne taşındı · 51 MB VIDEO (en çok 50 MB) · reddedilen/ en yeni 5 dosyada kaldı · 6 sn 1920x1080 sesli kayıt, trend listesinde yok · 6 kare (360 px), adet 8 → 8, video kaldı, geçici boş · kart → tarz (hesap boşken istenen hesaba), video kalktı, sonra kare yok · hesaplı yükleme başka hesaba tarz olmadı · 11. yüklemede en eskinin videosu kalktı, kaydı ve kartı kaldı'
  } finally { s.kapat(); await s.cikis }
})

await sina('GÖRSEL · ekrandan yüklenen görsel ("bu tarzda", Mustafa 17 Kas): ffmpeg olmadan alınır; türü ve boyu dosyanın başından okunur, adı ne derse desin içteki türle alınır; 15 MB ve en-boy sınırı; görsel tek kare olarak kendi türüyle döner, köprüde kalır; büyük görsel ffmpeg yoksa nedeniyle döner; biçim kartı ve tarz', async () => {
  const dz = path.join(KOSU, 'veri-gorsel')
  const yk = path.join(dz, 'yuklenen')
  fs.mkdirSync(yk, { recursive: true })
  const koy = (ad, veri) => { fs.writeFileSync(path.join(yk, ad), veri); return path.join(yk, ad) }
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte', FFMPEG: path.join(KOSU, 'ffmpeg-yok') }) // ffmpeg yok
  try {
    await s.ac()
    const tanim = (await s.istek('tools/list', {})).result.tools.find(t => t.name === 'yuklenen_ekle')
    dogru(/görsel/.test(tanim.description), 'yuklenen_ekle tanımı görseli söylemiyor')
    const png = pngYap(64, 48)
    const a = await s.arac('yuklenen_ekle', { dosya: koy('a.png', png) })
    dogru(!a.hata && /^yuklenen-/.test(a.veri.kimlik) && a.veri.tur === 'gorsel' && a.veri.cozunurluk === '64x48' && a.veri.mime === 'image/png' && !('sure' in a.veri) && /görsele bak/.test(a.veri.sonra), `png: ${a.metin}`)
    const k = await s.arac('bulunan_kareleri', { kimlik: a.veri.kimlik })
    const g = k.icerik.filter(x => x.type === 'image')
    dogru(g.length === 1 && g[0].mimeType === 'image/png' && g[0].data === png.toString('base64'), `tek kare: ${k.metin}`)
    dogru(fs.existsSync(path.join(yk, 'a.png')) && /köprüde kalır/.test(k.veri.saklama), `görsel silindi: ${k.metin}`)
    const j = await s.arac('yuklenen_ekle', { dosya: koy('b.jpg', jpegBaslik(1080, 1350)), hesap: '@recla.app' })
    dogru(!j.hata && j.veri.cozunurluk === '1080x1350' && j.veri.mime === 'image/jpeg' && j.veri.hesap === '@recla.app', `jpg: ${j.metin}`)
    const w = await s.arac('yuklenen_ekle', { dosya: koy('c.webp', webpBaslik(300, 200)) })
    dogru(!w.hata && w.veri.cozunurluk === '300x200' && w.veri.mime === 'image/webp', `webp: ${w.metin}`)
    const kw = await s.arac('bulunan_kareleri', { kimlik: w.veri.kimlik })
    dogru(kw.icerik.filter(x => x.type === 'image').every(x => x.mimeType === 'image/webp'), 'webp türü')
    // adı .jpg ama içi png (siteler webp'yi .jpg adıyla verir): alınır, kayda ve Claude'a içteki tür gider
    const u = await s.arac('yuklenen_ekle', { dosya: koy('png-ama.jpg', png) })
    dogru(!u.hata && u.veri.mime === 'image/png' && fs.existsSync(path.join(yk, 'png-ama.jpg')), `ad uyuşmazlığı: ${u.metin}`)
    const ku = await s.arac('bulunan_kareleri', { kimlik: u.veri.kimlik })
    dogru(ku.icerik.filter(x => x.type === 'image').every(x => x.mimeType === 'image/png'), 'ad uyuşmazlığında tür')
    // en ya da boy 8000 pikselden büyük, ya da toplam 40 milyon pikselden çok: reddedilir (Claude reddeder, sohbet tıkanır)
    for (const [ad, en, boy] of [['dev.png', 60000, 60000], ['panorama.jpg', 12000, 1500], ['kare.png', 7000, 7000]]) {
      const v = await s.arac('yuklenen_ekle', { dosya: koy(ad, /png$/.test(ad) ? pngBaslik(en, boy) : jpegBaslik(en, boy)) })
      dogru(v.hata && v.veri.hata === 'GORSEL' && /çok büyük/.test(v.veri.ileti) && !/image\//.test(v.veri.ileti) && fs.existsSync(path.join(yk, 'reddedilen', ad)), `${ad} ${en}x${boy}: ${v.metin}`)
    }
    // görsel olmayan, 15 MB üstü: reddedilir, dosya reddedilen/ klasörüne taşınır
    const t = await s.arac('yuklenen_ekle', { dosya: koy('metin.png', 'bu bir görsel değil') })
    dogru(t.hata && t.veri.hata === 'GORSEL' && /görsel değil/.test(t.veri.ileti), `görsel olmayan: ${t.metin}`)
    const buyuk = koy('buyuk.jpg', ''); fs.truncateSync(buyuk, 16 * 1024 * 1024)
    const bv = await s.arac('yuklenen_ekle', { dosya: buyuk })
    dogru(bv.hata && bv.veri.hata === 'GORSEL' && /en çok 15 MB/.test(bv.veri.ileti) && !fs.existsSync(buyuk), `15 MB üstü: ${bv.metin}`)
    // 3,5 MB üstü geçerli görsel alınır; ffmpeg yoksa doğrudan gösterilmez, nedeni söylenir (uydurma kare yok)
    const iri = await s.arac('yuklenen_ekle', { dosya: koy('iri.png', pngYap(32, 32, { ek: 4 * 1024 * 1024 })) })
    dogru(!iri.hata, `iri görsel: ${iri.metin}`)
    const ki = await s.arac('bulunan_kareleri', { kimlik: iri.veri.kimlik })
    dogru(!ki.hata && !ki.icerik.some(x => x.type === 'image') && /küçültülemedi/.test(ki.veri.not), `iri görsel kare: ${ki.metin}`)
    // biçim kartı → tarz; tarza çevrilince görsel kalkar
    await s.arac('bicim_karti_yaz', { kimlik: a.veri.kimlik, isik: 'sıcak gün batımı', renk: 'turuncu', kompozisyon: 'ortada tek konu' })
    const tz = await s.arac('bulunandan_tarz', { kimlik: a.veri.kimlik, hesap: '@recla.app', ad: 'Görselden gün batımı' })
    dogru(!tz.hata && !fs.existsSync(path.join(yk, 'a.png')), `tarz: ${tz.metin}`)
    const d = durumDosyasi(dz)
    dogru(d.bulunanlar.filter(x => x.kaynak === 'yukleme').every(x => !x.yukleme || x.yukleme.tur === 'gorsel'), 'kayıt türü')
    return 'ffmpeg yokken png 64x48, jpg 1080x1350 (hesaplı), webp 300x200 alındı · tek kare kendi türüyle (png verisi aynen), görsel köprüde kaldı · adı .jpg içi png alındı (içteki türle) · 60000², 12000x1500, 7000² GORSEL · metin dosyası, 16 MB GORSEL ve reddedilen/ · 4 MB görsel alındı, ffmpeg yokken kare yerine neden · kart → tarz, görsel kalktı'
  } finally { s.kapat(); await s.cikis }
})

await sina('TARZ · ekrandaki Tarz bölümünün araçları: tarz_ekle notu saklar, tarzlari_listele notu verir; tarz_duraklat duraklatır ve yeniden açar; aynı ad (büyük küçük harf) ikinci kez eklenmez', async () => {
  const dz = path.join(KOSU, 'veri-tarz')
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: dz, HIGGSFIELD_KIP: 'sahte' })
  try {
    await s.ac()
    const e = await s.arac('tarz_ekle', { hesap: '@recla.app', ad: 'Sabah kahvesi', not: 'Sıcak ışık, yavaş kamera, kunduz kahve hazırlıyor' })
    dogru(!e.hata && e.veri.not === 'Sıcak ışık, yavaş kamera, kunduz kahve hazırlıyor', `ekle: ${e.metin}`)
    const notsuz = await s.arac('tarz_ekle', { hesap: '@recla.app', ad: 'Notsuz' })
    dogru(!notsuz.hata && notsuz.veri.not === '', `notsuz: ${notsuz.metin}`)
    const ik = await s.arac('tarz_ekle', { hesap: '@recla.app', ad: 'SABAH KAHVESİ' })
    dogru(ik.hata && /zaten var/.test(ik.veri.ileti), `aynı ad: ${ik.metin}`)
    const l = await s.arac('tarzlari_listele', { hesap: '@recla.app' })
    const t = l.veri.find(x => x.ad === 'Sabah kahvesi')
    dogru(t && /yavaş kamera/.test(t.not) && !t.duraklatildi, `liste: ${l.metin}`)
    const dr = await s.arac('tarz_duraklat', { hesap: '@recla.app', tarz: 'Sabah kahvesi', duraklat: true })
    dogru(!dr.hata && dr.veri.duraklatildi === true && durumDosyasi(dz).tarzlar['@recla.app'].find(x => x.ad === 'Sabah kahvesi').duraklatildi, `duraklat: ${dr.metin}`)
    const ac = await s.arac('tarz_duraklat', { hesap: '@recla.app', tarz: 'Sabah kahvesi', duraklat: false })
    dogru(!ac.hata && ac.veri.duraklatildi === false && !('duraklatildi' in durumDosyasi(dz).tarzlar['@recla.app'].find(x => x.ad === 'Sabah kahvesi')), `aç: ${ac.metin}`)
    return 'not saklandı ve listelendi · notsuz tarz boş notla · büyük harfli aynı ad reddedildi · duraklat → duraklatildi, aç → alan kalktı'
  } finally { s.kapat(); await s.cikis }
})

await sina('K08 · K9-D1 · simdi (sahte saat) yalnız sınama ortamında, taslak hiç şemada yok: üretimde ikisi de reddedilir, üretim olmaz', async () => {
  const s = mcpBaslat({ ...ORTAM, PAYLASIM_SINAMA: '', PAYLASIM_VERI: path.join(KOSU, 'veri-k08'), HIGGSFIELD_KIP: 'sahte' })
  try {
    await s.ac()
    const l = await s.istek('tools/list', {})
    const sema = ad => l.result.tools.find(t => t.name === ad).inputSchema.properties
    dogru(!('simdi' in sema('takvimi_isle')) && !('simdi' in sema('bulucu_tara')), 'üretim şemasında simdi var')
    const r = await s.arac('takvimi_isle', { simdi: '2030-01-07T12:00:00' })
    dogru(r.hata && r.veri.hata === 'GIRDI' && /yalnız sınamada/.test(r.veri.ileti), r.metin)
    const q = await s.arac('onay_kuyrugu', {})
    esit(Object.values(q.veri).flat().length, 0, 'sahte saatle video üretildi')
    dogru('simdi' in araclar.find(t => t.name === 'takvimi_isle').inputSchema.properties, 'sınama sunucusunda simdi yok')
    // K9-D1: taslak şemada yok; üretimde verilirse kredi düşmeden GIRDI, kuyruk boş kalır
    dogru(!('taslak' in sema('video_uret')), 'üretim şemasında taslak var')
    const t = await s.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', taslak: true })
    dogru(t.hata && t.veri.hata === 'GIRDI' && /taslak seçeneği almaz/.test(t.veri.ileti), t.metin)
    esit(Object.values((await s.arac('onay_kuyrugu', {})).veri).flat().length, 0, 'taslak isteğiyle video üretildi')
  } finally { s.kapat(); await s.cikis }
  return 'üretim sunucusu: şemada simdi ve taslak yok, ikisi de verilince GIRDI, kuyruk boş'
})

// ---- Higgsfield CLI kipi: sahte CLI ile (kredi yok, ağ yok) ----
await sina('Higgsfield CLI kurulu değilse anlaşılır yol gösterir', async () => {
  const hf = higgsfield({ kip: 'cli', cli: '/yok/higgsfield', ciktiDizini: path.join(VERI_D, 'uretim') })
  let hata = null
  try { await hf.maliyet({ sure: 8 }) } catch (e) { hata = e }
  dogru(hata && hata.kod === 'HF_CLI_YOK' && /npm i -g @higgsfield\/cli/.test(hata.message), `gelen: ${hata && hata.kod} ${hata && hata.message}`)
})

const HF_DURUM = path.join(KOSU, 'sahte-hf-durum.json'), HF_KAYIT = path.join(KOSU, 'sahte-hf-kayit.jsonl'), HF_CLI = path.join(KOSU, 'higgsfield'), HF_ARIZA = path.join(KOSU, 'sahte-hf-ariza.json')
fs.writeFileSync(HF_CLI, `#!/bin/sh\nexec '${process.execPath}' '${path.join(KOK, 'sahte-higgsfield.mjs')}' "$@"\n`)
fs.chmodSync(HF_CLI, 0o755)
Object.assign(process.env, { SAHTE_HF_DURUM: HF_DURUM, SAHTE_HF_KAYIT: HF_KAYIT, SAHTE_HF_SONUC_TABAN: adres, SAHTE_HF_ARIZA_DOSYASI: HF_ARIZA })
fs.writeFileSync(HF_ARIZA, '{}')
const hfCli = () => higgsfield({ kip: 'cli', cli: HF_CLI, ciktiDizini: path.join(VERI_D, 'cli-uretim'), sorguAraligi: 20, ilkBekleme: 0, beklemeSiniri: 10000 })
const hfKayit = () => (fs.existsSync(HF_KAYIT) ? fs.readFileSync(HF_KAYIT, 'utf8').trim().split('\n').filter(Boolean).map(s => JSON.parse(s).argv) : [])
const bayrak = (a, ad) => { const i = a.indexOf(ad); return i >= 0 ? a[i + 1] : undefined }
const creates = () => hfKayit().filter(x => x[1] === 'create').length

await sina('Higgsfield CLI kipi (sahte CLI): gerçek bayraklar, JSON alanları, taslak → kesinleştir', async () => {
  const hf = hfCli()
  const once = hfKayit().length
  const t = await hf.taslak({ istem: 'Kunduz gece masada.\n\nEkran ışığı yüzünde.', sure: 8, referanslar: [KUNDUZ], etiket: 'Neon gece' })
  const a = hfKayit().slice(once)
  esit(a.map(x => x[1]).join(','), 'cost,create,get,get', 'çağrı sırası (maliyet → gönder → sorgu)')
  const [cost, create] = a
  esit(JSON.stringify(cost.slice(2)), JSON.stringify(create.slice(2)), 'cost ile create aynı argümanlar')
  esit(create[2], 'seedance_2_5', 'model (job_set_type)')
  for (const [ad, deger] of [['--mode', 'omni_reference'], ['--image-references', KUNDUZ], ['--aspect_ratio', '9:16'], ['--duration', '8'], ['--resolution', '1080p'], ['--generate_audio', 'true'], ['--bitrate_mode', 'high'], ['--draft', 'true']]) esit(bayrak(create, ad), deger, ad)
  dogru(create.includes('--json') && create.includes('--no-color') && !create.includes('--wait'), 'create --json --no-color (--wait yok) değil')
  esit(bayrak(create, '--prompt'), 'Kunduz gece masada. / Ekran ışığı yüzünde.', 'istem tek satır (#94)')
  dogru(!create.some(x => /^4k$/i.test(x)), '4k gönderildi')
  const isler1 = JSON.parse(fs.readFileSync(HF_DURUM, 'utf8')).isler
  esit(t.taslak_kimligi, Object.keys(isler1).find(id => isler1[id].params.draft), 'iş kimliği create çıktısından (["<id>"])')
  esit(t.kredi, 24, 'kredi: cost çıktısının credits alanı')
  dogru(fs.existsSync(t.dosya) && fs.statSync(t.dosya).size > 1000, 'result_url indirilmedi')
  const once2 = hfKayit().length
  const k = await hf.kesinlestir({ taslakKimligi: t.taslak_kimligi })
  const c2 = hfKayit().slice(once2).find(x => x[1] === 'create')
  esit(bayrak(c2, '--draft_job_id'), t.taslak_kimligi, '--draft_job_id')
  esit(bayrak(c2, '--resolution'), '1080p', 'son hâl çözünürlüğü')
  dogru(!c2.includes('--draft') && !c2.includes('--duration'), 'son hâlde --draft ya da --duration gitti')
  esit(k.kredi, 128, 'son hâl kredisi (taslağın 8 sn × 16)')
  esit(JSON.parse(fs.readFileSync(HF_DURUM, 'utf8')).isler[k.is_kimligi].status, 'completed', 'status alanı')
  esit(hf.isler()[t.taslak_kimligi].kesinlesen, k.is_kimligi, 'iş defteri: taslak → son hâl')
  const once3 = hfKayit().length
  const k2 = await hf.kesinlestir({ taslakKimligi: t.taslak_kimligi })
  dogru(k2.zaten && k2.dosya === k.dosya, 'ikinci kesinleştirme yeni iş açtı')
  esit(hfKayit().length, once3, 'ikinci kesinleştirmede CLI çağrıldı')
  return `create seedance_2_5 --mode omni_reference --aspect_ratio 9:16 --resolution 1080p --bitrate_mode high --draft true · son hâl --draft_job_id · kredi ${t.kredi} + ${k.kredi}`
})

await sina('Higgsfield CLI hataları: oturum → HF_OTURUM, nsfw → HF_ICERIK, belirsiz gönderim yeniden gönderilmez, URL referans → HF_AYAR', async () => {
  const dene = async (ariza, fn) => { process.env.SAHTE_HF_ARIZA = ariza; try { await fn(); return null } catch (e) { return e } finally { delete process.env.SAHTE_HF_ARIZA } }
  const hf = hfCli()
  const e1 = await dene('oturum', () => hf.taslak({ istem: 'x', sure: 4, etiket: 'a' }))
  dogru(e1 && e1.kod === 'HF_OTURUM' && /higgsfield auth login/.test(e1.message), `oturum: ${e1 && e1.kod}`)
  const e2 = await dene('icerik', () => hf.uret({ istem: 'x', sure: 4, etiket: 'a' }))
  dogru(e2 && e2.kod === 'HF_ICERIK' && /nsfw/.test(e2.message), `içerik: ${e2 && e2.kod}`)
  const once = hfKayit().filter(x => x[1] === 'create').length
  const e3 = await dene('belirsiz', () => hf.uret({ istem: 'x', sure: 4, etiket: 'a' }))
  dogru(e3 && e3.kod === 'HF_BELIRSIZ' && /generate list/.test(e3.message), `belirsiz: ${e3 && e3.kod}`)
  esit(hfKayit().filter(x => x[1] === 'create').length, once + 1, 'belirsiz gönderim yeniden denendi')
  const e4 = await dene('', () => hf.taslak({ istem: 'x', sure: 4, referanslar: ['https://ornek.invalid/kunduz.png'], etiket: 'a' }))
  dogru(e4 && e4.kod === 'HF_AYAR' && /neither a UUID/.test(e4.message), `URL referans: ${e4 && e4.kod}`)
})

await sina('K03 · get bir kez geçici hata (HTTP 503) verirse bekleme sürer, tek create ile biter; bekleme dolan iş aynı istekte yeniden gönderilmez, sürdürülür', async () => {
  fs.writeFileSync(HF_ARIZA, JSON.stringify({ get_gecici: 1 }))
  const hf = hfCli()
  const c0 = creates(), g0 = hfKayit().filter(x => x[1] === 'get').length
  const t = await hf.taslak({ istem: 'Sınama: get bir kez 503', sure: 4, referanslar: [KUNDUZ], etiket: 'a' })
  fs.writeFileSync(HF_ARIZA, '{}')
  esit(creates(), c0 + 1, 'create sayısı (503 sonrası)')
  dogru(fs.existsSync(t.dosya), 'video indirilmedi')
  const getler = hfKayit().filter(x => x[1] === 'get').length - g0
  dogru(getler >= 3, `get sayısı ${getler} (biri 503, sonra tamamlanana dek)`)
  fs.writeFileSync(HF_ARIZA, JSON.stringify({ sorgu_gereken: 100000 }))
  const kisa = higgsfield({ kip: 'cli', cli: HF_CLI, ciktiDizini: path.join(VERI_D, 'cli-uretim'), sorguAraligi: 20, ilkBekleme: 0, beklemeSiniri: 300 })
  let h = null
  try { await kisa.uret({ istem: 'Sınama: bekleme dolar', sure: 4, referanslar: [KUNDUZ] }) } catch (e) { h = e }
  dogru(h && h.kod === 'HF_ZAMAN' && h.ayrinti.asama === 'sonra', `bekleme: ${h && h.kod}`)
  fs.writeFileSync(HF_ARIZA, '{}')
  const c1 = creates()
  const u = await kisa.uret({ istem: 'Sınama: bekleme dolar', sure: 4, referanslar: [KUNDUZ] })
  esit(creates(), c1, 'aynı istekte yarım iş yeniden gönderildi')
  dogru(fs.existsSync(u.dosya), 'sürdürülen iş indirilmedi')
  return `503 sonrası ${getler} get, 1 create · bekleme doldu (HF_ZAMAN, iş açık) → aynı istek 0 create ile bitti`
})

await sina('K03 · Kredi tavanı: iş başı ve gün başı tavan aşılırsa gönderilmez (cost alınır, create yok); sahte kipte de', async () => {
  const hf = higgsfield({ kip: 'cli', cli: HF_CLI, ciktiDizini: path.join(VERI_D, 'tavan-uretim'), sorguAraligi: 20, ilkBekleme: 0, beklemeSiniri: 10000, isTavani: 100, gunTavani: 150 })
  const c0 = creates()
  let e1 = null
  try { await hf.uret({ istem: 'Tavan: iş başı', sure: 8, referanslar: [KUNDUZ] }) } catch (e) { e1 = e }
  dogru(e1 && e1.kod === 'HF_TAVAN' && /iş başı tavan 100/.test(e1.message), `iş tavanı: ${e1 && e1.kod} ${e1 && e1.message}`)
  esit(creates(), c0, 'iş tavanı aşılınca create yapıldı')
  await hf.taslak({ istem: 'Tavan: taslak', sure: 8, referanslar: [KUNDUZ] }) // 24
  await hf.uret({ istem: 'Tavan: kısa', sure: 6, referanslar: [KUNDUZ] }) // 96 → 120
  let e2 = null
  try { await hf.taslak({ istem: 'Tavan: gün', sure: 12, referanslar: [KUNDUZ] }) } catch (e) { e2 = e } // 36 → 156 > 150
  dogru(e2 && e2.kod === 'HF_TAVAN' && /gün tavanı 150/.test(e2.message), `gün tavanı: ${e2 && e2.kod} ${e2 && e2.message}`)
  esit(creates(), c0 + 2, 'create sayısı')
  esit(hf.gunHarcanan(), 120, 'bugün gönderilen kredi')
  const hs = higgsfield({ kip: 'sahte', ciktiDizini: path.join(VERI_D, 'tavan-sahte'), isTavani: 50 })
  let e3 = null
  try { await hs.uret({ istem: 'x', sure: 8 }) } catch (e) { e3 = e }
  dogru(e3 && e3.kod === 'HF_TAVAN', `sahte kip: ${e3 && e3.kod}`)
  dogru(!fs.readdirSync(path.join(VERI_D, 'tavan-sahte')).some(f => f.endsWith('.mp4')), 'tavan aşılınca sahte video üretildi')
  return 'iş tavanı 100: 128 gönderilmedi · gün tavanı 150: 24 + 96 gitti, 36 gönderilmedi · sahte kipte de'
})

await sina('Çok kiracı · platform kredi defteri: işletmelerin ayrı defterleri tek Higgsfield girişinin ortak gün tavanına da sayılır (denetçi B1)', async () => {
  const once = { d: process.env.HIGGSFIELD_ORTAK_DEFTER, t: process.env.HIGGSFIELD_PLATFORM_GUN_TAVANI }
  process.env.HIGGSFIELD_ORTAK_DEFTER = path.join(VERI_D, 'ortak-defter'); process.env.HIGGSFIELD_PLATFORM_GUN_TAVANI = '200'
  try {
    const a = higgsfield({ kip: 'sahte', ciktiDizini: path.join(VERI_D, 'kiraci-a', 'uretim') })
    const b = higgsfield({ kip: 'sahte', ciktiDizini: path.join(VERI_D, 'kiraci-b', 'uretim') })
    await a.uret({ istem: 'a', sure: 6 }) // 96
    await b.uret({ istem: 'b', sure: 6 }) // 96 → platform 192
    let e = null
    try { await b.uret({ istem: 'b2', sure: 6 }) } catch (x) { e = x } // 288 > 200
    dogru(e && e.kod === 'HF_TAVAN' && e.ayrinti && e.ayrinti.platform === true || (e && e.kod === 'HF_TAVAN' && /platform gün tavanı 200/.test(e.message)), `platform tavanı: ${e && e.kod} ${e && e.message}`)
    esit(b.gunHarcanan(), 96, 'b işletmesinin kendi defteri')
    esit(a.gunHarcanan(), 96, 'a işletmesinin kendi defteri')
  } finally {
    if (once.d == null) delete process.env.HIGGSFIELD_ORTAK_DEFTER; else process.env.HIGGSFIELD_ORTAK_DEFTER = once.d
    if (once.t == null) delete process.env.HIGGSFIELD_PLATFORM_GUN_TAVANI; else process.env.HIGGSFIELD_PLATFORM_GUN_TAVANI = once.t
  }
  return 'a 96 + b 96 = 192 · üçüncü 96 platform tavanı 200\'ü aşar, gönderilmedi · işletme defterleri ayrı'
})

await sina('Higgsfield sahte kip: taslak 480x854, son hâl 1080x1920, krediler ayrı; 7 günü geçen taslak kesinleşmez', async () => {
  const hf = higgsfield({ kip: 'sahte', ciktiDizini: path.join(VERI_D, 'sahte-uretim') })
  const t = await hf.taslak({ istem: 'x', sure: 4, etiket: 'Kunduz günlüğü' })
  esit(t.cozunurluk, '480x854', 'taslak')
  esit(t.kredi, 12, 'taslak kredisi (4 sn × 3)')
  let h = null
  try { await hf.kesinlestir({ taslakKimligi: t.taslak_kimligi, simdi: new Date(Date.now() + 8 * 86400000) }) } catch (e) { h = e }
  dogru(h && h.kod === 'HF_TASLAK_SURESI', `gelen: ${h && h.kod}`)
  const k = await hf.kesinlestir({ taslakKimligi: t.taslak_kimligi })
  esit(k.cozunurluk, '1080x1920', 'son hâl')
  esit(k.kredi, 64, 'son hâl kredisi (4 sn × 16)')
  const k2 = await hf.kesinlestir({ taslakKimligi: t.taslak_kimligi })
  dogru(k2.zaten && k2.dosya === k.dosya, 'aynı taslak ikinci kez kesinleşti')
})

// ---- İki süreç ve CLI kipli sunucular: A ve B aynı veri klasörünü ve aynı sahte CLI durumunu paylaşır ----
const VERI_2 = path.join(KOSU, 'veri-iki-surec')
const HFB = { durum: path.join(KOSU, 'sahte-hf-durum-b.json'), kayit: path.join(KOSU, 'sahte-hf-kayit-b.jsonl'), ariza: path.join(KOSU, 'sahte-hf-ariza-b.json') }
const arizaB = a => fs.writeFileSync(HFB.ariza, JSON.stringify(a))
arizaB({})
const CLI_ORTAM = { ...ORTAM, PAYLASIM_VERI: VERI_2, HIGGSFIELD_KIP: 'cli', HIGGSFIELD_CLI: HF_CLI, HIGGSFIELD_SORGU_ARALIGI: '30', HIGGSFIELD_ILK_BEKLEME: '0', HIGGSFIELD_GUN_TAVANI: '1000000', SAHTE_HF_DURUM: HFB.durum, SAHTE_HF_KAYIT: HFB.kayit, SAHTE_HF_SONUC_TABAN: adres, SAHTE_HF_ARIZA_DOSYASI: HFB.ariza }
const A = mcpBaslat({ ...CLI_ORTAM, HIGGSFIELD_BEKLEME: '20000' })
const B = mcpBaslat({ ...CLI_ORTAM, HIGGSFIELD_BEKLEME: '2000' })
await A.ac(); await B.ac()
const hfKayitB = () => (fs.existsSync(HFB.kayit) ? fs.readFileSync(HFB.kayit, 'utf8').trim().split('\n').filter(Boolean).map(x => JSON.parse(x).argv) : [])
const createsB = () => hfKayitB().filter(x => x[1] === 'create').length
const isSayisiB = () => (fs.existsSync(HFB.durum) ? Object.keys(JSON.parse(fs.readFileSync(HFB.durum, 'utf8')).isler).length : 0)

await sina('K02 · Süreçler arası kilit: iki sunucu aynı veriye aynı anda 20 yazım yapınca hiçbiri kaybolmaz', async () => {
  const isler = []
  for (let i = 0; i < 10; i++) { isler.push(A.arac('tarz_ekle', { hesap: '@pcssoft', ad: `A tarzı ${i}`, sure: 5 })); isler.push(B.arac('tarz_ekle', { hesap: '@pcssoft', ad: `B tarzı ${i}`, sure: 5 })) }
  const r = await Promise.all(isler)
  dogru(r.every(x => !x.hata), r.filter(x => x.hata).map(x => x.metin).join(' | '))
  const t = await B.arac('tarzlari_listele', { hesap: '@pcssoft' })
  esit(t.veri.filter(x => /^[AB] tarzı \d$/.test(x.ad)).length, 20, 'kalıcı yazım sayısı')
  const d = durumDosyasi(VERI_2)
  dogru(d.yazim_no >= 20, `yazım sayacı ${d.yazim_no}`)
  return `20/20 yazım kalıcı · yazım sayacı ${d.yazim_no}`
})

await sina('K02 · Yazım sayacı: bayat kopya yazılamaz (DURUM_CAKISMA), yeni değişiklik ezilmez', async () => {
  const eski = process.env.PAYLASIM_VERI
  process.env.PAYLASIM_VERI = path.join(KOSU, 'veri-sayac')
  try {
    const bayat = durumOku()
    durumIslem(d => { d.not = 'yeni yazım' })
    bayat.not = 'bayat yazım'
    let h = null
    try { durumYaz(bayat) } catch (e) { h = e }
    dogru(h && h.kod === 'DURUM_CAKISMA', `gelen: ${h && h.kod}`)
    esit(durumOku().not, 'yeni yazım', 'bayat kopya yeni değişikliği ezdi')
  } finally { process.env.PAYLASIM_VERI = eski }
})

await sina('K02 · İki süreç: A\'da uzun üretim sürerken B\'de verilen ret ezilmez; reddedilen video takvimle paylaşılmaz', async () => {
  const v = await B.arac('video_uret', { hesap: '@recla.app', tarz: 'Kunduz günlüğü', yerler: ['instagram'], saat: '2026-11-18T03:00:00', zorla: true })
  dogru(!v.hata, v.metin)
  const o = await B.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
  dogru(!o.hata && o.veri.durum === 'onaylandi', o.metin)
  arizaB({ sorgu_gereken: 15 })
  const uzun = A.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', yerler: ['instagram'] })
  dogru(await bekleKosul(() => durumDosyasi(VERI_2).kuyruk.some(x => x.durum === 'uretiliyor'), 10000), 'A\'nın üretimi başlamadı')
  const red = await B.arac('reddet', { kuyruk_kimligi: v.veri.kimlik, neden: 'eşzamanlılık sınaması' })
  dogru(!red.hata && red.veri.durum === 'reddedildi', red.metin)
  dogru(durumDosyasi(VERI_2).kuyruk.some(x => x.durum === 'uretiliyor'), 'ret A\'nın üretimi bitmeden verilmedi (sınama anlamını yitirdi)')
  const u = await uzun
  arizaB({})
  dogru(!u.hata && u.veri.durum === 'onay_bekliyor', u.metin)
  esit(durumDosyasi(VERI_2).kuyruk.find(x => x.kimlik === v.veri.kimlik).durum, 'reddedildi', 'uzun üretim reddi ezdi')
  const ig0 = igKapsayicilar(IG_RECLA).length
  const t = await B.arac('takvimi_isle', { simdi: '2026-11-18T03:30:00' })
  dogru(!t.hata && !t.veri.olaylar.some(x => x.kimlik === v.veri.kimlik), JSON.stringify(t.veri.olaylar))
  esit(igKapsayicilar(IG_RECLA).length, ig0, 'reddedilen video paylaşıldı')
  return `A üretimi ${u.veri.kimlik} sürerken B reddetti; A bitince ret kalıcı, takvim paylaşmadı`
})

await sina('K02 · İki süreç aynı videoyu aynı anda paylaşamaz: tek yayın', async () => {
  const v = await B.arac('video_uret', { hesap: '@recla.app', tarz: 'Ürün tanıtımı', yerler: ['instagram'] })
  const o = await B.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
  dogru(!v.hata && !o.hata, `${v.metin} ${o.metin}`)
  const y0 = igYayinlar().length
  const [p1, p2] = await Promise.all([A.arac('paylas', { kuyruk_kimligi: v.veri.kimlik }), B.arac('paylas', { kuyruk_kimligi: v.veri.kimlik })])
  esit(igYayinlar().length, y0 + 1, 'Instagram yayın sayısı')
  const paylasan = [p1, p2].filter(x => !x.hata && x.veri.durum === 'paylasildi' && !x.veri.zaten)
  esit(paylasan.length, 1, `paylaşan süreç sayısı (${p1.metin.slice(0, 120)} | ${p2.metin.slice(0, 120)})`)
  return [p1, p2].map(x => (x.hata ? x.veri.hata : x.veri.zaten ? 'zaten' : x.veri.durum)).join(' · ')
})

await sina('K05 · Higgsfield biçimi değiştirirse (adjustments) otomatik hesapta da onaysız paylaşılmaz; kuyrukta uyarı ve süre görünür', async () => {
  const k = await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false })
  dogru(!k.hata, k.metin)
  try {
    arizaB({ ayarlama: { kalan: 1, deger: { resolution: '720p' } } })
    const v = await B.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı' })
    arizaB({})
    dogru(!v.hata && v.veri.durum === 'bicim_degisti' && (v.veri.uyarilar || []).some(u => /resolution/.test(u)), v.metin)
    const once = meta.kayit.length
    const p = await B.arac('paylas', { kuyruk_kimligi: v.veri.kimlik })
    dogru(p.hata && p.veri.hata === 'BICIM_DEGISTI', p.metin)
    esit(meta.kayit.length, once, 'biçimi değişmiş videoyla Meta\'ya istek gitti')
    const q = await B.arac('onay_kuyrugu', { hesap: '@pcssoft' })
    const satir = q.veri.bekleyen.find(x => x.kimlik === v.veri.kimlik)
    dogru(satir && satir.durum === 'bicim_degisti' && satir.uyarilar.length && satir.sure === 10, `kuyruk satırı ${JSON.stringify(satir)}`)
    const o = await B.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
    dogru(!o.hata && o.veri.durum === 'onaylandi', o.metin)
    const p2 = await B.arac('paylas', { kuyruk_kimligi: v.veri.kimlik })
    dogru(!p2.hata && p2.veri.durum === 'paylasildi', p2.metin)
  } finally { await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true }) }
  return 'adjustments resolution → bicim_degisti · paylas BICIM_DEGISTI, Meta\'ya istek yok · insan onayından sonra paylaşıldı'
})

await sina('K05 · Kesinleşen 1080p\'de biçim değişirse onayla Meta\'da zamanlamaz, ikinci onay ister (yeni iş açmadan)', async () => {
  const v = await B.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', yerler: ['instagram', 'facebook'], saat: yarinSaat(7), taslak: true, zorla: true })
  dogru(!v.hata && v.veri.durum === 'onay_bekliyor', v.metin)
  arizaB({ ayarlama: { kalan: 1, deger: { aspect_ratio: '16:9' } } })
  const fb0 = fbBitisler().length, c0 = createsB()
  const o = await B.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
  arizaB({})
  dogru(!o.hata && o.veri.durum === 'bicim_degisti' && /ikinci onay/.test(o.veri.zamanlama.not || '') && o.veri.kesinlestirme.bicim_degisti.includes('aspect_ratio'), o.metin)
  esit(fbBitisler().length, fb0, 'biçimi değişen video Meta\'da zamanlandı')
  const o2 = await B.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
  dogru(!o2.hata && o2.veri.durum === 'onaylandi' && /SCHEDULED/.test(o2.veri.zamanlama.facebook || ''), o2.metin)
  esit(fbBitisler().length, fb0 + 1, 'ikinci onayda zamanlanmadı')
  esit(createsB(), c0 + 1, 'ikinci onay yeni Higgsfield işi açtı')
  const red = await B.arac('reddet', { kuyruk_kimligi: v.veri.kimlik, neden: 'sınama: temizlik' })
  dogru(!red.hata && red.veri.facebook_kaldirildi, red.metin)
  return 'kesinleşmede aspect_ratio değişti → zamanlanmadı · ikinci onay → SCHEDULED · ret → kaldırıldı'
})

await sina('K03 · Ödenmiş taslaktan sonra son hâl tahmini (generate cost) düşerse taslak sahipsiz kalmaz: kuyrukta, uyarıyla', async () => {
  arizaB({ cost_gecici: { atla: 1, kalan: 1 } })
  const v = await B.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', yerler: ['instagram'], taslak: true })
  arizaB({})
  dogru(!v.hata && v.veri.durum === 'onay_bekliyor' && v.veri.kredi.taslak === 24 && v.veri.kredi.son_tahmini === null && (v.veri.uyarilar || []).some(u => /tahmini alınamadı/.test(u)), v.metin)
  return v.veri.uyarilar.join(' · ')
})

await sina('K04 · Takvim: bir saatin üretim hatası (HF_OTURUM) turu durdurmaz; saati gelmiş onaylı video aynı turda paylaşılır; o saat sonraki turda yeniden denenir', async () => {
  const v = await B.arac('video_uret', { hesap: '@recla.app', tarz: 'Kunduz günlüğü', yerler: ['instagram'], saat: '2026-11-20T11:40:00', zorla: true })
  const o = await B.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
  dogru(!v.hata && !o.hata, `${v.metin} ${o.metin}`)
  arizaB({ oturum: 1 })
  const ig0 = igKapsayicilar(IG_RECLA).length
  const t1 = await B.arac('takvimi_isle', { simdi: '2026-11-20T11:45:00' })
  arizaB({})
  const h = t1.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-11-20|12:00')
  dogru(h && h.olay === 'hata' && h.kod === 'HF_OTURUM', `saat hatası: ${JSON.stringify(t1.veri.olaylar)}`)
  const p = t1.veri.olaylar.find(x => x.kimlik === v.veri.kimlik)
  dogru(p && p.olay === 'paylasildi' && p.durum === 'paylasildi', `onaylı video aynı turda paylaşılmadı: ${JSON.stringify(t1.veri.olaylar)}`)
  esit(igKapsayicilar(IG_RECLA).length, ig0 + 1, 'Instagram yayını')
  const t2 = await B.arac('takvimi_isle', { simdi: '2026-11-20T11:50:00' })
  const y = t2.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-11-20|12:00')
  dogru(y && y.olay === 'yeniden_uretildi' && y.durum === 'onay_bekliyor', `yeniden deneme: ${JSON.stringify(t2.veri.olaylar)}`)
  return '11:45: 12:00 HF_OTURUM, 11:40 videosu aynı turda paylaşıldı · 11:50: 12:00 yeniden üretildi'
})

await sina('K03 · Takvim: create belirsiz bitti ama iş açıldıysa generate list ile bulunur; iki turda yeniden gönderim yok', async () => {
  arizaB({ create_belirsiz_acildi: 1 })
  const c0 = createsB(), i0 = isSayisiB(), l0 = hfKayitB().filter(x => x[1] === 'list').length
  const t1 = await B.arac('takvimi_isle', { simdi: '2026-11-23T11:45:00' })
  const u = t1.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-11-23|12:00')
  dogru(u && u.olay === 'uretildi' && u.durum === 'onay_bekliyor', JSON.stringify(t1.veri.olaylar))
  await B.arac('takvimi_isle', { simdi: '2026-11-23T11:50:00' })
  arizaB({})
  esit(createsB() - c0, 2, 'create sayısı (12:00 belirsiz-açıldı 1 + 12:30 olağan 1, iki turda)')
  esit(isSayisiB() - i0, 2, 'sunucudaki iş sayısı')
  dogru(hfKayitB().filter(x => x[1] === 'list').length > l0, 'mutabakat için generate list çağrılmadı')
  return '12:00 create belirsiz → generate list ile eşleşti → onay_bekliyor · 11:50 turunda yeniden gönderim yok'
})

await sina('K03 · Takvim: create belirsiz ve iş açılmadıysa yeniden gönderilmez (uretim_belirsiz); yeniden gönderim yalnız insan onaylı araçla', async () => {
  arizaB({ create_belirsiz: 1 })
  const c0 = createsB()
  const t1 = await B.arac('takvimi_isle', { simdi: '2026-11-24T11:45:00' })
  const u = t1.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-11-24|12:00')
  dogru(u && u.olay === 'hata' && u.kod === 'HF_BELIRSIZ' && u.kimlik, JSON.stringify(t1.veri.olaylar))
  await B.arac('takvimi_isle', { simdi: '2026-11-24T11:50:00' })
  arizaB({})
  esit(createsB() - c0, 2, 'create sayısı (12:00 belirsiz 1 + 12:30 olağan 1; ikinci turda yeniden gönderim yok)')
  const q = await B.arac('onay_kuyrugu', { hesap: '@recla.app' })
  const satir = q.veri.sorunlu.find(x => x.kimlik === u.kimlik)
  dogru(satir && satir.durum === 'uretim_belirsiz', `kuyruk: ${JSON.stringify(satir)}`)
  const y = await B.arac('uretimi_yeniden_gonder', { kuyruk_kimligi: u.kimlik })
  dogru(!y.hata && y.veri.durum === 'onay_bekliyor', y.metin)
  esit(createsB() - c0, 3, 'insan onayıyla tek yeni create')
  return '12:00 belirsiz → uretim_belirsiz · 11:50 turu göndermedi · uretimi_yeniden_gonder → 1 create'
})

await sina('K03 · Higgsfield beklemesi dolarsa iş yeniden gönderilmez; takvim turu yarım işi tek sorguyla sürdürür', async () => {
  arizaB({ sorgu_gereken: 100000 })
  const c0 = createsB()
  const v = await B.arac('video_uret', { hesap: '@recla.app', tarz: 'Ürün tanıtımı', yerler: ['instagram'] })
  dogru(v.hata && v.veri.hata === 'HF_ZAMAN' && v.veri.kuyruk_durumu === 'uretiliyor' && v.veri.kuyruk_kimligi, v.metin)
  arizaB({})
  const t = await B.arac('takvimi_isle', { simdi: '2026-11-25T03:00:00' })
  const s = t.veri.olaylar.find(x => x.kimlik === v.veri.kuyruk_kimligi)
  dogru(s && s.olay === 'uretim_surduruldu' && s.durum === 'onay_bekliyor', JSON.stringify(t.veri.olaylar))
  esit(createsB(), c0 + 1, 'yarım iş yeniden gönderildi')
  return 'HF_ZAMAN → kuyrukta uretiliyor · sonraki tur tek get ile bitirdi · 1 create'
})

// ---- Bulucu ----
await sina('Bulucu: izlenen hesap ekler, yineleneni reddeder', async () => {
  for (const k of ['@ornek.hesap', 'diger.hesap', 'kisisel.hesap']) { const r = await mcp.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: k }); dogru(!r.hata, r.metin) }
  const r = await mcp.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'ornek.hesap' })
  dogru(r.hata, 'yinelenen izlenen kabul edildi')
})

await sina('Bulucu: tarar; hatalı hesap taramayı durdurmaz', async () => {
  const r = await mcp.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2026-11-18T08:00:00Z' })
  dogru(!r.hata, r.metin)
  esit(r.veri.taranan, 2, 'taranan hesap')
  esit(r.veri.hata.length, 1, 'hatalı hesap sayısı')
  dogru(r.veri.yeni >= 6, `yeni bulunan ${r.veri.yeni}`)
  return `${r.veri.yeni} yeni hit, 1 hesap hatalı (kişisel)`
})

let bulunanlarListe = []
await sina('D6 · Bulucu: 3 taramadan az evre veri_az; üçüncü taramada (3 anlıkla) yükselen video öne çıkar', async () => {
  const r = await mcp.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2026-11-18T10:00:00Z' })
  dogru(!r.hata && r.veri.guncellenen >= 6, r.metin)
  const l2 = await mcp.arac('bulunanlari_listele', { hesap: '@recla.app' })
  dogru(l2.veri.length >= 6 && l2.veri.every(b => b.evre === 'veri_az' && b.tarama === 2), `2 taramada evre yazıldı: ${JSON.stringify(l2.veri.map(b => [b.evre, b.tarama]))}`)
  const r3 = await mcp.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2026-11-18T12:00:00Z' })
  dogru(!r3.hata, r3.metin)
  const l = await mcp.arac('bulunanlari_listele', { hesap: '@recla.app' })
  bulunanlarListe = l.veri
  dogru(bulunanlarListe.length >= 6, `liste ${bulunanlarListe.length}`)
  esit(bulunanlarListe[0].evre, 'yukseliyor', 'ilk sıradaki evre')
  dogru(bulunanlarListe.slice(2).every(b => b.evre !== 'yukseliyor'), 'yükselmeyen video yükseliyor sayıldı')
  dogru(bulunanlarListe.every(b => b.tarama === 3 && b.evre !== 'veri_az'), `3 taramada evre yok: ${JSON.stringify(bulunanlarListe.map(b => [b.evre, b.tarama]))}`)
  dogru(durumOku().bulunanlar.every(b => b.anliklar.length <= 3), 'evre için 3 anlıktan fazlası tutuldu')
  return `2 taramada hepsi veri_az · 3. taramada ilk: ${bulunanlarListe[0].kullanici} ${bulunanlarListe[0].kat} kat ${bulunanlarListe[0].evre}`
})

await sina('D6 · Bulucu: 0-7 günlük hit "erken" gelir (kat yazılmaz), kat süzgecine takılmaz, ölçülenlerden sonra; erken: false ile çıkar', async () => {
  const p = (await import('./meta.mjs')).puanla({ kullanici: 'x', takipci: 1, simdi: Date.parse('2026-11-18T00:00:00Z'), medya: [
    ...[10, 11, 12, 13, 14].map(g => ({ kimlik: `o${g}`, zaman: new Date(Date.parse('2026-11-18T00:00:00Z') - g * 86400000).toISOString(), tur: 'REELS', izlenme: 1000 })),
    { kimlik: 'genc', zaman: '2026-11-15T00:00:00Z', tur: 'REELS', izlenme: 5000 }, { kimlik: 'genc-olagan', zaman: '2026-11-16T00:00:00Z', tur: 'REELS', izlenme: 1200 }] })
  dogru(!p.hitler.some(h => h.kimlik === 'genc'), '3 günlük video kat aldı (hit listesinde)')
  dogru(p.erkenler.length === 1 && p.erkenler[0].kimlik === 'genc' && p.erkenler[0].kat === null && p.erkenler[0].erken === true, `erkenler ${JSON.stringify(p.erkenler)}`)
  const l = (await mcp.arac('bulunanlari_listele', { hesap: '@recla.app', adet: 50 })).veri
  const erkenler = l.filter(b => b.erken)
  dogru(erkenler.length >= 1 && erkenler.every(b => b.kat === null && /7\. günde/.test(b.erken_not)), `erken kayıtlar ${JSON.stringify(erkenler)}`)
  const ilkErken = l.findIndex(b => b.erken)
  dogru(l.slice(ilkErken).every(b => b.erken), 'erken kayıt ölçülenlerin arasında')
  dogru(durumOku().bulunanlar.filter(b => b.erken).every(b => b.kat === null && b.anliklar.every(a => a.kat === null)), 'erken kaydın durumunda kat yazılı')
  const l5 = (await mcp.arac('bulunanlari_listele', { hesap: '@recla.app', en_az_kat: 5, adet: 50 })).veri
  dogru(l5.some(b => b.erken) && l5.filter(b => !b.erken).every(b => b.kat >= 5), 'kat süzgeci erkeni attı ya da ölçülende yanlış süzdü')
  const ls = (await mcp.arac('bulunanlari_listele', { hesap: '@recla.app', erken: false, adet: 50 })).veri
  dogru(ls.length === l.length - erkenler.length && !ls.some(b => b.erken), 'erken: false erkenleri çıkarmadı')
  const ve = (await mcp.arac('bulunanlari_listele', { hesap: '@recla.app', evreler: ['veri_az'], adet: 50 })).veri
  dogru(Array.isArray(ve), 'veri_az süzgeci')
  return `${erkenler.length} erken kayıt (kat null) sonda · en_az_kat 5'te de görünür · erken: false ile ${ls.length} kayıt`
})

await sina('K13 · Bulucu ham veri: açıklama metni tutulmaz; medya başına en çok 3 anlık (evre için, D6), 7 günden eskisi silinir', async () => {
  const d = durumOku()
  dogru(d.bulunanlar.length && d.bulunanlar.every(b => !('metin' in b)), 'açıklama metni kayıtta')
  dogru(d.bulunanlar.every(b => b.anliklar.length <= 3), `anlık sayıları: ${d.bulunanlar.map(b => b.anliklar.length).join(',')}`)
  const r = await mcp.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2026-11-30T10:00:00Z' })
  dogru(!r.hata, r.metin)
  const d2 = durumOku()
  const sinir = Date.parse('2026-11-23T10:00:00Z')
  dogru(d2.bulunanlar.every(b => b.anliklar.length <= 3 && b.anliklar.every(a => Date.parse(a.zaman) >= sinir)), '7 günden eski anlık kaldı')
  dogru(d2.bulunanlar.filter(b => b.durum !== 'tarza_cevrildi').every(b => b.evre === 'veri_az'), 'budamadan sonra 3 anlık yokken evre yazıldı')
  const l = await mcp.arac('bulunanlari_listele', { hesap: '@recla.app' })
  dogru(l.veri.every(b => !('metin' in b)), 'listede açıklama metni')
  return `${d2.bulunanlar.length} kayıt · anlık ≤3 · 23 Kas öncesi silindi · budamadan sonra evre veri_az`
})

await sina('Bulucu: video dosyası yoksa küçük resimle açıklar', async () => {
  const b = bulunanlarListe.find(x => !x.video_var)
  dogru(b, 'dosyasız bulunan yok')
  const r = await mcp.arac('bulunan_kareleri', { kimlik: b.kimlik })
  dogru(!r.hata && /dosya vermiyor/.test(r.veri.not), r.metin)
})

let kartli = null
await sina('Bulucu: videoya karelerden bakar; başkasının videosu da kareleri de diskte kalmaz', async () => {
  const b = bulunanlarListe.find(x => x.video_var)
  const r = await mcp.arac('bulunan_kareleri', { kimlik: b.kimlik }) // varsayılan: 3 kare, 240 px (K06)
  dogru(!r.hata, r.metin)
  const g = r.icerik.filter(x => x.type === 'image')
  esit(g.length, 3, 'kare sayısı (varsayılan)')
  dogru(g.every(x => x.mimeType === 'image/jpeg' && x.data.length > 1000), 'kare verisi boş')
  const boyutlar = g.map(x => jpegBoyut(x.data))
  dogru(boyutlar.every(x => x && x.en === 240), `kare genişliği ${JSON.stringify(boyutlar)}`)
  dogru(/oturum dökümüne/.test(r.veri.saklama), `saklama iddiası: ${r.veri.saklama}`)
  const tanim = araclar.find(x => x.name === 'bulunan_kareleri')
  dogru(/oturum dökümüne/.test(tanim.description) && tanim.inputSchema.properties.adet.maximum === 8 && /en çok 4/.test(tanim.inputSchema.properties.adet.description), 'araç tanımı dökümde kalmayı yazmıyor ya da sınır (bulunan 4, yüklenen 8) yazılı değil')
  const kalan = []
  const gez = d => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, f.name); if (f.name.includes(b.kimlik)) kalan.push(path.relative(VERI_D, y)); if (f.isDirectory()) gez(y) } }
  gez(VERI_D)
  esit(kalan.join(', '), '', 'başkasının videosu ya da karesi diskte kaldı')
  const gecici = path.join(VERI_D, 'gecici')
  esit(fs.existsSync(gecici) ? fs.readdirSync(gecici).length : 0, 0, 'gecici klasörde dosya kaldı')
  kartli = b
  return `3 kare (240 px) döndü; video ve kare klasörü köprü diskinden silindi; dökümde kaldığı yanıtta yazılı`
})

await sina('Bulucu: biçim kartı olmadan tarz yapılmaz; kartla kunduzlu tarz eklenir', async () => {
  const r0 = await mcp.arac('bulunandan_tarz', { kimlik: kartli.kimlik, hesap: '@recla.app', ad: 'Sahne değişimi' })
  dogru(r0.hata && r0.veri.hata === 'KART_YOK', r0.metin)
  const k = await mcp.arac('bicim_karti_yaz', { kimlik: kartli.kimlik, kanca: 'İlk saniyede tanıdık bir an', kurgu: 'Kısa sahne kurulur, karakter değişir, tepki ile biter', sure: '8 sn', ses: 'özgün ses', metin_kalibi: 'Üstte tek satır soru', neden_tuttu: 'Beklenmedik değişim' })
  dogru(!k.hata, k.metin)
  const r = await mcp.arac('bulunandan_tarz', { kimlik: kartli.kimlik, hesap: '@recla.app', ad: 'Sahne değişimi' })
  dogru(!r.hata, r.metin)
  dogru(/kunduzu/.test(r.veri.not) && /kullanılmaz/.test(r.veri.not), 'tarz notu kopyalamama kuralını taşımıyor')
  dogru(!r.veri.not.includes('karakter değişiyor'), 'kaynağın açıklama metni tarza kopyalandı') // sahte-meta.mjs caption
  const t = await mcp.arac('tarzlari_listele', { hesap: '@recla.app' })
  dogru(t.veri.some(x => x.ad === 'Sahne değişimi' && x.kaynak && x.kaynak.bulunan === kartli.kimlik), 'tarz kaynağı kaydedilmedi')
  const bk = durumOku().bulunanlar.find(x => x.kimlik === kartli.kimlik)
  dogru(bk.durum === 'tarza_cevrildi' && bk.anliklar.length === 0 && !bk.video_adresi, `tarza çevrilen kayıtta ham veri kaldı (K13): ${JSON.stringify(bk)}`)
})

await sina('D7 · Tarz yapmada yinelenme denetimi kaynak biçim kimliğiyle: aynı biçimden başka adla ikinci tarz yapılmaz; başka biçim aynı adla da yapılmaz', async () => {
  const t0 = (await mcp.arac('tarzlari_listele', { hesap: '@recla.app' })).veri.length
  const r = await mcp.arac('bulunandan_tarz', { kimlik: kartli.kimlik, hesap: '@recla.app', ad: 'Bambaşka bir ad' })
  dogru(r.hata && r.veri.hata === 'YINELENME' && /zaten tarzın: Sahne değişimi/.test(r.veri.ileti), r.metin)
  const t = (await mcp.arac('tarzlari_listele', { hesap: '@recla.app' })).veri
  esit(t.length, t0, 'ikinci tarz eklendi')
  dogru(t.some(x => x.ad === 'Sahne değişimi' && x.kaynak_bicim === kartli.kimlik), 'tarzda kaynak biçim kimliği yok')
  const baska = bulunanlarListe.find(x => x.kimlik !== kartli.kimlik && !x.video_var)
  dogru(baska, 'ikinci bulunan yok')
  const k = await mcp.arac('bicim_karti_yaz', { kimlik: baska.kimlik, kurgu: 'Soru, iki cevap, sonuç kartı', sure: '9 sn' })
  dogru(!k.hata, k.metin)
  const r2 = await mcp.arac('bulunandan_tarz', { kimlik: baska.kimlik, hesap: '@recla.app', ad: 'sahne değişimi' })
  dogru(r2.hata && r2.veri.hata === 'GIRDI' && /zaten var/.test(r2.veri.ileti), `aynı ad kabul edildi: ${r2.metin}`)
  const r3 = await mcp.arac('bulunandan_tarz', { kimlik: baska.kimlik, hesap: '@recla.app', ad: 'Soru cevap' })
  dogru(!r3.hata && r3.veri.kaynak_bicim === baska.kimlik, r3.metin)
  return 'aynı biçim başka adla → YINELENME "Bu biçim zaten tarzın: Sahne değişimi" · başka biçim aynı adla → GIRDI · başka biçim yeni adla → eklendi'
})

await sina('K10 · bulunan_kareleri sürerken sunucu SIGTERM alırsa başkasının videosu diskte kalmaz; açılışta sahibi ölmüş geçiciler süpürülür', async () => {
  const VERI_K = path.join(KOSU, 'veri-sinyal')
  const yavas = path.join(KOSU, 'yavas-ffmpeg') // kare çıkarmayı 2 sn geciktirir: sinyal tam geçici video diskteyken gelir
  fs.writeFileSync(yavas, `#!/bin/sh\nsleep 2\nexec '${FFMPEG()}' "$@"\n`)
  fs.chmodSync(yavas, 0o755)
  const K = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: VERI_K, HIGGSFIELD_KIP: 'sahte', FFMPEG: yavas })
  await K.ac()
  const iz = await K.arac('izlenen_ekle', { hesap: '@recla.app', kullanici: 'diger.hesap' })
  const tr = await K.arac('bulucu_tara', { hesap: '@recla.app', simdi: '2026-11-18T08:00:00Z' })
  dogru(!iz.hata && !tr.hata, `${iz.metin} ${tr.metin}`)
  const b = (await K.arac('bulunanlari_listele', { hesap: '@recla.app' })).veri.find(x => x.video_var)
  const gecici = path.join(VERI_K, 'gecici')
  const istek = K.arac('bulunan_kareleri', { kimlik: b.kimlik }).catch(e => ({ hata: true, metin: String(e.message) }))
  dogru(await bekleKosul(() => fs.existsSync(gecici) && fs.readdirSync(gecici).some(f => f.endsWith('.mp4')), 10000, 5), 'geçici video görülmedi')
  process.kill(K.c.pid, 'SIGTERM')
  const cik = await K.cikis
  await istek
  esit((fs.existsSync(gecici) ? fs.readdirSync(gecici) : []).join(', '), '', 'SIGTERM sonrası gecici/ altında kalan')
  esit(cik.kod, 143, 'çıkış kodu (SIGTERM işlendi)')
  const olu = spawn(process.execPath, ['-e', '']); await new Promise(r => olu.on('exit', r)) // sahibi ölmüş bir pid
  fs.mkdirSync(path.join(gecici, `${olu.pid}-bulunan-artik-kareler`), { recursive: true })
  fs.writeFileSync(path.join(gecici, `${olu.pid}-bulunan-artik.mp4`), 'x')
  fs.writeFileSync(path.join(gecici, `${olu.pid}-bulunan-artik-kareler`, 'kare-01.jpg'), 'x')
  fs.writeFileSync(path.join(gecici, 'bulunan-eski-bicim.mp4'), 'x')
  const K2 = mcpBaslat({ ...ORTAM, PAYLASIM_VERI: VERI_K, HIGGSFIELD_KIP: 'sahte' })
  await K2.ac()
  const kalan2 = fs.readdirSync(gecici)
  K2.kapat(); await K2.cikis
  esit(kalan2.join(', '), '', 'açılışta süpürülmeyen artık')
  return `SIGTERM → çıkış ${cik.kod}, gecici/ boş · açılışta 3 artık süpürüldü`
})

// ---- KOPRU_FARK (prototip 3.2 ile birebir): D1, D2, B-D6, D3 ----
await sina('D1 · Onay isteyen hesapta varsayılan doğrudan 1080p: onaylanan dosya yayına giden dosya (kesinleştirme yok); takvim de 1080p üretir', async () => {
  const r = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Kunduz günlüğü', yerler: ['instagram'] })
  dogru(!r.hata && r.veri.durum === 'onay_bekliyor', r.metin)
  esit(r.veri.cozunurluk, '1080x1920', 'varsayılan çözünürlük')
  dogru(r.veri.taslak === null && r.veri.uretim.taslak === false && r.veri.kredi.taslak === null && r.veri.kredi.son === r.veri.sure * 16, `taslak izi: ${JSON.stringify({ taslak: r.veri.taslak, kredi: r.veri.kredi })}`)
  const q = (await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })).veri.bekleyen.find(x => x.kimlik === r.veri.kimlik)
  dogru(q && q.taslak === false && q.cozunurluk === '1080x1920', `kuyruk satırı ${JSON.stringify(q)}`)
  const onaylanan = r.veri.dosya
  const boyut = fs.statSync(onaylanan).size
  const o = await mcp.arac('onayla', { kuyruk_kimligi: r.veri.kimlik })
  dogru(!o.hata && o.veri.durum === 'onaylandi' && o.veri.kesinlestirme === null, o.metin)
  esit(o.veri.dosya, onaylanan, 'onaydan sonra dosya değişti (yayına giden dosya onaylanan değil)')
  const y0 = meta.kayit.filter(x => x.yol.startsWith('/ig-api-upload/')).length
  const p = await mcp.arac('paylas', { kuyruk_kimligi: r.veri.kimlik })
  dogru(!p.hata && p.veri.durum === 'paylasildi', p.metin)
  const ykl = meta.kayit.filter(x => x.yol.startsWith('/ig-api-upload/'))
  esit(ykl.length, y0 + 1, 'IG yükleme sayısı')
  esit(ykl[ykl.length - 1].bayt, boyut, 'IG\'ye onaylanan dosyanın kendisi yüklenmedi')
  const t = await mcp.arac('takvimi_isle', { simdi: '2026-12-08T11:30:00' })
  const u = t.veri.olaylar.filter(x => /2026-12-08\|(12:00|12:30)$/.test(x.anahtar) && x.olay === 'uretildi')
  esit(u.length, 2, `takvim üretimi ${JSON.stringify(t.veri.olaylar)}`)
  const d = durumOku()
  for (const x of u) {
    const k = d.kuyruk.find(y => y.kimlik === x.kimlik)
    dogru(k.durum === 'onay_bekliyor' && k.cozunurluk === '1080x1920' && !k.taslak && k.uretim.taslak === false, `takvim videosu ${k.hesap}: ${k.durum} ${k.cozunurluk} taslak=${JSON.stringify(k.taslak)}`)
    const red = await mcp.arac('reddet', { kuyruk_kimligi: x.kimlik, neden: 'sınama: temizlik' }); dogru(!red.hata, red.metin)
  }
  const sema = araclar.find(x => x.name === 'video_uret').inputSchema
  dogru(!('taslak' in sema.properties) && /taslak seçeneği yok/.test(araclar.find(x => x.name === 'video_uret').description), `video_uret şeması: ${JSON.stringify(Object.keys(sema.properties))}`)
  return `sohbet: 1080x1920, kesinleştirme yok, IG'ye ${boyut} bayt (onaylanan dosya) · takvim: 2 hesapta 1080x1920 onay_bekliyor`
})

await sina('D2 · Kip kapatılırken bekleyenler: kalsin (onay bekler, onaysız paylaşılmaz) · onaylanmis_say (onaylanır, saatinde paylaşılır); araç insan onaylı kalır', async () => {
  const sema = araclar.find(x => x.name === 'paylasim_kipi')
  dogru(sema._meta && sema._meta['anthropic/requiresUserInteraction'] === true && JSON.stringify(sema.inputSchema.properties.bekleyenler.enum) === '["kalsin","onaylanmis_say"]', `paylasim_kipi şeması ${JSON.stringify(sema.inputSchema.properties)}`)
  const yanlis = await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false, bekleyenler: 'hepsi' })
  dogru(yanlis.hata && yanlis.veri.hata === 'GIRDI', yanlis.metin)
  const v1 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası' })
  dogru(!v1.hata && v1.veri.durum === 'onay_bekliyor', v1.metin)
  const k1 = await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false, bekleyenler: 'kalsin' })
  dogru(!k1.hata && k1.veri.kip === 'otomatik' && k1.veri.kalan.includes(v1.veri.kimlik) && /Onay'da kaldı/.test(k1.veri.not), k1.metin)
  let o1 = durumOku().kuyruk.find(x => x.kimlik === v1.veri.kimlik)
  esit(o1.durum, 'onay_bekliyor', 'kalsin: durum')
  const ig0 = igKapsayicilar(IG_PCS).length
  const p1 = await mcp.arac('paylas', { kuyruk_kimligi: v1.veri.kimlik })
  dogru(p1.hata, `kalsin: onaysız video otomatik kipte paylaşıldı ${p1.metin}`)
  esit(igKapsayicilar(IG_PCS).length, ig0, 'kalsin: Meta\'ya istek gitti')
  await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true })
  const saat = yarinSaat(4)
  const v2 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', yerler: ['instagram'], saat, zorla: true }) // zorla: yarın hafta içiyse @pcssoft'ta 12:30 ve 19:00 Instagram saatleri var
  dogru(!v2.hata && v2.veri.durum === 'onay_bekliyor', v2.metin)
  const k2 = await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false, bekleyenler: 'onaylanmis_say' })
  dogru(!k2.hata && [v1, v2].every(v => k2.veri.onaylanan.some(x => x.kimlik === v.veri.kimlik && x.durum === 'onaylandi')) && !k2.veri.hatalar.length, k2.metin)
  const d = durumOku()
  dogru([v1, v2].every(v => { const x = d.kuyruk.find(y => y.kimlik === v.veri.kimlik); return x.durum === 'onaylandi' && x.onay_kaynagi === 'paylasim_kipi' }), 'onaylanmis_say: kayıtta onay yok')
  const t = await mcp.arac('takvimi_isle', { simdi: new Date(Date.parse(saat) + 60000).toISOString() })
  const p2 = t.veri.olaylar.find(x => x.kimlik === v2.veri.kimlik)
  dogru(p2 && p2.olay === 'paylasildi' && p2.durum === 'paylasildi', `onaylanmış sayılan saatinde paylaşılmadı: ${JSON.stringify(t.veri.olaylar)}`)
  const k3 = await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true })
  dogru(!k3.hata && k3.veri.kip === 'onay ister' && k3.veri.bekleyenler === undefined, k3.metin)
  return 'kalsin: onay_bekliyor, paylas reddedildi, Meta\'ya istek yok · onaylanmis_say: 2 video onaylandi, saatli olan saatinde paylaşıldı'
})

await sina('D3 · takvimi_goster tek seferlik saatli videoları ayrı listede döndürür (takvim saatleri ve takvim videoları karışmaz)', async () => {
  const saat = yarinSaat(5)
  const v = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', yerler: ['instagram'], saat, zorla: true }) // kural ayrı sınamada
  dogru(!v.hata, v.metin)
  const g = await mcp.arac('takvimi_goster', { hesap: '@pcssoft' })
  dogru(!g.hata && Array.isArray(g.veri.saatler) && Array.isArray(g.veri.tek_seferlik), g.metin)
  const x = g.veri.tek_seferlik.find(y => y.kimlik === v.veri.kimlik)
  dogru(x && x.saat === saat && x.tarz === 'Ürün tanıtımı' && /tek sefer/.test(x.not) && /onaylamazsan paylaşılmaz/.test(x.not), `tek seferlik satır ${JSON.stringify(g.veri.tek_seferlik)}`)
  const d = durumOku()
  const bagli = new Set(Object.values(d.islenen_saatler))
  dogru(!g.veri.tek_seferlik.some(y => bagli.has(y.kimlik)), 'takvim saatinin videosu tek seferlikte')
  dogru(!g.veri.tek_seferlik.some(y => !y.saat), 'saatsiz video tek seferlikte')
  dogru(!g.veri.saatler.some(s => s.saat === saat || s.kimlik), 'tek seferlik takvim saatlerine karıştı')
  await mcp.arac('reddet', { kuyruk_kimligi: v.veri.kimlik, neden: 'sınama: temizlik' })
  const g2 = await mcp.arac('takvimi_goster', { hesap: '@pcssoft' })
  dogru(!g2.veri.tek_seferlik.some(y => y.kimlik === v.veri.kimlik), 'reddedilen tek seferlik listede kaldı')
  const tanim = araclar.find(y => y.name === 'takvimi_goster').description
  dogru(/tek seferlik/.test(tanim), 'araç tanımı tek seferlik listeyi yazmıyor')
  return `tek_seferlik: ${x.saat} ${x.tarz} · ${x.not}`
})

await sina('B-D6 · saat_kaldir: saat takvimden kalkar; bugünkü videosu takvimden kopar, Onay\'da "saat kaldırıldı" kalır, takvimle paylaşılmaz; Meta\'daki FB zamanlaması kaldırılır', async () => {
  const sema = araclar.find(x => x.name === 'saat_kaldir')
  dogru(sema && sema._meta && sema._meta['anthropic/requiresUserInteraction'] === true, 'saat_kaldir aracı yok ya da insan onaylı değil')
  const t = await mcp.arac('takvimi_isle', { simdi: '2026-12-03T11:30:00' })
  const u = k => t.veri.olaylar.find(x => x.anahtar === k && x.olay === 'uretildi')
  const rc = u('@recla.app|2026-12-03|12:00'), pc = u('@pcssoft|2026-12-03|12:30')
  dogru(rc && pc, `takvim üretimi ${JSON.stringify(t.veri.olaylar)}`)
  const fb0 = fbBitisler().length
  const o = await mcp.arac('onayla', { kuyruk_kimligi: rc.kimlik })
  dogru(!o.hata && /SCHEDULED/.test(o.veri.zamanlama.facebook || '') && fbBitisler().length === fb0 + 1, o.metin)
  const vid = fbBitisler().pop().form.video_id
  const yok = await mcp.arac('saat_kaldir', { hesap: '@pcssoft', saat: '09:15' })
  dogru(yok.hata && yok.veri.hata === 'GIRDI', yok.metin)
  const s1 = await mcp.arac('saat_kaldir', { hesap: '@pcssoft', saat: '12:30' })
  dogru(!s1.hata && s1.veri.videolar.some(x => x.kimlik === pc.kimlik && x.durum === 'saat_kaldirildi') && /saat kaldırıldı/.test(s1.veri.not), s1.metin)
  const s2 = await mcp.arac('saat_kaldir', { hesap: '@recla.app', saat: '12:00' })
  dogru(!s2.hata && s2.veri.videolar.some(x => x.kimlik === rc.kimlik && x.durum === 'saat_kaldirildi' && x.facebook_kaldirildi === vid), s2.metin)
  esit(meta.videolar.get(vid).durum, 'SILINDI', 'Meta\'daki zamanlanmış FB videosu')
  const g = (await mcp.arac('takvimi_goster', { hesap: '@pcssoft' })).veri
  dogru(!g.saatler.some(s => s.saat === '12:30'), 'saat takvimde kaldı')
  const d = durumOku()
  dogru(!d.islenen_saatler['@pcssoft|2026-12-03|12:30'] && !d.islenen_saatler['@recla.app|2026-12-03|12:00'], 'takvim bağı kopmadı')
  const q = (await mcp.arac('onay_kuyrugu', {})).veri.bekleyen
  dogru([rc, pc].every(v => q.some(x => x.kimlik === v.kimlik && x.durum === 'saat_kaldirildi' && x.isaret === 'saat kaldırıldı')), `Onay'da saat kaldırıldı görünmüyor: ${JSON.stringify(q.map(x => [x.kimlik, x.durum, x.isaret]))}`)
  dogru(!g.tek_seferlik.some(x => x.kimlik === pc.kimlik), 'saati kalkan video tek seferlik sayıldı')
  const igR = igKapsayicilar(IG_RECLA).length, igP = igKapsayicilar(IG_PCS).length, fb1 = fbBitisler().length
  const t2 = await mcp.arac('takvimi_isle', { simdi: '2026-12-03T12:40:00' })
  dogru(!t2.veri.olaylar.some(x => x.kimlik === rc.kimlik || x.kimlik === pc.kimlik), `saati kalkan video takvimde işlendi: ${JSON.stringify(t2.veri.olaylar)}`)
  esit(igKapsayicilar(IG_RECLA).length + igKapsayicilar(IG_PCS).length + fbBitisler().length, igR + igP + fb1, 'saati kalkan video paylaşıldı')
  const p = await mcp.arac('paylas', { kuyruk_kimligi: pc.kimlik })
  dogru(p.hata && p.veri.hata === 'SAAT_KALDIRILDI', p.metin)
  const o2 = await mcp.arac('onayla', { kuyruk_kimligi: pc.kimlik })
  dogru(!o2.hata && o2.veri.durum === 'onaylandi', o2.metin)
  const x2 = durumOku().kuyruk.find(x => x.kimlik === pc.kimlik)
  dogru(x2.saat === null && x2.saat_kaldirildi.onceki_saat, `saatsiz onay değil: ${JSON.stringify({ saat: x2.saat, sk: x2.saat_kaldirildi })}`)
  const t3 = await mcp.arac('takvimi_isle', { simdi: '2026-12-03T13:00:00' })
  dogru(!t3.veri.olaylar.some(x => x.kimlik === pc.kimlik), 'onaylanan saatsiz video takvimle paylaşıldı')
  for (const v of [rc, pc]) { const r = await mcp.arac('reddet', { kuyruk_kimligi: v.kimlik, neden: 'sınama: temizlik' }); dogru(!r.hata, r.metin) }
  for (const [hesap, s] of [['@pcssoft', { saat: '12:30', tarzlar: ['Ekip arkası', 'Ürün tanıtımı'], yerler: ['instagram'] }], ['@recla.app', { saat: '12:00', tarzlar: ['Yüz değiştirme'], yerler: ['instagram', 'facebook'] }]]) {
    const e = await mcp.arac('saat_ekle', { hesap, ...s }); dogru(!e.hata, e.metin)
  }
  return `2 saat kalktı · 2 video saat_kaldirildi (Onay'da "saat kaldırıldı") · FB ${vid} Meta'dan SILINDI · takvim paylaşmadı · paylas SAAT_KALDIRILDI · onay saatsiz`
})

await sina('B-D6 · saat_kaldir sırasında Meta\'daki FB zamanlaması kaldırılamazsa yanıt açıkça yazar; video takvimden kopuk kalır, Instagram saatinde paylaşılmaz', async () => {
  const t = await mcp.arac('takvimi_isle', { simdi: '2026-12-10T11:30:00' })
  const rc = t.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-12-10|12:00' && x.olay === 'uretildi')
  const pc = t.veri.olaylar.find(x => x.anahtar === '@pcssoft|2026-12-10|12:30' && x.olay === 'uretildi')
  dogru(rc && pc, `takvim üretimi ${JSON.stringify(t.veri.olaylar)}`)
  const o = await mcp.arac('onayla', { kuyruk_kimligi: rc.kimlik })
  dogru(!o.hata && /SCHEDULED/.test(o.veri.zamanlama.facebook || ''), o.metin)
  const vid = fbBitisler().pop().form.video_id
  meta.ariza('silme_hata')
  const s1 = await mcp.arac('saat_kaldir', { hesap: '@recla.app', saat: '12:00' })
  meta.ariza(null)
  const v = !s1.hata && s1.veri.videolar.find(x => x.kimlik === rc.kimlik)
  dogru(v && v.hata === 'META_KALDIRMA' && v.durum === 'onaylandi' && /kaldırılamadı/.test(v.ileti), s1.metin)
  // K6: ileti uygulanabilir yolu yazar (saat kalktı, bağ koptu; yeniden deneme kuyruk_kimligi ile), genel not olmayanı söylemez
  dogru(/Saat takvimden kalktı/.test(v.ileti) && /kuyruk_kimligi/.test(v.ileti) && !/durum değişmedi/.test(v.ileti), `ileti: ${v.ileti}`)
  dogru(/kaldırılamadı/.test(s1.veri.not) && !/Onay'da “saat kaldırıldı” olarak kaldı/.test(s1.veri.not), `genel not: ${s1.veri.not}`)
  esit(meta.videolar.get(vid).durum, 'SCHEDULED', 'Meta\'daki video')
  const q0 = (await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })).veri
  dogru(q0.bekleyen.some(y => y.kimlik === rc.kimlik && y.isaret === 'saat kaldırıldı' && y.kaldirma_hatasi) && !q0.zamanlanan.some(y => y.kimlik === rc.kimlik), `Onay'da işaret yok: ${JSON.stringify(q0.bekleyen.map(y => [y.kimlik, y.durum, y.isaret]))}`)
  const x = durumOku().kuyruk.find(y => y.kimlik === rc.kimlik)
  dogru(x.saat_kaldirildi && !durumOku().islenen_saatler['@recla.app|2026-12-10|12:00'], 'video takvimden kopmadı')
  const ig0 = igKapsayicilar(IG_RECLA).length
  const t2 = await mcp.arac('takvimi_isle', { simdi: '2026-12-10T12:05:00' })
  dogru(!t2.veri.olaylar.some(y => y.kimlik === rc.kimlik), `saati kalkan onaylı video takvimde işlendi: ${JSON.stringify(t2.veri.olaylar)}`)
  esit(igKapsayicilar(IG_RECLA).length, ig0, 'saati kalkan onaylı video Instagram\'a gitti')
  const s2 = await mcp.arac('saat_kaldir', { hesap: '@recla.app', kuyruk_kimligi: rc.kimlik }) // K6: yeniden deneme yolu
  const v2 = !s2.hata && s2.veri.videolar.find(y => y.kimlik === rc.kimlik)
  dogru(v2 && v2.durum === 'saat_kaldirildi' && v2.facebook_kaldirildi === vid && meta.videolar.get(vid).durum === 'SILINDI', s2.metin)
  const s3 = await mcp.arac('saat_kaldir', { hesap: '@pcssoft', kuyruk_kimligi: rc.kimlik })
  dogru(s3.hata && s3.veri.hata === 'GIRDI', `başka hesabın videosu kabul edildi: ${s3.metin}`)
  const red = await mcp.arac('reddet', { kuyruk_kimligi: rc.kimlik, neden: 'sınama: temizlik' })
  dogru(!red.hata && red.veri.durum === 'reddedildi', red.metin)
  await mcp.arac('reddet', { kuyruk_kimligi: pc.kimlik, neden: 'sınama: temizlik' })
  const e = await mcp.arac('saat_ekle', { hesap: '@recla.app', saat: '12:00', tarzlar: ['Yüz değiştirme'], yerler: ['instagram', 'facebook'] }); dogru(!e.hata, e.metin)
  return 'DELETE 500 → videolar[].hata META_KALDIRMA (yol: saat_kaldir kuyruk_kimligi), Onay\'da "saat kaldırıldı" · 12:05 turunda IG yok · yeniden deneme → saat_kaldirildi, FB SILINDI'
})

// ---- Denetim 0.4 onarımı (K1-K7): D2 üretimdeki video, D3 Instagram kuralı ve geç onay, B-D6 kısmen, D6 olgunlaşma, D7 başka hesap ----
await sina('D2 · K1 · İki süreç: kip kapatılırken üretimde olan video da bekleyendir: kalsin → bitince Onay\'a düşer, onaysız paylaşılmaz, saatinde atlanır · onaylanmis_say → bitince onaylanır, saatinde paylaşılır', async () => {
  await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true })
  const uretimde = async saat => {
    dogru(await bekleKosul(() => durumDosyasi(VERI_2).kuyruk.some(x => x.hesap === '@pcssoft' && x.saat === saat && x.durum === 'uretiliyor'), 10000), `A'nın ${saat} üretimi başlamadı`)
    return durumDosyasi(VERI_2).kuyruk.find(x => x.saat === saat && x.durum === 'uretiliyor').kimlik
  }
  try {
    arizaB({ sorgu_gereken: 15 })
    const saat1 = '2026-12-19T09:00:00' // cumartesi: @pcssoft takviminde saat yok
    const uzun1 = A.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', yerler: ['instagram'], saat: saat1 })
    const kim1 = await uretimde(saat1)
    const k1 = await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false, bekleyenler: 'kalsin' })
    dogru(!k1.hata && k1.veri.kalan.includes(kim1) && k1.veri.uretimde.includes(kim1) && /onaylamadan paylaşılmaz/.test(k1.veri.not), k1.metin)
    esit(durumDosyasi(VERI_2).kuyruk.find(x => x.kimlik === kim1).durum, 'uretiliyor', 'kip üretim bitmeden kapanmadı (sınama anlamını yitirdi)')
    const u1 = await uzun1
    dogru(!u1.hata && u1.veri.durum === 'onay_bekliyor', `kalsin: üretim bitince ${u1.metin}`)
    const ig0 = igKapsayicilar(IG_PCS).length
    const t1 = await B.arac('takvimi_isle', { simdi: '2026-12-19T09:01:00' })
    const a1 = t1.veri.olaylar.find(x => x.kimlik === kim1)
    dogru(a1 && a1.olay === 'atlandi', `kalsin: saatinde atlanmadı ${JSON.stringify(t1.veri.olaylar)}`)
    esit(igKapsayicilar(IG_PCS).length, ig0, 'kalsin: üretimdeki video onaysız paylaşıldı')
    await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true })
    const saat2 = '2026-12-19T20:00:00'
    const uzun2 = A.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', yerler: ['instagram'], saat: saat2 })
    const kim2 = await uretimde(saat2)
    const k2 = await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false, bekleyenler: 'onaylanmis_say' })
    dogru(!k2.hata && k2.veri.uretimde.includes(kim2) && /bitince onaylanır/.test(k2.veri.not), k2.metin)
    const u2 = await uzun2
    arizaB({})
    dogru(!u2.hata && u2.veri.durum === 'onaylandi', `onaylanmis_say: üretim bitince ${u2.metin}`)
    const x2 = durumDosyasi(VERI_2).kuyruk.find(x => x.kimlik === kim2)
    dogru(x2.onay_kaynagi === 'paylasim_kipi' && x2.onay_zamani, `kayıtta kip onayı yok: ${JSON.stringify({ k: x2.onay_kaynagi, z: x2.onay_zamani })}`)
    const t2 = await B.arac('takvimi_isle', { simdi: '2026-12-19T20:01:00' })
    const p2 = t2.veri.olaylar.find(x => x.kimlik === kim2)
    dogru(p2 && p2.olay === 'paylasildi' && p2.durum === 'paylasildi', `onaylanmis_say: saatinde paylaşılmadı ${JSON.stringify(t2.veri.olaylar)}`)
    esit(igKapsayicilar(IG_PCS).length, ig0 + 1, 'Instagram yayını')
    return 'kalsin: A üretirken B kapattı → onay_bekliyor, 09:01 atlandi, IG 0 · onaylanmis_say: bitince onaylandi (paylasim_kipi), 20:01 paylaşıldı'
  } finally { arizaB({}); await B.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true }) }
})

await sina('D3 · K2 · Tek seferlik saatli videoda Instagram kuralı: yalnız Instagram\'a bağlı hesapta KURAL (kredi düşmez), Facebook\'a da bağlı hesapta yalnız Facebook; tek seferlikler arasında da; takvim kapısı 6 saati korur', async () => {
  const k0 = durumOku().kuyruk.length
  const r1 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', yerler: ['instagram'], saat: '2026-12-18T12:10:00' }) // cuma: takvimde 12:30 ve 19:00
  dogru(r1.hata && r1.veri.hata === 'KURAL' && /Başka bir saat yaz/.test(r1.veri.ileti), r1.metin)
  esit(durumOku().kuyruk.length, k0, 'kural bozan video kuyruğa girdi (üretim başladı)')
  const r2 = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Ürün tanıtımı', saat: '2026-12-19T15:00:00' }) // takvimde her gün 12:00 ve 19:30
  dogru(!r2.hata && JSON.stringify(r2.veri.yerler) === '["facebook"]' && r2.veri.ig_kurali && r2.veri.ig_kurali.sonuc === 'yalniz_facebook', r2.metin)
  const g = (await mcp.arac('takvimi_goster', { hesap: '@recla.app' })).veri.tek_seferlik.find(x => x.kimlik === r2.veri.kimlik)
  dogru(g && /Yalnız Facebook/.test(g.not), `tek seferlik notu ${JSON.stringify(g)}`)
  const a = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', yerler: ['instagram'], saat: '2026-12-19T09:00:00' })
  dogru(!a.hata && a.veri.yerler.includes('instagram'), a.metin)
  const b = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', yerler: ['instagram'], saat: '2026-12-19T12:00:00' })
  dogru(b.hata && b.veri.hata === 'KURAL' && /tek seferlik 09:00/.test(b.veri.ileti), `tek seferlikler arası 6 saat: ${b.metin}`)
  const c = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', yerler: ['instagram'], saat: '2026-12-19T15:30:00' })
  dogru(!c.hata, c.metin)
  for (const v of [a, c]) { const o = await mcp.arac('onayla', { kuyruk_kimligi: v.veri.kimlik }); dogru(!o.hata && o.veri.durum === 'onaylandi', o.metin) }
  durumIslem(d => { d.kuyruk.find(x => x.kimlik === c.veri.kimlik).saat = '2026-12-19T09:20:00' }) // bayat durum (ör. iki süreç): iki onaylı video 20 dk arayla
  const ig0 = igKapsayicilar(IG_PCS).length
  const t1 = await mcp.arac('takvimi_isle', { simdi: '2026-12-19T09:01:00' })
  dogru(t1.veri.olaylar.some(x => x.kimlik === a.veri.kimlik && x.olay === 'paylasildi'), `09:00 paylaşılmadı ${JSON.stringify(t1.veri.olaylar)}`)
  const t2 = await mcp.arac('takvimi_isle', { simdi: '2026-12-19T09:21:00' })
  const e2 = t2.veri.olaylar.find(x => x.kimlik === c.veri.kimlik)
  dogru(e2 && e2.olay === 'atlandi' && /6 saat/.test(e2.kural || ''), `kapı: ${JSON.stringify(t2.veri.olaylar)}`)
  esit(igKapsayicilar(IG_PCS).length, ig0 + 1, '20 dk içinde iki Instagram yayını')
  const red = await mcp.arac('reddet', { kuyruk_kimligi: r2.veri.kimlik, neden: 'sınama: temizlik' }); dogru(!red.hata, red.metin)
  return `@pcssoft 12:10 → KURAL · @recla.app 15:00 → yalnız Facebook · tek seferlik 12:00 → KURAL · kapı: 09:20 videosu atlandı, IG +1`
})

await sina('D3 · K3 · Tek seferlik video saatine kadar onaylanmazsa atlanır (sonradan onaylanıp geç paylaşılmaz); not videonun durumundan: kip kapanınca da "onaylamazsan… atlanır"', async () => {
  const v = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', yerler: ['instagram'], saat: '2026-12-26T10:00:00' })
  dogru(!v.hata && v.veri.durum === 'onay_bekliyor', v.metin)
  const v2 = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', yerler: ['instagram'], saat: '2026-12-26T18:00:00' })
  dogru(!v2.hata, v2.metin)
  const k = await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: false, bekleyenler: 'kalsin' })
  dogru(!k.hata, k.metin)
  let tek
  try {
    tek = (await mcp.arac('takvimi_goster', { hesap: '@pcssoft' })).veri.tek_seferlik
    const n = tek.find(x => x.kimlik === v2.veri.kimlik)
    dogru(n && /onaylamazsan paylaşılmaz, saatinde atlanır/.test(n.not) && !/onaysız paylaşılır/.test(n.not), `kip kapalıyken onay bekleyenin notu: ${JSON.stringify(n)}`)
  } finally { await mcp.arac('paylasim_kipi', { hesap: '@pcssoft', onay_iste: true }) }
  const ig0 = igKapsayicilar(IG_PCS).length
  const t = await mcp.arac('takvimi_isle', { simdi: '2026-12-26T10:05:00' })
  const a = t.veri.olaylar.find(x => x.kimlik === v.veri.kimlik)
  dogru(a && a.olay === 'atlandi', `saatinde atlanmadı: ${JSON.stringify(t.veri.olaylar)}`)
  const o = await mcp.arac('onayla', { kuyruk_kimligi: v.veri.kimlik })
  dogru(o.hata && o.veri.hata === 'DURUM', `atlanan video sonradan onaylandı: ${o.metin}`)
  await mcp.arac('takvimi_isle', { simdi: '2026-12-26T23:50:00' })
  esit(igKapsayicilar(IG_PCS).length, ig0, 'saatinden sonra paylaşıldı')
  esit(durumOku().kuyruk.find(x => x.kimlik === v2.veri.kimlik).durum, 'atlandi', '18:00 videosu (kip kalsin ile kapanmıştı) atlanmadı')
  return '10:05 atlandi · onayla DURUM · 23:50 paylaşım yok · kalsin sonrası not "onaylamazsan paylaşılmaz, saatinde atlanır"'
})

await sina('B-D6 · K4 · saat_kaldir "kısmen" videonun Meta\'daki Facebook zamanlamasını da kaldırır; hiçbir yerde yayında değilse "saat kaldırıldı" olur; not yalnız olanı yazar', async () => {
  const t = await mcp.arac('takvimi_isle', { simdi: '2026-12-12T11:30:00' })
  const rc = t.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-12-12|12:00' && x.olay === 'uretildi')
  dogru(rc, `takvim üretimi ${JSON.stringify(t.veri.olaylar)}`)
  const o = await mcp.arac('onayla', { kuyruk_kimligi: rc.kimlik })
  dogru(!o.hata && /SCHEDULED/.test(o.veri.zamanlama.facebook || ''), o.metin)
  const vid = fbBitisler().pop().form.video_id
  meta.ariza('kapsayici_hata')
  const p = await mcp.arac('paylas', { kuyruk_kimligi: rc.kimlik })
  meta.ariza(null)
  dogru(!p.hata && p.veri.durum === 'kismen' && p.veri.sonuc.facebook && p.veri.sonuc.facebook.durum === 'SCHEDULED' && !p.veri.sonuc.instagram, `kısmen değil: ${p.metin}`)
  const s = await mcp.arac('saat_kaldir', { hesap: '@recla.app', saat: '12:00' })
  const v = !s.hata && s.veri.videolar.find(x => x.kimlik === rc.kimlik)
  dogru(v && v.durum === 'saat_kaldirildi' && v.facebook_kaldirildi === vid, s.metin)
  esit(meta.videolar.get(vid).durum, 'SILINDI', 'Meta\'daki FB zamanlaması')
  dogru(/saat kaldırıldı/.test(s.veri.not) && !/bir platformda yayında/.test(s.veri.not), `not: ${s.veri.not}`)
  const ig0 = igKapsayicilar(IG_RECLA).length, fb0 = fbBitisler().length
  const t2 = await mcp.arac('takvimi_isle', { simdi: '2026-12-12T12:05:00' })
  dogru(!t2.veri.olaylar.some(x => x.kimlik === rc.kimlik), JSON.stringify(t2.veri.olaylar))
  esit(igKapsayicilar(IG_RECLA).length + fbBitisler().length, ig0 + fb0, 'saati kalkan kısmen video paylaşıldı')
  const red = await mcp.arac('reddet', { kuyruk_kimligi: rc.kimlik, neden: 'sınama: temizlik' }); dogru(!red.hata, red.metin)
  const e = await mcp.arac('saat_ekle', { hesap: '@recla.app', saat: '12:00', tarzlar: ['Yüz değiştirme'], yerler: ['instagram', 'facebook'] }); dogru(!e.hata, e.metin)
  return `IG düştü, FB ${vid} SCHEDULED → kismen · saat_kaldir: FB SILINDI, durum saat_kaldirildi · 12:05 paylaşım yok`
})

await sina('D6 · K5 · Erken damgası yayın tarihinden: 7 günü geçip hit dönmeyen kayıt erken değildir, aday olmaz; olgunlaşıp hit dönen katıyla gelir', async () => {
  const { taramaIsle, bulunanlar: liste } = await import('./bulucu.mjs')
  const d = { izlenenler: { '@x': [{ kullanici: 'k' }] }, bulunanlar: [], tarzlar: {} }
  const er = (kimlik, yayin) => ({ kimlik, zaman: yayin, tur: 'REELS', izlenme: 5000, kat: null, erken: true, sinif: 'erken', baglanti: `b/${kimlik}` })
  const tara = (simdi, hitler, erkenler) => taramaIsle(d, { hesap: '@x', toplanan: [{ kullanici: 'k', r: { ortanca_izlenme: 1000, hitler, erkenler } }], simdi: new Date(simdi) })
  tara('2026-12-04T00:00:00Z', [], [er('m1', '2026-12-01T00:00:00Z'), er('m2', '2026-12-01T00:00:00Z'), er('m3', '2026-12-01T00:00:00Z')])
  const l0 = liste(d, { hesap: '@x', simdi: new Date('2026-12-04T00:00:00Z') })
  dogru(l0.length === 3 && l0.every(b => b.erken && b.kat === null), `3. gün: ${JSON.stringify(l0)}`)
  const l1 = liste(d, { hesap: '@x', simdi: new Date('2026-12-09T00:00:00Z') }) // tarama yok; bayrak hâlâ true ama yayın 8 gün önce
  esit(l1.length, 0, `tarama olmadan 8. günde erken kayıt aday kaldı: ${JSON.stringify(l1)}`)
  const oz = tara('2026-12-13T00:00:00Z', [{ kimlik: 'm3', zaman: '2026-12-01T00:00:00Z', tur: 'REELS', izlenme: 4000, kat: 4, sinif: 'hit', baglanti: 'b/m3' }], [])
  esit(oz.olgunlasan, 2, 'olgunlaşan sayısı')
  dogru(d.bulunanlar.filter(b => b.medya !== 'm3').every(b => b.erken === false && b.kat === null), `kayıtta erken kaldı: ${JSON.stringify(d.bulunanlar)}`)
  const l2 = liste(d, { hesap: '@x', simdi: new Date('2026-12-13T00:00:00Z') })
  dogru(l2.length === 1 && l2[0].kat === 4 && l2[0].erken === false && !l2[0].erken_not, `12. gün: ${JSON.stringify(l2)}`)
  const l3 = liste(d, { hesap: '@x', simdi: new Date('2026-12-13T00:00:00Z'), en_az_kat: 0 })
  dogru(l3.filter(b => b.erken).length === 0, 'olgunlaşan kayıt hâlâ "erken" notuyla')
  const m = await mcp.arac('bulunanlari_listele', { hesap: '@recla.app', simdi: '2027-06-01T00:00:00Z', adet: 50 })
  dogru(!m.hata && m.veri.every(b => !b.erken), `MCP: yıllar sonra erken kayıt ${m.metin.slice(0, 200)}`)
  return '3. gün 3 erken · 8. gün taramasız 0 aday · 12. gün: 2 olgunlaşan (erken false, kat yok, listede yok), hit dönen 4 kat'
})

await sina('D7 · K7 · Tarza çevrilmiş biçimden bir daha tarz yapılmaz (tarz silinse de); tarz yalnız bulunanın kendi hesabına eklenir', async () => {
  const { tarzaCevir: cevir } = await import('./bulucu.mjs')
  const r = await mcp.arac('bulunandan_tarz', { kimlik: kartli.kimlik, hesap: '@pcssoft', ad: 'Başka hesapta sahne' })
  dogru(r.hata && r.veri.hata === 'GIRDI' && /yalnız o hesaba/.test(r.veri.ileti), `başka hesaba tarz: ${r.metin}`)
  const t = (await mcp.arac('tarzlari_listele', { hesap: '@pcssoft' })).veri
  dogru(!t.some(x => x.kaynak_bicim === kartli.kimlik), '@pcssoft hesabına aynı kaynak biçimden tarz eklendi')
  const d = structuredClone(durumOku()) // yalnız kopyada: tarz silinmiş gibi
  d.tarzlar['@recla.app'] = d.tarzlar['@recla.app'].filter(x => x.kaynak_bicim !== kartli.kimlik)
  let h = null
  try { cevir(d, kartli.kimlik, { hesap: '@recla.app', ad: 'Yeniden sahne' }) } catch (e) { h = e }
  dogru(h && h.kod === 'YINELENME' && /Sahne değişimi/.test(h.message), `tarzı silinmiş çevrilmiş biçim: ${h && h.kod} ${h && h.message}`)
  return 'başka hesap → GIRDI · tarzı silinse de tarza_cevrildi → YINELENME "Sahne değişimi"'
})

await sina('DZ-1 · video_uret takvim_saati: sohbetten üretilen takvim videosu yuvaya bağlanır; Instagram kuralına kendi saatiyle çarpmaz, takvimi_isle o saati ikinci kez üretmez (kredi bir kez), saat_kaldir onu da koparır; geri alınca yine "saat kaldırıldı" (K8)', async () => {
  const GUN = '2027-01-06' // çarşamba: @recla.app 12:00 (IG+FB) ve 19:30 (IG)
  const neon = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', takvim_saati: '19:30', saat: `${GUN}T10:00:00` })
  dogru(!neon.hata && JSON.stringify(neon.veri.yerler) === '["instagram"]' && !neon.veri.ig_kurali && neon.veri.takvim_yuvasi === `@recla.app|${GUN}|19:30`, neon.metin)
  const yuz = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Yüz değiştirme', takvim_saati: '12:00', saat: `${GUN}T09:00:00` })
  dogru(!yuz.hata && JSON.stringify(yuz.veri.yerler) === '["instagram","facebook"]' && !yuz.veri.ig_kurali, yuz.metin)
  const d0 = durumOku()
  esit(d0.islenen_saatler[`@recla.app|${GUN}|19:30`], neon.veri.kimlik, '19:30 yuvası')
  esit(d0.islenen_saatler[`@recla.app|${GUN}|12:00`], yuz.veri.kimlik, '12:00 yuvası')
  const k0 = d0.kuyruk.length
  const iki = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', takvim_saati: '19:30', saat: `${GUN}T10:00:00` })
  dogru(iki.hata && iki.veri.hata === 'YINELENME' && iki.veri.kuyruk_kimligi === neon.veri.kimlik, `ikinci üretim: ${iki.metin}`)
  const yanlis = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Ürün tanıtımı', takvim_saati: '19:30', saat: `${GUN}T10:00:00` })
  dogru(yanlis.hata && yanlis.veri.hata === 'GIRDI', `saatin tarzı olmayan: ${yanlis.metin}`)
  const yok = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Neon gece', takvim_saati: '15:00', saat: `${GUN}T10:00:00` })
  dogru(yok.hata && yok.veri.hata === 'GIRDI', `takvimde olmayan saat: ${yok.metin}`)
  esit(durumOku().kuyruk.length, k0, 'reddedilen üretim kuyruğa girdi')
  const g = (await mcp.arac('takvimi_goster', { hesap: '@recla.app' })).veri
  dogru(![neon, yuz].some(v => g.tek_seferlik.some(x => x.kimlik === v.veri.kimlik)), 'takvim videosu tek seferlik sayıldı')
  const t1 = await mcp.arac('takvimi_isle', { simdi: `${GUN}T11:30:00` })
  const t2 = await mcp.arac('takvimi_isle', { simdi: `${GUN}T18:45:00` })
  dogru(![...t1.veri.olaylar, ...t2.veri.olaylar].some(x => x.olay === 'uretildi' && x.anahtar.startsWith(`@recla.app|${GUN}`)), `takvim aynı saati yeniden üretti: ${JSON.stringify([...t1.veri.olaylar, ...t2.veri.olaylar])}`)
  const gunun = durumOku().kuyruk.filter(x => x.hesap === '@recla.app' && x.saat && x.saat.startsWith(new Date(`${GUN}T19:30:00`).toISOString().slice(0, 10)) && x.tarz === 'Neon gece')
  esit(gunun.length, 1, 'o günün Neon gece videosu (kredi bir kez)')
  const s1 = await mcp.arac('saat_kaldir', { hesap: '@recla.app', saat: '19:30' })
  dogru(!s1.hata && s1.veri.videolar.some(x => x.kimlik === neon.veri.kimlik && x.durum === 'saat_kaldirildi'), `saat_kaldir sohbet videosunu koparmadı: ${s1.metin}`)
  const o = await mcp.arac('onayla', { kuyruk_kimligi: neon.veri.kimlik })
  dogru(!o.hata && o.veri.durum === 'onaylandi' && durumOku().kuyruk.find(x => x.kimlik === neon.veri.kimlik).saat === null, `saatsiz onay: ${o.metin}`)
  const ga = await mcp.arac('onayi_geri_al', { kuyruk_kimligi: neon.veri.kimlik })
  dogru(!ga.hata && ga.veri.durum === 'saat_kaldirildi' && /saat kaldırıldı/.test(ga.veri.not), `geri al: ${ga.metin}`)
  const q = (await mcp.arac('onay_kuyrugu', { hesap: '@recla.app' })).veri.bekleyen.find(x => x.kimlik === neon.veri.kimlik)
  dogru(q && q.isaret === 'saat kaldırıldı' && q.saat, `Onay'da saat kaldırıldı değil: ${JSON.stringify(q)}`)
  for (const v of [neon, yuz]) { const r = await mcp.arac('reddet', { kuyruk_kimligi: v.veri.kimlik, neden: 'sınama: temizlik' }); dogru(!r.hata, r.metin) }
  const e = await mcp.arac('saat_ekle', { hesap: '@recla.app', saat: '19:30', tarzlar: ['Neon gece', 'Kunduz günlüğü'], yerler: ['instagram'] }); dogru(!e.hata, e.metin)
  return `19:30 ve 12:00 yuvaya bağlı · ig_kurali yok · ikinci üretim YINELENME · takvimi_isle yeniden üretmedi · saat_kaldir kopardı · saatsiz onay geri alınınca saat kaldırıldı`
})

await sina('DZ-7 · onayi_geri_al, aciklama_degistir, saati_degistir: onay düşer ve Meta\'daki Facebook zamanlaması kaldırılır ya da yeni saate taşınır; Instagram kuralı videonun kendi saati dışında denetlenir; takvim videosu kendi saatinde gider, takvim değişmez', async () => {
  for (const ad of ['onayi_geri_al', 'aciklama_degistir', 'saati_degistir', 'tarz_duraklat', 'gunleri_ayarla']) dogru(araclar.some(x => x.name === ad), `${ad} aracı yok`)
  dogru(araclar.find(x => x.name === 'saati_degistir')._meta, 'saati_degistir insan onaylı değil')
  const v = await mcp.arac('video_uret', { hesap: '@recla.app', tarz: 'Ürün tanıtımı', saat: '2026-12-14T16:00:00' }) // IG o gün dolu: yalnız Facebook
  dogru(!v.hata && JSON.stringify(v.veri.yerler) === '["facebook"]', v.metin)
  const kim = v.veri.kimlik
  const o1 = await mcp.arac('onayla', { kuyruk_kimligi: kim })
  dogru(!o1.hata && /SCHEDULED/.test(o1.veri.zamanlama.facebook || ''), o1.metin)
  const vid1 = fbBitisler().pop().form.video_id
  const a = await mcp.arac('aciklama_degistir', { kuyruk_kimligi: kim, aciklama: '“Bir tık.” #recla #otomasyon' })
  dogru(!a.hata && a.veri.onay_dustu && a.veri.durum === 'onay_bekliyor' && a.veri.facebook_kaldirildi === vid1, a.metin)
  esit(meta.videolar.get(vid1).durum, 'SILINDI', 'açıklama değişince Meta zamanlaması')
  const cok = await mcp.arac('aciklama_degistir', { kuyruk_kimligi: kim, aciklama: '#a #b #c #d #e #f' })
  dogru(cok.hata && cok.veri.hata === 'GIRDI', `6 etiket: ${cok.metin}`)
  const o2 = await mcp.arac('onayla', { kuyruk_kimligi: kim }); dogru(!o2.hata, o2.metin)
  const vid2 = fbBitisler().pop().form.video_id
  esit(durumOku().kuyruk.find(x => x.kimlik === kim).altyazi, '“Bir tık.” #recla #otomasyon', 'yeni açıklama')
  const s = await mcp.arac('saati_degistir', { kuyruk_kimligi: kim, saat: '2026-12-14T17:00:00' })
  dogru(!s.hata && s.veri.facebook_kaldirildi === vid2 && /SCHEDULED/.test((s.veri.zamanlama || {}).facebook || '') && s.veri.durum === 'onaylandi', s.metin)
  const vid3 = fbBitisler().pop().form.video_id
  esit(meta.videolar.get(vid2).durum, 'SILINDI', 'eski saatin Meta zamanlaması')
  esit(Date.parse(durumOku().kuyruk.find(x => x.kimlik === kim).sonuc.facebook.zaman), Date.parse('2026-12-14T17:00:00'), 'Meta\'da yeni saat')
  const ga = await mcp.arac('onayi_geri_al', { kuyruk_kimligi: kim })
  dogru(!ga.hata && ga.veri.durum === 'onay_bekliyor' && ga.veri.facebook_kaldirildi === vid3, ga.metin)
  const r = await mcp.arac('reddet', { kuyruk_kimligi: kim }); dogru(!r.hata, r.metin)
  const gr = await mcp.arac('onayi_geri_al', { kuyruk_kimligi: kim })
  dogru(!gr.hata && gr.veri.durum === 'onay_bekliyor', `reddi geri al: ${gr.metin}`)
  const gr2 = await mcp.arac('onayi_geri_al', { kuyruk_kimligi: kim })
  dogru(gr2.hata && gr2.veri.hata === 'DURUM', `onay bekleyende geri al: ${gr2.metin}`)
  await mcp.arac('reddet', { kuyruk_kimligi: kim, neden: 'sınama: temizlik' })
  // Instagram kuralı (cumartesi: @pcssoft takvimi boş): iki tek seferlik 09:00 ve 18:00; videonun kendi saati sayılmaz
  const pa = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ekip arkası', saat: '2026-12-05T09:00:00' }); dogru(!pa.hata, pa.metin)
  const p = await mcp.arac('video_uret', { hesap: '@pcssoft', tarz: 'Ürün tanıtımı', saat: '2026-12-05T18:00:00' }); dogru(!p.hata, p.metin)
  const k1 = await mcp.arac('saati_degistir', { kuyruk_kimligi: p.veri.kimlik, saat: '2026-12-05T13:00:00' })
  dogru(k1.hata && k1.veri.hata === 'KURAL' && /tek seferlik 09:00/.test(k1.veri.ileti), `13:00 (09:00'a 4 saat): ${k1.metin}`)
  esit(Date.parse(durumOku().kuyruk.find(x => x.kimlik === p.veri.kimlik).saat), Date.parse('2026-12-05T18:00:00'), 'kural bozulunca saat değişti')
  const k2 = await mcp.arac('saati_degistir', { kuyruk_kimligi: p.veri.kimlik, saat: '2026-12-05T17:00:00' }); dogru(!k2.hata, `kendi 18:00'i sayıldı: ${k2.metin}`)
  for (const x of [pa, p]) await mcp.arac('reddet', { kuyruk_kimligi: x.veri.kimlik, neden: 'sınama: temizlik' })
  // Takvim videosu: kendi slotu dışarıda; aynı gün kalır; kendi saatinde gider
  const t = await mcp.arac('takvimi_isle', { simdi: '2026-12-16T11:40:00' })
  const pc = t.veri.olaylar.find(x => x.anahtar === '@pcssoft|2026-12-16|12:30' && x.olay === 'uretildi')
  dogru(pc, `takvim üretimi: ${JSON.stringify(t.veri.olaylar)}`)
  const gb = await mcp.arac('saati_degistir', { kuyruk_kimligi: pc.kimlik, saat: '2026-12-17T13:00:00', simdi: '2026-12-16T11:45:00' })
  dogru(gb.hata && gb.veri.hata === 'GIRDI' && /aynı gün/.test(gb.veri.ileti), `başka gün: ${gb.metin}`)
  const sb = await mcp.arac('saati_degistir', { kuyruk_kimligi: pc.kimlik, saat: '2026-12-16T13:00:00', simdi: '2026-12-16T11:45:00' })
  dogru(!sb.hata && sb.veri.takvim_yuvasi === '@pcssoft|2026-12-16|12:30', `kendi slotu sayıldı: ${sb.metin}`)
  const ob = await mcp.arac('onayla', { kuyruk_kimligi: pc.kimlik }); dogru(!ob.hata, ob.metin)
  const ig0 = igKapsayicilar(IG_PCS).length
  const t1 = await mcp.arac('takvimi_isle', { simdi: '2026-12-16T12:31:00' })
  dogru(!t1.veri.olaylar.some(x => x.kimlik === pc.kimlik), `takvim saatinde (12:30) gitti: ${JSON.stringify(t1.veri.olaylar)}`)
  esit(igKapsayicilar(IG_PCS).length, ig0, '12:31 Instagram')
  const t2 = await mcp.arac('takvimi_isle', { simdi: '2026-12-16T13:01:00' })
  dogru(t2.veri.olaylar.some(x => x.kimlik === pc.kimlik && x.olay === 'paylasildi') && !t2.veri.olaylar.some(x => x.olay === 'uretildi' && x.anahtar === '@pcssoft|2026-12-16|12:30'), `13:01: ${JSON.stringify(t2.veri.olaylar)}`)
  esit(igKapsayicilar(IG_PCS).length, ig0 + 1, '13:01 Instagram')
  const rc = t.veri.olaylar.find(x => x.anahtar === '@recla.app|2026-12-16|12:00' && x.olay === 'uretildi')
  if (rc) await mcp.arac('reddet', { kuyruk_kimligi: rc.kimlik, neden: 'sınama: temizlik' })
  return 'açıklama: onay düştü, FB Meta\'dan kaldırıldı · saat: FB yeni saate taşındı · geri al (onay ve ret) · KURAL 13:00 · takvim videosu 13:00\'te gitti, yeniden üretilmedi'
})

await sina('DZ-7 · tarz_duraklat ve gunleri_ayarla: duraklatılan tarz sırası gelince üretilmez (öbürü gider; hepsi duraklatıldıysa saat boş geçer); seçilmeyen günde üretim yok', async () => {
  const bos = await mcp.arac('gunleri_ayarla', { hesap: '@pcssoft', gunler: [] })
  dogru(bos.hata && bos.veri.hata === 'GIRDI', `gün yok: ${bos.metin}`)
  const g = await mcp.arac('gunleri_ayarla', { hesap: '@pcssoft', gunler: [3, 1, 2] }); dogru(!g.hata && JSON.stringify(g.veri.gunler) === '[1,2,3]', g.metin)
  const sil = []
  try {
    const t1 = await mcp.arac('takvimi_isle', { simdi: '2027-01-07T12:10:00' }) // perşembe
    dogru(!t1.veri.olaylar.some(x => x.anahtar.startsWith('@pcssoft|2027-01-07')), `perşembe @pcssoft üretti: ${JSON.stringify(t1.veri.olaylar)}`)
    sil.push(...t1.veri.olaylar.filter(x => x.olay === 'uretildi').map(x => x.kimlik))
  } finally { await mcp.arac('gunleri_ayarla', { hesap: '@pcssoft', gunler: [1, 2, 3, 4, 5] }) }
  const d1 = await mcp.arac('tarz_duraklat', { hesap: '@recla.app', tarz: 'Neon gece', duraklat: true }); dogru(!d1.hata && d1.veri.duraklatildi, d1.metin)
  try {
    const gn = Math.floor(new Date('2027-01-07T19:00:00').getTime() / 86400000)
    const t2 = await mcp.arac('takvimi_isle', { simdi: '2027-01-07T19:00:00' })
    const u = t2.veri.olaylar.find(x => x.anahtar === '@recla.app|2027-01-07|19:30' && x.olay === 'uretildi')
    dogru(u && u.tarz === 'Kunduz günlüğü', `duraklatılan tarz üretildi ya da saat boş: ${JSON.stringify(t2.veri.olaylar)} (gün ${gn})`)
    sil.push(u.kimlik)
    const d2 = await mcp.arac('tarz_duraklat', { hesap: '@recla.app', tarz: 'Kunduz günlüğü', duraklat: true }); dogru(!d2.hata && /boş geçer/.test(d2.veri.not), d2.metin)
    const t3 = await mcp.arac('takvimi_isle', { simdi: '2027-01-08T19:00:00' })
    dogru(t3.veri.olaylar.some(x => x.anahtar === '@recla.app|2027-01-08|19:30' && x.olay === 'duraklatildi') && !t3.veri.olaylar.some(x => x.anahtar === '@recla.app|2027-01-08|19:30' && x.olay === 'uretildi'), `hepsi duraklatıldı: ${JSON.stringify(t3.veri.olaylar)}`)
  } finally {
    for (const tarz of ['Neon gece', 'Kunduz günlüğü']) await mcp.arac('tarz_duraklat', { hesap: '@recla.app', tarz, duraklat: false })
  }
  dogru(!durumOku().tarzlar['@recla.app'].some(t => t.duraklatildi), 'duraklatma kalktı')
  for (const k of sil) await mcp.arac('reddet', { kuyruk_kimligi: k, neden: 'sınama: temizlik' })
  return 'gün yok GIRDI · perşembe @pcssoft üretim yok · Neon gece duraklatıldı → Kunduz günlüğü · ikisi de duraklatıldı → olay duraklatildi'
})

await sina('DZ-4 · Varsayılan gün tavanı doğrudan 1080p\'de takvimin en dolu gününü, 2 tek seferlik ve 1 revizeyi karşılar (prototip sayıyı buradan okur)', async () => {
  const d = TOHUM // varsayılan takvim (sınamalar takvimi değiştirir)
  let takvim = 0
  for (const [h, tk] of Object.entries(d.takvim)) for (const s of tk.saatler) takvim += Math.max(...s.tarzlar.map(a => ((d.tarzlar[h] || []).find(t => t.ad === a) || { sure: 10 }).sure)) * 16
  const gerek = takvim + 2 * 10 * 16 + 10 * 16
  dogru(TAVAN_VARSAYILAN.gun >= gerek && TAVAN_VARSAYILAN.is === 480, `gün tavanı ${TAVAN_VARSAYILAN.gun} < ${gerek}`)
  const uretYolu = PROTOTIP && path.join(PROTOTIP, 'betik', 'uret.py')
  if (uretYolu && fs.existsSync(uretYolu)) {
    const uret = fs.readFileSync(uretYolu, 'utf8')
    dogru(/TAVAN_VARSAYILAN/.test(uret) && /higgsfield\.mjs/.test(uret), 'prototip tavanı köprüden okumuyor')
  }
  return `takvim ${takvim} + tek seferlik 320 + revize 160 = ${gerek} ≤ ${TAVAN_VARSAYILAN.gun}; iş ${TAVAN_VARSAYILAN.is}`
})

await sina('Ekrandan hesap ekle ve kaldır: girdi denetimi, sınama kimliği reddi, Meta doğrulaması, güncelleme ve kuyruk koruması', async () => {
  const kotu = [
    [{ hesap: 'recla', platformlar: ['instagram'], ig_kimlik: '17841455550000001' }, '@ ile'],
    [{ hesap: '@deneme.yeni', platformlar: [], ig_kimlik: '17841455550000001' }, 'bir yer seç'],
    [{ hesap: '@deneme.yeni', platformlar: ['instagram'] }, 'Instagram hesap kimliği'],
    [{ hesap: '@deneme.yeni', platformlar: ['facebook'], sayfa_kimlik: '12ab' }, 'yalnız rakam'],
    [{ hesap: '@deneme.yeni', platformlar: ['instagram'], ig_kimlik: '17841400000000001' }, 'sınama kimliği'],
  ]
  for (const [girdi, beklenen] of kotu) {
    const r = await mcp.arac('hesap_ekle', girdi)
    dogru(r.hata && r.metin.includes(beklenen), `kötü girdi kabul edildi ya da ileti yanlış (${beklenen}): ${r.metin}`)
  }
  const yok = await mcp.arac('hesap_ekle', { hesap: '@deneme.yeni', platformlar: ['instagram'], ig_kimlik: '404404404' })
  dogru(yok.hata, 'Meta\'da olmayan kimlik eklendi')
  const r = await mcp.arac('hesap_ekle', { hesap: '@deneme.yeni', platformlar: ['instagram', 'facebook'], ig_kimlik: '17841455550000001', sayfa_kimlik: '100090000000001' })
  dogru(!r.hata, r.metin)
  esit(r.veri.dogrulama.instagram, '@recla.app', 'Instagram doğrulaması')
  esit(r.veri.dogrulama.facebook, 'Recla', 'Sayfa doğrulaması')
  let h = await mcp.arac('hesaplari_listele')
  const yeni = h.veri.find(x => x.hesap === '@deneme.yeni')
  dogru(yeni && yeni.kip === 'onay ister' && yeni.platformlar.length === 2, 'eklenen hesap listede yok ya da kipi yanlış')
  const g = await mcp.arac('hesap_ekle', { hesap: '@deneme.yeni', platformlar: ['instagram'], ig_kimlik: '17841455550000002', onay_iste: false })
  dogru(!g.hata, g.metin)
  h = await mcp.arac('hesaplari_listele')
  const guncel = h.veri.find(x => x.hesap === '@deneme.yeni')
  dogru(guncel.kip === 'otomatik' && guncel.platformlar.length === 1, 'güncelleme işlemedi')
  const k = await mcp.arac('hesap_kaldir', { hesap: '@deneme.yeni' })
  dogru(!k.hata && k.veri.kaldirildi, k.metin)
  h = await mcp.arac('hesaplari_listele')
  dogru(!h.veri.find(x => x.hesap === '@deneme.yeni'), 'kaldırılan hesap listede')
  const kuyruklu = h.veri.map(x => x.hesap).find(ad => JSON.parse(fs.readFileSync(path.join(VERI_D, 'durum.json'), 'utf8')).kuyruk.some(o => o.hesap === ad && !['paylasildi', 'reddedildi', 'atlandi'].includes(o.durum)))
  if (kuyruklu) { const kk = await mcp.arac('hesap_kaldir', { hesap: kuyruklu }); dogru(kk.hata && kk.metin.includes('sonuçlanmamış'), 'kuyruklu hesap kaldırıldı') }
  // Aynı adlı örnek hesap gerçeğe dönerken örneğin takvimi ve tarzları devralınmaz (denetçi #253 r2 B1)
  const durumYolu = path.join(VERI_D, 'durum.json')
  const ornekAd = Object.entries(JSON.parse(fs.readFileSync(durumYolu, 'utf8')).hesaplar).find(([, x]) => /^(17841400000000001|17841400000000002|100000000000001|100000000000002)$/.test(String(x.ig_kimlik || x.sayfa_kimlik || '')))
  if (ornekAd) {
    const ad = ornekAd[0]
    const c = await mcp.arac('hesap_ekle', { hesap: ad, platformlar: ['instagram'], ig_kimlik: '17841455550000009' })
    dogru(!c.hata && c.veri.ornek_sifirlandi === true, `örnekten dönüş bildirilmedi: ${c.metin}`)
    const dd = JSON.parse(fs.readFileSync(durumYolu, 'utf8'))
    dogru(dd.takvim[ad].saatler.length === 0 && dd.takvim[ad].gunler.length === 0, `${ad} örnek takvimi devraldı`)
    dogru((dd.tarzlar[ad] || []).length === 0, `${ad} örnek tarzlarını devraldı`)
    dogru(dd.hesaplar[ad].ig_kimlik === '17841455550000009' && dd.hesaplar[ad].onay_iste === true, 'dönüşen hesap kaydı yanlış')
  }
  return `5 kötü girdi reddedildi · Meta'da olmayan kimlik reddedildi · ekle/güncelle/kaldır · kuyruk koruması ${kuyruklu ? kuyruklu : 'bu anda kuyruk yok'} · örnekten dönüşte takvim ve tarz sıfır ${ornekAd ? ornekAd[0] : '(örnek kalmamıştı)'}`
})

await sina('K09 · Jeton hiçbir kayıtta ve yanıtta açık görünmez (bütün dosyalar, bütün MCP yanıtları, bütün sunucuların stderr\'i)', async () => {
  const dosyalar = []
  const gez = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, f.name); if (f.isDirectory()) gez(y); else if (/\.(json|jsonl|txt)$/.test(f.name)) dosyalar.push(y) } }
  gez(KOSU)
  const sizan = dosyalar.filter(f => fs.readFileSync(f, 'utf8').includes(TOKEN))
  dogru(!sizan.length, `jeton şu dosyalarda: ${sizan.map(f => path.basename(f)).join(', ')}`)
  const yanit = YANITLAR.filter(x => x.includes(TOKEN))
  dogru(YANITLAR.length > 100 && !yanit.length, `jeton ${yanit.length} yanıtta (toplam ${YANITLAR.length})`)
  dogru(YANITLAR.some(x => x.includes('████')), 'hiçbir yanıtta maske yok: yankı sınaması koşmadı')
  dogru(!SUNUCULAR.some(x => x.stderr.includes(TOKEN)), 'jeton stderr\'de')
  return `${dosyalar.length} dosya, ${YANITLAR.length} MCP yanıtı, ${SUNUCULAR.length} sunucunun stderr'i tarandı`
})

for (const x of SUNUCULAR) x.kapat()
await Promise.race([Promise.all(SUNUCULAR.map(x => x.cikis)), new Promise(r => setTimeout(r, 5000))])
await meta.durdur()
const gecen = sonuclar.filter(s => s.sonuc === 'GECTI').length
const rapor = { zaman: new Date().toISOString(), gecen, kalan: sonuclar.length - gecen, toplam: sonuclar.length, sonuclar, meta_istek: meta.kayit.length, mcp_yanit: YANITLAR.length, stderr: maskele(SUNUCULAR.map(x => x.stderr).join('').slice(0, 4000)) }
fs.writeFileSync(path.join(KOSU, 'rapor.json'), JSON.stringify(rapor, null, 2))
for (const s of sonuclar) console.log(`${s.sonuc === 'GECTI' ? 'GEÇTİ' : 'KALDI'} · ${s.ad}${s.not ? ' · ' + s.not : ''}`)
console.log(`\n${gecen}/${sonuclar.length} geçti · rapor: ${path.relative(path.resolve(KOK, '..'), path.join(KOSU, 'rapor.json'))}`)
process.exit(gecen === sonuclar.length ? 0 : 1)

#!/usr/bin/env node
// Sahte Higgsfield CLI · yalnız sınama (kredi harcamaz, ağa çıkmaz, gerçek CLI'yı çağırmaz).
// Resmî CLI'nın higgsfield-cli öncüsünün bulgularında belgelenen yüzünü taklit eder (journal wf_c8a22576-5fa satır 9):
//   HF-04 `generate create|cost <job_set_type> --prompt … --<param> <değer> … --json --no-color` · `--aspect-ratio` = `--aspect_ratio` · bilinmeyen bayrakta "Unknown params"
//   HF-06 seedance_2_5 şeması: mode · duration 4-30 · resolution · aspect_ratio · generate_audio · bitrate_mode · draft · draft_job_id · image_references (yalnız omni_reference)
//   HF-08 medya: yerel dosya ya da UUID (URL değil) · HF-10 create --json → ["<id>"]; get|wait --json → {id, job_type, status, result_url, params, medias, thumbnail_url};
//         list --json → kayıt dizisi · HF-16 adjustments haritası · HF-11 cost --json → {"credits": N} · HF-03 hata metinleri, çıkış kodu 3
// Bu sahte yalnız belgelenen yüzü sınar; gerçek sözdizimini doğrulayamaz (denetim (1)). Belgelenmeyen yerde katı değildir: son hâlde
// (--draft_job_id) --prompt isteyip istemediği ölçülmedi (J9 olculemeyen), sahte ikisini de kabul eder.
// Ortam: SAHTE_HF_DURUM (işler, JSON; kilitli yazılır) · SAHTE_HF_KAYIT (argv günlüğü, jsonl) · SAHTE_HF_SONUC_TABAN (result_url tabanı)
//   · SAHTE_HF_ARIZA (kalıcı: oturum | icerik | belirsiz) · SAHTE_HF_SORGU_GEREKEN (tamamlanmak için get sayısı, varsayılan 2)
//   · SAHTE_HF_ARIZA_DOSYASI: tek seferlik arızalar, JSON {"ad": sayı | true | {"kalan": n, "atla": m, "deger": …}} ·
//     ad: oturum · cost_gecici · create_belirsiz (iş açılmaz) · create_belirsiz_acildi (iş açılır, yanıt gelmez; HF-09) · get_gecici (HTTP 503)
//     · icerik (nsfw) · ayarlama (deger = adjustments haritası, ör. {"resolution":"720p"}) · sorgu_gereken (sayı; tüketilmez).
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { atomikYaz, kilitliSync } from './ortak.mjs'

const argv = process.argv.slice(2)
const { SAHTE_HF_DURUM: DURUM, SAHTE_HF_KAYIT: KAYIT, SAHTE_HF_SONUC_TABAN: TABAN = 'http://127.0.0.1:9', SAHTE_HF_ARIZA: ARIZA = '', SAHTE_HF_ARIZA_DOSYASI: ARIZA_DOSYASI = '', SAHTE_HF_SORGU_GEREKEN: SORGU_GEREKEN = '2' } = process.env
if (KAYIT) fs.appendFileSync(KAYIT, JSON.stringify({ zaman: new Date().toISOString(), argv }) + '\n')

const bitir = (kod, hata) => { if (hata) process.stderr.write(hata + '\n'); process.exit(kod) }
const bas = v => process.stdout.write(JSON.stringify(v) + '\n')
const oku = () => { try { return JSON.parse(fs.readFileSync(DURUM, 'utf8')) } catch { return { isler: {} } } }
function durumla(fn) {
  if (!DURUM) return fn({ isler: {} })
  return kilitliSync(DURUM, () => { const d = oku(); const r = fn(d); atomikYaz(DURUM, JSON.stringify(d, null, 2)); return r })
}
function arizalar() { try { return JSON.parse(fs.readFileSync(ARIZA_DOSYASI, 'utf8')) } catch { return {} } }
// Tek seferlik arıza: sayıysa bir azalır; nesnede önce `atla` kadar çağrı geçer, sonra `kalan` kadar etki eder (deger döner).
function arizaAl(ad) {
  if (ARIZA === ad) return true
  if (!ARIZA_DOSYASI || !fs.existsSync(ARIZA_DOSYASI)) return null
  return kilitliSync(ARIZA_DOSYASI, () => {
    const a = arizalar()
    const v = a[ad]
    let r = null
    if (v === true) r = true
    else if (typeof v === 'number' && v > 0) { a[ad] = v - 1; r = true }
    else if (v && typeof v === 'object') {
      if (v.atla > 0) v.atla -= 1
      else if (v.kalan == null || v.kalan > 0) { if (v.kalan != null) v.kalan -= 1; r = v.deger ?? true }
    }
    atomikYaz(ARIZA_DOSYASI, JSON.stringify(a))
    return r
  })
}

if (ARIZA === 'oturum' || arizaAl('oturum')) bitir(3, 'Session expired.')
const [ana, alt, ...kalan] = argv
if (ana !== 'generate') bitir(1, `Error: unknown command "${ana}" for "higgsfield"`)

const TEK = new Set(['json', 'no-color', 'wait'])
const MEDYA = { 'image-references': 'image_references', 'start-image': 'start_image', 'end-image': 'end_image', 'video-references': 'video_references', 'audio-references': 'audio_references' }
const PARAM = new Set(['prompt', 'mode', 'duration', 'resolution', 'aspect_ratio', 'generate_audio', 'bitrate_mode', 'extension_mode', 'draft', 'draft_job_id', 'wait-timeout', 'wait-interval'])
const konum = [], bayrak = {}, medyalar = []
for (let i = 0; i < kalan.length; i++) {
  const a = kalan[i]
  if (!a.startsWith('--')) { konum.push(a); continue }
  let ad = a.slice(2)
  if (ad === 'aspect-ratio') ad = 'aspect_ratio'
  if (TEK.has(ad)) { bayrak[ad] = true; continue }
  const deger = kalan[++i]
  if (deger === undefined) bitir(1, `Error: flag needs an argument: --${ad}`)
  if (MEDYA[ad]) { medyalar.push({ role: MEDYA[ad], value: deger }); continue }
  if (ad === 'image') bitir(1, 'Model accepts only role flags (--image-references, --start-image, --end-image)')
  if (!PARAM.has(ad)) bitir(1, `Error: Unknown params: ${ad}\nHint: Run: higgsfield model get ${konum[0] || '<job_set_type>'}`)
  bayrak[ad] = deger
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ORAN = ['auto', '21:9', '16:9', '4:3', '1:1', '3:4', '9:16'], COZ = ['480p', '720p', '1080p', '4k'], KIP = ['t2v', 'omni_reference', 'video_edit', 'video_extension']
const KREDI_SN = { '480p': 3, '720p': 7, '1080p': 16, '4k': 40 }, TASLAK_SN = 3, GUN7 = 7 * 86400000

function denetle(durum) {
  const model = konum[0]
  if (model !== 'seedance_2_5') bitir(1, `Unknown model "${model}"`)
  if (!bayrak.prompt && !bayrak.draft_job_id) bitir(1, 'Missing required params: prompt')
  const p = {
    prompt: bayrak.prompt, mode: bayrak.mode || 't2v', duration: bayrak.duration != null ? +bayrak.duration : 5, resolution: bayrak.resolution || '720p',
    aspect_ratio: bayrak.aspect_ratio || '16:9', generate_audio: (bayrak.generate_audio ?? 'true') === 'true', bitrate_mode: bayrak.bitrate_mode || 'standard', draft: bayrak.draft === 'true',
  }
  const gecersiz = []
  if (!KIP.includes(p.mode)) gecersiz.push(`mode=${p.mode}`)
  if (!COZ.includes(p.resolution)) gecersiz.push(`resolution=${p.resolution}`)
  if (!ORAN.includes(p.aspect_ratio)) gecersiz.push(`aspect_ratio=${p.aspect_ratio} (allowed: ${ORAN.join(', ')})`)
  if (!Number.isInteger(p.duration) || p.duration < 4 || p.duration > 30) gecersiz.push(`duration=${bayrak.duration}`)
  for (const [ad, izin] of [['generate_audio', ['true', 'false']], ['draft', ['true', 'false']], ['bitrate_mode', ['standard', 'high']]]) if (bayrak[ad] != null && !izin.includes(bayrak[ad])) gecersiz.push(`${ad}=${bayrak[ad]}`)
  if (bayrak.draft === 'true' && bayrak.draft_job_id) gecersiz.push('draft=true with draft_job_id')
  if (gecersiz.length) bitir(1, `Invalid values: ${gecersiz.join('; ')}`)
  if (p.mode === 't2v' && medyalar.length) bitir(1, 'Model does not accept media inputs in mode t2v')
  if (medyalar.filter(m => m.role === 'image_references').length > 30) bitir(1, 'Invalid values: image_references (max 30)')
  for (const m of medyalar) if (!UUID.test(m.value) && !fs.existsSync(m.value)) bitir(1, `Error: '${m.value}' is neither a UUID nor an existing file path`)
  if (bayrak.draft_job_id) {
    const t = durum.isler[bayrak.draft_job_id]
    if (!t || !t.params.draft) bitir(1, `Invalid values: draft_job_id=${bayrak.draft_job_id} (not a draft job)`)
    if (t.status !== 'completed') bitir(1, `Invalid values: draft_job_id=${bayrak.draft_job_id} (draft not completed)`)
    if (Date.now() - Date.parse(t.olusturma) > GUN7) bitir(1, `Invalid values: draft_job_id=${bayrak.draft_job_id} (draft expired)`)
    p.draft_job_id = bayrak.draft_job_id
    p.duration = t.params.duration // taslağın süresi faturalanır, duration yok sayılır (HF-06)
    if (!p.prompt) p.prompt = t.params.prompt
  }
  const credits = p.draft ? TASLAK_SN * p.duration : KREDI_SN[p.resolution] * p.duration
  return { model, p, credits }
}
const kayitYap = is => {
  const tamam = is.status === 'completed'
  return { id: is.id, job_type: is.job_type, status: is.status, result_url: tamam ? `${TABAN}/medya/${is.id}.mp4` : null, params: is.params, medias: is.medias, thumbnail_url: tamam ? `${TABAN}/k/${is.id}.jpg` : null, ...(is.adjustments ? { adjustments: is.adjustments } : {}) }
}

if (alt === 'cost') {
  const { credits } = denetle(oku())
  if (arizaAl('cost_gecici')) bitir(3, 'Error: Higgsfield API error (HTTP 503)')
  if (bayrak.json) bas({ credits }); else process.stdout.write(`${credits} credits\n`)
  process.exit(0)
}
if (alt === 'create') {
  const { model, p, credits } = denetle(oku())
  if (ARIZA === 'belirsiz' || arizaAl('create_belirsiz')) bitir(3, 'Error: request failed (no response received)')
  const ayar = arizaAl('ayarlama')
  const icerik = ARIZA === 'icerik' || arizaAl('icerik')
  const acildiYanitYok = arizaAl('create_belirsiz_acildi')
  const id = randomUUID()
  const adjustments = ayar && typeof ayar === 'object' ? ayar : null
  if (adjustments) Object.assign(p, adjustments) // en yakın izinli değere çekildi (HF-16)
  durumla(d => { d.isler[id] = { id, job_type: model, status: 'in_progress', params: p, medias: medyalar, sorgu: 0, olusturma: new Date().toISOString(), credits, ...(adjustments ? { adjustments } : {}), ...(icerik ? { sonuc_durumu: 'nsfw' } : {}) } })
  if (acildiYanitYok) bitir(3, 'Error: request failed (no response received)') // iş sunucuda açıldı, kimlik dönmedi
  if (bayrak.json) bas([id]); else process.stdout.write(`${id}\n`)
  process.exit(0)
}
if (alt === 'get' || alt === 'wait') {
  if (arizaAl('get_gecici')) bitir(3, 'Error: Higgsfield API error (HTTP 503)')
  const gereken = +(arizalar().sorgu_gereken ?? SORGU_GEREKEN) || 2
  const kayit = durumla(d => {
    const is = d.isler[konum[0]]
    if (!is) return null
    is.sorgu++
    if (is.status === 'in_progress' && (alt === 'wait' || is.sorgu >= gereken)) is.status = is.sonuc_durumu || (ARIZA === 'icerik' ? 'nsfw' : 'completed')
    return kayitYap(is)
  })
  if (!kayit) bitir(3, `Error: Higgsfield API error (HTTP 404): job ${konum[0]} not found`)
  if (bayrak.json) bas(kayit); else process.stdout.write(`${kayit.result_url || kayit.status}\n`)
  process.exit(0)
}
if (alt === 'list') {
  const liste = Object.values(oku().isler).map(kayitYap)
  if (bayrak.json) bas(liste); else process.stdout.write(liste.map(x => `${x.id} ${x.status}`).join('\n') + '\n')
  process.exit(0)
}
bitir(1, `Error: unknown command "${alt}" for "higgsfield generate"`)

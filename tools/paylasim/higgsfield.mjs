// Higgsfield köprüsü. Abonelik kredisini kullanan resmî yol CLI'dır (olcum/OZET.md §1).
// CLI sözdiziminin kaynağı: higgsfield-cli öncüsünün bulguları, paylaşım hattı oturumunun iş akışı dökümü
//   wf_c8a22576-5fa/journal.jsonl satır 9 (bulgu kimlikleri HF-xx aşağıda).
//   Öncünün okuduğu birincil kaynaklar: github.com/higgsfield-ai/cli README L53-65, L91-111, L399-406, L582-621, L658-662;
//   higgsfield.ai/blog/higgsfield-cli (2026-10-19); canlı models_get model_id=seedance_2_5 (18 Kas 2026).
// Kip: HIGGSFIELD_KIP=sahte (varsayılan; kredi harcamaz, yerel sahte video) | cli (gerçek üretim; `higgsfield auth login` gerekir).
// Kalite: The Reader 18 Kas 2026 «4 k ya gerek yom 1080 p yeter» → en yüksek kaliteli model seedance_2_5 + bitrate high (OZET.md:15), 1080p, 9:16.
// Akış: onay isteyen hesapta taslak() 480p ucuz taslak (`--draft true`) → onay → kesinlestir() aynı çekimi 1080p yapar (`--draft_job_id`,
//       taslak 7 gün geçerli; HF-06, arastirma/UYARLAMALAR.md:36). Otomatik hesapta uret() doğrudan 1080p.
// Gönderim güvenliği (HF-09, HF-22; denetim K03): maliyet (`generate cost`, iş açmaz) → kredi tavanı (iş ve gün) ile ön kayıt, tek kilitte →
//   create → kimlik deftere → `generate get` döngüsü (geçici hatada süre dolana dek yeniden sorar) → indir. Yarım iş anahtarla (kuyruk kimliği)
//   bulunur ve yeniden gönderilmeden sürdürülür; belirsiz create `generate list --json` ile mutabakata girer (aynı model, istem ve
//   parametre, deftere bağlanmamış tek iş); bulunamazsa yeniden gönderim yalnız insan onayıyla (vazgec ya da yenidenGonder, sonra yeni iş).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import { KopruHatasi, atomikYaz, bekle, canli, gunluk, kilitliSync, kimlik, maskele, yerelGun } from './ortak.mjs'
import { bilgi, sahteVideo } from './video.mjs'

export const VARSAYILAN = {
  model: process.env.HIGGSFIELD_MODEL || 'seedance_2_5',
  cozunurluk: '1080p',
  oran: '9:16',
  ses: true,
  bitrate: 'high',
}
export const TASLAK_GECERLILIK_GUN = 7 // HF-06: "draft: 480p taslak, yedi gün içinde tamamlanabilir"
// Sahte kip kredi oranları, resmî örneklerden (HF-12): 1080p 10 sn = 160 kredi → 16/sn · taslak 5 sn = 15 kredi → 3/sn.
// Son hâlin taslaktan ayrı ve tam fiyatla faturalandığı varsayımdır (HF-12 "onaylanan yaklaşık 95"); gerçek değer ████ (CLI kurulu değil, `generate cost` ölçülmedi).
export const SAHTE_KREDI_SANIYE = { son: 16, taslak: 3 }
const SAHTE_PIKSEL = { taslak: [480, 854], son: [1080, 1920] }
// seedance_2_5 canlı şeması (HF-06): duration 4-30 · resolution 480p|720p|1080p|4k (4k köprüde kapalı) · aspect_ratio varsayılanı 16:9 (her çağrıda 9:16 açık verilir)
const SEEDANCE = { sure: [4, 30], cozunurluklar: ['480p', '720p', '1080p'] }
export const BITIS_DURUMLARI = ['completed', 'failed', 'nsfw', 'ip_detected'] // HF-10: completed · in_progress · waiting · failed · nsfw · ip_detected
// Kredi tavanı: Higgsfield'da sunucu tarafı tavan yok, tavanı köprü koyar (HF-22; UYARLAMALAR.md:64 Ö1). Sayılar köprü varsayılanıdır, Higgsfield'dan değil:
//   iş başı 480 = seedance_2_5 en uzun süre 30 sn (HF-06) × 1080p resmî örnek oranı 16 kredi/sn (HF-12: 10 sn 1080p = 160);
//   gün başı 960 ≥ doğrudan 1080p'de (D1, taslak yok) varsayılan takvimin en dolu günü + payı (ortak.mjs TOHUM.takvim, × 16 kredi/sn):
//     takvim 432 (@recla.app 12:00 Yüz değiştirme 8 sn 128 + 19:30 Kunduz günlüğü 9 sn 144 + @pcssoft 12:30 10 sn 160)
//     + 2 tek seferlik 10 sn (320) + 1 revize 10 sn (160) = 912 → 960. Prototip bu sayıyı buradan okur (betik/uret.py HF_TAVAN; denetim DZ-4).
//   Değiştirmek: HIGGSFIELD_IS_TAVANI, HIGGSFIELD_GUN_TAVANI (0 = kapalı). Gün, yerel takvim günüdür; gönderilen her iş sayılır (iade düşülmez).
export const TAVAN_VARSAYILAN = { is: 480, gun: 960 }
// Çok kiracı (19 Kas, denetçi B1): işçi her işletmeye ayrı ciktiDizini verir ama üretim Recla'nın tek Higgsfield girişinden.
// HIGGSFIELD_ORTAK_DEFTER (klasör) verilirse her gönderim ayrıca bu ortak deftere yazılır ve gün tavanı bütün işletmelerin
// toplamına da uygulanır (HIGGSFIELD_PLATFORM_GUN_TAVANI; varsayılan tek işletmeli dönemin gün tavanı). Ortak kayıt iade düşmez.
const ORTAK_TAVAN_VARSAYILAN = TAVAN_VARSAYILAN.gun
// HF-16: desteklenmeyen değer sessizce en yakına çekilir ve `adjustments` haritasında döner. Bu üç alandan biri değiştiyse video
// "beklenen biçim değil" sayılır, kipten bağımsız onaysız paylaşılmaz (denetim K05). Taslakta çözünürlük zaten 480p'dir (HF-06), sayılmaz.
export const BICIM_ALANLARI = ['aspect_ratio', 'resolution', 'duration']

// HF-15 (#94): çok satırlı istem ilk boş satırda sessizce kesilir → satırlar " / " ile tek satıra iner.
export function istemDuzelt(istem) {
  return String(istem ?? '').split(/\r?\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ')
}
export const sureSinirla = s => Math.min(SEEDANCE.sure[1], Math.max(SEEDANCE.sure[0], Math.round(+s || 8)))

// Model parametreleri doğrudan bayrak (gerçek sözdizimi):
//  HF-04 (README L53-65, L91-111): `higgsfield generate create <job_set_type> --prompt "…" --<model_param> <değer> … --json --no-color`;
//        `--param k=v` ya da `--set` YOK · `--aspect_ratio` = `--aspect-ratio` · mantıksal değer `true`/`false` · çoklu medyada bayrak tekrarlanır.
//        README örneği: `generate create seedance_2_5 --prompt "…" --aspect_ratio 16:9 --duration 5 --resolution 1080p --mode t2v --bitrate_mode high --wait`
//  HF-06 (seedance_2_5 şeması): `--mode omni_reference --image-references ./ref.png --aspect_ratio 9:16 --duration 8 --resolution 1080p
//        --generate_audio false --draft true`; t2v medya almaz (maskot referansı → omni_reference); son hâl `--draft_job_id <id> --resolution 1080p`,
//        taslağın süresi faturalanır, duration yok sayılır (son hâlde gönderilmez).
//  HF-08: medya bayrağı yerel dosya yolu ya da UUID alır, URL almaz. HF-11: `generate cost` create ile aynı argümanları alır.
//  Ölçülemeyen (J9 olculemeyen): son hâl çağrısının --prompt ve --mode isteyip istemediği ████; köprü aynı istem, kip ve referansla gönderir.
export function cliBayraklari({ istem, sure, oran = VARSAYILAN.oran, cozunurluk = VARSAYILAN.cozunurluk, ses = VARSAYILAN.ses, bitrate = VARSAYILAN.bitrate, referanslar = [], taslak = false, taslakKimligi = null }) {
  if (!SEEDANCE.cozunurluklar.includes(cozunurluk)) throw new KopruHatasi('HF_AYAR', `Çözünürlük ${cozunurluk} köprüde kapalı (1080p yeter; 4k sunulmaz).`)
  if (taslak && taslakKimligi) throw new KopruHatasi('HF_AYAR', 'Taslak ve kesinleştirme aynı çağrıda olmaz.')
  const b = ['--prompt', istemDuzelt(istem)]
  b.push('--mode', referanslar.length ? 'omni_reference' : 't2v')
  for (const r of referanslar) b.push('--image-references', r)
  b.push('--aspect_ratio', oran)
  if (taslakKimligi) b.push('--draft_job_id', taslakKimligi)
  else b.push('--duration', String(sureSinirla(sure)))
  b.push('--resolution', cozunurluk, '--generate_audio', String(!!ses), '--bitrate_mode', bitrate)
  if (taslak) b.push('--draft', 'true')
  return b
}
// Bayrak dizisi → nesne (mutabakatta iş kaydının params alanıyla karşılaştırmak için)
export function bayrakNesnesi(b = []) {
  const o = {}
  for (let i = 0; i < b.length - 1; i += 2) {
    const ad = String(b[i]).replace(/^--/, '').replace(/^aspect-ratio$/, 'aspect_ratio')
    if (ad === 'image-references') (o.image_references = o.image_references || []).push(b[i + 1])
    else o[ad] = b[i + 1]
  }
  return o
}
function paramlarUyar(p, istenen) {
  if (!p || typeof p !== 'object') return false
  const taslakMi = istenen.draft === 'true'
  for (const k of ['prompt', 'duration', 'resolution', 'aspect_ratio', 'draft_job_id']) {
    if (istenen[k] === undefined || (taslakMi && k === 'resolution')) continue
    if (p[k] === undefined || String(p[k]) !== String(istenen[k])) return false
  }
  return (p.draft === true || p.draft === 'true') === taslakMi
}
// HF-16: adjustments haritası (anahtar = değişen parametre). Dizi gelirse dizgi öğeleri alınır.
export function bicimDegisenler(ayarlamalar, tur) {
  let a = []
  if (Array.isArray(ayarlamalar)) a = ayarlamalar.filter(x => typeof x === 'string')
  else if (ayarlamalar && typeof ayarlamalar === 'object') a = Object.keys(ayarlamalar)
  return a.filter(x => BICIM_ALANLARI.includes(x) && !(tur === 'taslak' && x === 'resolution'))
}

// ---- Çıktı okuma: gerçek alan adları ----
function jsonCoz(cikti, ne) {
  const s = String(cikti ?? '').trim()
  try { return JSON.parse(s) } catch {}
  const i = s.search(/^[[{]/m) // önüne uyarı satırı düşmüşse (ör. "Note: adjustments applied")
  if (i > 0) { try { return JSON.parse(s.slice(i)) } catch {} }
  throw new KopruHatasi('HF_CIKTI', `Higgsfield ${ne} çıktısı beklenen JSON değil.`, { ornek: s.slice(0, 160) })
}
// HF-11: `generate cost … --json` → `{"credits": N}` (#43); metin kipinde "80 credits".
export function maliyetOku(cikti) {
  let v = null
  try { v = jsonCoz(cikti, 'cost') } catch {}
  if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.credits === 'number' && isFinite(v.credits)) return v.credits
  const m = String(cikti ?? '').match(/(\d+(?:\.\d+)?)\s*credits?\b/i)
  if (m) return +m[1]
  throw new KopruHatasi('HF_CIKTI', 'Higgsfield maliyet çıktısında credits alanı yok.', { ornek: String(cikti ?? '').slice(0, 160) })
}
// HF-09/HF-10: `generate create … --json` (--wait'siz) → `["<job_id>"]`; savunmacı: nesne ya da nesne dizisi de kabul.
export function isKimligiOku(cikti) {
  const v = jsonCoz(cikti, 'create')
  const ilk = Array.isArray(v) ? v[0] : v
  const id = typeof ilk === 'string' ? ilk : (ilk && typeof ilk === 'object' ? ilk.id : null)
  if (!id) throw new KopruHatasi('HF_CIKTI', 'Higgsfield create çıktısında iş kimliği yok.', { ornek: String(cikti ?? '').slice(0, 160) })
  return String(id)
}
const kayitCevir = k => ({ kimlik: k.id ?? null, tur: k.job_type ?? null, durum: k.status ?? null, adres: k.result_url ?? null, kucuk_resim: k.thumbnail_url ?? null, parametreler: k.params ?? null, ayarlamalar: k.adjustments ?? null })
// HF-10: iş kaydı (`generate get|wait <id> --json`): id · job_type · status · result_url · params · medias · thumbnail_url (+ adjustments, HF-16).
export function isKaydiOku(cikti) {
  const v = jsonCoz(cikti, 'iş kaydı')
  const k = Array.isArray(v) ? v[0] : v
  if (!k || typeof k !== 'object') throw new KopruHatasi('HF_CIKTI', 'Higgsfield iş kaydı boş.')
  return kayitCevir(k)
}
// HF-10: `generate list --json` → kayıt dizisi (README: `generate list --json | jq -r '.[] | select(.status=="completed") | .result_url'`).
export function isListesiOku(cikti) {
  const v = jsonCoz(cikti, 'list')
  if (!Array.isArray(v)) throw new KopruHatasi('HF_CIKTI', 'Higgsfield list çıktısı dizi değil.', { ornek: String(cikti ?? '').slice(0, 160) })
  return v.filter(x => x && typeof x === 'object').map(kayitCevir)
}

// stdin /dev/null ('ignore'): `--prompt`suz komut açık stdin'de asılı kalır (HF-15, #111). İstem argv'de gider, kabuktan geçmez (HF-04).
function cliCalistir(cli, args, { zamanAsimi = 60000 } = {}) {
  return new Promise((coz, red) => {
    let cikti = '', hata = ''
    let c
    try { c = spawn(cli, args, { stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { return red(e) }
    const sayac = setTimeout(() => { c.kill('SIGTERM'); red(new KopruHatasi('HF_ZAMAN', 'Higgsfield yanıt vermedi (zaman aşımı).')) }, zamanAsimi)
    c.stdout.on('data', d => { cikti += d })
    c.stderr.on('data', d => { hata += d })
    c.on('error', e => { clearTimeout(sayac); red(e) })
    c.on('close', kod => { clearTimeout(sayac); coz({ kod, cikti, hata }) })
  })
}

// HF-03 hata metinleri (README L658-662, troubleshooting.md L3-34, #109): çıkış 0 başarı; API, ağ ve zaman aşımı 3; ötekiler belgelenmemiş.
// ayrinti.asama: once (iş açılmadı) · belirsiz (açılmış olabilir) · sonra (iş açık, sunucuda sürer; yeniden gönderilmez, sürdürülür).
const HF_HATALARI = [
  [/session expired|not authenticated|stored credentials|older auth flow|authorization failed|authorization timed out|cannot reach token endpoint/i, 'HF_OTURUM', 'Higgsfield oturumu yok ya da süresi doldu. Terminalde: higgsfield auth login'],
  [/no workspace selected|workspace_membership_required/i, 'HF_CALISMA_ALANI', 'Higgsfield çalışma alanı seçili değil. Terminalde: higgsfield workspace list --json, sonra kişisel çalışma alanını seç.'],
  [/insufficient (credits|balance)|not enough credits/i, 'HF_KREDI', 'Higgsfield kredisi yetmiyor.'],
  [/missing required params|invalid values|unknown params|unknown model|model accepts only|does not accept media|unknown media role|neither a uuid nor an existing file path/i, 'HF_AYAR', 'Higgsfield isteği ayar hatasıyla reddetti (iş açılmadı, yeniden denenmez)'],
  [/http 429|http 5\d\d|no response received|captcha|failed to decode response/i, 'HF_GECICI', 'Higgsfield geçici hata verdi'],
]
const belirsiz = ozet => new KopruHatasi('HF_BELIRSIZ', `Higgsfield gönderimi belirsiz bitti (${ozet}); iş açılmış olabilir.`, { adim: 'create', asama: 'belirsiz' })
const belirsizKaldi = (yerel, ozet) => new KopruHatasi('HF_BELIRSIZ', `Higgsfield gönderimi belirsiz bitti (${String(ozet).slice(0, 200)}); iş açılmış olabilir, kör yeniden gönderilmez (HF-09). higgsfield generate list --json ile aynı model, istem ve parametreli iş arandı, bulunamadı. Yeniden göndermek insan onayı ister (kuyrukta uretimi_yeniden_gonder; onayda onayla yeniden_gonder: true).`, { adim: 'create', asama: 'belirsiz', yerel })
function cliHatasi(e, sonuc, adim) {
  const asama = adim === 'get' || adim === 'list' ? 'sonra' : 'once'
  if (e && e.code === 'ENOENT') return new KopruHatasi('HF_CLI_YOK', 'Higgsfield CLI bu Mac\'te kurulu değil. Kurulum: npm i -g @higgsfield/cli, sonra: higgsfield auth login', { adim, asama })
  if (e instanceof KopruHatasi) { if (adim === 'create' && e.kod === 'HF_ZAMAN') return belirsiz('zaman aşımı'); e.ayrinti = { adim, asama, ...e.ayrinti }; return e }
  const metin = `${(sonuc && sonuc.hata) || ''} ${(sonuc && sonuc.cikti) || ''}`.trim()
  const ozet = metin.slice(0, 300) || (e && e.message) || 'bilinmeyen hata'
  for (const [desen, kod, ileti] of HF_HATALARI) {
    if (!desen.test(metin)) continue
    if (kod === 'HF_GECICI' && adim === 'create') return belirsiz(ozet)
    return new KopruHatasi(kod, ['HF_AYAR', 'HF_GECICI'].includes(kod) ? `${ileti}: ${ozet}` : ileti, { adim, asama, cikis: sonuc && sonuc.kod })
  }
  if (adim === 'create' && sonuc && sonuc.kod === 3) return belirsiz(ozet)
  return new KopruHatasi('HF_HATA', `Higgsfield ${adim} başarısız: ${ozet}`, { adim, asama, cikis: sonuc && sonuc.kod })
}

// İş defteri (ciktiDizini/isler.json): ön kayıt (yerel-…, create'ten önce) ve iş kaydı (Higgsfield iş kimliği) kilitli yazılır (süreçler arası).
// Kayıt durumları: gonderiliyor · bilinmiyor (create belirsiz) · gonderilmedi · eslesti (ön kayıt işe bağlandı) · vazgecildi (insan onayıyla bırakıldı)
//   · gonderildi · tamam · failed | nsfw | ip_detected.
const BITMEMIS = ['gonderiliyor', 'gonderildi', 'bilinmiyor']
const KAPALI = ['gonderilmedi', 'vazgecildi', 'eslesti']
const SAYILAN_YEREL = ['gonderiliyor', 'bilinmiyor', 'vazgecildi']
function isDefteri(dizin) {
  const yol = path.join(dizin, 'isler.json')
  const oku = () => { try { return JSON.parse(fs.readFileSync(yol, 'utf8')) } catch { return {} } }
  const yazIc = t => atomikYaz(yol, maskele(JSON.stringify(t, null, 2)))
  return {
    oku,
    al: id => oku()[id] || null,
    yaz(id, alanlar) { return kilitliSync(yol, () => { const t = oku(); t[id] = { ...(t[id] || {}), ...alanlar }; yazIc(t); return t[id] }) },
    islem(fn) { return kilitliSync(yol, () => { const t = oku(); const r = fn(t); yazIc(t); return r }) },
  }
}
// Günün gönderilen kredisi: iş kayıtları (gönderilmedi dışında) + işe bağlanmamış ön kayıtlar (gönderiliyor, bilinmiyor, vazgeçildi).
function gunHarcamasi(t, gun) {
  let top = 0
  for (const k of Object.values(t)) {
    if (typeof k.kredi !== 'number' || !k.gonderim || yerelGun(new Date(k.gonderim)) !== gun) continue
    if (k.yerel ? SAYILAN_YEREL.includes(k.durum) : k.durum !== 'gonderilmedi') top += k.kredi
  }
  return top
}

// İşletmenin ekranındaki harcama dökümü için defter özeti: yalnız sayı, tarih, tür ve durum (istem, dosya yolu, bayrak yok).
// Gerçek kredi Higgsfield'in maliyet yanıtından gelir; sahte- kayıtların kredisi tahmindir (deneme kipi), ayrı sayılır.
// Kayıt seçimi gunHarcamasi ile aynı kural (eşleşmiş ön kayıt iki kez sayılmaz). Günler yerel takvim günüdür (tavanla aynı).
const OZET_DURUMLARI = ['gonderiliyor', 'bilinmiyor', 'vazgecildi', 'gonderildi', 'tamam', 'failed', 'nsfw', 'ip_detected']
export function defterOzeti(t, simdi = new Date(), tavan = null) {
  const bugun = yerelGun(simdi)
  const hafta = new Set(Array.from({ length: 7 }, (_, i) => yerelGun(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() - i, 12))))
  const ay = bugun.slice(0, 7)
  const bos = () => ({ kredi: 0, is: 0 })
  const ozet = { gercek: { bugun: bos(), hafta: bos(), ay: bos() }, deneme: { bugun: bos(), hafta: bos(), ay: bos() } }
  const isler = []
  for (const [id, k] of Object.entries(t || {})) {
    if (!k || typeof k.kredi !== 'number' || !isFinite(k.kredi) || !k.gonderim || !isFinite(Date.parse(k.gonderim))) continue
    if (!(k.yerel ? SAYILAN_YEREL.includes(k.durum) : k.durum !== 'gonderilmedi')) continue
    const deneme = String(id).startsWith('sahte-')
    const gun = yerelGun(new Date(k.gonderim))
    const kume = deneme ? ozet.deneme : ozet.gercek
    for (const [ad, uyar] of [['bugun', gun === bugun], ['hafta', hafta.has(gun)], ['ay', gun.slice(0, 7) === ay]]) {
      if (uyar) { kume[ad].kredi += k.kredi; kume[ad].is += 1 }
    }
    isler.push({ zaman: new Date(k.gonderim).toISOString(), kredi: k.kredi, tur: k.tur === 'taslak' ? 'taslak' : 'son', durum: OZET_DURUMLARI.includes(k.durum) ? k.durum : 'diger', deneme })
  }
  isler.sort((a, b) => (a.zaman < b.zaman ? 1 : -1))
  const g = ozet.gercek.ay.is > 0, d = ozet.deneme.ay.is > 0
  return {
    kaynak: g && d ? 'karisik' : g ? 'higgsfield' : d ? 'deneme' : 'yok',
    gun: bugun,
    ...ozet,
    pay_bugun: gunHarcamasi(t || {}, bugun), // tavan denetimiyle aynı sayı (deneme kipinin tahmini dahil)
    tavan: tavan || null,
    son_isler: isler.slice(0, 10),
  }
}

const renk = etiket => ['0x1a1030', '0x30180c', '0x0c2a1e', '0x101c33'][[...String(etiket)].reduce((a, c) => a + c.charCodeAt(0), 0) % 4]

export function higgsfield({
  kip = process.env.HIGGSFIELD_KIP || 'sahte',
  cli = process.env.HIGGSFIELD_CLI || 'higgsfield',
  ciktiDizini,
  sorguAraligi = +(process.env.HIGGSFIELD_SORGU_ARALIGI || 10000), // HF-24: video için önce bekle, sonra 5-10 sn aralık yeter
  ilkBekleme = +(process.env.HIGGSFIELD_ILK_BEKLEME || 45000),
  beklemeSiniri = +(process.env.HIGGSFIELD_BEKLEME || 30 * 60000), // HF-09: 1080p iş varsayılan 10 dk `--wait`i aşabiliyor
  captchaBekleme = 30000, // HF-03: DataDome captcha'da 30 sn bekle
  isTavani = process.env.HIGGSFIELD_IS_TAVANI ? +process.env.HIGGSFIELD_IS_TAVANI : TAVAN_VARSAYILAN.is, // boş = varsayılan (mcp-bassiz ${X:-})
  gunTavani = process.env.HIGGSFIELD_GUN_TAVANI ? +process.env.HIGGSFIELD_GUN_TAVANI : TAVAN_VARSAYILAN.gun,
} = {}) {
  if (!ciktiDizini) throw new Error('higgsfield: ciktiDizini gerekli')
  const model = VARSAYILAN.model
  const defter = isDefteri(ciktiDizini)
  const ortakDizin = process.env.HIGGSFIELD_ORTAK_DEFTER || ''
  const ortak = ortakDizin ? (fs.mkdirSync(ortakDizin, { recursive: true }), isDefteri(ortakDizin)) : null
  const platformTavani = process.env.HIGGSFIELD_PLATFORM_GUN_TAVANI ? +process.env.HIGGSFIELD_PLATFORM_GUN_TAVANI : ORTAK_TAVAN_VARSAYILAN // boş = varsayılan (denetçi r2 B1)
  const simdiIso = () => new Date().toISOString()
  // Yerel defter kilidinin İÇİNDE çağrılır (kilit sırası her işletmede aynı: önce kendi defteri, sonra ortak; kilitlenme yok).
  function ortakKaydet(kredi) {
    if (!ortak) return
    ortak.islem(t => {
      const gun = yerelGun(new Date())
      let harcanan = 0
      for (const [id, k] of Object.entries(t)) { // iki günden eski kayıt budanır (defter büyümesin; Ö2)
        if (!k.gonderim || Date.now() - Date.parse(k.gonderim) > 2 * 86400e3) { delete t[id]; continue }
        if (typeof k.kredi === 'number' && yerelGun(new Date(k.gonderim)) === gun) harcanan += k.kredi
      }
      if (platformTavani > 0 && harcanan + kredi > platformTavani) throw new KopruHatasi('HF_TAVAN', `Bugün bütün işletmelerde ${harcanan} kredi gönderildi; bu iş (${kredi}) ile platform gün tavanı ${platformTavani} aşılır. Gönderilmedi.`, { asama: 'once', kredi, harcanan, tavan: platformTavani, platform: true })
      t[kimlik('ortak')] = { kredi, gonderim: simdiIso() }
    })
  }

  function tavanDenetle(t, kredi) {
    if (isTavani > 0 && kredi > isTavani) throw new KopruHatasi('HF_TAVAN', `Bu iş ${kredi} kredi; iş başı tavan ${isTavani}. Gönderilmedi (tavan: HIGGSFIELD_IS_TAVANI).`, { asama: 'once', kredi, tavan: isTavani })
    const harcanan = gunHarcamasi(t, yerelGun(new Date()))
    if (gunTavani > 0 && harcanan + kredi > gunTavani) throw new KopruHatasi('HF_TAVAN', `Bugün ${harcanan} kredi gönderildi; bu iş (${kredi}) ile gün tavanı ${gunTavani} aşılır. Gönderilmedi (tavan: HIGGSFIELD_GUN_TAVANI).`, { asama: 'once', kredi, harcanan, tavan: gunTavani })
  }
  async function calistir(args, adim, zamanAsimi = 60000) {
    let s
    try { s = await cliCalistir(cli, args, { zamanAsimi }) } catch (e) { throw cliHatasi(e, null, adim) }
    if (s.kod !== 0) throw cliHatasi(null, s, adim)
    return s
  }
  async function cliMaliyet(bayrak) {
    if (model !== 'seedance_2_5') throw new KopruHatasi('HF_MODEL', `Köprü yalnız seedance_2_5 bayraklarını biliyor (HF-06, HF-07); ${model} için eşleme yazılmadı.`, { asama: 'once' })
    return maliyetOku((await calistir(['generate', 'cost', model, ...bayrak, '--json', '--no-color'], 'cost')).cikti)
  }

  function isiBagla(yerel, id, ek) {
    defter.islem(t => {
      const { yerel: _y, durum: _d, pid: _p, hata: _h, ileti: _i, mutabakat: _m, ...kalan } = t[yerel] || {}
      t[id] = { ...(t[id] || {}), ...kalan, ...ek, durum: 'gonderildi', on_kayit: yerel }
      t[yerel] = { ...t[yerel], durum: 'eslesti', is: id }
      if (kalan.taslak && t[kalan.taslak]) t[kalan.taslak].kesinlesen = id // aynı taslak ikinci kez ödenmez
    })
  }
  // HF-09: belirsiz create'ten sonra `generate list --json`: aynı model, istem ve parametreli, deftere bağlanmamış tek iş aranır.
  async function mutabakat(yerel) {
    const k = defter.al(yerel)
    if (!k || !k.bayrak) return null
    let liste
    try { liste = isListesiOku((await calistir(['generate', 'list', '--json', '--no-color'], 'list')).cikti) }
    catch (e) { defter.yaz(yerel, { mutabakat: { zaman: simdiIso(), hata: e.kod || 'HATA' } }); return null }
    const istenen = bayrakNesnesi(k.bayrak)
    const bilinen = new Set(Object.entries(defter.oku()).filter(([, x]) => !x.yerel).map(([id]) => id))
    const adaylar = liste.filter(j => j.kimlik && j.tur === model && !bilinen.has(String(j.kimlik)) && paramlarUyar(j.parametreler, istenen))
    defter.yaz(yerel, { mutabakat: { zaman: simdiIso(), aday: adaylar.length } })
    gunluk('higgsfield', { kip, olay: 'mutabakat', yerel, aday: adaylar.length })
    if (adaylar.length !== 1) return null // bulunamadı ya da birden çok: tahmin edilmez
    const id = String(adaylar[0].kimlik)
    isiBagla(yerel, id, { mutabakat: true })
    return id
  }
  // 1. adım: maliyet (aynı argümanlar, iş açmaz, HF-11) → tavan + ön kayıt (tek kilit) → create --json (--wait yok) → kimlik deftere.
  async function cliGonder({ tur, bayrak, dosya, kayit }) {
    const kredi = await cliMaliyet(bayrak)
    const yerel = defter.islem(t => {
      tavanDenetle(t, kredi)
      ortakKaydet(kredi)
      const y = `yerel-${kimlik('hf')}`
      t[y] = { ...kayit, tur, model, kredi, dosya, bayrak, yerel: true, durum: 'gonderiliyor', gonderim: simdiIso(), pid: process.pid }
      return y
    })
    let id
    try {
      id = isKimligiOku((await calistir(['generate', 'create', model, ...bayrak, '--json', '--no-color'], 'create', 120000)).cikti)
    } catch (e) {
      const h = e instanceof KopruHatasi ? e : cliHatasi(e, null, 'create')
      if (h.kod === 'HF_BELIRSIZ' || h.kod === 'HF_CIKTI') {
        defter.yaz(yerel, { durum: 'bilinmiyor', hata: h.kod, ileti: h.message })
        gunluk('higgsfield', { kip, olay: 'create-belirsiz', yerel, tur, kod: h.kod })
        const bulunan = await mutabakat(yerel)
        if (bulunan) return bulunan
        throw belirsizKaldi(yerel, h.message)
      }
      defter.yaz(yerel, { durum: 'gonderilmedi', hata: h.kod })
      h.ayrinti = { ...h.ayrinti, asama: 'once' }
      throw h
    }
    isiBagla(yerel, id, {})
    return id
  }
  // 2. adım: `generate get <id> --json` ile bitiş durumuna dek sorgu (geçici hata ve tek sorgunun zaman aşımı süre içinde yeniden sorulur)
  // → result_url indirilir. bekleyerek=false: tek sorgu; bitmediyse {bitmedi}.
  async function cliBitir(id, { bekleyerek = true } = {}) {
    if (bekleyerek && ilkBekleme > 0) await bekle(ilkBekleme)
    const bitis = Date.now() + beklemeSiniri
    let k = null
    for (;;) {
      let gecici = null
      try { k = isKaydiOku((await calistir(['generate', 'get', id, '--json', '--no-color'], 'get')).cikti) }
      catch (e) {
        if (!['HF_GECICI', 'HF_ZAMAN', 'HF_CIKTI'].includes(e.kod)) { e.ayrinti = { ...e.ayrinti, is: id, asama: 'sonra' }; throw e } // ör. oturum düştü: iş sunucuda sürer
        gecici = e; k = null
        gunluk('higgsfield', { kip, olay: 'get-gecici', is: id, kod: e.kod })
      }
      if (k && BITIS_DURUMLARI.includes(k.durum)) break
      if (!bekleyerek) return { bitmedi: true, is_kimligi: id, durum: k ? k.durum : null, hata: gecici ? gecici.kod : null }
      if (Date.now() >= bitis) throw new KopruHatasi('HF_ZAMAN', `Higgsfield işi ${id} beklenen sürede bitmedi (son durum: ${k ? k.durum : gecici && gecici.kod}); iş sunucuda sürüyor olabilir, yeniden gönderilmez, takvimi_isle sonraki turda sürdürür. Bak: higgsfield generate get ${id} --json`, { is: id, asama: 'sonra' })
      await bekle(gecici && /captcha/i.test(gecici.message) ? Math.max(sorguAraligi, captchaBekleme) : sorguAraligi)
    }
    return isiTamamla(id, k)
  }
  async function isiTamamla(id, k) {
    const kayit = defter.al(id)
    if (!kayit || !kayit.dosya) throw new KopruHatasi('HF_HATA', `İş defterinde ${id} yok.`, { is: id, asama: 'sonra' })
    if (k.durum !== 'completed') {
      defter.yaz(id, { durum: k.durum, bitis: simdiIso() })
      throw new KopruHatasi('HF_ICERIK', `Higgsfield işi tamamlanmadı (${k.durum}); istem değişmeli.`, { is: id, durum: k.durum, asama: 'sonra', bitti: true })
    }
    if (!k.adres) throw new KopruHatasi('HF_HATA', 'Higgsfield iş kaydında result_url yok.', { is: id, asama: 'sonra' })
    let y
    try { y = await fetch(k.adres) } catch (e) { throw new KopruHatasi('HF_INDIRME', `Üretilen video indirilemedi (${e.message}); iş tamam, sonra yeniden indirilir.`, { is: id, asama: 'sonra' }) }
    if (!y.ok) throw new KopruHatasi('HF_INDIRME', `Üretilen video indirilemedi (${y.status}); iş tamam, sonra yeniden indirilir.`, { is: id, asama: 'sonra' })
    atomikYaz(kayit.dosya, Buffer.from(await y.arrayBuffer()))
    const bicim = bicimDegisenler(k.ayarlamalar, kayit.tur)
    defter.yaz(id, { durum: 'tamam', bitis: simdiIso(), ayarlamalar: k.ayarlamalar || null, bicim_degisti: bicim })
    return sonucYap(id)
  }
  async function sonucYap(id) {
    const k = defter.al(id)
    const b = await bilgi(k.dosya)
    const bicim = k.bicim_degisti || []
    return {
      kimlik: path.basename(k.dosya, '.mp4'), tur: k.tur, is_kimligi: id, taslak_kimligi: k.tur === 'taslak' ? id : (k.taslak || null),
      dosya: k.dosya, kredi: k.kredi, model: k.model || model, cozunurluk: `${b.en}x${b.boy}`, sure: k.sure, kip, gecerlilik: k.gecerlilik || null,
      uyarilar: bicim.length ? [`Higgsfield şu ayarları değiştirdi: ${bicim.join(', ')} (HF-16); beklenen biçim değil, onaysız paylaşılmaz`] : [], bicim_degisti: bicim,
    }
  }

  // Anahtar: kuyruk kimliği (sunucu verir) ya da doğrudan çağrıda aynı isteğin içerik özeti. Yarım iş bu anahtarla bulunur.
  const icerikAnahtari = (...p) => 'icerik-' + crypto.createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0, 16)
  function anahtarKayitlari(anahtar) {
    return Object.entries(defter.oku()).filter(([, k]) => k.anahtar === anahtar && !KAPALI.includes(k.durum)).map(([id, k]) => ({ id, ...k }))
      .sort((a, b) => String(b.gonderim || '').localeCompare(String(a.gonderim || '')))
  }
  // Bitmemiş kayıt: ön kayıt (gonderiliyor/bilinmiyor) → mutabakat; gonderildi → sorgu.
  async function isiSurdur(k, { bekleyerek }) {
    let id = k.id
    if (k.yerel) {
      if (k.durum === 'gonderiliyor' && k.pid !== process.pid && canli(k.pid)) {
        if (!bekleyerek) return { bitmedi: true, durum: 'gonderiliyor' }
        throw new KopruHatasi('HF_SURUYOR', 'Aynı istek başka bir süreçte gönderiliyor; yeniden gönderilmedi.', { asama: 'sonra' })
      }
      const bulunan = await mutabakat(k.id)
      if (!bulunan) throw belirsizKaldi(k.id, k.ileti || k.hata || 'yarım kalan gönderim')
      id = bulunan
    }
    return cliBitir(id, { bekleyerek })
  }
  // Yeni gönderimden önce: aynı anahtarla bitmemiş (açık anahtarda bitmiş ama işlenmemiş) iş varsa yeniden gönderilmez, sürdürülür.
  async function yarimIs(anahtar, tamamDahil) {
    const k = anahtarKayitlari(anahtar).find(x => BITMEMIS.includes(x.durum) || (tamamDahil && x.durum === 'tamam'))
    if (!k) return null
    if (k.durum === 'tamam') return k.dosya && fs.existsSync(k.dosya) ? { ...(await sonucYap(k.id)), zaten: true } : null
    return isiSurdur(k, { bekleyerek: true })
  }
  async function yeniIs({ tur, istem, sure, referanslar, etiket, anahtar, taslakKimligi = null, onek, piksel, kredi_sn, ekKayit = {} }) {
    const kim = kimlik(onek)
    const dosya = path.join(ciktiDizini, `${kim}.mp4`)
    const kayit = { anahtar, istem, sure, referanslar, etiket, olusturma: simdiIso(), ...ekKayit }
    if (kip === 'sahte') {
      const kredi = sure * kredi_sn
      defter.islem(t => { tavanDenetle(t, kredi); ortakKaydet(kredi) })
      await sahteVideo({ cikti: dosya, sure, en: piksel[0], boy: piksel[1], zemin: renk(etiket) }) // aynı çekim: aynı süre, aynı zemin
      const id = `sahte-${kim}`
      defter.yaz(id, { ...kayit, tur, model, kredi, dosya, durum: 'tamam', gonderim: simdiIso() })
      if (taslakKimligi) defter.yaz(taslakKimligi, { kesinlesen: id })
      return sonucYap(id)
    }
    const bayrak = cliBayraklari({ istem, sure, referanslar, taslak: tur === 'taslak', taslakKimligi })
    const id = await cliGonder({ tur, bayrak, dosya, kayit })
    return cliBitir(id)
  }

  return {
    kip,
    model,
    isler: () => defter.oku(),
    gunHarcanan: () => gunHarcamasi(defter.oku(), yerelGun(new Date())),
    tavan: { is: isTavani, gun: gunTavani },

    // İş açmadan kredi (taslak ya da 1080p son hâl). Sahte kipte resmî örnek oranı.
    async maliyet({ sure = 8, istem = 'maliyet', referanslar = [], taslak = false } = {}) {
      const s = sureSinirla(sure)
      if (kip === 'sahte') return { kredi: s * (taslak ? SAHTE_KREDI_SANIYE.taslak : SAHTE_KREDI_SANIYE.son), model, taslak, kaynak: 'sahte (resmî örnek oranı: 1080p 10 sn = 160, taslak 5 sn = 15)' }
      return { kredi: await cliMaliyet(cliBayraklari({ istem, sure: s, referanslar, taslak })), model, taslak, kaynak: 'higgsfield generate cost' }
    },

    // 480p ucuz taslak (Seedance draft). Sahte kipte 480x854.
    async taslak({ istem, sure = 8, referanslar = [], etiket = 'video', anahtar = null }) {
      const s = sureSinirla(sure)
      const anah = anahtar || icerikAnahtari('taslak', istemDuzelt(istem), s, referanslar)
      const r = (await yarimIs(anah, !!anahtar)) || await yeniIs({
        tur: 'taslak', istem, sure: s, referanslar, etiket, anahtar: anah, onek: 'taslak', piksel: SAHTE_PIKSEL.taslak, kredi_sn: SAHTE_KREDI_SANIYE.taslak,
        ekKayit: { gecerlilik: new Date(Date.now() + TASLAK_GECERLILIK_GUN * 86400000).toISOString() },
      })
      gunluk('higgsfield', { kip, olay: 'taslak', is: r.is_kimligi, model, sure: s, kredi: r.kredi, zaten: !!r.zaten })
      return r
    },

    // Onaylanan taslağı aynı çekimle 1080p'ye kesinleştirir. Aynı taslak iki kez ödenmez; yarıda kalan iş beklenir; belirsiz kalan
    // gönderim mutabakata girer, bulunamazsa yalnız yenidenGonder (insan onayı) ile yeni iş açılır.
    async kesinlestir({ taslakKimligi, simdi = new Date(), anahtar = null, yenidenGonder = false } = {}) {
      const t = defter.al(taslakKimligi)
      if (!t || t.tur !== 'taslak') throw new KopruHatasi('GIRDI', `Taslak bulunamadı: ${taslakKimligi}`)
      const sonlar = Object.entries(defter.oku()).filter(([, k]) => k.tur === 'son' && k.taslak === taslakKimligi && !KAPALI.includes(k.durum))
        .map(([id, k]) => ({ id, ...k })).sort((a, b) => String(b.gonderim || '').localeCompare(String(a.gonderim || '')))
      const son = sonlar[0] || null
      if (son && son.durum === 'tamam' && son.dosya && fs.existsSync(son.dosya)) return { ...(await sonucYap(son.id)), zaten: true }
      if (son && BITMEMIS.includes(son.durum)) {
        try { return await isiSurdur(son, { bekleyerek: true }) }
        catch (e) {
          if (!(e.kod === 'HF_BELIRSIZ' && yenidenGonder)) throw e
          defter.yaz(son.id, { durum: 'vazgecildi', vazgecilme: simdiIso() })
          gunluk('higgsfield', { kip, olay: 'vazgecildi', yerel: son.id, neden: 'insan onayıyla yeniden gönderim' })
        }
      }
      if (t.durum !== 'tamam') throw new KopruHatasi('HF_TASLAK', `Taslak hazır değil (durum: ${t.durum}).`, { asama: 'once' })
      if (Date.parse(t.gecerlilik) < simdi.getTime()) throw new KopruHatasi('HF_TASLAK_SURESI', `Taslağın ${TASLAK_GECERLILIK_GUN} günü doldu (${t.gecerlilik}); aynı çekim kesinleştirilemez, yeniden üretmek gerekir.`, { asama: 'once' })
      const r = await yeniIs({
        tur: 'son', istem: t.istem, sure: t.sure, referanslar: t.referanslar || [], etiket: t.etiket, anahtar: anahtar || `son-${taslakKimligi}`,
        taslakKimligi, onek: 'son', piksel: SAHTE_PIKSEL.son, kredi_sn: SAHTE_KREDI_SANIYE.son, ekKayit: { taslak: taslakKimligi },
      })
      gunluk('higgsfield', { kip, olay: 'kesinlestir', is: r.is_kimligi, taslak: taslakKimligi, model, kredi: r.kredi })
      return r
    },

    // Doğrudan 1080p (otomatik hesap ya da taslaksız istek).
    async uret({ istem, sure = 8, referanslar = [], etiket = 'video', anahtar = null }) {
      const s = sureSinirla(sure)
      const anah = anahtar || icerikAnahtari('dogrudan', istemDuzelt(istem), s, referanslar)
      const r = (await yarimIs(anah, !!anahtar)) || await yeniIs({ tur: 'dogrudan', istem, sure: s, referanslar, etiket, anahtar: anah, onek: 'uretim', piksel: SAHTE_PIKSEL.son, kredi_sn: SAHTE_KREDI_SANIYE.son })
      gunluk('higgsfield', { kip, olay: 'uret', is: r.is_kimligi, model, sure: s, kredi: r.kredi, zaten: !!r.zaten })
      return r
    },

    // Sunucunun sürdürmesi (takvim turu): anahtarın son kaydı. Hiç gönderilmemişse null. bekleyerek=false: tek sorgu, bitmediyse {bitmedi}.
    async surdur({ anahtar, bekleyerek = false }) {
      const k = anahtarKayitlari(anahtar)[0]
      if (!k) return null
      if (k.durum === 'tamam') {
        if (!k.dosya || !fs.existsSync(k.dosya)) throw new KopruHatasi('HF_HATA', `İş ${k.id} tamam ama dosyası yok.`, { is: k.id })
        return sonucYap(k.id)
      }
      if (BITMEMIS.includes(k.durum)) return isiSurdur(k, { bekleyerek })
      throw new KopruHatasi('HF_ICERIK', `Higgsfield işi tamamlanmadı (${k.durum}).`, { is: k.id, durum: k.durum, asama: 'sonra', bitti: true })
    },

    // İnsan onayıyla: anahtarın belirsiz ön kayıtları bırakılır (bir sonraki çağrı yeni iş açar).
    vazgec({ anahtar }) {
      return defter.islem(t => {
        let n = 0
        for (const [id, k] of Object.entries(t)) {
          if (k.anahtar !== anahtar || !k.yerel || !['bilinmiyor', 'gonderiliyor'].includes(k.durum)) continue
          if (k.durum === 'gonderiliyor' && k.pid !== process.pid && canli(k.pid)) continue
          t[id] = { ...k, durum: 'vazgecildi', vazgecilme: simdiIso() }; n++
        }
        return n
      })
    },
  }
}

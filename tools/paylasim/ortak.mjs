// Recla Paylaşım köprüleri · ortak yardımcılar (durum dosyası ve süreçler arası kilit, günlük, hata, gizli değer maskesi)
// Bağımlılık yok: yalnız Node yerleşik modülleri. Jeton (token) hiçbir zaman dosyaya, günlüğe ya da yanıta açık yazılmaz.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const KOK = path.dirname(fileURLToPath(import.meta.url))
// Depodaki yeri: uzayzihin/Recla tools/paylasim. Kunduz işareti ve örnek videolar bu klasörde.
// PROTOTIP: recla-bilinc'teki prototip klasörü (betik/uret.py); yalnız sınamanın DZ-4 karşılaştırması kullanır, yoksa o adım atlanır.
export const KAYNAK = path.join(KOK, 'kaynak')
export const PROTOTIP = process.env.PAYLASIM_PROTOTIP || ''
export const VERI = () => {
  const v = process.env.PAYLASIM_VERI
  // MCP ayarındaki ${...} genişletilmediyse ayrı bir durum klasörü açılmaz, köprü açıkça düşer (sunucuda claude -p, isci.mjs).
  if (v && v.includes('${')) throw new Error(`PAYLASIM_VERI genişletilmemiş: ${v}`)
  return v || path.join(KOK, 'veri')
}
// Sınama kipi: yalnız PAYLASIM_SINAMA=1 iken araçlar `simdi` (sahte saat) alır (denetim K08).
export const SINAMA = () => process.env.PAYLASIM_SINAMA === '1'

export class KopruHatasi extends Error {
  constructor(kod, mesaj, ayrinti = {}) {
    super(mesaj)
    this.kod = kod
    this.ayrinti = ayrinti
  }
}

// ---- Gizli değerler ----
// Çalışma anında bilinen jetonlar ve türevleri maskelenir: ham, adres kodlu (sorgu parametresi), JSON kaçışlı; ayrıca
// `access_token=…`, `OAuth …`, `Bearer …` kalıpları. Kayda, günlüğe ve MCP yanıtına giden her metin buradan geçer.
const GIZLILER = new Set()
export function gizliEkle(deger) {
  if (!deger || String(deger).length < 6) return
  const s = String(deger)
  for (const t of [s, encodeURIComponent(s), JSON.stringify(s).slice(1, -1)]) if (t.length >= 6) GIZLILER.add(t)
}
export function maskele(metin) {
  let s = typeof metin === 'string' ? metin : JSON.stringify(metin)
  if (s === undefined) return s
  for (const g of [...GIZLILER].sort((a, b) => b.length - a.length)) s = s.split(g).join('████')
  return s.replace(/(access_token=)[^&\s"'\\]+/g, '$1████').replace(/(OAuth\s+)[^\s"'\\]+/g, '$1████').replace(/(Bearer\s+)[^\s"'\\]+/g, '$1████')
}
export const maskeliNesne = v => (v === undefined || v === null ? v : JSON.parse(maskele(JSON.stringify(v))))

export function gunluk(olay, veri = {}) {
  const dizin = VERI()
  fs.mkdirSync(dizin, { recursive: true })
  const satir = maskele({ zaman: new Date().toISOString(), olay, pid: process.pid, ...veri })
  fs.appendFileSync(path.join(dizin, 'gunluk.jsonl'), satir + '\n')
}

// Yarım yazım kalmasın: süreç başına geçici dosya, sonra rename (aynı dizinde atomik).
export function atomikYaz(yol, metin) {
  fs.mkdirSync(path.dirname(yol), { recursive: true })
  const gecici = `${yol}.yaziliyor-${process.pid}`
  fs.writeFileSync(gecici, metin)
  fs.renameSync(gecici, yol)
}

// ---- Süreçler arası kilit (denetim K02) ----
// <yol>.kilit, içeriği hazır geçici dosyadan linkSync ile kurulur (varsa EEXIST: atomik, boş içerik anı yok).
// İçerik {pid, zaman, belirtec}. Sahibi ölmüşse (process.kill(pid, 0) → ESRCH) ya da KILIT_BAYAT_MS'den eskiyse bayat sayılır;
// içerik yeniden okunur, aynıysa kaldırılır. Kilit kısa tutulur: yalnız oku-değiştir-yaz; Higgsfield, Meta ve indirme kilit dışında.
// Bekleme eşzamanlı (Atomics.wait): kritik bölüm milisaniyeler sürer. Kilit iç içe alınmaz.
const KILIT_BAYAT_MS = +(process.env.PAYLASIM_KILIT_BAYAT_MS || 60000)
const KILIT_BEKLEME_MS = +(process.env.PAYLASIM_KILIT_BEKLEME_MS || 30000)
const TUTULAN = new Set()
const uyu = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

export function canli(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  if (pid === process.pid) return true
  try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' }
}

export function kilitliSync(yol, fn, { bekleme = KILIT_BEKLEME_MS } = {}) {
  const kilit = `${yol}.kilit`
  if (TUTULAN.has(kilit)) throw new Error(`İç içe kilit: ${path.basename(kilit)}`)
  fs.mkdirSync(path.dirname(kilit), { recursive: true })
  const belirtec = `${process.pid}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  const hazir = `${kilit}.${belirtec}`
  fs.writeFileSync(hazir, JSON.stringify({ pid: process.pid, zaman: Date.now(), belirtec }))
  const son = Date.now() + bekleme
  let aralik = 1
  try {
    for (;;) {
      try { fs.linkSync(hazir, kilit); break } catch (e) { if (e.code !== 'EEXIST') throw e }
      let ic = null
      try { ic = fs.readFileSync(kilit, 'utf8') } catch { continue } // bu arada kalktı
      let k = null
      try { k = JSON.parse(ic) } catch {}
      const bayat = !k || !canli(k.pid) || Date.now() - k.zaman > KILIT_BAYAT_MS
      if (bayat) {
        try { if (fs.readFileSync(kilit, 'utf8') === ic) fs.unlinkSync(kilit) } catch {}
        continue
      }
      if (Date.now() > son) throw new KopruHatasi('DURUM_KILITLI', `${path.basename(yol)} ${Math.round(bekleme / 1000)} sn kilitli kaldı (sahibi süreç ${k.pid}); işlem yapılmadı.`)
      uyu(aralik)
      aralik = Math.min(aralik * 2, 40)
    }
  } finally { fs.rmSync(hazir, { force: true }) }
  TUTULAN.add(kilit)
  try {
    const r = fn()
    if (r && typeof r.then === 'function') throw new Error('kilitliSync: kritik bölüm eşzamanlı olmalı (dış iş kilit dışında)')
    return r
  } finally {
    TUTULAN.delete(kilit)
    try { if (JSON.parse(fs.readFileSync(kilit, 'utf8')).belirtec === belirtec) fs.unlinkSync(kilit) } catch {}
  }
}
// Sinyalle kapanışta tutulan kilitler bırakılır (bayat kilit bekletmesin).
export function kilitleriBirak() { for (const k of TUTULAN) { try { fs.unlinkSync(k) } catch {} } TUTULAN.clear() }

export const TOHUM = {
  surum: 1,
  yazim_no: 0,
  hesaplar: {
    '@recla.app': {
      platformlar: ['instagram', 'facebook'],
      ig_kimlik: '17841400000000001',
      sayfa_kimlik: '100000000000001',
      baglanti: 'business-token',
      onay_iste: true,
      not: 'Ton esprili ama kibar. Kunduz her videoda. Başka markanın ya da kişinin adı geçmez. Son karede: DM\'den RECLA yaz.',
    },
    '@pcssoft': {
      platformlar: ['instagram'],
      ig_kimlik: '17841400000000002',
      sayfa_kimlik: '100000000000002',
      baglanti: 'facebook-girisi',
      onay_iste: true,
      not: 'Kurumsal ama sıcak ton. PCS adı ilk karede. Kunduz eşlik eder, öne geçmez.',
    },
  },
  tarzlar: {
    '@recla.app': [
      { ad: 'Kunduz günlüğü', not: 'Kunduz bir iş gününü 8-10 sn\'de anlatır. İlk 3 saniyede kanca, Türkçe altyazı.', sure: 9 },
      { ad: 'Ürün tanıtımı', not: 'Recla ekranından bir iş, 10 sn, sade müzik.', sure: 10 },
      { ad: 'Yüz değiştirme', not: 'Kısa bir sahne kurulur, karakterin yerine kunduz geçer. Kendi sahnemiz; başkasının videosu kullanılmaz. 7-9 sn.', sure: 8 },
      { ad: 'Neon gece', not: 'Gece, neon ışık, yakın plan, yavaş kamera. Kunduz ekran ışığında.', sure: 8 },
    ],
    '@pcssoft': [
      { ad: 'Ekip arkası', not: 'Ofisten kısa bir an; kunduz eşlik eder. 10 sn.', sure: 10 },
      { ad: 'Ürün tanıtımı', not: 'PCS\'nin kurduğu bir sistemden tek ekran, 10 sn.', sure: 10 },
    ],
  },
  takvim: {
    '@recla.app': {
      gunler: [1, 2, 3, 4, 5, 6, 7],
      saatler: [
        { saat: '12:00', tarzlar: ['Yüz değiştirme'], secim: 'sirayla', yerler: ['instagram', 'facebook'] },
        { saat: '19:30', tarzlar: ['Neon gece', 'Kunduz günlüğü'], secim: 'sirayla', yerler: ['instagram'] },
      ],
    },
    '@pcssoft': {
      gunler: [1, 2, 3, 4, 5],
      saatler: [{ saat: '12:30', tarzlar: ['Ekip arkası', 'Ürün tanıtımı'], secim: 'sirayla', yerler: ['instagram'] }],
    },
  },
  kuyruk: [],
  paylasilanlar: [],
  islenen_saatler: {},
}

// ---- Durum dosyası: kilitli oku-değiştir-yaz ve yazım sayacı (denetim K02) ----
// yazim_no her yazımda bir artar; okunduğundaki sayı diskteki sayıya eşit değilse yazım reddedilir (DURUM_CAKISMA):
// bayat bir kopya (ör. kilidi bayat sayılıp kırılmış bir süreç) başkasının değişikliğini ezemez.
const DURUM = () => path.join(VERI(), 'durum.json')
function diskten() {
  try { return JSON.parse(fs.readFileSync(DURUM(), 'utf8')) } catch (e) { if (e.code === 'ENOENT') return null; throw e }
}
function diskeYaz(d, okunan) {
  const simdiki = diskten()
  const disk = simdiki ? (simdiki.yazim_no || 0) : 0
  if (simdiki && disk !== okunan) throw new KopruHatasi('DURUM_CAKISMA', `Durum dosyası bu arada değişti (yazım ${okunan} → ${disk}); bayat yazım reddedildi, işlem yeniden denenmeli.`)
  delete d._degisti
  d.yazim_no = okunan + 1
  atomikYaz(DURUM(), maskele(JSON.stringify(d, null, 2)))
}

// Kritik bölüm: fn(d) eşzamanlıdır ve yalnız durumu değiştirir; dönen değer çağırana gider. fn hata atarsa hiçbir şey yazılmaz.
export function durumIslem(fn) {
  return kilitliSync(DURUM(), () => {
    const d = diskten() || structuredClone(TOHUM)
    const okunan = d.yazim_no || 0
    const r = fn(d)
    diskeYaz(d, okunan)
    return r
  })
}
// Kilitsiz anlık okuma (yalnız okuyan araçlar için; yazım rename ile atomik olduğundan tutarlı bir kopya döner).
export function durumOku() {
  let d = diskten()
  if (!d) { durumIslem(() => {}); d = diskten() } // ilk açılış: tohum kilitle yazılır
  d.yazim_no = d.yazim_no || 0
  return d
}
// Elde tutulan bir kopyayı yazar: okunduğundan beri başkası yazdıysa DURUM_CAKISMA.
export function durumYaz(d) { return kilitliSync(DURUM(), () => diskeYaz(d, d.yazim_no || 0)) }

let sayac = 0
// Süreçler arası tekil: zaman + pid + sayaç
export function kimlik(onek) { sayac += 1; return `${onek}-${Date.now().toString(36)}${process.pid.toString(36)}${sayac.toString(36)}` }

// Jeton: önce ortam (sunucu ve sınama), sonra macOS anahtar zinciri. Asla dosyada tutulmaz.
// Sayfa çağrıları (Facebook Sayfa Reels) Sayfa anahtarı isteyebilir: PAYLASIM_SAYFA_TOKEN verilirse 'sayfa' türü onu alır, yoksa
// PAYLASIM_TOKEN (Meta kurulum hattının 18 Kas uyarısı, recla-bilinc#262; hangisinin gerektiği salt okuma ölçümüyle belirlenecek).
export function jetonAl(hesap, tur = 'kullanici') {
  if (tur === 'sayfa' && process.env.PAYLASIM_SAYFA_TOKEN) { gizliEkle(process.env.PAYLASIM_SAYFA_TOKEN); return process.env.PAYLASIM_SAYFA_TOKEN }
  if (process.env.PAYLASIM_TOKEN) { gizliEkle(process.env.PAYLASIM_TOKEN); return process.env.PAYLASIM_TOKEN }
  // İşçide (çok kiracı) Mac anahtar zinciri yedeği kapalı: anahtarı olmayan işletmeye başkasının anahtarı geçmesin (denetçi Ö2).
  if (process.env.PAYLASIM_ANAHTAR_ZINCIRI === '0') throw new KopruHatasi('JETON_YOK', `${hesap} için Meta anahtarı yok. Ekranda Bağlantılar → Meta anahtarı ile kaydet.`)
  try {
    const t = execFileSync('security', ['find-generic-password', '-s', `recla-paylasim-${tur}`, '-a', hesap, '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    gizliEkle(t)
    return t
  } catch {
    throw new KopruHatasi('JETON_YOK', `${hesap} için Meta anahtarı yok. Ekranda Bağlantılar → Meta anahtarı ile kaydet (bu Mac'te: anahtar zinciri recla-paylasim-kullanici).`)
  }
}

export const bekle = ms => new Promise(r => setTimeout(r, ms))

export function ortanca(dizi) {
  const s = dizi.filter(x => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b)
  if (!s.length) return null
  const o = Math.floor(s.length / 2)
  return s.length % 2 ? s[o] : (s[o - 1] + s[o]) / 2
}

// Yerel gün anahtarı (YYYY-AA-GG)
export function yerelGun(t) { return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` }

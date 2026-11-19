// Talimat kaydı motoru (TK) · uzayzihin/recla-bilinc#493.
// The Reader, 19 Kas 2026, birebir: «Instruction kaydi motoru da olmali, biz bundan 55 gun sonra tutan bir karakter urettiysek onu nasil
//   urettigimizi milimetrik olarak bilmeliyiz, her uye is ortagimiz gelip instruction kayit motorunu kendi karakter olusturma makinesinde
//   aktiflestirmis halde kullanmali».
// Sonuç kaydı (SK, sonuc-kaydi.mjs) "ne çıktı, nasıl ölçüldü"yü tutar; talimat kaydı "nasıl üretildi"yi tutar: kimin hangi sözü, hangi istem,
// hangi model ve parametre, hangi referans dosya (sha256), hangi ebeveyn tarif. Bir tarif, aynı üretimi yeniden kurmaya yeter olmalı.
// Çok kiracılı: her tarif bir işletmeye (sahip) aittir; varsayılan AÇIK (aktif) gelir, kapatmak açık seçimdir.
// Bağımlılık yok.
//
// Kullanım:
//   node tools/paylasim/talimat-kaydi.mjs denetle <tarif.json|tarifler.jsonl>   # probotları koşar
//   node tools/paylasim/talimat-kaydi.mjs komut <tarif.json>                     # tariften yeniden üretim komutunu kurar (çalıştırmaz)
import fs from 'node:fs'
import crypto from 'node:crypto'

export const VARSAYILAN_AKTIF = true
export const SOZ_SAHIPLERI = ['the_reader', 'mustafa', 'is_ortagi', 'motor']
export const ADIM_TURLERI = ['soz', 'ders', 'karar', 'istem', 'duzeltme', 'secim']

// Tarif alanları. Zorunlu olanların yokluğu "milimetrik değil" demektir (TK-1).
export const ZORUNLU = ['tarif_kimligi', 'surum', 'sahip', 'makine', 'zaman', 'adimlar', 'istem', 'model', 'parametreler', 'cikti']
// Model ve parametrede ayrıca bakılanlar: istenen ile sağlayıcının bildirdiği model ayrı tutulur (TK-7).

export const sha256 = tampon => crypto.createHash('sha256').update(tampon).digest('hex')

// İçerikten kimlik: tarifin kendisi değişirse kimlik değişir (sessiz düzeltme olamaz).
export function tarifKimligi(t) {
  const { tarif_kimligi, ...govde } = t
  return 'tk_' + sha256(Buffer.from(JSON.stringify(govde, Object.keys(govde).sort()))).slice(0, 16)
}

// ---- probotlar ----
// TK-1 · bütünlük: zorunlu alanlar ve istemin tam metni
export function butunluk(t) {
  const eksik = ZORUNLU.filter(a => t[a] === undefined || t[a] === null || t[a] === '')
  const istemKisa = typeof t.istem === 'string' && t.istem.length < 40
  return { kimlik: 'TK-1', soru: 'tarif yeniden kurmaya yetecek kadar tam mı', gecti: eksik.length === 0 && !istemKisa, ayrinti: { eksik, istem_tam_degil: istemKisa } }
}

// TK-2 · söz ↔ istem bağı (KO-1): her "soz" adımı istemdeki bir öğeye bağlanmış olmalı
export function sozBagi(t) {
  const sozler = (t.adimlar || []).filter(a => a.tur === 'soz')
  const bagsiz = sozler.filter(a => !Array.isArray(a.istem_ogeleri) || a.istem_ogeleri.length === 0 || a.istem_ogeleri.some(o => !String(t.istem || '').includes(o)))
  return { kimlik: 'TK-2', soru: 'her söz istemde karşılık buluyor mu', gecti: sozler.length > 0 && bagsiz.length === 0, ayrinti: { soz: sozler.length, bagsiz: bagsiz.map(a => a.birebir) } }
}

// TK-3 · söz sahibi ve birebirlik: sahibi bilinen, tırnaklı birebir söz (Mustafa ≠ The Reader, #433)
export function sozSahibi(t) {
  const sorunlu = (t.adimlar || []).filter(a => a.tur === 'soz' && (!SOZ_SAHIPLERI.includes(a.kim) || !a.birebir || !a.zaman))
  return { kimlik: 'TK-3', soru: 'her sözün sahibi, zamanı ve birebir metni var mı', gecti: sorunlu.length === 0, ayrinti: sorunlu }
}

// TK-4 · referans ve çıktı dosyaları kalıcı ve sha256'lı
export function dosyaKaliciligi(t, { varMi = p => fs.existsSync(p) } = {}) {
  const dosyalar = [...(t.referanslar || []), ...(t.cikti ? [t.cikti] : [])]
  const sorunlu = dosyalar.filter(d => !d.sha256 || !d.kalici_yol || !varMi(d.kalici_yol) || /\/(private\/)?tmp\//.test(d.kalici_yol))
  return { kimlik: 'TK-4', soru: 'referans ve çıktı dosyaları kalıcı yerde, sha256 ile mi', gecti: dosyalar.length > 0 && sorunlu.length === 0, ayrinti: sorunlu.map(d => d.kalici_yol || d.adres) }
}

// TK-5 · yeniden üretilebilirlik: tohum (seed) ya da sağlayıcının belirlenimci yolu; yoksa "aynısı garanti değil" diye işaretlenir
// Sağlayıcı tohum vermiyorsa (ölçülmüş: `tohum_destegi:false` + kaynağı) kimlik referans görselle sabitlenir: kalıcı yol + sha256 zorunlu.
export function yenidenUretilebilir(t, { varMi = p => fs.existsSync(p) } = {}) {
  const p = t.parametreler || {}
  const tohum = p.seed !== undefined && p.seed !== null
  if (tohum) return { kimlik: 'TK-5', soru: 'aynı kimlik yeniden üretilebilir mi', gecti: true, ayrinti: { yol: 'tohum' } }
  const d = t.tohum_destegi || {}
  const r = t.kimlik_referansi || {}
  const refTamam = Boolean(r.kalici_yol && r.sha256 && varMi(r.kalici_yol))
  const gecti = d.var === false && Boolean(d.kaynak) && refTamam
  return { kimlik: 'TK-5', soru: 'aynı kimlik yeniden üretilebilir mi', gecti, ayrinti: gecti ? { yol: 'kimlik referansı', not: 'sağlayıcı tohum vermiyor; kimlik referans görselle sabit' } : { not: 'tohum yok; tohum desteği ölçülmemiş ya da kimlik referansı eksik', tohum_destegi: d, referans_tamam: refTamam } }
}

// TK-6 · zincir: ebeveyn tarif varsa erişilebilir; sürüm numarası ebeveynden büyük
export function zincir(t, tumTarifler = []) {
  if (!t.ebeveyn) return { kimlik: 'TK-6', soru: 'sürüm zinciri sağlam mı', gecti: true, ayrinti: { not: 'kök tarif' } }
  const e = tumTarifler.find(x => x.tarif_kimligi === t.ebeveyn)
  return { kimlik: 'TK-6', soru: 'sürüm zinciri sağlam mı', gecti: Boolean(e) && String(t.surum) > String(e.surum), ayrinti: { ebeveyn: t.ebeveyn, bulundu: Boolean(e) } }
}

// TK-7 · model sapması: istenen model ile sağlayıcının bildirdiği model aynı mı
export function modelSapmasi(t) {
  const m = t.model || {}
  if (!m.bildirilen) return { kimlik: 'TK-7', soru: 'istenen model ile çalışan model aynı mı', gecti: null, ayrinti: { not: 'sağlayıcının bildirdiği model ölçülmedi' } }
  return { kimlik: 'TK-7', soru: 'istenen model ile çalışan model aynı mı', gecti: m.istenen === m.bildirilen || (m.esdeger || []).includes(m.bildirilen), ayrinti: { istenen: m.istenen, bildirilen: m.bildirilen } }
}

// TK-8 · kiracı: sahip (işletme) dolu, aktiflik açıkça kayıtlı; başka işletmenin tarifine ebeveyn bağı yok
export function kiraci(t, tumTarifler = []) {
  const e = t.ebeveyn ? tumTarifler.find(x => x.tarif_kimligi === t.ebeveyn) : null
  const sorun = []
  if (!t.sahip) sorun.push('sahip yok')
  if (typeof t.aktif !== 'boolean') sorun.push('aktiflik kayıtlı değil')
  if (e && e.sahip !== t.sahip) sorun.push('ebeveyn başka işletmenin')
  return { kimlik: 'TK-8', soru: 'tarif tek işletmeye ait ve aktifliği kayıtlı mı', gecti: sorun.length === 0, ayrinti: sorun }
}

// TK-9 · kimlik bütünlüğü: kayıtlı tarif_kimligi içerikle eşleşiyor mu (sonradan sessiz değişiklik yok)
export function kimlikButunlugu(t) {
  return { kimlik: 'TK-9', soru: 'tarif sonradan değiştirilmemiş mi', gecti: t.tarif_kimligi === tarifKimligi(t), ayrinti: { kayitli: t.tarif_kimligi, hesaplanan: tarifKimligi(t) } }
}

export function denetle(t, tumTarifler = [t], secenek = {}) {
  const probotlar = [butunluk(t), sozBagi(t), sozSahibi(t), dosyaKaliciligi(t, secenek), yenidenUretilebilir(t, secenek), zincir(t, tumTarifler), modelSapmasi(t), kiraci(t, tumTarifler), kimlikButunlugu(t)]
  return { tarif: t.tarif_kimligi, surum: t.surum, ozet: { gecti: probotlar.filter(p => p.gecti === true).length, kaldi: probotlar.filter(p => p.gecti === false).length, olculmedi: probotlar.filter(p => p.gecti === null).length }, probotlar }
}

// Tariften yeniden üretim komutu (yalnız kurar; kredi harcayan çalıştırma insan onayıyla, #471).
export function yenidenUretimKomutu(t) {
  const p = t.parametreler || {}
  const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`
  const ek = Object.entries(p).filter(([k]) => !['seed'].includes(k) || p.seed != null).map(([k, v]) => `--${k.replace(/_/g, '-')} ${q(v)}`)
  return `higgsfield generate create ${t.model.istenen} ${ek.join(' ')} --prompt ${q(t.istem)} --wait --json`
}

const oku = yol => yol.endsWith('.jsonl') ? fs.readFileSync(yol, 'utf8').split('\n').filter(Boolean).map(JSON.parse) : [JSON.parse(fs.readFileSync(yol, 'utf8'))].flat()

async function ana([komut, yol]) {
  if (komut === 'denetle') { const ts = oku(yol); const r = ts.map(t => denetle(t, ts)); console.log(JSON.stringify(r, null, 2)); return r.some(x => x.ozet.kaldi) ? 1 : 0 }
  if (komut === 'komut') { console.log(yenidenUretimKomutu(oku(yol)[0])); return 0 }
  if (komut === 'kimlik') { const t = oku(yol)[0]; console.log(tarifKimligi(t)); return 0 }
  console.error('kullanım: talimat-kaydi.mjs denetle <tarif.json|.jsonl> | komut <tarif.json> | kimlik <tarif.json>'); return 2
}
if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await ana(process.argv.slice(2))

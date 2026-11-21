// Makine yapısı · uzayzihin/recla-bilinc#510 · yerleşik motorlar: kendini geliştirme #511 · fiyat/performans #512 · etkililik #513.
// The Reader, 19 Kas 2026, birebir: «makinelerin her birinin kendine ozel kendini gelistirme motoru olmali» · «ayni mantikla her makineye de
//   optimiazsyon efficiency fiyat/performans motoru» · «ayni mantikla her makineye de efektif(etkili olabilme) performans motoru insa edilecek
//   makinenin icinde aktif. calisacak bu motorlar.» · «tools-probots-engines-machines-one system»
// Bir makine: adı, hangi sonuç satırlarının ona ait olduğu (seçici) ve motor sırası. Üç yerleşik motor her makinede her koşuda çalışır,
// birbirinden bağımsız oldukları için aynı anda koşar. Her koşu eylem günlüğüne (#497) yazılır. Bağımlılık yok.
//
// Kullanım: node tools/paylasim/makine.mjs kos <sonuc-kaydi.jsonl> [--defter MOTOR-SORUN-DEFTERLERI.md] [--gunluk eylem.jsonl] [--makine ad]
import fs from 'node:fs'
import { ekle as gunlugeEkle } from './eylem-gunlugu.mjs'

export const MAKINELER = {
  viral_video: { kayit: '#494', ad: 'Viral Video Makinesi', sec: s => s.tur !== 'gorsel' && s.kalip !== 'karakter',
    motorlar: ['kaynak izleyici #500', 'karakter #439', 'giydirme #489', 'model seçici #499', 'üretim izleyici #501', 'hizalama #468', 'yüz-göz-ağız #467', 'müzik #490', 'ses #491', 'hook #472', 'kalite kapısı #466', 'sonuç kaydı #492', 'talimat kaydı #493'] },
  karakter: { kayit: '#495', ad: 'Karakter Makinesi', sec: s => s.kalip === 'karakter' || s.tur === 'gorsel',
    motorlar: ['karakter #439', 'talimat kaydı #493', 'deney #498', 'sonuç kaydı #492'] },
  paylasim: { kayit: '#496', ad: 'Paylaşım Makinesi', sec: s => Boolean(s.paylasim),
    motorlar: ['takvim', 'onay', 'Meta paylaşımı', 'ölçüm', 'sonuç kaydı #492'] },
}
export const YERLESIK = ['kendini_gelistirme', 'fiyat_performans', 'etkililik']

// Başka hatların makinesi bu dosyaya yazılmaz (aynı dosyaya iki yazar yok): kendi modülünden kaydeder.
// tanim: { kayit: '#N', ad, sec: satir => boolean, motorlar: [...] }. Üç yerleşik motor kayıtla kendiliğinden gelir.
export function makineEkle(ad, tanim) {
  if (MAKINELER[ad]) throw new Error('bu adla makine var: ' + ad)
  for (const a of ['kayit', 'ad', 'sec', 'motorlar']) if (!tanim?.[a]) throw new Error('makine tanımında eksik: ' + a)
  MAKINELER[ad] = tanim
  return MAKINELER[ad]
}

const HUKUM = new Set(['paylasilabilir', 'duzeltilmeli', 'paylasilamaz'])
const kredi = s => (typeof s.kredi === 'number' ? s.kredi : 0)
const sirali = ss => [...ss].sort((a, b) => Date.parse(a.zaman) - Date.parse(b.zaman))

// Defter tablolarından kimlik → { sorun, cozum, durum } (başlık satırından sütun bulunur).
export function defterOku(metin) {
  const sozluk = {}
  let basliklar = null
  for (const satir of String(metin || '').split('\n')) {
    if (!satir.startsWith('|')) { basliklar = null; continue }
    const h = satir.split('|').slice(1, -1).map(x => x.trim())
    if (h[0] === '#') { basliklar = h; continue }
    if (!basliklar || /^-+$/.test(h[0])) continue
    const al = ad => { const i = basliklar.indexOf(ad); return i >= 0 ? h[i] : null }
    if (/^[A-Z]{2}-\d+$/.test(h[0])) sozluk[h[0]] = { sorun: al('Sorun'), cozum: al('Çözüm'), durum: al('Durum') }
  }
  return sozluk
}

// ---- yerleşik motor 1 · kendini geliştirme (#511) ----
export function kendiniGelistirme(satirlar, { defter = {}, oteki = [] } = {}) {
  const ss = sirali(satirlar)
  const kusurlar = {}
  for (const s of ss) for (const k of s.kusurlar || []) {
    const id = k.kimlik
    kusurlar[id] ??= { kimlik: id, motor: k.motor, tekrar: 0, kredi_kaybi: 0, denemeler: [], ilk: s.zaman, son: s.zaman }
    const x = kusurlar[id]; x.tekrar += 1; x.denemeler.push(s.deneme); x.son = s.zaman
    if (s.kalite === 'paylasilamaz' || s.kalite === 'duzeltilmeli' || s.kalite === 'uretilmedi') x.kredi_kaybi += kredi(s)
  }
  const liste = Object.values(kusurlar).sort((a, b) => b.tekrar * (b.kredi_kaybi || 1) - a.tekrar * (a.kredi_kaybi || 1))
  // KG-3: son yarıda hâlâ görülüyor mu (öneri tutmadı mı)
  const orta = ss.length ? Date.parse(ss[Math.floor(ss.length / 2)].zaman) : 0
  for (const x of liste) x.son_yarida_suruyor = Date.parse(x.son) >= orta
  // KG-4: başka makinede de görülen kusur
  const otekiKimlik = new Set(oteki.flatMap(s => (s.kusurlar || []).map(k => k.kimlik)))
  const oneriler = liste.filter(x => x.tekrar >= 2).slice(0, 5).map(x => ({
    kimlik: x.kimlik, motor: x.motor, tekrar: x.tekrar, kredi_kaybi: x.kredi_kaybi, suruyor: x.son_yarida_suruyor,
    oneri: defter[x.kimlik]?.cozum || '████ defterde çözüm satırı yok: önce satır aç', defter_durumu: defter[x.kimlik]?.durum || null,
    baska_makinede: otekiKimlik.has(x.kimlik),
  }))
  const defterdeYok = liste.filter(x => /^[A-Z]{2}-\d+$/.test(x.kimlik) && !defter[x.kimlik]).map(x => x.kimlik)
  return { motor: 'kendini_gelistirme', kayit: '#511', kusur_turu: liste.length, oneriler, defterde_olmayan_kusur: defterdeYok,
    hukum: oneriler.length ? `en pahalı tekrar ${oneriler[0].kimlik} (${oneriler[0].tekrar} kez, ${oneriler[0].kredi_kaybi} kredi)` : 'tekrar eden kusur yok' }
}

// ---- yerleşik motor 2 · fiyat/performans (#512) ----
export function fiyatPerformans(satirlar) {
  const toplam = satirlar.reduce((t, s) => t + kredi(s), 0)
  const kalite = {}
  for (const s of satirlar) kalite[s.kalite || '?'] = (kalite[s.kalite || '?'] || 0) + kredi(s)
  const iyi = satirlar.filter(s => s.kalite === 'paylasilabilir').length
  const israf = (kalite.paylasilamaz || 0) + (kalite.uretilmedi || 0)
  const kip = {}
  for (const s of satirlar.filter(s => s.tur !== 'gorsel' && kredi(s) > 0 && s.model)) {
    const k = `${s.model}${s.mod ? ':' + s.mod : ''}`
    kip[k] ??= { adet: 0, kredi: 0, cozunurluk: new Set() }
    kip[k].adet += 1; kip[k].kredi += kredi(s); if (s.cozunurluk) kip[k].cozunurluk.add(s.cozunurluk)
  }
  const kipler = Object.entries(kip).map(([k, v]) => ({ kip: k, adet: v.adet, ortalama_kredi: +(v.kredi / v.adet).toFixed(1), cozunurluk: [...v.cozunurluk] }))
  return { motor: 'fiyat_performans', kayit: '#512', toplam_kredi: toplam, kalite_basina_kredi: kalite,
    kredi_basina_paylasilabilir: iyi ? +(toplam / iyi).toFixed(1) : null, israf_kredi: israf, israf_orani: toplam ? +(israf / toplam).toFixed(2) : null, kipler,
    hukum: iyi ? `paylaşılabilir başına ${(toplam / iyi).toFixed(1)} kredi` : `${toplam} kredi harcandı, paylaşılabilir çıktı yok (israf %${toplam ? Math.round(100 * israf / toplam) : 0})` }
}

// ---- yerleşik motor 3 · etkililik (#513) ----
export function etkililik(satirlar, { viralEsigi = null } = {}) {
  const hukumlu = satirlar.filter(s => HUKUM.has(s.kalite))
  const iyi = hukumlu.filter(s => s.kalite === 'paylasilabilir')
  const kaliplar = {}
  for (const s of sirali(satirlar).filter(s => HUKUM.has(s.kalite))) {
    kaliplar[s.kalip || '?'] ??= { deneme: 0, ilk_gecen: null }
    const k = kaliplar[s.kalip || '?']; k.deneme += 1
    if (s.kalite === 'paylasilabilir' && k.ilk_gecen === null) k.ilk_gecen = k.deneme
  }
  const paylasilan = satirlar.filter(s => s.paylasim)
  const olculen = paylasilan.filter(s => Array.isArray(s.olcum) && s.olcum.length)
  const enIzlenme = s => Math.max(0, ...s.olcum.map(o => o.izlenme || 0))
  const enIyi = Math.max(0, ...olculen.map(enIzlenme))
  // Viral kuralı (#509 → Kaynak İzi kararı #750, geçici, güven düşük): ders sayı vermiyor; eşik = hesabın ölçülmüş
  // paylaşımlarının ortalama izlenmesinin 10 katı. Her paylaşım, kendisi HARİÇ öteki ölçülmüş paylaşımların ortalamasıyla
  // karşılaştırılır (çok izlenen paylaşım kendi eşiğini şişirmesin) ve en az 2 ölçülmüş paylaşım gerekir (ikisi YÖ).
  // Açık eşik verilirse o geçer. Başarı ayrıca paraya bağlılık ister: SM Get Paid NOW «if you just got them a bunch of
  // views on social media, I didn't approve that as a killer case study because it's not tied to money».
  // Paraya bağlı = satırda para_bagli ya da gelir > 0.
  const toplamIz = olculen.reduce((t, s) => t + enIzlenme(s), 0)
  const ortalama = olculen.length >= 2 ? toplamIz / olculen.length : null
  const esikOf = s => viralEsigi ?? (olculen.length >= 2 ? Math.round(10 * (toplamIz - enIzlenme(s)) / (olculen.length - 1)) : null)
  const esik = viralEsigi ?? (ortalama !== null ? Math.round(10 * ortalama) : null)
  const viraller = olculen.filter(s => esikOf(s) !== null && enIzlenme(s) >= esikOf(s))
  const parali = viraller.filter(s => s.para_bagli || (+s.gelir || 0) > 0)
  return { motor: 'etkililik', kayit: '#513', hukumlu: hukumlu.length, paylasilabilir: iyi.length,
    paylasilabilir_orani: hukumlu.length ? +(iyi.length / hukumlu.length).toFixed(2) : null, kaliplar,
    paylasim: paylasilan.length, olculen_paylasim: olculen.length, en_yuksek_izlenme: olculen.length ? enIyi : null,
    viral_kurali: viralEsigi !== null ? 'açık eşik' : 'hesap ortalaması × 10 (#750, geçici)', ortalama_izlenme: ortalama,
    viral_esigi: esik, viral_mi: esik !== null && olculen.length ? viraller.length > 0 : null,
    viral_sayisi: viraller.length, basari_sayisi: parali.length, basari_mi: esik !== null && olculen.length ? parali.length > 0 : null,
    hukum: `${hukumlu.length} denetimli denemede ${iyi.length} paylaşılabilir; ${paylasilan.length} paylaşım; viral eşiği ${esik ?? 'ölçüm yok (en az 2 ölçülmüş paylaşım gerekir; ortalama × 10, #750)'}; paraya bağlı viral ${parali.length}` }
}

// Makine koşusu: üç yerleşik motor aynı anda; sonuç günlüğe.
// Makine hat başınadır (her iş ortağının kendi makinesi): yalnız `hat` satırları; öteki hatlar KG-4 için ders kaynağıdır.
export async function kos(ad, tumSatirlar, { defter = {}, gunluk = null, oturum = null, viralEsigi = null, hat = 'icerik' } = {}) {
  const m = MAKINELER[ad]
  if (!m) throw new Error('bilinmeyen makine: ' + ad)
  const benimMi = s => m.sec(s) && (s.hat || 'icerik') === hat
  const benim = tumSatirlar.filter(benimMi)
  const oteki = tumSatirlar.filter(s => !benimMi(s))
  const [kg, fp, ef] = await Promise.all([
    Promise.resolve().then(() => kendiniGelistirme(benim, { defter, oteki })),
    Promise.resolve().then(() => fiyatPerformans(benim)),
    Promise.resolve().then(() => etkililik(benim, { viralEsigi })),
  ])
  const rapor = { makine: ad, ad: m.ad, kayit: m.kayit, hat, satir: benim.length, motorlar: m.motorlar, yerlesik: { kendini_gelistirme: kg, fiyat_performans: fp, etkililik: ef } }
  if (gunluk) for (const r of [kg, fp, ef]) gunlugeEkle(gunluk, { katman: 'motor', ad: `${ad}/${r.motor}`, eylem: 'makine koşusu', kayit: `${m.kayit} ${r.kayit}`, oturum, cikti: r.hukum, sonuc: 'basarili' })
  return rapor
}

async function ana(argv) {
  const [komut, yol, ...kalan] = argv
  const bayrak = a => { const i = kalan.indexOf(a); return i >= 0 ? kalan[i + 1] : null }
  if (komut !== 'kos') { console.error('kullanım: makine.mjs kos <sonuc-kaydi.jsonl> [--defter md] [--gunluk jsonl] [--makine ad]'); return 2 }
  const satirlar = fs.readFileSync(yol, 'utf8').split('\n').filter(Boolean).map(JSON.parse)
  const defter = bayrak('--defter') ? defterOku(fs.readFileSync(bayrak('--defter'), 'utf8')) : {}
  const adlar = bayrak('--makine') ? [bayrak('--makine')] : Object.keys(MAKINELER)
  const raporlar = await Promise.all(adlar.map(a => kos(a, satirlar, { defter, gunluk: bayrak('--gunluk'), oturum: bayrak('--oturum'), hat: bayrak('--hat') || 'icerik' })))
  console.log(JSON.stringify(raporlar, null, 2))
  return 0
}
if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await ana(process.argv.slice(2))

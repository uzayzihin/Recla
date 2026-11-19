// Sonuç kaydı motoru (SK) · uzayzihin/recla-bilinc#492.
// The Reader, 19 Kas 2026, birebir: «sonuc kaydi motoru» · «tools-probots(single task)-engines-machines- one system (The Cycle - Attention & Money In)».
// İşi: her denemenin ve paylaşımın tek şemalı makine satırı (jsonl). Deney ve öğrenmenin hammaddesi.
// Defter: $/Bilinc/orkestra/plan-anlik/20261119-ICERIK-DEVIR/MOTOR-SORUN-DEFTERLERI.md §6 (SK-1..SK-10). Her probot tek soru sorar, tek hüküm verir.
// Bağımlılık yok. Ağ yalnız `--canli` ile (SK-6 bağlantı canlılığı, HEAD isteği).
//
// Kullanım:
//   node tools/paylasim/sonuc-kaydi.mjs topla <yorumlar.json> [--cikis kayit.jsonl]   # gh api .../issues/N/comments çıktısından satır toplar
//   node tools/paylasim/sonuc-kaydi.mjs denetle <kayit.jsonl> [--canli] [--isler isler.json]  # probotları koşar, rapor JSON basar
import fs from 'node:fs'

export const KALITE = ['paylasilabilir', 'duzeltilmeli', 'paylasilamaz']
// Hüküm olmayan durumlar: üretim düştü (kredi yok), bölgesel parça (hüküm kurgusunda), denetlenmedi (yalnız `gerekce` ile geçer).
export const DURUMLAR = ['uretilmedi', 'parca', 'denetlenmedi']
// Ölçüm makinelerinin hükümleri (#515): ölçüm geçerli mi. Video hükümleriyle aynı alanda (kalite) durur, karışmaz.
export const OLCUM_HUKUM = ['gecerli', 'eksik', 'gecersiz']
// Eski kayıtlardaki serbest hüküm sözcükleri. Yalnız denetçinin üç hükmü geçerlidir (SK-1); ötekiler "eski" diye saklanır, kaliteye çevrilmez.
const ESKI_HUKUM = new Set(['kismen', 'iyi', 'tekinsiz', 'calisti'])

// Zorunlu alanlar (SK-9). Tip: 's' metin · 'n' sayı · 'z' ISO zaman · 'u' https adresi · 'k' KALITE · 'a' dizi.
export const SEMA = {
  deneme: 's|n', zaman: 'z', hat: 's', kaynak: 's', karakter: 's', karakter_surum: 's',
  model: 's', is_kimligi: 's', kredi: 'n', cikti: 'u', kalite: 'k', kusurlar: 'a',
}
// İsteğe bağlı ama tanımlı alanlar (biçimleri denetlenir, yoklukları kusur değildir).
export const SECMELI = {
  kalip: 's', giydirme: 's|b', hizalama: 's|b', mod: 's', sure_sn: 'n', cozunurluk: 's', muzik_kaynak: 's', lisans: 's',
  hook: 's', kalici_yol: 's', sha256: 's', gerekce: 's', kaynak_denetim: 'u', kredi_kaynak: 's', uretim_turu: 's', zaman_kaynak: 's',
  // ölçüm makinesi alanları (#515): hangi site, hangi soru/sorgu, ölçülen değer ve birimi, hangi resmî uç
  site: 's', sorgu: 's', olcum_degeri: 'n|s', birim: 's', api: 's', http: 'n',
  // öğrenmeye hazır zenginleştirme (#537): kim için, hangi makine ve kod, hangi tarif, girdinin özellikleri, süre, insan kararı, etiketin kaynağı, dosyadan ölçülen
  isletme_id: 's', makine: 's', kod_surumu: 's', tarif_kimligi: 's', girdi: 'o', sure_ms: 'n', insan_karari: 'o', etiket_kaynagi: 's', olculen: 'o', deney: 'o', paylasim: 'o', olcum: 'a', kaynak_kayit: 'u', hukum_eski: 's',
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/
const HF_IS = /hf_(\d{8}_\d{6}_[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/

function tipUyar(deger, tip) {
  return tip.split('|').some(t => {
    if (t === 's') return typeof deger === 'string' && deger.length > 0
    if (t === 'n') return typeof deger === 'number' && Number.isFinite(deger)
    if (t === 'b') return typeof deger === 'boolean'
    if (t === 'z') return typeof deger === 'string' && ISO.test(deger) && !Number.isNaN(Date.parse(deger))
    if (t === 'u') return typeof deger === 'string' && /^https:\/\/\S+$/.test(deger)
    if (t === 'k') return KALITE.includes(deger) || DURUMLAR.includes(deger) || OLCUM_HUKUM.includes(deger)
    if (t === 'a') return Array.isArray(deger)
    if (t === 'o') return deger !== null && typeof deger === 'object' && !Array.isArray(deger)
    return false
  })
}

// ---- toplayıcı -------------------------------------------------------------------------------
// GitHub yorumlarındaki ```jsonl bloklarından satır çıkarır. Yorumun zamanı ve adresi satıra bağlanır (SK-3, SK-10).
export function yorumlardanTopla(yorumlar) {
  const satirlar = []
  const hatalar = []
  for (const y of yorumlar) {
    const bloklar = [...String(y.body || '').matchAll(/```jsonl\s*\n([\s\S]*?)```/g)]
    for (const b of bloklar) {
      for (const ham of b[1].split('\n').map(s => s.trim()).filter(Boolean)) {
        try { satirlar.push({ satir: JSON.parse(ham), zaman: y.created_at, adres: y.html_url }) }
        catch (e) { hatalar.push({ adres: y.html_url, ham: ham.slice(0, 120), hata: e.message }) }
      }
    }
  }
  return { satirlar, hatalar }
}

// Eski satırı şemaya taşır. Uydurma yok: bilinmeyen alan boş kalır ve şema probotu onu kusur olarak gösterir.
export function normalle({ satir, zaman, adres }, { hat = 'icerik' } = {}) {
  const s = { ...satir }
  if (s.zaman === undefined && zaman) s.zaman = zaman
  if (s.hat === undefined) s.hat = hat
  if (s.kaynak_kayit === undefined && adres) s.kaynak_kayit = adres
  if (typeof s.kaynak === 'string' && !/^https?:\/\//.test(s.kaynak) && /^(www\.)?instagram\.com\//.test(s.kaynak)) s.kaynak = 'https://www.' + s.kaynak.replace(/^www\./, '')
  if (s.is_kimligi === undefined && typeof s.cikti === 'string') { const m = s.cikti.match(HF_IS); if (m) s.is_kimligi = 'hf_' + m[1] }
  if (s.kalite === undefined && s.hukum !== undefined) {
    if (KALITE.includes(s.hukum)) s.kalite = s.hukum
    else s.hukum_eski = String(s.hukum)
  }
  delete s.hukum
  if (s.kusurlar === undefined && KALITE.includes(s.kalite)) s.kusurlar = []
  return s
}

// ---- probotlar (tek iş, tek hüküm) -----------------------------------------------------------
// Dönüş: { kimlik, soru, gecti: true|false|null (null = ölçülmedi), ayrinti: [...] }

// SK-9 · şema doğrulayıcı
export function semaDogrula(satirlar) {
  const ayrinti = []
  satirlar.forEach((s, i) => {
    // Düşen üretimin çıktısı olmaz; kurgu satırının çıktısı yerel dosyadır (kalici_yol + sha256 zorunlu).
    // Yerel üretim (kurgu, yerel düzeltme) internet adresi taşımaz: kalici_yol + sha256 zorunlu olur.
    const yerel = s.is_kimligi === 'kurgu' || String(s.is_kimligi || '').startsWith('yerel') || String(s.model || '').startsWith('yerel:')
    // Ölçüm makinesi satırı (#515): video alanları yerine ölçüm alanları zorunlu; ölçüm değeri yalnız hüküm «gecerli» ise zorunlu.
    const olcum = s.makine === 'olcum'
    const zorunlu = olcum
      ? [...Object.keys(SEMA).filter(a => !['karakter', 'karakter_surum', 'is_kimligi', 'cikti'].includes(a)), 'site', 'sorgu', 'api', ...(s.kalite === 'gecerli' ? ['olcum_degeri', 'birim'] : [])]
      : Object.keys(SEMA).filter(a => !(a === 'cikti' && (s.kalite === 'uretilmedi' || yerel)))
    const eksik = zorunlu.filter(a => s[a] === undefined)
    if (yerel && !s.cikti && (!s.kalici_yol || !s.sha256)) eksik.push('kalici_yol+sha256')
    // Ölçülemeyen kredi uydurulmaz: null yalnız kredi_kaynak «ölçülemedi» ile başlıyorsa geçerlidir (SK-14).
    const krediBilinmiyor = a => a === 'kredi' && s.kredi === null && /^ölçülemedi/.test(String(s.kredi_kaynak || ''))
    const yanlis = Object.entries({ ...SEMA, ...SECMELI }).filter(([a, t]) => s[a] !== undefined && !krediBilinmiyor(a) && !tipUyar(s[a], t)).map(([a]) => a)
    if (eksik.length || yanlis.length) ayrinti.push({ sira: i, deneme: s.deneme, eksik, yanlis })
  })
  return { kimlik: 'SK-9', soru: 'her satır şemaya uyuyor mu', gecti: ayrinti.length === 0, ayrinti }
}

// SK-3 · zaman
export function zamanVar(satirlar) {
  const ayrinti = satirlar.map((s, i) => ({ sira: i, deneme: s.deneme })).filter(({ sira }) => !tipUyar(satirlar[sira].zaman, 'z'))
  return { kimlik: 'SK-3', soru: 'her satırda ISO zaman var mı', gecti: ayrinti.length === 0, ayrinti }
}

// SK-1 · hüküm çelişkisi: aynı çıktıya iki farklı hüküm (eski serbest hüküm dahil) ya da yalnız eski hükümle duran satır.
export function hukumCelisik(satirlar) {
  const ayrinti = []
  const cikti = new Map()
  for (const s of satirlar) {
    // Genel kimlikler (kurgu, yerel) birden çok satırda ortaktır: o zaman satır kendi denemesiyle anahtarlanır.
    const genel = !s.is_kimligi || s.is_kimligi === 'kurgu' || String(s.is_kimligi).startsWith('yerel')
    const anahtar = genel ? (s.cikti || `${s.hat}#${s.deneme}`) : s.is_kimligi
    const h = KALITE.includes(s.kalite) ? s.kalite : (s.kalite ? null : (s.hukum_eski ? 'eski:' + s.hukum_eski : null))
    if (!cikti.has(anahtar)) cikti.set(anahtar, new Set())
    if (h) cikti.get(anahtar).add(h)
    if (!s.kalite && s.hukum_eski) ayrinti.push({ deneme: s.deneme, sorun: 'denetçi hükmü yok, yalnız eski serbest hüküm', hukum_eski: s.hukum_eski })
    if (s.kalite === 'denetlenmedi' && !s.gerekce) ayrinti.push({ deneme: s.deneme, sorun: 'denetlenmedi ama gerekçesi yazılmamış' })
    if (s.hukum_eski === 'calisti' && !KALITE.includes(s.kalite)) ayrinti.push({ deneme: s.deneme, sorun: '«calisti» denetçi hükmü değildir (#466)' })
  }
  for (const [anahtar, hs] of cikti) if (hs.size > 1) ayrinti.push({ anahtar, sorun: 'aynı çıktıya birden çok hüküm', hukumler: [...hs] })
  return { kimlik: 'SK-1', soru: 'her çıktının tek denetçi hükmü var mı', gecti: ayrinti.length === 0, ayrinti }
}

// SK-4 · kredi mutabakatı: Higgsfield iş listesi (`higgsfield generate list --json`) verilirse kayıttaki iş kimlikleriyle eşler.
export function krediMutabakati(satirlar, isler = null) {
  const toplam = satirlar.reduce((t, s) => t + (typeof s.kredi === 'number' ? s.kredi : 0), 0)
  const kimliksiz = satirlar.filter(s => !s.is_kimligi).map(s => s.deneme)
  if (!isler) return { kimlik: 'SK-4', soru: 'kayıttaki işler Higgsfield iş listesiyle kapanıyor mu', gecti: null, ayrinti: [{ not: 'iş listesi verilmedi; ölçülmedi', kayit_kredi_toplami: toplam, is_kimligi_olmayan: kimliksiz }] }
  const liste = (Array.isArray(isler) ? isler : isler.items || isler.jobs || []).map(j => String(j.id || j.job_id || ''))
  const kayitta = new Set(satirlar.map(s => s.is_kimligi).filter(k => k && k !== 'kurgu'))
  const kayitsiz = liste.filter(id => id && ![...kayitta].some(k => k.includes(id) || id.includes(k.replace(/^hf_/, ''))))
  const listede_yok = [...kayitta].filter(k => !liste.some(id => k.includes(id) || id.includes(k.replace(/^hf_/, ''))))
  const ayrinti = [{ kayit_kredi_toplami: toplam, is_kimligi_olmayan: kimliksiz, kayda_girmemis_isler: kayitsiz, listede_olmayan_kayitlar: listede_yok }]
  return { kimlik: 'SK-4', soru: 'kayıttaki işler Higgsfield iş listesiyle kapanıyor mu', gecti: kimliksiz.length === 0 && kayitsiz.length === 0 && listede_yok.length === 0, ayrinti }
}

// SK-6 · bağlantı canlılığı ve kalıcılık. `getir` verilmezse ağa çıkılmaz (ölçülmedi).
export async function baglantiCanli(satirlar, { getir = null } = {}) {
  const ayrinti = []
  for (const s of satirlar) {
    if (s.kalite === 'uretilmedi') continue // düşen üretimin dosyası yoktur
    if (s.makine === 'olcum' && !s.cikti) continue // dosyasız ölçüm satırı (#515)
    const kalici = typeof s.kalici_yol === 'string' && s.kalici_yol.length > 0
    let durum = null
    if (getir && typeof s.cikti === 'string') {
      try { const r = await getir(s.cikti, { method: 'HEAD' }); durum = r.status } catch (e) { durum = 'hata: ' + e.message }
    }
    if (!kalici || (durum !== null && durum !== 200)) ayrinti.push({ deneme: s.deneme, kalici_yol: kalici, http: durum })
  }
  return { kimlik: 'SK-6', soru: 'çıktı canlı ve kalıcı yerde mi', gecti: ayrinti.length === 0 ? true : false, ayrinti, olculen_ag: Boolean(getir) }
}

// SK-8 · deney değişkeni: deney satırında önceki satıra göre değişen ölçülen alan sayısı tam 1 olmalı.
const DENEY_ALANLARI = ['kaynak', 'kalip', 'karakter', 'karakter_surum', 'giydirme', 'hizalama', 'model', 'mod', 'muzik_kaynak', 'hook']
export function deneyTekDegisken(satirlar) {
  const ayrinti = []
  satirlar.forEach((s, i) => {
    if (!s.deney) return
    const onceki = satirlar.find(o => o.deneme === s.deney.onceki)
    if (!onceki) { ayrinti.push({ deneme: s.deneme, sorun: 'önceki deneme bulunamadı', onceki: s.deney.onceki }); return }
    const degisen = DENEY_ALANLARI.filter(a => JSON.stringify(s[a]) !== JSON.stringify(onceki[a]))
    if (degisen.length !== 1) ayrinti.push({ deneme: s.deneme, degisen })
  })
  const deneySayisi = satirlar.filter(s => s.deney).length
  return { kimlik: 'SK-8', soru: 'her deney tek değişken mi değiştiriyor', gecti: deneySayisi === 0 ? null : ayrinti.length === 0, ayrinti, deney_sayisi: deneySayisi }
}

// SK-10 · denetim yorumu ↔ makine satırı: "deneme N" ve hüküm sözcüğü geçen her yorumda jsonl bloğu olmalı.
// Sonradan yazılan düzeltme satırı, denetim yorumunun adresini `kaynak_denetim` ya da `kaynak_kayit` ile anıyorsa o yorum karşılanmış sayılır.
export function yorumSatirEslesmesi(yorumlar) {
  const ayrinti = []
  const anilan = new Set()
  for (const { satir } of yorumlardanTopla(yorumlar).satirlar) for (const a of [satir.kaynak_denetim, satir.kaynak_kayit]) if (a) anilan.add(a)
  for (const y of yorumlar) {
    const b = String(y.body || '')
    const denetimYorumu = /deneme\s*\d+/i.test(b) && /(PAYLAŞILAMAZ|DÜZELTİLMELİ|PAYLAŞILABİLİR)/i.test(b)
    if (denetimYorumu && !/```jsonl/.test(b) && !anilan.has(y.html_url)) ayrinti.push({ adres: y.html_url, zaman: y.created_at, ilk_satir: b.split('\n')[0].slice(0, 140) })
  }
  return { kimlik: 'SK-10', soru: 'her denetim yorumunda makine satırı var mı', gecti: ayrinti.length === 0, ayrinti }
}

// SK-11 · bakiye mutabakatı: iki bakiye okuması arasındaki düşüş, o aralıkta açılan satırların kredisine (hat hat) eşit mi.
// okumalar: [{ zaman, bakiye }] (ör. `higgsfield account status` kayıtları). Düşen/süzgece takılan işler 0 sayılır (iade).
export function bakiyeMutabakati(satirlar, okumalar = null, { tolerans = 1 } = {}) {
  if (!okumalar || okumalar.length < 2) return { kimlik: 'SK-11', soru: 'bakiye düşüşü kayıttaki kredilerle kapanıyor mu', gecti: null, ayrinti: [{ not: 'en az iki bakiye okuması gerekir; ölçülmedi' }] }
  const o = [...okumalar].sort((a, b) => Date.parse(a.zaman) - Date.parse(b.zaman))
  const bas = o[0], son = o[o.length - 1]
  const dusus = +(bas.bakiye - son.bakiye).toFixed(2)
  const icinde = satirlar.filter(s => typeof s.kredi === 'number' && Date.parse(s.zaman) > Date.parse(bas.zaman) && Date.parse(s.zaman) <= Date.parse(son.zaman))
  const hat = {}
  for (const s of icinde) hat[s.hat || '?'] = (hat[s.hat || '?'] || 0) + s.kredi
  const toplam = icinde.reduce((t, s) => t + s.kredi, 0)
  const fark = +(toplam - dusus).toFixed(2)
  return { kimlik: 'SK-11', soru: 'bakiye düşüşü kayıttaki kredilerle kapanıyor mu', gecti: Math.abs(fark) <= tolerans,
    ayrinti: [{ aralik: [bas.zaman, son.zaman], bakiye_dususu: dusus, kayit_toplami: toplam, fark, hat }] }
}

export async function denetle(satirlar, { isler = null, getir = null, yorumlar = null, okumalar = null } = {}) {
  const sonuc = [
    semaDogrula(satirlar), zamanVar(satirlar), hukumCelisik(satirlar), krediMutabakati(satirlar, isler),
    await baglantiCanli(satirlar, { getir }), deneyTekDegisken(satirlar), bakiyeMutabakati(satirlar, okumalar),
  ]
  if (yorumlar) sonuc.push(yorumSatirEslesmesi(yorumlar))
  const ozet = { satir: satirlar.length, gecti: sonuc.filter(p => p.gecti === true).length, kaldi: sonuc.filter(p => p.gecti === false).length, olculmedi: sonuc.filter(p => p.gecti === null).length }
  return { ozet, probotlar: sonuc }
}

export const jsonlOku = yol => fs.readFileSync(yol, 'utf8').split('\n').map(s => s.trim()).filter(Boolean).map(s => JSON.parse(s))
export const jsonlYaz = satirlar => satirlar.map(s => JSON.stringify(s)).join('\n') + '\n'

// ---- komut satırı ----------------------------------------------------------------------------
async function ana(argv) {
  const [komut, girdi, ...kalan] = argv
  const bayrak = ad => { const i = kalan.indexOf(ad); return i >= 0 ? (kalan[i + 1] ?? true) : null }
  if (komut === 'topla') {
    const yorumlar = [JSON.parse(fs.readFileSync(girdi, 'utf8'))].flat(2)
    const { satirlar, hatalar } = yorumlardanTopla(yorumlar)
    const metin = jsonlYaz(satirlar.map(s => normalle(s)))
    const cikis = bayrak('--cikis')
    if (cikis) fs.writeFileSync(cikis, metin); else process.stdout.write(metin)
    if (hatalar.length) console.error(JSON.stringify({ okunamayan: hatalar }))
    return 0
  }
  if (komut === 'denetle') {
    const satirlar = jsonlOku(girdi)
    const islerYol = bayrak('--isler'); const yorumYol = bayrak('--yorumlar'); const okumaYol = bayrak('--bakiye')
    const rapor = await denetle(satirlar, {
      isler: islerYol ? JSON.parse(fs.readFileSync(islerYol, 'utf8')) : null,
      getir: bayrak('--canli') ? fetch : null,
      yorumlar: yorumYol ? [JSON.parse(fs.readFileSync(yorumYol, 'utf8'))].flat(2) : null,
      okumalar: okumaYol ? JSON.parse(fs.readFileSync(okumaYol, 'utf8')) : null,
    })
    console.log(JSON.stringify(rapor, null, 2))
    return rapor.ozet.kaldi ? 1 : 0
  }
  console.error('kullanım: sonuc-kaydi.mjs topla <yorumlar.json> [--cikis x.jsonl] | denetle <kayit.jsonl> [--canli] [--isler isler.json] [--yorumlar yorumlar.json] [--bakiye okumalar.json]')
  return 2
}

if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await ana(process.argv.slice(2))

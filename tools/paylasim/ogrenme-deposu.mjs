// Öğrenme deposu motoru (ÖD) · uzayzihin/recla-bilinc#537.
// The Reader / Yusuf, 19 Kas 2026, birebir: «ilerde tum bu verilerden makine ogrenmesi ile faydalanbilmemiz icin verilerin kaydini
//   zenginlestir ve iyi incelenebilir durumda kaydet.» · «bu kurulu sistem ile sonuc hizmeti sagliyor recla.app/app ve apple appstore
//   uygulamamiz kullanici uye isyeri ortaklarimiza.»
// Ham kayıtlar (jsonl/json) doğruluk kaynağıdır; depo onlardan her koşuda baştan kurulur (SQLite, tek dosya) ve hangi dosyadan, hangi
// sha256 ile kurulduğunu `kaynak_dosya` tablosuna yazar. Her satır bir işletmeye (iş ortağına) aittir. Bağımlılık yok (node:sqlite).
//
// Kullanım: node tools/paylasim/ogrenme-deposu.mjs kur <depo.sqlite> [--sonuc a.jsonl ...] [--gunluk g.jsonl] [--tarif t.json ...]
//             [--bakiye b.json] [--reel meta.json ...] [--kosu kosu.json ...] [--csv klasör] [--sozluk VERI-SOZLUGU.md]
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

export const SEMA_SURUMU = '1'
// Sütun açıklamaları veri sözlüğünü üretir; şema ile sözlük tek yerden gelir.
export const TABLOLAR = {
  uretim: { aciklama: 'Her üretim denemesi (video, görsel, yerel düzeltme, kurgu) bir satır. Öğrenmenin ana tablosu.', sutunlar: {
    id: ['TEXT PRIMARY KEY', 'işletme#deneme, tekil'], isletme_id: ['TEXT', 'iş ortağı (bugün hat adı: icerik, sahne; canlıda Recla işletme kimliği)'],
    makine: ['TEXT', 'üretimi yapan makine (viral_video, karakter, canli_sahne …)'], zaman: ['TEXT', 'ISO 8601 UTC'], tur: ['TEXT', 'video | gorsel | yerel'],
    kalip: ['TEXT', 'kaynak kalıbı (milyoner_telefon, kiler_dansi, ana_kadraj …)'], kaynak: ['TEXT', 'kaynak adres (reel)'], karakter: ['TEXT', 'karakter adı'],
    karakter_surum: ['TEXT', 'karakter sürümü (v0, v1 …)'], model: ['TEXT', 'üretim modeli (sağlayıcının bildirdiği)'], mod: ['TEXT', 'kip (std, pro)'],
    is_kimligi: ['TEXT', 'sağlayıcı iş kimliği'], kredi: ['REAL', 'bakiyeyle ölçülen kredi; NULL = ölçülemedi (tahmin yazılmaz)'], kredi_kaynak: ['TEXT', 'kredinin nasıl ölçüldüğü'],
    sure_sn: ['REAL', 'çıktı süresi (sn)'], genislik: ['INTEGER', 'dosyadan ölçülen genişlik (px)'], yukseklik: ['INTEGER', 'dosyadan ölçülen yükseklik (px)'],
    kalite: ['TEXT', 'HEDEF ETİKET: paylasilabilir | duzeltilmeli | paylasilamaz | gecerli | eksik | gecersiz | parca | uretilmedi | denetlenmedi'],
    etiket_kaynagi: ['TEXT', 'hükmü kim verdi (denetim yorumu adresi ya da denetçi)'], kusur_sayisi: ['INTEGER', 'bu üretimdeki kusur kaydı sayısı'],
    tarif_kimligi: ['TEXT', 'talimat kaydı bağı (#493)'], kalici_yol: ['TEXT', 'çıktının kalıcı kopyası'], sha256: ['TEXT', 'çıktı dosyasının sha256'],
    paylasildi: ['INTEGER', '1 = paylaşıldı'], ham: ['TEXT', 'ham satırın tamamı (JSON); hiçbir alan kaybolmaz'] } },
  kusur: { aciklama: 'Üretimdeki her kusur bir satır; motor ve defter kimliğiyle (GY-3, HZ-5 …).', sutunlar: {
    uretim_id: ['TEXT', 'uretim.id'], motor: ['TEXT', 'kusurun ait olduğu motor öneki'], kimlik: ['TEXT', 'defter satırı (probot) kimliği'],
    kare_sayisi: ['INTEGER', 'kusurun görüldüğü kare sayısı'], kareler: ['TEXT', 'kare numaraları (JSON)'], aciklama: ['TEXT', 'denetçinin notu'] } },
  tarif: { aciklama: 'Talimat kaydı: bir üretimin milimetrik tarifi (#493).', sutunlar: {
    tarif_kimligi: ['TEXT PRIMARY KEY', 'içerikten kimlik (tk_…)'], isletme_id: ['TEXT', 'sahip işletme'], makine: ['TEXT', 'makine'], surum: ['TEXT', 'sürüm'],
    ebeveyn: ['TEXT', 'önceki sürümün tarif kimliği'], zaman: ['TEXT', 'ISO'], model_istenen: ['TEXT', 'istenen model'], model_bildirilen: ['TEXT', 'sağlayıcının bildirdiği model'],
    istem: ['TEXT', 'istemin tam metni'], istem_uzunlugu: ['INTEGER', 'istem karakter sayısı'], parametreler: ['TEXT', 'JSON'], tohum_var: ['INTEGER', '1 = tohum kayıtlı'],
    cikti_is_kimligi: ['TEXT', 'çıktının iş kimliği'], ham: ['TEXT', 'ham tarif (JSON)'] } },
  tarif_adim: { aciklama: 'Tarifteki her söz, ders, karar, düzeltme, seçim bir satır.', sutunlar: {
    tarif_kimligi: ['TEXT', 'tarif'], sira: ['INTEGER', 'sıra'], tur: ['TEXT', 'soz | ders | karar | duzeltme | secim'], kim: ['TEXT', 'the_reader | mustafa | is_ortagi | motor'],
    zaman: ['TEXT', 'ISO'], birebir: ['TEXT', 'birebir metin'], istem_ogeleri: ['TEXT', 'istemde karşılığı (JSON)'] } },
  olay: { aciklama: 'Eylem günlüğü (#497): her katmanda her eylem, zincirli.', sutunlar: {
    sira: ['INTEGER PRIMARY KEY', 'zincir sırası'], zaman: ['TEXT', 'ISO'], katman: ['TEXT', 'arac | probot | motor | makine | sistem | oturum'], ad: ['TEXT', 'kim'],
    eylem: ['TEXT', 'ne yapıldı (gizlenmiş)'], kayit: ['TEXT', 'ilgili iş kayıtları'], oturum: ['TEXT', 'oturum'], sonuc: ['TEXT', 'basarili | hata | atlandi | bekliyor'],
    ozet: ['TEXT', 'satır sha256'], onceki_ozet: ['TEXT', 'önceki satırın sha256'] } },
  bakiye: { aciklama: 'Sağlayıcı bakiye okumaları (kredi mutabakatı SK-11).', sutunlar: { zaman: ['TEXT', 'ISO'], bakiye: ['REAL', 'kredi'], kaynak: ['TEXT', 'okumanın kaynağı'] } },
  kaynak_reel: { aciklama: 'Çözümlenen viral kaynaklar (izleyici #500).', sutunlar: {
    kod: ['TEXT PRIMARY KEY', 'reel kodu'], hesap: ['TEXT', 'hesap'], begeni: ['INTEGER', 'beğeni'], yorum: ['INTEGER', 'yorum'], ses_etiketi: ['TEXT', 'ses'],
    sure_sn: ['REAL', 'süre'], aciklama: ['TEXT', 'açıklama'], zaman: ['TEXT', 'alınma zamanı'] } },
  makine_kosu: { aciklama: 'Her makine koşusunda üç yerleşik motorun sayıları (zaman serisi).', sutunlar: {
    kosu_dosyasi: ['TEXT', 'koşu raporu dosyası'], makine: ['TEXT', 'makine'], isletme_id: ['TEXT', 'hat/işletme'], satir: ['INTEGER', 'makinenin satır sayısı'],
    kg_en_pahali: ['TEXT', 'en pahalı tekrar eden kusur'], kg_oneri_sayisi: ['INTEGER', 'öneri sayısı'], fp_toplam_kredi: ['REAL', 'kredi'], fp_israf_orani: ['REAL', 'israf oranı'],
    ef_hukumlu: ['INTEGER', 'denetimli deneme'], ef_paylasilabilir: ['INTEGER', 'paylaşılabilir'], ef_paylasim: ['INTEGER', 'paylaşım'] } },
  kaynak_dosya: { aciklama: 'Soy kütüğü: depo hangi ham dosyalardan kuruldu.', sutunlar: {
    yol: ['TEXT', 'dosya yolu'], tur: ['TEXT', 'sonuc | gunluk | tarif | bakiye | reel | kosu'], sha256: ['TEXT', 'dosyanın sha256'], satir: ['INTEGER', 'okunan satır/kayıt'], kuruldu: ['TEXT', 'kurulum zamanı'] } },
}
export const OZELLIK_GORUNUMU = `CREATE VIEW ozellik AS
  SELECT u.id, u.isletme_id, u.makine, u.zaman, u.tur, u.kalip, u.karakter_surum, u.model, u.mod, u.kredi, u.sure_sn,
         u.genislik * u.yukseklik AS piksel, (u.genislik = 1080 AND u.yukseklik = 1920) AS hedef_cozunurluk,
         t.istem_uzunlugu, t.tohum_var,
         (SELECT count(*) FROM kusur k WHERE k.uretim_id = u.id AND k.motor = 'GY') AS kusur_gy,
         (SELECT count(*) FROM kusur k WHERE k.uretim_id = u.id AND k.motor = 'HZ') AS kusur_hz,
         (SELECT count(*) FROM kusur k WHERE k.uretim_id = u.id AND k.motor = 'KO') AS kusur_ko,
         (SELECT count(*) FROM kusur k WHERE k.uretim_id = u.id AND k.motor IN ('SS','MZ')) AS kusur_ses,
         (SELECT count(*) FROM kusur k WHERE k.uretim_id = u.id AND k.motor = 'HK') AS kusur_hook,
         u.kusur_sayisi, u.kalite,
         CASE u.kalite WHEN 'paylasilabilir' THEN 1 WHEN 'gecerli' THEN 1 WHEN 'duzeltilmeli' THEN 0 WHEN 'paylasilamaz' THEN 0
                       WHEN 'eksik' THEN 0 WHEN 'gecersiz' THEN 0 END AS hedef
  FROM uretim u LEFT JOIN tarif t ON t.tarif_kimligi = u.tarif_kimligi`

const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const jl = p => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map(JSON.parse)
const sayi = v => (typeof v === 'number' && Number.isFinite(v) ? v : (typeof v === 'string' && /^[\d.,]+$/.test(v) ? Number(v.replace(/,/g, '')) : null))
const makineOf = s => s.makine || (s.hat === 'sahne' ? 'canli_sahne' : (s.kalip === 'karakter' || s.tur === 'gorsel') ? 'karakter' : 'viral_video')

export function semaKur(db) {
  for (const [ad, t] of Object.entries(TABLOLAR)) db.exec(`DROP TABLE IF EXISTS ${ad}; CREATE TABLE ${ad} (${Object.entries(t.sutunlar).map(([s, [tip]]) => `${s} ${tip}`).join(', ')})`)
  db.exec('DROP VIEW IF EXISTS ozellik'); db.exec(OZELLIK_GORUNUMU)
  db.exec('CREATE INDEX kusur_uretim ON kusur(uretim_id); CREATE INDEX uretim_isletme ON uretim(isletme_id, zaman)')
  db.exec(`DROP TABLE IF EXISTS meta; CREATE TABLE meta (anahtar TEXT PRIMARY KEY, deger TEXT)`)
}

function ekle(db, tablo, satir) {
  const s = Object.keys(TABLOLAR[tablo].sutunlar).filter(k => k in satir)
  db.prepare(`INSERT OR REPLACE INTO ${tablo} (${s.join(',')}) VALUES (${s.map(() => '?').join(',')})`).run(...s.map(k => satir[k] ?? null))
}

export function uretimSatiri(s) {
  const isletme = s.isletme_id || s.hat || 'icerik'
  const [g, y] = String(s.cozunurluk || '').match(/^(\d+)x(\d+)$/)?.slice(1).map(Number) || [s.olculen?.genislik ?? null, s.olculen?.yukseklik ?? null]
  return {
    id: `${isletme}#${s.deneme}`, isletme_id: isletme, makine: makineOf(s), zaman: s.zaman, tur: s.tur || (String(s.model || '').startsWith('yerel') ? 'yerel' : 'video'),
    kalip: s.kalip, kaynak: s.kaynak, karakter: s.karakter, karakter_surum: s.karakter_surum, model: s.model, mod: s.mod, is_kimligi: s.is_kimligi,
    kredi: sayi(s.kredi), kredi_kaynak: s.kredi_kaynak || (sayi(s.kredi) === null ? 'ölçülemedi' : null), sure_sn: sayi(s.sure_sn) ?? sayi(s.olculen?.sure_sn),
    genislik: g, yukseklik: y, kalite: s.kalite, etiket_kaynagi: s.etiket_kaynagi || s.kaynak_denetim || null, kusur_sayisi: (s.kusurlar || []).length,
    tarif_kimligi: s.tarif_kimligi || null, kalici_yol: s.kalici_yol || null, sha256: s.sha256 || null, paylasildi: s.paylasim ? 1 : 0, ham: JSON.stringify(s),
  }
}

export function kur(depo, girdiler, { simdi = new Date().toISOString() } = {}) {
  if (fs.existsSync(depo)) fs.renameSync(depo, depo + '.onceki')  // silme yok: bir önceki depo yanında kalır
  const db = new DatabaseSync(depo)
  semaKur(db)
  db.exec('BEGIN')
  const soy = (yol, tur, n) => ekle(db, 'kaynak_dosya', { yol, tur, sha256: sha(fs.readFileSync(yol)), satir: n, kuruldu: simdi })
  for (const yol of girdiler.sonuc || []) {
    const ss = jl(yol)
    for (const s of ss) {
      const u = uretimSatiri(s); ekle(db, 'uretim', u)
      for (const k of s.kusurlar || []) ekle(db, 'kusur', { uretim_id: u.id, motor: k.motor, kimlik: k.kimlik, kare_sayisi: (k.kareler || []).length, kareler: JSON.stringify(k.kareler || []), aciklama: k.not || null })
    }
    soy(yol, 'sonuc', ss.length)
  }
  for (const yol of girdiler.tarif || []) {
    const t = JSON.parse(fs.readFileSync(yol, 'utf8'))
    ekle(db, 'tarif', { tarif_kimligi: t.tarif_kimligi, isletme_id: t.sahip, makine: t.makine, surum: t.surum, ebeveyn: t.ebeveyn, zaman: t.zaman,
      model_istenen: t.model?.istenen, model_bildirilen: t.model?.bildirilen, istem: t.istem, istem_uzunlugu: (t.istem || '').length,
      parametreler: JSON.stringify(t.parametreler || {}), tohum_var: t.parametreler?.seed != null ? 1 : 0, cikti_is_kimligi: t.cikti?.is_kimligi, ham: JSON.stringify(t) })
    for (const a of t.adimlar || []) ekle(db, 'tarif_adim', { tarif_kimligi: t.tarif_kimligi, sira: a.sira, tur: a.tur, kim: a.kim, zaman: a.zaman, birebir: a.birebir, istem_ogeleri: JSON.stringify(a.istem_ogeleri || []) })
    // tarif ↔ üretim bağı: çıktısı bu tarifin çıktısı olan üretim satırına tarif kimliği yazılır
    // iş kimliği iki biçimde yazılabiliyor (CDN adı hf_YYYYMMDD_HHMMSS_<uuid>, CLI hf_<uuid>): eşleşme uuid ile
    const uuid = String(t.cikti?.is_kimligi || '').match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0]
    if (uuid) db.prepare("UPDATE uretim SET tarif_kimligi = ? WHERE is_kimligi LIKE '%' || ? AND tarif_kimligi IS NULL").run(t.tarif_kimligi, uuid)
    soy(yol, 'tarif', 1)
  }
  if (girdiler.gunluk) { const g = jl(girdiler.gunluk); for (const o of g) ekle(db, 'olay', o); soy(girdiler.gunluk, 'gunluk', g.length) }
  if (girdiler.bakiye) { const b = JSON.parse(fs.readFileSync(girdiler.bakiye, 'utf8')); for (const x of b) ekle(db, 'bakiye', x); soy(girdiler.bakiye, 'bakiye', b.length) }
  for (const yol of girdiler.reel || []) {
    const m = JSON.parse(fs.readFileSync(yol, 'utf8'))
    ekle(db, 'kaynak_reel', { kod: m.kod, hesap: m.hesap, begeni: sayi(m.begeni), yorum: sayi(m.yorum), ses_etiketi: m.ses_etiketi, sure_sn: sayi(m.sure_sn), aciklama: m.aciklama, zaman: m.zaman })
    soy(yol, 'reel', 1)
  }
  for (const yol of girdiler.kosu || []) {
    const R = JSON.parse(fs.readFileSync(yol, 'utf8'))
    for (const r of R) {
      const y = r.yerlesik
      ekle(db, 'makine_kosu', { kosu_dosyasi: path.basename(yol), makine: r.makine, isletme_id: r.hat || 'icerik', satir: r.satir,
        kg_en_pahali: y.kendini_gelistirme.oneriler[0]?.kimlik ?? null, kg_oneri_sayisi: y.kendini_gelistirme.oneriler.length,
        fp_toplam_kredi: y.fiyat_performans.toplam_kredi, fp_israf_orani: y.fiyat_performans.israf_orani,
        ef_hukumlu: y.etkililik.hukumlu, ef_paylasilabilir: y.etkililik.paylasilabilir, ef_paylasim: y.etkililik.paylasim })
    }
    soy(yol, 'kosu', R.length)
  }
  for (const [k, v] of Object.entries({ sema_surumu: SEMA_SURUMU, kuruldu: simdi })) ekle2(db, k, v)
  db.exec('COMMIT')
  return db
}
const ekle2 = (db, anahtar, deger) => db.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)').run(anahtar, deger)

// Denetim: depo kaynak dosyalarla eşit mi (satır sayıları), ham alan kaybolmamış mı.
export function denetle(db) {
  const say = t => db.prepare(`SELECT count(*) n FROM ${t}`).get().n
  const sonucSatir = db.prepare(`SELECT coalesce(sum(satir),0) n FROM kaynak_dosya WHERE tur='sonuc'`).get().n
  const tekil = say('uretim')
  const hamBos = db.prepare(`SELECT count(*) n FROM uretim WHERE ham IS NULL OR ham = ''`).get().n
  const bagli = db.prepare(`SELECT count(*) n FROM uretim WHERE tarif_kimligi IS NOT NULL`).get().n
  return { kimlik: 'OD-1', soru: 'depo ham kayıtlarla eşit mi', gecti: tekil === sonucSatir && hamBos === 0,
    ayrinti: { kaynak_satir: sonucSatir, uretim: tekil, kusur: say('kusur'), tarif: say('tarif'), olay: say('olay'), bakiye: say('bakiye'), reel: say('kaynak_reel'), makine_kosu: say('makine_kosu'), tarife_bagli_uretim: bagli, ham_bos: hamBos,
      ozellik_hedefli: db.prepare('SELECT count(*) n FROM ozellik WHERE hedef IS NOT NULL').get().n } }
}

export function csvDisari(db, klasor) {
  fs.mkdirSync(klasor, { recursive: true })
  const kac = v => (v === null || v === undefined ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
  for (const t of [...Object.keys(TABLOLAR), 'ozellik']) {
    const rows = db.prepare(`SELECT * FROM ${t}`).all()
    const cols = rows.length ? Object.keys(rows[0]) : (TABLOLAR[t] ? Object.keys(TABLOLAR[t].sutunlar) : [])
    fs.writeFileSync(path.join(klasor, `${t}.csv`), [cols.join(','), ...rows.map(r => cols.map(c => kac(r[c])).join(','))].join('\n') + '\n')
  }
}

export function sozluk() {
  let m = `# Öğrenme deposu · veri sözlüğü (şema sürümü ${SEMA_SURUMU})\n\nBu dosya \`tools/paylasim/ogrenme-deposu.mjs\` şemasından üretilir; elle düzenlenmez. Kayıt: recla-bilinc#537.\n\n`
  for (const [ad, t] of Object.entries(TABLOLAR)) {
    m += `## ${ad}\n${t.aciklama}\n\n| Sütun | Tip | Anlam |\n|---|---|---|\n`
    for (const [s, [tip, a]] of Object.entries(t.sutunlar)) m += `| ${s} | ${tip} | ${a.replace(/ \| /g, ' / ')} |\n`
    m += '\n'
  }
  m += `## ozellik (görünüm)\nÖğrenme matrisi: satır = üretim, sütunlar = model, kip, kalıp, karakter sürümü, kredi, süre, piksel, hedef çözünürlük, istem uzunluğu, tohum, motor başına kusur sayısı; **hedef** = 1 paylaşılabilir/geçerli, 0 değil, boş = hükümsüz (eğitime girmez).\n\n\`\`\`sql\n${OZELLIK_GORUNUMU}\n\`\`\`\n`
  return m
}

async function ana(argv) {
  const [komut, depo, ...k] = argv
  if (komut !== 'kur') { console.error('kullanım: ogrenme-deposu.mjs kur <depo.sqlite> [--sonuc ...] [--gunluk] [--tarif ...] [--bakiye] [--reel ...] [--kosu ...] [--csv klasör] [--sozluk md]'); return 2 }
  const g = {}; let anahtar = null
  for (const x of k) { if (x.startsWith('--')) { anahtar = x.slice(2); g[anahtar] ??= [] } else g[anahtar].push(x) }
  const db = kur(depo, { sonuc: g.sonuc, tarif: g.tarif, reel: g.reel, kosu: g.kosu, gunluk: g.gunluk?.[0], bakiye: g.bakiye?.[0] })
  if (g.csv) csvDisari(db, g.csv[0])
  if (g.sozluk) fs.writeFileSync(g.sozluk[0], sozluk())
  const r = denetle(db); console.log(JSON.stringify(r, null, 2)); return r.gecti ? 0 : 1
}
if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await ana(process.argv.slice(2))

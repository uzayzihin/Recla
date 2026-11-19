// İçerik motoru Bağlantılar: ekrandaki anahtar biçimi denetimi göçtekiyle (0115) aynı kuralı uygular; yanlış metin gönderilmeden durur.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const sayfa = fs.readFileSync(new URL('../app/sistem/icerik/index.html', import.meta.url), 'utf8')
const goc = fs.readFileSync(new URL('../supabase/migrations/0115_icerik_anahtar_bicim.sql', import.meta.url), 'utf8')

function ekranDenetimi() {
  const bas = sayfa.indexOf('var BICIM = {'), son = sayfa.indexOf('var SORULAN')
  assert.ok(bas > 0 && son > bas, 'ekranda biçim denetimi yok')
  return new Function(`${sayfa.slice(bas, son)}; return { BICIM: BICIM, bicimUyarisi: bicimUyarisi };`)()
}

test('ekran ve göç aynı deseni kullanır', () => {
  const { BICIM } = ekranDenetimi()
  assert.match(goc, /v !~ '\^EAA\[A-Za-z0-9\]\+\$' or char_length\(v\) < 100/)
  assert.match(goc, /v !~ '\^AIza\[0-9A-Za-z_-\]\{35\}\$'/)
  assert.equal(BICIM.meta.desen.source, '^EAA[A-Za-z0-9]+$'); assert.equal(BICIM.meta.enAz, 100)
  assert.equal(BICIM.youtube.desen.source, '^AIza[0-9A-Za-z_-]{35}$')
  assert.equal(BICIM.meta_sayfa, BICIM.meta)
})

test('19 Kas olayındaki 27 karakterlik metin ekranda durur; doğru anahtar geçer', () => {
  const { bicimUyarisi } = ekranDenetimi()
  const olay = 'IGQWRPaXhVZAkFDc2Rrb0x1aTJQ'
  const u = bicimUyarisi('meta', olay)
  assert.match(u, /EAA ile başlar/); assert.match(u, /tamamını/); assert.match(u, /27 karakter/)
  assert.ok(!u.includes(olay), 'uyarı anahtarı yankılıyor')
  assert.ok(bicimUyarisi('meta', 'EAA' + 'x'.repeat(60)), 'kısa EAA geçti')
  assert.ok(bicimUyarisi('meta_sayfa', 'EAA' + 'x'.repeat(120) + '|'), 'işaretli EAA geçti')
  assert.equal(bicimUyarisi('meta', 'EAAG' + 'Ab1'.repeat(65)), '')
  assert.match(bicimUyarisi('youtube', 'AIza' + 'Y'.repeat(34)), /AIza ile başlar/)
  assert.equal(bicimUyarisi('youtube', 'AIza' + 'A_-'.repeat(11) + 'b9'), '')
})

test('kayıttan sonra doğrulama sonucu Bağlantılar bölümünde gösterilir', () => {
  for (const id of ['ik-meta-dogrulama', 'ik-youtube-dogrulama']) assert.match(sayfa, new RegExp(`id="${id}"`))
  assert.match(sayfa, /dogrulamaYaz\('meta', m, dd\.baglanti\)/)
  assert.match(sayfa, /' soruluyor…'/)
  assert.match(sayfa, /'Çalışıyor: '/); assert.match(sayfa, /'Çalışmıyor: '/)
})

function eslesme() {
  const bas = sayfa.indexOf('var DOGRULAMA_PAYI'), son = sayfa.indexOf('function dogrulamaYaz')
  assert.ok(bas > 0 && son > bas, 'ekranda eşleştirme yok')
  return new Function(`${sayfa.slice(bas, son)}; return buKaydin;`)()
}

test('doğrulama sonucu kayda son4 ile bağlanır, zamanla değil (denetçi bulguları)', () => {
  const buKaydin = eslesme()
  const T = Date.parse('2026-11-19T10:00:00Z'), iso = ms => new Date(ms).toISOString()
  // A'nın "çalışmıyor" sonucu T'de yazıldı; B 20 sn sonra kaydedildi: A'nın sonucu B'ye gösterilmez
  const aSonucu = { durum: 'hata', ozet: 'geçersiz', zaman: iso(T), son4: 'aaaa' }
  assert.equal(buKaydin(aSonucu, { son4: 'bbbb', guncellendi_at: iso(T + 20e3) }), false)
  // kayıt zamanı taşımayan sonuç: aynı son4 bu anahtarındır
  assert.equal(buKaydin(aSonucu, { son4: 'aaaa', guncellendi_at: iso(T + 3600e3) }), true)
  // kayıt zamanı taşıyan sonuç: aynı anahtar yeniden kaydedilince eski sonuç değil yeni soru beklenir (yeniden dene)
  const kayitli = { ...aSonucu, kayit: '2026-11-19T10:00:00.123456+00:00' }
  assert.equal(buKaydin(kayitli, { son4: 'aaaa', guncellendi_at: '2026-11-19T10:00:00.123456+00:00' }), true)
  assert.equal(buKaydin(kayitli, { son4: 'aaaa', guncellendi_at: '2026-11-19T10:00:00.123Z' }), true)
  assert.equal(buKaydin(kayitli, { son4: 'aaaa', guncellendi_at: '2026-11-19T11:00:00.000001+00:00' }), false)
  // son4 taşımayan eski işçi sonucu: zaman kuralı sürer
  assert.equal(buKaydin({ zaman: iso(T) }, { son4: 'x', guncellendi_at: iso(T + 20e3) }), true)
  assert.equal(buKaydin({ zaman: iso(T) }, { son4: 'x', guncellendi_at: iso(T + 60e3) }), false)
  assert.equal(buKaydin(null, { son4: 'aaaa' }), false)
  assert.match(sayfa, /dogrulamaBekle\(tur, \{ son4: r && r\.son4, guncellendi_at: r && r\.guncellendi_at \}\)/)
})

function ekranSonucu() {
  const bas = sayfa.indexOf('var SORULAN'), son = sayfa.indexOf('function anahtarKaydet')
  assert.ok(bas > 0 && son > bas, 'ekranda doğrulama yazımı yok')
  const yazilan = {}
  const sonucYaz = (id, metin, renk) => { yazilan[id] = { metin, renk } }
  const f = new Function('sonucYaz', 'zaman', 'rpc', 'ciz', 'son', `${sayfa.slice(bas, son)}; return { dogrulamaYaz: dogrulamaYaz, yanitsizYaz: yanitsizYaz };`)
  return { yazilan, ...f(sonucYaz, () => 'az önce', () => new Promise(() => {}), () => {}, {}) }
}

test('aynı anahtar yeniden kaydedilince eski sonucu gösterir, yeniden "soruluyor" demez', () => {
  const { yazilan, dogrulamaYaz } = ekranSonucu()
  const simdi = new Date().toISOString()
  dogrulamaYaz('meta', { son4: 'aaaa', guncellendi_at: simdi }, { meta: { durum: 'calisiyor', ozet: 'Recla Sayfa', zaman: '2026-11-18T10:00:00Z', son4: 'aaaa' } })
  assert.equal(yazilan['ik-meta-dogrulama'].renk, 'iyi'); assert.match(yazilan['ik-meta-dogrulama'].metin, /^Çalışıyor: Recla Sayfa/)
  dogrulamaYaz('meta', { son4: 'bbbb', guncellendi_at: simdi }, { meta: { durum: 'calisiyor', ozet: 'Recla Sayfa', zaman: simdi, son4: 'aaaa' } })
  assert.equal(yazilan['ik-meta-dogrulama'].metin, "Meta'ya soruluyor…")
})

test('ağ hatası ya da Meta istek sınırı "çalışmıyor" değil: sarı "henüz sorulamadı"', () => {
  const { yazilan, dogrulamaYaz } = ekranSonucu()
  dogrulamaYaz('meta', { son4: 'aaaa', guncellendi_at: new Date().toISOString() }, { meta: { durum: 'sorulamadi', ozet: 'Meta şu an çok fazla istek var dedi', zaman: new Date().toISOString(), son4: 'aaaa' } })
  assert.deepEqual(yazilan['ik-meta-dogrulama'], { metin: 'Henüz sorulamadı, birkaç dakika sonra yeniden denenecek.', renk: 'uyari' })
  assert.match(sayfa, /if \(buKaydin\(g, kayit\) && g\.durum !== 'sorulamadi'\) return;/) // bekleme sürer
})

test('3 dakikalık "yanıt vermedi" uyarısı sonraki yenilemede "soruluyor"a dönmez', () => {
  const { yazilan, dogrulamaYaz, yanitsizYaz } = ekranSonucu()
  const kayit = { son4: 'cccc', guncellendi_at: new Date().toISOString() }
  yanitsizYaz('youtube', kayit)
  dogrulamaYaz('youtube', kayit, {})
  assert.equal(yazilan['ik-youtube-dogrulama'].renk, 'uyari'); assert.match(yazilan['ik-youtube-dogrulama'].metin, /yanıt vermedi/)
  // sonuç gelince yerine geçer
  dogrulamaYaz('youtube', kayit, { youtube: { durum: 'calisiyor', ozet: 'YouTube anahtarı çalışıyor.', zaman: kayit.guncellendi_at, son4: 'cccc' } })
  assert.equal(yazilan['ik-youtube-dogrulama'].renk, 'iyi')
  dogrulamaYaz('youtube', { son4: 'dddd', guncellendi_at: kayit.guncellendi_at }, {})
  assert.match(yazilan['ik-youtube-dogrulama'].metin, /soruluyor/)
})

test('aynı anahtar yeniden kaydedilince (yeniden dene) eski "çalışmıyor" değil "soruluyor" görünür', () => {
  const { yazilan, dogrulamaYaz } = ekranSonucu()
  const eski = '2026-11-19T10:00:00.123456+00:00', yeni = new Date().toISOString()
  const g = { meta: { durum: 'hata', ozet: 'Anahtarın Sayfaları okuma izni yok.', zaman: eski, son4: 'aaaa', kayit: eski } }
  dogrulamaYaz('meta', { son4: 'aaaa', guncellendi_at: eski }, g)
  assert.equal(yazilan['ik-meta-dogrulama'].renk, 'kotu')
  dogrulamaYaz('meta', { son4: 'aaaa', guncellendi_at: yeni }, g)
  assert.equal(yazilan['ik-meta-dogrulama'].metin, "Meta'ya soruluyor…")
})

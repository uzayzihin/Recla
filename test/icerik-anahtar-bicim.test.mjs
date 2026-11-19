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

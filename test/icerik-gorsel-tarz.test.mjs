// İçerik ekranı (Mustafa 17 Kas isteği): "Video ya da görsel ekle" görsel de alır ve sohbete "bu tarzda" iletisi gider;
// her hesabın altında Tarz bölümü tarzları (açık ya da duraklatılmış) gösterir, tarz ve not ekler, duraklatır ve açar.
// Ekran kodu sayfadan kesilip sahte belge ve sahte veriyle koşar; ağa çıkılmaz.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const oku = y => fs.readFileSync(new URL(y, import.meta.url), 'utf8')
const sayfa = oku('../app/sistem/icerik/index.html')
const goc = oku('../supabase/migrations/0116_icerik_gorsel_yukleme.sql')
const isci = oku('../tools/paylasim/isci.mjs')
const bulucu = oku('../tools/paylasim/bulucu.mjs')

function kes(bas, son) {
  const a = sayfa.indexOf(bas), b = sayfa.indexOf(son)
  assert.ok(a > 0 && b > a, `ekranda ${bas} … ${son} yok`)
  return sayfa.slice(a, b)
}

test('dosya alanı görsel de alır; sınırlar ekran, işçi, köprü ve göçte aynı', () => {
  const alan = sayfa.match(/<input type="file" id="ik-video-dosya" accept="([^"]+)"/)
  assert.ok(alan, 'dosya alanı yok')
  for (const t of ['video/mp4', 'image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp']) assert.ok(alan[1].split(',').includes(t), `accept: ${t}`)
  assert.match(sayfa, />Video ya da görsel ekle \(bu tarzda\)</)
  assert.match(sayfa, /var GORSEL_EN_COK = 15 \* 1024 \* 1024;/)
  assert.match(isci, /export const GORSEL_BOYUT = 15 \* 1024 \* 1024/)
  assert.match(bulucu, /gorselEnCok: 15 \* 1024 \* 1024/)
  assert.match(isci, /\(mp4\|mov\|webm\|m4v\|jpg\|png\|webp\)\$`\)/)
  assert.match(goc, /\\\.\(mp4\|mov\|webm\|m4v\|jpg\|png\|webp\)\$'\)/)
  assert.match(goc, /'image\/jpeg','image\/png','image\/webp'/)
  assert.ok(!/0115/.test(goc.replace(/^--.*$/gm, '')), '0116 0115\'e dokunuyor')
})

test('görselin uzantısı ve sohbete giden ileti', () => {
  const k = new Function(`${kes('var VIDEO_TUR', 'function yuklemeHatasi')}; return { videoUzanti: videoUzanti, yuklemeIletisi: yuklemeIletisi, GORSEL: GORSEL };`)()
  assert.equal(k.videoUzanti({ name: 'Foto.JPEG', type: '' }), 'jpg')
  assert.equal(k.videoUzanti({ name: 'a.png', type: 'image/png' }), 'png')
  assert.equal(k.videoUzanti({ name: 'adsiz', type: 'image/webp' }), 'webp')
  assert.equal(k.videoUzanti({ name: 'a.mov', type: '' }), 'mov')
  assert.equal(k.videoUzanti({ name: 'a.gif', type: 'image/gif' }), null)
  assert.ok(k.GORSEL.jpg && k.GORSEL.png && k.GORSEL.webp && !k.GORSEL.mp4)
  const g = k.yuklemeIletisi({ kimlik: 'yuklenen-abc', cozunurluk: '1080x1350' }, true)
  assert.equal(g.metin, 'Yüklenen görsel: yuklenen-abc. Bu görselin tarzında video istemi çıkar')
  assert.match(g.gorunen, /^Görsel eklendi/)
  const v = k.yuklemeIletisi({ kimlik: 'yuklenen-v', sure: 6, cozunurluk: '1080x1920', ses: true }, false)
  assert.equal(v.metin, 'Yüklenen video: yuklenen-v (6 sn · 1080x1920 · sesli). Bu videonun istemini çıkar.')
})

test('sohbet kuralı görsel için istemi ışık, renk, kompozisyon, konu ve havadan çıkarır; öneri ve "uygula" akışı aynı', () => {
  const ek = isci.slice(isci.indexOf('const SISTEM_EKI'), isci.indexOf("].join(' ')", isci.indexOf('const SISTEM_EKI')))
  assert.match(ek, /Yüklenen görsel:/)
  for (const s of ['ışık', 'renk', 'kompozisyon', 'konu', 'hava']) assert.ok(ek.includes(s), `kural: ${s}`)
  const g = ek.slice(ek.indexOf('Yüklenen görsel:'))
  assert.match(g, /Şöyle yazarsan daha iyi olur:/); assert.match(g, /uygula/); assert.match(g, /bicim_karti_yaz/)
})

// ---- sahte belge (yalnız Tarz bölümünün kullandığı kadar) ----
class Oge {
  constructor(etiket) { this.etiket = etiket; this.cocuklar = []; this.nit = {}; this.dinle = {}; this.textContent = ''; this.className = ''; this.value = ''; this.disabled = false; this.open = false }
  append(...c) { for (const x of c) if (x instanceof Oge) x.ana = this; this.cocuklar.push(...c) }
  replaceChildren() { this.cocuklar = [] }
  get children() { return this.cocuklar }
  replaceWith(y) { const a = this.ana, i = a.cocuklar.indexOf(this); a.cocuklar[i] = y; y.ana = a; this.ana = null }
  setAttribute(a, v) { this.nit[a] = String(v) }
  getAttribute(a) { return this.nit[a] ?? null }
  removeAttribute(a) { delete this.nit[a] }
  addEventListener(o, f) { (this.dinle[o] = this.dinle[o] || []).push(f) }
  tetikle(o) { for (const f of this.dinle[o] || []) f({ preventDefault() {} }) }
  hepsi() { return [this, ...this.cocuklar.flatMap(c => (c instanceof Oge ? c.hepsi() : []))] }
  bul(f) { return this.hepsi().filter(f) }
  metin() { return this.hepsi().map(x => x.textContent).filter(Boolean).join(' | ') }
}
function tarzKur({ eylemSonucu = 'passed' } = {}) {
  const istekler = [], yuklemeler = []
  const d = { createElement: t => new Oge(t), activeElement: null }
  const el = (t, c, m) => { const e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e }
  const rpc = (ad, govde) => { istekler.push({ ad, govde }); return Promise.resolve('is-' + istekler.length) }
  const isBekle = (id, bitince) => { Promise.resolve().then(() => bitince({ durum: eylemSonucu, sebep: eylemSonucu === 'passed' ? null : 'köprü: tarz yok' })) }
  const yukle = () => yuklemeler.push(1)
  const duzHata = h => String(h && h.message || h)
  const k = new Function('d', 'el', 'rpc', 'isBekle', 'yukle', 'duzHata',
    `${kes('var TARZ_SONUC', 'function cizHesaplar')}; return { tarzBolumu: tarzBolumu, tarzGirdisi: tarzGirdisi, TARZ_SONUC: TARZ_SONUC };`)(d, el, rpc, isBekle, yukle, duzHata)
  return { ...k, istekler, yuklemeler }
}
const SAHTE = { tarzlar: { '@recla.app': [
  { ad: 'Neon gece', not: 'Mor ve mavi neon, hızlı kesme', sure: 8 },
  { ad: 'Sabah kahvesi', not: '', sure: 8, duraklatildi: '2026-11-18T09:00:00Z' },
] } }
const bekle = () => new Promise(r => setTimeout(r, 0))

test('Tarz bölümü sahte veriyle: tarzlar, durumları ve düğmeleri; tarzsız hesap', () => {
  const t = tarzKur()
  const kutu = t.tarzBolumu('@recla.app', SAHTE, 0)
  assert.equal(kutu.etiket, 'details')
  assert.equal(kutu.bul(x => x.etiket === 'summary')[0].textContent, 'Tarz · 1 açık, 1 duraklatılmış')
  const satirlar = kutu.bul(x => x.etiket === 'li' && x.className === 'ik-satir')
  assert.equal(satirlar.length, 2)
  assert.match(satirlar[0].metin(), /Neon gece \| Mor ve mavi neon, hızlı kesme \| Açık \| Duraklat/)
  assert.match(satirlar[1].metin(), /Sabah kahvesi \| Duraklatıldı \| Aç/)
  for (const id of ['ik-tarz-ad-0', 'ik-tarz-not-0']) assert.equal(kutu.bul(x => x.id === id).length, 1, id)
  assert.equal(kutu.bul(x => x.etiket === 'label').map(x => x.htmlFor).join(), 'ik-tarz-ad-0,ik-tarz-not-0')
  const bos = t.tarzBolumu('@pcssoft', SAHTE, 1)
  assert.equal(bos.bul(x => x.etiket === 'summary')[0].textContent, 'Tarz · henüz yok')
  assert.match(bos.metin(), /Bu hesapta tarz yok/)
  // ekranda teknik terim yok
  assert.ok(!/tarz_ekle|tarz_duraklat|duraklatildi|true|false/.test(kutu.metin() + bos.metin()), kutu.metin())
})

test('Duraklat ve Aç: tarz_duraklat doğru girdiyle istenir, sonuç bölümde yazar, ekran yenilenir', async () => {
  const t = tarzKur()
  const kutu = t.tarzBolumu('@recla.app', SAHTE, 0)
  const [dur, ac] = kutu.bul(x => x.etiket === 'button' && x.type === 'button')
  assert.equal(dur.textContent, 'Duraklat'); assert.equal(ac.textContent, 'Aç')
  dur.tetikle('click')
  assert.equal(dur.disabled, true)
  await bekle(); await bekle()
  assert.deepEqual(t.istekler[0], { ad: 'icerik_eylem_iste', govde: { p_arac: 'tarz_duraklat', p_girdi: { hesap: '@recla.app', tarz: 'Neon gece', duraklat: true } } })
  assert.equal(dur.disabled, false)
  const sonuc = kutu.bul(x => x.className === 'ik-sonuc')[0]
  assert.match(sonuc.textContent, /"Neon gece" duraklatıldı/); assert.equal(sonuc.getAttribute('data-renk'), 'iyi')
  assert.equal(t.yuklemeler.length, 1)
  ac.tetikle('click'); await bekle(); await bekle()
  assert.deepEqual(t.istekler[1].govde, { p_arac: 'tarz_duraklat', p_girdi: { hesap: '@recla.app', tarz: 'Sabah kahvesi', duraklat: false } })
  assert.match(sonuc.textContent, /yeniden açık/)
  // yeniden çizilen bölüm son sonucu korur
  const yeni = t.tarzBolumu('@recla.app', SAHTE, 0)
  assert.match(yeni.bul(x => x.className === 'ik-sonuc')[0].textContent, /yeniden açık/)
})

test('Tarz ekle: ad ve not tarz_ekle ile gider; boş not gönderilmez; kısa ve aynı ad ekranda durur; köprü reddederse yazar', async () => {
  const t = tarzKur()
  const kutu = t.tarzBolumu('@recla.app', SAHTE, 0)
  const ad = kutu.bul(x => x.id === 'ik-tarz-ad-0')[0], not = kutu.bul(x => x.id === 'ik-tarz-not-0')[0]
  const form = kutu.bul(x => x.etiket === 'form')[0], sonuc = kutu.bul(x => x.className === 'ik-sonuc')[0]
  ad.value = 'a'; form.tetikle('submit')
  assert.equal(t.istekler.length, 0); assert.match(sonuc.textContent, /2 ile 40 harf/); assert.equal(sonuc.getAttribute('data-renk'), 'kotu')
  ad.value = 'NEON GECE'; form.tetikle('submit')
  assert.equal(t.istekler.length, 0); assert.match(sonuc.textContent, /zaten var/)
  ad.value = '  Gün batımı '; not.value = ' Sıcak ışık, yavaş kamera '; form.tetikle('submit')
  await bekle(); await bekle()
  assert.deepEqual(t.istekler[0].govde, { p_arac: 'tarz_ekle', p_girdi: { hesap: '@recla.app', ad: 'Gün batımı', not: 'Sıcak ışık, yavaş kamera' } })
  assert.equal(ad.value, ''); assert.equal(not.value, '')
  assert.match(sonuc.textContent, /"Gün batımı" tarzı eklendi/)
  assert.deepEqual(t.tarzGirdisi('@x', 'Notsuz', '   ', []), { girdi: { hesap: '@x', ad: 'Notsuz' } })
  assert.match(t.tarzGirdisi('@x', 'Uzun not', 'n'.repeat(1001), []).hata, /1000/)
  const r = tarzKur({ eylemSonucu: 'failed' })
  const k2 = r.tarzBolumu('@recla.app', SAHTE, 0)
  k2.bul(x => x.id === 'ik-tarz-ad-0')[0].value = 'Yeni tarz'
  k2.bul(x => x.etiket === 'form')[0].tetikle('submit'); await bekle(); await bekle()
  const s2 = k2.bul(x => x.className === 'ik-sonuc')[0]
  assert.match(s2.textContent, /^Olmadı: köprü: tarz yok/); assert.equal(k2.bul(x => x.id === 'ik-tarz-ad-0')[0].value, 'Yeni tarz')
  assert.equal(r.yuklemeler.length, 0)
})

test('375 px: yeni bölümde sabit genişlik yok; alanlar daralır, uzun ad ve not sarılır', () => {
  const css = sayfa.slice(sayfa.indexOf('.ik-hesap{'), sayfa.indexOf('[hidden]{'))
  assert.ok(css.length > 0)
  assert.ok(!/(?:^|[;{])(?:min-)?width:\s*\d{3,}px/.test(css), 'sabit genişlik')
  for (const s of ['.ik-hesap{', '.ik-hesap-ust>div{min-width:0}', '.ik-tarz{', '.ik-tarz-ic{', '.ik-tarz-form{']) assert.ok(css.includes(s), s)
  assert.match(css, /\.ik-alan textarea\{width:100%/)
  assert.match(sayfa, /\.ik-satir-ad\{[^}]*overflow-wrap:anywhere/)
  assert.match(sayfa, /\.ik-satir-alt\{[^}]*overflow-wrap:anywhere/)
})

test('tarz araçları ekrandan istenebilir (işçi ve göç listesi)', () => {
  for (const a of ['tarz_ekle', 'tarz_duraklat', 'yuklenen_ekle']) {
    assert.match(isci.slice(isci.indexOf('export const EYLEM_IZIN'), isci.indexOf('])', isci.indexOf('export const EYLEM_IZIN'))), new RegExp(`'${a}'`))
    assert.match(goc, new RegExp(`'${a}'`))
  }
})

test('Tarz formuna yazılırken liste donmaz: başka hesabın duraklatma sonucu çizilir, yazılan ve form yerinde kalır; hesap kalkınca yazı korunur', () => {
  const d = { createElement: t => new Oge(t), activeElement: null }
  const el = (t, c, m) => { const e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e }
  const liste = new Oge('ul')
  const k = new Function('d', 'el', 'rpc', 'isBekle', 'yukle', 'duzHata', '$', 'goster', 'yerAd', 'sonucYaz',
    `${kes('var TARZ_SONUC', "/* Higgsfield'da sınırsız")}; return { cizHesaplar: cizHesaplar };`)(
    d, el, () => new Promise(() => {}), () => {}, () => {}, String, () => liste, () => {}, String, () => {})
  const hes = [{ ad: '@a', h: { platformlar: ['instagram'] } }, { ad: '@b', h: { platformlar: ['instagram'] } }]
  const veri = acik => ({ tarzlar: { '@b': [{ ad: 'Sabah', duraklatildi: acik ? null : '2026-11-19T09:00:00Z' }] } })
  k.cizHesaplar(hes, veri(true))
  const adA = liste.bul(x => x.id === 'ik-tarz-ad-0')[0]
  adA.value = 'Akşam'; adA.tetikle('input'); d.activeElement = adA
  const bSatir = () => liste.cocuklar[1].bul(x => x.className === 'ik-satir')[0]
  assert.match(bSatir().metin(), /Sabah \| Açık \| Duraklat/)
  k.cizHesaplar(hes, veri(false)) // B'de duraklatma başarılı, ekran yenilendi
  assert.match(bSatir().metin(), /Sabah \| Duraklatıldı \| Aç/)
  assert.equal(liste.bul(x => x.id === 'ik-tarz-ad-0')[0], adA, 'yazılan form yeniden yaratıldı (imleç ve klavye kapanır)')
  assert.equal(adA.value, 'Akşam')
  assert.equal(liste.cocuklar[1].bul(x => x.etiket === 'summary')[0].textContent, 'Tarz · 0 açık, 1 duraklatılmış')
  // B kaldırıldı: liste baştan çizilir, A'ya yazılan korunur
  d.activeElement = null
  k.cizHesaplar(hes.slice(0, 1), veri(false))
  assert.equal(liste.cocuklar.length, 1)
  assert.equal(liste.bul(x => x.id === 'ik-tarz-ad-0')[0].value, 'Akşam')
})

// Sonuç kaydı (#492) ve talimat kaydı (#493) motorlarının probot sınamaları. Ağ yok; sahte `getir` ve `varMi` verilir.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as SK from '../tools/paylasim/sonuc-kaydi.mjs'
import * as TK from '../tools/paylasim/talimat-kaydi.mjs'

const CIKTI = 'https://d8j0ntlcm91z4.cloudfront.net/u/hf_20261119_150934_a0d40cde-0627-4718-8c8a-7899364dea62.mp4'
const tamSatir = (ek = {}) => ({
  deneme: 6, zaman: '2026-11-19T15:26:03Z', hat: 'icerik', kaynak: 'https://www.instagram.com/reel/Deg3TOvshJd', karakter: 'kunduz',
  karakter_surum: 'v1', model: 'kling3_0_motion_control', is_kimligi: 'hf_20261119_150934_a0d40cde-0627-4718-8c8a-7899364dea62',
  kredi: 29, cikti: CIKTI, kalite: 'duzeltilmeli', kusurlar: [{ motor: 'GY', kimlik: 'GY-3', kareler: [5, 17] }], kalici_yol: '/kalici/k6.mp4', ...ek,
})

test('SK · eski satır normallenir: zaman, hat, iş kimliği, tam kaynak adresi; serbest hüküm kaliteye çevrilmez', () => {
  const { satirlar } = SK.yorumlardanTopla([{ created_at: '2026-11-19T12:40:27Z', html_url: 'https://github.com/x/y/issues/445#c1',
    body: 'baslik\n```jsonl\n{"deneme":4,"kaynak":"instagram.com/reel/Deg3TOvshJd","kredi":27,"cikti":"' + CIKTI + '","hukum":"calisti"}\n```' }])
  const s = SK.normalle(satirlar[0])
  assert.equal(s.zaman, '2026-11-19T12:40:27Z')
  assert.equal(s.hat, 'icerik')
  assert.equal(s.kaynak, 'https://www.instagram.com/reel/Deg3TOvshJd')
  assert.match(s.is_kimligi, /^hf_20261119_150934_/)
  assert.equal(s.kalite, undefined)
  assert.equal(s.hukum_eski, 'calisti')
})

test('SK-9 · tam satır geçer, eksik alan yakalanır', () => {
  assert.equal(SK.semaDogrula([tamSatir()]).gecti, true)
  const r = SK.semaDogrula([tamSatir({ karakter_surum: undefined, kalite: 'calisti' })])
  assert.equal(r.gecti, false)
  assert.deepEqual(r.ayrinti[0].eksik, ['karakter_surum'])
  assert.deepEqual(r.ayrinti[0].yanlis, ['kalite'])
})

test('SK-1 · aynı çıktıya iki hüküm ve «calisti» yakalanır', () => {
  const r = SK.hukumCelisik([tamSatir(), tamSatir({ kalite: 'paylasilamaz' }), { deneme: 4, cikti: 'x', hukum_eski: 'calisti' }])
  assert.equal(r.gecti, false)
  assert.ok(r.ayrinti.some(a => a.sorun === 'aynı çıktıya birden çok hüküm'))
  assert.ok(r.ayrinti.some(a => /calisti/.test(a.sorun)))
})

test('SK-4 · iş listesi yoksa ölçülmedi; kayda girmemiş iş yakalanır', () => {
  assert.equal(SK.krediMutabakati([tamSatir()]).gecti, null)
  const r = SK.krediMutabakati([tamSatir()], [{ id: 'a0d40cde-0627-4718-8c8a-7899364dea62' }, { id: 'c58a26dd-0000-0000-0000-000000000000' }])
  assert.equal(r.gecti, false)
  assert.deepEqual(r.ayrinti[0].kayda_girmemis_isler, ['c58a26dd-0000-0000-0000-000000000000'])
})

test('SK-6 · kalıcı yol yoksa ya da adres 200 değilse kalır', async () => {
  assert.equal((await SK.baglantiCanli([tamSatir()], { getir: async () => ({ status: 200 }) })).gecti, true)
  assert.equal((await SK.baglantiCanli([tamSatir()], { getir: async () => ({ status: 403 }) })).gecti, false)
  assert.equal((await SK.baglantiCanli([tamSatir({ kalici_yol: undefined })])).gecti, false)
})

test('SK-8 · deney tek değişken: iki alan değişirse kalır', () => {
  const a = tamSatir({ deneme: 1 }); const b = tamSatir({ deneme: 2, karakter_surum: 'v2', deney: { onceki: 1, degisken: 'karakter_surum' } })
  assert.equal(SK.deneyTekDegisken([a, b]).gecti, true)
  const c = tamSatir({ deneme: 3, karakter_surum: 'v2', model: 'genjutsu', deney: { onceki: 1 } })
  assert.equal(SK.deneyTekDegisken([a, c]).gecti, false)
})

test('SK-10 · makine satırı olmayan denetim yorumu yakalanır', () => {
  const r = SK.yorumSatirEslesmesi([{ html_url: 'u1', body: 'deneme 4 KALİTE: PAYLAŞILAMAZ' }, { html_url: 'u2', body: 'deneme 6 DÜZELTİLMELİ\n```jsonl\n{}\n```' }])
  assert.deepEqual(r.ayrinti.map(a => a.adres), ['u1'])
})

test('SK-10 · sonradan yazılan satır denetim yorumunu anıyorsa karşılanmış sayılır', () => {
  const r = SK.yorumSatirEslesmesi([{ html_url: 'u1', body: 'deneme 4 KALİTE: PAYLAŞILAMAZ' },
    { html_url: 'u3', body: 'düzeltme\n```jsonl\n{"deneme":4,"kaynak_denetim":"u1"}\n```' }])
  assert.equal(r.gecti, true)
})

test('SK-11 · bakiye düşüşü kayıtla kapanmazsa farkı ve hat dağılımını verir', () => {
  const ok = [{ zaman: '2026-11-19T10:00:00Z', bakiye: 100 }, { zaman: '2026-11-19T12:00:00Z', bakiye: 60 }]
  const s = [tamSatir({ zaman: '2026-11-19T10:30:00Z', kredi: 30 }), tamSatir({ zaman: '2026-11-19T11:00:00Z', kredi: 10, hat: 'recla-nehri' })]
  assert.equal(SK.bakiyeMutabakati(s, ok).gecti, true)
  const r = SK.bakiyeMutabakati([tamSatir({ zaman: '2026-11-19T10:30:00Z', kredi: 45 })], ok)
  assert.equal(r.gecti, false)
  assert.equal(r.ayrinti[0].fark, 5)
  assert.equal(SK.bakiyeMutabakati(s).gecti, null)
})

const tarif = (ek = {}) => {
  const t = {
    surum: 'v1', sahip: 'isletme-1', makine: 'karakter_olusturma', aktif: true, zaman: '2026-11-19T15:20:33Z', ebeveyn: null,
    adimlar: [{ sira: 1, tur: 'soz', kim: 'the_reader', zaman: '2026-11-19T15:09:00Z', birebir: 'should have an extreme detail', istem_ogeleri: ['Extreme-detail'] }],
    istem: 'Extreme-detail photorealistic 4K portrait of a real beaver with an engraved titanium tooth',
    model: { istenen: 'nano_banana_pro', bildirilen: 'nano_banana_pro' }, parametreler: { aspect_ratio: '9:16', resolution: '4k', seed: 42 },
    cikti: { kalici_yol: '/kalici/v1.png', sha256: 'ab' }, ...ek,
  }
  t.tarif_kimligi = TK.tarifKimligi(t)
  return t
}
const varMi = () => true

test('TK · tam tarif bütün probotlardan geçer; varsayılan aktif', () => {
  const r = TK.denetle(tarif(), undefined, { varMi })
  assert.deepEqual(r.ozet, { gecti: 9, kaldi: 0, olculmedi: 0 })
  assert.equal(TK.VARSAYILAN_AKTIF, true)
})

test('TK-2/TK-3 · istemde karşılığı olmayan söz ve sahipsiz söz yakalanır', () => {
  const t = tarif({ adimlar: [{ tur: 'soz', kim: 'biri', birebir: 'muhtesem yap', istem_ogeleri: ['olmayan öğe'] }] })
  assert.equal(TK.sozBagi(t).gecti, false)
  assert.equal(TK.sozSahibi(t).gecti, false)
})

test('TK-4 · geçici klasördeki dosya kalıcı sayılmaz', () => {
  assert.equal(TK.dosyaKaliciligi(tarif({ cikti: { kalici_yol: '/private/tmp/x.png', sha256: 'ab' } }), { varMi }).gecti, false)
})

test('TK-5/TK-7 · tohumsuz tarif ve model sapması yakalanır', () => {
  assert.equal(TK.yenidenUretilebilir(tarif({ parametreler: { seed: null } })).gecti, false)
  const refli = tarif({ parametreler: { seed: null }, tohum_destegi: { var: false, kaynak: 'models_get' }, kimlik_referansi: { kalici_yol: '/k/v1.png', sha256: 'ab' } })
  assert.equal(TK.yenidenUretilebilir(refli, { varMi }).gecti, true)
  assert.equal(TK.yenidenUretilebilir(tarif({ parametreler: { seed: null }, tohum_destegi: { var: false } }), { varMi }).gecti, false)
  assert.equal(TK.modelSapmasi(tarif({ model: { istenen: 'nano_banana_pro', bildirilen: 'nano_banana_2' } })).gecti, false)
})

test('TK-6/TK-8 · zincir ve kiracı: başka işletmenin ebeveyni reddedilir', () => {
  const kok = tarif()
  const cocuk = tarif({ surum: 'v2', ebeveyn: kok.tarif_kimligi })
  assert.equal(TK.zincir(cocuk, [kok, cocuk]).gecti, true)
  const yabanci = tarif({ surum: 'v2', ebeveyn: kok.tarif_kimligi, sahip: 'isletme-2' })
  assert.equal(TK.kiraci(yabanci, [kok, yabanci]).gecti, false)
})

test('TK-9 · tarif sonradan değişirse kimlik tutmaz', () => {
  const t = tarif(); t.istem += ' değişti'
  assert.equal(TK.kimlikButunlugu(t).gecti, false)
})

test('TK · yeniden üretim komutu tohumsuz tarifte seed bayrağı koymaz, istemi tek tırnakla korur', () => {
  const k = TK.yenidenUretimKomutu(tarif({ istem: "beaver's titanium tooth portrait, extreme detail", parametreler: { aspect_ratio: '9:16', seed: null } }))
  assert.match(k, /^higgsfield generate create nano_banana_pro --aspect-ratio '9:16' --prompt 'beaver'\\''s titanium/)
  assert.doesNotMatch(k, /--seed/)
})

// ---- eylem günlüğü (#497) ----
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as EG from '../tools/paylasim/eylem-gunlugu.mjs'

test('EG · zincir sağlam; araya ekleme, silme ve değişiklik yakalanır; jeton maskelenir', () => {
  const yol = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'eg-')), 'g.jsonl')
  EG.ekle(yol, { katman: 'arac', ad: 'izle.mjs', eylem: 'reel al', kayit: '#435' })
  const s2 = EG.ekle(yol, { katman: 'motor', ad: 'sonuc-kaydi', eylem: 'denetle', girdi: 'token=ghp_abcdefghijklmnopqrstuvwxyz0123' })
  EG.ekle(yol, { katman: 'probot', ad: 'SK-11', eylem: 'bakiye mutabakatı', sonuc: 'basarili' })
  assert.doesNotMatch(s2.girdi, /ghp_abcdef/)
  let s = EG.satirlariOku(yol)
  assert.equal(EG.dogrula(s).gecti, true)
  const degisik = s.map(x => ({ ...x })); degisik[1].eylem = 'başka'
  assert.equal(EG.dogrula(degisik).gecti, false)
  assert.equal(EG.dogrula([s[0], s[2]]).gecti, false)
  assert.throws(() => EG.ekle(yol, { katman: 'yok', ad: 'x', eylem: 'y' }))
})

// ---- makine yapısı ve yerleşik motorlar (#510-#513) ----
import * as MK from '../tools/paylasim/makine.mjs'

const v = (deneme, zaman, kalite, kred, kusurlar = [], ek = {}) => ({ deneme, zaman, kalite, kredi: kred, kalip: 'milyoner_telefon', model: 'kling', mod: 'std', kusurlar, ...ek })
const k = (kimlik, motor = 'GY') => ({ motor, kimlik, kareler: [] })

test('MK · kendini geliştirme: tekrar eden en pahalı kusuru defterdeki çözümle önerir', () => {
  const defter = MK.defterOku('| # | Sorun | Çözüm | Durum |\n|---|---|---|---|\n| GY-3 | pati insan eli | kısa tombul pati | görüldü |')
  const r = MK.kendiniGelistirme([v(4, '2026-11-19T11:00:00Z', 'paylasilamaz', 25, [k('GY-3'), k('HZ-2', 'HZ')]), v(5, '2026-11-19T14:00:00Z', 'paylasilamaz', 25, [k('GY-3')]), v(6, '2026-11-19T15:00:00Z', 'duzeltilmeli', 29, [k('GY-3')])], { defter })
  assert.equal(r.oneriler[0].kimlik, 'GY-3')
  assert.equal(r.oneriler[0].tekrar, 3)
  assert.equal(r.oneriler[0].kredi_kaybi, 79)
  assert.equal(r.oneriler[0].oneri, 'kısa tombul pati')
  assert.equal(r.oneriler[0].suruyor, true)
  assert.deepEqual(r.defterde_olmayan_kusur, ['HZ-2'])
})

test('MK · fiyat/performans: paylaşılabilir yoksa israf oranını verir; kip ortalaması', () => {
  const r = MK.fiyatPerformans([v(1, 'z', 'paylasilamaz', 30), v(2, 'z', 'uretilmedi', 0), v(3, 'z', 'duzeltilmeli', 20)])
  assert.equal(r.kredi_basina_paylasilabilir, null)
  assert.equal(r.israf_kredi, 30)
  assert.equal(r.israf_orani, 0.6)
  assert.equal(r.kipler[0].ortalama_kredi, 25)
  assert.equal(MK.fiyatPerformans([v(1, 'z', 'paylasilabilir', 30), v(2, 'z', 'paylasilamaz', 30)]).kredi_basina_paylasilabilir, 60)
})

test('MK · etkililik: ilk geçen deneme sırası ve viral eşiği', () => {
  const ss = [v(1, '2026-11-19T10:00:00Z', 'paylasilamaz', 1), v(2, '2026-11-19T11:00:00Z', 'paylasilabilir', 1, [], { paylasim: { platform: 'instagram' }, olcum: [{ izlenme: 150000 }] })]
  const r = MK.etkililik(ss, { viralEsigi: 100000 })
  assert.equal(r.kaliplar.milyoner_telefon.ilk_gecen, 2)
  assert.equal(r.paylasilabilir_orani, 0.5)
  assert.equal(r.viral_mi, true)
  assert.equal(MK.etkililik(ss).viral_mi, null)
})

test('MK · etkililik: viral kuralı #750 (ortalama × 10) ve paraya bağlı başarı', () => {
  const p = (n, iz, ek = {}) => v(n, `2026-11-19T1${n}:00:00Z`, 'paylasilabilir', 1, [], { paylasim: { platform: 'instagram' }, olcum: [{ izlenme: iz }], ...ek })
  const ss = [p(1, 100), p(2, 100), p(3, 100), p(4, 10000)]
  const r = MK.etkililik(ss)
  assert.equal(r.ortalama_izlenme, 2575)
  assert.equal(r.viral_esigi, 25750)
  assert.equal(r.viral_mi, true)
  assert.equal(r.basari_mi, false)
  // p4: öteki üçün ortalaması 100 → eşik 1000; 10000 ≥ 1000 → viral (kendi izlenmesi ortalamaya katılmaz)
  assert.equal(r.viral_sayisi, 1)
  const r2 = MK.etkililik([p(1, 100), p(2, 100), p(3, 100), p(4, 100), p(5, 100), p(6, 100), p(7, 100), p(8, 100), p(9, 100000, { para_bagli: true })])
  assert.equal(r2.viral_sayisi, 1)
  assert.equal(r2.basari_sayisi, 1)
  assert.equal(r2.basari_mi, true)
  const r3 = MK.etkililik([p(1, 100), p(2, 100), p(3, 100), p(4, 100), p(5, 100), p(6, 100), p(7, 100), p(8, 100), p(9, 100000)])
  assert.equal(r3.viral_mi, true)
  assert.equal(r3.basari_mi, false)
  assert.match(MK.etkililik([p(1, 50)]).hukum, /ölçüm yok/)
})

test('MK · koşu üç yerleşik motoru birlikte çalıştırır ve günlüğe üç satır yazar', async () => {
  const yol = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mk-')), 'g.jsonl')
  const r = await MK.kos('viral_video', [v(1, '2026-11-19T10:00:00Z', 'paylasilamaz', 10, [k('GY-3')])], { gunluk: yol })
  assert.deepEqual(Object.keys(r.yerlesik), MK.YERLESIK)
  assert.equal(EG.satirlariOku(yol).length, 3)
  assert.equal(EG.dogrula(EG.satirlariOku(yol)).gecti, true)
})

test('MK · makine hat başınadır: öteki hattın satırı sayılmaz', async () => {
  const ss = [{ ...v(1, '2026-11-19T10:00:00Z', 'parca', 2), tur: 'gorsel', hat: 'icerik' }, { ...v(2, '2026-11-19T10:00:00Z', 'parca', 2), tur: 'gorsel', hat: 'recla-nehri' }]
  assert.equal((await MK.kos('karakter', ss)).satir, 1)
  assert.equal((await MK.kos('karakter', ss, { hat: 'recla-nehri' })).satir, 1)
})

test('MK · başka hat kendi makinesini dosyaya yazmadan ekler; eksik tanım reddedilir', async () => {
  MK.makineEkle('olcum_deneme', { kayit: '#515', ad: 'Ölçüm Makinesi', sec: s => s.kalip === 'olcum', motorlar: ['haritalar'] })
  const r = await MK.kos('olcum_deneme', [{ ...v(1, '2026-11-19T10:00:00Z', 'paylasilabilir', 0), kalip: 'olcum', hat: 'final-liste-21' }], { hat: 'final-liste-21' })
  assert.equal(r.satir, 1)
  assert.deepEqual(Object.keys(r.yerlesik), MK.YERLESIK)
  assert.throws(() => MK.makineEkle('olcum_deneme', {}))
  assert.throws(() => MK.makineEkle('eksik', { ad: 'x' }))
})

test('EG · Google anahtar ve OAuth jeton biçimleri gizlenir (#515)', () => {
  const m = EG.maskele('k=AIzaSyA1234567890abcdefghijklmnopqrstu t=ya29.a0AfH6SMBxxxxxxxxxxxxxxxxxxxxx r=1//0gxxxxxxxxxxxxxxxxxxxxxxx')
  assert.doesNotMatch(m, /AIzaSyA1234|ya29\.a0AfH|1\/\/0gxxxx/)
})

test('SK · ölçüm satırı şemadan geçer (#515)', () => {
  const s = tamSatir({ kalite: 'gecerli', site: 'recla.app', sorgu: 'en iyi yapay zekâ otomasyonu', olcum_degeri: 3, birim: 'sıra', api: 'gemini' })
  assert.equal(SK.semaDogrula([s]).gecti, true)
  assert.equal(SK.semaDogrula([tamSatir({ kalite: 'belki' })]).gecti, false)
})

test('SK · ölçülemeyen kredi null olabilir (gerekçeyle); yerel satır adres istemez; ortak "yerel" kimliği çelişki sayılmaz', () => {
  const a = tamSatir({ kredi: null, kredi_kaynak: 'ölçülemedi: bakiye okuması yok' })
  assert.equal(SK.semaDogrula([a]).gecti, true)
  assert.equal(SK.semaDogrula([tamSatir({ kredi: null })]).gecti, false)
  const y1 = tamSatir({ deneme: 'y1', is_kimligi: 'yerel', model: 'yerel:yamult', cikti: undefined, kalici_yol: '/k/y1.png', sha256: 'ab', kalite: 'paylasilabilir' })
  const y2 = { ...y1, deneme: 'y2', kalite: 'paylasilamaz', kalici_yol: '/k/y2.png' }
  assert.equal(SK.semaDogrula([y1, y2]).gecti, true)
  assert.equal(SK.hukumCelisik([y1, y2]).gecti, true)
})

// ---- öğrenme deposu (#537) ----
import * as OD from '../tools/paylasim/ogrenme-deposu.mjs'

test('OD · depo ham kayıtlardan kurulur, kayıpsız; özellik görünümü hedefi verir; tarif bağlanır; sözlük her tabloyu anlatır', () => {
  const kl = fs.mkdtempSync(path.join(os.tmpdir(), 'od-'))
  const sonuc = path.join(kl, 's.jsonl')
  fs.writeFileSync(sonuc, [
    tamSatir({ deneme: 1, kalite: 'paylasilamaz', cozunurluk: '720x1280', kusurlar: [{ motor: 'GY', kimlik: 'GY-3', kareler: [1, 2] }, { motor: 'HZ', kimlik: 'HZ-5', kareler: [] }] }),
    tamSatir({ deneme: 2, kalite: 'paylasilabilir', cozunurluk: '1080x1920', kusurlar: [], is_kimligi: 'hf_20261119_152033_3d04f22d-7096-4a00-8c8a-7043c303107a' }),
    tamSatir({ deneme: 3, kalite: 'parca', kredi: null, kredi_kaynak: 'ölçülemedi', kusurlar: [] }),
  ].map(s => JSON.stringify(s)).join('\n') + '\n')
  const tarifYol = path.join(kl, 't.json'); const t = tarif({ cikti: { is_kimligi: 'hf_3d04f22d-7096-4a00-8c8a-7043c303107a', kalici_yol: '/k', sha256: 'ab' } }); fs.writeFileSync(tarifYol, JSON.stringify(t))
  const db = OD.kur(path.join(kl, 'd.sqlite'), { sonuc: [sonuc], tarif: [tarifYol] })
  const r = OD.denetle(db)
  assert.equal(r.gecti, true)
  assert.equal(r.ayrinti.kusur, 2)
  assert.equal(r.ayrinti.tarife_bagli_uretim, 1)
  const oz = db.prepare('SELECT id, hedef, kusur_gy, hedef_cozunurluk, kredi FROM ozellik ORDER BY id').all()
  assert.deepEqual(oz.map(x => [x.hedef, x.kusur_gy, x.hedef_cozunurluk]), [[0, 1, 0], [1, 0, 1], [null, 0, null]])
  assert.equal(oz[2].kredi, null)
  assert.equal(JSON.parse(db.prepare('SELECT ham FROM uretim WHERE id = ?').get('icerik#1').ham).deneme, 1)
  const md = OD.sozluk(); for (const ad of Object.keys(OD.TABLOLAR)) assert.match(md, new RegExp('## ' + ad))
  OD.csvDisari(db, path.join(kl, 'csv')); assert.ok(fs.existsSync(path.join(kl, 'csv', 'ozellik.csv')))
})

test('SK · ölçüm makinesi satırı video alanları olmadan geçer; geçerli hükümde değer zorunlu (#515)', async () => {
  const o = { deneme: 'o1', zaman: '2026-11-19T20:00:00Z', hat: 'final-liste-21', makine: 'olcum', kaynak: 'https://recla.app', model: 'claude', kredi: null, kredi_kaynak: 'ölçülemedi', kalite: 'gecerli', kusurlar: [], site: 'recla.app', sorgu: 'q', api: 'claude', olcum_degeri: 0, birim: 'anılma' }
  assert.equal(SK.semaDogrula([o]).gecti, true)
  assert.equal(SK.semaDogrula([{ ...o, olcum_degeri: undefined }]).gecti, false)
  assert.equal(SK.semaDogrula([{ ...o, kalite: 'gecersiz', olcum_degeri: undefined, http: 403 }]).gecti, true)
  assert.equal((await SK.baglantiCanli([o])).gecti, true)
})

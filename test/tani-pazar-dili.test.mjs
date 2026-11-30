// Final Liste iş 17: Google yorumları (gerçek yorum, olduğu gibi; türetme yok). api/_tani-yerel.js yorum adımı. Ağ yok.
//   node --test test/tani-pazar-dili.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { yerelKos, yorumSade, googleBaglanti, googleResim, MASKE_YORUM } = require('../api/_tani-yerel.js');
const { kayitliAlan } = require('../api/_tani-kalkan.js');

const SIR = 'SIR-DEGER-places-0123456789abcdef';
const YAZAR_BAG = 'https://www.google.com/maps/contrib/1234567890/reviews';
const YORUM_BAG = 'https://www.google.com/maps/reviews/data=!4m6';
const Y = (o = {}) => ({ rating: 5, text: { text: 'Çok güzel bir yer', languageCode: 'tr' }, originalText: { text: 'Çok güzel bir yer', languageCode: 'tr' }, publishTime: '2026-09-01T10:00:00Z',
  authorAttribution: { displayName: 'Ayşe Y.', uri: YAZAR_BAG, photoUri: 'https://lh3.googleusercontent.com/a/ayse=s64' }, googleMapsUri: YORUM_BAG, ...o });

test('söz yok: öbek çıkarma modülü kalktı', () => { assert.equal(existsSync(new URL('../api/_tani-pazar-dili.js', import.meta.url)), false); });

test('yorumSade: türkçe özgün metin olduğu gibi, yazar ve bağlantılar, yıldız, tarih', () => {
  const y = yorumSade(Y(), 'https://maps.google.com/?cid=1');
  assert.equal(y.metin, 'Çok güzel bir yer'); assert.equal(y.cevrildi, false); assert.equal(y.kisaltildi, false);
  assert.equal(y.puan, 5); assert.equal(y.tarih, '2026-09-01T10:00:00.000Z'); assert.equal(y.yazar, 'Ayşe Y.'); assert.equal(y.yazar_uri, YAZAR_BAG); assert.equal(y.yazar_foto, 'https://lh3.googleusercontent.com/a/ayse=s64'); assert.equal(y.harita, YORUM_BAG);
});
test('yorumSade: yabancı dilden Google çevirisi «çevrildi» sayılır, çeviri metni kullanılır; özgün tr ise özgün', () => {
  const c = yorumSade(Y({ text: { text: 'Harika yemek', languageCode: 'tr' }, originalText: { text: 'Great food', languageCode: 'en' } }));
  assert.equal(c.metin, 'Harika yemek'); assert.equal(c.cevrildi, true);
  const o = yorumSade(Y({ text: { text: 'Çeviri', languageCode: 'en' }, originalText: { text: 'Özgün metin', languageCode: 'tr' } }));
  assert.equal(o.metin, 'Özgün metin'); assert.equal(o.cevrildi, false);
  assert.equal(yorumSade(Y({ originalText: undefined })).cevrildi, false);
});
test('yorumSade: uzun metin ~300 harfe kırpılır (sözcük ortasında kesilmez), kısaltıldı işareti', () => {
  const uzun = 'lezzetli '.repeat(60);
  const y = yorumSade(Y({ text: { text: uzun, languageCode: 'tr' }, originalText: { text: uzun, languageCode: 'tr' } }));
  assert.equal(y.kisaltildi, true); assert.ok(y.metin.length <= 300 && y.metin.length > 280); assert.ok(y.metin.endsWith('lezzetli'));
});
test('yorumSade: metinsiz yorum elenir; yazar adı yoksa null; hatalı puan null (0 değil)', () => {
  assert.equal(yorumSade(Y({ text: { text: '  ' }, originalText: undefined })), null);
  assert.equal(yorumSade(null), null);
  const y = yorumSade(Y({ rating: 9, authorAttribution: {} }));
  assert.equal(y.puan, null); assert.equal(y.yazar, null); assert.equal(y.yazar_uri, null);
});
test('bağlantı beyaz listesi: https + Google alanı; javascript:, http, yabancı alan, kullanıcı bilgisi reddedilir', () => {
  for (const u of ['https://www.google.com/maps/contrib/1', 'https://maps.google.com/?cid=1', 'https://maps.app.goo.gl/abc']) assert.ok(googleBaglanti(u), u);
  for (const u of ['javascript:alert(1)', 'http://www.google.com/maps', 'https://google.com.evil.com/', 'https://evilgoogle.com/', 'https://user:p@www.google.com/', 'data:text/html,x', '', null, 'bozuk'])
    assert.equal(googleBaglanti(u), null, String(u));
  assert.equal(yorumSade(Y({ googleMapsUri: 'javascript:1', authorAttribution: { displayName: 'A', uri: 'javascript:1' } }), null).harita, null);
});
test('alan maskesi yalnız gösterilecek yorum alanları; avatar (photoUri) resmî şart gereği istenir', () => {
  assert.deepEqual(MASKE_YORUM.split(',').sort(), ['reviews.authorAttribution.displayName', 'reviews.authorAttribution.photoUri', 'reviews.authorAttribution.uri', 'reviews.googleMapsUri', 'reviews.originalText', 'reviews.publishTime', 'reviews.rating', 'reviews.text']);
  assert.ok(/photoUri/.test(MASKE_YORUM));
  assert.ok(googleResim('https://lh3.googleusercontent.com/a/x=s64')); for (const u of ['http://lh3.googleusercontent.com/a', 'https://evil.com/a.png', 'https://googleusercontent.com.evil.com/', 'javascript:1', null]) assert.equal(googleResim(u), null, String(u));
});

const BEN = { id: 'p1', displayName: { text: 'Ornek' }, websiteUri: 'https://ornek.com/', userRatingCount: 10, googleMapsUri: 'https://maps.google.com/?cid=7', primaryTypeDisplayName: { text: 'Lokanta' }, location: { latitude: 41, longitude: 29 } };
let cagri;
function o(yorumlar, { kod = 200 } = {}) {
  cagri = [];
  return { kayitliAlan, kayitAcik: () => true, hakAl: async () => ({ ok: true, veri: true }),
    zamanli: async (url, sec) => {
      cagri.push({ url, sec });
      if (sec.method === 'GET') return kod !== 200 ? new Response(SIR, { status: kod }) : Response.json({ reviews: yorumlar });
      return Response.json({ places: [BEN] });
    } };
}
beforeEach(() => { delete process.env.YEREL_TAVAN; delete process.env.GOOGLE_PLACES_API_KEY; });

test('kapı: anahtar ya da tavan yokken yorum isteği dahil hiçbir istek yok', async () => {
  const x = o([Y()]);
  await yerelKos('ornek.com', {}, Date.now() + 40000, x);
  process.env.YEREL_TAVAN = '5'; await yerelKos('ornek.com', {}, Date.now() + 40000, x);
  delete process.env.YEREL_TAVAN; process.env.GOOGLE_PLACES_API_KEY = SIR; await yerelKos('ornek.com', {}, Date.now() + 40000, x);
  assert.equal(cagri.length, 0);
});
test('teyit olmazsa yorum isteği yok; süre yetmezse yok', async () => {
  process.env.YEREL_TAVAN = '5'; process.env.GOOGLE_PLACES_API_KEY = SIR;
  const x = o([Y()]); const z = x.zamanli; x.zamanli = async (u, s) => (s.method === 'GET' ? z(u, s) : Response.json({ places: [{ ...BEN, websiteUri: 'https://baska.com/' }] }));
  const v = await yerelKos('ornek.com', {}, Date.now() + 40000, x);
  assert.equal(v.teyit, false); assert.equal(cagri.filter(c => c.sec.method === 'GET').length, 0);
});
test('yorum adımı: en çok 3 yorum, yalnız bellek alanında; kayıtta metin, yazar, bağlantı yok; istek sayacına girer; sır yok', async () => {
  process.env.YEREL_TAVAN = '5'; process.env.GOOGLE_PLACES_API_KEY = SIR;
  const dort = [1, 2, 3, 4].map(i => Y({ text: { text: 'Yorum numarası ' + i + ' gizli', languageCode: 'tr' }, originalText: undefined, authorAttribution: { displayName: 'Yazar' + i, uri: YAZAR_BAG + i } }));
  const v = await yerelKos('ornek.com', {}, Date.now() + 40000, o(dort));
  const d = cagri.find(c => c.sec.method === 'GET');
  assert.equal(d.sec.headers['x-goog-fieldmask'], MASKE_YORUM); assert.match(d.url, /places\/p1\?/);
  assert.equal(v.istek, 3); assert.deepEqual(v.yorum, { durum: 'OLCULDU', yorum_sayisi: 4, gosterilen: 3 });
  assert.equal(v._gecici_yorumlar.atif, 'Google yorumlarından'); assert.equal(v._gecici_yorumlar.yorumlar.length, 3);
  assert.equal(v._gecici_yorumlar.yorumlar[0].metin, 'Yorum numarası 1 gizli');
  const { _gecici_yorumlar, _gecici_siteler, _gecici_adlar, ...kayit } = v; const j = JSON.stringify(kayit);
  for (const x of ['gizli', 'Yazar1', 'contrib', 'googleusercontent', 'Yorum numarası', SIR]) assert.ok(!j.includes(x), 'kayda sızdı: ' + x);
});
test('yorum isteği düşerse yalnız durum yazılır (sır ve gövde yok); teyit sürer', async () => {
  process.env.YEREL_TAVAN = '5'; process.env.GOOGLE_PLACES_API_KEY = SIR;
  const v = await yerelKos('ornek.com', {}, Date.now() + 40000, o([], { kod: 403 }));
  assert.equal(v.teyit, true); assert.deepEqual(v.yorum, { durum: 'OLCULEMEDI', neden: 'HTTP 403' }); assert.equal(v._gecici_yorumlar, null);
  assert.ok(!JSON.stringify(v).includes(SIR));
});
test('yorum yok ya da hiçbiri metinli değil: gösterilecek bölüm yok (null), sayı 0 olarak yazılır', async () => {
  process.env.YEREL_TAVAN = '5'; process.env.GOOGLE_PLACES_API_KEY = SIR;
  const v = await yerelKos('ornek.com', {}, Date.now() + 40000, o([]));
  assert.equal(v._gecici_yorumlar, null); assert.deepEqual(v.yorum, { durum: 'OLCULDU', yorum_sayisi: 0, gosterilen: 0 });
});

// api/_tani-yerel.js sınamaları (uzayzihin/recla-bilinc#836 · Final Liste iş 13-14). Ağ yok: zamanli sahte.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { yerelKos, siteEslesir } = require('../api/_tani-yerel.js');
const { kayitliAlan } = require('../api/_tani-kalkan.js');

const SIR = 'SIR-DEGER-places-0123456789abcdef';
const KONUM = { latitude: 41.0, longitude: 29.0 };
const BEN = { id: 'p1', displayName: { text: 'Bekirzade' }, formattedAddress: 'Fatih, İstanbul', websiteUri: 'https://www.bekirzade.com/tr/', rating: 4.6, userRatingCount: 120, primaryTypeDisplayName: { text: 'Lokum dükkanı' }, location: KONUM, businessStatus: 'OPERATIONAL', googleMapsUri: 'https://maps.google.com/?cid=1' };
const BASKA = { id: 'p9', displayName: { text: 'Bekirzade Başka' }, websiteUri: 'https://bekirzade-baska.com/', userRatingCount: 3 };
const R = (n, yorum, location = { latitude: 41.01, longitude: 29.01 }) => ({ id: 'r' + n, displayName: { text: 'Rakip ' + n }, websiteUri: `https://rakip${n}.com/`, rating: 4.1, userRatingCount: yorum, location });
const UZAK = { latitude: 41.2, longitude: 29.0 }; // ≈ 22 km kuzey

let cagri, hak;
function o({ ilk = [BASKA, BEN], rakip = [BEN, R(1, 900), R(2, 50), R(3, 300), R(4, 10)], kod = 200, kayit = true, hakSonuc = { ok: true, veri: true }, yorumlar = [], yorumKod = 200 } = {}) {
  cagri = []; hak = [];
  return {
    kayitliAlan, kayitAcik: () => kayit,
    hakAl: async t => (hak.push(t), hakSonuc),
    zamanli: async (url, sec) => {
      if (sec.method === 'GET') { cagri.push({ url, sec, g: null }); return yorumKod !== 200 ? new Response('{"error":"' + SIR + '"}', { status: yorumKod }) : Response.json({ reviews: yorumlar }); }
      const g = JSON.parse(sec.body); cagri.push({ url, sec, g });
      if (kod !== 200) return new Response('{"error":"' + SIR + '"}', { status: kod });
      return Response.json({ places: cagri.length === 1 ? ilk : rakip });
    },
  };
}
const SON = () => Date.now() + 40000;
const AL = { hizmet: ['lokum'], yer: 'istanbul' };
beforeEach(() => { delete process.env.YEREL_TAVAN; delete process.env.GOOGLE_PLACES_API_KEY; });
const ac = () => { process.env.YEREL_TAVAN = '15'; process.env.GOOGLE_PLACES_API_KEY = SIR; };

test('para kapısı kapalıyken (YEREL_TAVAN yok ya da 0) hiçbir istek yok, hak alınmaz', async () => {
  const x = o();
  assert.equal((await yerelKos('bekirzade.com', AL, SON(), x)).neden, 'para_kapisi');
  process.env.YEREL_TAVAN = '0';
  assert.equal((await yerelKos('bekirzade.com', AL, SON(), x)).durum, 'KAPALI');
  assert.equal(cagri.length + hak.length, 0);
});
test('anahtar yoksa, kayıt kapalıysa ya da günlük tavan dolduysa ücretli istek yok', async () => {
  process.env.YEREL_TAVAN = '15';
  assert.equal((await yerelKos('bekirzade.com', AL, SON(), o())).neden, 'anahtar_yok');
  ac();
  assert.equal((await yerelKos('bekirzade.com', AL, SON(), o({ kayit: false }))).neden, 'kayit_yok');
  assert.equal((await yerelKos('bekirzade.com', AL, SON(), o({ hakSonuc: { ok: true, veri: false } }))).neden, 'gunluk_tavan_doldu');
  assert.equal(cagri.length, 0);
  assert.equal((await yerelKos('bekirzade.com', AL, Date.now() + 1000, o())).neden, 'sure');
});
test('adla bulur, site alanıyla teyit eder, ilk 3 rakibi kendisi hariç sıralar (2 istek, 1 hak); kayıtta Places içeriği yok', async () => {
  ac();
  const v = await yerelKos('bekirzade.com', AL, SON(), o());
  assert.equal(v.durum, 'OLCULDU'); assert.equal(v.teyit, true); assert.equal(v.istek, 3); // adla ara + rakip + yorumlar
  assert.deepEqual(hak, [15]);
  assert.equal(v.yer_id, 'p1');
  assert.deepEqual(v.rakip_idler, ['r1', 'r2', 'r3']); assert.equal(v.rakip_sayisi, 3);
  assert.equal(v.yorumda_onde_rakip, 2); // 900 ve 300 > 120
  const { _gecici_siteler: _s, _gecici_adlar: _a, _gecici_yorumlar: _p, ...kayitDis } = v; // bellek alanları çağıranda ayıklanır
  const j = JSON.stringify(kayitDis);
  for (const icerik of ['Bekirzade', 'Rakip 1', 'Fatih', '4.6', 'maps.google.com']) assert.ok(!j.includes(icerik), 'Places içeriği kayda girmez: ' + icerik);
  assert.equal(cagri[0].g.textQuery, 'bekirzade istanbul');
  assert.equal(cagri[1].g.textQuery, 'Lokum dükkanı');
  assert.deepEqual(cagri[1].g.locationBias.circle.center, KONUM);
  assert.equal(cagri[0].sec.headers['x-goog-api-key'], SIR);
  assert.match(cagri[0].sec.headers['x-goog-fieldmask'], /places\.websiteUri/);
  assert.ok(!JSON.stringify(v).includes(SIR), 'sır sonuca yansımaz');
});
test('sitesi bu alan olmayan kayıt teyit sayılmaz; rakip araması yapılmaz', async () => {
  ac();
  const v = await yerelKos('bekirzade.com', AL, SON(), o({ ilk: [BASKA] }));
  assert.equal(v.teyit, false); assert.equal(v.istek, 1); assert.equal(cagri.length, 1);
  assert.equal(v.aday_sayisi, 1); assert.equal(v.yer_id, null); assert.equal(v.yorumda_onde_rakip, null);
  assert.ok(!JSON.stringify(v).includes('Bekirzade Başka'));
});
test('Places hata verirse gövde (sır yansıması) yazılmaz', async () => {
  ac();
  const v = await yerelKos('bekirzade.com', AL, SON(), o({ kod: 403 }));
  assert.equal(v.durum, 'OLCULEMEDI'); assert.equal(v.neden, 'HTTP 403');
  assert.ok(!JSON.stringify(v).includes(SIR));
});
test('site eşleşmesi: www, yol ve alt alan kayıtlı alana iner; benzer ad eşleşmez', () => {
  assert.equal(siteEslesir('https://www.bekirzade.com/tr', 'bekirzade.com', kayitliAlan), true);
  assert.equal(siteEslesir('https://shop.bekirzade.com/', 'bekirzade.com', kayitliAlan), true);
  assert.equal(siteEslesir('https://bekirzade.com.tr/', 'bekirzade.com', kayitliAlan), false);
  assert.equal(siteEslesir('https://notbekirzade.com/', 'bekirzade.com', kayitliAlan), false);
  assert.equal(siteEslesir(null, 'bekirzade.com', kayitliAlan), false);
  assert.equal(siteEslesir('bozuk', 'bekirzade.com', kayitliAlan), false);
});

test('5 km dışındaki sonuç rakip sayılmaz (locationBias tercihtir, süzgeç kodda)', async () => {
  ac();
  const v = await yerelKos('bekirzade.com', AL, SON(), o({ rakip: [R(1, 900, UZAK), R(2, 50), { ...R(3, 5), location: undefined }] }));
  assert.deepEqual(v.rakip_idler, ['r2']); assert.equal(v.rakip_sayisi, 1); assert.equal(v.yorumda_onde_rakip, 0);
});
test('rakip araması düşerse sayılar null (ölçülmedi), 0 yazılmaz', async () => {
  ac();
  const x = o(); const z = x.zamanli; let n = 0;
  x.zamanli = async (u, sec) => (++n === 2 ? new Response('', { status: 500 }) : z(u, sec));
  const v = await yerelKos('bekirzade.com', AL, SON(), x);
  assert.equal(v.teyit, true); assert.equal(v.rakip_neden, 'HTTP 500'); // 2. istek düştü, yorum isteği yine gider
  assert.equal(v.rakip_sayisi, null); assert.equal(v.yorumda_onde_rakip, null);
});
test('işletmenin yorum sayısı gelmezse yorumda önde rakip null (0 ile ölçülmedi karışmaz); rakip sayısı yine ölçülür', async () => {
  ac();
  const { userRatingCount, ...yorumsuz } = BEN;
  const v = await yerelKos('bekirzade.com', AL, SON(), o({ ilk: [BASKA, yorumsuz], rakip: [yorumsuz, R(1, 900), R(2, 50), R(3, 300)] }));
  assert.equal(v.teyit, true); assert.equal(v.rakip_sayisi, 3); assert.equal(v.yorumda_onde_rakip, null);
});
test('mesafe: haversine (İstanbul ≈ 22 km)', () => {
  const { km } = require('../api/_tani-yerel.js');
  const d = km(KONUM, UZAK); assert.ok(d > 21 && d < 23, String(d));
});

test('rakip site adresleri yalnız _gecici_siteler alanında (bellek; çağıran ayıklar), rakip_idler ve öteki alanlarda adres yok', async () => {
  ac();
  const v = await yerelKos('bekirzade.com', AL, SON(), o());
  assert.deepEqual(v._gecici_siteler, ['https://rakip1.com/', 'https://rakip2.com/', 'https://rakip3.com/']); assert.deepEqual(v._gecici_adlar, ['Rakip 1', 'Rakip 2', 'Rakip 3']);
  const { _gecici_siteler, _gecici_adlar, _gecici_yorumlar, ...kayit } = v;
  assert.ok(!JSON.stringify(kayit).includes('rakip1.com'), 'adres ayıklanınca kayıtta kalmaz');
});

// api/_tani-youtube.js sınamaları (uzayzihin/recla-bilinc#833 · Final Liste iş 18). Ağ yok: zamanli sahte.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { youtubeKos, kanalCikar, izdenKanal, BIRIM_TAVAN, SESSIZ_METIN } = require('../api/_tani-youtube.js');

const SIR = 'SIR-DEGER-yt-0123456789abcdef';
const UC_ID = 'UC' + 'a'.repeat(22);
const SON = () => Date.now() + 40000;
const gunOnce = n => new Date(Date.now() - n * 86400000).toISOString();
const iz = adres => [{ platform: 'youtube', adres }];

let cagri;
// bulunur: kanal öğesi döner mi · alt: kanal öğesi üstüne yazılanlar · yukleme: playlistItems tarihi
function o({ bulunur = true, alt = {}, yukleme = gunOnce(10), kod = 200, bosIlk = 0 } = {}) {
  cagri = [];
  return {
    zamanli: async (url, sec) => {
      cagri.push({ url: String(url), sec });
      if (kod !== 200) return new Response('{"error":"' + SIR + '"}', { status: kod });
      const u = new URL(url);
      if (u.pathname.endsWith('/channels')) {
        if (!bulunur || cagri.length <= bosIlk) return Response.json({ items: [] });
        return Response.json({ items: [{ id: UC_ID, snippet: { title: 'Örnek Kanal', publishedAt: '2019-03-01T00:00:00Z' },
          statistics: { subscriberCount: '1200', videoCount: '40', viewCount: '98000', hiddenSubscriberCount: false, ...alt },
          contentDetails: { relatedPlaylists: { uploads: 'UU' + 'a'.repeat(22) } } }] });
      }
      if (u.pathname.endsWith('/playlistItems')) return Response.json({ items: yukleme ? [{ contentDetails: { videoId: 'x', videoPublishedAt: yukleme } }] : [] });
      throw new Error('beklenmeyen uç ' + url);
    },
  };
}
beforeEach(() => { delete process.env.YOUTUBE_API_KEY; });
const ac = () => { process.env.YOUTUBE_API_KEY = SIR; };

test('kanal çıkarımı: /@handle, /channel/UC…, /c/ad, /user/ad', () => {
  assert.deepEqual(kanalCikar('https://www.youtube.com/@ornek.kanal'), { tur: 'handle', deger: '@ornek.kanal' });
  assert.deepEqual(kanalCikar('https://youtube.com/@ornek/videos'), { tur: 'handle', deger: '@ornek' });
  assert.deepEqual(kanalCikar('https://m.youtube.com/channel/' + UC_ID), { tur: 'id', deger: UC_ID });
  assert.deepEqual(kanalCikar('https://www.youtube.com/c/OrnekAd'), { tur: 'c', deger: 'OrnekAd' });
  assert.deepEqual(kanalCikar('https://www.youtube.com/user/eski-ad'), { tur: 'user', deger: 'eski-ad' });
  assert.deepEqual(kanalCikar({ tutamac: '@ornek' }), { tur: 'handle', deger: '@ornek' });
  assert.deepEqual(kanalCikar({ adres: 'https://www.youtube.com/%40t%C3%BCrk' }), { tur: 'handle', deger: '@türk' });
});
test('karşı örnekler kanal sayılmaz: watch, shorts, playlist, embed, results, başka alan, bozuk kimlik', () => {
  for (const a of ['https://www.youtube.com/watch?v=abc123', 'https://www.youtube.com/shorts/abc123', 'https://www.youtube.com/playlist?list=PL1',
    'https://www.youtube.com/embed/abc', 'https://www.youtube.com/results?search_query=x', 'https://www.youtube.com/', 'https://youtu.be/abc',
    'https://evil.com/@ornek', 'https://notyoutube.com/@ornek', 'https://www.youtube.com/channel/UCkisa', 'https://www.youtube.com/@a b', 'https://www.youtube.com/c/', 'ftp://youtube.com/@x']) {
    assert.equal(kanalCikar(a), null, a);
  }
  assert.equal(izdenKanal([{ platform: 'instagram', adres: 'https://www.youtube.com/@x' }, { platform: 'youtube', adres: 'https://www.youtube.com/watch?v=1' }]), null);
  assert.deepEqual(izdenKanal([{ platform: 'youtube', adres: 'https://www.youtube.com/watch?v=1' }, { platform: 'youtube', adres: 'https://www.youtube.com/@ikinci' }]), { tur: 'handle', deger: '@ikinci' });
  assert.equal(izdenKanal(null), null);
});

test('izde YouTube yoksa YOK; anahtar yokken KAPALI ve istek 0', async () => {
  const x = o(); ac();
  assert.equal((await youtubeKos([], SON(), x)).durum, 'YOK');
  assert.equal((await youtubeKos([{ platform: 'facebook', adres: 'https://facebook.com/x' }], SON(), x)).durum, 'YOK');
  delete process.env.YOUTUBE_API_KEY;
  const k = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), x);
  assert.equal(k.durum, 'KAPALI'); assert.equal(k.neden, 'anahtar_yok');
  assert.equal(cagri.length, 0);
});
test('süre yetmiyorsa istek yok', async () => {
  ac();
  const x = o();
  assert.equal((await youtubeKos(iz('https://www.youtube.com/@ornek'), Date.now() + 500, x)).neden, 'sure');
  assert.equal(cagri.length, 0);
});

test('ölçüm: abone, video, izlenme, ad, oluşturma, son yükleme; 2 istek 2 birim; anahtar yalnız başlıkta', async () => {
  ac();
  const v = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), o());
  assert.equal(v.durum, 'OLCULDU');
  assert.deepEqual([v.kanal.abone, v.kanal.video, v.kanal.izlenme, v.kanal.ad, v.kanal.olusturma], [1200, 40, 98000, 'Örnek Kanal', '2019-03-01T00:00:00Z']);
  assert.ok(v.kanal.son_yukleme);
  assert.equal(v.birim, 2); assert.equal(cagri.length, 2);
  assert.ok(cagri[0].url.includes('forHandle=%40ornek') && cagri[0].url.includes('part=snippet%2Cstatistics%2CcontentDetails'));
  assert.ok(cagri[1].url.includes('maxResults=1'));
  assert.ok(cagri.every(c => !c.url.includes(SIR) && c.sec.headers['x-goog-api-key'] === SIR));
  assert.ok(cagri.every(c => !/search/.test(c.url)));
  assert.deepEqual(v.bulgular, []); // 10 gün önce: sessiz değil
  assert.ok(!JSON.stringify(v).includes(SIR));
});
test('channel kimliği id=, user forUsername= ile sorulur', async () => {
  ac();
  await youtubeKos(iz('https://www.youtube.com/channel/' + UC_ID), SON(), o());
  assert.ok(cagri[0].url.includes('id=' + UC_ID));
  await youtubeKos(iz('https://www.youtube.com/user/eski'), SON(), o());
  assert.ok(cagri[0].url.includes('forUsername=eski'));
});

test('gizli abone: abone "gizli", sessiz bulgu yazılmaz (son yükleme 200 gün önce olsa da)', async () => {
  ac();
  const v = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), o({ alt: { hiddenSubscriberCount: true, subscriberCount: '0' }, yukleme: gunOnce(200) }));
  assert.equal(v.kanal.abone, 'gizli');
  assert.deepEqual(v.bulgular, []);
});
test('90 gün kuralı: 91 gün önceki yükleme bilgi bulgusu verir, 89 gün vermez', async () => {
  ac();
  const eski = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), o({ yukleme: gunOnce(91) }));
  assert.equal(eski.bulgular.length, 1);
  assert.equal(eski.bulgular[0].metin, 'YouTube kanalın 90 günden uzun süredir sessiz'); assert.equal(eski.bulgular[0].metin, SESSIZ_METIN);
  assert.equal(eski.bulgular[0].seviye, 'bilgi');
  assert.deepEqual((await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), o({ yukleme: gunOnce(89) }))).bulgular, []);
  // son yükleme ölçülemediyse bulgu uydurulmaz
  assert.deepEqual((await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), o({ yukleme: null }))).bulgular, []);
});

test('kota: hiçbir yolda 3 birimi aşmaz (/c boş dönse bile), kanal yoksa OLCULDU kanal_bulunamadi', async () => {
  ac();
  assert.equal(BIRIM_TAVAN, 3);
  const v = await youtubeKos(iz('https://www.youtube.com/c/Ornek'), SON(), o({ bosIlk: 1 })); // forHandle boş, forUsername dolu
  assert.equal(v.durum, 'OLCULDU'); assert.ok(v.birim <= 3 && cagri.length <= 3); assert.equal(v.birim, 3);
  const y = await youtubeKos(iz('https://www.youtube.com/c/Yok'), SON(), o({ bulunur: false }));
  assert.equal(y.neden, 'kanal_bulunamadi'); assert.ok(y.birim <= 3 && cagri.length <= 3);
  for (const a of ['https://www.youtube.com/@x', 'https://www.youtube.com/user/x', 'https://www.youtube.com/channel/' + UC_ID]) {
    const r = await youtubeKos(iz(a), SON(), o()); assert.ok(r.birim <= 3 && cagri.length === r.birim);
  }
});

test('hata mesajında anahtar ve adres yok (HTTP 403, ağ hatası, zaman aşımı, büyük gövde)', async () => {
  ac();
  const h = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), o({ kod: 403 }));
  assert.equal(h.durum, 'OLCULEMEDI'); assert.equal(h.neden, 'HTTP 403');
  const sahte = { zamanli: async () => { throw Object.assign(new Error('fetch failed https://x/?key=' + SIR), { name: 'TypeError' }); } };
  const a = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), sahte);
  assert.equal(a.neden, 'ag');
  const z = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), { zamanli: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); } });
  assert.equal(z.neden, 'zaman');
  const buyuk = await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), { zamanli: async () => new Response('{"items":[],"x":"' + 'a'.repeat(210 * 1024) + '"}') });
  assert.equal(buyuk.durum, 'OLCULEMEDI'); assert.equal(buyuk.neden, 'govde');
  for (const r of [h, a, z, buyuk]) { const s = JSON.stringify(r); assert.ok(!s.includes(SIR) && !s.includes('googleapis') && !s.includes('key=')); }
});
test('zaman aşımı 4 sn olarak iletilir', async () => {
  ac(); let ms;
  await youtubeKos(iz('https://www.youtube.com/@ornek'), SON(), { zamanli: async (u, s, m) => { ms = m; return Response.json({ items: [] }); } });
  assert.equal(ms, 4000);
});

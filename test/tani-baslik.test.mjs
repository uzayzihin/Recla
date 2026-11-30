// api/_tani-baslik.js sınamaları (uzayzihin/recla-bilinc#833 · Final Liste iş 10 · kural T0982). Ağ yok: getir sahte (SSRF testinde gerçek getir, ağ öncesi reddedilir).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { baslikKos, sinifla, katla, asamaBul, baslikCikar, rakipAdresleri } = require('../api/_tani-baslik.js');
const KALKAN = require('../api/_tani-kalkan.js');
const TANI = require('../api/tani.js')._ic;

const SON = () => Date.now() + 30000;
const sayfa = (t, h1 = '', d = '') => `<html><head><title>${t}</title>${d ? `<meta name="description" content="${d}">` : ''}</head><body><h1>${h1}</h1></body></html>`;
// siteler: { 'alan.com': html }; robots.txt hepsinde izinli
function o(siteler, cagri = []) {
  return {
    kayitliAlan: KALKAN.kayitliAlan, robotsIzin: TANI.robotsIzin,
    getir: async (adres) => {
      const u = new URL(adres); cagri.push(adres);
      if (u.pathname === '/robots.txt') return { ok: true, kod: 200, tur: 'text/plain', metin: 'User-agent: *\nAllow: /\n', adres };
      const h = siteler[u.hostname];
      return h == null ? { ok: false, neden: 'bağlanılamadı' } : { ok: true, kod: 200, tur: 'text/html', metin: h, adres };
    },
  };
}

test('katla: iki tarafa aynı katlama (İIı ş ğ ç ö ü)', () => {
  assert.equal(katla('İŞLETME ÇÖZÜM Ğ'), 'isletme cozum g');
  assert.equal(katla('EMAIL'), 'email'); assert.equal(katla('Işık'), 'isik');
});

test('sınıflama külliyatı: eşleşmesi gerekenler', () => {
  const abartili = ['İstanbul\'un EN İYİ Kuaförü', 'Türkiye\'nin 1 numarası', 'Sektörün lideri', 'LİDERİMİZ olmaya devam', 'Sonuç GARANTİLİ', '%100 memnuniyet', 'Satışlarını 3x artır',
    '10.000+ mutlu müşteri', '7 günde sonuç', 'Rakipsiz fiyat', 'Yüzde 50 indirim', 'The best burger in town', 'World-class service', 'We guarantee results', 'Bir numaralı seçim', 'En ucuz nakliyat', 'Kusursuz temizlik', 'Türkiye\'nin en büyüğü', 'Semtin en iyisi', 'Bölgenin en büyüğü'];
  for (const m of abartili) assert.equal(sinifla(m), 'abartili', m);
  const mek = ['Patentli yöntemle saç dökülmesi', 'Yapay zekâ destekli muhasebe', 'Yeni nesil diyet sistemi', 'Özel formülümüz', 'Klinik olarak kanıtlanmış yöntem', 'Our proprietary algorithm', 'Otomasyon çözümleri', 'AI-powered scheduling', 'Bilimsel yaklaşım'];
  for (const m of mek) assert.equal(sinifla(m), 'mekanizma', m);
});

test('sınıflama külliyatı: eşleşmemesi gerekenler (düz)', () => {
  const duz = ['Kadıköy Kuaför Salonu', 'Liderlik koçluğu eğitimi', 'Enişte Lokantası', 'En iyice temizlenmiş', '2023 yılında kuruldu', '7/24 destek hattı', '4x4 araç kiralama', '5 katlı bina projesi',
    'Ankara Diş Kliniği', 'Bestseller kitapevi', 'Garanti belgesi sorgulama', 'Klinik Diş Kliniği', 'Diş kliniği', '3 kat bahçeli ev',  'ŞİŞLİ DİŞ HEKİMİ', 'Mahalle fırını', 'C++ eğitimi', 'Systemic aile danışmanlığı', 'Pastane ve kafe', 'Öncülük yok'];
  for (const m of duz) assert.equal(sinifla(m), 'duz', m);
  assert.equal(sinifla(''), null); assert.equal(sinifla('   '), null);
});

test('abartı mekanizmadan önce gelir; asamaBul çoğunluk, eşitlikte ileri aşama, boşta OLCULEMEDI', () => {
  assert.equal(sinifla('En iyi yeni yöntem'), 'abartili');
  assert.equal(asamaBul(['abartili', 'duz', 'abartili']).deger, 2);
  assert.equal(asamaBul(['duz', 'duz', 'mekanizma']).deger, 1);
  assert.equal(asamaBul(['duz', 'mekanizma']).deger, 3);
  assert.deepEqual(asamaBul([null, undefined]), { durum: 'OLCULEMEDI', neden: 'rakip_okunamadi' });
});

test('baslikCikar: title, ilk h1, meta açıklama (öznitelik sırası fark etmez), script içindeki title yok sayılır', () => {
  const b = baslikCikar('<script>var x="<title>sahte</title>"</script><meta content=\'Açıklama &amp; ek\' name=\'description\'><title> Gerçek   Başlık </title><h1>İlk <b>H1</b></h1><h1>ikinci</h1>');
  assert.deepEqual(b, { baslik: 'Gerçek Başlık', h1: 'İlk H1', aciklama: 'Açıklama & ek' });
});

test('baslikKos: uçtan uca, rakip sınıfları ve aşama; yanıtta rakip adı/adresi yok', async () => {
  const siteler = { 'ben.com': sayfa('Ben Kuaför', 'Kuaförünüz'), 'www.rakip-a.com': sayfa('A Kuaför | En iyi saç', ''), 'rakip-b.com': sayfa('B Salon', 'Salonumuz'), 'rakip-c.com': sayfa('C | %50 indirim', '') };
  const v = await baslikKos('https://ben.com/', ['https://www.rakip-a.com/yol?x=1', 'https://rakip-b.com/', 'https://rakip-c.com/', 'https://dorduncu.com/'], SON(), o(siteler));
  assert.equal(v.durum, 'OLCULDU'); assert.equal(v.kaynak_izi, 'T0982'); assert.equal(v.yontem, 'sozcuk_kurali');
  assert.equal(v.isletme.sinif, 'duz'); assert.equal(v.isletme.baslik, 'Ben Kuaför');
  assert.equal(v.rakip_sayisi, 3); assert.equal(v.rakip_okunan, 3);
  assert.deepEqual(v.rakip_siniflari, ['abartili', 'duz', 'abartili']);
  assert.equal(v.pazar_asama.deger, 2);
  const j = JSON.stringify(v);
  for (const sizinti of ['rakip-a', 'rakip-b', 'rakip-c', 'dorduncu', 'A Kuaför', 'B Salon', 'C |']) assert.ok(!j.includes(sizinti), 'sızıntı: ' + sizinti);
});

test('baslikKos: rakip yok → aşama OLCULEMEDI rakip_yok, kendi başlığı yine sınıflanır; kendi alanı rakip sayılmaz', async () => {
  const siteler = { 'ben.com': sayfa('Patentli sistem') };
  let v = await baslikKos('https://ben.com/', [], SON(), o(siteler));
  assert.equal(v.durum, 'OLCULDU'); assert.equal(v.isletme.sinif, 'mekanizma');
  assert.deepEqual(v.pazar_asama, { durum: 'OLCULEMEDI', neden: 'rakip_yok' }); assert.equal(v.rakip_sayisi, 0);
  v = await baslikKos('https://ben.com/', ['https://www.ben.com/baska'], SON(), o(siteler));
  assert.equal(v.rakip_sayisi, 0);
});

test('baslikKos: okunamayan rakip listeye girmez; robots kapalıysa okunmaz; hiçbiri okunmazsa OLCULEMEDI', async () => {
  const cagri = [];
  const ag = o({ 'ben.com': sayfa('Ben') }, cagri);
  const v = await baslikKos('https://ben.com/', ['https://yok-rakip.com/'], SON(), ag);
  assert.equal(v.rakip_sayisi, 1); assert.equal(v.rakip_okunan, 0); assert.deepEqual(v.rakip_siniflari, []);
  assert.deepEqual(v.pazar_asama, { durum: 'OLCULEMEDI', neden: 'rakip_okunamadi' });
  const kapali = { ...o({ 'ben.com': sayfa('Ben') }), getir: async (a) => (new URL(a).pathname === '/robots.txt' ? { ok: true, tur: 'text/plain', metin: 'User-agent: *\nDisallow: /\n' } : { ok: true, tur: 'text/html', metin: sayfa('X') }) };
  const w = await baslikKos('https://ben.com/', [], SON(), kapali);
  assert.equal(w.durum, 'OLCULEMEDI'); assert.equal(w.isletme.okundu, false); assert.equal(w.isletme.neden, 'robots');
});

test('baslikKos: süre bitmişse istek yok', async () => {
  const cagri = [];
  const v = await baslikKos('https://ben.com/', [], Date.now() + 100, o({ 'ben.com': sayfa('Ben') }, cagri));
  assert.equal(v.durum, 'OLCULEMEDI'); assert.equal(v.neden, 'sure'); assert.equal(cagri.length, 0);
});

test('SSRF: gerçek getir ile özel adresler ağa çıkmadan reddedilir', async () => {
  const gercek = { kayitliAlan: KALKAN.kayitliAlan, robotsIzin: TANI.robotsIzin, getir: TANI.getir };
  const v = await baslikKos('https://ornek-yok-0.invalid/', ['http://127.0.0.1/', 'http://10.0.0.5/', 'http://localhost/', 'http://[::1]/', 'ftp://x.com/'], Date.now() + 4000, gercek);
  assert.equal(v.rakip_okunan, 0); assert.deepEqual(v.rakip_siniflari, []);
  for (const adres of ['http://127.0.0.1/', 'http://10.0.0.5/', 'http://localhost/', 'http://[::1]/']) {
    const r = await TANI.getir(adres, { son: Date.now() + 2000 });
    assert.equal(r.ok, false, adres);
  }
  assert.deepEqual(rakipAdresleri(['ftp://x.com/', 'bozuk', null, 'https://a.com/x', 'https://www.a.com/y'], 'ben.com', KALKAN.kayitliAlan), [{ adres: 'https://a.com/', ad: '' }]);
});

test('ReDoS: kapanmayan etiket/yorum/script girdileri her biri 50 ms altında (400 KB)', () => {
  const N = 400 * 1024;
  const girdiler = { yorum: '<!--'.repeat(N / 4), script: '<script>'.repeat(N / 8), titleAc: '<title'.repeat(N / 6), titleIc: '<title>' + '<'.repeat(N - 7), h1: '<h1>'.repeat(N / 4), meta: '<meta '.repeat(N / 6),
    style: '<style>'.repeat(N / 7), svg: '<svg>'.repeat(N / 5), tirnak: '<meta name="description" content="' + 'a'.repeat(N) };
  for (const [ad, v] of Object.entries(girdiler)) {
    const t = Date.now(); baslikCikar(v); const ms = Date.now() - t;
    assert.ok(ms < 50, `${ad}: ${ms} ms`);
  }
  const b = baslikCikar('<!-- <title>yorumda</title> --><style>h1{}</style><title>Gerçek</title><svg><title>svg</title></svg><h1>Ana</h1>');
  assert.equal(b.baslik, 'Gerçek'); assert.equal(b.h1, 'Ana');
});

test('marka adı iddia sayılmaz: alan adındaki söz ve ayraçla ayrılan marka parçası atılır', async () => {
  const durum = async (alan, t, h1 = '') => (await baslikKos('https://' + alan + '/', [], SON(), o({ [alan]: sayfa(t, h1) }))).isletme.sinif;
  assert.equal(await durum('liderlojistik.com', 'Lider Lojistik'), null);                       // yalnız marka: başlık bilgisi yok
  assert.equal(await durum('liderlojistik.com', 'Lider Lojistik | Evden eve nakliyat'), 'duz');
  assert.equal(await durum('ouncuteknoloji.com', 'Öncü Teknoloji - Web tasarım'.replace('Öncü', 'Ouncu')), 'duz');
  assert.equal(await durum('harikapastanesi.com', 'Harika Pastanesi · Butik pasta'), 'duz');
  assert.equal(await durum('ustuninsaat.com', 'Ustun Insaat'.replace('Ustun', 'Üstün') + ' | Konut projeleri'), 'duz');
  assert.equal(await durum('efsanedoner.com', 'Efsane Döner', 'Kadıköy\'de döner'), 'duz');
  assert.equal(await durum('sistembilgisayar.com', 'Sistem Bilgisayar | Servis'), 'duz');
  assert.equal(await durum('teknolojimagazasi.com', 'Teknoloji Mağazası'), null);
  assert.equal(await durum('formula1.com', 'Formula 1 | Yarış takvimi'), 'duz');
  // marka dışında gerçek iddia varsa yakalanır
  assert.equal(await durum('liderlojistik.com', 'Lider Lojistik | En iyi nakliyat'), 'abartili');
  assert.equal(await durum('liderlojistik.com', 'EN İYİ nakliyat - Lider Lojistik'), 'abartili');
});

test('rakip markası displayName ile atılır (yalnız bellek); yanıtta ad yok; yerel ölçmediyse null + yerel_olculmedi', async () => {
  const siteler = { 'ben.com': sayfa('Ben'), 'rakipx.com': sayfa('Lider Lojistik Kadıköy | Nakliyat'), 'rakipy.com': sayfa('Lider Lojistik | %50 indirim') };
  const v = await baslikKos('https://ben.com/', ['https://rakipx.com/', 'https://rakipy.com/'], SON(), o(siteler), ['Lider Lojistik Kadıköy', 'Lider Lojistik']);
  assert.deepEqual(v.rakip_siniflari, ['duz', 'abartili']);
  assert.ok(!JSON.stringify(v).includes('Lider'));
  const y = await baslikKos('https://ben.com/', ['https://rakipx.com/'], SON(), o(siteler), [], false);
  assert.equal(y.rakip_sayisi, null); assert.equal(y.rakip_okunan, null); assert.deepEqual(y.pazar_asama, { durum: 'OLCULEMEDI', neden: 'yerel_olculmedi' }); assert.equal(y.isletme.sinif, 'duz');
});

test('site başına tek bitiş: robots ve ana sayfa aynı son değerini alır', async () => {
  const sonlar = [];
  const ag = { ...o({ 'ben.com': sayfa('Ben') }), getir: async (a, sec) => { sonlar.push([new URL(a).pathname, sec.son]); return new URL(a).pathname === '/robots.txt' ? { ok: false } : { ok: true, tur: 'text/html', metin: sayfa('Ben') }; } };
  await baslikKos('https://ben.com/', [], Date.now() + 60000, ag);
  assert.ok(sonlar[0][1] <= sonlar[1][1] && sonlar[1][1] - Date.now() <= 6100);
});

test('marka yalnız ayraçla ayrılmış ve markaya eşit parçadan atılır; parça içindeki sözcük elenmez', async () => {
  const ilk = async (alan, t, h1 = '') => (await baslikKos('https://' + alan + '/', [], SON(), o({ [alan]: sayfa(t, h1) }))).isletme;
  assert.equal((await ilk('harika.com', 'Harika | En harika pasta')).sinif, 'abartili');
  assert.equal((await ilk('harika.com', 'Harika | Butik pasta')).sinif, 'duz');
  assert.equal((await ilk('liderlojistik.com', 'Lider Lojistik Nakliyat')).sinif, 'duz'); // baştaki marka sözcükleri atılır, kalan sınıflanır
  assert.equal((await ilk('liderlojistik.com', 'Lider Lojistik | Türkiyenin lider firması')).sinif, 'abartili');
  assert.equal((await ilk('oncuteknoloji.com.tr', 'Öncü Teknoloji Ltd')).sinif, 'duz');
  assert.equal((await ilk('liderlojistik.com', 'Nakliyatın lideri Lider Lojistik')).sinif, 'abartili'); // marka sondaysa sözcük elenmez
  assert.equal((await ilk('harikapastane.com', 'Harika Pastane - Pasta')).sinif, 'duz');
  assert.equal((await ilk('harikapastane.com', 'Harika Pastane')).neden, 'yalniz_marka');
});

test('başlığın tamamı markaysa: sınıf null, neden yalniz_marka (sahte düz yok; baslik_bos ile karışmaz); rakipte sayılmaz', async () => {
  const v = await baslikKos('https://liderlojistik.com/', ['https://rakipx.com/', 'https://rakipy.com/'], SON(),
    o({ 'liderlojistik.com': sayfa('Lider Lojistik', 'Lider Lojistik'), 'rakipx.com': sayfa('Rakip X'), 'rakipy.com': sayfa('Rakip Y | %50') }), ['Rakip X', 'Rakip Y']);
  assert.equal(v.isletme.okundu, true); assert.equal(v.isletme.sinif, null); assert.equal(v.isletme.neden, 'yalniz_marka');
  assert.deepEqual(v.rakip_siniflari, ['abartili']); assert.equal(v.rakip_okunan, 1); // 'Rakip X' yalnız marka: sınıfsız
  const w = await baslikKos('https://bos.com/', [], SON(), o({ 'bos.com': '<html><body>x</body></html>' }));
  assert.equal(w.durum, 'OLCULEMEDI'); assert.equal(w.neden, 'baslik_bos'); assert.equal(w.isletme.neden, 'baslik_bos');
  const m = await baslikKos('https://liderlojistik.com/', [], SON(), o({ 'liderlojistik.com': sayfa('Lider Lojistik') }));
  assert.equal(m.durum, 'OLCULEMEDI'); assert.equal(m.neden, 'rakip_yok'.replace('rakip_yok', 'yalniz_marka'));
});

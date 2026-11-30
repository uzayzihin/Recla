// Tanıma motoru birim sınamaları (recla-bilinc#552). Ağ yok: öğrenme kaydı kapalı koşulur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
process.env.TANI_OGRENME = '0';
const require = createRequire(import.meta.url);
const tani = require('../api/tani.js');
const { platformBul, sayfaOku, robotsIzin, adimLinkler, adimStrateji, ozelIp, kural, OGREN } = tani._ic;
const BILGI = require('../api/_tani-bilgi.json');

test('platform tanıma: hesap adresleri tanınır, paylaşım/gönderi adresleri hesap sayılmaz', () => {
  assert.equal(platformBul('https://www.instagram.com/recla.app/').tutamac, 'recla.app');
  assert.equal(platformBul('https://instagram.com/p/ABC123/'), null);
  assert.equal(platformBul('https://www.facebook.com/sharer/sharer.php?u=x'), null);
  assert.equal(platformBul('https://twitter.com/intent/tweet?text=x'), null);
  assert.equal(platformBul('https://x.com/ReclaStrategic').platform, 'x');
  assert.equal(platformBul('https://www.youtube.com/@recla').tutamac, '@recla');
  assert.equal(platformBul('https://www.youtube.com/watch?v=abc'), null);
  assert.equal(platformBul('https://www.linkedin.com/company/pcssoft/').tutamac, 'company/pcssoft');
  assert.equal(platformBul('https://www.tiktok.com/@isletme').platform, 'tiktok');
  assert.equal(platformBul('https://wa.me/905352072606').platform, 'whatsapp');
  assert.equal(platformBul('https://ornek.com/iletisim'), null);
  assert.equal(platformBul('javascript:alert(1)'), null);
});

test('ağ güvenliği: özel ve yerel adresler reddedilir', () => {
  for (const ip of ['127.0.0.1', '10.0.0.5', '192.168.1.1', '172.16.0.1', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1', '::ffff:127.0.0.1', '0.0.0.0']) assert.equal(ozelIp(ip), true, ip);
  for (const ip of ['8.8.8.8', '76.76.21.21', '2606:4700::1111']) assert.equal(ozelIp(ip), false, ip);
});

test('robots.txt: en uzun eşleşen kural geçer', () => {
  const r = 'User-agent: *\nDisallow: /gizli\nAllow: /gizli/acik\n';
  assert.equal(robotsIzin(r, '/'), true);
  assert.equal(robotsIzin(r, '/gizli/x'), false);
  assert.equal(robotsIzin(r, '/gizli/acik/y'), true);
  assert.equal(robotsIzin('User-agent: *\nDisallow: /\n', '/'), false);
  assert.equal(robotsIzin('', '/'), true);
});

test('sayfa okuma: sameAs, bağlantı, izleme izi ve kimlik çıkar', () => {
  const html = `<html><head><title>Dönerci Ali | Döner</title><meta name="description" content="Kadıköy&#x27;de döner">
  <script type="application/ld+json">{"@type":"Restaurant","name":"Dönerci Ali","sameAs":["https://instagram.com/donerciali"]}</script>
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-X"></script></head>
  <body><h1>Döner</h1><a href="https://wa.me/905551112233">Yaz</a><a href="tel:+90 555 111 22 33">Ara</a><form action="/x"></form><p>randevu almak için</p></body></html>`;
  const o = sayfaOku(html, 'https://ornek.com/');
  assert.deepEqual(o.sameAs, ['https://instagram.com/donerciali']);
  assert.equal(o.jsonldAd, 'Dönerci Ali');
  assert.equal(o.aciklama, "Kadıköy'de döner");
  assert.equal(o.izler.analitik, true);
  assert.equal(o.izler.whatsapp, true);
  assert.equal(o.izler.form, true);
  assert.equal(o.izler.randevu, false, 'düz yazıdaki "randevu" sözü randevu sistemi sayılmaz');
  assert.deepEqual(o.tel, ['+905551112233']);
});

test('linkler: sitede bağlantısı olmayan hesap için ölçülmüş neden ve yapılacak iş döner', () => {
  const tarama = { kok: 'https://ornek.com', sayfalar: [{}, {}], baglantiHaritasi: ['https://x.com/baskasi'], sameAsTum: [], nedenler: [] };
  const g = []; const r = adimLinkler(['@isletmem', 'https://ornek.org/sayfa'], tarama, (...a) => g.push(a));
  assert.equal(r.hesaplar[0].platform, 'instagram');
  assert.equal(r.hesaplar[0].sitede, false);
  assert.match(r.hesaplar[0].nedenler.join(' '), /okunan 2 sayfada bu hesaba giden bağlantı yok/);
  assert.match(r.hesaplar[0].nedenler.join(' '), /sameAs/);
  assert.equal(r.hesaplar[0].bulunmaliydi.length, 3);
  assert.equal(r.hesaplar[0].kaynak, undefined, '#596: Kaynak İzi kuralı herkese açık adımda istemciye inmez');
  assert.equal(r.hesaplar[1].gecerli, false);
});

test('strateji: her adım ve her pazarlama seçeneği en az bir doğrulanmış katalog kuralına bağlı', async () => {
  const tarama = { kok: 'https://ornek.com', kimlik: { ad: 'Ornek', alan: 'ornek.com', aciklama: '', h1: [], baslik: 'Ornek', tel: [], eposta: [] }, iz: { analitik: false, metaPiksel: false, form: false, randevu: false, whatsapp: false }, sayfalar: [{}] };
  const g = []; const r = await adimStrateji(tarama, [], (...a) => g.push(a));
  assert.equal(r.ilk, 'talep', 'iletişim kanalı yoksa ilk düzeltme talep yakalamadır');
  const kimlikler = new Set(BILGI.kurallar.map(k => k.id));
  for (const s of r.strateji) { assert.ok(s.kaynak.length >= 1, s.baslik); s.kaynak.forEach(k => assert.ok(kimlikler.has(k.id))); }
  for (const s of r.secenekler) assert.ok(s.kaynak.length >= 1, s.baslik);
  assert.ok(r.secenekler.some(s => s.k === 'recla-otomatik' && s.ana));
  assert.equal(r.videolar.length, 3);
  assert.equal(r.ogrenme.acik, false, 'kayıt kapalıyken açık denmez');
  assert.ok(r.ogrenme.neden);
  assert.ok(g.some(x => x[0] === 'ogrenme'));
});

test('katalog: strateji ve linklerde anılan kural kimlikleri bilgi dosyasında var', () => {
  for (const id of ['T0007', 'T0015', 'T0019', 'T0030', 'T0052', 'T0133', 'T0153', 'T0159', 'T0166', 'T0194', 'T0254', 'T0356', 'T0452', 'T0724', 'T0857', 'T0915']) assert.ok(kural(id), id);
});

test('istatistik: Wilson aralığı, Beta ortalaması, en iyi olma olasılığı', () => {
  const [a, b] = OGREN.wilson(8, 10);
  assert.ok(a > 0.5 && a < 0.8 && b > 0.9 && b <= 1);
  assert.deepEqual(OGREN.wilson(0, 0), [0, 1]);
  const k = OGREN.kolIstatistik({ iyi: { gosterim: 50, uygulama: 40, basari: 30 }, kotu: { gosterim: 50, uygulama: 40, basari: 8 } });
  assert.equal(k[0].kol, 'iyi');
  assert.ok(k[0].en_iyi_olasiligi > 0.99);
  assert.equal(k[0].ortalama, 31 / 42);
  assert.equal(k[0].uygulama_orani, 0.8);
});

test('strateji sınaması: Thompson iyi kolu çoğunlukla seçer ama keşfi kesmez', () => {
  const sayim = { soru_cevap: { uygulama: 60, basari: 10 }, once_sonra: { uygulama: 60, basari: 45 }, sahip_konusur: { uygulama: 0, basari: 0 } };
  const say = { soru_cevap: 0, once_sonra: 0, sahip_konusur: 0 };
  for (let i = 0; i < 2000; i++) say[OGREN.thompsonSec('video_kalibi', sayim)]++;
  assert.ok(say.once_sonra > 1000, JSON.stringify(say));
  assert.ok(say.sahip_konusur > 20, 'hiç denenmemiş kol yine denenir: ' + JSON.stringify(say));
  assert.ok(say.soru_cevap < 50);
});

test('kural yükseltme: yalnız ölçümle (T0093) en az 30 (T0855) ve 3 gün (T0378) sonra', () => {
  const taban = { olcum_uygulama: 100, olcum_basari: 30, olcum_gun: 20 };
  assert.equal(OGREN.karsilastir({ olcum_uygulama: 29, olcum_basari: 29, olcum_gun: 9 }, taban).hukum, 'deneyde');
  assert.equal(OGREN.karsilastir({ olcum_uygulama: 60, olcum_basari: 40, olcum_gun: 2 }, taban).hukum, 'deneyde');
  assert.equal(OGREN.karsilastir({ olcum_uygulama: 60, olcum_basari: 40, olcum_gun: 5 }, taban).hukum, 'kural');
  assert.equal(OGREN.karsilastir({ olcum_uygulama: 60, olcum_basari: 3, olcum_gun: 5 }, taban).hukum, 'reddedildi');
  assert.equal(OGREN.karsilastir({ uygulama: 500, basari: 500 }, taban).hukum, 'deneyde', 'ziyaretçi beyanı kanıt sayılmaz');
});

test('öğrenme yöntemi derslerden: her kaynak kimliği doğrulanmış katalogda, tek değişken, test/ölçek dönüşümlü', () => {
  const B = require('../api/_tani-bilgi.json');
  for (const id of ['T0071', 'T0093', 'T0378', 'T0385', 'T0463', 'T0749', 'T0855']) assert.ok(B.kurallar.find(k => k.id === id), id);
  assert.ok(Object.values(OGREN.KARARLAR).every(k => k.kollar.length <= 3), 'T0385: 2-3 test');
  const testGun = new Date('2026-11-19T12:00:00Z'), olcekGun = new Date('2026-11-26T12:00:00Z');
  assert.notEqual(OGREN.evre(testGun), OGREN.evre(olcekGun), 'T0749: haftalar dönüşümlü');
  const t = OGREN.evre(testGun) === 'test' ? testGun : olcekGun, o = t === testGun ? olcekGun : testGun;
  for (let i = 0; i < 200; i++) {
    const r = OGREN.kollariSec({}, t);
    const farkli = Object.keys(r.kollar).filter(k => r.kollar[k] !== OGREN.KARARLAR[k].taban);
    assert.ok(farkli.every(k => k === r.denenen), 'T0071: yalnız denenen karar tabandan ayrılabilir');
    assert.equal(r.denenen, 'hook_bicimi', 'T0385: önce kanca');
  }
  const r2 = OGREN.kollariSec({}, o);
  assert.equal(r2.denenen, null);
  assert.deepEqual(r2.kollar, { hook_bicimi: 'soru', video_kalibi: 'soru_cevap', ilk_teklif: 'recla-otomatik' }, 'ölçek haftası: kanıtlı kazanan yoksa taban');
  // kanca kanıtla kazandıysa sıradaki test kalıba geçer
  const sayim = { hook_bicimi: { soru: { olcum_uygulama: 60, olcum_basari: 10, olcum_gun: 9 }, sayi: { olcum_uygulama: 60, olcum_basari: 45, olcum_gun: 9 } } };
  const r3 = OGREN.kollariSec(sayim, t);
  assert.equal(r3.kollar.hook_bicimi, 'sayi');
  assert.equal(r3.denenen, 'video_kalibi');
});

test('uç: yöntem, içerik türü ve bilinmeyen adım reddedilir', async () => {
  const cagir = (req) => new Promise(r => { const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(o) { r({ c: this.c, o }); } }; tani(Object.assign({ headers: { 'content-type': 'application/json', origin: 'https://recla.app' }, socket: {} }, req), res); });
  assert.equal((await cagir({ method: 'GET' })).c, 405);
  assert.equal((await cagir({ method: 'POST', headers: { 'content-type': 'text/plain' } })).c, 415);
  assert.equal((await cagir({ method: 'POST', body: { adim: 'yok' } })).c, 400);
  assert.equal((await cagir({ method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://kotu.example' }, body: { adim: 'oku' } })).c, 403);
  assert.equal((await cagir({ method: 'POST', body: { adim: 'sonuc', kosu_id: 'x', karar: 'video_kalibi', uygulandi: true } })).c, 401, '#596: sonuç yalnız üyeyle');
  assert.equal((await cagir({ method: 'POST', body: { adim: 'oku', site: 'http://127.0.0.1/' } })).o.tarama.erisim, false, 'yerel adres okunmaz');
});

// ---- denetim tur 1 bulgularının sınamaları (Sonnet denetçisi, 19 Kas)
test('D1: IPv4-eşlenmiş IPv6 onaltılı biçim, NAT64, fec0 ve ayrılmış IPv4 blokları yasak', () => {
  for (const ip of ['::ffff:7f00:1', '::ffff:a00:1', '64:ff9b::7f00:1', 'fec0::1', '198.18.0.1', '192.0.0.8', '::127.0.0.1']) assert.equal(ozelIp(ip), true, ip);
  assert.equal(ozelIp('8.8.8.8'), false);
});

test('D3: kimliksiz tarama (Instagram girdisi, robots engeli) stratejiyi çökertmez', async () => {
  for (const t of [undefined, {}, { kok: null, sayfalar: [], adaylar: [] }, { kimlik: { ad: 5, h1: 'x' } }]) {
    const r = await adimStrateji(t, [{ adres: 'https://www.instagram.com/isletme' }], () => {});
    assert.equal(r.strateji.length >= 3, true);
  }
});

test('D4: kapanmayan etiket yığını sayfa okumayı ikinci derecede yavaşlatmaz', () => {
  const kotu = '<a href="x">'.repeat(60000) + '<script>'.repeat(20000) + '<h1>'.repeat(20000);
  const bas = Date.now();
  sayfaOku(kotu, 'https://ornek.com/');
  assert.ok(Date.now() - bas < 800, 'süre ' + (Date.now() - bas) + ' ms');
});

test('D5: robots.txt joker, $ sonu, ardışık user-agent grubu, eşit uzunlukta Allow', () => {
  assert.equal(robotsIzin('User-agent: *\nDisallow: /*.pdf$\n', '/a/b.pdf'), false);
  assert.equal(robotsIzin('User-agent: *\nDisallow: /*.pdf$\n', '/a/b.pdfx'), true);
  assert.equal(robotsIzin('User-agent: *\nUser-agent: Googlebot\nDisallow: /\n', '/'), false);
  assert.equal(robotsIzin('User-agent: *\nDisallow: /a\nAllow: /a\n', '/a'), true);
  assert.equal(robotsIzin('User-agent: ReclaTaniBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n', '/'), false);
  assert.equal(robotsIzin(null, '/'), false, 'robots 5xx: okunmaz');
});

test('D6: hesap eşleşmesi platform ve tutamakla tam yapılır (alt dize yanlış pozitifi yok)', () => {
  const tarama = { kok: 'https://ornek.com', sayfalar: [{}], baglantiHaritasi: ['https://youtube.com/about', 'https://www.facebook.com/ab'], sameAsTum: [], nedenler: [] };
  const r = adimLinkler(['instagram.com/ab', 'facebook.com/ab'], tarama, () => {});
  assert.equal(r.hesaplar[0].sitede, false, 'youtube.com/about Instagram ab sayılmaz');
  assert.equal(r.hesaplar[1].sitede, true);
});

test('D10: sahte google alan adı harita sayılmaz; LinkedIn alt sayfası aynı hesaptır', () => {
  assert.equal(platformBul('https://google.attacker.com/maps/x'), null);
  assert.equal(platformBul('https://www.google.com/maps/place/x').platform, 'harita');
  assert.equal(platformBul('https://www.linkedin.com/company/pcssoft/about/').adres, platformBul('https://www.linkedin.com/company/pcssoft').adres);
  assert.equal(platformBul('https://www.facebook.com/marketplace'), null);
  assert.equal(platformBul('https://x.com/explore'), null);
});

test('D12: her video önerisi kaynaklı; kaynaksız açılış kolu yok', async () => {
  const r = await adimStrateji({ kimlik: { ad: 'A', alan: 'a.com' } }, [], () => {});
  for (const v of r.videolar) assert.ok(v.kaynak.length >= 1, v.ad);
  assert.ok(!OGREN.KARARLAR.hook_bicimi.kollar.includes('itiraf'));
  assert.ok(r.motorlarKaynak.includes('#494'));
});

test('D2: imza SQL ile aynı biçimde (HMAC-SHA256, metin|zaman, hex)', async () => {
  const { createHmac } = await import('node:crypto');
  process.env.TANI_IMZA_ANAHTARI = 'k'.repeat(40);
  const o = require('../api/_tani-ogren.js');
  const i = o.imzala('kosu|a.com|trafik');
  assert.equal(i.p_imza, createHmac('sha256', 'k'.repeat(40)).update('kosu|a.com|trafik|' + i.p_zaman).digest('hex'));
});

test('Türkçe büyük İ harfi bağlantı ve yapısal veri okumasını kaydırmaz', () => {
  const html = '<title>İSTANBUL İŞLETME</title><p>İİİİİİİİİİ</p><a href="https://instagram.com/isletme">İnstagram</a><script type="application/ld+json">{"@type":"Organization","name":"İş","sameAs":["https://x.com/isletme"]}</script><a href="/iletisim">İletişim</a>';
  const o = sayfaOku(html, 'https://ornek.com/');
  assert.equal(o.baglantilar.length, 2);
  assert.deepEqual(o.sameAs, ['https://x.com/isletme']);
  assert.equal(o.baslik, 'İSTANBUL İŞLETME');
});

test('herkese açık yanıtta kurs ya da ders dosyası adı yok (#24)', async () => {
  const r = await adimStrateji({ kimlik: { ad: 'A', alan: 'a.com' } }, [], () => {});
  const metin = JSON.stringify(r);
  for (const yasak of ['Live-Captions', 'ai-automation', 'strategic-marketing', 'business-mastery', 'ALTYAZI', '"kampus"', '"yol"', '"dosya"']) assert.ok(!metin.includes(yasak), yasak);
});

// ---- denetim tur 2 bulgularının sınamaları
test('D2-1: kapanmayan etiket, <meta ve <a yığınları doğrusal sürede okunur', () => {
  for (const kotu of ['<a href=x '.repeat(40000), '<meta '.repeat(20000), '<meta name="description" '.repeat(20000), '<form '.repeat(100000), '<a<a<a<a'.repeat(40000), '&#99999999999;'.repeat(1000)]) {
    const bas = Date.now();
    sayfaOku(kotu, 'https://ornek.com/');
    assert.ok(Date.now() - bas < 1500, kotu.slice(0, 20) + ' süre ' + (Date.now() - bas));
  }
});
test('D2-2: robots joker deseni geri izleme patlaması yapmaz ve doğru eşleşir', () => {
  const bas = Date.now();
  assert.equal(robotsIzin('User-agent: *\nDisallow: ' + '*a'.repeat(15) + 'b\n', '/' + 'a'.repeat(2000)), true);
  assert.ok(Date.now() - bas < 500);
  assert.equal(robotsIzin('User-agent: *\nDisallow: /x*y\n', '/x123y456'), false);
  assert.equal(robotsIzin('User-agent: *\nDisallow: /x*y$\n', '/x123y456'), true);
});
test('D2-3: 800+ bağlantılı sayfanın altbilgisindeki hesap bulunur', () => {
  const html = '<a href="/s">s</a>'.repeat(1200) + '<a href="https://instagram.com/altbilgi">ig</a>';
  assert.ok(sayfaOku(html, 'https://ornek.com/').baglantilar.some(b => b.href.includes('altbilgi')));
});
test('D2-4: imzasız ya da başka alana ait tarama koşu kaydı açamaz', () => {
  process.env.TANI_IMZA_ANAHTARI = 'k'.repeat(40);
  const i = OGREN.taramaImzala('a.com');
  assert.equal(OGREN.taramaDogru('a.com', i.imzaZaman, i.imza), true);
  assert.equal(OGREN.taramaDogru('b.com', i.imzaZaman, i.imza), false);
  assert.equal(OGREN.taramaDogru('a.com', i.imzaZaman, '0'.repeat(64)), false);
  assert.equal(OGREN.taramaDogru('a.com', i.imzaZaman - 7200, i.imza), false);
});
test('D2-6/7/8: derin JSON-LD, SIIT adresi, dizi olmayan linkler çökertmez', () => {
  const derin = '<script type="application/ld+json">' + '['.repeat(6000) + ']'.repeat(6000) + '</script>';
  assert.doesNotThrow(() => sayfaOku(derin, 'https://ornek.com/'));
  assert.equal(ozelIp('::ffff:0:7f00:1'), true);
  assert.deepEqual(adimLinkler({ x: 1 }, {}, () => {}).hesaplar, []);
  assert.deepEqual(adimLinkler(5, {}, () => {}).hesaplar, []);
});
test('D2-1b: izleme izi ifadeleri büyük düşmanca girdide doğrusal kalır', () => {
  for (const kotu of ['connect.facebook.net/'.repeat(60000), 'href="calendly'.repeat(80000), 'href="tel:' + '1'.repeat(1400000)]) {
    const bas = Date.now(); sayfaOku(kotu, 'https://o.com/'); assert.ok(Date.now() - bas < 1500, kotu.slice(0, 20));
  }
});
test('D3-1: script/style/ld+json yığınları (1,5 MB) doğrusal okunur', () => {
  for (const parca of ['<script></script>', '<script type="application/ld+json">{}</script>', '<style></style><script></script>', '<noscript></noscript><style>']) {
    const kotu = parca.repeat(Math.floor(1.5e6 / parca.length));
    const bas = Date.now(); sayfaOku(kotu, 'https://o.com/'); assert.ok(Date.now() - bas < 2000, parca + ' ' + (Date.now() - bas) + ' ms');
  }
});

// ---------------------------------------------------------------- #590: yan yol yok, internet bilgisi yalnız PAZAR kanıtı
test('#590: bilgi adayı yan yolu yok (araç yedekte, tablo, RPC alanı, ek kol, arayüz bölümü)', async () => {
  const { readFileSync, existsSync, readdirSync } = await import('node:fs');
  const kok = new URL('../', import.meta.url);
  const oku = p => readFileSync(new URL(p, kok), 'utf8');
  assert.equal(existsSync(new URL('tools/tani/bilgi_aday.mjs', kok)), false);
  assert.ok(readdirSync(new URL('tools/tani/', kok)).some(f => /^bilgi_aday\.mjs\.onceki-\d{8}-\d{4}$/.test(f)), 'silinmedi, yedeklendi');
  const goc = oku('supabase/migrations/0119_tani_ogrenme.sql');
  assert.doesNotMatch(goc, /create table[^;]*tani_bilgi_aday|from tani_bilgi_aday|'adaylar'/);
  assert.equal(OGREN.adayHukmu, undefined);
  assert.equal(OGREN.thompsonSec.length, 2, 'ek kol parametresi yok');
  assert.deepEqual(Object.keys(await OGREN.sayimOku()).sort(), ['acik', 'neden', 'sayim']);
  assert.doesNotMatch(oku('api/tani.js'), /denenenBilgi|ekKollar|\.deneyde|adaylar: v\.adaylar/);
  assert.doesNotMatch(oku('tani/index.html'), /v\.adaylar|bilgi adayları/);
  const r = OGREN.kollariSec({}, new Date('2026-11-19T12:00:00Z'));
  for (const [karar, kol] of Object.entries(r.kollar)) assert.ok(OGREN.KARARLAR[karar].kollar.includes(kol), 'yalnız ders kolları');
});

test('#590: pazar_ekle ret ve kabul (yerel sahte sunucu, kaynak_izi.py PAZAR denetimi)', async () => {
  const http = await import('node:http');
  const { mkdtempSync, readFileSync, writeFileSync, existsSync, chmodSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const P = await import('../tools/tani/pazar_ekle.mjs');
  const sunucu = http.createServer((q, r) => {
    if (q.url === '/yok') { r.statusCode = 404; return r.end('yok'); }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end('<html><head><style>p{}</style></head><body><h1>Pazar</h1><p>The businesses ranking in the <b>top 3</b>\n of Google&nbsp;Maps in the area</p></body></html>');
  });
  await new Promise(ok => sunucu.listen(0, '127.0.0.1', ok));
  const taban = `http://127.0.0.1:${sunucu.address().port}`;
  const dizin = mkdtempSync(path.join(tmpdir(), 'pazar-test-'));
  const dosya = path.join(dizin, '01-PAZAR-TANI.md');
  const kos = async (girdi, ortam = {}) => {
    const g = path.join(dizin, 'girdi.json'); writeFileSync(g, JSON.stringify(girdi));
    try { const r = await promisify(execFile)('node', [new URL('../tools/tani/pazar_ekle.mjs', import.meta.url).pathname, g], { env: { ...process.env, PAZAR_DOSYA: dosya, PAZAR_YEREL_HTTP: '1', ...ortam } }); return { kod: 0, cikti: r.stdout }; }
    catch (e) { return { kod: e.code, cikti: e.stdout + e.stderr }; }
  };
  const iyi = { ders_kurali: 'T0724', url: taban + '/harita', alinti: 'top 3 of Google Maps in the area', iddia: 'Bölgede Haritalar ilk 3 rakip sınama satırı' };
  try {
    // RET: araştır demeyen kural, katalogda olmayan kimlik, https olmayan dış adres, kaynakta olmayan alıntı, 404, harf farkı
    assert.match(P.girdiSina({ ...iyi, ders_kurali: 'T0071' }).neden, /araştır/);
    assert.match(P.girdiSina({ ...iyi, ders_kurali: 'T9999' }).neden, /araştır/);
    assert.match(P.girdiSina({ ...iyi, url: 'http://ornek.com/x' }, { yerelHttp: true }).neden, /https/);
    assert.match(P.girdiSina(iyi, { yerelHttp: false }).neden, /https/);
    assert.match(P.girdiSina({ ...iyi, alinti: 'a | b c d' }, { yerelHttp: true }).neden, /\|/);
    const ret = await kos([{ ...iyi, ders_kurali: 'T0071' }, { ...iyi, alinti: 'top 5 of Google Maps' }, { ...iyi, url: taban + '/yok' }, { ...iyi, alinti: 'TOP 3 of google maps in the area' }]);
    assert.equal(ret.kod, 6, ret.cikti);
    assert.equal((ret.cikti.match(/^RET/gm) || []).length, 4, ret.cikti);
    assert.match(ret.cikti, /alıntı kaynakta birebir yok/);
    assert.match(ret.cikti, /HTTP 404/);
    assert.equal(P.satirlar(P.dosyaOku(dosya)).length, 0, 'ret satırı dosyaya girmez');
    // KABUL: katlanmış alıntı (etiket, &nbsp;, satır sonu) birebir geçer, satır yazılır, kaynak_izi.py PAZAR der
    if (!existsSync(P.KAYNAK_IZI)) return;
    const kabul = await kos([iyi]);
    assert.equal(kabul.kod, 0, kabul.cikti);
    assert.match(kabul.cikti, /KABUL/);
    assert.match(kabul.cikti, /KAYNAK İZİ: .* ret 0 · pazar 1/);
    const s = P.satirlar(readFileSync(dosya, 'utf8'));
    assert.equal(s.length, 1);
    assert.match(s[0].tarih, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual([s[0].kural, s[0].url, s[0].alinti], ['T0724', iyi.url, iyi.alinti]);
    // aynı satır ikinci kez eklenmez
    const yine = await kos([iyi]);
    assert.match(yine.cikti, /ZATEN VAR/);
    assert.equal(P.satirlar(readFileSync(dosya, 'utf8')).length, 1);
    // PAZAR denetimi geçmezse dosya eski hâline döner (denetim aracı ret verirse)
    const sahte = path.join(dizin, 'sahte_izi.py');
    writeFileSync(sahte, 'import sys\nprint("KAYNAK İZİ: x · üçlü 0 · birebir 0 · katlama 0 · ret 1")\nsys.exit(6)\n'); chmodSync(sahte, 0o644);
    const once = readFileSync(dosya, 'utf8');
    const geri = await kos([{ ...iyi, ders_kurali: 'T0982' }], { KAYNAK_IZI: sahte });
    assert.equal(geri.kod, 6, geri.cikti);
    assert.equal(readFileSync(dosya, 'utf8'), once, 'denetim geçmedi → dosya eski hâlinde');
  } finally { sunucu.close(); }
});

test('denetim 20 Kas: rakip ölçümsüzken kural yok; iki kazanandan oranı yüksek olan seçilir', () => {
  const az = { olcum_uygulama: 5, olcum_basari: 1, olcum_gun: 9 };
  assert.equal(OGREN.karsilastir({ olcum_uygulama: 60, olcum_basari: 50, olcum_gun: 9 }, az).hukum, 'deneyde');
  const sayim = { soru: { olcum_uygulama: 60, olcum_basari: 10, olcum_gun: 9 }, sayi: { olcum_uygulama: 60, olcum_basari: 40, olcum_gun: 9 }, kalip_kirici: { olcum_uygulama: 60, olcum_basari: 55, olcum_gun: 9 } };
  assert.equal(OGREN.kazanan('hook_bicimi', sayim), 'kalip_kirici');
});


// ---------------------------------------------------------------- #591 · herkese açık uçta kalıcı kalkan
{
  const KALKAN = require('../api/_tani-kalkan.js');
  const cagir = (req) => new Promise(r => { const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(o) { r({ c: this.c, o }); } }; tani(Object.assign({ headers: { 'content-type': 'application/json', origin: 'https://recla.app', 'x-real-ip': '203.0.113.7' }, socket: {} }, req), res); });
  // fetch sahtesi: Supabase RPC ve auth çağrılarını yakalar; başka adrese giden her istek kaydedilir.
  const sahte = (yanit) => {
    const giden = [];
    const eski = globalThis.fetch;
    globalThis.fetch = async (url, o = {}) => { giden.push({ url: String(url), govde: o.body ? JSON.parse(o.body) : null, basliklar: o.headers || {} }); const v = yanit(String(url), o); return { ok: v.c >= 200 && v.c < 300, status: v.c, text: async () => JSON.stringify(v.j), json: async () => v.j }; };
    return { giden, geri() { globalThis.fetch = eski; } };
  };
  const ortam = (o) => { const eski = {}; for (const k of Object.keys(o)) { eski[k] = process.env[k]; if (o[k] === undefined) delete process.env[k]; else process.env[k] = o[k]; } return () => { for (const k of Object.keys(eski)) { if (eski[k] === undefined) delete process.env[k]; else process.env[k] = eski[k]; } }; };
  const ANAHTAR = 'a'.repeat(40);

  test('#591: kayıtlı alan adı (alt alan adı çeşitlemesi sınırı aşamaz)', () => {
    assert.equal(KALKAN.kayitliAlan('www.ornek.com'), 'ornek.com');
    assert.equal(KALKAN.kayitliAlan('a.b.c.ornek.com'), 'ornek.com');
    assert.equal(KALKAN.kayitliAlan('magaza.ornek.com.tr'), 'ornek.com.tr');
    assert.equal(KALKAN.kayitliAlan('x.ornek.co.uk'), 'ornek.co.uk');
    assert.equal(KALKAN.kayitliAlan('ORNEK.IO.'), 'ornek.io');
    assert.equal(KALKAN.onbellekAnahtari(new URL('https://www.Ornek.com./hakkimizda/?q=1#x')), 'https://ornek.com/hakkimizda');
    assert.notEqual(KALKAN.onbellekAnahtari(new URL('http://ornek.com/')), KALKAN.onbellekAnahtari(new URL('https://ornek.com/')));
    // denetim 23 Kas: barındırma sonekleri ve IP adresi
    assert.equal(KALKAN.kayitliAlan('musteri-a.vercel.app'), 'musteri-a.vercel.app');
    assert.equal(KALKAN.kayitliAlan('x.musteri-b.github.io'), 'musteri-b.github.io');
    assert.equal(KALKAN.kayitliAlan('1.2.216.34'), '1.2.216.34');
    assert.equal(KALKAN.kayitliAlan('ornek.com..'), 'ornek.com');
  });

  test('#591 madde 1 (denetim): IPv6 sayacı /64 önekine yazılır; IPv4 olduğu gibi', () => {
    assert.equal(KALKAN.ipAnahtari('2001:db8:1:2:aaaa::1'), '2001:db8:1:2::/64');
    assert.equal(KALKAN.ipAnahtari('2001:db8:1:2:ffff:ffff:ffff:ffff'), '2001:db8:1:2::/64');
    assert.equal(KALKAN.ipAnahtari('2001:db8::1'), '2001:db8:0:0::/64');
    assert.equal(KALKAN.ipAnahtari('::ffff:203.0.113.7'), '203.0.113.7');
    assert.equal(KALKAN.ipAnahtari('203.0.113.7'), '203.0.113.7');
    assert.equal(KALKAN.ipOzet('2001:db8:1:2::5'), KALKAN.ipOzet('2001:db8:1:2:9::9'));
  });

  test('#591 (denetim): Vercel\'de ortam adı ne olursa olsun varsayılan kapalı', () => {
    const geri = ortam({ VERCEL: '1', VERCEL_ENV: 'ozel', TANI_YEREL: '1' });
    try { assert.equal(KALKAN.yayinda(), true); } finally { geri(); }
    const geri2 = ortam({ VERCEL: undefined, VERCEL_ENV: undefined });
    try { assert.equal(KALKAN.yayinda(), false); } finally { geri2(); }
  });

  test('#591 madde 2: Origin başlığı yoksa ret (tarayıcı kolaylığı; güvenlik sınırı değil)', async () => {
    const r = await new Promise(ok => { const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(o) { ok({ c: this.c, o }); } }; tani({ method: 'POST', headers: { 'content-type': 'application/json' }, socket: {}, body: { adim: 'linkler', linkler: [] } }, res); });
    assert.equal(r.c, 403);
  });

  test('#591 madde 5: istatistik adımı yok; strateji yanıtında toplu oran ve yöntem yok', async () => {
    assert.equal((await cagir({ method: 'POST', body: { adim: 'istatistik' } })).o.reason, 'adim');
    const v = await adimStrateji({ kimlik: { alan: 'ornek.com', ad: 'Örnek' }, iz: {} }, [], () => {});
    assert.equal(v.ogrenme.istatistik, undefined);
    assert.equal(v.ogrenme.yontem, undefined);
    const src = readFileSync(new URL('../tani/index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(src, /adim: 'istatistik'|b-istatistik/, 'sayfa istatistik istemez');
  });

  test('#596: strateji ve sonuç üye jetonu ister; jeton Supabase auth ile doğrulanır', async () => {
    assert.equal((await cagir({ method: 'POST', body: { adim: 'strateji', tarama: {} } })).o.reason, 'uye');
    let f = sahte(u => /auth\/v1\/user/.test(u) ? { c: 401, j: {} } : { c: 500, j: {} });
    try { assert.equal((await cagir({ method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://recla.app', authorization: 'Bearer a.b.c' }, body: { adim: 'strateji', tarama: {} } })).c, 401); } finally { f.geri(); }
    for (const j of [{ id: 'u-1', email_confirmed_at: '2026-11-01', is_anonymous: true }, { id: 'u-1', email_confirmed_at: null }]) {
      f = sahte(u => /auth\/v1\/user/.test(u) ? { c: 200, j } : { c: 404, j: {} });
      try { assert.equal((await cagir({ method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://recla.app', authorization: 'Bearer a.b.c' }, body: { adim: 'strateji', tarama: {} } })).o.reason, 'uye', 'anonim ya da onaysız üye değil'); } finally { f.geri(); }
    }
    f = sahte(u => /auth\/v1\/user/.test(u) ? { c: 200, j: { id: 'u-1', email_confirmed_at: '2026-11-01T00:00:00Z' } } : { c: 404, j: {} });
    try {
      const r = await cagir({ method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://recla.app', authorization: 'Bearer a.b.c' }, body: { adim: 'strateji', tarama: { kimlik: { alan: 'ornek.com' }, iz: {} }, hesaplar: [] } });
      assert.equal(r.c, 200); assert.ok(Array.isArray(r.o.strateji));
      assert.equal(f.giden[0].basliklar.authorization, 'Bearer a.b.c');
    } finally { f.geri(); }
  });

  test('#591 madde 1/4: yayında imza anahtarı yoksa canlı okuma kapalı (açık değil), siteye istek yok', async () => {
    const geri = ortam({ VERCEL_ENV: 'production', TANI_IMZA_ANAHTARI: undefined });
    const f = sahte(() => ({ c: 500, j: {} }));
    try {
      const r = await cagir({ method: 'POST', body: { adim: 'oku', site: 'ornek.com' } });
      assert.equal(r.c, 503); assert.equal(r.o.reason, 'kapali'); assert.equal(f.giden.length, 0);
    } finally { f.geri(); geri(); }
  });

  test('#591 madde 1/3/4: kalıcı hak reddi 429/503 olur; kayıt erişilemezse yayında kapalı', async () => {
    const geri = ortam({ VERCEL_ENV: 'production', TANI_IMZA_ANAHTARI: ANAHTAR });
    try {
      for (const [neden, kod, reason] of [['ip', 429, 'rate_ip'], ['alan', 429, 'rate_alan'], ['toplam', 429, 'rate_toplam'], ['durdu', 503, 'kapali'], ['imza', 503, 'kapali']]) {
        const f = sahte(() => ({ c: 200, j: { ok: false, neden } }));
        try {
          const r = await cagir({ method: 'POST', body: { adim: 'oku', site: 'https://magaza.ornek.com.tr/hakkimizda?x=1' } });
          assert.equal(r.c, kod, neden); assert.equal(r.o.reason, reason);
          assert.equal(f.giden.length, 1); assert.match(f.giden[0].url, /\/rest\/v1\/rpc\/tani_hak_al$/);
          const g = f.giden[0].govde;
          assert.equal(g.p_alan, 'ornek.com.tr'); assert.equal(g.p_anahtar, 'https://magaza.ornek.com.tr/hakkimizda');
          assert.match(g.p_ip, /^[0-9a-f]{64}$/); assert.ok(!JSON.stringify(g).includes('203.0.113.7'), 'ham IP gitmez');
          const beklenen = createHmac('sha256', ANAHTAR).update(`hak|${g.p_ip}|${g.p_alan}|${g.p_anahtar}|${g.p_zaman}`).digest('hex');
          assert.equal(g.p_imza, beklenen, 'SQL tani_imza_dogru ile aynı biçim');
        } finally { f.geri(); }
      }
      const f = sahte(() => ({ c: 503, j: {} }));
      try { assert.equal((await cagir({ method: 'POST', body: { adim: 'oku', site: 'ornek.com' } })).c, 503); } finally { f.geri(); }
    } finally { geri(); }
  });

  test('#591 (denetim): üye başına kalıcı strateji sınırı ve durdurma', async () => {
    const geri = ortam({ VERCEL_ENV: 'production', TANI_IMZA_ANAHTARI: ANAHTAR });
    try {
      for (const [neden, kod, reason] of [['uye', 429, 'rate_uye'], ['durdu', 503, 'kapali']]) {
        const f = sahte(u => /auth\/v1\/user/.test(u) ? { c: 200, j: { id: 'u-1', email_confirmed_at: '2026-11-01' } } : { c: 200, j: { ok: false, neden } });
        try {
          const r = await cagir({ method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://recla.app', authorization: 'Bearer a.b.c' }, body: { adim: 'strateji', tarama: {} } });
          assert.equal(r.c, kod); assert.equal(r.o.reason, reason);
          const g = f.giden[1].govde; assert.match(f.giden[1].url, /tani_uye_hak_al$/); assert.match(g.p_uye, /^[0-9a-f]{64}$/);
          assert.equal(g.p_imza, createHmac('sha256', ANAHTAR).update(`uye|${g.p_uye}|${g.p_zaman}`).digest('hex'));
        } finally { f.geri(); }
      }
    } finally { geri(); }
  });

  test('#591 madde 3: 24 sa önbellekte varsa siteye istek atılmaz; tarama yeniden imzalanır', async () => {
    const geri = ortam({ VERCEL_ENV: 'production', TANI_IMZA_ANAHTARI: ANAHTAR });
    const kayit = { kok: 'https://ornek.com', kimlik: { alan: 'ornek.com', ad: 'Örnek' }, iz: {}, adaylar: [], nedenler: [], sayfalar: [{ adres: 'https://ornek.com/' }] };
    const f = sahte(() => ({ c: 200, j: { ok: true, onbellek: kayit } }));
    try {
      const r = await cagir({ method: 'POST', body: { adim: 'oku', site: 'ornek.com' } });
      assert.equal(r.c, 200); assert.equal(f.giden.length, 1, 'yalnız hak çağrısı');
      assert.equal(r.o.tarama.kimlik.alan, 'ornek.com'); assert.equal(r.o.gunluk[0].adim, 'onbellek');
      assert.ok(OGREN.taramaDogru('ornek.com', r.o.tarama.imzaZaman, r.o.tarama.imza));
    } finally { f.geri(); geri(); }
  });

  test('#591: göç: sayaç, önbellek, tavan, durdurma; istatistik anon\'a kapalı; tablolar kapalı', () => {
    const goc = readFileSync(new URL('../supabase/migrations/0119_tani_ogrenme.sql', import.meta.url), 'utf8');
    assert.doesNotMatch(goc, /grant execute on function tani_(sayim|istatistik)_oku\(\) to anon/);
    assert.match(goc, /revoke all on function tani_istatistik_oku\(\) from anon, authenticated;/);
    assert.match(goc, /create table if not exists tani_sayac/);
    assert.match(goc, /create table if not exists tani_onbellek/);
    assert.match(goc, /add column if not exists durdur boolean/);
    assert.match(goc, /add column if not exists gunluk_tavan/);
    assert.match(goc, /revoke all on table tani_kosu, tani_sonuc, tani_ayar, tani_sayac, tani_onbellek from anon, authenticated;/);
    assert.match(goc, /tani_imza_dogru\('hak\|'/);
  });
}

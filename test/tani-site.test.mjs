// =============================================================================
// /api/tani-site testi — saf çözümleme (cozumle) + SSRF kalkanı + uç davranışı.
//   node --test test/tani-site.test.mjs
// Ağ YOK: DNS gereken yerde sahte çözücü enjekte edilir; IP/özel ad girdileri zaten ağa çıkmaz.
// Her "yeşil" denetimin karşı örneği de var (CLAUDE.md §4): eşleşmemesi gerekenler yazıldı.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const tani = require('../api/tani-site.js');
const { cozumle, normalle, ozelAdresMi, adresDenetle, platformBul, robotsCozumle, sosyalYanit } = tani;

const oku = (ad) => fs.readFileSync(path.join(KLASOR, 'fixtures', 'tani-site', ad), 'utf8');
const ZENGIN = oku('zengin.html').replace('</footer>', '<p>© 2025 Gül Diş Ltd. Şti. Tüm hakları saklıdır.</p></footer>');   // kurumsal iz var: 'kurumsal_kimlik' bulgusu çıkmaz
const BOS = oku('bos.html');
const GRAPH = oku('graph.html');

const SITEMAP = '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://a.example/</loc></url></urlset>';
const TAM_EKLER = {
  girilen: 'guldis.example',
  son_adres: 'https://www.guldis.example/',
  durum_kodu: 200, sure_ms: 420, bayt: 9000,
  robots_metni: 'User-agent: *\nAllow: /\n',
  llms_metni: '# Gül Diş\n> Kadıköy diş kliniği',
  sitemap_metni: SITEMAP,
};
const kodlar = (s) => s.bulgular.map((b) => b.kod);

// ---------------------------------------------------------------------------
// Platform eşleme
// ---------------------------------------------------------------------------
test('platform eşleme: alan adı tablosu', () => {
  const tablo = [
    ['https://wa.me/905321234567', 'whatsapp'],
    ['https://api.whatsapp.com/send?phone=905321234567', 'whatsapp'],
    ['https://maps.google.com/?q=kadikoy', 'google_harita'],
    ['https://www.google.com/maps/place/Gul+Dis', 'google_harita'],
    ['https://www.google.com.tr/maps/place/Gul+Dis', 'google_harita'],
    ['https://goo.gl/maps/AbC123', 'google_harita'],
    ['https://maps.app.goo.gl/AbC123', 'google_harita'],
    ['https://g.page/guldis', 'google_isletme'],
    ['https://business.google.com/n/123', 'google_isletme'],
    ['https://apps.apple.com/tr/app/guldis/id123', 'app_store'],
    ['https://play.google.com/store/apps/details?id=a.b', 'google_play'],
    ['https://www.instagram.com/guldis/', 'instagram'],
    ['https://m.facebook.com/guldis', 'facebook'],
    ['https://twitter.com/guldis', 'x'],
    ['https://x.com/guldis', 'x'],
    ['https://www.youtube.com/@guldis', 'youtube'],
    ['https://tr.linkedin.com/company/guldis', 'linkedin'],
    ['https://www.tiktok.com/@guldis', 'tiktok'],
    ['https://t.me/guldis', 'telegram'],
    ['https://www.yemeksepeti.com/restaurant/abc', 'yemeksepeti'],
    ['https://www.trendyol.com/magaza/guldis-m-1', 'trendyol'],
    ['https://www.hepsiburada.com/magaza/guldis', 'hepsiburada'],
    ['https://www.amazon.com.tr/s?me=A1', 'amazon'],
    ['https://www.n11.com/magaza/guldis', 'n11'],
    ['https://www.sahibinden.com/guldis', 'sahibinden'],
    ['https://getir.com/yemek/restoran/guldis', 'getir'],
  ];
  for (const [url, beklenen] of tablo) assert.equal(platformBul(url), beklenen, url);
});

test('platform eşleme: karşı örnekler (paylaşım düğmesi, kök sayfa, benzer ad)', () => {
  assert.equal(platformBul('https://www.facebook.com/sharer/sharer.php?u=x'), null);
  assert.equal(platformBul('https://twitter.com/intent/tweet?text=x'), null);
  assert.equal(platformBul('https://www.instagram.com/'), null);          // hesap yolu yok
  assert.equal(platformBul('https://notinstagram.com/guldis'), null);      // sonek tuzağı
  assert.equal(platformBul('https://max.com/guldis'), null);               // x.com ile karışmaz
  assert.equal(platformBul('https://ornek.com/instagram.com/guldis'), null);
  assert.equal(platformBul('mailto:a@b.com'), null);
  assert.equal(platformBul('/iletisim', 'https://a.example/'), null);
});

// ---------------------------------------------------------------------------
// Çözümleme: zengin işletme sayfası
// ---------------------------------------------------------------------------
test('zengin sayfa: kimlik (JSON-LD adı, dil, şehir, adres)', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  assert.equal(s.ok, true);
  assert.equal(s.surum, 'tani-site-1');
  assert.equal(s.kimlik.ad, 'Gül Diş Kliniği');
  assert.equal(s.kimlik.dil, 'tr');
  assert.equal(s.kimlik.sehir, 'Kadıköy');
  assert.equal(s.kimlik.adres, 'Moda Cad. No:12, Kadıköy, İstanbul');
  assert.match(s.kimlik.aciklama, /implant/);
  assert.equal(s.teknik.baslik, 'Gül Diş Kliniği | Kadıköy Diş Hekimi');
  assert.equal(s.teknik.h1, "Kadıköy'de güvenle diş tedavisi");
  assert.equal(s.teknik.viewport, true);
});

test('zengin sayfa: telefon normalleşir, tekilleşir; fiyat ve yıl telefon sayılmaz', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  assert.deepEqual(s.kimlik.telefonlar, ['+902165551234', '+905321234567']);
  // karşı örnek: "1.250,00 TL" ve "2024" hiçbir numaraya dönüşmedi
  assert.ok(s.kimlik.telefonlar.every((t) => /^\+90[2-5]\d{9}$/.test(t)));
});

test('zengin sayfa: e-posta mailto + JSON-LD tekilleşir', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  assert.deepEqual(s.kimlik.epostalar, ['bilgi@guldis.example']);
});

test('zengin sayfa: izler (bağlantı, JSON-LD sameAs, gömülü harita); paylaşım ve yorum içindekiler yok', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  const bul = (p, n) => s.izler.find((x) => x.platform === p && x.nereden === n);
  assert.ok(bul('whatsapp', 'baglanti'));
  assert.ok(bul('instagram', 'baglanti'));
  assert.ok(bul('facebook', 'baglanti'));
  assert.ok(bul('google_harita', 'baglanti'), 'maps.app.goo.gl');
  assert.ok(bul('google_harita', 'gomulu'), 'iframe harita');
  assert.ok(bul('google_isletme', 'baglanti'));
  assert.ok(bul('google_play', 'baglanti'));
  assert.ok(bul('linkedin', 'jsonld_sameAs'));
  assert.ok(!s.izler.some((x) => x.platform === 'tiktok'), 'HTML yorumundaki bağlantı sayılmaz');
  assert.ok(!s.izler.some((x) => /sharer/.test(x.url)), 'paylaşım düğmesi sayılmaz');
  assert.equal(s.izler.filter((x) => x.platform === 'instagram').length, 1, 'kök instagram bağlantısı hesap değil');
});

test('zengin sayfa: JSON-LD türü, analitik, form, randevu', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  assert.deepEqual(s.teknik.jsonld_turleri.filter((x) => x === 'Dentist'), ['Dentist']);
  assert.ok(s.teknik.jsonld_turleri.includes('PostalAddress'));
  assert.deepEqual(s.teknik.analitik, ['google_analitik', 'meta_piksel']);
  assert.equal(s.teknik.form_var, true);
  assert.equal(s.teknik.randevu_var, true);
});

test('zengin sayfa + tam ekler: bulgu yok, tek_sey olcum-ac', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  assert.deepEqual(s.bulgular, []);
  assert.equal(s.tek_sey.kod, 'olcum-ac');
  assert.match(s.tek_sey.neden, /^Siten temel kontrollerden geçti; asıl kaçak arama ve yapay zekâ cevaplarında, onu ölçmek gerekiyor$/);
  assert.equal(s.site.https, true);
  assert.equal(s.site.kok, 'guldis.example');
  assert.equal(s.teknik.robots.var, true);
  assert.equal(s.teknik.llms_txt, true);
  assert.equal(s.teknik.sitemap, true);
});

// ---------------------------------------------------------------------------
// JSON-LD @graph
// ---------------------------------------------------------------------------
test('@graph: türler, işletme adı (WebSite adı değil), telefon, e-posta, sameAs', () => {
  const s = cozumle(GRAPH, { ...TAM_EKLER, son_adres: 'https://lale.example/' });
  assert.deepEqual(s.teknik.jsonld_turleri.slice(0, 3), ['WebSite', 'BreadcrumbList', 'BeautySalon']);
  for (const tur of ['LocalBusiness', 'ListItem', 'PostalAddress']) assert.ok(s.teknik.jsonld_turleri.includes(tur), tur);
  assert.equal(s.kimlik.ad, 'Lale Güzellik Salonu');
  assert.equal(s.kimlik.sehir, 'Çankaya');
  assert.deepEqual(s.kimlik.telefonlar, ['+903125550011']);
  assert.deepEqual(s.kimlik.epostalar, ['merhaba@lale.example']);
  assert.ok(s.izler.some((x) => x.platform === 'instagram' && x.nereden === 'jsonld_sameAs'));
  assert.ok(s.izler.some((x) => x.platform === 'google_harita' && x.nereden === 'jsonld_sameAs'));
  assert.ok(!kodlar(s).includes('jsonld'), 'işletme türü var → jsonld bulgusu yok');
  assert.ok(!kodlar(s).includes('telefon'), 'telefon JSON-LD den geldi');
  assert.ok(!kodlar(s).includes('google_harita'), 'harita sameAs den geldi');
});

test('@graph: boş fixture ile karşılaştır: aynı bulgular geri gelir', () => {
  const s = cozumle(GRAPH, { ...TAM_EKLER, son_adres: 'https://lale.example/' });
  assert.deepEqual(kodlar(s), ['baslik', 'meta', 'form', 'analitik', 'kurumsal_kimlik'].filter((k) => kodlar(s).includes(k)));
  assert.ok(kodlar(s).includes('kurumsal_kimlik'));   // GRAPH'ta legalName ve © yok
  assert.ok(kodlar(s).includes('meta'));
  assert.ok(kodlar(s).includes('form'));
  assert.ok(kodlar(s).includes('analitik'));
});

test('JSON-LD var ama işletme türü yok: ayrı kanıt metni', () => {
  const html = '<html><head><script type="application/ld+json">{"@type":"WebSite","name":"X"}</script></head></html>';
  const s = cozumle(html, TAM_EKLER);
  const b = s.bulgular.find((x) => x.kod === 'jsonld');
  assert.ok(b);
  assert.match(b.kanit, /WebSite/);
  assert.equal(b.agirlik, 'yuksek');
});

test('bozuk JSON-LD patlatmaz', () => {
  const html = '<script type="application/ld+json">{bozuk,</script><title>Bir Başlık Var</title>';
  const s = cozumle(html, TAM_EKLER);
  assert.equal(s.teknik.jsonld_turleri.length, 0);
  assert.ok(kodlar(s).includes('jsonld'));
});

// ---------------------------------------------------------------------------
// Boş sayfa
// ---------------------------------------------------------------------------
test('boş sayfa: ölçülenlere dayanan bulgular, hepsinde kanıt', () => {
  const s = cozumle(BOS, { girilen: 'bos.example', son_adres: 'https://bos.example/', durum_kodu: 200, sure_ms: 100, bayt: 90 });
  for (const kod of ['viewport', 'telefon', 'google_harita', 'jsonld', 'baslik', 'meta', 'form', 'analitik', 'sitemap', 'sosyal', 'llms']) {
    assert.ok(kodlar(s).includes(kod), kod);
  }
  assert.ok(!kodlar(s).includes('https'));
  assert.ok(!kodlar(s).includes('agir_sayfa'));
  for (const b of s.bulgular) {
    assert.ok(b.kanit && b.kanit.length > 3, b.kod + ' kanıtsız');
    assert.ok(['yuksek', 'orta', 'dusuk'].includes(b.agirlik));
  }
  assert.equal(s.kimlik.ad, '');
  assert.deepEqual(s.izler, []);
  assert.equal(s.tek_sey.kod, 'viewport');
});

test('ağırlık sırası: yüksekler önce, düşük en sonda', () => {
  const s = cozumle(BOS, { son_adres: 'http://bos.example/' });
  const rank = { yuksek: 0, orta: 1, dusuk: 2 };
  for (let i = 1; i < s.bulgular.length; i += 1) {
    assert.ok(rank[s.bulgular[i - 1].agirlik] <= rank[s.bulgular[i].agirlik]);
  }
  assert.equal(s.bulgular[s.bulgular.length - 1].kod, 'llms');
});

// ---------------------------------------------------------------------------
// robots.txt
// ---------------------------------------------------------------------------
test('robots: GPTBot ve ClaudeBot yasak, öbürleri izinli (çok User-agent satırlı grup)', () => {
  const r = robotsCozumle([
    '# yapay zekâ botları',
    'User-agent: GPTBot',
    'User-agent: ClaudeBot  # aynı grup',
    'Disallow: /',
    '',
    'User-agent: *',
    'Disallow: /admin',
    'Sitemap: https://a.example/sitemap.xml',
  ].join('\n'));
  assert.equal(r.var, true);
  assert.deepEqual(r.ai_yasak, ['GPTBot', 'ClaudeBot']);
  assert.ok(r.ai_izinli.includes('PerplexityBot'));
  assert.ok(r.ai_izinli.includes('CCBot'));
  assert.ok(!r.ai_izinli.includes('GPTBot'));
  assert.equal(r.sitemap, true);
});

test('robots: kendi grubu olmayan bot * grubuna uyar; Disallow: /admin yasak sayılmaz', () => {
  const hepsi = robotsCozumle('User-agent: *\nDisallow: /\n');
  assert.equal(hepsi.ai_yasak.length, 9);
  const kismi = robotsCozumle('User-agent: *\nDisallow: /admin\nUser-agent: CCBot\nDisallow: /\n');
  assert.deepEqual(kismi.ai_yasak, ['CCBot']);
  const acik = robotsCozumle('User-agent: GPTBot\nDisallow:\n');
  assert.deepEqual(acik.ai_yasak, []);
  assert.ok(acik.ai_izinli.includes('GPTBot'));
});

test('robots: HTML dönen (200 ama sayfa) ya da boş dosya robots sayılmaz', () => {
  assert.equal(robotsCozumle('<!doctype html><html><body>404</body></html>').var, false);
  assert.equal(robotsCozumle('').var, false);
  assert.equal(robotsCozumle(null).var, false);
  assert.deepEqual(robotsCozumle('<html>').ai_yasak, []);
});

test('ai_yasak bulgusu: yüksek ağırlık, kanıt botları sayar; metinde yasak kelime yok', () => {
  const s = cozumle(ZENGIN, { ...TAM_EKLER, robots_metni: 'User-agent: GPTBot\nDisallow: /\n' });
  assert.deepEqual(kodlar(s), ['ai_yasak']);
  assert.equal(s.bulgular[0].agirlik, 'yuksek');
  assert.match(s.bulgular[0].kanit, /GPTBot/);
  assert.equal(s.tek_sey.kod, 'ai_yasak');
});

test('robots.txt yoksa ai_yasak ve ai_izinli boş kalır (uydurma yok)', () => {
  const s = cozumle(ZENGIN, { ...TAM_EKLER, robots_metni: null });
  assert.deepEqual(s.teknik.robots, { var: false, ai_yasak: [], ai_izinli: [] });
  assert.ok(!kodlar(s).includes('ai_yasak'));
});

test('sitemap: robots.txt içindeki Sitemap satırı da sayılır; HTML dönen sitemap sayılmaz', () => {
  const a = cozumle(ZENGIN, { ...TAM_EKLER, sitemap_metni: null, robots_metni: 'User-agent: *\nSitemap: https://a.example/s.xml' });
  assert.equal(a.teknik.sitemap, true);
  const b = cozumle(ZENGIN, { ...TAM_EKLER, sitemap_metni: '<!doctype html><html></html>', robots_metni: null });
  assert.equal(b.teknik.sitemap, false);
  assert.ok(kodlar(b).includes('sitemap'));
});

// ---------------------------------------------------------------------------
// tek_sey sırası: https > viewport > telefon > google_harita > jsonld > ai_yasak > baslik > meta > form > analitik > sitemap > sosyal > llms
// ---------------------------------------------------------------------------
function sayfa(o) {
  return [
    '<!doctype html><html lang="tr"><head>',
    o.baslik ? '<title>Gül Diş Kliniği Kadıköy</title>' : '',
    o.viewport ? '<meta name="viewport" content="width=device-width">' : '',
    o.meta ? '<meta name="description" content="Kadıköy diş kliniği">' : '',
    o.jsonld ? '<script type="application/ld+json">{"@type":"Dentist","name":"Gül"}</script>' : '',
    o.analitik ? '<script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>' : '',
    '</head><body>',
    o.baslik ? '<h1>Kadıköy diş kliniği</h1>' : '',
    o.tel ? '<a href="tel:+902165551234">Ara</a>' : '',
    o.harita ? '<a href="https://maps.app.goo.gl/x1">Yol</a>' : '',
    o.form ? '<form></form>' : '',
    o.sosyal ? '<a href="https://www.instagram.com/guldis">ig</a>' : '',
    o.kurumsal ? '<footer>© 2025 Gül Diş A.Ş.</footer>' : '',
    '</body></html>',
  ].join('\n');
}
test('tek_sey: sabit öncelik merdiveni, her basamakta bir eksik giderilir', () => {
  const o = {};
  const ek = (https = true, robots = null, sitemap = null, llms = null) => ({
    son_adres: (https ? 'https' : 'http') + '://a.example/', sure_ms: 100, bayt: 500,
    robots_metni: robots, sitemap_metni: sitemap, llms_metni: llms,
  });
  const kos = (...a) => cozumle(sayfa(o), ek(...a)).tek_sey.kod;
  assert.equal(kos(false), 'https');
  assert.equal(kos(true), 'viewport');
  o.viewport = true;  assert.equal(kos(), 'telefon');
  o.tel = true;       assert.equal(kos(), 'google_harita');
  o.harita = true;    assert.equal(kos(), 'jsonld');
  o.jsonld = true;
  assert.equal(kos(true, 'User-agent: ClaudeBot\nDisallow: /'), 'ai_yasak');
  assert.equal(kos(), 'baslik');
  o.baslik = true;    assert.equal(kos(), 'meta');
  o.meta = true;      assert.equal(kos(), 'form');
  o.form = true;      assert.equal(kos(), 'analitik');
  o.analitik = true;  assert.equal(kos(), 'sitemap');
  assert.equal(kos(true, null, SITEMAP), 'sosyal');
  o.sosyal = true;
  assert.equal(kos(true, null, SITEMAP), 'kurumsal_kimlik');
  o.kurumsal = true;
  assert.equal(kos(true, null, SITEMAP), 'llms');
  const bitti = cozumle(sayfa(o), ek(true, null, SITEMAP, 'llms içeriği'));
  assert.equal(bitti.tek_sey.kod, 'olcum-ac');
  assert.deepEqual(bitti.bulgular, []);
});

test('tek_sey: https yokken diğer yüksekler beklemez; ağır sayfa ve yavaş yanıt orta bulgu', () => {
  const s = cozumle(BOS, { son_adres: 'http://a.example/' });
  assert.equal(s.tek_sey.kod, 'https');
  assert.equal(s.site.https, false);
  const agir = cozumle(ZENGIN, { ...TAM_EKLER, bayt: 4 * 1024 * 1024 });
  assert.deepEqual(kodlar(agir), ['agir_sayfa']);
  const yavas = cozumle(ZENGIN, { ...TAM_EKLER, sure_ms: 3500 });
  assert.deepEqual(kodlar(yavas), ['agir_sayfa']);
  assert.equal(yavas.bulgular[0].agirlik, 'orta');
});

// ---------------------------------------------------------------------------
// Telefon, analitik, form, randevu, başlık ayrıntıları
// ---------------------------------------------------------------------------
test('telefon kalıpları: eşleşenler ve eşleşmemesi gerekenler', () => {
  const tel = (metin) => cozumle('<p>' + metin + '</p>', TAM_EKLER).kimlik.telefonlar;
  assert.deepEqual(tel('Ara: 0532 123 45 67'), ['+905321234567']);
  assert.deepEqual(tel('Ara: +90 (532) 123-45-67'), ['+905321234567']);
  assert.deepEqual(tel('Ara: 0 216 555 12 34'), ['+902165551234']);
  assert.deepEqual(tel('Ara: 0090 532 1234567'), ['+905321234567']);
  assert.deepEqual(tel('Sipariş no 20240512345678'), []);            // uzun sayı
  assert.deepEqual(tel('1.250,00 TL · 12.05.2024'), []);
  assert.deepEqual(tel('Kod 123 456'), []);
});

test('tel: bağlantısı biçimleri ve WhatsApp telefon yerine geçer', () => {
  const s = cozumle('<a href="tel:0532%20123%2045%2067">x</a><a href="tel:+4930123456">de</a>', TAM_EKLER);
  assert.deepEqual(s.kimlik.telefonlar, ['+905321234567', '+4930123456']);
  const w = cozumle('<a href="https://wa.me/905321234567">w</a>', TAM_EKLER);
  assert.ok(!kodlar(w).includes('telefon'), 'WhatsApp var → telefon bulgusu yok');
  assert.ok(kodlar(cozumle('<p>merhaba</p>', TAM_EKLER)).includes('telefon'));
});

test('analitik izleri', () => {
  const izle = (h) => cozumle(h, TAM_EKLER).teknik.analitik;
  assert.deepEqual(izle('<script src="https://www.clarity.ms/tag/abc"></script>'), ['clarity']);
  assert.deepEqual(izle('<script>fbq("init","1")</script>'), ['meta_piksel']);
  assert.deepEqual(izle('<script src="https://static.hotjar.com/c/hotjar-1.js"></script>'), ['hotjar']);
  assert.deepEqual(izle('<script src="https://mc.yandex.ru/metrika/tag.js"></script>'), ['yandex']);
  assert.deepEqual(izle('<script src="https://analytics.tiktok.com/i18n/pixel/events.js"></script>'), ['tiktok_piksel']);
  assert.deepEqual(izle('<!-- <script src="https://www.googletagmanager.com/gtm.js"></script> -->'), []);
  assert.deepEqual(izle('<p>merhaba</p>'), []);
});

test('form ve randevu: calendly, rezervasyon bağlantısı; script içindeki "booking" sayılmaz', () => {
  const f = (h) => { const t = cozumle(h, TAM_EKLER).teknik; return [t.form_var, t.randevu_var]; };
  assert.deepEqual(f('<form action="/x"></form>'), [true, false]);
  assert.deepEqual(f('<a href="https://calendly.com/gul/30dk">x</a>'), [false, true]);
  assert.deepEqual(f('<a href="/REZERVASYON">x</a>'), [false, true]);
  assert.deepEqual(f('<script>var booking = 1;</script><p>merhaba</p>'), [false, false]);
});

test('başlık ve ad: og:site_name, başlıktan ad çıkarma, ana sayfa öneki atlanır', () => {
  const ad = (h) => cozumle(h, TAM_EKLER).kimlik.ad;
  assert.equal(ad('<meta property="og:site_name" content="Gül Diş"><title>Gül Diş Kliniği | Kadıköy</title>'), 'Gül Diş');
  assert.equal(ad('<title>Gül Diş Kliniği | Kadıköy</title>'), 'Gül Diş Kliniği');
  assert.equal(ad('<title>Gül Diş Kliniği - Kadıköy diş hekimi</title>'), 'Gül Diş Kliniği');
  assert.equal(ad('<title>ANA SAYFA | Gül Diş</title>'), 'Gül Diş');
  assert.equal(ad('<title>İyi-Sağlık Kliniği</title>'), 'İyi-Sağlık Kliniği');   // bitişik tire ayırıcı değil
  const k = cozumle('<title>Kısa</title><h1></h1>', TAM_EKLER).bulgular.find((b) => b.kod === 'baslik');
  assert.match(k.kanit, /Kısa/);
});

test('HTML varlıkları ve bozuk/sonsuz girdiler patlatmaz', () => {
  const s = cozumle('<title>Gül &amp; Ortakları Kliniği</title><h1>Dişçi &#350;ube</h1>', TAM_EKLER);
  assert.equal(s.teknik.baslik, 'Gül & Ortakları Kliniği');
  assert.equal(s.teknik.h1, 'Dişçi Şube');
  const buyuk = '<a '.repeat(100000) + '<script>' + '<!--'.repeat(50000);
  const t0 = Date.now();
  const k = cozumle(buyuk, TAM_EKLER);
  assert.ok(Date.now() - t0 < 2000, 'doğrusal sürede biter');
  assert.equal(k.ok, true);
  assert.equal(cozumle(null, TAM_EKLER).ok, true);
  assert.equal(cozumle(undefined).ok, true);
});

// ---------------------------------------------------------------------------
// Görünür metin kuralı
// ---------------------------------------------------------------------------
test('14 bulgunun görünür başlık ve tek satırı METIN-TASLAK ile aynı (30 Kas 2026); ölçülenin ötesine geçen cümle yok', () => {
  const bul = (s, kod) => s.bulgular.find((b) => b.kod === kod);
  const bos = cozumle(BOS, { girilen: 'bos.example', son_adres: 'http://bos.example/', durum_kodu: 200, sure_ms: 100, bayt: 90, robots_metni: 'User-agent: GPTBot\nDisallow: /\n' });
  const beklenen = {
    https: ['Tarayıcı siteni “güvenli değil” diye gösteriyor', 'Siten kilitli bağlantıyla (https) açılmıyor; bu uyarıyı gören müşteri sana güvenmekte zorlanır.'],
    viewport: ['Siten telefona göre ayarlanmamış', 'Telefondan açan müşteri yazıyı küçük, sayfayı bozuk görür.'],
    telefon: ['Seni arayacak numara görünmüyor', 'Sitende dokununca arayan bir numara ya da WhatsApp yolu yok; müşteri sana kısa yoldan ulaşamıyor.'],
    google_harita: ['Sitende Google Haritalar izi yok', 'Yakında arayan müşteri haritaya bakar; siten oradaki kaydına bağlanmıyor.'],
    jsonld: ['Google ve yapay zekâ işletmeni tanıyamıyor', 'Sayfanda işletmenin adını, işini ve yerini makinenin okuyacağı biçimde anlatan bölüm (yapılandırılmış veri) yok.'],
    ai_yasak: ['Yapay zekâ arama botlarına kapın kapalı', 'Sitenin tarama kuralları GPTBot botlarını geri çeviriyor; yapay zekâ cevaplarında adın geçemez.'],
    baslik: ['Sayfanın adı ya da ana başlığı eksik', 'Aramada ve sayfanın tepesinde ilk görünen satır boş ya da çok kısa; müşteri kim olduğunu anlamıyor.'],
    meta: ["Google'da adının altında görünen açıklama yok", 'Arama sonucunda seni anlatan satırı sen yazmamışsın; Google sayfandan kendi seçtiği bir parçayı gösteriyor.'],
    form: ['Sana yazacak ya da randevu alacak yer yok', 'Müşteri sayfadan ayrılmadan mesaj bırakamıyor, randevu alamıyor.'],
    analitik: ['Siteye kimin, nereden geldiğini ölçmüyorsun', 'Hangi yolun müşteri getirdiğini görmeden neyi büyüteceğini seçemezsin.'],
    sitemap: ['Google sayfalarının listesini bulamıyor', 'Site haritası (sitemap.xml) yok; arama motoru bazı sayfalarını hiç görmeyebilir.'],
    sosyal: ['Sitende sosyal medya bağlantın yok', 'Müşteri seni Instagram ya da başka bir hesapta doğrulayamıyor.'],
    llms: ['Yapay zekâya siteni özetleyen dosya (llms.txt) yok', 'Bu dosya tek başına seni cevaba sokmaz; yapay zekânın siteni kısa yoldan okumasını sağlar.'],
  };
  for (const [kod, [b, a]] of Object.entries(beklenen)) {
    const x = bul(bos, kod); assert.ok(x, kod + ' çıkmadı');
    assert.equal(x.baslik, b, kod + ' başlık'); assert.equal(x.aciklama, a, kod + ' açıklama');
  }
  // yavaş: süre yalnız ölçülen cevap süresiyse yazılır; bayt eşiği tek başına süre uydurmaz; eşik değerleri (3 MB, 3 saniye) görünür metinde yok
  const yavas = bul(cozumle(ZENGIN, { ...TAM_EKLER, sure_ms: 3500 }), 'agir_sayfa');
  assert.equal(yavas.baslik, 'Sayfan geç açılıyor');
  assert.equal(yavas.aciklama, 'Sayfa 3,5 saniyede açıldı; bekleyen müşteri neler sunduğunu görmeden gider.');
  const agir = bul(cozumle(ZENGIN, { ...TAM_EKLER, bayt: 5e6, sure_ms: 100 }), 'agir_sayfa');
  assert.equal(agir.aciklama, 'Sayfan geç açılıyor; bekleyen müşteri neler sunduğunu görmeden gider.');
  for (const x of [yavas, agir]) assert.doesNotMatch(x.baslik + ' ' + x.aciklama, /MB|3 saniye|ağır/);
  // harita: ölçüleni aşan "Yerel aramada görünmez" yok
  assert.doesNotMatch(bul(bos, 'google_harita').aciklama, /Yerel aramada/);
  // jsonld ikinci dal (işletme türü yok): aynı başlık, ölçülene dayalı satır
  const tur = bul(cozumle('<title>Gül Diş Kliniği Kadıköy</title><script type="application/ld+json">{"@type":"WebSite"}</script>', { son_adres: 'http://a.example/' }), 'jsonld');
  assert.equal(tur.baslik, 'Google ve yapay zekâ işletmeni tanıyamıyor'); assert.match(tur.aciklama, /işletmenin türünü anlatan bölüm yok/);
});

test('görünür metinlerde yasak kelime yok (robot, şef, istersen, dilersen; işletmenin müşterisi «müşteri», 9 Eki)', () => {
  const yasak = /robot|şef|istersen|dilersen/i   /* «müşteri» işletmenin kendi müşterisi için serbest (9 Eki KESİN; alici_geri) */;
  const tumu = [
    cozumle(BOS, { son_adres: 'http://bos.example/', robots_metni: 'User-agent: *\nDisallow: /\n' }),
    cozumle(GRAPH, TAM_EKLER),
    cozumle('<script type="application/ld+json">{"@type":"WebSite"}</script>', { son_adres: 'http://a.example/', bayt: 5e6, sure_ms: 9000 }),
    sosyalYanit('instagram.com/guldis', 'instagram', 'https://instagram.com/guldis'),
  ];
  for (const s of tumu) {
    for (const b of s.bulgular) {
      for (const alan of ['baslik', 'aciklama', 'kanit']) assert.doesNotMatch(b[alan], yasak, b.kod + '.' + alan);
    }
    assert.doesNotMatch(s.tek_sey.baslik + ' ' + s.tek_sey.neden, yasak);
  }
});

// ---------------------------------------------------------------------------
// Girdi normalleştirme + SSRF
// ---------------------------------------------------------------------------
test('girdi: şema eklenir, boşluk kırpılır, sorgu korunur, # atılır', () => {
  const n = normalle('  Ornek.com/hakkimizda?x=1#ust ');
  assert.equal(n.ok, true);
  assert.equal(n.url, 'https://ornek.com/hakkimizda?x=1');
  assert.equal(n.host, 'ornek.com');
  assert.equal(normalle('http://ornek.com:80/').ok, true);
  assert.equal(normalle('https://ornek.com:443/').ok, true);
  assert.equal(normalle('çiçek.com').url, 'https://' + new URL('https://çiçek.com').hostname + '/');   // IDN → punycode
  assert.match(normalle('çiçek.com').host, /^xn--/);
});

test('girdi reddi: boş, uzun, şema, kullanıcı:parola, port 8080', () => {
  assert.equal(normalle('').ok, false);
  assert.equal(normalle('   ').ok, false);
  assert.equal(normalle('a'.repeat(301) + '.com').ok, false);
  assert.equal(normalle('ornek com').ok, false);
  assert.equal(normalle('ftp://ornek.com').ok, false);
  assert.equal(normalle('file:///etc/passwd').ok, false);
  assert.equal(normalle('javascript:alert(1)').ok, false);
  assert.equal(normalle('data:text/html,x').ok, false);
  assert.equal(normalle('https://kullanici:parola@ornek.com').ok, false);
  assert.equal(normalle('https://kullanici@ornek.com').ok, false);
  assert.equal(normalle('ornek.com:8080').ok, false, 'port 8080');
  assert.equal(normalle('https://ornek.com:8443/').ok, false);
  assert.equal(normalle('http://ornek.com:22').ok, false);
  assert.equal(normalle('tek-kelime').ok, false, 'noktasız ad');
  assert.equal(normalle('ornek.123').ok, false, 'sayısal uzantı');
});

test('SSRF: özel, yerel ve ayrılmış IP girdileri reddedilir', () => {
  const reddedilen = [
    'http://127.0.0.1', 'http://127.0.0.1/', 'http://127.1', 'http://2130706433', 'http://0x7f.0.0.1',
    'http://10.0.0.5', 'http://172.16.0.1', 'http://172.31.255.255', 'http://192.168.1.1',
    'http://169.254.169.254/latest/meta-data/', 'http://100.64.0.1', 'http://0.0.0.0', 'http://0.1.2.3',
    'http://224.0.0.1', 'http://255.255.255.255', 'http://192.0.2.1',
    'http://[::1]', 'http://[::1]/', 'http://[::]', 'http://[fc00::1]', 'http://[fd12:3456::1]', 'http://[fe80::1]',
    'http://[::ffff:127.0.0.1]', 'http://[::ffff:7f00:1]', 'http://[::ffff:10.0.0.1]', 'http://[::ffff:169.254.169.254]',
    'http://[64:ff9b::7f00:1]', 'http://[2002:7f00:1::]', 'http://[2001:db8::1]', 'http://[ff02::1]',
    'http://localhost', 'http://localhost/admin', 'http://LOCALHOST.', 'http://app.localhost', 'http://yazici.local',
    'http://metadata.internal', 'localhost:8080', '127.0.0.1:80', '10.0.0.5', '[::1]',
  ];
  for (const g of reddedilen) assert.equal(normalle(g).ok, false, g);
});

test('SSRF karşı örnek: herkese açık adresler geçer', () => {
  for (const g of ['http://93.184.216.34', 'https://8.8.8.8/', 'http://172.15.0.1', 'http://172.32.0.1', 'http://100.63.0.1',
    'http://[2606:4700:4700::1111]', 'https://ornek.com', 'https://www.ornek.com.tr/a?b=1']) {
    assert.equal(normalle(g).ok, true, g);
  }
});

test('ozelAdresMi: doğrudan IP denetimi, çözülemeyen girdi kapalı arıza', () => {
  for (const ip of ['127.0.0.1', '10.0.0.5', '::1', '[::1]', '169.254.169.254', '::ffff:127.0.0.1', 'fe80::1%eth0', 'bozuk', '', null]) {
    assert.equal(ozelAdresMi(ip), true, String(ip));
  }
  for (const ip of ['93.184.216.34', '2606:4700:4700::1111', '::ffff:8.8.8.8']) {
    assert.equal(ozelAdresMi(ip), false, ip);
  }
});

test('adresDenetle: özel IP ve ad sorunsuz reddedilir, ağa çıkmaz', async () => {
  const cozucu = () => { throw new Error('çözücü çağrılmamalıydı'); };
  for (const u of ['http://127.0.0.1/', 'http://10.0.0.5/', 'http://[::1]/', 'http://169.254.169.254/', 'http://localhost/']) {
    await assert.rejects(adresDenetle(u, cozucu), (e) => e instanceof tani.AdresHatasi, u);
  }
});

test('adresDenetle: ad özel adrese çözülüyorsa reddedilir (DNS yeniden bağlama), karışık liste de', async () => {
  const ozel = async () => [{ address: '127.0.0.1', family: 4 }];
  await assert.rejects(adresDenetle('https://kurban.example.org/', ozel), (e) => e instanceof tani.AdresHatasi);
  const karisik = async () => [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.5', family: 4 }];
  await assert.rejects(adresDenetle('https://kurban.example.org/', karisik), (e) => e instanceof tani.AdresHatasi);
  const v6 = async () => [{ address: '::ffff:192.168.0.10', family: 6 }];
  await assert.rejects(adresDenetle('https://kurban.example.org/', v6), (e) => e instanceof tani.AdresHatasi);
  const temiz = async () => [{ address: '93.184.216.34', family: 4 }, { address: '2606:4700:4700::1111', family: 6 }];
  const liste = await adresDenetle('https://temiz.example.org/', temiz);
  assert.equal(liste.length, 2);
  const yok = async () => { const e = new Error('x'); e.code = 'ENOTFOUND'; throw e; };
  await assert.rejects(adresDenetle('https://yok.example.org/', yok), (e) => e instanceof tani.ErisimHatasi);
});

test('adresDenetle: aynı istekte aynı ad bir kez çözülür (önbellek)', async () => {
  let sayac = 0;
  const cozucu = async () => { sayac += 1; return [{ address: '93.184.216.34', family: 4 }]; };
  const onbellek = new Map();
  await adresDenetle('https://a.example.org/x', cozucu, undefined, onbellek);
  await adresDenetle('https://a.example.org/y', cozucu, undefined, onbellek);
  assert.equal(sayac, 1);
});

// ---------------------------------------------------------------------------
// Sosyal bağlantı girilince site çekilmez
// ---------------------------------------------------------------------------
test('Instagram, Facebook, Google Haritalar bağlantısı: "Web sitesi yok", tek_sey site kur', () => {
  for (const [g, p] of [
    ['instagram.com/guldis', 'instagram'],
    ['https://www.facebook.com/guldis', 'facebook'],
    ['https://maps.app.goo.gl/AbC123', 'google_harita'],
    ['https://www.google.com/maps/place/Gul+Dis', 'google_harita'],
  ]) {
    const n = normalle(g);
    assert.equal(n.ok, true, g);
    assert.equal(n.sosyal, p, g);
    const y = sosyalYanit(n.girilen, n.sosyal, n.url);
    assert.equal(y.ok, true);
    assert.equal(y.bulgular.length, 1);
    assert.equal(y.bulgular[0].baslik, 'Web sitesi yok');
    assert.equal(y.bulgular[0].agirlik, 'yuksek');
    assert.equal(y.tek_sey.kod, 'site_kur');
    assert.equal(y.izler[0].platform, p);
    assert.equal(y.izler[0].nereden, 'baglanti');
    assert.equal(y.site.girilen, g);
  }
  assert.equal(normalle('https://ornek.com').sosyal, null);
  assert.equal(normalle('https://www.linkedin.com/company/x').sosyal, null, 'yalnız instagram, facebook, harita');
});

// ---------------------------------------------------------------------------
// Uç davranışı (ağsız): yöntem, gövde, sel, SSRF, sosyal
// ---------------------------------------------------------------------------
function sahteRes() {
  const r = {
    statusCode: 0, basliklar: {}, govde: null,
    setHeader(k, v) { this.basliklar[k.toLowerCase()] = v; },
    end(s) { this.govde = JSON.parse(s); },
  };
  return r;
}
let ipSayaci = 0;
async function cagir(govde, secenek = {}) {
  ipSayaci += 1;
  const req = {
    method: secenek.yontem || 'POST',
    headers: { host: 'recla.app', 'x-forwarded-for': secenek.ip || ('198.51.100.' + ipSayaci), ...(secenek.basliklar || {}) },
    body: govde,
    socket: { remoteAddress: '198.51.100.250' },
  };
  const res = sahteRes();
  await tani(req, res);
  return res;
}

test('uç: yalnız POST (405 + Allow), her yanıt no-store', async () => {
  tani.selSifirla();
  const r = await cagir({}, { yontem: 'GET' });
  assert.equal(r.statusCode, 405);
  assert.equal(r.basliklar.allow, 'POST');
  assert.equal(r.govde.ok, false);
  const r2 = await cagir({ site: '' });
  assert.equal(r2.basliklar['cache-control'], 'no-store');
});

test('uç: SSRF girdileri 400 adres (ağa çıkmadan)', async () => {
  tani.selSifirla();
  for (const site of ['127.0.0.1', '10.0.0.5', '[::1]', '169.254.169.254', 'http://localhost', 'http://localhost:3000', 'ornek.com:8080',
    'http://[::ffff:127.0.0.1]', 'ftp://ornek.com', 'kullanici:parola@ornek.com']) {
    const r = await cagir({ site });
    assert.equal(r.statusCode, 400, site);
    assert.equal(r.govde.ok, false);
    assert.equal(r.govde.hata, 'adres');
    assert.ok(r.govde.mesaj.length > 3);
  }
});

test('uç: gövde hataları — bozuk 400, 2 KB üstü 413, site metin değilse 400', async () => {
  tani.selSifirla();
  assert.equal((await cagir('{bozuk')).statusCode, 400);
  assert.equal((await cagir({ site: 'a'.repeat(3000) })).statusCode, 413);
  assert.equal((await cagir('x'.repeat(3000))).statusCode, 413);
  assert.equal((await cagir({ site: 123 })).statusCode, 400);
  assert.equal((await cagir({})).statusCode, 400);
  assert.equal((await cagir([1])).statusCode, 400);
});

test('uç: başka köken 403', async () => {
  tani.selSifirla();
  const r = await cagir({ site: 'ornek.com' }, { basliklar: { origin: 'https://kotu.example' } });
  assert.equal(r.statusCode, 403);
});

test('uç: Instagram bağlantısı 200, site çekilmeden "Web sitesi yok"', async () => {
  tani.selSifirla();
  const r = await cagir({ site: 'https://www.instagram.com/guldis' });
  assert.equal(r.statusCode, 200);
  assert.equal(r.govde.ok, true);
  assert.equal(r.govde.surum, 'tani-site-1');
  assert.equal(r.govde.bulgular[0].baslik, 'Web sitesi yok');
  assert.equal(r.govde.tek_sey.kod, 'site_kur');
  for (const alan of ['site', 'kimlik', 'izler', 'teknik', 'bulgular', 'tek_sey', 'adimlar']) assert.ok(alan in r.govde, alan);
});

test('uç: IP başına 10 dakikada 20 istek, 21. istek 429 sel', async () => {
  tani.selSifirla();
  const ip = '203.0.113.77';
  for (let i = 1; i <= 20; i += 1) {
    const r = await cagir({ site: '127.0.0.1' }, { ip });
    assert.equal(r.statusCode, 400, 'istek ' + i);
  }
  const r = await cagir({ site: '127.0.0.1' }, { ip });
  assert.equal(r.statusCode, 429);
  assert.equal(r.govde.hata, 'sel');
  // başka IP etkilenmez
  assert.equal((await cagir({ site: '127.0.0.1' }, { ip: '203.0.113.78' })).statusCode, 400);
  tani.selSifirla();
});

test('sözleşme: yanıt alanları ve türleri', () => {
  const s = cozumle(ZENGIN, TAM_EKLER);
  assert.deepEqual(Object.keys(s), ['ok', 'surum', 'site', 'kimlik', 'izler', 'teknik', 'baglar', 'bulgular', 'tek_sey', 'adimlar']);
  assert.deepEqual(Object.keys(s.site), ['girilen', 'kok', 'son_adres', 'https', 'durum_kodu', 'sure_ms', 'bayt']);
  assert.deepEqual(Object.keys(s.kimlik), ['ad', 'aciklama', 'dil', 'sehir', 'telefonlar', 'epostalar', 'adres']);
  assert.deepEqual(Object.keys(s.teknik), ['baslik', 'h1', 'meta_aciklama', 'viewport', 'jsonld_turleri', 'robots', 'llms_txt',
    'sitemap', 'analitik', 'form_var', 'randevu_var']);
  assert.deepEqual(Object.keys(s.teknik.robots), ['var', 'ai_yasak', 'ai_izinli']);
  assert.deepEqual(Object.keys(s.baglar), ['sirket', 'markalar', 'alt_alanlar', 'kardes_siteler', 'kurumsal_kimlik_var']);
  for (const iz of s.izler) assert.deepEqual(Object.keys(iz), ['platform', 'url', 'nereden']);
  const b = cozumle(BOS, { son_adres: 'http://a.example/' });
  for (const x of b.bulgular) assert.deepEqual(Object.keys(x), ['kod', 'agirlik', 'baslik', 'aciklama', 'kanit']);
  assert.deepEqual(Object.keys(b.tek_sey), ['kod', 'baslik', 'neden']);
  assert.ok(Array.isArray(s.adimlar));
});


// =============================================================================
// Kör denetim düzeltmeleri
// =============================================================================
import http from 'node:http';
import zlib from 'node:zlib';

// ---- ölçülemedi ≠ yok -------------------------------------------------------
test('ölçülemedi: sitemap ve llms zaman aşımına uğradıysa "bulunamadı" bulgusu YAZILMAZ; ölçülüp yoksa yazılır', () => {
  const ek = { ...TAM_EKLER, sitemap_metni: undefined, llms_metni: undefined };
  const yok = cozumle(ZENGIN, ek);                                   // ölçülmüş ve yok
  assert.deepEqual(kodlar(yok).sort(), ['llms', 'sitemap']);
  const bilinmiyor = cozumle(ZENGIN, { ...ek, olculemedi: { sitemap: 'zaman_asimi', llms: 'sunucu_hatasi' } });
  assert.deepEqual(kodlar(bilinmiyor), []);
  assert.equal(bilinmiyor.tek_sey.kod, 'olcum-ac');
  assert.match(bilinmiyor.tek_sey.neden, /ölçülemeyen: site haritası, llms\.txt/);
  assert.match(bilinmiyor.tek_sey.neden, /^Siten temel kontrollerden geçti/);
});

test('ölçülemedi: tarama kuralları çekilemediyse ai_yasak uydurulmaz, site haritası da "yok" denmez', () => {
  const ek = { ...TAM_EKLER, robots_metni: undefined, sitemap_metni: undefined, olculemedi: { robots: 'zaman_asimi' } };
  const s = cozumle(ZENGIN, ek);
  assert.deepEqual(kodlar(s), []);
  assert.equal(s.teknik.robots.var, false);
  assert.deepEqual(s.teknik.robots.ai_yasak, []);
  // sitemap ölçüldü ve geçerli: robots ölçülemese de "var"
  assert.deepEqual(kodlar(cozumle(ZENGIN, { ...ek, sitemap_metni: SITEMAP })), []);
});

test('yanSonuc: 404/HTML = yok; zaman aşımı, bağlantı, 5xx, 403/429 = ölçülemedi', () => {
  const { yanSonuc, ErisimHatasi, AdresHatasi } = tani;
  const y = (durum, tur = 'text/plain') => ({ deger: { durum, basliklar: { 'content-type': tur }, govde: Buffer.from('User-agent: *') }, hata: null });
  assert.deepEqual(yanSonuc(y(200)), { durum: 'tamam', metin: 'User-agent: *', olculemedi: false });
  assert.equal(yanSonuc(y(404)).olculemedi, false);
  assert.equal(yanSonuc(y(404)).durum, 'yok');
  assert.equal(yanSonuc(y(410)).durum, 'yok');
  assert.equal(yanSonuc(y(200, 'text/html; charset=utf-8')).durum, 'yok');
  assert.equal(yanSonuc(y(200, 'text/html')).olculemedi, false);
  for (const [k, beklenen] of [[500, 'sunucu_hatasi'], [503, 'sunucu_hatasi'], [403, 'engellendi'], [429, 'engellendi'], [401, 'engellendi'], [302, 'yonlendirme']]) {
    const r = yanSonuc(y(k));
    assert.equal(r.olculemedi, true, String(k));
    assert.equal(r.durum, beklenen, String(k));
    assert.equal(r.metin, null);
  }
  assert.deepEqual(yanSonuc({ hata: new ErisimHatasi('x', 'zaman_asimi') }), { durum: 'zaman_asimi', metin: null, olculemedi: true });
  assert.equal(yanSonuc({ hata: new ErisimHatasi('x', 'baglanti') }).durum, 'baglanti_hatasi');
  assert.equal(yanSonuc({ hata: new AdresHatasi('x') }).durum, 'adres_engellendi');
});

// ---- uç: sahte çekici ile (ağsız) ------------------------------------------
const { _ic: ic, ErisimHatasi, AdresHatasi } = tani;
async function sahteIle(getirFn, govde, fn) {
  const eskiGetir = ic.getir;
  const eskiCozucu = ic.cozucu;
  ic.getir = getirFn;
  ic.cozucu = async () => [{ address: '93.184.216.34', family: 4 }];
  tani.selSifirla();
  try { return await fn(await cagir(govde)); } finally { ic.getir = eskiGetir; ic.cozucu = eskiCozucu; }
}
const cevap = (adres, durum, tur, metin, ekstra = {}) => ({
  durum, basliklar: { 'content-type': tur }, govde: Buffer.from(metin), kesildi: false, bayt: Buffer.byteLength(metin),
  sure_ms: 40, son_adres: adres, ...ekstra,
});

test('uç: şemasız adres https ile düşerse http denenir; https=false ve "https" bulgusu hatayı kanıtta söyler', async () => {
  const istekler = [];
  const getirFn = async (adres) => {
    istekler.push(adres);
    if (adres.startsWith('https:')) throw new ErisimHatasi('Sitenin güvenlik sertifikası geçersiz.', 'sertifika');
    if (adres.endsWith('/robots.txt')) return cevap(adres, 404, 'text/plain', 'yok');
    if (adres.endsWith('/sitemap.xml')) return cevap(adres, 200, 'application/xml', SITEMAP);
    if (adres.endsWith('/llms.txt')) return cevap(adres, 404, 'text/plain', 'yok');
    return cevap(adres, 200, 'text/html; charset=utf-8', ZENGIN);
  };
  await sahteIle(getirFn, { site: 'eski-site.com' }, (r) => {
    assert.equal(r.statusCode, 200);
    assert.equal(r.govde.site.https, false);
    assert.equal(r.govde.site.son_adres, 'http://eski-site.com/');
    const h = r.govde.bulgular.find((b) => b.kod === 'https');
    assert.ok(h, 'https bulgusu');
    assert.match(h.kanit, /^https bağlantısı kurulamadı: Sitenin güvenlik sertifikası geçersiz\./);
    assert.equal(r.govde.tek_sey.kod, 'https');
    assert.equal(r.govde.adimlar[0].ad, 'https_deneme');
    assert.equal(r.govde.adimlar[0].durum, 'baglanti_hatasi');
    const ana = r.govde.adimlar.find((a) => a.ad === 'ana_sayfa');
    assert.equal(ana.durum, 'tamam');
  });
  assert.ok(istekler.some((a) => a === 'http://eski-site.com/'), 'http ana sayfa denendi');
});

test('uç: http yedeği yalnız şemasız girdide; açıkça https yazılırsa, zaman aşımında ve ad bulunamayınca denenmez', async () => {
  const hatalar = { sertifika: 'sertifika', zaman: 'zaman_asimi', ad: 'ad_bulunamadi' };
  for (const [girdi, neden, beklenenHttp] of [
    ['https://eski-site.com', hatalar.sertifika, false],
    ['eski-site.com', hatalar.zaman, false],
    ['eski-site.com', hatalar.ad, false],
    ['eski-site.com', 'baglanti_reddedildi', true],
  ]) {
    const istekler = [];
    await sahteIle(async (adres) => {
      istekler.push(adres);
      throw new ErisimHatasi('hata', neden);
    }, { site: girdi }, (r) => {
      assert.equal(r.statusCode, 422, girdi + ' ' + neden);
      assert.equal(r.govde.hata, 'ulasilamadi');
    });
    assert.equal(istekler.some((a) => a.startsWith('http:')), beklenenHttp, girdi + ' ' + neden);
  }
});

test('uç: ad özel adrese çözülüyorsa 400, ağa çıkmadan (yedek http denemesi de aynı denetimden geçer)', async () => {
  tani.selSifirla();
  const eskiCozucu = ic.cozucu;
  const eskiGetir = ic.getir;
  // gerçek getir kullanılır: ilk denetim temiz adres, çekim sırasında yönlendirme yok; burada yalnız denetimin ağa çıkmadığı sınanır
  ic.cozucu = async () => [{ address: '10.0.0.5', family: 4 }];
  ic.getir = eskiGetir;
  try {
    const r = await cagir({ site: 'iceri.example.com' });
    assert.equal(r.statusCode, 400);
    assert.equal(r.govde.hata, 'adres');
  } finally { ic.cozucu = eskiCozucu; }
});

test('uç: yan dosyalar zaman aşımı/5xx/404 → adimlar[].durum doğru, ölçülemeyen bulgu yazılmaz, 404 olan yazılır', async () => {
  const getirFn = async (adres) => {
    if (adres.endsWith('/robots.txt')) throw new ErisimHatasi('Site zamanında cevap vermedi.', 'zaman_asimi');
    if (adres.endsWith('/sitemap.xml')) return cevap(adres, 503, 'text/plain', 'hata');
    if (adres.endsWith('/llms.txt')) return cevap(adres, 404, 'text/plain', 'yok');
    return cevap(adres, 200, 'text/html', ZENGIN);
  };
  await sahteIle(getirFn, { site: 'https://guldis.example.com' }, (r) => {
    assert.equal(r.statusCode, 200);
    const d = Object.fromEntries(r.govde.adimlar.map((a) => [a.ad, a.durum]));
    assert.equal(d.robots, 'zaman_asimi');
    assert.equal(d.sitemap, 'sunucu_hatasi');
    assert.equal(d.llms, 'yok');
    assert.equal(d.ana_sayfa, 'tamam');
    for (const a of r.govde.adimlar) assert.equal(typeof a.ms, 'number');
    const k = r.govde.bulgular.map((b) => b.kod);
    assert.ok(!k.includes('sitemap'), 'ölçülemeyen sitemap yazılmadı');
    assert.ok(!k.includes('ai_yasak'));
    assert.ok(k.includes('llms'), 'ölçülüp 404 olan yazıldı');
  });
});

// ---- randevu izi: yanlış pozitifler -----------------------------------------
test('randevu: medical.com, physical.com ve booking.com otel bağlantısı randevu SAYILMAZ; araçlar ve kendi yolu sayılır', () => {
  const r = (h) => cozumle('<html>' + h + '</html>', TAM_EKLER).teknik.randevu_var;
  assert.equal(r('<a href="https://www.medical.com/x">x</a>'), false);
  assert.equal(r('<a href="https://physical.com/x">x</a>'), false);
  assert.equal(r('<a href="https://local.com/x">x</a>'), false);
  assert.equal(r('<a href="https://www.booking.com/hotel/tr/guldis.html">Otelimiz</a>'), false);
  assert.equal(r('<p>Bizi booking.com üzerinde bulabilirsiniz</p>'), false);
  assert.equal(r('<a href="https://baska-site.com/randevu">x</a>'), false);        // başka sitenin yolu sayılmaz
  assert.equal(r('<iframe src="https://calendly.com/gul"></iframe>'), true);
  assert.equal(r('<a href="https://app.cal.com/gul/30">x</a>'), true);
  assert.equal(r('<a href="https://cal.com/gul">x</a>'), true);
  assert.equal(r('<a href="/randevu-al">x</a>'), true);
  assert.equal(r('<a href="https://www.guldis.example/online-booking">x</a>'), true);
  // görünür metinde sözcük yetmez (3 Ara 2026 denetimi): yalnız araç, kendi yolu, form, düğme/bağlantı metni
  assert.equal(r('<p>ONLINE RANDEVU alın</p>'), false);
  assert.equal(r('<p>Masa REZERVASYON için arayın</p>'), false);
  assert.equal(r('<p>Online booking available</p>'), false);
  assert.equal(r('<p>Randevu almanıza gerek yok</p>'), false);                       // karşı örnek
  assert.equal(r('<h2>Randevu</h2><p>Rezervasyonlarınız için arayın</p>'), false);
  assert.equal(r('<a href="/iletisim">RANDEVU AL</a>'), true);                       // bağlantı metni
  assert.equal(r('<a href="#"><span>Online Rezervasyon</span></a>'), true);
  assert.equal(r('<a href="https://baska-site.com/x">Randevu al</a>'), false);       // başka siteye giden metin
  assert.equal(r('<a href="/iletisim">' + 'Randevu almanıza gerek yok, bizi arayın ve konuşalım hemen.'.repeat(2) + '</a>'), false);   // uzun metin düğme değil
  assert.equal(r('<button type="button">Randevu Al</button>'), true);
  assert.equal(r('<button>Gönder</button>'), false);
  assert.equal(r('<input type="submit" value="Rezervasyon yap">'), true);
  assert.equal(r('<form action="/randevu-talep"><input name="ad"></form>'), true);   // aksiyon
  assert.equal(r('<form action="https://baska-site.com/randevu"><input name="ad"></form>'), false);
  assert.equal(r('<form action="https://calendly.com/gul"><input name="ad"></form>'), true);
  assert.equal(r('<form id="randevu-formu"><input name="ad"></form>'), true);
  assert.equal(r('<form><input name="tarih" placeholder="Randevu tarihi"></form>'), true);
  assert.equal(r('<form><input name="ad"><textarea name="mesaj"></textarea><button>Gönder</button></form>'), false);   // sıradan iletişim formu
  assert.equal(r('<a href="https://www.fresha.com/a/gul">x</a>'), true);
  assert.equal(r('<p>Hakkımızda</p>'), false);
});

test('randevu yok + form yok: "form" bulgusu kaybolmaz (medical.com bağlantısı kanıtı bozmaz)', () => {
  const s = cozumle('<title>Gül Diş Kliniği</title><a href="https://www.medical.com/x">x</a>', TAM_EKLER);
  assert.equal(s.teknik.randevu_var, false);
  assert.ok(kodlar(s).includes('form'));
});

// ---- paylaşım düğmesi süzgeci -----------------------------------------------
test('paylaşım düğmeleri iz sayılmaz: linkedin sharing/shareArticle/home, youtube embed; hesap ve watch sayılır', () => {
  for (const u of [
    'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fa.example',
    'https://www.linkedin.com/shareArticle?mini=true&url=x',
    'https://www.linkedin.com/home',
    'https://twitter.com/home?status=x',
    'https://www.youtube.com/embed/AbC123',
    'https://www.youtube.com/redirect?q=x',
  ]) assert.equal(platformBul(u), null, u);
  assert.equal(platformBul('https://www.linkedin.com/company/guldis'), 'linkedin');
  assert.equal(platformBul('https://www.youtube.com/watch?v=AbC123'), 'youtube');
  assert.equal(platformBul('https://www.youtube.com/@guldis'), 'youtube');
  const s = cozumle('<a href="https://www.linkedin.com/sharing/share-offsite/?url=x">Paylaş</a>', TAM_EKLER);
  assert.deepEqual(s.izler, []);
  assert.ok(kodlar(s).includes('sosyal'));
});

// ---- SSRF: yerel NAT64 ve discard -------------------------------------------
test('SSRF: 64:ff9b:1::/48 (yerel NAT64) ve 100::/64 reddedilir; genel NAT64 ve genel IPv6 geçer', () => {
  for (const a of ['64:ff9b:1::a00:1', '64:ff9b:1:0:0:0:7f00:1', '64:ff9b:1:abcd::1', '100::1', '100:0:0:0:1::1', '64:ff9b::a00:1', '64:ff9b::7f00:1']) {
    assert.equal(ozelAdresMi(a), true, a);
  }
  for (const a of ['64:ff9b::808:808', '2606:4700:4700::1111', '2001:4860:4860::8888', '100:0:0:1::1']) {
    assert.equal(ozelAdresMi(a), false, a);
  }
  assert.equal(normalle('http://[64:ff9b:1::a00:1]').ok, false);
});

// ---- sel sayacı: toplu silme yok --------------------------------------------
test('sel sayacı: tablo dolunca tamamı silinmez; en eski kayıtlar atılır, yeni etkin IP sayacını korur', () => {
  tani.selSifirla();
  const { selAsildiMi, _selSayaci } = tani;
  for (let i = 0; i < 5000; i += 1) selAsildiMi('10.1.' + Math.floor(i / 250) + '.' + (i % 250));
  assert.equal(_selSayaci.size, 5000);
  const a = '203.0.113.9';
  for (let i = 0; i < 10; i += 1) assert.equal(selAsildiMi(a), false);
  for (let i = 0; i < 100; i += 1) selAsildiMi('172.20.0.' + i + '.x' + i);          // tablo eşiği aşıldı
  assert.ok(_selSayaci.size <= 5000, 'tablo sınırlı: ' + _selSayaci.size);
  assert.ok(_selSayaci.size > 4000, 'toplu silme yok: ' + _selSayaci.size);
  assert.equal(_selSayaci.get(a).length, 10, 'etkin IP sayacı sıfırlanmadı');
  for (let i = 0; i < 10; i += 1) assert.equal(selAsildiMi(a), false);
  assert.equal(selAsildiMi(a), true, '21. istek');
  tani.selSifirla();
});

// ---- bayt sayımı: gerçek yerel sunucuyla (127.0.0.1, dış ağ yok) -------------
async function yerelSunucu(isleyici, fn) {
  const sunucu = http.createServer(isleyici);
  await new Promise((c) => sunucu.listen(0, '127.0.0.1', c));
  try { return await fn(sunucu.address().port); } finally { await new Promise((c) => sunucu.close(c)); }
}
const yerelIstek = (port, secenek) => tani._istek(new URL('http://127.0.0.1:' + port + '/'),
  [{ address: '127.0.0.1', family: 4 }], { kabul: '*/*', ...secenek }, AbortSignal.timeout(5000));
const MB = 1024 * 1024;

test('bayt: sıkıştırılmış ağır sayfa 1,5 MB kesilse de açılmış boyut sayılır (3 MB üstü yakalanır)', async () => {
  const buyuk = Buffer.alloc(6 * MB, 'a');
  const gz = zlib.gzipSync(buyuk);
  assert.ok(gz.length < 100000, 'sıkıştırılmış küçük');
  await yerelSunucu((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html', 'Content-Encoding': 'gzip', 'Content-Length': gz.length }); res.end(gz); },
    async (port) => {
      const y = await yerelIstek(port, { enCokBayt: 1.5 * MB, sayimSiniri: 3 * MB + 1 });
      assert.equal(y.kesildi, true);
      assert.equal(y.govde.length, 1.5 * MB);
      assert.ok(y.bayt > 3 * MB, 'bayt ' + y.bayt);
      const s = cozumle('<title>Gül Diş Kliniği</title>', { ...TAM_EKLER, bayt: y.bayt, sure_ms: 100 });
      const b = s.bulgular.find((x) => x.kod === 'agir_sayfa');
      assert.ok(b, 'ağır sayfa bulgusu');
      assert.match(b.kanit, /boyut: en az 3\.0 MB/);
    });
});

test('bayt: 2 MB sayfa kesilir ama bayt gerçek boyuttur (2 MB), ağır sayılmaz; küçük sayfa tam okunur', async () => {
  const orta = Buffer.alloc(2 * MB, 'b');
  await yerelSunucu((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(req.url === '/' ? orta : 'x'); },
    async (port) => {
      const y = await yerelIstek(port, { enCokBayt: 1.5 * MB, sayimSiniri: 3 * MB + 1 });
      assert.equal(y.kesildi, true);
      assert.equal(y.govde.length, 1.5 * MB);
      assert.equal(y.bayt, 2 * MB);
      assert.equal(cozumle('<title>x</title>', { ...TAM_EKLER, bayt: y.bayt, sure_ms: 100 }).bulgular.some((x) => x.kod === 'agir_sayfa'), false);
    });
  await yerelSunucu((req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Length': 3 }); res.end('abc'); },
    async (port) => {
      const y = await yerelIstek(port, { enCokBayt: 1.5 * MB, sayimSiniri: 3 * MB + 1 });
      assert.equal(y.kesildi, false);
      assert.equal(y.bayt, 3);
      assert.equal(y.govde.toString(), 'abc');
    });
});

test('bayt: yan dosya (sayım sınırı yok) ilk taşmada biter', async () => {
  await yerelSunucu((req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end(Buffer.alloc(600 * 1024, 'c')); },
    async (port) => {
      const y = await yerelIstek(port, { enCokBayt: 256 * 1024 });
      assert.equal(y.kesildi, true);
      assert.equal(y.govde.length, 256 * 1024);
    });
});

// ---- 3 Ara 2026 kör denetimi: analitik, hata kodları, platform girdisi ------------
test('analitik: data-clarity, data-gtm, Vercel Analytics izi ana HTML\'de aranır; karşı örnekler', () => {
  const izle = (h, ek = {}) => cozumle(h, { ...TAM_EKLER, ...ek }).teknik.analitik;
  assert.deepEqual(izle('<script defer src="/assets/olcum.js" data-uc="vercel" data-clarity="yuoskl15gu"></script>'), ['clarity']);
  assert.deepEqual(izle('<script src="/_vercel/insights/script.js" defer></script>'), ['vercel_analitik']);
  assert.deepEqual(izle('<script src="https://va.vercel-scripts.com/v1/script.js"></script>'), ['vercel_analitik']);
  assert.deepEqual(izle('<body data-gtm="GTM-ABC123"></body>'), ['google_analitik']);
  assert.deepEqual(izle('<script data-clarity="">x</script>'), []);                    // boş değer iz değil
  assert.deepEqual(izle('<p>Clarity ve insights üzerine yazı</p>'), []);
  // betik içeriği: ana HTML'de iz yok, aynı kökenden çekilen betikte var
  const betik = 'var s=d.createElement("script");s.src="https://www.clarity.ms/tag/"+id;s.src="/_vercel/insights/script.js";';
  assert.deepEqual(izle('<script src="/assets/olcum.js"></script>'), []);
  assert.deepEqual(izle('<script src="/assets/olcum.js"></script>', { betik_metinleri: [betik] }), ['clarity', 'vercel_analitik']);
  assert.deepEqual(izle('<p>merhaba</p>', { betik_metinleri: ['var a=1;'] }), []);
});

test('betikAdresleri: yalnız aynı köken, ölçüm adlıları önce, en çok 3, yorum içindeki sayılmaz', () => {
  const h = '<script src="https://cdn.baska.com/a.js"></script><script src="/b.js"></script><script src="/assets/olcum.js?v=1"></script>'
    + '<script src="c.js"></script><script src="/d.js"></script><!-- <script src="/gizli-olcum.js"></script> -->';
  assert.deepEqual(tani.betikAdresleri(h, 'https://www.ornek.com/'), [
    'https://www.ornek.com/assets/olcum.js?v=1', 'https://www.ornek.com/b.js', 'https://www.ornek.com/c.js']);
  assert.deepEqual(tani.betikAdresleri('<p>x</p>', 'https://ornek.com/'), []);
});

test('uç: ölçüm betiği aynı kökenden çekilir; ana HTML\'de iz yoksa da analitik bulgusu çıkmaz; yabancı betik çekilmez', async () => {
  const istekler = [];
  const html = '<!doctype html><html lang="tr"><head><title>Gül Diş Kliniği</title></head><body>'
    + '<script defer src="/assets/olcum.js?v=1"></script><script src="https://cdn.baska.com/x.js"></script></body></html>';
  await sahteIle(async (adres) => {
    istekler.push(adres);
    if (adres.endsWith('/robots.txt') || adres.endsWith('/llms.txt') || adres.endsWith('/sitemap.xml')) return cevap(adres, 404, 'text/plain', 'yok');
    if (adres.includes('/assets/olcum.js')) return cevap(adres, 200, 'application/javascript', 's.src="https://www.clarity.ms/tag/"+id; "/_vercel/insights/script.js"');
    return cevap(adres, 200, 'text/html; charset=utf-8', html);
  }, { site: 'https://ornek-klinik.com' }, (r) => {
    assert.equal(r.statusCode, 200);
    assert.deepEqual(r.govde.teknik.analitik, ['clarity', 'vercel_analitik']);
    assert.ok(!r.govde.bulgular.some((b) => b.kod === 'analitik'));
    const b = r.govde.adimlar.find((a) => a.ad === 'betikler');
    assert.equal(b.durum, 'tamam');
  });
  assert.ok(istekler.includes('https://ornek-klinik.com/assets/olcum.js?v=1'));
  assert.ok(!istekler.some((a) => a.includes('cdn.baska.com')), 'yabancı kökenli betik çekilmedi');
});

test('uç: betik çekilemezse ölçüm yine döner, analitik bulgusu yazılır, adım durumu söyler', async () => {
  await sahteIle(async (adres) => {
    if (adres.endsWith('/robots.txt') || adres.endsWith('/llms.txt') || adres.endsWith('/sitemap.xml')) return cevap(adres, 404, 'text/plain', 'yok');
    if (adres.endsWith('.js')) throw new ErisimHatasi('Site zamanında cevap vermedi.', 'zaman_asimi');
    return cevap(adres, 200, 'text/html', '<title>Gül Diş Kliniği</title><script src="/a.js"></script>');
  }, { site: 'https://ornek-klinik.com' }, (r) => {
    assert.equal(r.statusCode, 200);
    assert.ok(r.govde.bulgular.some((b) => b.kod === 'analitik'));
    assert.equal(r.govde.adimlar.find((a) => a.ad === 'betikler').durum, 'zaman_asimi');
  });
});

test('uç: 422 ayrımı: erisim_engelli, sayfa_yok, html_degil, ulasilamadi; hepsi {ok:false, hata, mesaj}', async () => {
  const dene = async (getirFn, beklenen, kod = 422) => sahteIle(getirFn, { site: 'https://ornek-klinik.com' }, (r) => {
    assert.equal(r.statusCode, kod);
    assert.equal(r.govde.ok, false);
    assert.equal(r.govde.hata, beklenen);
    assert.equal(typeof r.govde.mesaj, 'string');
    assert.ok(r.govde.mesaj.length > 10);
    assert.deepEqual(Object.keys(r.govde).sort(), ['hata', 'mesaj', 'ok']);
    return r.govde;
  });
  for (const k of [401, 403, 429]) {
    const g = await dene(async (a) => cevap(a, k, 'text/html', 'x'), 'erisim_engelli');
    assert.match(g.mesaj, /okumamıza kapalı, bu yüzden ölçülemedi/);
  }
  await dene(async (a) => cevap(a, 503, 'text/html', '<title>Just a moment...</title>', { basliklar: { 'content-type': 'text/html', server: 'cloudflare' } }), 'erisim_engelli');
  await dene(async (a) => cevap(a, 200, 'text/html', 'x', { basliklar: { 'content-type': 'text/html', 'cf-mitigated': 'challenge' } }), 'erisim_engelli');
  await dene(async (a) => cevap(a, 404, 'text/html', 'x'), 'sayfa_yok');
  await dene(async (a) => cevap(a, 410, 'text/html', 'x'), 'sayfa_yok');
  await dene(async (a) => cevap(a, 200, 'application/json', '{}'), 'html_degil');
  await dene(async (a) => cevap(a, 200, 'application/pdf', 'x'), 'html_degil');
  await dene(async (a) => cevap(a, 500, 'text/html', 'x'), 'ulasilamadi');
  await dene(async (a) => cevap(a, 503, 'text/html', 'bakımda'), 'ulasilamadi');
  await dene(async () => { throw new ErisimHatasi('Bu alan adı bulunamadı.', 'ad_bulunamadi'); }, 'ulasilamadi');
  await dene(async () => { throw new ErisimHatasi('Site zamanında cevap vermedi.', 'zaman_asimi'); }, 'ulasilamadi');
  await dene(async () => { throw new ErisimHatasi('Sitenin güvenlik sertifikası geçersiz.', 'sertifika'); }, 'ulasilamadi');
});

test('uç: beklenmeyen hata 500 ic_hata, mesaj nötr ve iç ayrıntı sızdırmaz', async () => {
  const eski = console.error;
  console.error = () => {};
  try {
    await sahteIle(async () => { throw new TypeError('gizli iç ayrıntı'); }, { site: 'https://ornek-klinik.com' }, (r) => {
      assert.equal(r.statusCode, 500);
      assert.equal(r.govde.ok, false);
      assert.equal(r.govde.hata, 'ic_hata');
      assert.ok(!/gizli|TypeError/.test(r.govde.mesaj));
      assert.ok(!/site|sitende/i.test(r.govde.mesaj), 'suçlama/ölçüm iddiası yok');
    });
  } finally { console.error = eski; }
});

test('hata mesajları: yasak kelime yok (robot, şef, istersen, dilersen, alıcı)', async () => {
  const kotu = /robot|şef|istersen|dilersen|alıcı/i;
  for (const m of [
    new ErisimHatasi('Bu site okumamıza kapalı, bu yüzden ölçülemedi.', 'engel', 'erisim_engelli').message,
  ]) assert.ok(!kotu.test(m));
  const src = fs.readFileSync(path.join(KLASOR, '..', 'api', 'tani-site.js'), 'utf8');
  for (const m of src.match(/Ölçüm sırasında[^']*/g) || []) assert.ok(!kotu.test(m), m);
});

test('platform girdisi: Instagram, Facebook, Haritalar — kok, son_adres, kimlik.ad, platform_girdisi', () => {
  const y = (g) => { const n = normalle(g); assert.equal(n.ok, true, g); return sosyalYanit(n.girilen, n.sosyal, n.url); };
  let r = y('instagram.com/donercibekirzade');
  assert.equal(r.site.kok, 'instagram.com/donercibekirzade');
  assert.equal(r.site.son_adres, 'https://instagram.com/donercibekirzade');
  assert.equal(r.site.platform_girdisi, true);
  assert.equal(r.kimlik.ad, '@donercibekirzade');
  r = y('https://www.instagram.com/gul.dis_/?hl=tr');
  assert.equal(r.site.kok, 'instagram.com/gul.dis_');
  assert.equal(r.kimlik.ad, '@gul.dis_');
  assert.equal(y('https://www.instagram.com/p/AbC123/').kimlik.ad, '', 'gönderi bağlantısı profil adı değil');
  assert.equal(y('https://www.instagram.com/').kimlik.ad, '');
  r = y('https://www.facebook.com/guldis');
  assert.equal(r.kimlik.ad, 'guldis');
  assert.equal(r.site.kok, 'facebook.com/guldis');
  assert.equal(y('https://www.facebook.com/pages/Gul-Dis/12345').kimlik.ad, 'Gul-Dis');
  assert.equal(y('https://www.facebook.com/profile.php?id=1').kimlik.ad, '');
  r = y('https://www.google.com/maps/place/G%C3%BCl+Di%C5%9F+Klini%C4%9Fi/@41.0,29.0,17z');
  assert.equal(r.kimlik.ad, 'Gül Diş Kliniği');
  assert.equal(r.site.kok, 'google.com/maps/place/G%C3%BCl+Di%C5%9F+Klini%C4%9Fi/@41.0,29.0,17z');
  r = y('https://maps.google.com/?q=G%C3%BCl+Di%C5%9F+Kad%C4%B1k%C3%B6y');
  assert.equal(r.kimlik.ad, 'Gül Diş Kadıköy');
  assert.equal(r.site.kok, 'maps.google.com');
  assert.equal(y('https://maps.app.goo.gl/AbC123').kimlik.ad, '');
  assert.equal(y('https://maps.app.goo.gl/AbC123').site.kok, 'maps.app.goo.gl/AbC123');
  assert.equal(y('https://maps.google.com/?q=41.0,29.0').kimlik.ad, '', 'koordinat ad değildir');
  // siteye uygun yanıtta platform_girdisi yok
  assert.equal('platform_girdisi' in cozumle('<p>x</p>', TAM_EKLER).site, false);
});

test('uç: Instagram girdisi — yanıt boş kok/son_adres dönmez', async () => {
  tani.selSifirla();
  const r = await cagir({ site: 'instagram.com/donercibekirzade' });
  assert.equal(r.statusCode, 200);
  assert.equal(r.govde.site.kok, 'instagram.com/donercibekirzade');
  assert.equal(r.govde.site.son_adres, 'https://instagram.com/donercibekirzade');
  assert.equal(r.govde.kimlik.ad, '@donercibekirzade');
  assert.equal(r.govde.site.platform_girdisi, true);
});

// ---- denetim düzeltmeleri: mesajlaşma düğmesi, Calendly gömme ---------------
test('randevu: WhatsApp/Telegram randevu düğmesi sayılır; başka sitenin düğmesi sayılmaz; Calendly gömme kapsayıcısı ve betiği sayılır', () => {
  const r = (h) => cozumle('<html>' + h + '</html>', TAM_EKLER).teknik.randevu_var;
  assert.equal(r('<a href="https://wa.me/905551112233">Randevu al</a>'), true);
  assert.equal(r('<a href="https://api.whatsapp.com/send?phone=905551112233">Randevu al</a>'), true);
  assert.equal(r('<a href="https://t.me/klinik">Randevu al</a>'), true);
  assert.equal(r('<a href="https://baska-site.com/x">Randevu al</a>'), false);
  assert.equal(r('<div class="calendly-inline-widget" data-url="https://calendly.com/gul/30dk"></div>'), true);
  assert.equal(r('<script src="https://assets.calendly.com/assets/external/widget.js"></script>'), true);
  assert.equal(r('<div data-url="https://ornek-site.com/x"></div>'), false);
});

// ---- iç sayfalar (Final Liste iş 5) — ağsız sahte çekici ----------------------
const ANA_IC = (baglantilar) => '<!doctype html><html lang="tr"><head><title>Gül Diş Kliniği Kadıköy</title>'
  + '<meta name="viewport" content="width=device-width"><meta name="description" content="Kadıköy diş kliniği"></head>'
  + '<body><h1>Kadıköy diş kliniği</h1>' + baglantilar + '</body></html>';
const ILETISIM = '<!doctype html><html><head><title>İletişim</title></head><body>'
  + '<a href="tel:+902165551234">Ara</a><a href="https://www.instagram.com/guldis">ig</a>'
  + '<iframe src="https://www.google.com/maps/embed?pb=abc"></iframe><form action="/gonder"><input name="ad"></form></body></html>';
function icSahte(ana, sayfalar, robots) {
  const istekler = [];
  const fn = async (adres) => {
    istekler.push(adres);
    const u = new URL(adres);
    if (u.pathname === '/robots.txt') return robots ? cevap(adres, 200, 'text/plain', robots) : cevap(adres, 404, 'text/plain', 'yok');
    if (u.pathname === '/llms.txt') return cevap(adres, 404, 'text/plain', 'yok');
    if (u.pathname === '/sitemap.xml') return cevap(adres, 200, 'application/xml', SITEMAP);
    if (u.pathname === '/') return cevap(adres, 200, 'text/html; charset=utf-8', ana);
    if (sayfalar[u.pathname] !== undefined) return cevap(adres, 200, 'text/html; charset=utf-8', sayfalar[u.pathname]);
    return cevap(adres, 404, 'text/html', 'yok');
  };
  return { fn, istekler };
}
const icIstekleri = (istekler) => istekler.map((a) => new URL(a).pathname).filter((y) => !['/', '/robots.txt', '/llms.txt', '/sitemap.xml'].includes(y));

test('iç sayfa: iletişim sayfasındaki telefon, iz, form ve harita bulguları kaldırır; izler nereden=ic_sayfa', async () => {
  const { fn } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), { '/iletisim': ILETISIM });
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
    assert.equal(r.statusCode, 200);
    const k = r.govde.bulgular.map((b) => b.kod);
    for (const kod of ['telefon', 'sosyal', 'google_harita', 'form']) assert.ok(!k.includes(kod), kod + ' çıkmamalı');
    assert.deepEqual(r.govde.kimlik.telefonlar, ['+902165551234']);
    assert.equal(r.govde.teknik.form_var, true);
    assert.ok(r.govde.izler.some((x) => x.platform === 'instagram' && x.nereden === 'ic_sayfa'));
    assert.ok(r.govde.izler.some((x) => x.platform === 'google_harita' && x.nereden === 'ic_sayfa'));
    const adim = r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar');
    assert.equal(adim.sayfa, 1);
    assert.equal(adim.durum, 'tamam');
    assert.equal(typeof adim.ms, 'number');
    // başlık ana sayfadan kalır
    assert.equal(r.govde.teknik.baslik, 'Gül Diş Kliniği Kadıköy');
  });
});

test('iç sayfa: robots.txt Disallow\'lu sayfa çekilmez', async () => {
  const { fn, istekler } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a><a href="/hakkimizda">Hakkımızda</a>'),
    { '/iletisim': ILETISIM, '/hakkimizda': '<html><body>x</body></html>' }, 'User-agent: *\nDisallow: /iletisim\n');
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
    assert.ok(r.govde.bulgular.some((b) => b.kod === 'telefon'), 'telefon sayfası yasak olduğundan bulgu kalır');
    assert.match(r.govde.bulgular.find((b) => b.kod === 'telefon').kanit, /\/hakkimizda sayfasında bulunamadı/);
  });
  assert.deepEqual(icIstekleri(istekler), ['/hakkimizda']);
});

test('iç sayfa: robots.txt hepsini yasaklarsa hiçbiri çekilmez, adım robots_yasak', async () => {
  const { fn, istekler } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), { '/iletisim': ILETISIM }, 'User-agent: *\nDisallow: /iletisim\nAllow: /iletisim/x\n');
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
    assert.equal(r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar').durum, 'robots_yasak');
    assert.match(r.govde.bulgular.find((b) => b.kod === 'telefon').kanit, /^bulunamadı: /);
  });
  assert.deepEqual(icIstekleri(istekler), []);
});

test('iç sayfa: başka alan adına giden "İletişim" bağlantısı çekilmez', async () => {
  const { fn, istekler } = icSahte(ANA_IC('<a href="https://baska-site.com/iletisim">İletişim</a><a href="https://guldis-klinik.com.evil.test/iletisim">Contact</a>'), {});
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
    assert.equal(r.statusCode, 200);
    assert.equal(r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar'), undefined);
  });
  assert.ok(!istekler.some((a) => /baska\.example|evil\.test/.test(a)));
});

test('iç sayfa: başka alan adına yönlendiren iç sayfa okunmaz', async () => {
  const { fn: temel } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), {});
  const fn = async (adres) => (new URL(adres).pathname === '/iletisim'
    ? { ...cevap('https://baska-site.com/iletisim', 200, 'text/html', ILETISIM) } : temel(adres));
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
    assert.ok(r.govde.bulgular.some((b) => b.kod === 'telefon'));
    assert.equal(r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar').sayfa, 0);
  });
});

test('iç sayfa: kalan bütçe 1,5 sn altındaysa atlanır', async () => {
  const { fn: temel, istekler } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), { '/iletisim': ILETISIM });
  const ilk = Date.now;
  let ileri = 0;
  // ana sayfa cevabı geldiğinde saat 7 sn ilerler: toplam bütçeden 1,5 sn'den az kalır
  Date.now = () => ilk() + ileri;
  const fn = async (adres) => { const c = await temel(adres); if (new URL(adres).pathname === '/') ileri = 7000; return c; };
  try {
    await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
      assert.equal(r.statusCode, 200);
      assert.equal(r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar').durum, 'atlandi');
    });
  } finally { Date.now = ilk; }
  assert.deepEqual(icIstekleri(istekler), []);
});

test('iç sayfa: 3\'ten fazla aday varken 3 seçilir; öncelik iletişim > randevu > hakkımızda', async () => {
  const ana = ANA_IC('<a href="/hakkimizda">Hakkımızda</a><a href="/kurumsal">Kurumsal</a><a href="/about">About</a>'
    + '<a href="/randevu-al">Randevu</a><a href="/iletisim">İletişim</a><a href="/contact">Contact</a><a href="/blog">Blog</a>');
  const sec = tani.icSayfaSec(ana, 'https://guldis-klinik.com/');
  assert.equal(sec.length, 3);
  assert.deepEqual(sec.map((x) => x.yol), ['/iletisim', '/contact', '/randevu-al']);
  // uçtan uca: en çok 3 iç sayfa istenir
  const { fn, istekler } = icSahte(ana, { '/iletisim': ILETISIM, '/contact': '<html></html>', '/randevu-al': '<html></html>', '/hakkimizda': '<html></html>' });
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => assert.equal(r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar').sayfa, 3));
  assert.equal(icIstekleri(istekler).length, 3);
});

test('iç sayfa: bağlantı metni de sayılır (Bize Ulaşın, Şubelerimiz); www\'suz/www alan adı aynı sayılır', () => {
  const ana = '<a href="/x1">Bize Ulaşın</a><a href="https://www.guldis-klinik.com/y2">ŞUBE</a><a href="/z3">Fiyatlar</a>';
  const sec = tani.icSayfaSec(ana, 'https://guldis-klinik.com/');
  assert.deepEqual(sec.map((x) => x.yol), ['/x1', '/y2']);
});

test('iç sayfa: kanıt metni bakılan sayfaları yazar; hiçbir sayfa okunmadıysa eski metin', async () => {
  const bos = '<html><body>Merhaba</body></html>';
  const { fn } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a><a href="/hakkimizda">Hakkımızda</a>'), { '/iletisim': bos, '/hakkimizda': bos });
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => {
    const t = r.govde.bulgular.find((b) => b.kod === 'telefon');
    assert.match(t.kanit, /ana sayfada, \/iletisim ve \/hakkimizda sayfalarında bulunamadı/);
  });
  const { fn: fn1 } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), { '/iletisim': bos });
  await sahteIle(fn1, { site: 'https://guldis-klinik.com/' }, (r) => {
    assert.match(r.govde.bulgular.find((b) => b.kod === 'telefon').kanit, /ana sayfada ve \/iletisim sayfasında bulunamadı/);
  });
  assert.match(cozumle(BOS, TAM_EKLER).bulgular.find((b) => b.kod === 'telefon').kanit, /^bulunamadı: tel:/);
});

test('robots yol kuralları: en uzun eşleşme, Allow eşitlikte kazanır, joker ve $', () => {
  const k = tani.robotsYolKurallari('User-agent: *\nDisallow: /iletisim\nAllow: /iletisim/acik\nDisallow: /*.pdf$\n');
  assert.equal(tani.robotsYolaIzin(k, '/iletisim'), false);
  assert.equal(tani.robotsYolaIzin(k, '/iletisim/acik'), true);
  assert.equal(tani.robotsYolaIzin(k, '/a/b.pdf'), false);
  assert.equal(tani.robotsYolaIzin(k, '/hakkimizda'), true);
  assert.equal(tani.robotsYolaIzin(tani.robotsYolKurallari(null), '/iletisim'), true);
});

test('robots joker eşleyici doğrusaldır: 30 jokerli desen ve 2000 karakterlik yol 50 ms altında', () => {
  const desen = '/' + '*a'.repeat(30) + 'X';
  const yol = '/' + 'a'.repeat(2000);
  const t0 = process.hrtime.bigint();
  const sonuc = tani.robotsYolaIzin([{ izin: false, desen }], yol);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.equal(typeof sonuc, 'boolean');
  assert.ok(ms < 50, 'süre ' + ms + ' ms');
  // sınırlı desen: 8 jokerli klasik felaket deseni de hemen döner
  const t1 = process.hrtime.bigint();
  assert.equal(tani.robotsYolaIzin([{ izin: false, desen: '/*a*a*a*a*a*a*a*aX' }], '/' + 'a'.repeat(60)), true);
  assert.ok(Number(process.hrtime.bigint() - t1) / 1e6 < 50);
});

test('robots joker eşleyici: doğru eşleşmeler', () => {
  const izinsiz = (d, y) => !tani.robotsYolaIzin([{ izin: false, desen: d }], y);
  assert.equal(izinsiz('/a*c', '/abbc'), true);
  assert.equal(izinsiz('/a*c', '/abbd'), false);
  assert.equal(izinsiz('/*.pdf$', '/x/y.pdf'), true);
  assert.equal(izinsiz('/*.pdf$', '/x/y.pdf?a=1'), false);
  assert.equal(izinsiz('/iletisim$', '/iletisim'), true);
  assert.equal(izinsiz('/iletisim$', '/iletisim/x'), false);
  assert.equal(izinsiz('/a*', '/a'), true);
  assert.equal(izinsiz('/*', '/herhangi'), true);
  assert.equal(izinsiz('/a*b*$', '/axxbyy'), true);
});

test('iç sayfa: "Bize Ulaş" bağlantı metni seçilir', () => {
  const sec = tani.icSayfaSec('<a href="/x1">Bize Ulaş</a><a href="/y2">Bize Ulaşın</a>', 'https://guldis-klinik.com/');
  assert.deepEqual(sec.map((x) => x.yol), ['/x1', '/y2']);
});

test('iç sayfa: getir\'e yönlendirme süzgeci verilir; başka alan adı ve robots yasağı reddedilir', async () => {
  const { fn: temel } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), { '/iletisim': ILETISIM }, 'User-agent: *\nDisallow: /gizli\n');
  let suzgec = null;
  const fn = async (adres, secenek) => { if (new URL(adres).pathname === '/iletisim') suzgec = secenek && secenek.yonlendirmeIzni; return temel(adres, secenek); };
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, () => {});
  assert.equal(typeof suzgec, 'function');
  assert.equal(suzgec('https://guldis-klinik.com/baska'), true);
  assert.equal(suzgec('https://www.guldis-klinik.com/baska'), true);
  assert.equal(suzgec('https://baska-site.com/iletisim'), false);
  assert.equal(suzgec('https://guldis-klinik.com/gizli/x'), false);
});

// ---- robots.txt belirtimine uyum (yeniden kör denetim) --------------------------
function robotsDurumlu(robotsCevabi) {
  const { fn: temel, istekler } = icSahte(ANA_IC('<a href="/iletisim">İletişim</a>'), { '/iletisim': ILETISIM });
  const fn = async (adres, secenek) => {
    if (new URL(adres).pathname === '/robots.txt') return robotsCevabi(adres);
    return temel(adres, secenek);
  };
  return { fn, istekler };
}
const IC_ATLANDI = async (robotsCevabi) => {
  const { fn, istekler } = robotsDurumlu(robotsCevabi);
  let adim;
  await sahteIle(fn, { site: 'https://guldis-klinik.com/' }, (r) => { adim = r.govde.adimlar.find((a) => a.ad === 'ic_sayfalar'); });
  return { adim, ic: icIstekleri(istekler) };
};

test('robots sonucu: 429, 5xx, zaman aşımı, bağlantı hatası ve çözülmemiş yönlendirme → iç sayfa atlandı, istek yok', async () => {
  const durumlar = {
    '429': (a) => cevap(a, 429, 'text/plain', 'cok'),
    '503': (a) => cevap(a, 503, 'text/plain', 'hata'),
    'zaman aşımı': () => { throw new ErisimHatasi('Site zamanında cevap vermedi.', 'zaman_asimi'); },
    'bağlantı hatası': () => { throw new ErisimHatasi('Bağlantı koptu.', 'baglanti'); },
    'yönlendirme': (a) => cevap(a, 302, 'text/plain', ''),
  };
  for (const [ad, cevapFn] of Object.entries(durumlar)) {
    const { adim, ic: ic2 } = await IC_ATLANDI(cevapFn);
    assert.equal(adim && adim.durum, 'atlandi', ad);
    assert.deepEqual(ic2, [], ad);
  }
});

test('robots sonucu: 401, 403, 404 ve 410 kısıt yok sayılır, iç sayfa okunur', async () => {
  for (const kod of [401, 403, 404, 410]) {
    const { adim, ic: ic2 } = await IC_ATLANDI((a) => cevap(a, kod, 'text/plain', 'x'));
    assert.equal(adim.durum, 'tamam', String(kod));
    assert.deepEqual(ic2, ['/iletisim'], String(kod));
  }
});

test('robots sonucu: robots.txt başka kökenden geldiyse iç sayfa atlanır', async () => {
  const { adim, ic: ic2 } = await IC_ATLANDI(() => cevap('https://baska-site.com/robots.txt', 200, 'text/plain', 'User-agent: *\nAllow: /\n'));
  assert.equal(adim.durum, 'atlandi');
  assert.deepEqual(ic2, []);
});

test('robots yüzde kodlama: ASCII dışı desen ↔ kodlu yol, küçük ↔ büyük hex; karşı örnekler', () => {
  const engelli = (d, y) => !tani.robotsYolaIzin([{ izin: false, desen: d }], y);
  assert.equal(engelli('/iletişim', '/ileti%C5%9Fim'), true);
  assert.equal(engelli('/ileti%C5%9Fim', '/iletişim'), true);
  assert.equal(engelli('/ileti%c5%9fim', '/ileti%C5%9Fim'), true);
  assert.equal(engelli('/%c5%9f', '/%C5%9F'), true);
  assert.equal(engelli('/*ş$', '/a%C5%9F'), true);
  assert.equal(engelli('/iletişim', '/iletisim'), false);
  assert.equal(engelli('/%c5%9f', '/%C5%9E'), false);
  const k = tani.robotsYolKurallari('User-agent: *\nDisallow: /iletişim\n');
  assert.equal(tani.robotsYolaIzin(k, new URL('https://a.example/iletişim').pathname), false);
});

test('robots sınırı aşan Disallow eşleşmiş sayılır; sınırı aşan Allow izin vermez', () => {
  const uzun = '/' + 'a'.repeat(600);
  const cok = '/' + '*a'.repeat(30) + 'X';
  assert.equal(tani.robotsYolaIzin([{ izin: false, desen: uzun }], '/iletisim'), false);
  assert.equal(tani.robotsYolaIzin([{ izin: false, desen: cok }], '/iletisim'), false);
  assert.equal(tani.robotsYolaIzin([{ izin: true, desen: uzun }, { izin: false, desen: '/iletisim' }], '/iletisim'), false);
  assert.equal(tani.robotsYolaIzin([{ izin: true, desen: uzun }], '/iletisim'), true);
  assert.equal(tani.robotsYolaIzin([], '/iletisim'), true);
});

test('kanıt sınırı 280 karakter', () => {
  const uzunAd = 'x'.repeat(400);
  const s = cozumle(BOS, { ...TAM_EKLER, https_hata: uzunAd, son_adres: 'http://bos.example/' });
  assert.ok(s.bulgular.every((b) => b.kanit.length <= 280));
  assert.ok(s.bulgular.some((b) => b.kanit.length > 200), 'uzun kanıt 200\'de kesilmemeli');
});

test('iç sayfa sınıfı: yolun ilk/son parçasına bağlı; /blog/, /urun/, /kategori/ altı seçilmez', () => {
  const yollar = (h) => tani.icSayfaSec(h, 'https://guldis-klinik.com/').map((x) => x.yol);
  assert.deepEqual(yollar('<a href="/urun/contact-lens">x</a><a href="/blog/kahve-hakkinda">y</a><a href="/kategori/iletisim">z</a>'), []);
  assert.deepEqual(yollar('<a href="/tr/iletisim">x</a>'), ['/tr/iletisim']);
  assert.deepEqual(yollar('<a href="/hakkimizda/ekibimiz">x</a>'), ['/hakkimizda/ekibimiz']);
  assert.deepEqual(yollar('<a href="/kahve-hakkinda">x</a>'), []);
  assert.deepEqual(yollar('<a href="/urun/lens">Contact</a>'), []);
});


// =============================================================================
// Bağ çıkarımı (recla-bilinc#833): şirket · marka · alt alan adı · kardeş site. Ağsız fikstür.
// =============================================================================
const bagEk = { ...TAM_EKLER, son_adres: 'https://www.bekirzade.example/' };
const ldSayfa = (ld, govde = '') => '<!doctype html><html lang="tr"><head><title>Bekirzade Mobilya</title>'
  + '<script type="application/ld+json">' + JSON.stringify(ld) + '</script></head><body><h1>Bekirzade</h1>' + govde + '</body></html>';
const bagCoz = (html, ek = {}) => cozumle(html, { ...bagEk, ...ek }).baglar;

test('bağ: legalName + parentOrganization + subOrganization + brand (Organization)', () => {
  const b = bagCoz(ldSayfa({
    '@context': 'https://schema.org', '@type': 'Organization', name: 'Bekirzade', legalName: 'Bekirzade Mobilya Sanayi A.Ş.',
    parentOrganization: { '@type': 'Organization', name: 'Bekirzade Holding A.Ş.' },
    subOrganization: [{ '@type': 'LocalBusiness', name: 'Bekirzade Express' }],
    brand: [{ '@type': 'Brand', name: 'Bekirzade Home' }, 'Bekirzade Pro'],
  }));
  assert.deepEqual(b.sirket.map((x) => [x.ad, x.nereden]), [
    ['Bekirzade Mobilya Sanayi A.Ş.', 'jsonld_legalName'],
    ['Bekirzade Holding A.Ş.', 'jsonld_parentOrganization'],
    ['Bekirzade Express', 'jsonld_subOrganization'],
  ]);
  assert.ok(b.sirket.every((x) => x.kanit && x.kanit.length > 5));
  assert.deepEqual(b.markalar.map((x) => x.ad), ['Bekirzade Home', 'Bekirzade Pro']);
  assert.ok(b.markalar.every((x) => x.nereden === 'jsonld_brand'));
});

test('bağ: üst kuruluşun legalName\'i sitenin şirketi sayılmaz; @graph @id göndermesi çözülür', () => {
  const b = bagCoz(ldSayfa({
    '@graph': [
      { '@type': 'LocalBusiness', '@id': '#o', name: 'Gül Diş', parentOrganization: { '@id': '#p' } },
      { '@type': 'Organization', '@id': '#p', name: 'Gül Grup', legalName: 'Gül Grup Holding A.Ş.' },
    ],
  }));
  assert.deepEqual(b.sirket.map((x) => x.ad), ['Gül Grup Holding A.Ş.']);
  assert.equal(b.sirket[0].nereden, 'jsonld_parentOrganization');
  // üst kuruluş legalName'i sitenin kendi izi sayılmaz: bulgu hâlâ çıkar
  const s = cozumle(ldSayfa({ '@type': 'LocalBusiness', name: 'Gül Diş', parentOrganization: { '@type': 'Organization', legalName: 'Gül Grup A.Ş.' } }), bagEk);
  assert.ok(kodlar(s).includes('kurumsal_kimlik'));
});

test('bağ: Person founder alınmaz; Organization founder alınır; düz metin founder alınmaz', () => {
  const kisi = bagCoz(ldSayfa({ '@type': 'Organization', name: 'Bekirzade', founder: { '@type': 'Person', name: 'Bekir Zade' } }));
  assert.deepEqual(kisi.sirket, []);
  const kisi2 = bagCoz(ldSayfa({ '@type': 'Organization', name: 'Bekirzade', founder: [{ '@type': 'Person', name: 'Ali Veli' }, 'Ayşe Yılmaz'], parentOrganization: { '@type': 'Person', name: 'Veli Can' } }));
  assert.deepEqual(kisi2.sirket, []);
  const org = bagCoz(ldSayfa({ '@type': 'Organization', name: 'Bekirzade', founder: { '@type': 'Organization', name: 'Zade Ventures Ltd.' } }));
  assert.deepEqual(org.sirket.map((x) => [x.ad, x.nereden]), [['Zade Ventures Ltd.', 'jsonld_founder']]);
  assert.ok(!JSON.stringify(kisi).includes('Bekir Zade'));
  assert.ok(!JSON.stringify(kisi2).includes('Ali Veli') && !JSON.stringify(kisi2).includes('Ayşe') && !JSON.stringify(kisi2).includes('Veli Can'));
});

test('bağ: altbilgi © kalıbı — Türkçe ve İngilizce şirket türleri, büyük/küçük harf', () => {
  const ad = (g) => bagCoz('<footer>' + g + '</footer>').sirket.map((x) => x.ad);
  assert.deepEqual(ad('© 2025 Gül Diş Kliniği A.Ş.'), ['Gül Diş Kliniği A.Ş.']);
  assert.deepEqual(ad('&copy; 2019-2025 Yıldız Gıda Ltd. Şti. Tüm hakları saklıdır.'), ['Yıldız Gıda Ltd. Şti.']);
  assert.deepEqual(ad('© 2025 YILDIZ GIDA LTD. ŞTİ.'), ['YILDIZ GIDA LTD. ŞTİ.']);
  assert.deepEqual(ad('© 2025 yıldız gıda ltd. şti.'), ['yıldız gıda ltd. şti.']);
  assert.deepEqual(ad('Copyright © 2024 Acme Widgets Inc. All rights reserved.'), ['Acme Widgets Inc.']);
  assert.deepEqual(ad('© 2024 Nordlicht GmbH'), ['Nordlicht GmbH']);
  assert.deepEqual(ad('© 2025 Bekirzade Tic. Ltd. Şti.'), ['Bekirzade Tic. Ltd. Şti.']);
  const k = bagCoz('<footer>© 2025 Gül Diş A.Ş.</footer>').sirket[0];
  assert.equal(k.nereden, 'altbilgi');
  assert.match(k.kanit, /©/);
  // karşı örnekler: şirket türü yok → alınmaz
  assert.deepEqual(ad('© 2025 Gül Diş Kliniği. Tüm hakları saklıdır.'), []);
  assert.deepEqual(ad('© 2025 Tüm hakları saklıdır.'), []);
  assert.deepEqual(ad('Gül Diş Kliniği A.Ş. Kadıköy'), []);   // © yok
  assert.deepEqual(ad('© 2025 Gül Diş. All rights reserved. Kadıköy A.Ş.'), []);   // cümle sınırı aşılmaz
});

test('bağ: iç sayfadaki © ve legalName da okunur', () => {
  const ic = { url: 'https://www.bekirzade.example/hakkimizda', html: '<footer>© 2025 Bekirzade Mobilya A.Ş.</footer>' };
  const s = cozumle('<title>Bekirzade Mobilya</title><h1>Bekirzade</h1>', { ...bagEk, ic_sayfalar: [ic] });
  assert.deepEqual(s.baglar.sirket.map((x) => [x.ad, x.nereden]), [['Bekirzade Mobilya A.Ş.', 'altbilgi_ic_sayfa']]);
  assert.ok(!kodlar(s).includes('kurumsal_kimlik'));
});

test('bağ: alt alan adı — aynı kök, www hariç, platform ve başka kök hariç', () => {
  const b = bagCoz(ldSayfa({ '@type': 'Organization', legalName: 'Bekirzade A.Ş.' },
    '<a href="https://express.bekirzade.example/sepet">e</a><a href="https://www.bekirzade.example/x">w</a>'
    + '<a href="https://bekirzade.example/">k</a><a href="https://blog.bekirzade.example">b</a>'
    + '<a href="https://express.bekirzade.example/baska">tekrar</a><a href="/goreli">g</a>'
    + '<a href="https://www.instagram.com/bekirzade">ig</a><a href="https://baska.example/">o</a>'), { son_adres: 'https://www.bekirzade.example/' });
  assert.deepEqual(b.alt_alanlar, [
    { host: 'express.bekirzade.example', nereden: 'baglanti' },
    { host: 'blog.bekirzade.example', nereden: 'baglanti' },
  ]);
  // .com.tr gibi iki parçalı sonek: kök bekirzade.com.tr
  const tr = bagCoz('<a href="https://sube.bekirzade.com.tr/">s</a><a href="https://baska.com.tr/">o</a>', { son_adres: 'https://www.bekirzade.com.tr/' });
  assert.deepEqual(tr.alt_alanlar, [{ host: 'sube.bekirzade.com.tr', nereden: 'baglanti' }]);
});

test('bağ: kardeş site — sameAs ve altbilgi; platform alanı, kendi kök, kamu/altyapı alanı hariç', () => {
  const b = bagCoz(ldSayfa({
    '@type': 'Organization', legalName: 'Recla A.Ş.',
    sameAs: ['https://www.instagram.com/recla', 'https://pcssoft.example/', 'https://www.recla.example/hakkinda', 'https://tr.wikipedia.org/wiki/Recla'],
  }, '<footer><a href="https://www.cryptohighway.example/tr">CH</a><a href="https://wa.me/905321234567">wp</a>'
    + '<a href="https://www.facebook.com/recla">fb</a><a href="https://www.kvkk.gov.tr/">k</a><a href="https://www.kvkk.gov.tr/">kvkk</a></footer>'
    + '<a href="https://govdede.example/">footer dışı bağlantı</a>'), { son_adres: 'https://recla.example/' });
  assert.deepEqual(b.kardes_siteler.find((x) => x.host === 'cryptohighway.example'), { host: 'cryptohighway.example', nereden: 'altbilgi' });
  assert.deepEqual(b.kardes_siteler.find((x) => x.host === 'pcssoft.example'), { host: 'pcssoft.example', nereden: 'jsonld_sameAs' });
  assert.deepEqual(b.kardes_siteler.map((x) => x.host).sort(), ['cryptohighway.example', 'pcssoft.example']);
  assert.deepEqual(b.alt_alanlar, []);
  // en çok 10
  const cok = Array.from({ length: 15 }, (_, i) => '<a href="https://site' + i + '.example/">x</a>').join('');
  assert.equal(bagCoz('<footer>' + cok + '</footer>', { son_adres: 'https://recla.example/' }).kardes_siteler.length, 10);
});

test('bağ: MERSİS / vergi numarası yanıtta geçmez, yalnız kurumsal_kimlik_var: true', () => {
  const html = '<footer>Mersis No: 0123456789012345 · Vergi No: 1234567890 · © 2025 Gül Diş A.Ş.</footer>';
  const s = cozumle(html, bagEk);
  assert.equal(s.baglar.kurumsal_kimlik_var, true);
  const metin = JSON.stringify(s);
  assert.ok(!metin.includes('0123456789012345') && !metin.includes('1234567890'));
  assert.ok(!/mersis/i.test(JSON.stringify(s.baglar)));
  const ld = cozumle(ldSayfa({ '@type': 'Organization', name: 'Gül', taxID: '9876543210', vatID: 'TR9876543210' }), bagEk);
  assert.equal(ld.baglar.kurumsal_kimlik_var, true);
  assert.ok(!JSON.stringify(ld).includes('9876543210'));
  // karşı örnek: numara görünmüyorsa false; rastgele 10 haneli sayı numara sayılmaz
  assert.equal(cozumle('<p>Sipariş 1234567890</p>', bagEk).baglar.kurumsal_kimlik_var, false);
  assert.equal(cozumle(ZENGIN, TAM_EKLER).baglar.kurumsal_kimlik_var, false);
});

test('bulgu kurumsal_kimlik: yalnız iz (legalName ya da ©) yokken; düşük ağırlık, kanıtlı, llms\'den önce', () => {
  const yok = cozumle(BOS, { ...TAM_EKLER, son_adres: 'http://bos.example/' });
  const b = yok.bulgular.find((x) => x.kod === 'kurumsal_kimlik');
  assert.ok(b);
  assert.equal(b.agirlik, 'dusuk');
  assert.equal(b.baslik, 'Sitede şirketin resmî adı görünmüyor');
  assert.equal(b.aciklama, 'Google ve yapay zekâ işletmeni kimin işlettiğini doğrulayamıyor.');
  assert.match(b.kanit, /^bulunamadı: JSON-LD legalName/);
  const llmsli = cozumle(BOS, { ...TAM_EKLER, llms_metni: null, son_adres: 'http://bos.example/' });
  assert.ok(llmsli.bulgular.findIndex((x) => x.kod === 'kurumsal_kimlik') < llmsli.bulgular.findIndex((x) => x.kod === 'llms'));
  assert.equal(llmsli.bulgular[llmsli.bulgular.length - 1].kod, 'llms');
  const bakilan = cozumle(BOS, { ...TAM_EKLER, son_adres: 'http://bos.example/', ic_sayfalar: [{ url: 'http://bos.example/iletisim', html: '<p>x</p>' }] });
  assert.match(bakilan.bulgular.find((x) => x.kod === 'kurumsal_kimlik').kanit, /\/iletisim sayfasında bulunamadı/);
  // iz varken yok
  assert.ok(!kodlar(cozumle('<footer>© 2025 Gül Diş A.Ş.</footer>', TAM_EKLER)).includes('kurumsal_kimlik'));
  assert.ok(!kodlar(cozumle(ldSayfa({ '@type': 'Organization', legalName: 'Gül Diş Ltd. Şti.' }), TAM_EKLER)).includes('kurumsal_kimlik'));
  assert.ok(!kodlar(cozumle(ZENGIN, TAM_EKLER)).includes('kurumsal_kimlik'));
  // yalnız marka ya da üst kuruluş ya da numara: kurumsal iz sayılmaz
  assert.ok(kodlar(cozumle(ldSayfa({ '@type': 'Organization', name: 'Gül', brand: 'Gül Home', parentOrganization: 'Gül Grup A.Ş.' }), TAM_EKLER)).includes('kurumsal_kimlik'));
  // © var ama şirket türü yok: iz yok
  assert.ok(kodlar(cozumle('<footer>© 2025 Gül Diş</footer>', TAM_EKLER)).includes('kurumsal_kimlik'));
  // tek_sey: başka bulgu yokken kurumsal_kimlik öne çıkar
  const tek = cozumle(ZENGIN.replace('© 2025 Gül Diş Ltd. Şti.', 'telif Gül Diş'), TAM_EKLER);
  assert.equal(tek.tek_sey.kod, 'kurumsal_kimlik');
});

test('bağ: kardeş site yanlış pozitifleri — rehber/yorum/dizin, oda, e-ticaret altyapısı, ajan imzası dışlanır', () => {
  const b = bagCoz(ldSayfa({
    '@type': 'Organization', legalName: 'Recla A.Ş.',
    sameAs: ['https://www.tripadvisor.com.tr/x', 'https://foursquare.com/v/x', 'https://www.yelp.com/biz/x', 'https://www.sikayetvar.com/x',
      'https://g.co/kgs/x', 'https://www.pinterest.com/x', 'https://www.crunchbase.com/organization/x', 'https://gercekkardes.example/'],
  }, '<footer>Tasarım: <a href="https://webajansim.example">Web Ajansım</a> <a href="https://www.tursab.org.tr/">TÜRSAB</a>'
    + ' <a href="https://www.ticimax.com/">Ticimax</a> <a href="https://x.example/" title="Powered by">x</a>'
    + ' <a href="https://sektor.example/">Sektör</a></footer>'), { son_adres: 'https://recla.example/' });
  assert.deepEqual(b.kardes_siteler.map((x) => x.host).sort(), ['gercekkardes.example', 'sektor.example']);
});

test('bağ: <main> açılınca kapanmamış <footer> sayacı sıfırlanır; cdn/static/mail alt alanı listelenmez', () => {
  const b = bagCoz('<footer>© x<main><a href="https://partner.example/">p</a></main>'
    + '<a href="https://cdn.recla.example/a.js">a</a><a href="https://static.recla.example/b">b</a><a href="https://mail.recla.example/">m</a>'
    + '<a href="https://express.recla.example/">e</a>', { son_adres: 'https://recla.example/' });
  assert.deepEqual(b.kardes_siteler, []);
  assert.deepEqual(b.alt_alanlar.map((x) => x.host), ['express.recla.example']);
});

test('bağ: © ile şirket türü arasındaki numara/etiket şirket adına ve kanıta girmez', () => {
  for (const [html, ad] of [
    ['<footer>© 2025 Mersis No 0123456789012345 Örnek A.Ş.</footer>', 'Örnek A.Ş.'],
    ['<footer>© 2025 Vergi No 1234567890 Örnek Ltd. Şti.</footer>', 'Örnek Ltd. Şti.'],
    ['<footer>© 2025 Tel 05321234567 Örnek Ltd. Şti.</footer>', 'Örnek Ltd. Şti.'],
  ]) {
    const s = cozumle(html, bagEk);
    assert.equal(s.baglar.sirket.length, 1, html);
    assert.equal(s.baglar.sirket[0].ad, ad);
    assert.ok(!/\d{5}|mersis|vergi|tel\b/i.test(JSON.stringify(s.baglar.sirket)), html);
  }
  // yalnız numara + tür: ad yok, şirket eklenmez
  assert.deepEqual(cozumle('<footer>© 2025 Mersis No 0123456789012345 A.Ş.</footer>', bagEk).baglar.sirket, []);
});

test('bağ: legalName düğümü sırasından bağımsız; bulgu yalnız gerçekten iz yokken (parentOrganization önce gelse de)', () => {
  const org = { '@type': 'Organization', '@id': '#org', legalName: 'X Holding A.Ş.', name: 'X' };
  const rest = { '@type': 'Restaurant', name: 'Lokanta', parentOrganization: { '@id': '#org' } };
  for (const graf of [[org, rest], [rest, org]]) {
    const s = cozumle(ldSayfa({ '@graph': graf }), bagEk);
    assert.ok(s.baglar.sirket.some((x) => x.ad === 'X Holding A.Ş.'));
    assert.ok(!s.bulgular.some((x) => x.id === 'kurumsal_kimlik'), JSON.stringify(graf.map((g) => g['@type'])));
  }
});

test('bağ: Türkçe uzun şirket türleri ve virgüllü İngilizce biçim', () => {
  const ad = (h) => (cozumle('<footer>' + h + '</footer>', bagEk).baglar.sirket[0] || {}).ad;
  assert.equal(ad('© 2025 Örnek Gıda Sanayi ve Ticaret Anonim Şirketi'), 'Örnek Gıda Sanayi ve Ticaret Anonim Şirketi');
  assert.equal(ad('© 2025 Örnek Yazılım Limited Şirketi'), 'Örnek Yazılım Limited Şirketi');
  assert.equal(ad('© 2025 Acme Widgets, Inc.'), 'Acme Widgets, Inc.');
});

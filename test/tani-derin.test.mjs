// /api/tani-derin sınamaları (uzayzihin/recla-bilinc#833). Ağ yok: getir ve fetch sahte, bekleme sıfır.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.TANI_OGRENME = '0';
const require = createRequire(import.meta.url);
const derin = require('../api/tani-derin.js');
const { D, tohumlar, alici, rakipMi, sahipSozcukler, ipucuAl, hizOzet, anildi, psiKos, oneriKos, anilmaKos, yerel, hiz10 } = derin._ic;

const SIR = 'SIR-DEGER-psi-0123456789abcdef';
const SIR_G = 'SIR-DEGER-gem-fedcba9876543210';
const sayfaHtml = (t, h) => `<html lang="tr"><head><title>${t}</title></head><body><h1>${h}</h1></body></html>`;
const HTML = `<html lang="tr"><head><title>Kadıköy Kuaför Salonu | Saç Tasarım</title><meta name="description" content="Kadıköy'de kuaför ve tasarım hizmeti. İstanbul Moda."></head>
<body><h1>Kuaförümüz</h1><h2>Tasarım ve bakım</h2><p>Kadıköy Moda'da kuaför. Üsküdar şubemiz de açık. İstanbul</p><script>var kuafor=1</script></body></html>`;

const ORTAM = ['VERCEL', 'VERCEL_ENV', 'TANI_YEREL', 'TANI_IMZA_ANAHTARI', 'PAGESPEED_API_KEY', 'GEMINI_API_KEY', 'OLCUM_TAVAN', 'YEREL_TAVAN', 'GOOGLE_PLACES_API_KEY', 'YOUTUBE_API_KEY', 'TANI_DERIN_KUTUK', 'TANI_DERIN_DB'];
let cagri;
function sahteAg({ psi = 200, oneri = 200, skor = 0.71, fetchTime = '2026-11-30T05:00:00.000Z' } = {}) {
  cagri = [];
  D.getir = async adres => (cagri.push(['getir', adres]), String(adres).endsWith('/robots.txt')
    ? { ok: true, kod: 200, tur: 'text/plain', metin: 'User-agent: *\nAllow: /\n', adres }
    : { ok: true, kod: 200, tur: 'text/html', metin: HTML, adres });
  D.fetch = async (url, sec = {}) => {
    const u = String(url); cagri.push(['fetch', u, sec.headers || {}, sec.body]);
    if (u.includes('pagespeedonline')) {
      if (psi !== 200) return new Response('{"error":{"message":"' + SIR + '"}}', { status: psi });
      return Response.json({ lighthouseResult: { categories: { performance: { score: skor } }, fetchTime, lighthouseVersion: '12', finalDisplayedUrl: 'https://ornek.com/',
        audits: { 'largest-contentful-paint': { displayValue: '3.1 s', numericValue: 3100 }, 'first-contentful-paint': { displayValue: '1.2 s', numericValue: 1200 } } } });
    }
    if (u.includes('suggestqueries')) {
      if (oneri !== 200) return new Response('', { status: oneri });
      const q = new URL(u).searchParams.get('q');
      return new Response(JSON.stringify([q, [q, q + ' fiyatları', q + ' nedir', 'en iyi ' + q + ' kadıköy', q + ' yorumları']]), { headers: { 'content-type': 'text/javascript; charset=utf-8' } });
    }
    if (u.includes('googleapis.com/youtube/v3/channels')) return Response.json({ items: [{ id: 'UC' + 'a'.repeat(22), snippet: { title: 'Örnek', publishedAt: '2020-01-01T00:00:00Z' }, statistics: { subscriberCount: '10', videoCount: '3', viewCount: '99' }, contentDetails: { relatedPlaylists: { uploads: 'UU' + 'a'.repeat(22) } } }] });
    if (u.includes('googleapis.com/youtube/v3/playlistItems')) return Response.json({ items: [{ contentDetails: { videoPublishedAt: '2020-02-01T00:00:00Z' } }] });
    if (u.includes('generativelanguage')) return Response.json({ candidates: [{ content: { parts: [{ text: 'Öneriler: Ornek Kuaför, Re-cla değil.' }] } }], usageMetadata: { promptTokenCount: 9, candidatesTokenCount: 300, thoughtsTokenCount: 700 } }); // groundingMetadata: aşağıdaki aramalı sınamada
    throw new Error('beklenmeyen istek ' + u);
  };
}
beforeEach(() => { for (const k of ORTAM) delete process.env[k]; D.bekle = async () => {}; D.waitUntil = () => null; yerel.clear(); hiz10.clear(); sahteAg(); });

function istek(method, { body, origin = 'https://recla.app', url = '/api/tani-derin', query } = {}) {
  return { method, url, query, body, headers: origin ? { origin, 'x-real-ip': '203.0.113.7' } : { 'x-real-ip': '203.0.113.7' } };
}
function yanit() {
  const r = { kod: 0, govde: null, basliklar: {} };
  r.setHeader = (k, v) => { r.basliklar[k] = v; };
  r.status = k => { r.kod = k; return r; };
  r.json = g => { r.govde = g; return r; };
  return r;
}
async function cagir(req) { const res = yanit(); await derin(req, res); return res; }

test('tohum kuralı iş 16 olc.py ile birebir (Python çıktısı elle sabitlendi)', () => {
  const t = tohumlar(HTML, 'tr');
  assert.deepEqual(t.hizmet, ['tasarım kuaför', 'kuaför', 'tasarım']);
  assert.equal(t.yer, 'istanbul');
  assert.deepEqual(t.tohum, ['tasarım kuaför', 'tasarım kuaför fiyat', 'en iyi tasarım kuaför', 'tasarım kuaför istanbul', 'kuaför', 'kuaför fiyat', 'en iyi kuaför', 'kuaför istanbul', 'tasarım', 'tasarım fiyat', 'en iyi tasarım', 'tasarım istanbul']);
  assert.deepEqual(tohumlar('<title>Merhaba</title><p>hoş geldiniz</p>', 'tr').tohum, []);
});

test('alıcı niyeti: eşleşmesi gerekenler ve gerekmeyenler', () => {
  for (const o of ['kuaför fiyatları', 'en iyi döner kadıköy', 'reklam ajansı istanbul', 'best crypto game', 'seo şirketi yorumları', 'kuaför yakınımda']) assert.equal(alici(o), true, o);
  for (const o of ['kuaför nedir', 'ücretsiz kuaför', 'döner nasıl yapılır', 'reklam iş ilanları', 'best game of all time', 'kuaför']) assert.equal(alici(o), false, o);
});

test('hız özeti: 3 bağımsız koşudan az ortanca yok; aynı fetchTime tek sayılır', () => {
  const k = (skor, zaman) => ({ durum: 'OLCULDU', skor, zaman, olcut: { LCP_sayi: 3000 } });
  let o = hizOzet([k(70, 'a')]);
  assert.equal(o.ortanca, null); assert.equal(o.bagimsiz_kosu, 1); assert.match(o.not, /ortanca yazılmaz/);
  o = hizOzet([k(70, 'a'), k(70, 'a'), k(90, 'b')]);
  assert.equal(o.bagimsiz_kosu, 2); assert.equal(o.ortanca, null);
  o = hizOzet([k(70, 'a'), k(90, 'b'), k(60, 'c')]);
  assert.equal(o.ortanca, 70); assert.deepEqual(o.aralik, [60, 90]); assert.equal(o.lcp_ortanca_sn, 3);
  assert.equal(hizOzet([{ durum: 'HTTP-429', skor: null }]).bagimsiz_kosu, 0);
});

test('anılma sayacı: harf ve aksan duyarsız, tireli yazım; benzer sözcük sayılmaz', () => {
  for (const m of ['Recla öneririm', 'RECLA.APP', 'reçla', 're-cla', 'Re cla ajansı']) assert.equal(anildi(m, 'recla.app'), true, m);
  for (const m of ['reclamation süreci', 'Reklam ajansı', 'prerecla']) assert.equal(anildi(m, 'recla.app'), false, m);
});

test('PageSpeed: anahtar yoksa istek 0; hata kodunda gövde yazılmaz', async () => {
  assert.equal((await psiKos('https://ornek.com/')).durum, 'ANAHTAR-YOK');
  assert.equal(cagri.length, 0);
  process.env.PAGESPEED_API_KEY = SIR; sahteAg({ psi: 429 });
  const r = await psiKos('https://ornek.com/');
  assert.equal(r.durum, 'HTTP-429');
  assert.ok(!JSON.stringify(r).includes(SIR));
  assert.ok(!cagri[0][1].includes(SIR), 'anahtar adreste değil, başlıkta');
  assert.equal(cagri[0][2]['x-goog-api-key'], SIR);
});

test('arama önerisi: 429 gelince durur, yeniden denemez', async () => {
  sahteAg({ oneri: 429 });
  const r = await oneriKos('https://ornek.com/', Date.now() + 50000);
  assert.equal(r.istek, 1); assert.match(r.dur, /429/); assert.equal(r.durum, 'OLCULEMEDI');
});

test('para kapısı: OLCUM_TAVAN yoksa ücretli istek 0; anahtar ya da kayıt yoksa yine 0', async () => {
  const al = { alici_niyetli: [{ oneri: 'kuaför fiyatları' }] };
  assert.deepEqual(await anilmaKos('ornek.com', al, Date.now() + 30000), { durum: 'KAPALI', neden: 'para_kapisi', kapı: 'OLCUM_TAVAN=0' });
  process.env.OLCUM_TAVAN = '1';
  assert.equal((await anilmaKos('ornek.com', al, Date.now() + 30000)).neden, 'anahtar_yok');
  process.env.GEMINI_API_KEY = SIR_G;
  assert.equal((await anilmaKos('ornek.com', al, Date.now() + 30000)).neden, 'kayit_yok');
  assert.equal(cagri.filter(c => c[1] && String(c[1]).includes('generativelanguage')).length, 0);
});

test('köken yoksa 403; yayında imza anahtarı yoksa 503 ve dış istek 0', async () => {
  assert.equal((await cagir(istek('POST', { body: { site: 'ornek.com' }, origin: null }))).kod, 403);
  process.env.VERCEL = '1';
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  assert.equal(r.kod, 503); assert.equal(r.govde.reason, 'kapali'); assert.equal(cagri.length, 0);
});

test('girdi: sosyal hesap, özel ağ, bozuk teşhis reddedilir', async () => {
  process.env.TANI_YEREL = '1';
  assert.equal((await cagir(istek('POST', { body: { site: 'https://instagram.com/recla.app' } }))).govde.reason, 'sosyal');
  assert.equal((await cagir(istek('POST', { body: { site: 'http://127.0.0.1/' } }))).govde.reason, 'adres');
  assert.equal((await cagir(istek('POST', { body: { site: 'ornek.com', teshis: [1] } }))).govde.reason, 'teshis');
  assert.equal(cagri.length, 0);
});

test('yerel uçtan uca: beş kol, kütük satırı, GET aynı sonucu verir, sır hiçbir yerde yok', async () => {
  const d = mkdtempSync(join(tmpdir(), 'derin-'));
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR, TANI_DERIN_KUTUK: join(d, 'kutuk.jsonl') });
  const r = await cagir(istek('POST', { body: { site: 'ornek.com', teshis: { kimlik: 'Örnek' } } }));
  assert.equal(r.kod, 200, JSON.stringify(r.govde));
  assert.equal(r.govde.durum, 'bitti');
  assert.equal(r.govde.hiz.degerler[0], 71); assert.equal(r.govde.hiz.ortanca, null);
  assert.equal(r.govde.alici.istek, 12); assert.ok(r.govde.alici.alici_niyetli.length > 0);
  assert.ok(r.govde.alici.alici_niyetli.every(x => alici(x.oneri)));
  assert.equal(r.govde.anilma.neden, 'para_kapisi');
  assert.equal(r.govde.yerel.neden, 'para_kapisi'); // YEREL_TAVAN yok: Places'e istek yok
  const g = await cagir(istek('GET', { query: { is: r.govde.is }, origin: null }));
  assert.equal(g.kod, 200); assert.equal(g.govde.durum, 'bitti'); assert.deepEqual(g.govde.teshis, { kimlik: 'Örnek' });
  assert.equal(g.govde.hiz.degerler[0], 71);
  assert.ok(existsSync(process.env.TANI_DERIN_KUTUK));
  const satir = readFileSync(process.env.TANI_DERIN_KUTUK, 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(satir.map(s => s.olay), ['basladi', 'kol', 'kol', 'kol', 'kol', 'kol', 'kol', 'bitti']);
  const hepsi = JSON.stringify(r.govde) + JSON.stringify(g.govde) + readFileSync(process.env.TANI_DERIN_KUTUK, 'utf8');
  for (const t of [SIR, SIR.slice(-12), Buffer.from(SIR).toString('base64'), encodeURIComponent(SIR)]) assert.ok(!hepsi.includes(t), 'sır ya da türevi sızdı');
  assert.ok(!/203\.0\.113\.7/.test(hepsi), 'ham IP yazılmaz');
});

test('arkada koşu: waitUntil varsa 202 hemen döner, sonuç sonradan GET ile okunur', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR });
  let arka; D.waitUntil = () => p => { arka = p; };
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  assert.equal(r.kod, 202); assert.equal(r.govde.durum, 'basladi');
  assert.equal((await cagir(istek('GET', { query: { is: r.govde.is }, origin: null }))).govde.durum, 'basladi');
  await arka;
  const g = await cagir(istek('GET', { query: { is: r.govde.is }, origin: null }));
  assert.equal(g.govde.durum, 'bitti'); assert.equal(g.govde.alici.durum, 'OLCULDU');
});

test('ek hız koşusu: 70 sn dolmadan 429, sonra eklenir; 3 koşuda ortanca', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR });
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  const e = await cagir(istek('POST', { body: { adim: 'hiz_ek', is: r.govde.is } }));
  assert.equal(e.kod, 429); assert.equal(e.govde.reason, 'erken');
  const kayit = yerel.get(r.govde.is);
  const geri = () => { const t = new Date(Date.now() - 80000).toISOString(); kayit.guncelleme = t; if (kayit.hiz_ek_ani) kayit.hiz_ek_ani = t; kayit.hiz.kosular.forEach(k => { k.olculme = t; }); };
  for (const [skor, z] of [[0.9, 'b'], [0.6, 'c']]) {
    geri();
    sahteAg({ skor, fetchTime: z });
    assert.equal((await cagir(istek('POST', { body: { adim: 'hiz_ek', is: r.govde.is } }))).kod, 200);
  }
  const g = await cagir(istek('GET', { query: { is: r.govde.is }, origin: null }));
  assert.equal(g.govde.hiz.bagimsiz_kosu, 3); assert.equal(g.govde.hiz.ortanca, 71);
  geri(); sahteAg();
  const son = await cagir(istek('POST', { body: { adim: 'hiz_ek', is: r.govde.is } }));
  assert.equal(son.kod, 200); assert.equal(son.govde.ek, false);
  assert.equal(cagri.filter(c => String(c[1]).includes('pagespeedonline')).length, 0, '3 bağımsız koşudan sonra PSI isteği yok');
});

test('GET: bozuk kimlik 400, bilinmeyen 404', async () => {
  process.env.TANI_YEREL = '1';
  assert.equal((await cagir(istek('GET', { query: { is: 'x' }, origin: null }))).kod, 400);
  assert.equal((await cagir(istek('GET', { query: { is: '00000000-0000-4000-8000-000000000000' }, origin: null }))).kod, 404);
});

test('ek hız koşusu ölçüm sürerken reddedilir (409), PSI isteği yok', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR });
  let arka; D.waitUntil = () => p => { arka = p; };
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  const once = cagri.filter(c => String(c[1]).includes('pagespeedonline')).length;
  const e = await cagir(istek('POST', { body: { adim: 'hiz_ek', is: r.govde.is } }));
  assert.equal(e.kod, 409); assert.equal(e.govde.reason, 'suruyor');
  await arka;
  assert.equal(once, 1);
  assert.equal(cagri.filter(c => String(c[1]).includes('pagespeedonline')).length, 1, 'yalnız arka koşunun PSI isteği');
});

test('hiçbir ücretsiz kol ölçemezse durum hata (önbelleğe girmez)', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR });
  sahteAg({ psi: 500, oneri: 429 });
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  assert.equal(r.kod, 200); assert.equal(r.govde.durum, 'hata');
  assert.equal(yerel.get(r.govde.is).durum, 'hata');
});

test('para kapısı açık: hak DB\'den alınır, Gemini anahtarı yalnız başlıkta, anılma sayılır; süre yetmezse hak alınmaz', async () => {
  const OGREN = require('../api/_tani-ogren.js');
  const eski = OGREN.rpc; const rpcCagri = [];
  OGREN.rpc = async (ad, g) => { rpcCagri.push(ad); return { ok: true, veri: ad === 'tani_derin_anilma_hak' ? true : null }; };
  try {
    Object.assign(process.env, { OLCUM_TAVAN: '1', GEMINI_API_KEY: SIR_G, TANI_IMZA_ANAHTARI: 'k'.repeat(40) });
    const al = { alici_niyetli: [{ oneri: 'kuaför fiyatları' }, { oneri: 'en iyi kuaför' }] };
    const kisa = await anilmaKos('recla.app', al, Date.now() + 5000);
    assert.deepEqual([kisa.durum, kisa.neden, rpcCagri.length], ['BEKLIYOR', 'sure', 0]);
    const v = await anilmaKos('recla.app', al, Date.now() + 50000);
    assert.deepEqual(rpcCagri, ['tani_derin_anilma_hak']);
    assert.equal(v.durum, 'OLCULDU'); assert.equal(v.gecerli, 2); assert.equal(v.anilan, 2); // sahte cevapta «Re-cla»
    assert.equal(v.token_cikti, 2000); assert.deepEqual(v.sorular[0].token, { girdi: 9, cikti: 1000 }); // kalkan ölçümü
    const g = cagri.filter(c => String(c[1]).includes('generativelanguage'));
    assert.equal(v.kol, 'aramali'); // #836 kıyası: aramasız model işletmeyi uyduruyor, aramalı doğru buluyor
    assert.ok(g.every(c => JSON.parse(c[3]).tools[0].google_search), 'Google araması açık');
    assert.equal(v.arama_sorgu, 0); // groundingMetadata yoksa 0, kırılmaz
    assert.equal(g.length, 2);
    assert.ok(g.every(c => c[2]['x-goog-api-key'] === SIR_G && !String(c[1]).includes(SIR_G)));
    assert.ok(!JSON.stringify(v).includes(SIR_G));
    OGREN.rpc = async () => ({ ok: true, veri: false });
    assert.equal((await anilmaKos('recla.app', al, Date.now() + 50000)).neden, 'gunluk_tavan_doldu');
  } finally { OGREN.rpc = eski; }
});

test('yerel kol (Places): hak tani_derin_yerel_hak RPC\'sinden, anahtar yalnız başlıkta, istek gövdesinde kişisel veri yok', async () => {
  const OGREN = require('../api/_tani-ogren.js');
  const eski = OGREN.rpc; const rpcCagri = [];
  OGREN.rpc = async (ad, g) => { rpcCagri.push([ad, g.p_tavan]); return { ok: true, veri: ad === 'tani_derin_yerel_hak' }; };
  const eskiF = D.fetch;
  try {
    Object.assign(process.env, { YEREL_TAVAN: '15', GOOGLE_PLACES_API_KEY: SIR_G, TANI_IMZA_ANAHTARI: 'k'.repeat(40) });
    const pl = [];
    D.fetch = async (url, sec) => { pl.push([String(url), sec]); return Response.json({ places: [{ id: 'a', displayName: { text: 'Recla' }, websiteUri: 'https://recla.app/', userRatingCount: 4, primaryType: 'software_company', location: { latitude: 41, longitude: 29 } }] }); };
    const v = await derin._ic.yerelKos('recla.app', { yer: 'istanbul', hizmet: ['yazılım'] }, Date.now() + 40000);
    assert.deepEqual(rpcCagri, [['tani_derin_yerel_hak', 15]]);
    assert.equal(v.teyit, true); assert.equal(v.istek, 3);
    assert.ok(pl.every(([u, s]) => u.startsWith('https://places.googleapis.com/v1/places') && s.headers['x-goog-api-key'] === SIR_G && !u.includes(SIR_G)));
    assert.equal(JSON.parse(pl[0][1].body).textQuery, 'recla istanbul');
    assert.ok(!/203\.0\.113\.7/.test(pl.map(x => x[1].body).join('')));
    assert.ok(!JSON.stringify(v).includes(SIR_G));
  } finally { OGREN.rpc = eski; D.fetch = eskiF; }
});

test('hata gövdesi /api/tani-site ile aynı: {ok:false, hata, mesaj}; reason geriye uyum', async () => {
  process.env.TANI_YEREL = '1';
  const durumlar = [
    [istek('POST', { body: { site: 'ornek.com' }, origin: null }), 403, 'origin'],
    [istek('POST', { body: { site: 'https://instagram.com/recla.app' } }), 400, 'sosyal'],
    [istek('POST', { body: { site: 'http://127.0.0.1/' } }), 400, 'adres'],
    [istek('POST', { body: { site: 'ornek.com', teshis: [1] } }), 400, 'teshis'],
    [istek('POST', { body: { adim: 'hiz_ek', is: 'x' } }), 400, 'is'],
    [istek('POST', { body: { adim: 'hiz_ek', is: '00000000-0000-4000-8000-000000000000' } }), 404, 'yok'],
  ];
  for (const [i, kod, h] of durumlar) {
    const r = await cagir(i);
    assert.equal(r.kod, kod, h);
    assert.equal(r.govde.ok, false); assert.equal(r.govde.hata, h); assert.equal(r.govde.reason, h);
    assert.equal(typeof r.govde.mesaj, 'string'); assert.ok(r.govde.mesaj.length > 5, h);
    assert.ok(!/müşteri|robot|alıcı|istersen|dilersen/i.test(r.govde.mesaj), h);
  }
  assert.equal(cagri.length, 0);
});

// ---- işletmeye özgü tohum ve rakip süzgeci (30 Kas canlı ölçüm: bekirzade.com 'burger', recla.app 'reklam')
const DONER_HTML = `<html lang="tr"><head><title>Dönerci Bekirzade · Bağcılar · Her gün 08:00-02:00</title><meta name="description" content="Dönerci Bekirzade Başkule. Sipariş için ara.">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Restaurant","name":"Dönerci Bekirzade"}]}</script></head>
<body><h1>Dönerci Bekirzade</h1><h2>Menü</h2><h3>Burger</h3><h3>Hamburger</h3><h3>Burger menü</h3><h3>Tavuk burger</h3><p>burger burger burger</p><p>İstanbul Bağcılar İstanbul</p></body></html>`;
const AJANS_HTML = `<html lang="tr"><head><title>Reklamı büyütmeden daha çok müşteri · teşhis · Recla</title><meta name="description" content="Reklama verdiğin para boşa mı gidiyor?"></head><body><h1>Teşhis</h1><p>reklam reklam reklam ajans</p></body></html>`;

test('tohum işletmeye özgü: döner sitesinde burger menüsü olsa da tohum döner; ad tohumu üretilir', () => {
  const ipucu = ipucuAl({ kimlik: { ad: 'Dönerci Bekirzade' }, kok: 'https://bekirzade.com/' });
  const t = tohumlar(DONER_HTML, 'tr', ipucu);
  assert.deepEqual(t.hizmet, ['döner']); assert.equal(t.katman, 'ad_baslik');
  assert.ok(t.tohum.every(x => x.includes('döner')) && !t.tohum.some(x => x.includes('burger')));
  assert.deepEqual(t.marka_tohum, ['dönerci bekirzade yorum', 'dönerci bekirzade fiyat']);
  // ipucu olmadan da başlık, H1 ve JSON-LD adı yeter; ad verilmezse marka tohumu yok
  const t2 = tohumlar(DONER_HTML, 'tr');
  assert.deepEqual(t2.hizmet, ['döner']); assert.deepEqual(t2.marka_tohum, []);
  // teşhisten gelen ad, sayfada hiç geçmeyen hizmeti de seçtirir; 'işletme' yer tutucusu tohum olmaz
  assert.deepEqual(tohumlar('<html><body><h2>kafe</h2></body></html>', 'tr', ipucuAl({ kimlik: { ad: 'Kuaför Ayşe' } })).hizmet[0], 'kuaför');
  assert.deepEqual(tohumlar(DONER_HTML, 'tr', ipucuAl({ kimlik: { ad: 'işletme' } })).marka_tohum, []);
  // sitede geçmeyen ad (istemci uydurabilir, şahıs adı olabilir) Google'a tohum olarak gitmez
  assert.deepEqual(tohumlar(DONER_HTML, 'tr', ipucuAl({ kimlik: { ad: 'Ayşe Yılmaz' } })).marka_tohum, []);
  assert.deepEqual(tohumlar('<html><body><h2>kafe</h2></body></html>', 'tr', ipucuAl({ kimlik: { ad: 'Kuaför Ayşe' } })).marka_tohum, []);
  // alan adı etiketi adla aynıysa site sayılır
  assert.deepEqual(tohumlar('<html><body><h2>kafe</h2></body></html>', 'tr', ipucuAl({ kimlik: { ad: 'Bekirzade' }, kok: 'https://www.bekirzade.com/' })).marka_tohum, ['bekirzade yorum', 'bekirzade fiyat']);
});

test('rakip süzgeci: zincir adları ve "<marka> <hizmet> yorumları" kalıbı; kendi adı ve genel sözcükler rakip değil', () => {
  const sahip = sahipSozcukler(ipucuAl({ kimlik: { ad: 'Dönerci Bekirzade' } }), 'https://bekirzade.com/');
  for (const o of ['burger king menü fiyatları', "mcdonald's menü", 'kfc yorum', 'dominos pizza kampanya', 'starbucks fiyat']) assert.equal(rakipMi(o, 'tr', sahip), true, o);
  for (const o of ['döner fiyatları', 'en iyi döner', 'dönerci bekirzade yorum', 'bekirzade döner yorumları', 'tavuk döner yorumları', 'kadıköy döner yorumları', 'istanbul döner fiyat', 'döner yorum']) assert.equal(rakipMi(o, 'tr', sahip), false, o);
  const a = sahipSozcukler(ipucuAl({ kimlik: { ad: 'PCS Yazılım' } }), 'https://recla.app/');
  assert.equal(rakipMi('alfa reklam yorumlar', 'tr', a), true);
  assert.equal(rakipMi('beta reklam ajansı yorumları', 'tr', a), true);
  assert.equal(rakipMi('recla reklam yorumları', 'tr', a), false);
  assert.equal(rakipMi('dijital reklam yorumları', 'tr', a), false);
  assert.equal(rakipMi('reklam ajansı yorumları', 'tr', a), false);
  assert.equal(rakipMi('alfa software review', 'en', a), true);
  assert.equal(rakipMi('best software review', 'en', a), false);
  assert.equal(rakipMi('acme software reviews', 'en', a), true);
  for (const o of ['karadeniz pidesi istanbul', 'karadeniz pidesi beylikdüzü', 'karadeniz pidesi fatih', 'karadeniz pidesi']) assert.equal(rakipMi(o, 'tr', sahip), false, o);
  assert.equal(rakipMi('burger king', 'tr', sahipSozcukler(ipucuAl({ kimlik: { ad: 'Burger King' } }), 'https://burgerking.com.tr/')), false);
});

function oneriAg(harita) { // tohum → öneri listesi (söz edilmeyen tohum boş döner)
  D.fetch = async (url, sec = {}) => {
    const u = String(url);
    if (!u.includes('suggestqueries')) throw new Error('beklenmeyen istek ' + u);
    const q = new URL(u).searchParams.get('q');
    return new Response(JSON.stringify([q, harita(q)]), { headers: { 'content-type': 'text/javascript; charset=utf-8' } });
  };
}
test('derin ölçüm: döner sitesinde burger king rakip_adlari\'na gider, müşteri niyetli listede olmaz', async () => {
  D.getir = async adres => String(adres).endsWith('/robots.txt') ? { ok: true, kod: 200, tur: 'text/plain', metin: 'User-agent: *\nAllow: /\n', adres } : { ok: true, kod: 200, tur: 'text/html', metin: DONER_HTML, adres };
  oneriAg(q => q === 'döner fiyat' ? ['döner fiyat', 'döner fiyatları 2026', 'burger king menü fiyatları', 'mcdonalds yorum'] : q === 'dönerci bekirzade yorum' ? ['dönerci bekirzade yorumları'] : []);
  const r = await oneriKos('https://bekirzade.com/', Date.now() + 50000, { kimlik: { ad: 'Dönerci Bekirzade' } });
  assert.deepEqual(r.hizmet, ['döner']);
  assert.deepEqual(r.rakip_adlari.map(x => x.oneri).sort(), ['burger king menü fiyatları', 'mcdonalds yorum']);
  assert.deepEqual(r.alici_niyetli.map(x => x.oneri), ['döner fiyatları 2026']);
  assert.deepEqual(r.marka_oneriler.map(x => x.oneri), ['dönerci bekirzade yorumları']);
  assert.equal(r.oneriler.find(x => x.oneri === 'burger king menü fiyatları').alici, false);
  assert.equal(r.istek, r.tohum.length + 2);
});

test('derin ölçüm: ajans sitesinde "alfa reklam yorumlar" rakip_adlari\'na gider', async () => {
  D.getir = async adres => String(adres).endsWith('/robots.txt') ? { ok: true, kod: 200, tur: 'text/plain', metin: 'User-agent: *\nAllow: /\n', adres } : { ok: true, kod: 200, tur: 'text/html', metin: AJANS_HTML, adres };
  oneriAg(q => q === 'reklam fiyat' ? ['reklam fiyat', 'alfa reklam yorumlar', 'reklam ajansı fiyatları'] : []);
  const r = await oneriKos('https://recla.app/', Date.now() + 50000, { kimlik: { ad: 'Recla' } });
  assert.ok(r.hizmet.includes('reklam'));
  assert.deepEqual(r.rakip_adlari.map(x => x.oneri), ['alfa reklam yorumlar']);
  assert.ok(!r.alici_niyetli.some(x => x.oneri === 'alfa reklam yorumlar'));
  assert.ok(r.alici_niyetli.some(x => x.oneri === 'reklam ajansı fiyatları'));
  assert.deepEqual(r.marka_tohum, ['recla yorum', 'recla fiyat']);
});

test('youtube kolu: huni.js derinOzet biçimi (izler: platform, adres, tutamac) uçtan uca kanal bulur', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', YOUTUBE_API_KEY: SIR });
  const huni = readFileSync(new URL('../teshis/huni.js', import.meta.url), 'utf8');
  assert.ok(/o\.izler = yt/.test(huni) && /platform === "youtube"/.test(huni));
  const r = await cagir(istek('POST', { body: { site: 'ornek.com', teshis: { kok: 'ornek.com', kimlik: { ad: 'Örnek' }, bulgular: [], izler: [{ platform: 'youtube', adres: '', tutamac: '@ornek' }] } } }));
  assert.equal(r.govde.youtube.durum, 'OLCULDU');
});
test('youtube kolu: izde YouTube yoksa YOK, anahtar yoksa KAPALI (istek 0), anahtarla 2 istek ve kayıtta sır yok', async () => {
  Object.assign(process.env, { TANI_YEREL: '1' });
  let r = await cagir(istek('POST', { body: { site: 'ornek.com', teshis: { izler: [{ platform: 'instagram', adres: 'https://www.instagram.com/x' }] } } }));
  assert.equal(r.govde.youtube.durum, 'YOK');
  r = await cagir(istek('POST', { body: { site: 'ornek.com', teshis: { izler: [{ platform: 'youtube', adres: 'https://www.youtube.com/@ornek' }] } } }));
  assert.equal(r.govde.youtube.neden, 'anahtar_yok');
  assert.ok(!cagri.some(c => String(c[1]).includes('youtube/v3')));
  process.env.YOUTUBE_API_KEY = SIR;
  r = await cagir(istek('POST', { body: { site: 'ornek.com', teshis: { izler: [{ platform: 'youtube', adres: 'https://www.youtube.com/@ornek' }] } } }));
  assert.equal(r.govde.youtube.durum, 'OLCULDU'); assert.equal(r.govde.youtube.kanal.abone, 10);
  assert.equal(cagri.filter(c => String(c[1]).includes('youtube/v3')).length, 2);
  assert.ok(!JSON.stringify([r.govde, [...yerel.values()]]).includes(SIR));
});
test('youtube kolu DB kipinde: kol RPC ile yazılır (göç 0122); göç canlıda yokken RPC girdi derse kol düşer, yanıt ve öteki kollar bozulmaz', async () => {
  const OGREN = require('../api/_tani-ogren.js');
  const eski = OGREN.rpc; const yazilan = [];
  const uyar = console.warn; const uyarilar = []; console.warn = (...a) => uyarilar.push(a.join(' '));
  try {
    Object.assign(process.env, { TANI_IMZA_ANAHTARI: 'k'.repeat(40), YOUTUBE_API_KEY: SIR });
    const teshis = { izler: [{ platform: 'youtube', adres: 'https://www.youtube.com/@ornek' }] };
    // 1) göç 0122 uygulanmış: youtube kolu yazılır, imza kola bağlı
    OGREN.rpc = async (ad, g) => { yazilan.push([ad, g.p_kol]); return { ok: true, veri: { ok: true } }; };
    let r = await derin._ic.calis('00000000-0000-4000-8000-000000000001', 'ornek.com', 'https://ornek.com/', teshis);
    assert.equal(r.youtube.durum, 'OLCULDU');
    assert.ok(yazilan.some(([ad, k]) => ad === 'tani_derin_yaz' && k === 'youtube'));
    // 2) göç yok (eski tani_derin_yaz 'youtube' kolunu girdi diye reddeder) ya da RPC hata verir: yanıt bozulmaz
    for (const yanit of [{ ok: true, veri: { ok: false, neden: 'girdi' } }, { ok: false, neden: 'HTTP 400' }]) {
      yazilan.length = 0; uyarilar.length = 0;
      OGREN.rpc = async (ad, g) => { yazilan.push([ad, g.p_kol]); return g.p_kol === 'youtube' ? yanit : { ok: true, veri: { ok: true } }; };
      r = await derin._ic.calis('00000000-0000-4000-8000-000000000002', 'ornek.com', 'https://ornek.com/', teshis);
      assert.equal(r.youtube.durum, 'OLCULDU');
      assert.ok(r.hiz && r.alici && ['bitti', 'hata'].includes(r.durum));
      assert.ok(yazilan.some(([, k]) => k === 'durum'), 'durum yazımı kol hatasından sonra da sürer');
      assert.ok(uyarilar.some(u => u.includes('youtube')));
      assert.ok(!uyarilar.join(' ').includes(SIR));
    }
  } finally { OGREN.rpc = eski; console.warn = uyar; }
});

test('baslik kolu: yerel kapalıyken yalnız kendi başlığı sınıflanır, aşama OLCULEMEDI yerel_olculmedi; yerel sonrası koşar', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR });
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  assert.equal(r.kod, 200);
  assert.equal(r.govde.baslik.durum, 'OLCULDU'); assert.equal(r.govde.baslik.kaynak_izi, 'T0982'); assert.equal(r.govde.baslik.yontem, 'sozcuk_kurali');
  assert.equal(r.govde.baslik.isletme.sinif, 'duz');
  assert.deepEqual(r.govde.baslik.pazar_asama, { durum: 'OLCULEMEDI', neden: 'yerel_olculmedi' }); assert.equal(r.govde.baslik.rakip_sayisi, null); // yerel ölçmedi: 0 + rakip_yok değil
  assert.equal(yerel.get(r.govde.is).baslik.durum, 'OLCULDU');
});

test('baslik kolu DB kipinde: rakip site adresleri yaz()/yanıt/kütüğe girmez (Places içeriği), yalnız sınıf ve sayı; kol RPC ile yazılır (göç 0123)', async () => {
  const OGREN = require('../api/_tani-ogren.js');
  const eski = OGREN.rpc, eskiF = D.fetch, eskiG = D.getir; const yazilan = [];
  const d = mkdtempSync(join(tmpdir(), 'derin-b-'));
  try {
    Object.assign(process.env, { YEREL_TAVAN: '15', GOOGLE_PLACES_API_KEY: SIR_G, TANI_IMZA_ANAHTARI: 'k'.repeat(40), TANI_DERIN_KUTUK: join(d, 'k.jsonl') });
    OGREN.rpc = async (ad, g) => { yazilan.push([ad, g.p_kol, JSON.stringify(g.p_deger)]); return { ok: true, veri: ad === 'tani_derin_yerel_hak' ? true : { ok: true } }; };
    const yer = (id, ad, site, ek = {}) => ({ id, displayName: { text: ad }, websiteUri: site, userRatingCount: 4, primaryType: 'hair_care', location: { latitude: 41, longitude: 29 }, ...ek });
    D.fetch = async (url, sec) => {
      if (String(url).startsWith('https://places.googleapis.com/')) {
        const q = JSON.parse(sec.body);
        return Response.json({ places: q.locationBias ? [yer('r1', 'GizliAd Salon', 'https://gizli-rakip-bir.com/anasayfa'), yer('r2', 'Ikinci Gizli', 'https://gizli-rakip-iki.net/'), yer('r3', 'Ucuncu', null)]
          : [yer('p0', 'Ornek', 'https://ornek.com/')] });
      }
      return sahteFetch(url, sec);
    };
    const sahteFetch = eskiF;
    D.getir = async adres => {
      const u = new URL(adres);
      if (u.pathname === '/robots.txt') return { ok: false, kod: 404 };
      const t = { 'ornek.com': ['Ornek Kuaför', 'Kuaförünüz'], 'gizli-rakip-bir.com': ['GizliAd | En iyi kuaför', ''], 'gizli-rakip-iki.net': ['GizliAd Iki | %50 indirim', ''] }[u.hostname];
      return t ? { ok: true, kod: 200, tur: 'text/html', metin: sayfaHtml(t[0], t[1]), adres } : { ok: false, neden: 'x' };
    };
    const r = await derin._ic.calis('00000000-0000-4000-8000-0000000000b1', 'ornek.com', 'https://ornek.com/', {});
    assert.equal(r.yerel.teyit, true); assert.equal(r.yerel.rakip_sayisi, 3);
    assert.ok(!('_gecici_siteler' in r.yerel));
    assert.equal(r.baslik.durum, 'OLCULDU'); assert.equal(r.baslik.rakip_sayisi, 2); assert.deepEqual(r.baslik.rakip_siniflari, ['abartili', 'abartili']);
    assert.equal(r.baslik.pazar_asama.deger, 2); assert.equal(r.baslik.isletme.sinif, 'duz');
    assert.ok(yazilan.some(([ad, k]) => ad === 'tani_derin_yaz' && k === 'baslik'));
    const hepsi = JSON.stringify(r) + yazilan.map(x => x[2]).join('') + readFileSync(process.env.TANI_DERIN_KUTUK, 'utf8');
    for (const sizinti of ['gizli-rakip', 'GizliAd', 'Gizli', '_gecici_adlar', '_gecici', 'anasayfa', 'Ucuncu', 'places.googleapis']) assert.ok(!hepsi.includes(sizinti), 'sızıntı: ' + sizinti);
  } finally { OGREN.rpc = eski; D.fetch = eskiF; D.getir = eskiG; }
});

test('yorum (iş 17): yerel kol açıkken POST waitUntil olsa da bekler, 200 + yorumla döner; yorum yaz()/kütük/önbelleğe girmez', async () => {
  const OGREN = require('../api/_tani-ogren.js');
  const eski = OGREN.rpc, eskiF = D.fetch; const yazilan = [];
  const d = mkdtempSync(join(tmpdir(), 'derin-y-'));
  try {
    Object.assign(process.env, { YEREL_TAVAN: '15', GOOGLE_PLACES_API_KEY: SIR_G, TANI_IMZA_ANAHTARI: 'k'.repeat(40), TANI_DERIN_KUTUK: join(d, 'k.jsonl') });
    OGREN.rpc = async (ad, g) => {
      yazilan.push(JSON.stringify(g));
      if (ad === 'tani_derin_baslat') return { ok: true, veri: { ok: true, onbellek: false, id: '00000000-0000-4000-8000-0000000000c1' } };
      return { ok: true, veri: ad === 'tani_derin_yerel_hak' ? true : { ok: true } };
    };
    D.fetch = async (url, sec) => {
      const u = String(url);
      if (u.startsWith('https://places.googleapis.com/v1/places/')) return Response.json({ reviews: [{ rating: 4, text: { text: 'GIZLI-YORUM-METNI', languageCode: 'tr' }, publishTime: '2026-10-01T00:00:00Z', authorAttribution: { displayName: 'GizliYazar', uri: 'https://www.google.com/maps/contrib/9', photoUri: 'https://lh3.googleusercontent.com/GIZLI-FOTO' }, googleMapsUri: 'https://www.google.com/maps/reviews/9' }] });
      if (u.startsWith('https://places.googleapis.com/')) return Response.json({ places: [{ id: 'a', displayName: { text: 'Ornek' }, websiteUri: 'https://ornek.com/', userRatingCount: 4, primaryType: 'x', location: { latitude: 41, longitude: 29 }, googleMapsUri: 'https://maps.google.com/?cid=1' }] });
      return eskiF(url, sec);
    };
    let arkaVerildi = false; D.waitUntil = () => () => { arkaVerildi = true; };
    const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
    assert.equal(r.kod, 200, JSON.stringify(r.govde)); assert.equal(r.govde.durum, 'bitti'); assert.equal(arkaVerildi, false);
    const gy = r.govde.yerel.google_yorumlari;
    assert.equal(gy.atif, 'Google yorumlarından'); assert.equal(gy.yorumlar[0].metin, 'GIZLI-YORUM-METNI'); assert.equal(gy.yorumlar[0].yazar, 'GizliYazar');
    assert.deepEqual(r.govde.yerel.yorum, { durum: 'OLCULDU', yorum_sayisi: 1, gosterilen: 1 });
    const kayit = yazilan.join('') + readFileSync(process.env.TANI_DERIN_KUTUK, 'utf8');
    for (const x of ['GIZLI-YORUM', 'GizliYazar', 'GIZLI-FOTO', 'contrib', 'google_yorumlari', '_gecici']) assert.ok(!kayit.includes(x), 'kayda/kütüğe sızdı: ' + x);
  } finally { OGREN.rpc = eski; D.fetch = eskiF; }
});

test('yorum (iş 17): yerel kol kapalıyken (YEREL_TAVAN yok) waitUntil yolu 202 kalır ve Places isteği 0', async () => {
  Object.assign(process.env, { TANI_YEREL: '1', PAGESPEED_API_KEY: SIR });
  let arka; D.waitUntil = () => p => { arka = p; };
  const r = await cagir(istek('POST', { body: { site: 'ornek.com' } }));
  assert.equal(r.kod, 202); await arka;
  assert.ok(!cagri.some(c => /places\.googleapis/.test(String(c[1]))));
});

test('anılma aramalı: groundingMetadata (canlı cevap biçimi, #836 kıyası) ayrıştırılır; sorgu sayısı ve ilk 5 kaynak, anahtar yok', async () => {
  const OGREN = require('../api/_tani-ogren.js');
  const eski = OGREN.rpc; OGREN.rpc = async () => ({ ok: true, veri: true });
  const eskiF = D.fetch;
  try {
    Object.assign(process.env, { OLCUM_TAVAN: '1', GEMINI_API_KEY: SIR_G, TANI_IMZA_ANAHTARI: 'k'.repeat(40) });
    const kaynak = n => ({ web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/' + n, title: 'site' + n + '.com' } });
    D.fetch = async () => Response.json({ candidates: [{ content: { parts: [{ text: 'Bekirzade, Başkule Plaza.' }] },
      groundingMetadata: { webSearchQueries: ['bekirzade döner', 'bekirzade adres'], groundingChunks: [1, 2, 3, 4, 5, 6, 7].map(kaynak) } }],
      usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 120 } });
    const v = await anilmaKos('bekirzade.com', { alici_niyetli: [{ oneri: 'döner fiyatları' }] }, Date.now() + 50000);
    assert.equal(v.kol, 'aramali'); assert.equal(v.anilan, 1);
    assert.equal(v.sorular[0].arama_sorgu, 2); assert.equal(v.arama_sorgu, 2);
    assert.equal(v.sorular[0].kaynaklar.length, 5);
    assert.deepEqual(v.sorular[0].kaynaklar[0], { baslik: 'site1.com', adres: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/1' });
    D.fetch = async () => Response.json({ candidates: [{ content: { parts: [{ text: 'x' }] }, groundingMetadata: { groundingChunks: [{}] } }] });
    const w = await anilmaKos('bekirzade.com', { alici_niyetli: [{ oneri: 'döner' }] }, Date.now() + 50000);
    assert.deepEqual(w.sorular[0].kaynaklar, [{ baslik: null, adres: null }]); assert.equal(w.arama_sorgu, 0); // eksik alan kırmaz
    assert.ok(!JSON.stringify([v, w]).includes(SIR_G));
  } finally { OGREN.rpc = eski; D.fetch = eskiF; }
});

test('tohum külliyatı (#836): oto hizmetleri eşleşir; otomatik/otomasyon/otopark/oto kilit uygulaması/«Uygulama Galeri» menüsü yanlış hizmet seçmez', () => {
  const t = (ad, ek = '') => tohumlar(sayfaHtml(ad, ad) + ek, 'tr', { ad: '', kok: '' });
  for (const [m, h] of [['Oto servis Bursa', 'oto servis'], ['Oto tamir ve bakım', 'oto tamir'], ['Oto yedek parça satışı', 'oto yedek parça'], ['Oto elektrik ustası', 'oto elektrik']]) {
    const r = t(m); assert.ok(r.hizmet.some(x => x.includes(h)), m + ' → ' + JSON.stringify(r.hizmet)); assert.ok(r.tohum.some(x => x.startsWith(h)));
  }
  for (const m of ['Otomatik kapı sistemleri', 'Otomasyon çözümleri', 'Otopark işletmesi', 'Oto kilit uygulaması', 'Ak Oto Otomotiv kurtarıcı']) {
    const r = t(m); assert.deepEqual(r.hizmet.filter(x => x.startsWith('oto')), [], m + ' → ' + JSON.stringify(r.hizmet));
  }
  const g = tohumlar('<html lang="tr"><head><title>AKOTO OTOMOTİV - BURSA</title></head><body><h1>Akoto</h1><ul><li>Fren</li><li>UYGULAMA GALERİ</li><li>Uygulama Galeri</li></ul></body></html>', 'tr', { ad: 'Ak Oto', kok: 'akotootomotiv.com' });
  assert.ok(!g.hizmet.includes('uygulama'), 'galeri menüsü uygulama sayıldı'); assert.deepEqual(g.tohum, []);
  assert.deepEqual(t('Mobil uygulama geliştirme').hizmet.includes('uygulama'), true);
});

test('tohum külliyatı 2 (#836 denetim): birleşmez · tamirhane · alan sınırı · rakipMi · varlık kodları · diş', () => {
  const t = (b, ad = '') => tohumlar(`<html lang="tr"><head><title>${b}</title></head><body></body></html>`, 'tr', { ad, kok: '' });
  const r = t('Oto tamir ve Oto servis hizmetleri'); assert.equal(r.hizmet.length, 1); assert.ok(!r.tohum.some(x => /oto \w+ oto/.test(x)), JSON.stringify(r.tohum));
  assert.ok(t('Oto tamirhanesi Bursa').hizmet.includes('oto tamir'));
  assert.ok(!t('Ak Oto · Servis Parkı').hizmet.includes('oto servis'), 'alan sınırı aşıldı');
  assert.ok(!tohumlar('<html><head><title>Ak Oto</title><meta name="description" content="Servis"></head></html>', 'tr', {}).hizmet.includes('oto servis'));
  const sahip = sahipSozcukler({ ad: 'Ak Oto' }, 'akoto.com');
  assert.equal(rakipMi('ahmet oto servis yorumları', 'tr', sahip), true);
  assert.equal(rakipMi('ak oto servis yorumları', 'tr', sahip), false);
  assert.equal(rakipMi('en iyi oto servis yorumları', 'tr', sahip), false);
  assert.equal(rakipMi('oto servis yorumları', 'tr', sahip), false);
  assert.equal(rakipMi('ata diş kliniği yorumları', 'tr', sahip), true);
  assert.equal(rakipMi('ahmet oto yedek parça yorumları', 'tr', sahip), true);
  assert.equal(rakipMi('yetkili oto servis yorumları', 'tr', sahip), false);
  assert.ok(tohumlar('<html><head><title>Oto Tamir</title></head><body>&ccedil;ok iyi oto servis&nbsp;&uuml;cretsiz &#305;&scedil;</body></html>', 'tr', {}).hizmet.length >= 1);
  const gv = tohumlar('<html><head><title>x</title></head><body>kl&uuml;b &ouml;zel &ccedil;&scedil;</body></html>', 'tr', {}); assert.ok(gv);
  for (const [m, h] of [['Özel Ata Diş Polikliniği', 'diş kliniği'], ['Diş hekimi Ankara', 'diş hekimi'], ['Diş hekimleri', 'diş hekimi'], ['Diş implantı merkezi', 'diş implant'], ['İmplant tedavisi', 'implant tedavisi'], ['Ortodonti uzmanı', 'ortodonti']]) assert.ok(t(m).hizmet.includes(h), m + ' → ' + JSON.stringify(t(m).hizmet));
  for (const m of ['Göğüs implantı', 'Saç ekimi ve implant', 'Dişli çark imalatı', 'Dişli sistemleri', 'Çelik dişli']) assert.deepEqual(t(m).hizmet, [], m);
});

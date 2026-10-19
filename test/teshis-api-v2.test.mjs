// =============================================================================
// /api/teshis · form sürüm 2 (S3 huni iskeleti §2a · onarım fişi 13 Eki)
//   K12 e-posta zorunlu · ad + soyad ayrı · 3 soru (sektör · darboğaz · ekip) · işletme · şehir ·
//   site adresi isteğe bağlı (DKS §BU4; yazılmışsa tanınmalı) · rıza zorunlu, sürümü sunucudan.
//   Sürüm 1 (bugünkü tek adımlı form) değişmez: test/teshis-api.test.mjs aynen geçer + aşağıda 6.
//   node --test test/teshis-api-v2.test.mjs   (ağ yok: fetch sahte)
// Kaynak İzi: FDoOKmmI ASR:124 «Then we need their first and last name and email.» ·
//   QQgT5OU0 ASR:121 «So they specify the industry, the bottleneck, and the business size.»
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const handler = require('../api/teshis.js');
const { dogrula2, siteNormalle } = handler;

const TAM = {
  form_surum: 2, ad: 'Ayşe', soyad: 'Yılmaz', eposta: 'Ayse@Ornek.com', telefon: '0535 207 26 06',
  isletme: 'Yılmaz Kuaför', sehir: 'İzmir', sektor: 'Güzellik ve bakım', darbogaz: 'Randevu ve takip', ekip: '2-5 kişi',
  site_adresi: 'yilmazkuafor.com', sitem_yok: false, riza: true, iys_eposta: false,
};

let ipSayac = 0;
const istek = (body) => ({ method: 'POST', headers: { 'content-type': 'application/json', host: 'recla.app', 'x-forwarded-for': `10.2.0.${++ipSayac}` }, body, socket: {} });
const yanit = () => ({ statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = String(b || ''); }, js() { return JSON.parse(this.body); } });
const ORTAM = { N8N_WEBHOOK_URL: 'https://n8n.example/webhook/teshis-formu', TESHIS_WEBHOOK_SECRET: 's3cr3t', CAL_BOOKING_URL: '', TESHIS_RIZA_SURUMU: 'riza-test-1' };
function ortamKur(o = ORTAM) { for (const [k, v] of Object.entries(o)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
let cagrilar = [];
function sahteFetch() {
  cagrilar = [];
  globalThis.fetch = async (url, opts) => { cagrilar.push(JSON.parse(opts.body)); return { ok: true, status: 200, text: async () => '{"ok":true,"existed":false,"email":{"sent":true}}' }; };
}

test('1 · site adresi: alan adı/https kabul, boş = verilmedi, bozuk = null', () => {
  const OK = { 'yilmazkuafor.com': 'https://yilmazkuafor.com', 'https://www.Ornek.com.tr/': 'https://www.ornek.com.tr', 'http://ornek.com/hizmet?x=1': 'http://ornek.com/hizmet?x=1' };
  for (const [g, b] of Object.entries(OK)) assert.equal(siteNormalle(g), b, g);
  assert.equal(siteNormalle(''), '');
  assert.equal(siteNormalle('   '), '');
  for (const g of ['yok', 'ftp://ornek.com', 'http://kullanici:sifre@ornek.com', 'ornek', 'javascript:alert(1)', 'http://localhost']) assert.equal(siteNormalle(g), null, g);
});

test('2 · tam form geçer; e-posta küçük harf, telefon E.164, site normalize', () => {
  const d = dogrula2(TAM);
  assert.equal(d.ok, true, JSON.stringify(d.hatalar));
  assert.equal(d.veri.eposta, 'ayse@ornek.com');
  assert.equal(d.veri.telefon, '+905352072606');
  assert.equal(d.veri.site_adresi, 'https://yilmazkuafor.com');
  assert.equal(d.veri.form_surum, 2);
});

test('3 · zorunlu alanlar: her biri tek tek eksikken yalnız o alan hata verir (K12 e-posta dahil)', () => {
  const ZORUNLU = { ad: 'ad', soyad: 'soyad', eposta: 'eposta', telefon: 'telefon', isletme: 'isletme', sehir: 'sehir', sektor: 'sektor', darbogaz: 'darbogaz', ekip: 'ekip', riza: 'riza' };
  for (const [alan, hata] of Object.entries(ZORUNLU)) {
    const g = { ...TAM, [alan]: alan === 'riza' ? false : '' };
    const d = dogrula2(g);
    assert.equal(d.ok, false, alan);
    assert.deepEqual(Object.keys(d.hatalar), [hata], `${alan} boşken`);
  }
});

test('4 · site adresi isteğe bağlı (DKS §BU4): ikisi de boş geçer, "Sitem yok" adresi yok sayar, bozuk adres hata', () => {
  const bos = dogrula2({ ...TAM, site_adresi: '' });
  assert.equal(bos.ok, true, JSON.stringify(bos.hatalar)); assert.equal(bos.veri.site_adresi, ''); assert.equal(bos.veri.sitem_yok, false);
  const y = dogrula2({ ...TAM, site_adresi: '', sitem_yok: true });
  assert.equal(y.ok, true); assert.equal(y.veri.sitem_yok, true); assert.equal(y.veri.site_adresi, '');
  const iki = dogrula2({ ...TAM, site_adresi: 'ornek.com', sitem_yok: 'on' });
  assert.equal(iki.ok, true); assert.equal(iki.veri.site_adresi, '', '"Sitem yok" işaretliyse adres yazılmaz');
  assert.deepEqual(Object.keys(dogrula2({ ...TAM, site_adresi: 'yok' }).hatalar), ['site_adresi']);
});

test('5 · handler: sürüm 2 → n8n yükünde yeni alanlar + rıza {zaman, sürüm (sunucudan)}, bal küpü adı kullanılmaz', async () => {
  ortamKur(); sahteFetch();
  const r = yanit();
  await handler(istek({ ...TAM, kaynak: 'https://recla.app/teshis', olay_yer: 'hero', riza_surumu: 'istemci-uydurdu' }), r);
  assert.equal(r.statusCode, 200, r.body);
  assert.equal(cagrilar.length, 1);
  const b = cagrilar[0];
  for (const k of ['soyad', 'sehir', 'sektor', 'darbogaz', 'ekip', 'site_adresi', 'sitem_yok']) assert.ok(k in b, k);
  assert.equal(b.form_surum, 2);
  assert.equal(b.riza.surum, 'riza-test-1', 'rıza sürümü istemciden değil sunucudan');
  assert.equal(b.riza.zaman, b.meta.submitted_at);
  assert.equal(b.meta.page, 'https://recla.app/teshis');
  assert.equal(b.meta.olay_yer, 'hero');
  assert.ok(!('website' in b) && !('web' in b));
});

test('6 · handler: sürüm 2 e-postasız 400 (n8n çağrılmaz) · sürüm 1 e-postasız hâlâ 200 (canlı form kırılmaz)', async () => {
  ortamKur(); sahteFetch();
  let r = yanit(); await handler(istek({ ...TAM, eposta: '' }), r);
  assert.equal(r.statusCode, 400); assert.deepEqual(Object.keys(r.js().hatalar), ['eposta']); assert.equal(cagrilar.length, 0);
  r = yanit(); await handler(istek({ ad: 'Ayşe Yılmaz', telefon: '0535 207 26 06', isletme: 'Yılmaz Kuaför', eposta: '' }), r);
  assert.equal(r.statusCode, 200); assert.equal(cagrilar.length, 1); assert.ok(!('riza' in cagrilar[0]) && !('form_surum' in cagrilar[0]));
});

test('7 · handler: rıza sürümü tanımsızsa sürüm 2 kapalı arıza (500 config, n8n çağrılmaz) · sürüm 1 etkilenmez', async () => {
  ortamKur({ ...ORTAM, TESHIS_RIZA_SURUMU: undefined }); sahteFetch();
  let r = yanit(); await handler(istek(TAM), r);
  assert.equal(r.statusCode, 500); assert.equal(r.js().reason, 'config'); assert.equal(cagrilar.length, 0);
  r = yanit(); await handler(istek({ ad: 'Ayşe Yılmaz', telefon: '0535 207 26 06', isletme: 'Yılmaz Kuaför' }), r);
  assert.equal(r.statusCode, 200);
  ortamKur();
});

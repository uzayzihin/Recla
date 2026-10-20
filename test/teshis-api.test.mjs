// =============================================================================
// /api/teshis külliyat testi — CLAUDE.md §4: "eşleşmesi gerekenler" kadar
// "eşleşmemesi gerekenler" de yazılır; yanlış pozitif, kaçırmadan pahalıdır.
//   node --test test/teshis-api.test.mjs
// Ağ yok: fetch sahte; n8n yanıtı senaryoya göre üretilir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const handler = require('../api/teshis.js');
const { telefonNormalle, epostaNormalle, dogrula, govdeyiOku } = handler;

// ── 1 · telefon: eşleşmesi gerekenler ────────────────────────────────────────
const TEL_OK = {
  '0535 207 26 06': '+905352072606',
  '+90 535 207 26 06': '+905352072606',
  '5352072606': '+905352072606',
  '0090 535 207 26 06': '+905352072606',
  '90 535 207 26 06': '+905352072606',
  '+90 0535 207 26 06': '+905352072606',   // fazla sıfır — sık görülen yazım
  '(0212) 555 00 00': '+902125550000',     // sabit hat
  '0312-555-00-00': '+903125550000',
  '0535 207 26 06': '+905352072606', // kırılmaz boşluk (iPhone yapıştırma)
  '+1 415 555 0100': '+14155550100',       // yabancı, + ile
  '+44 20 7946 0958': '+442079460958',
};
test('telefon: geçerli yazımlar E.164 olur', () => {
  for (const [girdi, beklenen] of Object.entries(TEL_OK)) {
    assert.equal(telefonNormalle(girdi), beklenen, `girdi: ${JSON.stringify(girdi)}`);
  }
});

// ── 2 · telefon: eşleşMEmesi gerekenler ──────────────────────────────────────
const TEL_RED = [
  '', '   ', null, undefined,
  '123', '0535 207', '535 207 26',            // eksik
  '05352072606x', 'abc', '0535 207 26 06 dahili 12', // harf
  '0135 207 26 06', '+90 135 207 26 06',      // TR'de 1xx alan kodu yok
  '0635 207 26 06', '+90 635 207 26 06',      // 6xx yok
  '+905352072606123',                         // fazla hane
  '14155550100',                              // yabancı (ülke kodlu) ama + yok → belirsiz, red
  '+0 535 207 26 06',                         // + sonrası 0
];
test('telefon: 10 haneli 2xx–5xx Türkiye yereli sayılır (4xx = Güneydoğu sabit hatlar)', () => {
  assert.equal(telefonNormalle('4125550000'), '+904125550000');   // Diyarbakır
  assert.equal(telefonNormalle('2165550000'), '+902165550000');   // İstanbul Anadolu
});
test('telefon: geçersiz yazımlar null döner', () => {
  for (const girdi of TEL_RED) {
    assert.equal(telefonNormalle(girdi), null, `girdi: ${JSON.stringify(girdi)}`);
  }
});

// ── 3 · e-posta ──────────────────────────────────────────────────────────────
test('e-posta: boş = verilmedi, bozuk = null, geçerli = küçük harf', () => {
  assert.equal(epostaNormalle(''), '');
  assert.equal(epostaNormalle('   '), '');
  assert.equal(epostaNormalle('Ali@Firma.COM'), 'ali@firma.com');
  assert.equal(epostaNormalle('ali@firma'), null);
  assert.equal(epostaNormalle('ali firma@x.com'), null);
  assert.equal(epostaNormalle('@x.com'), null);
});

// ── 4 · alan kuralları (KARAR §b1/§b2) ───────────────────────────────────────
test('doğrula: 3 zorunlu + 1 opsiyonel; İYS kutusu adres yoksa düşer', () => {
  const tam = dogrula({ ad: '  Ayşe   Yılmaz ', telefon: '0535 207 26 06', isletme: 'Yılmaz Kuaför', eposta: 'Ayse@Ornek.com', iys_eposta: true });
  assert.equal(tam.ok, true);
  assert.deepEqual(tam.veri, { ad: 'Ayşe Yılmaz', telefon: '+905352072606', isletme: 'Yılmaz Kuaför', eposta: 'ayse@ornek.com', iys_eposta: true, site_adresi: '', sitem_yok: false });

  const kutusuz = dogrula({ ad: 'Ayşe', telefon: '0535 207 26 06', isletme: 'Kuaför', iys_eposta: true });
  assert.equal(kutusuz.ok, true);
  assert.equal(kutusuz.veri.iys_eposta, false, 'adres yokken İYS onayı yazılamaz');
  assert.equal(kutusuz.veri.eposta, '');

  const eksik = dogrula({ ad: 'A', telefon: '123', isletme: '' });
  assert.equal(eksik.ok, false);
  assert.deepEqual(Object.keys(eksik.hatalar).sort(), ['ad', 'isletme', 'telefon']);

  const bozukMail = dogrula({ ad: 'Ayşe', telefon: '0535 207 26 06', isletme: 'Kuaför', eposta: 'ayse@ornek' });
  assert.equal(bozukMail.ok, false);
  assert.deepEqual(Object.keys(bozukMail.hatalar), ['eposta']);

  const sayisal = dogrula({ ad: 'Ayşe', telefon: '0535 207 26 06', isletme: '34 Döner' });
  assert.equal(sayisal.ok, true, 'işletme adı rakamla başlayabilir');

  const uzun = dogrula({ ad: 'A'.repeat(500), telefon: '0535 207 26 06', isletme: 'B'.repeat(500) });
  assert.equal(uzun.veri.ad.length, 80);
  assert.equal(uzun.veri.isletme.length, 120);
});

// ── 4b · web sitesi adresi (DKS §AY-ek AYe1, 13 Eki) ─────────────────────────
test('doğrula: site adresi normalize edilir; "Sitem yok" adresi düşürür; tanınmayan adres hata; bal küpü adı kullanılmaz', () => {
  const { siteNormalle } = handler;
  assert.equal(siteNormalle('ornek.com'), 'https://ornek.com');
  assert.equal(siteNormalle('https://Ornek.com/'), 'https://ornek.com');
  assert.equal(siteNormalle('http://www.ornek.com.tr/hakkimizda'), 'http://www.ornek.com.tr/hakkimizda');
  for (const kotu of ['ornek', 'a b.com', 'ftp://a.com', 'javascript:alert(1)', 'https://u:p@a.com']) assert.equal(siteNormalle(kotu), null, kotu);
  const v = dogrula({ ad: 'Ayşe', telefon: '0535 207 26 06', isletme: 'Kuaför', site_adresi: 'ornek.com' });
  assert.equal(v.ok, true); assert.equal(v.veri.site_adresi, 'https://ornek.com'); assert.equal(v.veri.sitem_yok, false);
  const yok = dogrula({ ad: 'Ayşe', telefon: '0535 207 26 06', isletme: 'Kuaför', site_adresi: 'bozuk', sitem_yok: 'on' });
  assert.equal(yok.ok, true); assert.equal(yok.veri.site_adresi, ''); assert.equal(yok.veri.sitem_yok, true);
  const kotu = dogrula({ ad: 'Ayşe', telefon: '0535 207 26 06', isletme: 'Kuaför', site_adresi: 'ornek' });
  assert.equal(kotu.ok, false); assert.deepEqual(Object.keys(kotu.hatalar), ['site_adresi']);
});

test('gövde okuma: string/Buffer çözülür, dizi ve bozuk JSON reddedilir, büyük gövde 413', () => {
  assert.deepEqual(govdeyiOku({ body: '{"ad":"x"}' }), { ad: 'x' });
  assert.deepEqual(govdeyiOku({ body: Buffer.from('{"ad":"y"}') }), { ad: 'y' });
  assert.equal(govdeyiOku({ body: '{bozuk' }), 'bozuk');
  assert.equal(govdeyiOku({ body: [1, 2] }), 'bozuk');
  assert.equal(govdeyiOku({ body: 'x'.repeat(9000) }), 'buyuk');
  assert.deepEqual(govdeyiOku({ body: undefined }), {});
});

// ── 5 · handler: sahte istek/yanıt + sahte n8n ───────────────────────────────
let ipSayac = 0;
function istek(over = {}) {
  ipSayac += 1;
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'recla.app', 'x-forwarded-for': `10.0.0.${ipSayac}`, ...(over.headers || {}) },
    body: over.body !== undefined ? over.body : { ad: 'Ayşe Yılmaz', telefon: '0535 207 26 06', isletme: 'Yılmaz Kuaför', eposta: '', iys_eposta: false },
    socket: { remoteAddress: '127.0.0.1' },
    ...Object.fromEntries(Object.entries(over).filter(([k]) => !['headers', 'body'].includes(k))),
  };
}
function yanit() {
  return {
    statusCode: 200, headers: {}, body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(b) { this.body = String(b || ''); },
    js() { return JSON.parse(this.body); },
  };
}
const ORTAM = { N8N_WEBHOOK_URL: 'https://n8n.example/webhook/teshis-formu', TESHIS_WEBHOOK_SECRET: 's3cr3t', CAL_BOOKING_URL: 'https://cal.com/recla/teshis-15dk' };
function ortamKur(o = ORTAM) {
  for (const k of ['N8N_WEBHOOK_URL', 'TESHIS_WEBHOOK_SECRET', 'CAL_BOOKING_URL']) {
    if (o[k] === undefined) delete process.env[k]; else process.env[k] = o[k];
  }
}
let cagrilar = [];
function sahteFetch(senaryo) {
  cagrilar = [];
  globalThis.fetch = async (url, opts) => {
    cagrilar.push({ url, opts, body: JSON.parse(opts.body) });
    if (senaryo === 'ag') throw new TypeError('fetch failed');
    if (senaryo === 'n8n500') return { ok: false, status: 500, text: async () => '{"ok":false,"reason":"boom"}' };
    if (senaryo === 'n8n401') return { ok: false, status: 401, text: async () => '{"ok":false,"reason":"unauthorized"}' };
    // Canlıda ölçülen tuzak: akış bir düğümde patlar, n8n yine 2xx + boş gövde döner
    if (senaryo === 'bos2xx') return { ok: true, status: 200, text: async () => '' };
    if (senaryo === 'isaretsiz2xx') return { ok: true, status: 200, text: async () => '{"message":"Workflow executed"}' };
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, lead_id: '11111111-1111-1111-1111-111111111111', existed: false, email: { sent: !!cagrilar[0].body.eposta } }) };
  };
}

test('handler: POST dışı 405, JSON dışı 415, çapraz origin 403', async () => {
  ortamKur(); sahteFetch('ok');
  let r = yanit(); await handler(istek({ method: 'GET' }), r);
  assert.equal(r.statusCode, 405); assert.equal(r.headers.allow, 'POST');
  r = yanit(); await handler(istek({ headers: { 'content-type': 'text/plain' } }), r);
  assert.equal(r.statusCode, 415);
  r = yanit(); await handler(istek({ headers: { origin: 'https://kotu.example' } }), r);
  assert.equal(r.statusCode, 403); assert.equal(r.js().reason, 'origin');
  r = yanit(); await handler(istek({ headers: { origin: 'https://recla.app' } }), r);
  assert.equal(r.statusCode, 200, 'aynı origin geçer');
  assert.equal(cagrilar.length, 1, 'yalnız aynı-origin istek n8n\'e gitti');
});

test('handler: bozuk alan 400 + alan bazlı hatalar, n8n çağrılmaz', async () => {
  ortamKur(); sahteFetch('ok');
  const r = yanit();
  await handler(istek({ body: { ad: 'A', telefon: '123', isletme: 'Kuaför' } }), r);
  assert.equal(r.statusCode, 400);
  assert.equal(r.js().reason, 'validation');
  assert.deepEqual(Object.keys(r.js().hatalar).sort(), ['ad', 'telefon']);
  assert.equal(cagrilar.length, 0);
});

test('handler: bal küpü dolu → 200 dropped, n8n çağrılmaz (İKİ ad: website ve web)', async () => {
  ortamKur();
  for (const alan of ['website', 'web']) {
    sahteFetch('ok');
    const r = yanit();
    await handler(istek({ body: { ad: 'Bot', telefon: '0535 207 26 06', isletme: 'Bot AŞ', [alan]: 'http://spam' } }), r);
    assert.equal(r.statusCode, 200, alan);
    assert.equal(r.js().dropped, true, alan);
    assert.equal(r.js().success, true, `${alan}: sayfa success bekliyor`);
    assert.equal(cagrilar.length, 0, alan);
  }
});

test('handler: başarılı gönderim — n8n\'e normalize veri + gizli başlık, sayfaya booking_url', async () => {
  ortamKur(); sahteFetch('ok');
  const r = yanit();
  await handler(istek({ headers: { 'user-agent': 'TestUA', referer: 'https://claude.ai/artifact/x' }, body: { ad: ' Ayşe  Yılmaz ', telefon: '+90 (535) 207 26 06', isletme: 'Yılmaz Kuaför', eposta: 'Ayse@Ornek.com', iys_eposta: true } }), r);
  assert.equal(r.statusCode, 200);
  // `ok` ve `success` ikisi de basılır: eski sayfa `ok`e, üreticinin sayfası `success`a bakıyor.
  assert.deepEqual(r.js(), { ok: true, success: true, booking_url: ORTAM.CAL_BOOKING_URL, existed: false, email: { sent: true } });
  assert.equal(r.headers['cache-control'], 'no-store');
  assert.equal(cagrilar.length, 1);
  assert.equal(cagrilar[0].url, ORTAM.N8N_WEBHOOK_URL);
  assert.equal(cagrilar[0].opts.headers['x-recla-secret'], ORTAM.TESHIS_WEBHOOK_SECRET);
  const b = cagrilar[0].body;
  assert.equal(b.ad, 'Ayşe Yılmaz');
  assert.equal(b.telefon, '+905352072606');
  assert.equal(b.eposta, 'ayse@ornek.com');
  assert.equal(b.iys_eposta, true);
  assert.equal(b.booking_url, ORTAM.CAL_BOOKING_URL);
  assert.equal(b.meta.user_agent, 'TestUA');
  assert.equal(b.meta.referer, 'https://claude.ai/artifact/x');
  assert.equal(b.meta.page, 'https://recla.app/', 'kaynak verilmediyse kök varsayılır');
  assert.equal(b.dil, 'tr', 'dil varsayılanı tr');
  assert.ok(!('website' in b) && !('web' in b), 'bal küpü alanı iletilmez');
});

test('handler: üreticinin gövdesi (dil + kaynak + eposta null) olduğu gibi çalışır', async () => {
  ortamKur(); sahteFetch('ok');
  const r = yanit();
  // kur_k.py FORM_JS'in birebir gönderdiği gövde: telefon zaten E.164, eposta null, web boş
  await handler(istek({ body: {
    ad: 'Ayşe Yılmaz', telefon: '+905352072606', isletme: 'Yılmaz Kuaför', eposta: null,
    iys_eposta: false, dil: 'en', web: '', kaynak: 'https://recla.app/',
  } }), r);
  assert.equal(r.statusCode, 200);
  assert.equal(r.js().success, true);
  const b = cagrilar[0].body;
  assert.equal(b.eposta, '', 'eposta null → boş dize');
  assert.equal(b.iys_eposta, false);
  assert.equal(b.dil, 'en');
  assert.equal(b.meta.page, 'https://recla.app/');
});

test('handler: Cal.com bağlantısı tanımsızsa booking_url null (ölü link yok)', async () => {
  ortamKur({ ...ORTAM, CAL_BOOKING_URL: undefined }); sahteFetch('ok');
  const r = yanit(); await handler(istek(), r);
  assert.equal(r.statusCode, 200);
  assert.equal(r.js().booking_url, null);
  assert.equal(cagrilar[0].body.booking_url, null);
});

test('handler: n8n 5xx / 401 / ağ hatası → 502 genel mesaj, ayrıntı yanıta sızmaz', async () => {
  ortamKur();
  for (const s of ['n8n500', 'n8n401', 'ag']) {
    sahteFetch(s);
    const r = yanit(); await handler(istek(), r);
    assert.equal(r.statusCode, 502, `senaryo ${s}`);
    assert.deepEqual(r.js(), { ok: false, reason: 'upstream' }, `senaryo ${s}`);
  }
});

test('handler: n8n 2xx ama başarı işareti yoksa 502 — sessiz "Alındı" YASAK', async () => {
  ortamKur();
  for (const s of ['bos2xx', 'isaretsiz2xx']) {
    sahteFetch(s);
    const r = yanit();
    await handler(istek(), r);
    assert.equal(r.statusCode, 502, `senaryo ${s}: akış düştüyse başarı dönmemeli`);
    assert.deepEqual(r.js(), { ok: false, reason: 'upstream' }, `senaryo ${s}`);
  }
});

test('handler: yapılandırma eksikse 500 config — sessiz "alındı" yok, n8n çağrılmaz', async () => {
  ortamKur({ ...ORTAM, TESHIS_WEBHOOK_SECRET: undefined }); sahteFetch('ok');
  let r = yanit(); await handler(istek(), r);
  assert.equal(r.statusCode, 500); assert.equal(r.js().reason, 'config');
  ortamKur({ ...ORTAM, N8N_WEBHOOK_URL: undefined });
  r = yanit(); await handler(istek(), r);
  assert.equal(r.statusCode, 500);
  assert.equal(cagrilar.length, 0);
  ortamKur();
});

test('handler: aynı IP 10 dakikada 6 gönderimden sonra 429', async () => {
  ortamKur(); sahteFetch('ok');
  const ip = '203.0.113.77';
  let son = null;
  for (let i = 0; i < 7; i++) {
    son = yanit();
    await handler(istek({ headers: { 'x-forwarded-for': ip } }), son);
    if (i < 6) assert.equal(son.statusCode, 200, `gönderim ${i + 1}`);
  }
  assert.equal(son.statusCode, 429);
  assert.equal(son.js().reason, 'rate');
  assert.equal(cagrilar.length, 6, 'yedinci istek n8n\'e gitmedi');
});

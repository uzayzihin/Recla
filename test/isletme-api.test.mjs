// =============================================================================
// /api/isletme testi — K44/K46 lead alanları (LEAD_ALANLARI bayrağı) + O20 sebep ayrımı.
//   node --test test/isletme-api.test.mjs
// Ağ yok: fetch sahte; n8n yanıtı senaryoya göre üretilir.
// Her "yeşil" senaryonun bir "kırmızı" eşi var: kaynak metin bilinçli bozulup (eski hâl ya da
// tipik hata) aynı senaryo koşulur ve testin bunu YAKALADIĞI ölçülür (CLAUDE.md §4: karşı örnek).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const YOL = path.join(KOK, 'api', 'isletme.js');
const KAYNAK = fs.readFileSync(YOL, 'utf8');
const gercek = require('../api/isletme.js');
const teshisApi = require('../api/teshis.js');

// Kaynağı (gerekirse bozulmuş hâliyle) ayrı bir modül olarak derler. Sel sayacı modül başınadır.
function yukle(kaynak) {
  const m = new Module(YOL);
  m.filename = YOL;
  m.paths = Module._nodeModulePaths(path.dirname(YOL));
  m._compile(kaynak, YOL);
  return m.exports;
}
function boz(bul, koy) {
  assert.ok(KAYNAK.includes(bul), `bozma kalıbı kaynakta yok (test eskidi): ${bul}`);
  return yukle(KAYNAK.split(bul).join(koy));
}

// ── sahte istek / yanıt / n8n ────────────────────────────────────────────────
let ipSayac = 0;
function istek(govde, over = {}) {
  ipSayac += 1;
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'recla.app', 'x-forwarded-for': `10.9.${Math.floor(ipSayac / 250)}.${ipSayac % 250}`, 'user-agent': 'TestUA', ...(over.headers || {}) },
    body: govde,
    socket: { remoteAddress: '127.0.0.1' },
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
const TESHIS = {
  is_tipi: { sektor: 'klima' }, farkindalik: {}, sofistikasyon: {}, cita_gerekce: 'x',
  gostergeler: [{}, {}, {}], proje: {}, teklif_15sn: {}, paket: {}, uyarilar: [{}, {}],
};
let cagrilar = [];
function sahteFetch(senaryo) {
  cagrilar = [];
  globalThis.fetch = async (url, opts) => {
    cagrilar.push({ url, opts, body: JSON.parse(opts.body) });
    const j = (kod, g) => ({ ok: kod >= 200 && kod < 300, status: kod, text: async () => (typeof g === 'string' ? g : JSON.stringify(g)) });
    switch (senaryo) {
      case 'rate_ip': return j(429, { ok: false, reason: 'rate_ip' });
      case 'rate_total': return j(429, { ok: false, reason: 'rate_total' });
      case 'rate_bilinmeyen': return j(429, { ok: false, reason: 'baska' });
      case 'model_yogun': return j(502, { ok: false, reason: 'model_yogun' });
      case 'kota_google': return j(502, { ok: false, reason: 'kota_google' });
      case 'dogrulama': return j(502, { ok: false, reason: 'dogrulama' });
      case 'talep_yazilamadi': return j(502, { ok: false, reason: 'talep_yazilamadi' });
      case 'n8n500': return j(500, { ok: false, reason: 'boom' });
      case 'n8n401': return j(401, { ok: false, reason: 'unauthorized' });
      // n8n hata gövdesi girdiyi yansıtırsa (01-TASARIM §4b-3 riski): log süzgeci sınanır
      case 'yansitan500': return j(500, `{"message":"hata","body":{"iletisim":{"ad":"Ayşe Yıldız","eposta":"ayse@yildizklima.com"}}}`);
      case 'bos2xx': return j(200, '');
      case 'zaman': { const e = new Error('This operation was aborted'); e.name = 'AbortError'; throw e; }
      case 'ag': throw new TypeError('fetch failed');
      case 'ok_talepsiz': return j(200, { ok: true, teshis: TESHIS, olcum: { model: 'gemini-3.8-flash' } });
      default: return j(200, { ok: true, teshis: TESHIS, olcum: { model: 'gemini-3.8-flash' }, talep_id: '11111111-1111-1111-1111-111111111111' });
    }
  };
}
function ortam({ lead } = {}) {
  process.env.TESHIS_WEBHOOK_SECRET = 's3cr3t';
  delete process.env.ISLETME_WEBHOOK_SECRET;
  delete process.env.N8N_ISLETME_WEBHOOK_URL;
  if (lead === undefined) delete process.env.LEAD_ALANLARI; else process.env.LEAD_ALANLARI = lead;
  // K44 günlük sayaç modül başınadır; her senaryo temiz günle başlar (boz() modülleri zaten taze).
  if (typeof gercek.gunlukSifirla === 'function') gercek.gunlukSifirla();
}
async function kos(h, govde, senaryo = 'ok', over) {
  sahteFetch(senaryo);
  const r = yanit();
  await h(istek(govde, over), r);
  return r;
}
// console.* yakalayıcı: loga ne basıldığını ölçer
async function logla(fn) {
  const satirlar = [];
  const eski = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(eski)) console[k] = (...a) => satirlar.push(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
  try { await fn(); } finally { Object.assign(console, eski); }
  return satirlar.join('\n');
}

const ESKI = { isletme: 'Pusula Klima', sehir: 'İzmir', kaynak: 'https://recla.app/' };
const LEAD = { ...ESKI, ad: '  Ayşe   Yıldız ', eposta: 'Ayse@YildizKlima.com', ticari_onay: true, web: '' };

// ── 1 · bayrak KAPALI = 27 Eyl öncesi gövde birebir ──────────────────────────
async function senaryoKapali(h) {
  for (const deger of [undefined, '', '0', 'false', 'yes', 'acik']) {
    ortam({ lead: deger });
    // lead alanları gövdede olsa bile ne doğrulanır ne iletilir
    const r = await kos(h, { ...LEAD, eposta: 'bozuk', ad: '' });
    assert.equal(r.statusCode, 200, `LEAD_ALANLARI=${JSON.stringify(deger)}: ad/e-posta bozukken de 200 (eski davranış)`);
    const b = cagrilar[0].body;
    assert.deepEqual(Object.keys(b).sort(), ['ip_hash', 'isletme', 'meta', 'sehir', 'site'], `bayrak ${JSON.stringify(deger)}: gövde anahtarları eski`);
    assert.deepEqual(Object.keys(b.meta).sort(), ['page', 'submitted_at', 'user_agent']);
    assert.equal(b.isletme, 'Pusula Klima');
    assert.equal(b.sehir, 'İzmir');
    assert.equal(b.site, '');
    assert.equal(b.meta.page, 'https://recla.app/');
    assert.equal(b.ip_hash.length, 24);
    assert.ok(!JSON.stringify(b).includes('yildizklima'), 'e-posta n8n\'e gitmedi');
  }
  // eski istemcinin gövdesi (kutu.js bugün yalnız isletme/sehir/kaynak gönderiyor) aynen çalışır
  ortam();
  const r = await kos(h, { isletme: 'Pusula Klima', sehir: 'İzmir' }, 'ok_talepsiz');
  assert.equal(r.statusCode, 200, 'bayrak kapalıyken talep_id aranmaz');
  assert.equal(r.js().ok, true);
}
test('yeşil: bayrak kapalı (tanımsız · "" · "0" · "false" · tanınmayan değer) → n8n gövdesi eski, ad/e-posta yok', () => senaryoKapali(gercek));
test('kırmızı: bayrak denetimi kaldırılırsa (hep açık) kapalı-bayrak testi yakalar', async () => {
  const h = boz("return v === '1' || v === 'true';", 'return true;');
  await assert.rejects(() => senaryoKapali(h));
});

// ── 2 · bayrak AÇIK: e-posta doğrulama ───────────────────────────────────────
async function senaryoEposta(h) {
  ortam({ lead: '1' });
  let r = await kos(h, { ...ESKI, ad: 'Ayşe Yıldız' });
  assert.equal(r.statusCode, 400, 'e-posta yoksa 400');
  assert.deepEqual(Object.keys(r.js().hatalar), ['eposta']);
  assert.equal(cagrilar.length, 0, 'n8n çağrılmadı');
  for (const bozuk of ['ayse@yildiz', 'ayse yildiz@x.com', '@x.com', 'ayse']) {
    r = await kos(h, { ...ESKI, ad: 'Ayşe Yıldız', eposta: bozuk });
    assert.equal(r.statusCode, 400, `bozuk e-posta: ${bozuk}`);
    assert.equal(r.js().hatalar.eposta, 'E-posta adresi bu hâliyle geçersiz.');
    assert.equal(cagrilar.length, 0);
  }
  r = await kos(h, { ...ESKI, eposta: 'a@b.co' });
  assert.equal(r.statusCode, 400, 'ad yoksa 400');
  assert.deepEqual(Object.keys(r.js().hatalar), ['ad']);
  r = await kos(h, { ...ESKI, ad: '12', eposta: 'a@b.co' });
  assert.deepEqual(Object.keys(r.js().hatalar), ['ad'], 'ad en az bir harf ister');

  r = await kos(h, LEAD);
  assert.equal(r.statusCode, 200);
  const b = cagrilar[0].body;
  assert.equal(b.iletisim.ad, 'Ayşe Yıldız', 'boşluk sadeleşir');
  assert.equal(b.iletisim.eposta, 'ayse@yildizklima.com', 'küçük harf');
  assert.equal(b.iletisim.aydinlatma_surumu.length > 0, true, 'aydınlatma sürümünü sunucu yazar');
  assert.equal(b.iletisim.kaynak_sayfa, 'https://recla.app/');
  assert.ok(!('ad' in b) && !('eposta' in b), 'ad/e-posta kök düzeyde değil, yalnız iletisim içinde (modele gitmez)');
  assert.ok(!('web' in b) && !('website' in b) && !('ticari_onay' in b), 'ham form alanları iletilmez');
  assert.deepEqual(Object.keys(r.js()).sort(), ['ok', 'olcum', 'teshis'], 'yanıt ad/e-posta yansıtmaz');
}
test('yeşil: bayrak açık → ad ve e-posta zorunlu, e-posta küçük harf, iletisim ayrı nesnede', () => senaryoEposta(gercek));
test('kırmızı: e-posta zorunluluğu düşerse test yakalar', async () => {
  const h = boz("if (eposta === '') hatalar.eposta = 'E-posta adresini yaz.';", '');
  await assert.rejects(() => senaryoEposta(h));
});

test('yeşil: epostaNormalle api/teshis.js ile birebir aynı (aynı külliyat, aynı sonuç)', () => {
  const kulliyat = ['', '   ', null, undefined, 'Ali@Firma.COM', 'ali@firma', 'ali firma@x.com', '@x.com',
    'a@b.co', 'a@b.c', ' ayse@yildizklima.com ', 'x'.repeat(250) + '@b.com', 'İlker@Örnek.com.tr', 'a@@b.com'];
  for (const k of kulliyat) assert.equal(gercek.epostaNormalle(k), teshisApi.epostaNormalle(k), JSON.stringify(k));
});

// ── 3 · ticari_onay yalnız kutu && geçerli e-posta ───────────────────────────
function senaryoOnay(h) {
  const d = (g) => h.dogrula({ ...ESKI, ad: 'Ayşe Yıldız', ...g }, { lead: true });
  const TABLO = [
    [{ eposta: 'a@b.co', ticari_onay: true }, true],
    [{ eposta: 'a@b.co', ticari_onay: 'on' }, true],
    [{ eposta: 'a@b.co', ticari_onay: 'true' }, true],
    [{ eposta: 'a@b.co', ticari_onay: 1 }, true],
    [{ eposta: 'a@b.co' }, false],                                  // kutu işaretsiz (varsayılan)
    [{ eposta: 'a@b.co', ticari_onay: false }, false],
    [{ eposta: 'a@b.co', ticari_onay: 'false' }, false],
    [{ eposta: 'a@b.co', ticari_onay: 'yes' }, false],               // tanınmayan değer işaretsiz sayılır
    [{ eposta: '', ticari_onay: true }, false],                      // e-posta yok → kutu boş sayılır
    [{ eposta: 'ayse@yildiz', ticari_onay: true }, false],           // bozuk e-posta → kutu boş sayılır
  ];
  for (const [g, beklenen] of TABLO) assert.equal(d(g).veri.ticari_onay, beklenen, JSON.stringify(g));
  // bayrak kapalıyken dogrula lead alanı hiç üretmez
  assert.deepEqual(Object.keys(h.dogrula({ ...ESKI, ad: 'A', eposta: 'a@b.co', ticari_onay: true }).veri).sort(), ['isletme', 'sehir', 'site']);
}
test('yeşil: ticari_onay yalnız kutu işaretli VE e-posta geçerliyken true', () => senaryoOnay(gercek));
test('kırmızı: ticari_onay = kutu (e-posta şartı düşmüş) olursa test yakalar', () => {
  const h = boz('const ticari_onay = kutu && !!eposta;', 'const ticari_onay = kutu;');
  assert.throws(() => senaryoOnay(h));
});

test('yeşil: onay kaydı — onay varsa sürüm + an sunucudan, yoksa ikisi de null; kaynak yalnız http(s)', async () => {
  ortam({ lead: 'true' });
  let r = await kos(gercek, { ...LEAD, ticari_onay: true, kaynak: 'https://recla.app/en/' });
  let i = cagrilar[0].body.iletisim;
  assert.equal(r.statusCode, 200);
  assert.equal(i.ticari_onay, true);
  assert.ok(typeof i.onay_surumu === 'string' && i.onay_surumu.length > 0);
  assert.ok(!Number.isNaN(Date.parse(i.onay_ani)), 'onay_ani ISO zaman');
  assert.equal(i.kaynak_sayfa, 'https://recla.app/en/');
  r = await kos(gercek, { ...LEAD, ticari_onay: false, onay_surumu: 'istemci-uydurdu', kaynak: 'javascript:alert(1)' });
  i = cagrilar[0].body.iletisim;
  assert.equal(i.ticari_onay, false);
  assert.equal(i.onay_surumu, null, 'istemcinin gönderdiği sürüm yok sayılır');
  assert.equal(i.onay_ani, null);
  assert.equal(i.kaynak_sayfa, 'https://recla.app/', 'http(s) olmayan kaynak kök sayılır');
});

// ── 4 · bal küpü → dropped (bayrak açık ve kapalı) ───────────────────────────
async function senaryoBalKupu(h) {
  for (const lead of [undefined, '1']) {
    ortam({ lead });
    for (const alan of ['web', 'website']) {
      const r = await kos(h, { ...LEAD, [alan]: 'http://spam.example' });
      assert.equal(r.statusCode, 200, `${alan} · bayrak ${lead}`);
      assert.deepEqual(r.js(), { ok: true, dropped: true });
      assert.equal(cagrilar.length, 0, `${alan}: n8n çağrılmadı, talep yazılmaz, sayaç yenmez`);
    }
  }
}
test('yeşil: bal küpü (web · website) dolu → 200 dropped, n8n çağrılmaz — bayrak açık ve kapalı', () => senaryoBalKupu(gercek));
test('kırmızı: bal küpü denetimi `web` adını kaybederse test yakalar', async () => {
  const h = boz('metin(govde.website, 10) || metin(govde.web, 10)', 'metin(govde.website, 10)');
  await assert.rejects(() => senaryoBalKupu(h));
});

// ── 5 · O20: 429 sebepleri ayrı ──────────────────────────────────────────────
let selIp = 0;
async function senaryo429(h) {
  ortam();
  // sel sınırı: aynı IP 2 dk'da 7. istek → bu dosyanın kendi 429'u.
  // 30 Kas (#836): bu katmanın IP tavanı 23 (Haiku 3 + Gemini 20); 7 istek hepsi n8n'e gider, 7. sel sınırına takılır.
  selIp += 1;
  const ip = { headers: { 'x-forwarded-for': '203.0.113.' + selIp } };
  let son = null;
  let n8n = 0;
  const sebepler = [];
  for (let i = 0; i < 7; i++) { son = await kos(h, ESKI, 'ok', ip); n8n += cagrilar.length; sebepler.push(son.js().reason || 'ok'); }
  assert.equal(son.statusCode, 429);
  assert.deepEqual(son.js(), { ok: false, reason: 'rate_sel' }, 'sel sınırı günlük haktan AYRI');
  assert.deepEqual(sebepler, ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'rate_sel']);
  assert.equal(n8n, 6, 'sel sınırına dek 6 istek n8n\'e gitti (günlük IP tavanı 23)');
  for (const [senaryo, beklenen] of [['rate_ip', 'rate_ip'], ['rate_total', 'rate_total'], ['rate_bilinmeyen', 'rate']]) {
    const r = await kos(h, ESKI, senaryo);
    assert.equal(r.statusCode, 429, senaryo);
    assert.deepEqual(r.js(), { ok: false, reason: beklenen }, senaryo);
  }
}
test('yeşil: 429 sebepleri ayrı — rate_sel (2 dk/6) · rate_ip (23/gün) · rate_total (1100/gün) · tanınmayan → rate', () => senaryo429(gercek));
test('kırmızı: eski hâl (her 429 tek `rate`, O20) testte yakalanır', async () => {
  const h1 = boz("reason: 'rate_sel'", "reason: 'rate'");
  await assert.rejects(() => senaryo429(h1));
  const h2 = boz("if (durum === 429) return N8N_429_KODLARI.has(r) ? r : 'rate';", "if (durum === 429) return 'rate';");
  await assert.rejects(() => senaryo429(h2));
});

// ── 6 · O20: hata yolları tek 502 upstream'e düşmez ──────────────────────────
async function senaryo502(h) {
  ortam();
  const TABLO = [
    ['model_yogun', 'model_yogun'], ['kota_google', 'kota_google'], ['dogrulama', 'dogrulama'],
    ['talep_yazilamadi', 'talep_yazilamadi'], ['n8n401', 'n8n_yetki'], ['zaman', 'zaman_asimi'],
    ['ag', 'erisilemedi'], ['bos2xx', 'teshis_yok'], ['n8n500', 'upstream'],
  ];
  for (const [senaryo, beklenen] of TABLO) {
    const r = await kos(h, ESKI, senaryo);
    assert.equal(r.statusCode, 502, `${senaryo}: HTTP kodu değişmedi (kutu.js geri uyumu)`);
    assert.deepEqual(r.js(), { ok: false, reason: beklenen }, senaryo);
  }
}
test('yeşil: 502 sebepleri ayrı — n8n kodu aynen geçer (bilinenler), zaman aşımı/ağ/yetki/boş gövde ayrı, gerisi upstream', async () => {
  await logla(() => senaryo502(gercek));
});
test('kırmızı: n8n\'in 502 kodu yutulursa (eski hâl: hep upstream) test yakalar', async () => {
  const h = boz("return N8N_502_KODLARI.has(r) ? r : 'upstream';", "return 'upstream';");
  await logla(() => assert.rejects(() => senaryo502(h)));
});

// ── 7 · bayrak açık + talep kaydı doğrulanmadı → kapalı arıza ────────────────
test('yeşil: bayrak açık, n8n teşhis döndü ama talep_id yok → 502 talep_yok (kaydedilmemiş lead sessizce geçmez)', async () => {
  ortam({ lead: '1' });
  const log = await logla(async () => {
    const r = await kos(gercek, LEAD, 'ok_talepsiz');
    assert.equal(r.statusCode, 502);
    assert.deepEqual(r.js(), { ok: false, reason: 'talep_yok' });
  });
  assert.ok(!/yildizklima|Yıldız/.test(log), 'log ad/e-posta basmadı');
  const r = await kos(gercek, LEAD, 'ok');
  assert.equal(r.statusCode, 200, 'talep_id varsa teşhis döner');
});

// ── 8 · log: ad ve e-posta ASLA basılmaz ─────────────────────────────────────
async function senaryoLog(h) {
  ortam({ lead: '1' });
  let tum = '';
  for (const s of ['yansitan500', 'ok', 'ok_talepsiz', 'n8n401', 'ag', 'rate_ip', 'bos2xx']) {
    tum += await logla(() => kos(h, LEAD, s));
  }
  assert.ok(tum.length > 0, 'log gerçekten yakalandı');
  assert.ok(!/ayse@yildizklima\.com/i.test(tum), 'e-posta loga basılmadı');
  assert.ok(!tum.includes('Ayşe Yıldız'), 'ad loga basılmadı');
}
test('yeşil: n8n cevabı girdiyi yansıtsa bile log ad ve e-posta içermez', () => senaryoLog(gercek));
test('kırmızı: log süzgeci (gizle) çıkarılırsa test e-postayı yakalar', async () => {
  const h = boz("console.error('isletme: n8n HTTP', r.status, sebep, gizle(ham, adGizli));", "console.error('isletme: n8n HTTP', r.status, sebep, ham.slice(0, 500));");
  await assert.rejects(() => senaryoLog(h));
});

// ── 9 · kaynak metin: eski "200/gün" yorumu gitti (tasarım §0) ────────────────
test('yeşil: başlık yorumu n8n tavanıyla aynı (Haiku 1000 · 3/IP · Gemini 20/IP), "200/gün" kalmadı', () => {
  assert.ok(!/200\s*\/\s*gün|200 toplam/.test(KAYNAK), 'eski 200/gün yorumu');
  assert.ok(/Haiku 1000\/gün toplam · IP başına Haiku 3 \+ ücretsiz Gemini 20/.test(KAYNAK));
  const akis = JSON.parse(fs.readFileSync(path.join(KOK, 'n8n-workflows', 'isletme-tanisi.json'), 'utf8'));
  const kapi = akis.nodes.find((n) => n.name.startsWith('Kapı')).parameters.jsCode;
  assert.match(kapi, /const GUNLUK_TOPLAM = 1000;/, 'n8n Haiku tavanı 1000 (değişirse bu yorum da değişmeli)');
  assert.match(kapi, /const GUNLUK_IP = 3;/);
  assert.match(kapi, /const GUNLUK_IP_YEDEK = 20;/);
  assert.match(kapi, /yol = 'gemini'/, 'Haiku hakkı dolunca reddetmez, Gemini\'ye yönlendirir');
  assert.match(kapi, /S\.gemini < GUNLUK_TOPLAM_YEDEK/, 'Gemini toplamı da Kapıda sınırlı');
  assert.match(kapi, /red\('rate_ip', 429\)/, 'Gemini hakkı da dolunca rate_ip');
});

// ── 10 · K44 günlük tavan bu katmanda (güvenlik fişi B, 27 Eyl) ───────────────
// Aşan istek n8n'e (dolayısıyla modele) HİÇ gitmez; sebep kodu n8n'inkiyle aynı, sayfa
// (tools/kur/kutu.js) her 429'da dürüst yedeği gösterir.
async function senaryoTavan(h) {
  ortam();
  if (typeof h.gunlukSifirla === 'function') h.gunlukSifirla();
  // (a) aynı IP: 23 geçer (Haiku 3 + Gemini 20), 24. rate_ip, n8n'e 23 çağrı
  const ipA = { headers: { 'x-forwarded-for': '198.51.100.7' } };
  let n8n = 0;
  const ipTavan = gercek.K44_TAVAN.GUNLUK_IP;
  for (let i = 0; i < ipTavan; i++) {
    const r = await kos(h, ESKI, 'ok', ipA);
    assert.equal(r.statusCode, 200, `aynı IP ${i + 1}. istek geçer`);
    n8n += cagrilar.length;
  }
  const r4 = await kos(h, ESKI, 'ok', ipA);
  assert.equal(r4.statusCode, 429, 'aynı IP 24. istek 429');
  assert.deepEqual(r4.js(), { ok: false, reason: 'rate_ip' });
  assert.equal(cagrilar.length, 0, '24. istek n8n\'e gitmedi (model çağrısı yok)');
  assert.equal(n8n, 23);
  // (b) bal küpü ve bozuk form hak yemez
  const ipB = { headers: { 'x-forwarded-for': '198.51.100.8' } };
  await kos(h, { ...ESKI, web: 'http://spam.example' }, 'ok', ipB);
  await kos(h, { isletme: '', sehir: '' }, 'ok', ipB);
  for (let i = 0; i < ipTavan; i++) assert.equal((await kos(h, ESKI, 'ok', ipB)).statusCode, 200, `bal küpü/bozuk form sonrası ${i + 1}. hak duruyor`);
  // (c) toplam: şimdiye dek 2×23 geçti; farklı IP'lerle 1100'e tamamla, 1101. rate_total
  const toplamTavan = gercek.K44_TAVAN.GUNLUK_TOPLAM;
  let gecen = 2 * ipTavan;
  while (gecen < toplamTavan) {
    const r = await kos(h, ESKI, 'ok');
    assert.equal(r.statusCode, 200, `${gecen + 1}. istek geçer`);
    gecen += 1;
  }
  const r51 = await kos(h, ESKI, 'ok');
  assert.equal(r51.statusCode, 429, '1101. istek 429');
  assert.deepEqual(r51.js(), { ok: false, reason: 'rate_total' });
  assert.equal(cagrilar.length, 0, '1101. istek n8n\'e gitmedi');
}
// Ani sel sınırı (2 dk/6) günlük tavan testini kesmesin: yalnız bu testlerde gevşetilir.
const SELSIZ = (kaynak) => kaynak.replace('const SEL_ESIGI = 6;', 'const SEL_ESIGI = 100000;');
test('yeşil: K44 tavan bu dosyada: IP 23/gün (24. → rate_ip) · toplam 1100/gün (1101. → rate_total) · aşan istek n8n\'e gitmez · bal küpü/bozuk form hak yemez', async () => {
  assert.notEqual(SELSIZ(KAYNAK), KAYNAK);
  await logla(() => senaryoTavan(yukle(SELSIZ(KAYNAK))));
});
test('kırmızı: tavan çağrısı çıkarılırsa (d2237ee hâli: tavan yalnız n8n\'de) test yakalar', async () => {
  const h = yukle(SELSIZ(KAYNAK).replace('const tavan = gunlukHakAl(ip);', 'const tavan = null;'));
  await logla(() => assert.rejects(() => senaryoTavan(h)));
});
test('kırmızı: tavan kontrolü doğrulamadan ÖNCE yapılırsa bozuk form hak yer, test yakalar', async () => {
  const bozuk = SELSIZ(KAYNAK)
    .replace("  const tavan = gunlukHakAl(ip);\n", '')
    .replace("  const lead = leadAcikMi();\n", "  const tavan = gunlukHakAl(ip);\n  const lead = leadAcikMi();\n")
    .replace("  if (tavan) {\n", "  if (tavan && d.ok) {\n");
  assert.notEqual(bozuk, SELSIZ(KAYNAK));
  // doğrulamadan önce sayılırsa: bozuk form da hak yer → ipB'nin 3. geçerli isteği 429 olur
  const h = yukle(bozuk);
  await logla(() => assert.rejects(() => senaryoTavan(h)));
});

test('yeşil: gunlukHakAl: gün değişince (Europe/Istanbul) sayaç sıfırlanır', () => {
  const h = yukle(KAYNAK);
  const gun1 = Date.parse('2026-09-27T20:00:00Z'); // İstanbul 23:00
  const gun2 = Date.parse('2026-09-27T21:30:00Z'); // İstanbul 00:30, ertesi gün
  const ipT = h.K44_TAVAN.GUNLUK_IP;
  for (let i = 0; i < ipT; i++) assert.equal(h.gunlukHakAl('ip-x', gun1), null);
  assert.equal(h.gunlukHakAl('ip-x', gun1), 'rate_ip');
  assert.equal(h.gunlukHakAl('ip-x', gun2), null, 'İstanbul gece yarısı yeni gün');
});
test('kırmızı: gün anahtarı UTC olursa İstanbul gece yarısı sıfırlanmaz, test yakalar', () => {
  const h = boz("return new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });", 'return new Date(ms).toISOString().slice(0, 10);');
  const gun1 = Date.parse('2026-09-27T20:00:00Z');
  const gun2 = Date.parse('2026-09-27T21:30:00Z');
  for (let i = 0; i < h.K44_TAVAN.GUNLUK_IP; i++) h.gunlukHakAl('ip-x', gun1);
  assert.throws(() => assert.equal(h.gunlukHakAl('ip-x', gun2), null));
});

test('yeşil: K44 tek değer: N8N_KAPI n8n Kapı sabitleriyle aynı; bu dosyanın tavanı ondan türer ve gevşektir (1100 · 23)', () => {
  assert.deepEqual({ ...gercek.N8N_KAPI }, { HAIKU_TOPLAM: 1000, HAIKU_IP: 3, GEMINI_IP: 20, GEMINI_TOPLAM: 40 });
  assert.deepEqual({ ...gercek.K44_TAVAN }, { GUNLUK_TOPLAM: 1100, GUNLUK_IP: 23 });
  const akis = JSON.parse(fs.readFileSync(path.join(KOK, 'n8n-workflows', 'isletme-tanisi.json'), 'utf8'));
  const kapi = akis.nodes.find((n) => n.name.startsWith('Kapı')).parameters.jsCode;
  assert.match(kapi, new RegExp(`const GUNLUK_TOPLAM = ${gercek.N8N_KAPI.HAIKU_TOPLAM};`));
  assert.match(kapi, new RegExp(`const GUNLUK_IP = ${gercek.N8N_KAPI.HAIKU_IP};`));
  assert.match(kapi, new RegExp(`const GUNLUK_TOPLAM_YEDEK = ${gercek.N8N_KAPI.GEMINI_TOPLAM};`));
  assert.match(kapi, new RegExp(`const GUNLUK_IP_YEDEK = ${gercek.N8N_KAPI.GEMINI_IP};`));
  // Vercel taşkın tavanı n8n'in son kapısını geçmez ve Gemini yedeğine yer bırakır
  assert.equal(gercek.K44_TAVAN.GUNLUK_IP, gercek.N8N_KAPI.HAIKU_IP + gercek.N8N_KAPI.GEMINI_IP);
  assert.ok(gercek.K44_TAVAN.GUNLUK_TOPLAM > gercek.N8N_KAPI.HAIKU_TOPLAM + gercek.N8N_KAPI.GEMINI_TOPLAM, 'taşkın payı kalır');
  // sayılar kaynakta tek tabloda: K44_TAVAN'da sayı yazılı değil, türetilmiş
  assert.equal((KAYNAK.match(/GUNLUK_TOPLAM:\s*\d+/g) || []).length, 0);
});
test('yeşil: sayfa her 429\'da dürüst yedeği gösterir, kalan hak sayısı göstermez (K44: sahte sayaç yok)', () => {
  const kutu = fs.readFileSync(path.join(KOK, 'tools', 'kur', 'kutu.js'), 'utf8');
  assert.match(kutu, /yogun: "Bugünlük teşhis hakkın doldu, yarın yine dene\. Aşağıda örnek duruyor\."/);
  assert.match(kutu, /if \(x\.kod === 429\) \{ durum\.textContent = x\.j && x\.j\.reason === "rate_sel" \? l\.sel : l\.yogun; ornekGoster\(\); return; \}/);
  // api yanıtı kalan hak ya da sayaç taşımaz
  assert.ok(!/kalan|remaining/i.test(KAYNAK.split('function handler')[1] || ''), 'yanıtta kalan hak alanı yok');
});

test('yeşil: huni gövdesi · ad boş + geçerli site → alan adı (www. sız) ad olur, şehir boşsa Türkiye', () => {
  const a = gercek.dogrula({ isletme: '', sehir: '', site: 'https://www.Pusulaklima.com.tr/hakkimizda' });
  assert.equal(a.ok, true);
  assert.equal(a.veri.isletme, 'pusulaklima.com.tr');
  assert.equal(a.veri.sehir, 'Türkiye');
  const b = gercek.dogrula({ site: 'pusula.com' });
  assert.equal(b.ok, true);
  assert.equal(b.veri.isletme, 'pusula.com');
  // dolu alanlar ezilmez
  const c = gercek.dogrula({ isletme: 'Pusula Klima', sehir: 'İzmir', site: 'pusula.com' });
  assert.deepEqual({ ...c.veri }, { isletme: 'Pusula Klima', sehir: 'İzmir', site: 'pusula.com' });
});
test('kırmızı: site yoksa ya da geçersizse ad ve şehir hâlâ zorunlu (eski kural)', () => {
  assert.equal(gercek.dogrula({ isletme: '', sehir: '' }).ok, false);
  assert.equal(gercek.dogrula({ isletme: '', sehir: '', site: 'site degil' }).ok, false);
  assert.equal(gercek.dogrula({ isletme: 'Pusula', sehir: '' }).ok, false);
  assert.ok(gercek.dogrula({ isletme: '', sehir: '', site: 'site degil' }).hatalar.site);
});

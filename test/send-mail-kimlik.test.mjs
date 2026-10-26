// =============================================================================
// /webhook/send-mail KİMLİK + ALICI BAŞINA GÜNLÜK TEMAS TAVANI
//   node --test test/send-mail-kimlik.test.mjs
//
// Bulgu ($/Bilinc/recla/kararlar-24eyl/CRON-ARIZASI.md §6, 24 Eyl): Mail Outbound'un webhook'unda kimlik
// yoktu — message_id bilen herkes gönderim tetikleyebiliyordu. Alıcı başına günlük temas sınırı hiçbir
// katmanda yoktu (send_allowed checks_skipped: cadence_cap_per_lead).
// Ders: JyW8M2wX 00-ALTYAZI-en.vtt:37 "One touch per day." · :41 "One prospect means one touch max." ·
// :45 "No double messaging, no just bumping this twice on the same day." · :49 "No email and then DM on
// the same day to be safe."
//
// n8n BU MAKİNEDE YOK. Webhook'un Header Auth kararı n8n kaynağındaki kurala göre taklit edilir
// (packages/nodes-base/nodes/Webhook/utils.ts · validateWebhookAuthentication, headerAuth dalı):
//   credential yok ya da name/value boş  → 500 'No authentication data defined on node!'
//   başlık yok ya da değer birebir değil → 403 'Authorization data is wrong!'  (akış HİÇ başlamaz)
// Bu taklit canlıda ÖLÇÜLMEDİ: canlı webhook'a POST kullanıcı "evet"i ister (plan: SEND-MAIL-KIMLIK.md).
// Akışın geri kalanı (Kapı Code düğümü · IF · Respond ifadeleri) DOSYADAKİ metinle koşar; Postgres
// düğümüne ulaşan istek "veritabanına indi" sayılır ve orada durur (ağ ve DB yok).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { WF_DIR, oku, kodKos, ifadeCoz, pgArgumanlar } from './n8n-taklit.mjs';
// ret kodu: respondToWebhook v1 options.responseCode altında okur; eski üst düzey alan geriye uyum için
const rk = (n) => n?.parameters?.options?.responseCode ?? n?.parameters?.responseCode;

const KOK = path.join(WF_DIR, '..');
const MO = 'mail-outbound.json';
const YER_TUTUCU = 'recla-send-mail-header-auth';
const BASLIK = 'x-recla-send-mail-key';
const SIR = crypto.randomBytes(32).toString('hex');           // yalnız bu koşuda, hiçbir yere yazılmaz
const KASA = { [YER_TUTUCU]: { name: BASLIK, value: SIR } };   // n8n credential deposu taklidi
const UUID = 'cccccccc-0000-4000-8000-000000000001';
// B13: geçerli istek onay_id + content_sha taşır (biçim burada; içerik eşleşmesi ve tüketim veritabanında,
// supabase/tests/onay_kapisi_sinama.py). Onaysız gövde 403 'onay_gerekli' ile veritabanına inmeden durur.
const ONAY = { onay_id: 'eeeeeeee-0000-4000-8000-000000000001', content_sha: 'a'.repeat(64) };
const kopya = (x) => JSON.parse(JSON.stringify(x));
// Code düğümü vm'de koşar; dönen nesne başka realm'in prototipini taşır → karşılaştırmadan önce düz JSON.
const kos = async (js, ctx) => kopya(await kodKos(js, ctx));

// ── n8n taklidi: webhook kimliği + düğüm yürüyüşü (Code · IF v1 · Respond · Postgres'te dur) ──
function n8nKimlik(wh, basliklar, kasa) {
  const yontem = wh.parameters.authentication || 'none';
  if (yontem === 'none') return null;
  assert.equal(yontem, 'headerAuth', `taklit yalnız headerAuth bilir, gelen: ${yontem}`);
  const c = kasa[wh.credentials?.httpHeaderAuth?.id];
  if (!c || !c.name || !c.value) return { kod: 500, govde: 'No authentication data defined on node!' };
  const ad = c.name.toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(basliklar, ad) || basliklar[ad] !== c.value) {
    return { kod: 403, govde: 'Authorization data is wrong!' };
  }
  return null;
}

async function yuru(d, wh, $json) {
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const iz = [];
  let ad = wh.name, girdi = $json;
  for (let adim = 0; adim < 20; adim++) {
    const dal = d.connections[ad]?.main || [];
    const n = by[ad];
    let cikis = 0;
    if (n.type === 'n8n-nodes-base.code') {
      girdi = (await kodKos(n.parameters.jsCode, { $json: girdi }))[0].json;
    } else if (n.type === 'n8n-nodes-base.if') {
      assert.equal(n.typeVersion, 1, `${ad}: taklit IF v1 bilir`);
      const k = n.parameters.conditions.boolean;
      assert.equal(k.length, 1, `${ad}: tek boolean koşul bekleniyor`);
      cikis = ifadeCoz(k[0].value1, { $json: girdi }, ad) === k[0].value2 ? 0 : 1;
    } else if (n.type === 'n8n-nodes-base.respondToWebhook') {
      const kod = Number(ifadeCoz(rk(n) ?? 200, { $json: girdi }, ad));
      return { kod, govde: ifadeCoz(n.parameters.responseBody, { $json: girdi }, ad), iz, veritabani: false };
    } else if (n.type === 'n8n-nodes-base.postgres') {
      return { kod: 200, govde: JSON.stringify({ veritabani: ad }), iz, veritabani: true, girdi };
    } else if (n.type !== 'n8n-nodes-base.webhook') {
      assert.fail(`${ad}: taklit bu düğüm tipini bilmiyor (${n.type})`);
    }
    iz.push(ad);
    const sonraki = dal[cikis] && dal[cikis][0];
    assert.ok(sonraki, `${ad}: ${cikis}. çıkış boş — istek yanıtsız kalır`);
    ad = sonraki.node;
  }
  assert.fail('yürüyüş 20 adımda bitmedi');
}

// Gerçek HTTP: istek başlıkları Node'un küçülttüğü hâliyle (n8n de küçük harfle okur).
async function sunucu(d, kasa = KASA) {
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook' && n.parameters.path === 'send-mail');
  assert.ok(wh, 'send-mail webhook düğümü yok');
  const kayit = { veritabani: 0 };
  const s = http.createServer((req, res) => {
    let ham = '';
    req.on('data', (p) => { ham += p; });
    req.on('end', async () => {
      try {
        if (req.method !== (wh.parameters.httpMethod || 'GET') || req.url !== '/webhook/send-mail') {
          res.writeHead(404); return res.end('not registered');
        }
        const red = n8nKimlik(wh, req.headers, kasa);
        if (red) { res.writeHead(red.kod); return res.end(red.govde); }
        let body = {};
        try { body = ham ? JSON.parse(ham) : {}; } catch { body = {}; }
        const r = await yuru(d, wh, { headers: req.headers, params: {}, query: {}, body });
        if (r.veritabani) kayit.veritabani++;
        res.writeHead(r.kod, { 'content-type': 'application/json' });
        res.end(r.govde);
      } catch (e) { res.writeHead(599); res.end(String(e && e.message)); }
    });
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${s.address().port}/webhook/send-mail`;
  const post = async (basliklar, govde) => {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...basliklar },
      body: typeof govde === 'string' ? govde : JSON.stringify(govde) });
    return { kod: r.status, metin: await r.text() };
  };
  return { post, kayit, kapat: () => new Promise((ok) => s.close(ok)) };
}

// ── 1 · KIRMIZI ÖRNEK: anahtarsız POST reddedilir ───────────────────────────
test('kırmızı örnek: anahtarsız POST /webhook/send-mail → 403, veritabanına inmez, Resend\'e gitmez', async (t) => {
  const s = await sunucu(oku(MO));
  try {
    const vakalar = [
      ['başlık yok', {}, { message_id: UUID }, 403],
      ['yanlış anahtar', { [BASLIK]: 'yanlis' }, { message_id: UUID }, 403],
      ['boş anahtar', { [BASLIK]: '' }, { message_id: UUID }, 403],
      ['doğru anahtarın büyük harflisi', { [BASLIK]: SIR.toUpperCase() }, { message_id: UUID }, 403],
      ['başka akışın başlığı (teşhis)', { 'x-recla-secret': SIR }, { message_id: UUID }, 403],
      ['anahtar gövdede', {}, { message_id: UUID, [BASLIK]: SIR }, 403],
    ];
    for (const [ad, b, g, beklenen] of vakalar) {
      const r = await s.post(b, g);
      assert.equal(r.kod, beklenen, `${ad}: ${r.kod} ${r.metin}`);
      assert.ok(!r.metin.includes(SIR), `${ad}: yanıtta anahtar değeri var`);
    }
    assert.equal(s.kayit.veritabani, 0, 'anahtarsız istek veritabanına indi');
    t.diagnostic(`anahtarsız/yanlış: ${vakalar.length} istek · 403 ${vakalar.length} · veritabanı 0`);
  } finally { await s.kapat(); }
});

test('yeşil: doğru anahtar + geçerli message_id veritabanına iner; bozuk message_id 400 ile durur', async () => {
  const s = await sunucu(oku(MO));
  try {
    for (const bozuk of ['abc', '', null, 42, `${UUID}' or 1=1 --`, UUID + 'x']) {
      const r = await s.post({ [BASLIK]: SIR }, { message_id: bozuk });
      assert.equal(r.kod, 400, `message_id ${JSON.stringify(bozuk)}: ${r.kod}`);
      assert.deepEqual(JSON.parse(r.metin), { ok: false, reason: 'message_id_invalid' });
    }
    assert.equal((await s.post({ [BASLIK]: SIR }, 'bozuk json')).kod, 400);
    assert.equal(s.kayit.veritabani, 0, 'bozuk message_id veritabanına indi');
    const r = await s.post({ [BASLIK.toUpperCase()]: SIR }, { message_id: UUID.toUpperCase(), subject: 'Konu', ...ONAY });
    assert.equal(r.kod, 200, r.metin);
    assert.equal(s.kayit.veritabani, 1);
    // B13 kırmızı: onaysız / bozuk onay gövdesi veritabanına İNMEZ (onay harcanmaz, mesaj okunmaz)
    const onaysiz = [
      ['onay_id yok', { content_sha: ONAY.content_sha }, 403, 'onay_gerekli'],
      ['content_sha yok', { onay_id: ONAY.onay_id }, 403, 'onay_gerekli'],
      ['ikisi de yok (bugünkü çağıran gövdesi)', {}, 403, 'onay_gerekli'],
      ['onay_id boş', { ...ONAY, onay_id: '  ' }, 403, 'onay_gerekli'],
      ['onay_id bozuk', { ...ONAY, onay_id: 'abc' }, 400, 'onay_id_invalid'],
      ['content_sha kısa', { ...ONAY, content_sha: 'a'.repeat(63) }, 400, 'content_sha_invalid'],
      ['content_sha büyük harf', { ...ONAY, content_sha: 'A'.repeat(64) }, 400, 'content_sha_invalid'],
      ['content_sha hex dışı', { ...ONAY, content_sha: 'g'.repeat(64) }, 400, 'content_sha_invalid'],
    ];
    for (const [ad, ek, kod, sebep] of onaysiz) {
      const y = await s.post({ [BASLIK]: SIR }, { message_id: UUID, ...ek });
      assert.equal(y.kod, kod, `${ad}: ${y.kod} ${y.metin}`);
      assert.deepEqual(JSON.parse(y.metin), { ok: false, reason: sebep }, ad);
    }
    assert.equal(s.kayit.veritabani, 1, 'onaysız istek veritabanına indi');
  } finally { await s.kapat(); }
});

test('credential bağlanmadıysa (kurulmadı / import eşlemesi eksik) istek 500 ile durur — kapalı kalır', async () => {
  for (const kasa of [{}, { [YER_TUTUCU]: { name: BASLIK, value: '' } }, { [YER_TUTUCU]: { name: '', value: SIR } }]) {
    const s = await sunucu(oku(MO), kasa);
    try {
      const r = await s.post({ [BASLIK]: SIR }, { message_id: UUID, ...ONAY });
      assert.equal(r.kod, 500);
      assert.equal(s.kayit.veritabani, 0);
    } finally { await s.kapat(); }
  }
});

// Taklidin kendisi kırmızıyı görüyor mu: origin/main hâli (kimliksiz webhook, doğrudan sorgu) ve ikinci hat.
test('kırmızı: kimliksiz hâl (origin/main f8c2383) taklitte anahtarsız isteği veritabanına İNDİRİR; ikinci hat 401 ile tutar', async (t) => {
  const d = oku(MO);
  // (a) origin/main: webhook "None", doğrudan "Mesaj + owner + alias"
  const eski = kopya(d);
  const wh = eski.nodes.find((n) => n.name === 'Webhook POST /send-mail');
  delete wh.parameters.authentication; delete wh.credentials;
  eski.connections['Webhook POST /send-mail'] = { main: [[{ node: 'Mesaj + owner + alias', type: 'main', index: 0 }]] };
  let s = await sunucu(eski);
  try {
    const r = await s.post({}, { message_id: UUID });
    assert.equal(r.kod, 200);
    assert.equal(s.kayit.veritabani, 1, 'kimliksiz hâlde anahtarsız istek veritabanına inmeliydi (açık buydu)');
  } finally { await s.kapat(); }
  // (b) credential yanlışlıkla kaldırıldı / webhook "None"a çevrildi → ikinci hat (Kapı) 401
  const yari = kopya(d);
  const wh2 = yari.nodes.find((n) => n.name === 'Webhook POST /send-mail');
  delete wh2.parameters.authentication; delete wh2.credentials;
  s = await sunucu(yari);
  try {
    const r = await s.post({}, { message_id: UUID });
    assert.equal(r.kod, 401, r.metin);
    assert.deepEqual(JSON.parse(r.metin), { ok: false, reason: 'unauthorized' });
    assert.equal(s.kayit.veritabani, 0);
  } finally { await s.kapat(); }
  t.diagnostic('origin/main hâli: anahtarsız → veritabanı 1 (açık) · yalnız ikinci hat: 401, veritabanı 0');
});

// ── 2 · webhook düğümü ve ikinci hat yapısı ─────────────────────────────────
test('mail-outbound.json: webhook Header Auth (teşhis deseni) + Kapı veritabanından ÖNCE', () => {
  const d = oku(MO);
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const wh = by['Webhook POST /send-mail'];
  assert.equal(wh.parameters.path, 'send-mail');
  assert.equal(wh.parameters.httpMethod, 'POST');
  assert.equal(wh.parameters.authentication, 'headerAuth');
  assert.equal(wh.parameters.responseMode, 'responseNode');
  assert.deepEqual(wh.credentials, { httpHeaderAuth: { id: YER_TUTUCU, name: 'Recla Send-Mail Webhook Header Auth' } });
  // teşhis-formu ile aynı desen, AYRI sır (teşhis anahtarı Vercel'de de durur; send-mail'inki yalnız n8n'de)
  const teshisWh = oku('teshis-formu.json').nodes.find((n) => n.name === 'Webhook POST /teshis-formu');
  assert.equal(teshisWh.parameters.authentication, wh.parameters.authentication);
  assert.notEqual(teshisWh.credentials.httpHeaderAuth.id, wh.credentials.httpHeaderAuth.id);
  // webhook → Kapı → IF → (sorgu | yetkisiz); veritabanına giden tek yol Kapı'dan geçer
  assert.deepEqual(d.connections['Webhook POST /send-mail'].main.map((x) => x[0].node), ['Kapi: kimlik basligi + message_id']);
  // B13 · D2: veritabanına inen İLK düğüm onay_tuket; mesaj sorgusuna yalnız onaylı yol gider
  assert.deepEqual(d.connections['Kimlik gecerli mi?'].main.map((x) => x[0].node), ['Onay tuket (onay_tuket · B13)', 'Respond: yetkisiz']);
  assert.deepEqual(d.connections['Onay tuket (onay_tuket · B13)'].main.map((x) => x[0].node), ['Onay gecerli mi?']);
  assert.deepEqual(d.connections['Onay gecerli mi?'].main.map((x) => x[0].node), ['Mesaj + owner + alias', 'Respond: onaysiz']);
  const kaynaklar = Object.entries(d.connections).filter(([, v]) => (v.main || []).some((dal) => dal.some((c) => c.node === 'Mesaj + owner + alias'))).map(([k]) => k);
  assert.deepEqual(kaynaklar, ['Onay gecerli mi?']);
  const onayKaynak = Object.entries(d.connections).filter(([, v]) => (v.main || []).some((dal) => dal.some((c) => c.node === 'Onay tuket (onay_tuket · B13)'))).map(([k]) => k);
  assert.deepEqual(onayKaynak, ['Kimlik gecerli mi?']);
  assert.deepEqual(by['Onay gecerli mi?'].parameters, { conditions: { boolean: [{ value1: '={{ $json.onay_izin }}', value2: true }] } });
  assert.equal(rk(by['Respond: onaysiz']), 403);
  const kapi = by['Kapi: kimlik basligi + message_id'].parameters.jsCode;
  assert.ok(kapi.includes(`headers['${BASLIK}']`), 'ikinci hat aynı başlığı arar');
  assert.ok(kapi.includes("red('unauthorized', 401)"));
  assert.ok(!/\$env/.test(kapi), 'Kapı $env okumaz (bu n8n\'de kapalı)');
  // Kurulum notu: credential allowedDomains şartı (n8n.sh credential varsayılanı 'none' → çağıran kullanamaz)
  const not = by['TEST EDILMEDI - nasil dogrulanir'].parameters.content;
  assert.ok(not.includes('allowedDomains: n8n.recla.app'));
  assert.ok(not.includes('HTTP 403'));
});

test('Kapı çıktısı anahtar değerini taşımaz; gövde (subject) aynen geçer', async () => {
  const kapi = oku(MO).nodes.find((n) => n.name === 'Kapi: kimlik basligi + message_id').parameters.jsCode;
  const r = (await kos(kapi, { $json: { headers: { [BASLIK]: SIR }, body: { message_id: ` ${UUID} `, subject: 'Konu', onay_id: ` ${ONAY.onay_id} `, content_sha: ONAY.content_sha } } }))[0].json;
  assert.deepEqual(r, { ok: true, reason: null, code: 200, body: { message_id: UUID, subject: 'Konu', ...ONAY } });
  assert.ok(!JSON.stringify(r).includes(SIR));
});

// ── 3 · çağıranlar: aynı credential'la başlık gönderir ──────────────────────
function sendMailCagiranlari() {
  const liste = [];
  for (const f of fs.readdirSync(WF_DIR).filter((x) => x.endsWith('.json')).sort()) {
    for (const n of oku(f).nodes) {
      if (n.type === 'n8n-nodes-base.httpRequest' && String(n.parameters.url || '').includes('/webhook/send-mail')) liste.push({ f, n });
    }
  }
  return liste;
}
function cagiranSorunu({ f, n }) {
  const p = n.parameters;
  if (p.authentication !== 'genericCredentialType' || p.genericAuthType !== 'httpHeaderAuth') return `${f} :: ${n.name}: kimliksiz`;
  if (n.credentials?.httpHeaderAuth?.id !== YER_TUTUCU) return `${f} :: ${n.name}: başka credential (${n.credentials?.httpHeaderAuth?.id})`;
  return null;
}
// n8n HTTP Request (genericCredentialType + httpHeaderAuth) credential'ın name/value'sunu başlık olarak ekler.
function cagiranBasliklari(n, kasa = KASA) {
  const b = {};
  for (const h of n.parameters.headerParameters?.parameters || []) b[h.name] = h.value;
  if (n.parameters.authentication === 'genericCredentialType' && n.parameters.genericAuthType === 'httpHeaderAuth') {
    const c = kasa[n.credentials?.httpHeaderAuth?.id];
    if (c) b[c.name] = c.value;
  }
  return b;
}

test('her /webhook/send-mail çağıranı (tüm akış dosyaları) aynı Header Auth credential\'ıyla gider', async (t) => {
  const cag = sendMailCagiranlari();
  const adlar = cag.map(({ f, n }) => `${f} :: ${n.name}`);
  assert.deepEqual(adlar, ['cron-retry.json :: Mail outbound workflow tetikle', 'teshis-formu.json :: send-mail çağrısı (mail-outbound)']);
  assert.deepEqual(cag.map(cagiranSorunu).filter(Boolean), []);
  const s = await sunucu(oku(MO));
  try {
    for (const { n } of cag) {
      assert.equal(n.parameters.method, 'POST');
      const r = await s.post(cagiranBasliklari(n), { message_id: UUID, ...ONAY });
      assert.equal(r.kod, 200, `${n.name}: ${r.kod} ${r.metin}`);
      // BİLİNEN EKSİK (B13 çağıran tarafı, 3 Eki): bugünkü çağıran gövdesi onay taşımıyor → 403, gönderim 0.
      // Çağıran onay_id + content_sha göndermeye başlayınca bu iki satır güncellenir.
      assert.doesNotMatch(n.parameters.jsonBody, /onay_id|content_sha/, `${n.name}: artık onay taşıyor → testi güncelle`);
      const bugun = await s.post(cagiranBasliklari(n), { message_id: UUID });
      assert.deepEqual([bugun.kod, JSON.parse(bugun.metin).reason], [403, 'onay_gerekli'], n.name);
    }
    assert.equal(s.kayit.veritabani, cag.length);
    // kırmızı: kimliği kaldırılmış çağıran reddedilir ve denetçi onu adıyla yakalar
    const bozuk = kopya(cag[0].n);
    delete bozuk.parameters.authentication; delete bozuk.parameters.genericAuthType; delete bozuk.credentials;
    assert.equal((await s.post(cagiranBasliklari(bozuk), { message_id: UUID, ...ONAY })).kod, 403);
    assert.match(cagiranSorunu({ f: cag[0].f, n: bozuk }), /kimliksiz/);
  } finally { await s.kapat(); }
  // Teşhis çağrısı 403/429'da akışı düşürmez (neverError); Cron Retry sonraki mesaja geçer
  const te = cag.find((x) => x.f === 'teshis-formu.json').n;
  assert.equal(te.parameters.options.response.response.neverError, true);
  assert.equal(cag.find((x) => x.f === 'cron-retry.json').n.onError, 'continueRegularOutput');
  t.diagnostic(`çağıran ${cag.length} · kimliksiz 0`);
});

test('akış dışı kodda /webhook/send-mail çağıranı yok (api · supabase/functions · app · wa-worker)', () => {
  const bulunan = [];
  const tara = (dizin) => {
    if (!fs.existsSync(dizin)) return;
    for (const g of fs.readdirSync(dizin, { withFileTypes: true })) {
      const p = path.join(dizin, g.name);
      if (g.isDirectory()) { if (g.name !== 'node_modules') tara(p); continue; }
      if (!/\.(m?js|ts|html|py|json)$/.test(g.name)) continue;
      if (fs.readFileSync(p, 'utf8').includes('webhook/send-mail')) bulunan.push(path.relative(KOK, p));
    }
  };
  for (const d of ['api', 'supabase/functions', 'app', 'wa-worker', 'public']) tara(path.join(KOK, d));
  // Eklenirse: o çağıran da x-recla-send-mail-key göndermeli (sır nerede duracak → ayrı karar)
  assert.deepEqual(bulunan, []);
});

// ── 4 · alıcı başına günlük temas tavanı (Kapı kararı 8. adım) ──────────────
const KAPI = () => oku(MO).nodes.find((n) => n.name === 'Kapi karari (TR uyum)').parameters.jsCode;
const TEMEL = {
  message_id: UUID, owner_id: 'aaaaaaaa-0000-0000-0000-000000000001', lead_id: 'bbbbbbbb-0000-0000-0000-000000000001',
  message_status: 'queued', kind: 'outreach', lead_email: 'sukru@ornek.com.tr', lead_status: 'reached',
  unsubscribed_at: null, unsub_token: 'a'.repeat(64), suppressed: false, iys_opt_out: false,
  legal_name: 'Recla Yazılım', mersis_no: '0000000000000000', legal_address: 'İzmir', contact_phone: '+90 000',
  unsub_base_url: 'https://recla.app/ret.html', plan: 'free', mail_channel: '',
  gate_allowed: true, gate_reason: null, checks_run: [], checks_skipped: [],
  email_status: 'good', email_status_adres: 'sukru@ornek.com.tr', email_dogrulama: null,
  bugun_temas: 0, gunluk_temas_tavani: 1,
  // 9. adım (onay kapısı) burada AÇIK: onaylı partideki queued ileti. Kendi vakaları aşağıda (§5).
  batch_id: 'dddddddd-0000-4000-8000-000000000001', batch_status: 'approved',
};
const kapi = async (ek) => (await kos(KAPI(), { $json: { ...TEMEL, ...ek } }))[0].json;

// [ad, satır farkı, beklenen block_reason (null = gönderilir), beklenen block_status]
const TAVAN = [
  ['bugün 0 · tavan 1', {}, null],
  ['bugün 1 · tavan 1', { bugun_temas: 1 }, 'daily_touch_cap', 'queued'],
  ['bugün 2 · tavan 1', { bugun_temas: 2 }, 'daily_touch_cap', 'queued'],
  ['drafted · bugün 1 (onaysız kuyruğa DÜŞMEZ)', { message_status: 'drafted', bugun_temas: 1 }, 'daily_touch_cap', 'drafted'],
  ['bugün 1 · tavan 2 (gate_params ayarı)', { bugun_temas: 1, gunluk_temas_tavani: 2 }, null],
  ['bugün 0 · tavan 0 (hepsi ertelenir)', { gunluk_temas_tavani: 0 }, 'daily_touch_cap', 'queued'],
  ['notice (teşhis onayı) · bugün 1 — muafiyet YOK', { kind: 'notice', email_status: null, email_status_adres: null, bugun_temas: 1 }, 'daily_touch_cap', 'queued'],
  ['sayı yok (eski sorgu)', { bugun_temas: undefined }, 'daily_touch_unknown', 'queued'],
  ['sayı NULL', { bugun_temas: null }, 'daily_touch_unknown', 'queued'],
  ['sayı metin', { bugun_temas: 'x' }, 'daily_touch_unknown', 'queued'],
  ['sayı eksi', { bugun_temas: -1 }, 'daily_touch_unknown', 'queued'],
  ['sayı kesirli', { bugun_temas: 0.5 }, 'daily_touch_unknown', 'queued'],
  ['sayı boş metin', { bugun_temas: ' ' }, 'daily_touch_unknown', 'queued'],
  ['sayı boolean', { bugun_temas: false }, 'daily_touch_unknown', 'queued'],
  ['sayı metin "1" (sürücü bigint\'i metin verirse)', { bugun_temas: '1' }, 'daily_touch_cap', 'queued'],
  ['sayı metin "0"', { bugun_temas: '0' }, null],
  ['tavan NULL (Number(null) = 0 tuzağı)', { gunluk_temas_tavani: null }, 'daily_touch_unknown', 'queued'],
  ['tavan eksi', { gunluk_temas_tavani: -1 }, 'daily_touch_unknown', 'queued'],
  // öncelik: kalıcı engeller ertelemeden ÖNCE (ret · uyum · adres) — sebep ve durum değişmez
  ['bastırılmış + bugün 1', { suppressed: true, bugun_temas: 1 }, 'suppressed', 'suppressed'],
  ['İYS opt_out + bugün 1', { iys_opt_out: true, bugun_temas: 1 }, 'iys_opt_out', 'suppressed'],
  ['künye eksik + bugün 1', { mersis_no: null, bugun_temas: 1 }, 'legal_identity_incomplete', 'blocked'],
  ['send_allowed reddi + bugün 1', { gate_allowed: false, gate_reason: 'no_locked_offer', bugun_temas: 1 }, 'no_locked_offer', 'blocked'],
  ['adres bad + bugün 1', { email_status: 'bad', bugun_temas: 1 }, 'email_status_bad', 'blocked'],
  ['zaten gönderilmiş + bugün 1', { message_status: 'sent', bugun_temas: 1 }, 'already_sent', 'sent'],
];

test('günlük temas tavanı: kırmızı + yeşil + öncelik (JyW8M2wX:37)', async (t) => {
  const yanlis = [];
  for (const [ad, ek, sebep, durum] of TAVAN) {
    const r = await kapi(ek);
    const gercek = r.can_send ? null : r.block_reason;
    if (gercek !== sebep) yanlis.push(`${ad}: ${gercek} (beklenen ${sebep})`);
    else if (sebep && r.block_status !== durum) yanlis.push(`${ad}: durum ${r.block_status} (beklenen ${durum})`);
  }
  const kirmizi = TAVAN.filter((x) => x[2]).length;
  t.diagnostic(`tavan: ${kirmizi} kırmızı + ${TAVAN.length - kirmizi} yeşil · yanlış ${yanlis.length}`);
  assert.deepEqual(yanlis, []);
  const r = await kapi({ bugun_temas: 1 });
  assert.equal(r.bugun_temas, 1);
  assert.equal(r.gunluk_temas_tavani, 1);
});

test('günlük temas tavanı: GERÇEK sorgu satırlarıyla (supabase/tests/gunluk_temas_sinama.py --satir-yaz)', async (t) => {
  const F = JSON.parse(fs.readFileSync(path.join(KOK, 'test', 'send-mail-kimlik-satirlar.json'), 'utf8'));
  const BEK = { bos: null, bugun: 'daily_touch_cap', kanal: 'daily_touch_cap' };
  assert.deepEqual(Object.keys(F.satirlar).sort(), Object.keys(BEK).sort());
  for (const [ad, satir] of Object.entries(F.satirlar)) {
    const r = await kapi(satir);
    assert.equal(r.can_send ? null : r.block_reason, BEK[ad], `${ad}: ${JSON.stringify(satir)}`);
  }
  t.diagnostic('gerçek satır: boş → gider · bugün e-posta → ertelenir · bugün WhatsApp → ertelenir');
});

test('erteleme yanıtı 429, kalıcı engellerin kodu değişmedi; THROW yok; durum yazılmaz', async () => {
  const d = oku(MO);
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const yanit = (sebep) => ifadeCoz(rk(by['Respond: engellendi']),
    { $: () => ({ first: () => ({ json: { block_reason: sebep } }) }) }, 'Respond: engellendi');
  assert.equal(yanit('daily_touch_cap'), 429);
  assert.equal(yanit('daily_touch_unknown'), 429);
  for (const s of ['suppressed', 'lead_unsubscribed', 'iys_opt_out']) assert.equal(yanit(s), 409, s);
  for (const s of ['legal_identity_incomplete', 'email_status_bad', 'no_locked_offer', 'already_sent']) assert.equal(yanit(s), 422, s);
  // THROW düğümü erteleme için kırmızı üretmez (normal durak)
  const at = by['Uyum ihlali -> THROW'].parameters.jsCode;
  const g = await kapi({ bugun_temas: 1 });
  const r = (await kos(at, { $: () => ({ first: () => ({ json: g }) }) }))[0].json;
  assert.deepEqual(r, { ok: false, reason: 'daily_touch_cap', thrown: false });
  // "messages.status = blocked/suppressed": $2 = mesajın KENDİ durumu → durum değişmez (gerçek satır: sınama 15-16)
  const { dizi } = pgArgumanlar(d, 'messages.status = blocked/suppressed', null, { $json: g });
  assert.deepEqual(kopya(dizi.slice(0, 3)), [UUID, 'queued', 'daily_touch_cap']);
  assert.match(by['messages.status = blocked/suppressed'].parameters.query, /where id = \$1::uuid\s+and status in \('drafted', 'queued'\)/);
});

test('sorgu + gönderim kaydı: sayım her kanal, İstanbul günü, tavan gate_params\'tan; gönderimde kontrol "koştu" yazılır', () => {
  const d = oku(MO);
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const q = by['Mesaj + owner + alias'].parameters.query;
  assert.ok(q.includes("date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'"));
  assert.ok(q.includes("gate_param('outreach.touch.max_per_day')"));
  assert.ok(!/channel_type/.test(q), 'sayım kanal ayırmaz (:49 e-posta + DM aynı gün yok)');
  assert.match(q, /\)::int\s+as bugun_temas,/);
  const s = by['messages.status = sent'].parameters.query;
  assert.ok(s.includes("'daily_touch_cap_per_lead'],"), 'checks_run listesinde');
  assert.ok(s.includes("'cadence_cap_per_lead'"), '7 günlük kadans hâlâ atlanan listede (yapılmadı)');
});

test('cron-retry.json: lead başına tek mesaj (aynı koşuda ikinci temas yarışı yok)', () => {
  const q = oku('cron-retry.json').nodes.find((n) => n.name === 'Queued mesajlar (TR uyum + batch filtreli)').parameters.query;
  assert.match(q, /select distinct on \(m\.lead_id\)/);
  // Kutu başına 30/gün süzgeci (B8AaLbl6) dış katmanda; lead başına tek mesaj katmanı aynen içeride
  assert.match(q, /order by m\.lead_id, m\.created_at asc\s+\) lead_basina_ilk\s+\) kutu\s+where kutu_bugun \+ kutu_sira <= 30\s+order by created_at asc\s+limit 500;/);
});

// ── 5 · ONAY KAPISI · ikinci hat (Kapı kararı 9. adım) ──────────────────────
// Site sözü: "Onayın olmadan dışarı hiçbir mesaj gitmez." (recla.app /) · "Her taslak onayınıza tabi" (/kosullar).
// Bulgu (3 Eki 2026, $/Bilinc/orkestra/plan-anlik/20261003-MAIL-KAPISI-SONUC.md): canlı Kapı 1. adımda yalnız
// sent/delivered/read/suppressed/blocked durduruyordu; 'drafted' iletiyi canlı düğümün birebir kopyası GEÇİRDİ.
// Asıl kapı artık "Onay tuket (onay_tuket · B13)" (veritabanında, onay_kapisi_sinama.py). Bu adım ikinci hat:
// durum yalnız queued | drafted (onaylanan taslak); partili ileti onaylı partide (approved · sending · sent =
// cron-retry.json süzgeci); alan yoksa RET.
const ONAY_VAKA = [
  // [ad, satır farkı, beklenen block_reason (null = gider)]
  ['drafted (onay_tuket geçtiyse onaylanan taslak) gider', { message_status: 'drafted' }, null],
  ['drafted · onay bekleyen parti — KIRMIZI ÖRNEK', { message_status: 'drafted', batch_status: 'awaiting_approval' }, 'batch_not_approved'],
  ['failed (sahip kuyrukta atladı)', { message_status: 'failed' }, 'not_approved_status_failed'],
  ['received (GELEN ileti)', { message_status: 'received' }, 'not_approved_status_received'],
  ['bounced', { message_status: 'bounced' }, 'not_approved_status_bounced'],
  ['durum NULL', { message_status: null }, 'not_approved_status_null'],
  ['durum büyük harf QUEUED (enum dışı)', { message_status: 'QUEUED' }, 'not_approved_status_QUEUED'],
  ['parti onay bekliyor', { batch_status: 'awaiting_approval' }, 'batch_not_approved'],
  ['parti taslak', { batch_status: 'draft' }, 'batch_not_approved'],
  ['parti iptal', { batch_status: 'cancelled' }, 'batch_not_approved'],
  ['parti satırı yok (left join NULL)', { batch_status: null }, 'batch_not_approved'],
  ['parti durumu büyük harf APPROVED', { batch_status: 'APPROVED' }, 'batch_not_approved'],
  ['partisiz outreach (onay approvals\'ta)', { batch_id: null, batch_status: null }, null],
  ['eski sorgu (batch_id alanı yok)', { batch_id: undefined, batch_status: undefined, _sil: ['batch_id', 'batch_status'] }, 'approval_unknown'],
  ['eski sorgu (yalnız batch_status yok)', { _sil: ['batch_status'] }, 'approval_unknown'],
  ['onaylı parti · queued', {}, null],
  ['parti sending · queued', { batch_status: 'sending' }, null],
  ['parti sent · queued (kısmi gönderim sonrası kalan)', { batch_status: 'sent' }, null],
  ['partisiz notice (teşhis formu onayı, alıcı istedi)', { batch_id: null, batch_status: null, kind: 'notice' }, null],
];
const onayKapi = async (ek) => {
  const satir = { ...TEMEL, ...ek };
  for (const a of ek._sil || []) delete satir[a];
  delete satir._sil;
  return (await kos(KAPI(), { $json: satir }))[0].json;
};

test('onay kapısı ikinci hat: onaysız parti / failed / received GEÇMEZ · izin listesi varsayılan RET', async (t) => {
  const yanlis = [];
  for (const [ad, ek, bek] of ONAY_VAKA) {
    const r = await onayKapi(ek);
    const gercek = r.can_send ? null : r.block_reason;
    if (gercek !== bek) yanlis.push(`${ad}: ${gercek} (beklenen ${bek})`);
  }
  const k = ONAY_VAKA.filter((x) => x[2] !== null).length;
  t.diagnostic(`onay: ${k} kırmızı + ${ONAY_VAKA.length - k} yeşil · yanlış ${yanlis.length}`);
  assert.deepEqual(yanlis, []);
});

test('onay kapısı: GERÇEK sorgu satırlarıyla (supabase/tests/onay_kapisi_sinama.py --satir-yaz)', async (t) => {
  const F = JSON.parse(fs.readFileSync(path.join(KOK, 'test', 'onay-kapisi-satirlar.json'), 'utf8'));
  const BEK = {
    partisiz_outreach: null, partisiz_notice: null,
    onayli_queued: null, sending_queued: null, sent_queued: null,
    bekleyen_queued: 'batch_not_approved', taslak_parti_queued: 'batch_not_approved', iptal_queued: 'batch_not_approved',
    bekleyen_drafted: 'batch_not_approved', onayli_drafted: null,
    onayli_failed: 'not_approved_status_failed',
  };
  assert.deepEqual(Object.keys(F.satirlar).sort(), Object.keys(BEK).sort());
  for (const [ad, satir] of Object.entries(F.satirlar)) {
    // Gerçek satır TEMEL'in onay alanlarını EZER (batch_id null dahil); öteki kapılar açık kalır.
    const r = await kapi(satir);
    assert.equal(r.can_send ? null : r.block_reason, BEK[ad], `${ad}: ${JSON.stringify(satir)}`);
  }
  t.diagnostic('gerçek satır: 11 vaka · failed + onaysız parti durur · onaylı parti, onaylı taslak ve partisiz ileti (onay approvals\'ta) gider');
});

test('onay kapısı: kalıcı engeller önce (durum yazımı değişmez) · onaysızda durum DEĞİŞMEZ · 422 · THROW yok', async () => {
  const d = oku(MO);
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  // Öncelik: ret/İYS/künye/temas önce yakalanır; onaysız partideki taslak bastırılmış alıcıdaysa sebep 'suppressed' kalır.
  const bekleyen = { message_status: 'drafted', batch_status: 'awaiting_approval' };
  assert.equal((await onayKapi({ ...bekleyen, suppressed: true })).block_reason, 'suppressed');
  assert.equal((await onayKapi({ ...bekleyen, mersis_no: null })).block_reason, 'legal_identity_incomplete');
  assert.equal((await onayKapi({ ...bekleyen, bugun_temas: 1 })).block_reason, 'daily_touch_cap');
  // Onaysız partideki taslak onay kuyruğunda KALIR: block_status = mesajın kendi durumu.
  const g = await onayKapi(bekleyen);
  assert.equal(g.block_reason, 'batch_not_approved');
  assert.equal(g.block_status, 'drafted');
  const { dizi } = pgArgumanlar(d, 'messages.status = blocked/suppressed', null, { $json: g });
  assert.deepEqual(kopya(dizi.slice(0, 3)), [UUID, 'drafted', 'batch_not_approved']);
  assert.equal((await onayKapi({ batch_status: 'awaiting_approval' })).block_status, 'queued');
  const yanit = (sebep) => ifadeCoz(rk(by['Respond: engellendi']),
    { $: () => ({ first: () => ({ json: { block_reason: sebep } }) }) }, 'Respond: engellendi');
  for (const s of ['not_approved_status_failed', 'batch_not_approved', 'approval_unknown']) {
    assert.equal(yanit(s), 422, s);
  }
  const at = by['Uyum ihlali -> THROW'].parameters.jsCode;
  const r = (await kos(at, { $: () => ({ first: () => ({ json: g }) }) }))[0].json;
  assert.deepEqual(r, { ok: false, reason: 'batch_not_approved', thrown: false });
  // Sorgu onayı GERÇEKTEN taşır: parti + durumu, left join (partisiz ileti satır kaybetmez).
  const q = by['Mesaj + owner + alias'].parameters.query;
  assert.match(q, /\bm\.batch_id,\s*\n\s*b\.status::text\s+as batch_status,/);
  assert.match(q, /left join batches b on b\.id = m\.batch_id\n/);
});

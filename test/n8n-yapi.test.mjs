// =============================================================================
// n8n workflow YAPI denetimi — JSON geçerli mi, bağlantılar var olan düğümlere
// mi gidiyor, `$('Düğüm')` başvuruları çözülüyor mu, dosyada sır DEĞERİ var mı.
// SQL doğrulaması ayrı: supabase/tests/n8n_sql_denetimi.py (gerçek şemaya karşı).
//   node --test test/n8n-yapi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'n8n-workflows');
const dosyalar = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

function oku(f) { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); }

// Bilinen, henüz düzeltilmemiş eski kusurlar (dosya adı → sebep). Şu an BOŞ: her dosya tam sert denetlenir.
// `todo` = kırmızı ama beklenen; düzeltilince buradan silinir, test kendiliğinden sertleşir.
const BILINEN_KUSUR = {};

for (const f of dosyalar) {
  test(`${f}: JSON + düğüm/bağlantı bütünlüğü + $() başvuruları`, { todo: BILINEN_KUSUR[f] }, () => {
    const d = oku(f);
    const adlar = d.nodes.map((n) => n.name);
    assert.equal(new Set(adlar).size, adlar.length, 'düğüm adları tekil olmalı');
    for (const [kaynak, cikislar] of Object.entries(d.connections || {})) {
      assert.ok(adlar.includes(kaynak), `bağlantı kaynağı yok: ${kaynak}`);
      for (const dal of cikislar.main || []) {
        for (const c of dal) assert.ok(adlar.includes(c.node), `bağlantı hedefi yok: ${kaynak} → ${c.node}`);
      }
    }
    // $('Ad') ve $("Ad") başvuruları — JSON metninde çift tırnak \" olarak kaçışlı
    const metin = JSON.stringify(d);
    const basvurular = new Set();
    for (const m of metin.matchAll(/\$\('([^']+)'\)/g)) basvurular.add(m[1]);
    for (const m of metin.matchAll(/\$\(\\"([^"\\]+)\\"\)/g)) basvurular.add(m[1]);
    for (const b of basvurular) assert.ok(adlar.includes(b), `$('${b}') diye bir düğüm yok`);
  });
}

// Sır politikası: anahtar DEĞERİ hiçbir workflow dosyasında olamaz (yalnız $env adı).
test('hiçbir workflow dosyasında anahtar değeri yok', () => {
  const desenler = [/\bre_[A-Za-z0-9]{20,}/, /\bsk-ant-[A-Za-z0-9-]{10,}/, /\beyJ[A-Za-z0-9_-]{30,}\./, /\bAIza[0-9A-Za-z_-]{30,}/, /\bwhsec_[A-Za-z0-9+/=]{16,}/];
  for (const f of dosyalar) {
    const metin = fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const p of desenler) assert.ok(!p.test(metin), `${f}: ${p} deseni eşleşti`);
  }
});

// Yeni akışlara özel şartlar (KARAR-kurulum-form.md §b3–b4, §b7)
test('teshis-formu.json: yol, kapı, iki dal, her dal Respond ile biter', () => {
  const d = oku('teshis-formu.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'teshis-formu');
  assert.equal(wh.parameters.httpMethod, 'POST');
  assert.equal(wh.parameters.responseMode, 'responseNode');
  assert.ok(d.nodes.some((n) => n.type === 'n8n-nodes-base.stickyNote'), 'TEST EDİLMEDİ notu olmalı');
  // Gizli anahtar: n8n Header Auth credential'ı (host env gerekmez); Code düğümü $env'e bakmaz
  assert.equal(wh.parameters.authentication, 'headerAuth');
  assert.ok(wh.credentials && wh.credentials.httpHeaderAuth && wh.credentials.httpHeaderAuth.name, 'webhook Header Auth credential adı olmalı');
  assert.ok(!by['Kapı: gizli anahtar + alan doğrulama'].parameters.jsCode.includes('$env.TESHIS_WEBHOOK_SECRET'));
  assert.ok(by['Kapı: gizli anahtar + alan doğrulama'].parameters.jsCode.includes("red('unauthorized', 401)"), 'ikinci hat: başlık boşsa red');
  // Postgres düğümleri parametreli sorgu kullanır (SQL enjeksiyonuna kapalı)
  for (const n of d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres')) {
    assert.match(n.parameters.query, /\$1::/, `${n.name}: bağlı parametre ($1::tip) bekleniyor`);
    assert.ok(n.parameters.options && n.parameters.options.queryReplacement, `${n.name}: queryReplacement yok`);
    assert.ok(!/\{\{\s*\$json/.test(n.parameters.query), `${n.name}: sorgu içinde {{ $json }} ifadesi olmamalı`);
    assert.equal(n.credentials.postgres.id, 'recla-postgres');
  }
  // Her IF dalı bir Respond düğümüne ulaşmalı
  const respondlar = d.nodes.filter((n) => n.type === 'n8n-nodes-base.respondToWebhook').map((n) => n.name);
  assert.deepEqual(respondlar.sort(), ['Respond OK', 'Respond: reddedildi']);
  const ulas = (baslangic) => {
    const gor = new Set(); const kuyruk = [baslangic];
    while (kuyruk.length) { const k = kuyruk.pop(); if (gor.has(k)) continue; gor.add(k); for (const dal of (d.connections[k]?.main || [])) for (const c of dal) kuyruk.push(c.node); }
    return gor;
  };
  const hepsi = ulas('Webhook POST /teshis-formu');
  for (const r of respondlar) assert.ok(hepsi.has(r), `${r} webhook'tan ulaşılamıyor`);
  // e-posta dalı: messages → send-mail → bildirim; e-postasız dal: doğrudan bildirim
  assert.deepEqual(d.connections['E-posta verildi mi?'].main.map((dal) => dal[0].node),
    ['messages.out (notice, queued)', 'Operatöre bildirim (Resend)']);
  // Konu öneki mail-outbound'da eklenir; burada "Bilgilendirme:" yazılmaz (idempotent)
  assert.ok(!by['Metinler: onay e-postası + bildirim'].parameters.jsCode.includes("'Bilgilendirme:"));
  // m.8/2 imza bloğu elle yazılmaz (0075: owner_compliance'tan basılır)
  assert.ok(!by['Metinler: onay e-postası + bildirim'].parameters.jsCode.includes('MERSİS'));
});

test('cal-booking.json: paylaşılan anahtar kapısı, tek Postgres, Respond ile biter', () => {
  const d = oku('cal-booking.json');
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'cal-booking');
  const kapi = d.nodes.find((n) => n.name.startsWith('Kapı'));
  assert.ok(kapi.parameters.jsCode.includes('CAL_WEBHOOK_SECRET'));
  assert.ok(kapi.parameters.jsCode.includes("red('secret_not_configured', 500)"));
  assert.ok(kapi.parameters.jsCode.includes('BOOKING_CANCELLED'));
  const pg = d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres');
  assert.equal(pg.length, 1);
  assert.match(pg[0].parameters.query, /'booked'::lead_status/);
});

test('mail-outbound.json: HTML gövde desteği geriye dönük uyumlu', () => {
  const d = oku('mail-outbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  assert.ok(by['Mesaj + owner + alias'].parameters.query.includes('m.meta                     as message_meta'));
  assert.ok(by['Provider sec (BYO oncelikli)'].parameters.jsCode.includes('html:'));
  const footer = by['Zorunlu alanlar + konu + footer (m.8/m.9)'].parameters.jsCode;
  assert.ok(footer.includes('if (p.html) {'), 'HTML dalı yalnız meta.html varsa');
  assert.ok(footer.includes("throw new Error('GONDERIM DURDURULDU — HTML govdede ret baglantisi"), 'HTML ret linki doğrulanır (eYc0AuQE)');
  assert.ok(footer.includes('resend_payload.html = html;'));
  assert.ok(footer.includes('text: text,'), 'text gövde korunur');
});

// ── mail-bounce.json — Resend bounce webhook: svix imza kapısı · bounce tipleri · parametreli SQL · mark-bounced ──
// Code düğümlerinin kodu DOSYADAN okunup gerçek girdilerle çalıştırılır (n8n "Run Once for All Items" taklidi:
// üst düzey `return` serbest). Bağlam kasıtlı olarak ÇIPLAK: Buffer/require/crypto YOK — kapı saf JS olmak
// zorunda; self-host n8n'de `require('crypto')` NODE_FUNCTION_ALLOW_BUILTIN ayarına bağlıdır.
function kodKos(jsCode, ctx) {
  return vm.runInNewContext('(function () {\n' + jsCode + '\n})()', ctx);
}
const MB_SIMDI_MS = 1_700_000_000_000; // sabit "şimdi" — zaman damgası toleransı deterministik
const MB_TS = String(MB_SIMDI_MS / 1000);
// Node crypto = oracle: Svix algoritması (docs.svix.com/receiving/verifying-payloads/how-manual)
//   imza = base64(HMAC-SHA256(base64decode(sır), `${id}.${ts}.${ham gövde}`))
function imzaliIstek({ secretBytes, body, id = 'msg_test', ts = MB_TS, onek = 'svix', ekImza = '' }) {
  const ham = Buffer.from(body, 'utf8');
  const sig = crypto.createHmac('sha256', secretBytes).update(`${id}.${ts}.`).update(ham).digest('base64');
  return {
    json: { headers: { [`${onek}-id`]: id, [`${onek}-timestamp`]: ts, [`${onek}-signature`]: (ekImza ? ekImza + ' ' : '') + 'v1,' + sig }, body: JSON.parse(body) },
    binary: { data: { data: ham.toString('base64'), mimeType: 'application/json' } },
  };
}
function kapiKos(kapi, item, env, simdiMs = MB_SIMDI_MS) {
  return kodKos(kapi, { $input: { first: () => item, all: () => [item] }, $json: item.json, $env: env, Date: { now: () => simdiMs } })[0].json;
}

test('mail-bounce.json: yapı — Raw Body + imza kapısı, parametreli Postgres, parse düğümünden okuma, her dal Respond ile biter', () => {
  const d = oku('mail-bounce.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'resend-bounce');
  assert.equal(wh.parameters.httpMethod, 'POST');
  assert.equal(wh.parameters.responseMode, 'responseNode');
  assert.equal(wh.parameters.options && wh.parameters.options.rawBody, true, 'imza ham gövde ister: Webhook Options → Raw Body açık');
  const sticky = d.nodes.find((n) => n.type === 'n8n-nodes-base.stickyNote');
  assert.ok(sticky, 'TEST EDİLMEDİ notu olmalı');
  assert.ok(sticky.parameters.content.includes('RESEND_WEBHOOK_SECRET'), 'sticky env ADINI belgeler (değerini değil)');
  // Postgres düğümleri parametreli sorgu kullanır (SQL enjeksiyonuna kapalı) — teshis-formu ile aynı şart
  const pg = d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres');
  assert.equal(pg.length, 2);
  for (const n of pg) {
    assert.match(n.parameters.query, /\$1::/, `${n.name}: bağlı parametre ($1::tip) bekleniyor`);
    assert.ok(n.parameters.options && n.parameters.options.queryReplacement, `${n.name}: queryReplacement yok`);
    assert.ok(!/\{\{\s*\$json/.test(n.parameters.query), `${n.name}: sorgu içinde {{ $json }} ifadesi olmamalı`);
    assert.ok(!/\{\{/.test(n.parameters.query), `${n.name}: sorgu içinde hiç {{ }} ifadesi olmamalı`);
    assert.equal(n.credentials.postgres.id, 'recla-postgres');
  }
  // mark-bounced: değerler parse düğümünden; upsert çıktısı {success:true} ($json) DEĞİL. Eşleşme provider id / adres, owner değil.
  const mark = by['En son mesajı bounced işaretle'];
  const qr = mark.parameters.options.queryReplacement;
  assert.ok(qr.includes("$('Bounce event parse').first().json.email"), 'e-posta parse düğümünden gelir');
  assert.ok(qr.includes("$('Bounce event parse').first().json.emailId"), 'Resend email_id parse düğümünden gelir');
  assert.ok(!/\$json\.(email|bounceMsg)/.test(qr), 'upsert çıktısında email/bounceMsg yok ({success:true})');
  assert.match(mark.parameters.query, /provider_message_id = \$2::text/, 'önce Resend email_id = provider_message_id');
  assert.match(mark.parameters.query, /lower\(l\.email\) = lower\(\$1::text\)/, 'sonra adres (lead) eşleşmesi');
  assert.ok(!/owner_id IN/i.test(mark.parameters.query), 'owner üzerinden eşleşme kaldırıldı');
  assert.match(mark.parameters.query, /select \(select id from isaret\) as marked_message_id/, 'her zaman 1 satır döner (0 satır Respond OK\'u öldürür)');
  assert.match(by['email_suppressions upsert'].parameters.query, /returning id, email, reason/);
  assert.match(by['email_suppressions upsert'].parameters.query, /on conflict \(\(lower\(email\)\)\) do update/);
  // Respond OK da parse düğümünden okur
  assert.ok(by['Respond OK'].parameters.responseBody.includes("$('Bounce event parse').first().json.email"));
  assert.ok(by['Respond OK'].parameters.responseBody.includes('marked_message_id'));
  // Her dal bir Respond'a ulaşır; kapı reddi ayrı Respond
  const respondlar = d.nodes.filter((n) => n.type === 'n8n-nodes-base.respondToWebhook').map((n) => n.name);
  assert.deepEqual(respondlar.sort(), ['Respond OK', 'Respond: reddedildi', 'Respond: skip']);
  const ulas = (baslangic) => {
    const gor = new Set(); const kuyruk = [baslangic];
    while (kuyruk.length) { const k = kuyruk.pop(); if (gor.has(k)) continue; gor.add(k); for (const dal of (d.connections[k]?.main || [])) for (const c of dal) kuyruk.push(c.node); }
    return gor;
  };
  const hepsi = ulas('Webhook POST /resend-bounce');
  for (const r of respondlar) assert.ok(hepsi.has(r), `${r} webhook'tan ulaşılamıyor`);
  assert.deepEqual(d.connections['Webhook POST /resend-bounce'].main[0].map((c) => c.node), ['Kapı: Resend imzası (svix)']);
  assert.deepEqual(d.connections['İmza geçerli mi?'].main.map((dal) => dal[0].node), ['Bounce event parse', 'Respond: reddedildi']);
  assert.deepEqual(d.connections['Suppress edilecek mi?'].main.map((dal) => dal[0].node), ['email_suppressions upsert', 'Respond: skip']);
  assert.equal(d.connections['email_suppressions upsert'].main[0][0].node, 'En son mesajı bounced işaretle');
  assert.equal(d.connections['En son mesajı bounced işaretle'].main[0][0].node, 'Respond OK');
  assert.equal(by['Respond: reddedildi'].parameters.responseCode, '={{ $json.code || 401 }}');
  // Kapı: env ADI var, kapalı arıza, dış modül yok
  const kapi = by['Kapı: Resend imzası (svix)'].parameters.jsCode;
  assert.ok(kapi.includes('$env.RESEND_WEBHOOK_SECRET'));
  assert.ok(kapi.includes("red('secret_not_configured', 500)"), 'sır tanımsızsa hiçbir çağrı kabul edilmez (cal-booking ile aynı)');
  const kapiKod = kapi.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n'); // yorumlar hariç
  assert.ok(!kapiKod.includes('require('), 'kapı dış modül istemez (NODE_FUNCTION_ALLOW_BUILTIN bağımsız)');
});

test('mail-bounce.json: Bounce event parse — Resend bounce tipleri (eşleşen + eşleşMEyen)', () => {
  const d = oku('mail-bounce.json');
  const js = d.nodes.find((n) => n.name === 'Bounce event parse').parameters.jsCode;
  const kos = (type, bounce, data = {}) => kodKos(js, { $json: { ok: true, body: { type, data: { to: ['Lead@Example.com'], email_id: 'eid-1', ...(bounce === undefined ? {} : { bounce }), ...data } } } })[0].json;
  // Resend (resend.com/docs/dashboard/emails/email-bounces): Permanent · Transient · Undetermined; doküman örneği Temporary; eski yapay test 'hard'/'soft'
  const REASON = {
    Permanent: 'hard_bounce', PERMANENT: 'hard_bounce', permanent: 'hard_bounce', hard: 'hard_bounce',
    Transient: 'soft_bounce_max', Temporary: 'soft_bounce_max', Undetermined: 'soft_bounce_max', soft: 'soft_bounce_max',
    '': 'soft_bounce_max', permanently: 'soft_bounce_max', hardware: 'soft_bounce_max', 'Permanent ': 'soft_bounce_max',
  };
  for (const [tip, beklenen] of Object.entries(REASON)) {
    const r = kos('email.bounced', { type: tip, subType: 'General', message: 'm' });
    assert.equal(r.suppressionReason, beklenen, `bounce.type=${JSON.stringify(tip)}`);
    assert.equal(r.shouldSuppress, true, tip);
    assert.equal(r.metadata.bounceType, tip || null, 'ham tip metadata\'ya olduğu gibi');
    assert.equal(r.metadata.bounceSubType, 'General');
    assert.equal(r.metadata.emailId, 'eid-1');
    assert.equal(r.emailId, 'eid-1');
    assert.equal(r.email, 'Lead@Example.com', 'adres JS\'te küçültülmez (CLAUDE.md §2); SQL lower() ile eşler');
    assert.equal(r.markError, 'm');
  }
  // bounce nesnesi yok → yine suppress (soft), markError düşmez
  const bos = kos('email.bounced', undefined);
  assert.equal(bos.suppressionReason, 'soft_bounce_max'); assert.equal(bos.markError, 'bounce'); assert.equal(bos.metadata.bounceType, null);
  // şikâyet
  const sik = kos('email.complained', undefined);
  assert.equal(sik.suppressionReason, 'complaint'); assert.equal(sik.shouldSuppress, true); assert.equal(sik.markError, 'complaint');
  // vm bağlamından gelen nesne: prototip farklı → JSON üzerinden karşılaştır
  assert.equal(JSON.stringify(sik.metadata), JSON.stringify({ bounceMsg: '', eventType: 'email.complained', bounceType: null, bounceSubType: null, emailId: 'eid-1' }));
  // suppression DIŞI olaylar: hiçbiri yazmaz
  for (const t of ['email.opened', 'email.clicked', 'email.delivered', 'email.delivery_delayed', 'email.sent', '']) {
    const r = kos(t, undefined);
    assert.equal(r.suppressionReason, null, t); assert.equal(r.shouldSuppress, false, t);
    assert.equal(r.skipReason, 'non-suppression event (open/click/delivery_delayed)', t);
  }
  // alıcısız bounce: boş adres suppress edilmez (eski sürüm email='' satırı yazardı)
  const alicisiz = kodKos(js, { $json: { ok: true, body: { type: 'email.bounced', data: { bounce: { type: 'Permanent' } } } } })[0].json;
  assert.equal(alicisiz.shouldSuppress, false); assert.equal(alicisiz.skipReason, 'no recipient address in event');
  // markError: bounce mesajı öncelikli; email_id yoksa '' (sorguda $2::text <> '' ile atlanır)
  const m = kos('email.bounced', { type: 'Permanent', message: '550 5.1.1' }, { email_id: undefined });
  assert.equal(m.markError, '550 5.1.1'); assert.equal(m.emailId, ''); assert.equal(m.metadata.emailId, null);
});

test('mail-bounce.json: Kapı — svix imzası, Node crypto oracle (eşleşen + eşleşMEyen)', () => {
  const d = oku('mail-bounce.json');
  const kapi = d.nodes.find((n) => n.name === 'Kapı: Resend imzası (svix)').parameters.jsCode;
  const secretBytes = crypto.randomBytes(24);
  const env = { RESEND_WEBHOOK_SECRET: 'whsec_' + secretBytes.toString('base64') };
  const body = JSON.stringify({ type: 'email.bounced', data: { email_id: 'e1', to: ['şükrü@örnek.com'], bounce: { type: 'Permanent', message: '550 – "tırnak" ğüşiöç' } } });
  // ── eşleşenler ──
  const ok = kapiKos(kapi, imzaliIstek({ secretBytes, body }), env);
  assert.equal(ok.ok, true); assert.deepEqual(ok.body, JSON.parse(body)); assert.equal(ok.svix_id, 'msg_test');
  assert.equal(kapiKos(kapi, imzaliIstek({ secretBytes, body, onek: 'webhook' }), env).ok, true, 'webhook-* öneki (Svix beyaz etiket)');
  assert.equal(kapiKos(kapi, imzaliIstek({ secretBytes, body, ekImza: 'v2,AAAA v1,QUJD' }), env).ok, true, 'çoklu imza: biri tutarsa yeter');
  assert.equal(kapiKos(kapi, imzaliIstek({ secretBytes, body }), { RESEND_WEBHOOK_SECRET: secretBytes.toString('base64') }).ok, true, 'whsec_ öneksiz sır');
  assert.equal(kapiKos(kapi, imzaliIstek({ secretBytes, body, ts: String(MB_SIMDI_MS / 1000 - 300) }), env).ok, true, 'tolerans sınırı 300 sn kabul');
  // saf JS HMAC-SHA256 == Node crypto: anahtar (>64 B → sha256) ve gövde padding sınırlarında
  for (const [klen, mlen] of [[1, 0], [32, 55], [64, 56], [65, 63], [100, 64], [24, 119], [24, 120], [24, 4097]]) {
    const k = crypto.randomBytes(klen); const ham = crypto.randomBytes(mlen);
    const id = `msg_${klen}_${mlen}`;
    const sig = crypto.createHmac('sha256', k).update(`${id}.${MB_TS}.`).update(ham).digest('base64');
    const item = { json: { headers: { 'svix-id': id, 'svix-timestamp': MB_TS, 'svix-signature': 'v1,' + sig }, body: {} }, binary: { data: { data: ham.toString('base64') } } };
    assert.equal(kapiKos(kapi, item, { RESEND_WEBHOOK_SECRET: 'whsec_' + k.toString('base64') }).ok, true, `anahtar ${klen} B · gövde ${mlen} B`);
  }
  // ── eşleşMEyenler — hiçbiri ok:true vermez, hiçbiri gövdeyi geçirmez ──
  const bozukGovde = imzaliIstek({ secretBytes, body }); bozukGovde.binary.data.data = Buffer.from(body.replace('e1', 'e2')).toString('base64');
  const yalnizV2 = imzaliIstek({ secretBytes, body }); yalnizV2.json.headers['svix-signature'] = yalnizV2.json.headers['svix-signature'].replace(/^v1,/, 'v2,');
  const RED = {
    'başlık yok': [{ json: { headers: {}, body: JSON.parse(body) }, binary: imzaliIstek({ secretBytes, body }).binary }, env, MB_SIMDI_MS, 'missing_signature_headers', 401],
    'gövde değişti': [bozukGovde, env, MB_SIMDI_MS, 'invalid_signature', 401],
    'yanlış sır': [imzaliIstek({ secretBytes, body }), { RESEND_WEBHOOK_SECRET: 'whsec_' + crypto.randomBytes(24).toString('base64') }, MB_SIMDI_MS, 'invalid_signature', 401],
    'yalnız v2 imza': [yalnizV2, env, MB_SIMDI_MS, 'invalid_signature', 401],
    'eski zaman damgası (301 sn)': [imzaliIstek({ secretBytes, body }), env, MB_SIMDI_MS + 301_000, 'stale_timestamp', 401],
    'gelecek zaman damgası (301 sn)': [imzaliIstek({ secretBytes, body }), env, MB_SIMDI_MS - 301_000, 'stale_timestamp', 401],
    'sayı olmayan ts': [imzaliIstek({ secretBytes, body, ts: '17e9' }), env, MB_SIMDI_MS, 'invalid_timestamp', 401],
    'sır tanımsız': [imzaliIstek({ secretBytes, body }), {}, MB_SIMDI_MS, 'secret_not_configured', 500],
    'sır bozuk': [imzaliIstek({ secretBytes, body }), { RESEND_WEBHOOK_SECRET: 'whsec_' }, MB_SIMDI_MS, 'secret_malformed', 500],
    'env erişimi kapalı': [imzaliIstek({ secretBytes, body }), { get RESEND_WEBHOOK_SECRET() { throw new Error('blocked'); } }, MB_SIMDI_MS, 'env_access_blocked', 500],
    'ham gövde yok (Raw Body kapalı)': [{ json: imzaliIstek({ secretBytes, body }).json }, env, MB_SIMDI_MS, 'raw_body_missing', 500],
  };
  for (const [ad, [item, e, simdi, reason, code]] of Object.entries(RED)) {
    const r = kapiKos(kapi, item, e, simdi);
    assert.equal(r.ok, false, ad); assert.equal(r.reason, reason, ad); assert.equal(r.code, code, ad); assert.equal(r.body, undefined, ad);
  }
});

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
import crypto from 'node:crypto';
import { WF_DIR as DIR, oku, kodKos, ifadeCoz, pgArgumanlar, sqlImza } from './n8n-taklit.mjs';

const dosyalar = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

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

// Onarım 1 · O2 (HESAP-BIRLESTIRME-YUSUF §2d): bildirim gönderen adresi Code düğümünde SABİT.
// system_aliases satırı Mail Outbound'la ortak ve eski anahtarla eski alanda (send.recla.app) kalır; satır ne
// derse desin bildirim "recla" ekibinin bildirim.recla.app alanından gider (yeni anahtar yalnız o alana yetkili).
test('teshis-formu + insider-test: bildirim gönderen adresi sabit sistem@bildirim.recla.app, system_aliases satırından bağımsız (eşleşen + eşleşMEyen)', async () => {
  const dugum = (f, ad) => oku(f).nodes.find((n) => n.name === ad).parameters.jsCode;
  const teshis = dugum('teshis-formu.json', 'Metinler: onay e-postası + bildirim');
  const insider = dugum('insider-test.json', 'Bildirim metni');
  const tForm = { ad: 'Ayşe', telefon: '+905321234567', isletme: 'Pusula Klima', eposta: 'ayse@ornek.test', iys_eposta: true, booking_url: '' };
  const iForm = { payload: { test: 't1', secim: 'A', tur: 'kazma', dil: 'tr', yanit_no: 1, k: 'x' } };
  const $env = {};
  // Satır üç biçimde: eski alan · yeni alan · satır yok (SQL coalesce: sistem@send.recla.app)
  for (const [alias, domain] of [['pcs', 'send.recla.app'], ['sistem', 'send.recla.app'], ['sistem', 'bildirim.recla.app']]) {
    const t = (await kodKos(teshis, { $json: { lead_id: 'l1', short_id: 7, existed: false, alias, domain },
      $: () => ({ first: () => ({ json: tForm }) }), $env }))[0].json;
    assert.equal(t.bildirim_payload.from, 'Recla Teşhis <sistem@bildirim.recla.app>', `teşhis · satır ${alias}@${domain}`);
    const i = (await kodKos(insider, { $json: { event_id: 5, yeni: true, owner_id: 'o1', alias, domain },
      $: () => ({ first: () => ({ json: iForm }) }) }))[0].json;
    assert.equal(i.bildirim_payload.from, 'Recla Insider <sistem@bildirim.recla.app>', `insider · satır ${alias}@${domain}`);
    // eşleşMEyen: eski alan ve satırdaki takma ad gönderene sızmaz
    for (const p of [t.bildirim_payload.from, i.bildirim_payload.from]) {
      assert.ok(!p.includes('send.recla.app'), p);
      assert.ok(!p.includes('pcs@'), p);
    }
  }
  // Kapsam dışı: SQL ve Mail Outbound'un satır yolu dokunulmadan kalır (O2 "satıra dokunulmaz")
  const sql = (f, ad) => oku(f).nodes.find((n) => n.name === ad).parameters.query;
  assert.ok(sql('teshis-formu.json', 'Recla owner + lead + rıza + olay').includes("coalesce(sa.domain, 'send.recla.app') as domain"));
  assert.ok(sql('insider-test.json', 'events: insider satırı').includes("coalesce((select domain from a), 'send.recla.app')"));
  assert.ok(!JSON.stringify(oku('mail-outbound.json')).includes('bildirim.recla.app'), 'Mail Outbound eski yolda kalır');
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


// ── mail-bounce.json — Resend olayları: svix imza kapısı (Vault / env) · olay parse · parametreli SQL ──
// Code düğümlerinin kodu DOSYADAN okunup gerçek girdilerle çalıştırılır (n8n "Run Once for All Items"
// taklidi: kod async fonksiyon gövdesidir, üst düzey `return` ve `await` serbest, `this.helpers` verilebilir).
// Bağlam kasıtlı olarak ÇIPLAK: Buffer/require/crypto YOK — kapı saf JS olmak zorunda; self-host n8n'de
// `require('crypto')` NODE_FUNCTION_ALLOW_BUILTIN ayarına bağlıdır.
// SQL tarafı (resend_olay_yaz · resend_imza_beklenen · rapor) gerçek şemaya karşı:
//   supabase/tests/teslim_bekcisi_sinama.py (calistir.sh içinden).
function dugumKodu(dosya, ad) {
  const n = oku(dosya).nodes.find((x) => x.name === ad);
  assert.ok(n, `${dosya}: '${ad}' düğümü yok`);
  return n.parameters.jsCode;
}
const MB_SIMDI_MS = 1_700_000_000_000; // sabit "şimdi" — zaman damgası toleransı deterministik
const MB_TS = String(MB_SIMDI_MS / 1000);
// Node crypto = oracle: Svix algoritması (docs.svix.com/receiving/verifying-payloads/how-manual)
//   imza = base64(HMAC-SHA256(base64decode(sır), `${id}.${ts}.${ham gövde}`))
function imza(secretBytes, id, ts, ham) {
  return crypto.createHmac('sha256', secretBytes).update(`${id}.${ts}.`).update(ham).digest('base64');
}
function imzaliIstek({ secretBytes, body, id = 'msg_test', ts = MB_TS, onek = 'svix', ekImza = '' }) {
  const ham = Buffer.from(body, 'utf8');
  const sig = imza(secretBytes, id, ts, ham);
  return {
    json: { headers: { [`${onek}-id`]: id, [`${onek}-timestamp`]: ts, [`${onek}-signature`]: (ekImza ? ekImza + ' ' : '') + 'v1,' + sig }, body: JSON.parse(body) },
    binary: { data: { data: ham.toString('base64'), mimeType: 'application/json' } },
  };
}
const KAPI1 = 'Kapı 1: başlık + ham gövde';
const VAULT = 'İmza sırrı: Vault (beklenen imza)';
// 0077 resend_imza_beklenen'in JS modeli (aynı formül, parametre ADLARIYLA): Vault'ta sır varsa
// base64(HMAC-SHA256(sır, `${p_id}.${p_ts}.` + gövde)). SQL'in kendisi bu formülle teslim_bekcisi_sinama.py
// 30-31'de Python hmac'e, 35'te bu akışın KENDİ parametreleriyle svix-signature başlığına karşılaştırılır.
function vaultSir(secretBytes) {
  return ({ p_id, p_ts, p_govde_b64 }) => ((!p_id || !p_ts || p_govde_b64 == null) ? null
    : crypto.createHmac('sha256', secretBytes).update(`${p_id}.${p_ts}.`).update(Buffer.from(p_govde_b64, 'base64')).digest('base64'));
}
// Vault düğümünün taklidi. vault: null (Vault'ta sır yok) · metin (sabit DB çıktısı, ör. bozuk) ·
// vaultSir(…) → düğümün KENDİ queryReplacement'ı Kapı 1 çıktısıyla değerlendirilir, $N sırası 0077 imzasının
// parametre adlarına eşlenir ve model o adlarla çağrılır. Düğümde id↔ts yer değişirse imza tutmaz (G1).
function vaultDugumu(d, k1, vault) {
  if (typeof vault !== 'function') return vault;
  return vault(pgArgumanlar(d, VAULT, 'resend_imza_beklenen', { $json: k1 }).adlar);
}
// Kapı 1 → (IF) → Vault düğümü → Kapı 2
async function kapiKos(item, env, simdiMs = MB_SIMDI_MS, vault = null, bu = {}) {
  const k1 = (await kodKos(dugumKodu('mail-bounce.json', KAPI1),
    { $input: { first: () => item, all: () => [item] }, $json: item.json, Date: { now: () => simdiMs } }, bu))[0].json;
  if (!k1.ok) return k1; // IF "Başlıklar tamam mı?" → Respond: reddedildi (DB'ye gidilmez)
  const $ = (ad) => { assert.equal(ad, KAPI1); return { first: () => ({ json: k1 }) }; };
  const beklenen = vaultDugumu(oku('mail-bounce.json'), k1, vault);
  return (await kodKos(dugumKodu('mail-bounce.json', 'Kapı 2: imza doğrula'),
    { $, $input: { first: () => ({ json: { beklenen } }) }, $env: env }))[0].json;
}
function ulasilan(d, baslangic) {
  const gor = new Set(); const kuyruk = [baslangic];
  while (kuyruk.length) { const k = kuyruk.pop(); if (gor.has(k)) continue; gor.add(k); for (const dal of (d.connections[k]?.main || [])) for (const c of dal) kuyruk.push(c.node); }
  return gor;
}
const P = 'Olay parse (Resend)';

test('mail-bounce.json: yapı — Raw Body, iki kapı + Vault, her olay events\'e, parametreli Postgres, her dal Respond ile biter', () => {
  const d = oku('mail-bounce.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'resend-bounce', 'yol değişmez: canlıdaki kayıtlı uç ve Resend tanımı buna bakar');
  assert.equal(wh.parameters.httpMethod, 'POST');
  assert.equal(wh.parameters.responseMode, 'responseNode');
  assert.equal(wh.parameters.options && wh.parameters.options.rawBody, true, 'imza ham gövde ister: Webhook Options → Raw Body açık');
  const sticky = d.nodes.find((n) => n.type === 'n8n-nodes-base.stickyNote');
  assert.ok(sticky, 'doğrulama notu olmalı');
  assert.ok(sticky.parameters.content.includes('RESEND_WEBHOOK_SECRET'), 'sticky env ADINI belgeler (değerini değil)');
  assert.ok(sticky.parameters.content.includes('resend_webhook_secret'), 'sticky Vault ADINI belgeler');
  assert.ok(sticky.parameters.content.includes('CANLIYA BAĞLANMADI'), 'canlı durum dürüst yazılır');
  // Postgres: dördü de parametreli, sorguda {{ }} yok
  const pg = d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres');
  assert.deepEqual(pg.map((n) => n.name).sort(), ['En son mesajı bounced işaretle', 'Olay kaydı (events)', 'email_suppressions upsert', 'İmza sırrı: Vault (beklenen imza)'].sort());
  for (const n of pg) {
    assert.match(n.parameters.query, /\$1::/, `${n.name}: bağlı parametre ($1::tip) bekleniyor`);
    assert.ok(n.parameters.options && n.parameters.options.queryReplacement, `${n.name}: queryReplacement yok`);
    assert.ok(!/\{\{/.test(n.parameters.query), `${n.name}: sorgu içinde hiç {{ }} ifadesi olmamalı`);
    assert.equal(n.credentials.postgres.id, 'recla-postgres');
  }
  assert.match(by['İmza sırrı: Vault (beklenen imza)'].parameters.query, /select resend_imza_beklenen\(\$1::text, \$2::text, \$3::text\) as beklenen;/);
  assert.ok(!/decrypted_secret/.test(by['İmza sırrı: Vault (beklenen imza)'].parameters.query), 'sır DB\'den n8n\'e çekilmez; yalnız beklenen imza');
  assert.match(by['Olay kaydı (events)'].parameters.query, /select \* from resend_olay_yaz\(\$1::text, \$2::text, \$3::text, \$4::jsonb, \$5::text, \$6::text\);/);
  assert.ok(by['Olay kaydı (events)'].parameters.options.queryReplacement.includes('JSON.stringify($json.olayPayload)'));
  // Olay kaydından SONRA $json = DB satırı → suppression dalı değerleri parse düğümünden okur
  assert.equal(by['Suppress edilecek mi?'].parameters.conditions.boolean[0].value1, `={{ $('${P}').first().json.shouldSuppress }}`);
  const upQr = by['email_suppressions upsert'].parameters.options.queryReplacement;
  assert.ok(upQr.includes(`$('${P}').first().json.email`) && upQr.includes(`$('${P}').first().json.suppressionReason`));
  assert.ok(!/\$json\./.test(upQr), 'upsert girdisi olay kaydı satırıdır, $json\'dan okumaz');
  const mark = by['En son mesajı bounced işaretle'];
  const qr = mark.parameters.options.queryReplacement;
  assert.ok(qr.includes(`$('${P}').first().json.email`), 'e-posta parse düğümünden gelir');
  assert.ok(qr.includes(`$('${P}').first().json.emailId`), 'Resend email_id parse düğümünden gelir');
  assert.match(mark.parameters.query, /provider_message_id = \$2::text/, 'önce Resend email_id = provider_message_id');
  assert.match(mark.parameters.query, /lower\(l\.email\) = lower\(\$1::text\)/, 'sonra adres (lead) eşleşmesi');
  assert.match(mark.parameters.query, /select \(select id from isaret\) as marked_message_id/, 'her zaman 1 satır döner');
  assert.match(by['email_suppressions upsert'].parameters.query, /on conflict \(\(lower\(email\)\)\) do update/);
  // Respond'lar ve dallar
  const respondlar = d.nodes.filter((n) => n.type === 'n8n-nodes-base.respondToWebhook').map((n) => n.name);
  assert.deepEqual(respondlar.sort(), ['Respond OK', 'Respond: kaydedildi', 'Respond: reddedildi', 'Respond: tekrar']);
  const hepsi = ulasilan(d, 'Webhook POST /resend-bounce');
  for (const r of respondlar) assert.ok(hepsi.has(r), `${r} webhook'tan ulaşılamıyor`);
  const dal = (ad) => d.connections[ad].main.map((x) => x[0] && x[0].node);
  assert.deepEqual(dal('Webhook POST /resend-bounce'), [KAPI1]);
  assert.deepEqual(dal('Başlıklar tamam mı?'), ['İmza sırrı: Vault (beklenen imza)', 'Respond: reddedildi'], 'başlıksız istek veritabanına GİTMEZ');
  assert.deepEqual(dal('İmza sırrı: Vault (beklenen imza)'), ['Kapı 2: imza doğrula']);
  assert.deepEqual(dal('İmza geçerli mi?'), [P, 'Respond: reddedildi']);
  assert.deepEqual(dal(P), ['Olay kaydı (events)'], 'HER geçerli olay önce events\'e yazılır');
  assert.deepEqual(dal('Yeni olay mı?'), ['Suppress edilecek mi?', 'Respond: tekrar'], 'tekrar deneme hiçbir şeyi ikinci kez yazmaz');
  assert.deepEqual(dal('Suppress edilecek mi?'), ['email_suppressions upsert', 'Respond: kaydedildi']);
  assert.deepEqual(dal('email_suppressions upsert'), ['En son mesajı bounced işaretle']);
  assert.deepEqual(dal('En son mesajı bounced işaretle'), ['Respond OK']);
  assert.equal(by['Respond: reddedildi'].parameters.responseCode, '={{ $json.code || 401 }}');
  // Kapılar: sır adı yalnız Kapı 2'de; kapalı arıza; dış modül yok
  const k1 = by[KAPI1].parameters.jsCode; const k2 = by['Kapı 2: imza doğrula'].parameters.jsCode;
  assert.ok(!k1.includes('$env'), 'Kapı 1 sır okumaz');
  assert.ok(k2.includes('$env.RESEND_WEBHOOK_SECRET'));
  assert.ok(k2.includes("red('secret_not_configured', 500)"), 'sır tanımsızsa hiçbir çağrı kabul edilmez (cal-booking ile aynı)');
  for (const [ad, js] of [[KAPI1, k1], ['Kapı 2', k2]]) {
    const kodSatir = js.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    assert.ok(!kodSatir.includes('require('), `${ad} dış modül istemez (NODE_FUNCTION_ALLOW_BUILTIN bağımsız)`);
  }
});

test('mail-bounce.json: Olay parse — 19 olay tipi, severity, bounce tipleri, kaynak etiketi (eşleşen + eşleşMEyen)', async () => {
  const js = dugumKodu('mail-bounce.json', P);
  const kos = async (type, bounce, data = {}, svix = 'msg_1') => (await kodKos(js, { $json: { ok: true, svix_id: svix, body: { type, created_at: '2026-09-23T01:56:47.100Z', data: { to: ['Lead@Example.com'], email_id: 'eid-1', ...(bounce === undefined ? {} : { bounce }), ...data } } } }))[0].json;
  // Resend (resend.com/docs/dashboard/emails/email-bounces): Permanent · Transient · Undetermined; doküman örneği Temporary; eski yapay test 'hard'/'soft'
  const REASON = {
    Permanent: 'hard_bounce', PERMANENT: 'hard_bounce', permanent: 'hard_bounce', hard: 'hard_bounce',
    Transient: 'soft_bounce_max', Temporary: 'soft_bounce_max', Undetermined: 'soft_bounce_max', soft: 'soft_bounce_max',
    '': 'soft_bounce_max', permanently: 'soft_bounce_max', hardware: 'soft_bounce_max', 'Permanent ': 'soft_bounce_max',
  };
  for (const [tip, beklenen] of Object.entries(REASON)) {
    const r = await kos('email.bounced', { type: tip, subType: 'General', message: 'm' });
    assert.equal(r.suppressionReason, beklenen, `bounce.type=${JSON.stringify(tip)}`);
    assert.equal(r.shouldSuppress, true, tip);
    assert.equal(r.severity, beklenen === 'hard_bounce' ? 'error' : 'warn', `severity ${tip}`);
    assert.equal(r.olayTipi, 'resend.email.bounced');
    assert.equal(r.metadata.bounceType, tip || null, 'ham tip metadata\'ya olduğu gibi');
    assert.equal(r.metadata.emailId, 'eid-1');
    assert.equal(r.email, 'Lead@Example.com', 'adres JS\'te küçültülmez (CLAUDE.md §2); SQL lower() ile eşler');
    assert.equal(r.markError, 'm');
    assert.equal(r.olayPayload.detay.bounce.message, 'm');
  }
  const sik = await kos('email.complained', undefined);
  assert.equal(sik.suppressionReason, 'complaint'); assert.equal(sik.markError, 'complaint'); assert.equal(sik.severity, 'error');
  assert.equal(JSON.stringify(sik.metadata), JSON.stringify({ bounceMsg: '', eventType: 'email.complained', bounceType: null, bounceSubType: null, emailId: 'eid-1' }));
  // her tanınan tip events'e kendi adıyla ve beklenen severity ile; suppression YALNIZ bounced/complained
  const SEV = {
    'email.sent': 'info', 'email.delivered': 'info', 'email.opened': 'info', 'email.clicked': 'info', 'email.scheduled': 'info', 'email.received': 'info',
    'email.delivery_delayed': 'warn', 'email.failed': 'error', 'email.suppressed': 'error',
    'domain.created': 'info', 'domain.updated': 'warn', 'domain.deleted': 'error',
    'contact.created': 'info', 'contact.updated': 'info', 'contact.deleted': 'info',
    'suppression.added': 'error', 'suppression.removed': 'info',
  };
  for (const [t, sev] of Object.entries(SEV)) {
    const r = await kos(t, undefined);
    assert.equal(r.olayTipi, 'resend.' + t, t); assert.equal(r.severity, sev, t); assert.equal(r.tanindi, true, t);
    assert.equal(r.shouldSuppress, false, `${t} suppression'a düşmez`); assert.equal(r.skipReason, 'non-suppression event', t);
    assert.equal(r.svixId, 'msg_1'); assert.equal(r.emailId, 'eid-1'); assert.equal(r.olayZamani, '2026-09-23T01:56:47.100Z');
    assert.deepEqual([...r.olayPayload.to], ['Lead@Example.com']);
  }
  // tanınmayan tip: yine yazılır, warn (GTlPX3W1 fallback); tuhaf/boş tip events.type'a sızmaz
  const yeniTip = await kos('email.yeni_tip', undefined);
  assert.equal(yeniTip.olayTipi, 'resend.email.yeni_tip'); assert.equal(yeniTip.severity, 'warn'); assert.equal(yeniTip.tanindi, false);
  assert.equal(yeniTip.olayPayload.detay.ham_tip, 'email.yeni_tip');
  for (const tuhaf of ['', 'Email.Sent', 'email.<script>', 'email..x', 'x'.repeat(65)]) {
    const r = await kos(tuhaf, undefined);
    assert.equal(r.olayTipi, 'resend.bilinmeyen', JSON.stringify(tuhaf)); assert.equal(r.severity, 'warn');
  }
  // detay: bastırma (hello@ için en güçlü aday, RESEND-DURUM §5) · başarısız · e-posta dışı olay ham veri taşır
  const bas = await kos('email.suppressed', undefined, { to: ['hello@recla.app'], suppressed: { type: 'OnAccountSuppressionList', message: 'on the account-level suppression list' } });
  assert.equal(bas.olayPayload.detay.suppressed.type, 'OnAccountSuppressionList'); assert.equal(bas.email, 'hello@recla.app');
  assert.equal((await kos('email.failed', undefined, { failed: { reason: 'reached_daily_quota' } })).olayPayload.detay.failed.reason, 'reached_daily_quota');
  const supp = (await kodKos(js, { $json: { ok: true, svix_id: 's', body: { type: 'suppression.added', data: { email: 'hello@recla.app', reason: 'bounce' } } } }))[0].json;
  assert.deepEqual([...supp.olayPayload.to], ['hello@recla.app'], 'e-posta dışı olayda data.email alıcı sayılır');
  assert.equal(supp.olayPayload.detay.data.reason, 'bounce');
  // kaynak: bekçinin kendi iletisi (tag nesne / dizi, ya da gönderen bekci@) — döngü kesici
  assert.equal((await kos('email.sent', undefined, { tags: { kaynak: 'bekci' } })).olayPayload.kaynak, 'bekci');
  assert.equal((await kos('email.sent', undefined, { tags: [{ name: 'kaynak', value: 'bekci' }] })).olayPayload.kaynak, 'bekci');
  assert.equal((await kos('email.sent', undefined, { from: 'Recla Bekçi <bekci@send.recla.app>' })).olayPayload.kaynak, 'bekci');
  assert.equal((await kos('email.sent', undefined, { from: 'Recla Bekçi <bekci@bildirim.recla.app>' })).olayPayload.kaynak, 'bekci', 'yeni alan (O2): döngü kesici alan adından bağımsız');
  assert.equal((await kos('email.sent', undefined, { from: 'Recla Sesli Ajan <sistem@send.recla.app>' })).olayPayload.kaynak, null);
  assert.equal((await kos('email.sent', undefined, { from: 'notbekci@x.com' })).olayPayload.kaynak, null, 'ön ek eşleşmesi değil');
  // alıcısız bounce suppress edilmez; email_id yoksa '' (SQL'de $3 '' = yok)
  const alicisiz = (await kodKos(js, { $json: { ok: true, svix_id: 's', body: { type: 'email.bounced', data: { bounce: { type: 'Permanent' } } } } }))[0].json;
  assert.equal(alicisiz.shouldSuppress, false); assert.equal(alicisiz.skipReason, 'no recipient address in event');
  const m = await kos('email.bounced', { type: 'Permanent', message: '550 5.1.1' }, { email_id: undefined });
  assert.equal(m.markError, '550 5.1.1'); assert.equal(m.emailId, ''); assert.equal(m.metadata.emailId, null);
});

test('mail-bounce.json: Kapı 1 + Kapı 2 — svix imzası, env ve Vault yolu, Node crypto oracle (eşleşen + eşleşMEyen)', async () => {
  const secretBytes = crypto.randomBytes(24);
  const env = { RESEND_WEBHOOK_SECRET: 'whsec_' + secretBytes.toString('base64') };
  const body = JSON.stringify({ type: 'email.bounced', data: { email_id: 'e1', to: ['şükrü@örnek.com'], bounce: { type: 'Permanent', message: '550 – "tırnak" ğüşiöç' } } });
  const ham = Buffer.from(body, 'utf8');
  // ── eşleşenler ──
  const ok = await kapiKos(imzaliIstek({ secretBytes, body }), env);
  assert.equal(ok.ok, true); assert.deepEqual(ok.body, JSON.parse(body)); assert.equal(ok.svix_id, 'msg_test'); assert.equal(ok.sir_kaynagi, 'env');
  assert.equal((await kapiKos(imzaliIstek({ secretBytes, body, onek: 'webhook' }), env)).ok, true, 'webhook-* öneki (Svix beyaz etiket)');
  assert.equal((await kapiKos(imzaliIstek({ secretBytes, body, ekImza: 'v2,AAAA v1,QUJD' }), env)).ok, true, 'çoklu imza: biri tutarsa yeter');
  assert.equal((await kapiKos(imzaliIstek({ secretBytes, body }), { RESEND_WEBHOOK_SECRET: secretBytes.toString('base64') })).ok, true, 'whsec_ öneksiz sır');
  assert.equal((await kapiKos(imzaliIstek({ secretBytes, body, ts: String(MB_SIMDI_MS / 1000 - 300) }), env)).ok, true, 'tolerans sınırı 300 sn kabul');
  // Svix belgesinin yayımlanmış örneği (docs.svix.com/receiving/verifying-payloads/how-manual)
  const vek = { json: { headers: { 'svix-id': 'msg_p5jXN8AQM9LWM0D4loKWxJek', 'svix-timestamp': '1614265330', 'svix-signature': 'v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=' }, body: { test: 2432232314 } },
    binary: { data: { data: Buffer.from('{"test": 2432232314}').toString('base64') } } };
  // Svix belgesinin HERKESE AÇIK örnek sırrı (gerçek sır değil); tarayıcılar yanlış alarm vermesin diye önek ayrık yazılır
  const SVIX_ORNEK_SIR = 'whsec' + '_' + 'MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw';
  assert.equal((await kapiKos(vek, { RESEND_WEBHOOK_SECRET: SVIX_ORNEK_SIR }, 1614265330_000)).ok, true, 'Svix test vektörü (saf JS)');
  // Vault yolu: beklenen imzayı DB hesapladı (0077, Vault düğümünün KENDİ parametreleriyle); env hiç tanımlı olmasa da kabul
  const vaultOk = await kapiKos(imzaliIstek({ secretBytes, body }), {}, MB_SIMDI_MS, vaultSir(secretBytes));
  assert.equal(vaultOk.ok, true); assert.equal(vaultOk.sir_kaynagi, 'vault');
  const envKapaliVaultVar = await kapiKos(imzaliIstek({ secretBytes, body }), { get RESEND_WEBHOOK_SECRET() { throw new Error('blocked'); } }, MB_SIMDI_MS, vaultSir(secretBytes));
  assert.equal(envKapaliVaultVar.ok, true, 'canlıdaki durum: $env kapalı + Vault dolu → çalışır');
  // Dosya kipi: binary.data.id dolu, tampon this.helpers.getBinaryDataBuffer'dan
  const dosyaKipi = imzaliIstek({ secretBytes, body }); dosyaKipi.binary.data = { id: 'filesystem-v2:abc', data: 'filesystem-v2', mimeType: 'application/json' };
  let istenen = null;
  const bu = { helpers: { getBinaryDataBuffer: async (i, ad) => { istenen = [i, ad]; return new Uint8Array(ham); } } };
  assert.equal((await kapiKos(dosyaKipi, env, MB_SIMDI_MS, null, bu)).ok, true, 'dosya/S3 kipi ham gövdesi');
  assert.deepEqual(istenen, [0, 'data']);
  // saf JS HMAC-SHA256 + base64 kodlayıcı == Node crypto: anahtar (>64 B → sha256) ve gövde padding sınırlarında
  for (const [klen, mlen] of [[1, 0], [32, 55], [64, 56], [65, 63], [100, 64], [24, 119], [24, 120], [24, 4097], [24, 1], [24, 2]]) {
    const k = crypto.randomBytes(klen); const h = crypto.randomBytes(mlen);
    const id = `msg_${klen}_${mlen}`;
    const item = { json: { headers: { 'svix-id': id, 'svix-timestamp': MB_TS, 'svix-signature': 'v1,' + imza(k, id, MB_TS, h) }, body: {} }, binary: { data: { data: h.toString('base64') } } };
    assert.equal((await kapiKos(item, { RESEND_WEBHOOK_SECRET: 'whsec_' + k.toString('base64') })).ok, true, `anahtar ${klen} B · gövde ${mlen} B`);
    const fs2 = { json: item.json, binary: { data: { id: 'fs:1', data: 'filesystem-v2' } } };
    assert.equal((await kapiKos(fs2, { RESEND_WEBHOOK_SECRET: 'whsec_' + k.toString('base64') }, MB_SIMDI_MS, null,
      { helpers: { getBinaryDataBuffer: async () => new Uint8Array(h) } })).ok, true, `dosya kipi base64 kodlayıcı · gövde ${mlen} B`);
  }
  // ── eşleşMEyenler — hiçbiri ok:true vermez, hiçbiri gövdeyi geçirmez ──
  const RED = kirmiziImzaOrnekleri(secretBytes, env, body);
  for (const [ad, [item, e, simdi, db, bu2, reason, code]] of Object.entries(RED)) {
    const r = await kapiKos(item, e, simdi, db, bu2);
    assert.equal(r.ok, false, ad); assert.equal(r.reason, reason, ad); assert.equal(r.code, code, ad); assert.equal(r.body, undefined, ad);
  }
});

// Kırmızı örnekler tek listede: kod düzeyi (Kapı 1+2 çıktısı, yukarıda) ve akış düzeyi (IF koşulları, aşağıda) AYNI listeyi koşar.
// Biçim: ad → [item, env, şimdi(ms), Vault (null · sabit çıktı · vaultSir), this, beklenen reason, beklenen HTTP kodu]
function kirmiziImzaOrnekleri(secretBytes, env, body) {
  // Tek başlığı eksik istek (24 Eyl bağımsız sınama B1 · B2): yalnız "üç başlık birden yok" örneği varken
  // `!id || !ts || !imza` → `&&` ya da imza başlığının kontrolden çıkması yeşil kalıyordu.
  const eksik = (baslik, deger) => { const r = imzaliIstek({ secretBytes, body }); if (deger === undefined) delete r.json.headers['svix-' + baslik]; else r.json.headers['svix-' + baslik] = deger; return r; };
  const envKapali = { get RESEND_WEBHOOK_SECRET() { throw new Error('blocked'); } };
  const bozukGovde = imzaliIstek({ secretBytes, body }); bozukGovde.binary.data.data = Buffer.from(body.replace('e1', 'e2')).toString('base64');
  const yalnizV2 = imzaliIstek({ secretBytes, body }); yalnizV2.json.headers['svix-signature'] = yalnizV2.json.headers['svix-signature'].replace(/^v1,/, 'v2,');
  const baskaSir = crypto.randomBytes(24);
  const dosyaKipi = imzaliIstek({ secretBytes, body }); dosyaKipi.binary.data = { id: 'filesystem-v2:abc', data: 'filesystem-v2', mimeType: 'application/json' };
  return {
    'başlık yok': [{ json: { headers: {}, body: JSON.parse(body) }, binary: imzaliIstek({ secretBytes, body }).binary }, env, MB_SIMDI_MS, null, {}, 'missing_signature_headers', 401],
    'yalnız svix-id yok (canlı durum: env kapalı + Vault dolu)': [eksik('id'), envKapali, MB_SIMDI_MS, vaultSir(secretBytes), {}, 'missing_signature_headers', 401],
    'yalnız svix-timestamp yok': [eksik('timestamp'), env, MB_SIMDI_MS, null, {}, 'missing_signature_headers', 401],
    'yalnız svix-signature yok': [eksik('signature'), env, MB_SIMDI_MS, null, {}, 'missing_signature_headers', 401],
    'svix-signature yalnız boşluk': [eksik('signature', '   '), envKapali, MB_SIMDI_MS, vaultSir(secretBytes), {}, 'missing_signature_headers', 401],
    'gövde değişti': [bozukGovde, env, MB_SIMDI_MS, null, {}, 'invalid_signature', 401],
    'yanlış sır': [imzaliIstek({ secretBytes, body }), { RESEND_WEBHOOK_SECRET: 'whsec_' + baskaSir.toString('base64') }, MB_SIMDI_MS, null, {}, 'invalid_signature', 401],
    'yalnız v2 imza': [yalnizV2, env, MB_SIMDI_MS, null, {}, 'invalid_signature', 401],
    'eski zaman damgası (301 sn)': [imzaliIstek({ secretBytes, body }), env, MB_SIMDI_MS + 301_000, null, {}, 'stale_timestamp', 401],
    'gelecek zaman damgası (301 sn)': [imzaliIstek({ secretBytes, body }), env, MB_SIMDI_MS - 301_000, null, {}, 'stale_timestamp', 401],
    'sayı olmayan ts': [imzaliIstek({ secretBytes, body, ts: '17e9' }), env, MB_SIMDI_MS, null, {}, 'invalid_timestamp', 401],
    'sır tanımsız (Vault da yok)': [imzaliIstek({ secretBytes, body }), {}, MB_SIMDI_MS, null, {}, 'secret_not_configured', 500],
    'sır bozuk': [imzaliIstek({ secretBytes, body }), { RESEND_WEBHOOK_SECRET: 'whsec_' }, MB_SIMDI_MS, null, {}, 'secret_malformed', 500],
    'env erişimi kapalı (Vault da yok)': [imzaliIstek({ secretBytes, body }), { get RESEND_WEBHOOK_SECRET() { throw new Error('blocked'); } }, MB_SIMDI_MS, null, {}, 'env_access_blocked', 500],
    'ham gövde yok (Raw Body kapalı)': [{ json: imzaliIstek({ secretBytes, body }).json }, env, MB_SIMDI_MS, null, {}, 'raw_body_missing', 500],
    'dosya kipi ama helpers yok': [dosyaKipi, env, MB_SIMDI_MS, null, {}, 'raw_body_unreadable', 500],
    'Vault yanlış sır (env doğru olsa bile Vault esastır)': [imzaliIstek({ secretBytes, body }), env, MB_SIMDI_MS, vaultSir(baskaSir), {}, 'invalid_signature', 401],
    'Vault bozuk çıktı': [imzaliIstek({ secretBytes, body }), env, MB_SIMDI_MS, 'QUJD', {}, 'secret_malformed', 500],
  };
}

// ── IF düğümü koşulları (n8n-nodes-base.if, typeVersion 1) ──
// Neden: 24 Eyl çürütmesi (TESLIM-BEKCISI.md "Çürütme" Ç3, Hüküm 2). Testler IF'lerin BAĞLANTISINI denetliyordu,
// KOŞULUNU değil: "İmza geçerli mi?" koşulu `={{ true }}` yapılınca (imzasız istek parse'a ve DB'ye gider) 69/69
// yeşil kaldı. Kapıyı gerçekten durduran IF'tir; kod düğümünün `ok:false` demesi tek başına durdurmaz.
// Bu değerlendirici n8n IF v1'in anlamını taklit eder: conditions.boolean · operation equal (varsayılan) /
// notEqual · combineOperation all (varsayılan) / any; çıkış 0 = true dalı, 1 = false dalı. Tanımadığı her şeyde
// (başka sürüm, başka koşul türü, bilinmeyen alan ya da işlem, tam ifade olmayan `=` değeri) testi KIRAR:
// n8n'in başka türlü yorumlayabileceği bir biçim sessizce "geçti" sayılmaz.
const IF_ISLEM = { equal: (a, b) => a === b, notEqual: (a, b) => a !== b };
function ifDali(node, ctx) {
  assert.equal(node.type, 'n8n-nodes-base.if', `${node.name}: IF düğümü değil`);
  assert.equal(node.typeVersion, 1, `${node.name}: IF sürümü ${node.typeVersion}; değerlendirici yalnız v1'i biliyor (önce onu güncelle)`);
  for (const k of Object.keys(node.parameters)) assert.ok(['conditions', 'combineOperation'].includes(k), `${node.name}: tanınmayan IF alanı '${k}'`);
  const birlestir = node.parameters.combineOperation ?? 'all';
  assert.ok(['all', 'any'].includes(birlestir), `${node.name}: bilinmeyen combineOperation '${birlestir}'`);
  const kosullar = node.parameters.conditions || {};
  for (const tur of Object.keys(kosullar)) assert.equal(tur, 'boolean', `${node.name}: yalnız boolean koşul taklit ediliyor (gelen: ${tur})`);
  for (const k of kosullar.boolean || []) {
    for (const a of Object.keys(k)) assert.ok(['value1', 'value2', 'operation'].includes(a), `${node.name}: tanınmayan koşul alanı '${a}'`);
    const islem = k.operation ?? 'equal';
    assert.ok(IF_ISLEM[islem], `${node.name}: bilinmeyen işlem '${islem}'`);
    const sonuc = IF_ISLEM[islem](ifadeCoz(k.value1 ?? false, ctx, node.name), ifadeCoz(k.value2 ?? false, ctx, node.name));
    if (sonuc && birlestir === 'any') return 0;
    if (!sonuc && birlestir === 'all') return 1;
  }
  return birlestir === 'all' ? 0 : 1;
}
// IF'in seçtiği dalın hedef düğümü (dal boşsa null = akış orada durur, hiçbir şey çalışmaz)
function ifHedef(d, ad, ctx) {
  const node = d.nodes.find((n) => n.name === ad);
  assert.ok(node, `'${ad}' düğümü yok`);
  const dal = ifDali(node, ctx);
  const hedefler = (d.connections[ad]?.main?.[dal]) || [];
  assert.ok(hedefler.length <= 1, `${ad} çıkış ${dal}: birden çok hedef`);
  return hedefler.length ? hedefler[0].node : null;
}
// Webhook'tan başlayıp iki kapıyı AKIŞIN KENDİ bağlantıları ve IF koşullarıyla yürütür; varılan düğümü döner.
// Postgres "İmza sırrı: Vault" düğümünün queryReplacement'ı KOŞAR (vaultDugumu): Kapı 1 çıktısından parametreler,
// $N sırasıyla 0077 imzasına eşlenir; SQL'in kendisini teslim_bekcisi_sinama.py 35 aynı parametrelerle koşturur.
async function akisKos(item, env, simdiMs = MB_SIMDI_MS, vault = null, bu = {}) {
  const d = oku('mail-bounce.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const tek = (ad) => { const h = d.connections[ad]?.main?.[0] || []; assert.equal(h.length, 1, `${ad}: tek çıkış bekleniyor`); return h[0].node; };
  const kapi1 = tek('Webhook POST /resend-bounce');
  const k1 = (await kodKos(by[kapi1].parameters.jsCode,
    { $input: { first: () => item, all: () => [item] }, $json: item.json, Date: { now: () => simdiMs } }, bu))[0].json;
  const if1 = tek(kapi1);
  const h1 = ifHedef(d, if1, { $json: k1 });
  if (h1 !== VAULT) return { hedef: h1, duran: if1, json: k1 };
  const beklenen = vaultDugumu(d, k1, vault);
  const kapi2 = tek(h1);
  const $ = (ad) => { assert.equal(ad, kapi1); return { first: () => ({ json: k1 }) }; };
  const k2 = (await kodKos(by[kapi2].parameters.jsCode,
    { $, $input: { first: () => ({ json: { beklenen } }) }, $env: env }))[0].json;
  const if2 = tek(kapi2);
  return { hedef: ifHedef(d, if2, { $json: k2 }), duran: if2, json: k2 };
}

test('mail-bounce.json: IF kapıları — imzasız/bozuk istek AKIŞ düzeyinde durur, doğru kodla reddedilir (eşleşen + eşleşMEyen)', async () => {
  const secretBytes = crypto.randomBytes(24);
  const env = { RESEND_WEBHOOK_SECRET: 'whsec_' + secretBytes.toString('base64') };
  const body = JSON.stringify({ type: 'email.bounced', data: { email_id: 'e1', to: ['şükrü@örnek.com'], bounce: { type: 'Permanent', message: '550' } } });
  const d = oku('mail-bounce.json');
  const reddet = d.nodes.find((n) => n.name === 'Respond: reddedildi');
  // ── eşleşenler: geçerli imza parse'a varır (env, Vault, env kapalı + Vault dolu) ──
  // Vault'ta beklenen imzayı düğümün KENDİ parametreleri belirler (G1: id↔ts yer değişince canlıda HER olay 401)
  const YESIL = {
    'env yolu': [imzaliIstek({ secretBytes, body }), env, null],
    'Vault yolu (env tanımsız)': [imzaliIstek({ secretBytes, body }), {}, vaultSir(secretBytes)],
    'env kapalı + Vault dolu (canlının hedef durumu)': [imzaliIstek({ secretBytes, body }), { get RESEND_WEBHOOK_SECRET() { throw new Error('blocked'); } }, vaultSir(secretBytes)],
    'env kapalı + Vault dolu · webhook-* öneki': [imzaliIstek({ secretBytes, body, onek: 'webhook', id: 'msg_beyaz_etiket' }), { get RESEND_WEBHOOK_SECRET() { throw new Error('blocked'); } }, vaultSir(secretBytes)],
  };
  for (const [ad, [item, e, db]] of Object.entries(YESIL)) {
    const r = await akisKos(item, e, MB_SIMDI_MS, db);
    assert.equal(r.hedef, P, `${ad}: geçerli imza parse'a varmalı (duran: ${r.duran})`);
  }
  // ── eşleşMEyenler: 18 kırmızı örneğin HER BİRİ "Respond: reddedildi"de biter, parse'a ve DB yazımına varmaz ──
  let say = 0;
  for (const [ad, [item, e, simdi, db, bu2, reason, code]] of Object.entries(kirmiziImzaOrnekleri(secretBytes, env, body))) {
    const r = await akisKos(item, e, simdi, db, bu2);
    assert.equal(r.hedef, 'Respond: reddedildi', `${ad}: akış '${r.hedef}' düğümüne vardı (duran IF: ${r.duran})`);
    // başlık · zaman damgası · ham gövde kırığı Vault sorgusundan ÖNCE durur (DB'ye hiç gidilmez); sır/imza kırığı sonra
    const KAPI1_RED = ['missing_signature_headers', 'invalid_timestamp', 'stale_timestamp', 'raw_body_missing', 'raw_body_unreadable'];
    const beklenenIf = KAPI1_RED.includes(reason) ? 'Başlıklar tamam mı?' : 'İmza geçerli mi?';
    assert.equal(r.duran, beklenenIf, `${ad}: yanlış kapıda durdu`);
    assert.equal(ifadeCoz(reddet.parameters.responseCode, { $json: r.json }, reddet.name), code, `${ad}: HTTP kodu`);
    say++;
  }
  assert.equal(say, 18);
});

// ── Postgres düğümlerinin PARAMETRE EŞLEMESİ ──
// Neden: 24 Eyl bağımsız sınama G1 · F4 · G2. Yapı testi yalnız "queryReplacement var mı" ve "JSON.stringify geçiyor mu"
// diye bakıyordu. Vault düğümünde `$json.id, $json.ts` → `$json.ts, $json.id` (canlıda HER gerçek olay 401), Olay
// kaydında `$json.svixId` → `$json.emailId` (aynı e-postanın delivered'ı "tekrar" sayılıp atılır) ya da tip ↔ email_id
// yer değişimi 72/72 yeşil kalıyordu. Burada düğümün KENDİ queryReplacement'ı, ÜRETİCİ düğümlerin gerçek çıktısıyla
// değerlendirilir; $N, sorgudaki fonksiyon çağrısında hangi konumdaysa 0077 imzasındaki o parametre ADINA eşlenir ve
// DEĞER isteğin kendisiyle karşılaştırılır (id, ts, svix-id, email_id birbirinden farklı seçildi: yer değişimi görünür).
// Aynı parametreler teslim_bekcisi_sinama.py 35-37'de GERÇEK SQL fonksiyonlarına bu sırayla geçirilir.
test('mail-bounce.json: Postgres parametre eşlemesi — düğümün KENDİ queryReplacement\'ı 0077 imzasıyla, üretici düğümün gerçek çıktısıyla (eşleşen + eşleşMEyen)', async () => {
  const d = oku('mail-bounce.json');
  const secretBytes = crypto.randomBytes(24);
  const env = { RESEND_WEBHOOK_SECRET: 'whsec_' + secretBytes.toString('base64') };
  // 0077 imzaları dosyadan okunur (elle yazılmaz); burada yalnız okuyucunun doğru okuduğu sınanır
  assert.deepEqual(sqlImza('resend_imza_beklenen'), ['p_id', 'p_ts', 'p_govde_b64']);
  assert.deepEqual(sqlImza('resend_olay_yaz'), ['p_svix_id', 'p_tip', 'p_email_id', 'p_payload', 'p_severity', 'p_olay_zamani']);
  const OLAY = 'Olay kaydı (events)';
  const body = JSON.stringify({ type: 'email.delivered', created_at: '2026-09-24T01:02:03.456Z',
    data: { email_id: 'eid-EPOSTA-1', to: ['Lead@Ornek.test'], subject: 'Teklif', from: 'Recla <sistem@send.recla.app>' } });
  const item = imzaliIstek({ secretBytes, body, id: 'msg_SVIX_1' });
  // Kapı 1 gerçek çıktısı → Vault düğümü
  const k1 = (await kodKos(dugumKodu('mail-bounce.json', KAPI1), { $input: { first: () => item }, $json: item.json, Date: { now: () => MB_SIMDI_MS } }))[0].json;
  assert.equal(k1.ok, true);
  const v = pgArgumanlar(d, VAULT, 'resend_imza_beklenen', { $json: k1 });
  assert.deepEqual(v.adlar, { p_id: 'msg_SVIX_1', p_ts: MB_TS, p_govde_b64: Buffer.from(body, 'utf8').toString('base64') },
    'Vault: p_id = svix-id başlığı · p_ts = svix-timestamp · p_govde_b64 = ham gövde');
  // Kapı 2 → Olay parse → Olay kaydı (üretici zincir akışın kendi düğümleri)
  const k2 = await kapiKos(item, env);
  assert.equal(k2.ok, true);
  const parse = (await kodKos(dugumKodu('mail-bounce.json', P), { $json: k2 }))[0].json;
  const o = pgArgumanlar(d, OLAY, 'resend_olay_yaz', { $json: parse });
  assert.equal(o.adlar.p_svix_id, 'msg_SVIX_1', 'p_svix_id = svix-id (tekrar deneme anahtarı), Resend email_id DEĞİL');
  assert.equal(o.adlar.p_tip, 'resend.email.delivered');
  assert.equal(o.adlar.p_email_id, 'eid-EPOSTA-1');
  assert.deepEqual(JSON.parse(o.adlar.p_payload), JSON.parse(JSON.stringify(parse.olayPayload)));
  assert.equal(o.adlar.p_severity, 'info');
  assert.equal(o.adlar.p_olay_zamani, '2026-09-24T01:02:03.456Z');
  // Tablo sorguları (fonksiyon değil): $N'in anlamı sorgunun kendi yan tümcesinden, değer parse çıktısından
  const bounce = (await kodKos(dugumKodu('mail-bounce.json', P), { $json: { ok: true, svix_id: 'msg_B', body: { type: 'email.bounced',
    data: { email_id: 'eid-B', to: ['Lead@Ornek.test'], bounce: { type: 'Permanent', message: '550 5.1.1' } } } } }))[0].json;
  const $ = (ad) => { assert.equal(ad, P); return { first: () => ({ json: bounce }) }; };
  const up = d.nodes.find((n) => n.name === 'email_suppressions upsert');
  assert.match(up.parameters.query, /insert into email_suppressions \(email, reason, metadata\)\s+values \(\$1::text, \$2::text, \$3::jsonb\)/);
  const upA = pgArgumanlar(d, up.name, null, { $, $json: { event_id: 1, yeni: true } }).dizi;
  assert.deepEqual([upA[0], upA[1], JSON.parse(upA[2])], ['Lead@Ornek.test', 'hard_bounce', JSON.parse(JSON.stringify(bounce.metadata))]);
  // işaretleme sorgusu: lower(l.email) = lower($1) · provider_message_id = $2 · error = $3 (yan tümceler yapı testinde kilitli)
  const isA = pgArgumanlar(d, 'En son mesajı bounced işaretle', null, { $, $json: { id: 'x' } }).dizi;
  assert.deepEqual([...isA], ['Lead@Ornek.test', 'eid-B', '550 5.1.1'], 'vm bağlamının dizisi: öğeler karşılaştırılır');

  // ── eşleşMEyenler: denetçi yer değişimini GÖRÜR (kırmızı örnekle sınanır; bellekteki kopya, dosya değişmez) ──
  const kopya = (ad, eski, yeni) => {
    const c = JSON.parse(JSON.stringify(d)); const n = c.nodes.find((x) => x.name === ad);
    assert.equal(n.parameters.options.queryReplacement.split(eski).length, 2, `${ad}: '${eski}' bir kez geçmeli`);
    n.parameters.options.queryReplacement = n.parameters.options.queryReplacement.replace(eski, yeni); return c;
  };
  const g1 = pgArgumanlar(kopya(VAULT, '$json.id, $json.ts', '$json.ts, $json.id'), VAULT, 'resend_imza_beklenen', { $json: k1 }).adlar;
  assert.equal(g1.p_id, MB_TS, 'G1 kopyası: p_id zaman damgası olur → yukarıdaki eşitlik kırılır');
  const f4 = pgArgumanlar(kopya(OLAY, '[ $json.svixId,', '[ $json.emailId,'), OLAY, 'resend_olay_yaz', { $json: parse }).adlar;
  assert.equal(f4.p_svix_id, 'eid-EPOSTA-1', 'F4 kopyası: tekrar anahtarı e-posta kimliği olur');
  const g2 = pgArgumanlar(kopya(OLAY, '$json.olayTipi, $json.emailId', '$json.emailId, $json.olayTipi'), OLAY, 'resend_olay_yaz', { $json: parse }).adlar;
  assert.equal(g2.p_tip, 'eid-EPOSTA-1', 'G2 kopyası: tip e-posta kimliği olur');
  assert.throws(() => pgArgumanlar(kopya(OLAY, ', $json.olayZamani ]', ' ]'), OLAY, 'resend_olay_yaz', { $json: parse }), /5 öğe, sorgu \$1\.\.\$6/, 'eksik parametre');
  // Vault modeli: düğümün doğru sırası başlıktaki imzayı verir, G1 sırası vermez (akış taklidi G1'i bu yoldan kırar)
  const vm1 = vaultSir(secretBytes);
  assert.equal(vm1(v.adlar), item.json.headers['svix-signature'].slice(3));
  assert.notEqual(vm1(g1), item.json.headers['svix-signature'].slice(3));
});

test('mail-bounce.json: IF — tekrar deneme ikinci kez yazmaz; bastırma YALNIZ bounced/complained (19 olay tipi, eşleşen + eşleşMEyen)', async () => {
  const d = oku('mail-bounce.json');
  // "Yeni olay mı?": girdisi resend_olay_yaz satırı
  assert.equal(ifHedef(d, 'Yeni olay mı?', { $json: { event_id: 1, yeni: true } }), 'Suppress edilecek mi?');
  for (const yeni of [false, null, undefined, 'true', 1]) {
    assert.equal(ifHedef(d, 'Yeni olay mı?', { $json: { event_id: 1, yeni } }), 'Respond: tekrar', `yeni=${JSON.stringify(yeni)} yazma dalına gitmemeli`);
  }
  // "Suppress edilecek mi?": parse düğümünün GERÇEK çıktısıyla
  const js = dugumKodu('mail-bounce.json', P);
  const TIPLER = ['email.sent', 'email.delivered', 'email.delivery_delayed', 'email.bounced', 'email.complained', 'email.failed',
    'email.suppressed', 'email.opened', 'email.clicked', 'email.scheduled', 'email.received', 'domain.created', 'domain.updated',
    'domain.deleted', 'contact.created', 'contact.updated', 'contact.deleted', 'suppression.added', 'suppression.removed'];
  assert.equal(TIPLER.length, 19, 'Resend panelinde seçili olay sayısı (24 Eyl gece, kullanıcı)');
  for (const t of TIPLER) {
    const parse = (await kodKos(js, { $json: { ok: true, svix_id: 's1', body: { type: t, data: { to: ['lead@ornek.test'], email_id: 'e1', bounce: { type: 'Permanent' } } } } }))[0].json;
    const $ = (ad) => { assert.equal(ad, P); return { first: () => ({ json: parse }) }; };
    const hedef = ifHedef(d, 'Suppress edilecek mi?', { $, $json: { event_id: 1, yeni: true } });
    const bastir = t === 'email.bounced' || t === 'email.complained';
    assert.equal(hedef, bastir ? 'email_suppressions upsert' : 'Respond: kaydedildi', t);
  }
  const alicisiz = (await kodKos(js, { $json: { ok: true, svix_id: 's', body: { type: 'email.bounced', data: { bounce: { type: 'Permanent' } } } } }))[0].json;
  assert.equal(ifHedef(d, 'Suppress edilecek mi?', { $: () => ({ first: () => ({ json: alicisiz }) }) }), 'Respond: kaydedildi', 'alıcısız bounce bastırılmaz');
});

// ── resend-bekci.json — Teslim Bekçisi: 2 saatte bir kontrol + günlük özet ──
function rapor(ek = {}) {
  return {
    simdi: '2026-09-24T06:00:00+00:00', pencere_saat: 24.0, sessiz_esik_dk: 30.0,
    sayilar: { eposta: 3, gonderilen: 3, teslim: 3, bounce: 0, sikayet: 0, basarisiz: 0, bastirildi: 0, gecikmede: 0, bekliyor: 0 },
    sorunlar: [], yeni_sorunlar: [],
    webhook: { durum: 'saglikli', bizim_kayit: 2, resend_gormedi: 0, son_resend_olayi: '2026-09-24T05:10:00+00:00' },
    kanal: { durum: 'saglam', son_ileti_id: 'e-b1', son_ileti_durum: 'teslim', bekci_sorun: 0 },
    geriye_donuk: { okunan: 0, hata: 0, son_olaylar: {} },
    ...ek,
  };
}
const BASTIRILDI = { anahtar: 'e-h1:bastirildi', sinif: 'eposta', tur: 'bastirildi', email_id: 'e-h1', alici: 'hello@recla.app', konu: 'Yeni arama özeti', zaman: '2026-09-23T01:56:46Z',
  detay: { suppressed: { type: 'OnAccountSuppressionList', message: 'on the account-level suppression list' } } };
async function kararKos(mod, r) {
  return (await kodKos(dugumKodu('resend-bekci.json', 'Karar + metin'), { $input: { first: () => ({ json: { mod, rapor: r } }) } }))[0].json;
}

test('resend-bekci.json: yapı — iki zamanlayıcı, tek rapor, yusuf@\'a Resend, iz events\'e', () => {
  const d = oku('resend-bekci.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const cron = d.nodes.filter((n) => n.type === 'n8n-nodes-base.scheduleTrigger').map((n) => n.parameters.rule.interval[0].expression).sort();
  assert.deepEqual(cron, ['0 */2 * * *', '0 6 * * *'], '2 saatte bir (EteCuAzU) + 06:00 UTC = 09:00 TR özet');
  assert.ok(!d.nodes.some((n) => n.type === 'n8n-nodes-base.webhook'), 'dışarıdan tetiklenemez');
  for (const n of d.nodes.filter((x) => x.type === 'n8n-nodes-base.postgres')) {
    assert.match(n.parameters.query, /\$1::/); assert.ok(!/\{\{/.test(n.parameters.query)); assert.equal(n.credentials.postgres.id, 'recla-postgres');
  }
  assert.match(by['Bekçi raporu'].parameters.query, /resend_bekci_raporu\(now\(\), \$2::interval, \$3::interval\)/);
  assert.match(by['Bekçi izi (events)'].parameters.query, /log_event\(null, \$1::text, null, \$2::jsonb, 'cron', \$3::text\)/);
  const http = by['Resend → yusuf@ (bekçi)'];
  assert.equal(http.parameters.url, 'https://api.resend.com/emails');
  assert.equal(http.credentials.httpHeaderAuth.name, 'Recla Resend API');
  assert.equal(http.onError, 'continueRegularOutput', 'gönderim düşerse iz yine yazılır (bekci.uyari_dustu)');
  assert.deepEqual(d.connections['Gönderilecek mi?'].main.map((x) => x.map((c) => c.node)), [['Resend → yusuf@ (bekçi)'], []], 'sorun yoksa sessiz');
  assert.deepEqual(ulasilan(d, 'Cron 2 saatte bir (UTC)').has('Bekçi izi (events)'), true);
  assert.deepEqual(ulasilan(d, 'Cron 06:00 UTC (09:00 TR) özet').has('Bekçi izi (events)'), true);
});

test('resend-bekci.json: Karar — sorun yoksa sessiz, yeni sorunda uyarı, özet her gün, alıcı hello@ DEĞİL (eşleşen + eşleşMEyen)', async () => {
  // ── gönderilmeyenler ──
  assert.equal((await kararKos('kontrol', rapor())).gonder, false, 'sorun yok → e-posta yok (lX9YlG3M: yalnız olay olunca)');
  assert.equal((await kararKos('kontrol', rapor({ sorunlar: [BASTIRILDI], yeni_sorunlar: [] }))).gonder, false, 'eski sorun ikinci kez bildirilmez');
  // ── uyarı ──
  const u = await kararKos('kontrol', rapor({ sorunlar: [BASTIRILDI], yeni_sorunlar: [BASTIRILDI] }));
  assert.equal(u.gonder, true);
  assert.deepEqual([...u.resend_payload.to], ['yusuf@recla.app']);
  assert.ok(!JSON.stringify(u.resend_payload.to).includes('hello@'), 'bozuk ölçülen yol uyarı yolu olamaz');
  assert.equal(u.resend_payload.from, 'Recla Bekçi <bekci@bildirim.recla.app>', '"recla" ekibinin alanı bildirim.recla.app (Onarım 1 · O2); send.recla.app eski hesapta');
  assert.deepEqual(JSON.parse(JSON.stringify(u.resend_payload.tags)), [{ name: 'kaynak', value: 'bekci' }], 'döngü kesici etiket');
  assert.equal(u.resend_payload.subject, 'Recla bekçi: 1 yeni teslim sorunu');
  assert.ok(u.resend_payload.text.includes('[bastırıldı: Resend bu adrese göndermiyor] · hello@recla.app · "Yeni arama özeti" · 23 Eyl 04:56 · OnAccountSuppressionList'), u.resend_payload.text);
  assert.equal(u.iz_tipi, 'bekci.uyari'); assert.equal(u.iz_severity, 'warn');
  assert.deepEqual([...u.iz.anahtarlar], ['e-h1:bastirildi'], 'bildirilen anahtar kaydedilir → bir daha bildirilmez');
  // webhook kırık konu satırında
  const wk = { anahtar: 'webhook:kirik', sinif: 'webhook', tur: 'webhook_kirik', zaman: '2026-09-24T06:00:00Z', detay: { bizim_kayit: 2, resend_gormedi: 2 } };
  const w = await kararKos('kontrol', rapor({ sorunlar: [wk], yeni_sorunlar: [wk], webhook: { durum: 'kirik', bizim_kayit: 2, resend_gormedi: 2, son_resend_olayi: null } }));
  assert.equal(w.resend_payload.subject, 'Recla bekçi: 1 yeni teslim sorunu · webhook kırık');
  assert.ok(w.resend_payload.text.includes('Webhook: KIRIK (bizim kaydımız 2, olayı gelmeyen 2) · son Resend olayı: hiç'));
  // kanal kırık → critical
  assert.equal((await kararKos('kontrol', rapor({ yeni_sorunlar: [BASTIRILDI], kanal: { durum: 'kirik' } }))).iz_severity, 'critical');
  // ── özet: sorunsuz günde de gider (bekçinin yaşadığı görünür) ──
  const o = await kararKos('ozet', rapor());
  assert.equal(o.gonder, true); assert.equal(o.iz_tipi, 'bekci.ozet'); assert.equal(o.iz_severity, 'info');
  assert.equal(o.resend_payload.subject, 'Recla teslim özeti · 3 gönderildi · 3 teslim · 0 sorun');
  assert.ok(o.resend_payload.text.includes('Sorunlar (0):\n  yok'));
  assert.ok(o.resend_payload.text.includes('Bekçi kanalı (yusuf@recla.app): son iletisi teslim edildi'));
  assert.ok(!o.resend_payload.text.includes('Geriye dönük'), 'okuma yoksa satır yok');
  const og = await kararKos('ozet', rapor({ geriye_donuk: { okunan: 10, hata: 0, son_olaylar: { suppressed: 7, delivered: 3 } } }));
  assert.ok(og.resend_payload.text.includes('Geriye dönük okuma (22-23 Eyl bildirimleri): okunan 10 · okunamayan 0'));
  // rapor metin olarak gelirse de okunur; 25 sorun → 20 satır + "5 tane daha"
  const cok = Array.from({ length: 25 }, (_, i) => ({ ...BASTIRILDI, anahtar: `e${i}:bastirildi`, email_id: `e${i}` }));
  const c = await kararKos('kontrol', JSON.stringify(rapor({ sorunlar: cok, yeni_sorunlar: cok })));
  assert.equal(c.iz.anahtarlar.length, 25, 'listede görünmeyenler de bildirilmiş sayılır ("… daha" satırıyla)');
  assert.ok(c.resend_payload.text.includes('… ve 5 tane daha'));
});

test('resend-bekci.json: IF "Gönderilecek mi?" — sorun yoksa dal boş (sessiz), yeni sorunda ve sabah özetinde Resend (eşleşen + eşleşMEyen)', async () => {
  const d = oku('resend-bekci.json');
  const hedef = async (mod, r) => ifHedef(d, 'Gönderilecek mi?', { $json: await kararKos(mod, r) });
  assert.equal(await hedef('kontrol', rapor()), null, 'sorun yok → hiçbir düğüm çalışmaz');
  assert.equal(await hedef('kontrol', rapor({ sorunlar: [BASTIRILDI], yeni_sorunlar: [] })), null, 'eski sorun → sessiz');
  assert.equal(await hedef('kontrol', rapor({ sorunlar: [BASTIRILDI], yeni_sorunlar: [BASTIRILDI] })), 'Resend → yusuf@ (bekçi)');
  assert.equal(await hedef('ozet', rapor()), 'Resend → yusuf@ (bekçi)', 'özet sorunsuz günde de gider');
});

test('resend-bekci.json: Gönderim sonucu — id döndüyse iz, dönmediyse uyari_dustu (critical)', async () => {
  const js = dugumKodu('resend-bekci.json', 'Gönderim sonucu');
  const karar = await kararKos('kontrol', rapor({ yeni_sorunlar: [BASTIRILDI] }));
  const kos = async (yanit) => (await kodKos(js, { $input: { first: () => ({ json: yanit }) }, $: (ad) => { assert.equal(ad, 'Karar + metin'); return { first: () => ({ json: karar }) }; } }))[0].json;
  const ok = await kos({ id: '0a1b-resend' });
  assert.equal(ok.tur, 'bekci.uyari'); assert.equal(ok.payload.resend_id, '0a1b-resend'); assert.equal(ok.severity, 'warn');
  assert.deepEqual([...ok.payload.anahtarlar], ['e-h1:bastirildi']);
  const d1 = await kos({ statusCode: 403, name: 'validation_error', message: 'The send.recla.app domain is not verified' });
  assert.equal(d1.tur, 'bekci.uyari_dustu'); assert.equal(d1.severity, 'critical'); assert.equal(d1.payload.resend_id, null);
  assert.equal(d1.payload.hata, 'The send.recla.app domain is not verified');
  assert.equal((await kos({ error: 'ETIMEDOUT' })).payload.hata, 'ETIMEDOUT');
  assert.equal((await kos({})).payload.hata, 'resend_yanitsiz');
  assert.equal((await kos({ id: '' })).tur, 'bekci.uyari_dustu', 'boş id başarı sayılmaz');
});

// ── resend-geriye-donuk.json — 22-23 Eyl 10 bildirimin tek seferlik okuması ──
test('resend-geriye-donuk.json: liste ölçümle aynı, sonuç satırları sıra eşlemesiyle (eşleşen + eşleşMEyen)', async () => {
  const d = oku('resend-geriye-donuk.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const liste = (await kodKos(by['Kimlik listesi (23 Eyl ölçümü)'].parameters.jsCode, {}))[0].json;
  const ids = liste.liste.split(',');
  assert.equal(ids.length, 10); assert.equal(new Set(ids).size, 10);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.ok(ids.includes('01a0cbfa-cde5-73dc-b2d8-741a8b83a74e') && ids.includes('01a0c915-68ca-74ab-875a-4124d533db9c'));
  assert.equal(by['Resend: e-posta durumu (GET)'].parameters.method, 'GET');
  assert.equal(by['Resend: e-posta durumu (GET)'].credentials.httpHeaderAuth.id, 'recla-resend-okuma', 'gönderim anahtarı değil (401 ölçüldü)');
  assert.equal(by['Resend: e-posta durumu (GET)'].parameters.options.batching.batch.batchSize, 1, 'Resend hız sınırı');
  assert.match(by['Okunmamış kimlikler'].parameters.query, /string_to_array\(\$1::text, ','\)/);
  const js = by['Sonuç satırları'].parameters.jsCode;
  const giris = [{ json: { email_id: 'a', deneme: 'd1' } }, { json: { email_id: 'b', deneme: 'd1' } }, { json: { email_id: 'c', deneme: 'd1' } }];
  const cikis = [
    { json: { object: 'email', id: 'a', to: ['hello@recla.app'], subject: 'S', created_at: '2026-09-23 01:56:46+00', last_event: 'suppressed' } },
    { json: { statusCode: 401, name: 'restricted_api_key', message: 'This API key is restricted to only send emails' } },
    { json: { object: 'email', id: 'c', to: ['hello@recla.app'], last_event: 'delivered' } },
  ];
  const r = (await kodKos(js, { $input: { all: () => cikis }, $: (ad) => { assert.equal(ad, 'Okunmamış kimlikler'); return { all: () => giris }; } })).map((x) => x.json);
  assert.equal(r[0].payload.email_id, 'a'); assert.equal(r[0].payload.last_event, 'suppressed'); assert.equal(r[0].severity, 'error'); assert.equal(r[0].payload.hata, null);
  assert.equal(r[1].payload.email_id, 'b', 'hata satırı da doğru kimliğe yazılır'); assert.equal(r[1].payload.hata, 'restricted_api_key');
  assert.equal(r[1].payload.http, 401); assert.equal(r[1].payload.last_event, null); assert.equal(r[1].severity, 'warn');
  assert.equal(r[2].payload.last_event, 'delivered'); assert.equal(r[2].severity, 'info'); assert.equal(r[2].payload.deneme, 'd1');
  // 0 satırlı sorgu {success:true} verirse: kimliksiz girdi satır YAZMAZ (sahte "okundu" yok)
  const bos = await kodKos(js, { $input: { all: () => [{ json: { statusCode: 404, name: 'not_found' } }] }, $: () => ({ all: () => [{ json: { success: true } }] }) });
  assert.equal(bos.length, 0);
});

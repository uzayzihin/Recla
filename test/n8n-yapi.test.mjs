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
// Emekli akışlar (n8n-workflows/_eski/): canlıya import edilmez, ama bütünlük ve sır taramasından çıkmaz
const ESKI_DIR = path.join(DIR, '_eski');
const eskiler = (fs.existsSync(ESKI_DIR) ? fs.readdirSync(ESKI_DIR) : []).filter((f) => f.endsWith('.json')).sort().map((f) => `_eski/${f}`);

// Bilinen, henüz düzeltilmemiş eski kusurlar (dosya adı → sebep). Şu an BOŞ: her dosya tam sert denetlenir.
// `todo` = kırmızı ama beklenen; düzeltilince buradan silinir, test kendiliğinden sertleşir.
const BILINEN_KUSUR = {};

for (const f of [...dosyalar, ...eskiler]) {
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
  for (const f of [...dosyalar, ...eskiler]) {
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

// 13 Eki (S3 huni onarımı): depo, canlıdaki E6 sürümüne geçti (plan-anlik/20261012-E6 §5/§8, canlıda imza doğrulandı):
// paylaşılan anahtar ($env CAL_WEBHOOK_SECRET, canlıda $env kapalı → her çağrı reddediliyordu) yerine Cal.com'un kendi
// X-Cal-Signature-256 imzası; sır n8n credential'ında (Crypto düğümü), Kapı sabit zamanlı karşılaştırır.
test('cal-booking.json: Cal.com imza kapısı (credential HMAC), tek Postgres, Respond ile biter', () => {
  const d = oku('cal-booking.json');
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'cal-booking');
  const imza = d.nodes.find((n) => n.type === 'n8n-nodes-base.crypto');
  assert.equal(imza.parameters.action, 'hmac'); assert.equal(imza.parameters.type, 'SHA256');
  assert.ok(imza.credentials && imza.credentials.crypto, 'sır credential\'da');
  assert.equal(d.connections[wh.name].main[0][0].node, imza.name, 'webhook → imza');
  const kapi = d.nodes.find((n) => n.name.startsWith('Kapı'));
  assert.equal(d.connections[imza.name].main[0][0].node, kapi.name, 'imza → kapı');
  assert.ok(kapi.parameters.jsCode.includes("h['x-cal-signature-256']"));
  assert.ok(kapi.parameters.jsCode.includes("red('signature_not_computed', 500)"));
  assert.ok(kapi.parameters.jsCode.includes('fark |='), 'sabit zamanlı karşılaştırma');
  assert.ok(!/\$env\./.test(kapi.parameters.jsCode), '$env okuması yok');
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
// ── IF v1 boolean koşulu: value1 / value2 DÜZ METİN olamaz (boolean ya da tek ={{ }} ifadesi) ──
// Neden (25 Eyl canlı arıza): IF v1 boolean koşulu değerleri TÜR dahil karşılaştırır (yukarıdaki IF_ISLEM: a === b).
// value2 "true" (metin) yazılınca `true === "true"` hiç tutmaz, IF her girdide yanlış dala gider. Canlı yürütme 657
// (ig-inbound, 25 Eyl 10:02): verify_ok = true iken "Token dogru mu?" yanlış dala gitti, Meta webhook doğrulaması
// düştü. Aynı yazım 7 koşuldaydı; ig/wa-inbound "Ret beyani var mi?" de aralarında: ret beyanı hiç yakalanmıyordu.
// Kilit tablosu (n8n-kilit-tablosu.mjs) bu değeri AYNEN kilitlemişti: tablo "şu an ne yazıyor"u tutar, "doğru mu"yu
// değil. 90-KOD-DENETIMI.md O-1 aynı 7 yeri [HIPOTEZ] olarak yazmıştı.
// Kural: boolean koşulda değer ya boolean ya tek bir ={{ … }} ifadesidir (ifadenin türü korunur); başka her metin
// n8n'de metin kalır ve boolean'a hiç eşit olmaz. Kapsam: dizin + _eski/ (dosyanın bütünlük ve sır taramasıyla aynı
// politika: emekli akış yeniden canlıya alınırsa kusuru taşımasın; _eski'deki 2 koşul zaten boolean). IF v2
// (conditions.conditions) bu kuralın dışında; 25 Eyl'de dizinde v1 dışı IF düğümü 0.
function ifMetinKusurlari(akislar) {
  const kusurlar = [];
  let sayi = 0;
  for (const [f, d] of akislar) {
    for (const n of d.nodes.filter((x) => x.type === 'n8n-nodes-base.if' && x.typeVersion === 1)) {
      (n.parameters.conditions?.boolean || []).forEach((k, i) => {
        sayi++;
        for (const alan of ['value1', 'value2']) {
          if (!(alan in k)) continue; // alan yoksa n8n varsayılanı false (boolean)
          const v = k[alan];
          if (typeof v === 'boolean' || (typeof v === 'string' && /^=\{\{[\s\S]*\}\}$/.test(v))) continue;
          kusurlar.push(`${f} :: ${n.name} · boolean[${i}].${alan} = ${JSON.stringify(v)}`);
        }
      });
    }
  }
  return { kusurlar, sayi };
}
test('IF v1 boolean koşulu: value1/value2 düz metin olamaz ("true"/"false" dahil); yalnız boolean ya da tek ={{ }} ifadesi', () => {
  // Denetçinin kendisi kırmızı örnekle: metin "true" ve "false" yakalanır, boolean ve ifade geçer
  const sahte = { nodes: [{ type: 'n8n-nodes-base.if', typeVersion: 1, name: 'sahte', parameters: { conditions: { boolean: [
    { value1: '={{ $json.ok }}', value2: 'true' }, { value1: 'false', value2: true }, { value1: '={{ $json.ok }}', value2: false }] } } }] };
  assert.deepEqual(ifMetinKusurlari([['sahte.json', sahte]]),
    { kusurlar: ['sahte.json :: sahte · boolean[0].value2 = "true"', 'sahte.json :: sahte · boolean[1].value1 = "false"'], sayi: 3 });
  const { kusurlar, sayi } = ifMetinKusurlari([...dosyalar, ...eskiler].map((f) => [f, oku(f)]));
  assert.deepEqual(kusurlar, [], `\n  ${kusurlar.join('\n  ')}\n`);
  assert.ok(sayi >= 28, `taranan boolean koşul ${sayi}: kapı boş geçmemeli`); // 25 Eyl: 28 (dizin 26 + _eski 2)
});
// Aynı 7 koşulun DAVRANIŞI, IF v1 taklidiyle: true girdi 0. dala, false girdi 1. dala. Düzeltmeden önce true girdi de
// 1. dala gidiyordu; "Token dogru mu?" için bu, canlı yürütme 657'nin aynısıdır.
test('düzeltilen 7 IF: true girdi true dalına, false girdi false dalına (yürütme 657 taklidi)', () => {
  const ret = (v) => ({ $: (ad) => { assert.equal(ad, 'Ret (opt-out) tespiti'); return { item: { json: { is_optout: v } } }; } });
  const lead = (v) => ({ $json: { lead_id: v ? 'lead-1' : null } });
  const VAKA = [
    ['ig-inbound.json', 'Token dogru mu?', (v) => ({ $json: { verify_ok: v } }), 'Respond: hub.challenge', 'Respond: dogrulama basarisiz'],
    ['ig-inbound.json', 'Ret beyani var mi?', ret, 'Bastir + lead reddedildi', 'Lead bulundu mu?'],
    ['ig-inbound.json', 'Lead bulundu mu?', lead, 'messages.in insert', 'Respond: no match (Meta 200)'],
    ['ig-outbound.json', 'Kapi acik mi?', (v) => ({ $json: { gate_ok: v } }), 'Meta Graph API send', 'messages.status = suppressed/blocked'],
    ['wa-inbound.json', 'Ret beyani var mi?', ret, 'Bastir + lead reddedildi', 'Lead bulundu mu?'],
    ['wa-inbound.json', 'Lead bulundu mu?', lead, 'messages.in insert', 'Respond: no match'],
    ['wa-outbound.json', 'Kapi acik mi?', (v) => ({ $json: { gate_ok: v } }), "Baileys worker'a forward", 'messages.status = suppressed/blocked'],
  ];
  for (const [f, ad, ctx, dogru, yanlis] of VAKA) {
    const d = oku(f);
    assert.equal(ifHedef(d, ad, ctx(true)), dogru, `${f} :: ${ad}: true girdi`);
    assert.equal(ifHedef(d, ad, ctx(false)), yanlis, `${f} :: ${ad}: false girdi`);
  }
});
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

// ── Kopuk webhook akışlarının depo onarımı: lead-search · wa-command-panel · ig-inbound ──
// Kaynak: $/Bilinc/recla/kararlar-24eyl/RECLA-POSTGRES-KOPUK.md §4 E (24 Eyl 21:5x ölçümü). Canlıdaki eski sürümler
// webhook'u kimliksiz bırakıp istek alanını SQL'e metin olarak gömüyordu ('{{ $json.from_wa }}', '{{ $json.body.owner_id }}');
// credential kopuk olduğu için açık kapalıydı, depo sürümü import edilince açılacaktı.
// Standart teshis-formu testindeki (yukarıda): webhook Header Auth + credential adı · Kapı'da ikinci hat (başlık boşsa 401) ·
// Postgres $1::tip + queryReplacement · sorguda {{ }} yok. ig-inbound'da Meta özel başlık gönderemez → kimlik
// X-Hub-Signature-256 imzasıdır; sır Supabase Vault'ta, beklenen imzayı 0079 hesaplar ($env bu n8n'de kapalı).
// Ders: KAPSAMIYOR (ham ai-automation'da "sql injection" 0 dosya; webhook kimliği öğreten cümle yok) → [TÜRETİLDİ].
// Denetçiler kusurları LİSTE olarak döner (ilk farkta durmaz): gerçek dosyada [] beklenir, kırmızı örneklerde dolu.
// wa-command-panel emekli (n8n-workflows/_eski/, 24 Eyl; $/Bilinc/recla/kararlar-24eyl/WA-PANEL-KARAR.md). Kimlik
// denetçisi arşiv kopyasında da koşar: biri onu yeniden import ederse kimliksiz sürüm geri gelmesin.
const WA_PANEL = '_eski/wa-command-panel.json';
const KIMLIKLI = {
  'lead-search.json': { webhook: 'Webhook (POST /lead-search)', kapi: 'Kapı: kimlik başlığı + alanlar', baslik: 'x-recla-lead-search-key',
    credential: { id: 'recla-lead-search-header-auth', name: 'Recla Lead-Search Webhook Header Auth' } },
  [WA_PANEL]: { webhook: "Webhook POST /wa-command (Baileys'ten)", kapi: 'Kapı: kimlik başlığı + gönderen', baslik: 'x-recla-wa-command-key',
    credential: { id: 'recla-wa-command-header-auth', name: 'Recla WA-Command Webhook Header Auth' } },
};
const IG_POST = 'Webhook POST /ig-inbound';
const IG_GET = 'Webhook GET /ig-inbound (hub.challenge)';
const IG_K1 = 'Kapı 1: imza başlığı + ham gövde';
const IG_K2 = 'Kapı 2: imza doğrula';
const IG_VAULT = 'İmza sırrı: Vault (beklenen imza)';
const IG_DOG = 'Meta doğrulama: Vault (fail-closed)';
const IG_PARSE = 'Meta webhook parse';

const dallar = (d, ad) => (d.connections[ad]?.main || []).map((x) => (x || []).map((c) => c.node));
// kapiIf'in true dalını (çıkış 0) izlemeden ulaşılan düğümler = kapı geçilmeden çalışabilecek her şey
function kapiOncesi(d, baslangic, kapiIf) {
  const gor = new Set(); const kuyruk = [baslangic];
  while (kuyruk.length) {
    const k = kuyruk.pop(); if (gor.has(k)) continue; gor.add(k);
    (d.connections[k]?.main || []).forEach((dal, i) => { if (!(k === kapiIf && i === 0)) for (const c of dal || []) kuyruk.push(c.node); });
  }
  return gor;
}
function pgKusurlari(f, d) {
  const k = [];
  for (const n of d.nodes.filter((x) => x.type === 'n8n-nodes-base.postgres')) {
    if (n.credentials?.postgres?.id !== 'recla-postgres') k.push(`${f} · ${n.name}: Postgres credential '${n.credentials?.postgres?.id}' (depo yer tutucusu recla-postgres)`);
    if (n.parameters.operation !== 'executeQuery') continue; // upsert: n8n sütunları kendisi bağlar
    const q = n.parameters.query || '';
    if (/\{\{/.test(q)) k.push(`${f} · ${n.name}: sorguda {{ }} ifadesi — istek alanı SQL'e metin olarak gömülü`);
    if (!/\$1::[a-z]/i.test(q)) k.push(`${f} · ${n.name}: bağlı parametre ($1::tip) yok`);
    const qr = n.parameters.options?.queryReplacement;
    if (typeof qr !== 'string' || !/^=\{\{\s*\[[\s\S]*\]\s*\}\}$/.test(qr)) k.push(`${f} · ${n.name}: queryReplacement ={{ [ … ] }} dizisi değil`);
  }
  return k;
}
function kimlikKusurlari(f, d, b = KIMLIKLI[f]) {
  const k = [];
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const wh = by[b.webhook];
  if (!wh) return [`${f}: '${b.webhook}' yok`];
  if (wh.parameters.authentication !== 'headerAuth') k.push(`${f}: webhook authentication '${wh.parameters.authentication}' (headerAuth bekleniyor)`);
  const cr = wh.credentials?.httpHeaderAuth;
  if (!cr || cr.id !== b.credential.id || cr.name !== b.credential.name) k.push(`${f}: webhook Header Auth credential ${JSON.stringify(cr)} (beklenen ${JSON.stringify(b.credential)})`);
  const kapi = by[b.kapi];
  if (!kapi) k.push(`${f}: '${b.kapi}' yok`);
  else {
    const js = kapi.parameters.jsCode;
    if (js.includes('$env')) k.push(`${f}: Kapı $env okuyor (bu n8n'de kapalı)`);
    if (!js.includes(`headers['${b.baslik}']`)) k.push(`${f}: Kapı '${b.baslik}' başlığına bakmıyor`);
    if (!js.includes("red('unauthorized', 401)")) k.push(`${f}: ikinci hat yok (başlık boşsa 401)`);
  }
  if (JSON.stringify(dallar(d, b.webhook)) !== JSON.stringify([[b.kapi]])) k.push(`${f}: webhook → ${JSON.stringify(dallar(d, b.webhook))} (yalnız Kapı bekleniyor)`);
  if (JSON.stringify(dallar(d, b.kapi)) !== JSON.stringify([['Geçerli mi?']])) k.push(`${f}: Kapı → ${JSON.stringify(dallar(d, b.kapi))} (Geçerli mi? bekleniyor)`);
  const g = dallar(d, 'Geçerli mi?');
  if (g.length !== 2 || JSON.stringify(g[1]) !== JSON.stringify(['Respond: reddedildi']) || g[0].length !== 1 || g[0][0] === 'Respond: reddedildi') k.push(`${f}: Geçerli mi? dalları ${JSON.stringify(g)}`);
  const once = [...kapiOncesi(d, b.webhook, 'Geçerli mi?')].sort();
  const izinli = [b.webhook, b.kapi, 'Geçerli mi?', 'Respond: reddedildi'].sort();
  if (JSON.stringify(once) !== JSON.stringify(izinli)) k.push(`${f}: Kapı geçilmeden ulaşılan düğümler ${JSON.stringify(once)}`);
  const kalan = JSON.stringify(d.nodes.filter((n) => n.name !== b.kapi));
  if (kalan.includes(`$('${b.webhook}')`) || kalan.includes(`$(\\"${b.webhook}\\")`)) k.push(`${f}: Kapı'dan sonra webhook gövdesi yeniden okunuyor (doğrulanmamış alan)`);
  if (by['Respond: reddedildi']?.parameters.responseCode !== '={{ $json.code || 401 }}') k.push(`${f}: Respond: reddedildi Kapı'nın kodunu dönmüyor`);
  return k.concat(pgKusurlari(f, d));
}
function igKusurlari(d) {
  const f = 'ig-inbound.json';
  const k = [];
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const post = by[IG_POST];
  if (post.parameters.options?.rawBody !== true) k.push(`${f}: POST webhook Raw Body kapalı (imza HAM gövde ister)`);
  if ((post.parameters.authentication || 'none') !== 'none') k.push(`${f}: POST webhook '${post.parameters.authentication}' — Meta özel başlık gönderemez, her DM reddedilir`);
  const ZINCIR = [[IG_POST, [[IG_K1]]], [IG_K1, [['İmza başlığı var mı?']]], ['İmza başlığı var mı?', [[IG_VAULT], ['Respond: reddedildi']]],
    [IG_VAULT, [[IG_K2]]], [IG_K2, [['İmza geçerli mi?']]], ['İmza geçerli mi?', [[IG_PARSE], ['Respond: reddedildi']]],
    [IG_GET, [[IG_DOG]]], [IG_DOG, [['Token dogru mu?']]]];
  for (const [ad, bek] of ZINCIR) if (JSON.stringify(dallar(d, ad)) !== JSON.stringify(bek)) k.push(`${f}: ${ad} → ${JSON.stringify(dallar(d, ad))} (beklenen ${JSON.stringify(bek)})`);
  const once = [...kapiOncesi(d, IG_POST, 'İmza geçerli mi?')];
  const pgOnce = once.filter((a) => by[a]?.type === 'n8n-nodes-base.postgres');
  if (JSON.stringify(pgOnce) !== JSON.stringify([IG_VAULT])) k.push(`${f}: imza geçilmeden koşan Postgres düğümleri ${JSON.stringify(pgOnce)} (yalnız Vault okuması izinli)`);
  if (once.some((a) => a === 'İmza başlığı var mı?') && kapiOncesi(d, IG_POST, 'İmza başlığı var mı?').has(IG_VAULT)) k.push(`${f}: başlıksız istek Vault düğümüne (DB) varıyor`);
  const k1 = by[IG_K1]?.parameters.jsCode || ''; const k2 = by[IG_K2]?.parameters.jsCode || '';
  if (!k1.includes("headers['x-hub-signature-256']")) k.push(`${f}: Kapı 1 X-Hub-Signature-256 başlığına bakmıyor`);
  if (!k2.includes("red('secret_not_configured', 500)")) k.push(`${f}: Kapı 2 Vault boşken kapalı arıza (500) vermiyor`);
  if (!k2.includes("red('invalid_signature', 401)")) k.push(`${f}: Kapı 2 yanlış imzayı 401 ile reddetmiyor`);
  if (!/^select meta_imza_beklenen\(\$1::text\) as beklenen;$/.test(by[IG_VAULT]?.parameters.query || '')) k.push(`${f}: Vault düğümü 0079 meta_imza_beklenen($1::text) çağırmıyor`);
  if (!/^select \(\$1::text = 'subscribe' and meta_webhook_jetonu_dogru\(\$2::text\)\) as verify_ok;$/.test(by[IG_DOG]?.parameters.query || '')) k.push(`${f}: GET doğrulaması 0079 meta_webhook_jetonu_dogru'ya bakmıyor`);
  const yorumsuz = (n) => JSON.stringify(n.type === 'n8n-nodes-base.code'
    ? n.parameters.jsCode.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n') : n.parameters);
  if (d.nodes.some((n) => yorumsuz(n).includes('$env'))) k.push(`${f}: bir düğüm $env okuyor (bu n8n'de kapalı)`);
  if (by['Respond: reddedildi']?.parameters.responseCode !== '={{ $json.code || 401 }}') k.push(`${f}: Respond: reddedildi Kapı'nın kodunu dönmüyor`);
  return k.concat(pgKusurlari(f, d));
}

test('lead-search · wa-command-panel · ig-inbound: kimlik + bağlı parametre (teşhis-formu standardı) — kusur listesi boş', () => {
  // üç akışın kusurları tek listede: kırmızıda hangi akışın hangi düğümü, bir kerede
  assert.deepEqual([...Object.keys(KIMLIKLI).flatMap((f) => kimlikKusurlari(f, oku(f))), ...igKusurlari(oku('ig-inbound.json'))], []);
  // wa-inbound zaten standartta (Header Auth + $1); credential'ı yer tutucu, canlıda YOK → README
  const wa = oku('wa-inbound.json').nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wa.parameters.authentication, 'headerAuth');
  assert.equal(wa.credentials.httpHeaderAuth.id, 'recla-n8n-webhook-auth');
  assert.ok(fs.readFileSync(path.join(DIR, 'README.md'), 'utf8').includes('`recla-n8n-webhook-auth`'), 'README yer tutucunun canlıda olmadığını yazar');
  // Her akış kendi credential'ı (paylaşılan sır bir akıştan sızınca ötekini açmasın): teşhis · send-mail · wa-inbound ile çakışmaz
  const kimlikler = ['teshis-formu.json', 'wa-inbound.json', ...Object.keys(KIMLIKLI)]
    .map((f) => oku(f).nodes.find((n) => n.type === 'n8n-nodes-base.webhook').credentials.httpHeaderAuth.id);
  assert.equal(new Set(kimlikler).size, kimlikler.length, JSON.stringify(kimlikler));
  // sticky: canlı durumu ve credential adını yazar
  for (const [f, b] of Object.entries(KIMLIKLI)) {
    const st = oku(f).nodes.find((n) => n.type === 'n8n-nodes-base.stickyNote');
    assert.ok(st && st.parameters.content.includes(b.credential.name) && st.parameters.content.includes(b.baslik), `${f}: sticky credential + başlık`);
    assert.ok(st.parameters.content.includes('canlıya ALINMADI'), `${f}: sticky canlı durumu`);
  }
});

// Kırmızı örnek: canlıdaki eski hâller ve kapıyı delen değişiklikler denetçiye verilir; HER BİRİ görülmeli.
// Neden: denetçi yeşil diyorsa ya kusur yoktur ya denetçi kördür — ikincisini bu liste eler.
test('kimlik + parametre denetçisi kırmızı örnekle: gömülü {{ $json }} · kimliksiz webhook · Kapı atlama · imzasız IG yakalanır', () => {
  const kopya = (f) => JSON.parse(JSON.stringify(oku(f)));
  const n = (d, ad) => d.nodes.find((x) => x.name === ad);
  const ORNEK = {
    // canlıdaki sürümün birebir SQL'i (RECLA-POSTGRES-KOPUK.md §2: depo = canlı, fark yok)
    'lead-search: eski gömülü owner_id': ['lead-search.json', (d) => { const x = n(d, 'Owner + meta.api_keys oku'); x.parameters = { operation: 'executeQuery', query: "SELECT id, meta FROM owners WHERE id = '{{ $json.body.owner_id }}'::uuid" }; }, /sorguda \{\{ \}\}.*gömülü/],
    'lead-search: $1 yerinde ama {{ $json }} de eklendi': ['lead-search.json', (d) => { n(d, 'Owner + meta.api_keys oku').parameters.query += " OR id = '{{ $json.body.owner_id }}'::uuid"; }, /sorguda \{\{ \}\}/],
    'wa-command: eski gömülü from_wa': [WA_PANEL, (d) => { const x = n(d, 'Owner match (from_wa)'); x.parameters = { operation: 'executeQuery', query: "SELECT id, business_name, meta, plan FROM owners WHERE replace(wa_phone, '+', '') = '{{ $json.from_wa }}' LIMIT 1" }; }, /Owner match.*(gömülü|\$1::tip)/],
    'wa-command: eski INTERVAL sql-parçası': [WA_PANEL, (d) => { n(d, 'Top 10 lead').parameters.query = "SELECT business_name, score, status, district FROM leads WHERE owner_id = $1::uuid {{ $('Slash komut parse').item.json.args === 'bugün' ? \"AND created_at > NOW() - INTERVAL '1 day'\" : '' }} ORDER BY score DESC LIMIT 10"; }, /Top 10 lead: sorguda \{\{/],
    'wa-command: queryReplacement silindi': [WA_PANEL, (d) => { delete n(d, 'Pending batch sayısı').parameters.options; }, /Pending batch sayısı: queryReplacement/],
    'lead-search: webhook kimliksiz (canlıdaki hâl)': ['lead-search.json', (d) => { const w = n(d, 'Webhook (POST /lead-search)'); delete w.parameters.authentication; delete w.credentials; }, /authentication 'undefined'/],
    'wa-command: başka akışın credential\'ı (teşhis)': [WA_PANEL, (d) => { n(d, "Webhook POST /wa-command (Baileys'ten)").credentials.httpHeaderAuth = { id: 'recla-teshis-header-auth', name: 'Recla Teşhis Webhook Header Auth' }; }, /credential/],
    'lead-search: webhook Kapı\'yı atlayıp DB\'ye': ['lead-search.json', (d) => { d.connections['Webhook (POST /lead-search)'].main[0].push({ node: 'Owner + meta.api_keys oku', type: 'main', index: 0 }); }, /Kapı geçilmeden ulaşılan/],
    'wa-command: Geçerli mi? yanlış dalı da devam ediyor': [WA_PANEL, (d) => { d.connections['Geçerli mi?'].main[1] = [{ node: 'Payload parse', type: 'main', index: 0 }]; }, /Geçerli mi\? dalları/],
    'lead-search: ikinci hat silindi': ['lead-search.json', (d) => { const x = n(d, 'Kapı: kimlik başlığı + alanlar'); x.parameters.jsCode = x.parameters.jsCode.replace("return red('unauthorized', 401);", ''); }, /ikinci hat yok/],
    'lead-search: Google gövdesi yine webhook\'tan': ['lead-search.json', (d) => { const x = n(d, 'Google Places API (kullanıcı key)'); x.parameters.jsonBody = x.parameters.jsonBody.replaceAll("$('Kapı: kimlik başlığı + alanlar').item.json.body", "$('Webhook (POST /lead-search)').item.json.body"); }, /webhook gövdesi yeniden okunuyor/],
    'ig: Vault sorgusunda gömülü gövde': ['ig-inbound.json', (d) => { n(d, IG_VAULT).parameters.query = "select meta_imza_beklenen('{{ $json.govde_b64 }}') as beklenen;"; }, /(gömülü|meta_imza_beklenen)/],
    'ig: Raw Body kapalı': ['ig-inbound.json', (d) => { n(d, IG_POST).parameters.options = {}; }, /Raw Body kapalı/],
    'ig: imza kapısı atlandı (eski akış)': ['ig-inbound.json', (d) => { d.connections[IG_POST].main = [[{ node: IG_PARSE, type: 'main', index: 0 }]]; }, /imza geçilmeden koşan Postgres/],
    'ig: başlıksız istek Vault\'a (IF ters)': ['ig-inbound.json', (d) => { d.connections['İmza başlığı var mı?'].main.reverse(); }, /İmza başlığı var mı\? →/],
    'ig: GET yine $env': ['ig-inbound.json', (d) => { n(d, 'Respond: dogrulama basarisiz').parameters.responseBody = '={{ $env.META_WEBHOOK_VERIFY_TOKEN }}'; }, /\$env/],
    'ig: Vault boşken kabul': ['ig-inbound.json', (d) => { const x = n(d, IG_K2); x.parameters.jsCode = x.parameters.jsCode.replace("if (!beklenen) return red('secret_not_configured', 500);", ''); }, /kapalı arıza/],
    'ig: POST\'a Header Auth (Meta gönderemez)': ['ig-inbound.json', (d) => { n(d, IG_POST).parameters.authentication = 'headerAuth'; }, /Meta özel başlık gönderemez/],
    'ig: eski türsüz $1': ['ig-inbound.json', (d) => { const x = n(d, 'Ret (opt-out) tespiti'); x.parameters.query = x.parameters.query.replaceAll('$1::text', '$1'); }, /Ret \(opt-out\) tespiti: bağlı parametre/],
  };
  for (const [ad, [f, boz, desen]] of Object.entries(ORNEK)) {
    const d = kopya(f); boz(d);
    const kusur = f === 'ig-inbound.json' ? igKusurlari(d) : kimlikKusurlari(f, d);
    assert.ok(kusur.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${kusur.join('\n  ')}`);
  }
});

const UUID = '6f1c2a4e-9b3d-4c21-8f00-1a2b3c4d5e6f';
test('lead-search.json: Kapı — başlık, owner_id, segment, ülke, limit (eşleşen + eşleşMEyen) · IF · bağlı parametre · Google gövdesi · cevapta lead yok', async () => {
  const d = oku('lead-search.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const K = KIMLIKLI['lead-search.json'];
  const kapi = async (headers, body) => (await kodKos(by[K.kapi].parameters.jsCode, { $json: { headers, body } }))[0].json;
  const H = { [K.baslik]: 'gizli' };
  // ── eşleşMEyenler: DB'ye inmez, Respond: reddedildi doğru kodla ──
  const RED = {
    'başlık yok': [{}, { owner_id: UUID, segment: 'klima' }, 'unauthorized', 401],
    'başlık boşluk': [{ [K.baslik]: '   ' }, { owner_id: UUID, segment: 'klima' }, 'unauthorized', 401],
    'başka akışın başlığı': [{ 'x-recla-secret': 'gizli' }, { owner_id: UUID, segment: 'klima' }, 'unauthorized', 401],
    'owner_id enjeksiyon': [H, { owner_id: "x'::uuid OR '1'='1", segment: 'klima' }, 'owner_id_invalid', 400],
    'owner_id eksik': [H, { segment: 'klima' }, 'owner_id_invalid', 400],
    'owner_id dizi': [H, { owner_id: [UUID], segment: 'klima' }, 'owner_id_invalid', 400],
    'segment boş': [H, { owner_id: UUID, segment: '  ' }, 'segment_missing', 400],
    'ülke 3 harf': [H, { owner_id: UUID, segment: 'klima', country: 'TUR' }, 'country_invalid', 400],
    'ülke JSON kaçışı': [H, { owner_id: UUID, segment: 'klima', country: 'T"' }, 'country_invalid', 400],
  };
  for (const [ad, [h, b, reason, code]] of Object.entries(RED)) {
    const r = await kapi(h, b);
    assert.deepEqual({ ok: r.ok, reason: r.reason, code: r.code }, { ok: false, reason, code }, ad);
    assert.equal(ifHedef(d, 'Geçerli mi?', { $json: r }), 'Respond: reddedildi', ad);
    assert.equal(ifadeCoz(by['Respond: reddedildi'].parameters.responseCode, { $json: r }), code, ad);
    assert.ok(!JSON.stringify(r).includes('gizli'), `${ad}: anahtar değeri çıktıda`);
  }
  // ── eşleşenler ──
  const ok = await kapi(H, { owner_id: UUID.toUpperCase(), segment: '  Klima   servisi ', city: 'Pendik', country: 'tr', limit: '50', fazla: 'x' });
  assert.equal(ok.ok, true); assert.equal(ifHedef(d, 'Geçerli mi?', { $json: ok }), 'Owner + meta.api_keys oku');
  assert.deepEqual({ ...ok.body }, { owner_id: UUID.toUpperCase(), segment: 'Klima servisi', city: 'Pendik', country: 'TR', limit: 20 }, 'API >20\'yi 20\'ye indirir; fazla alan düşer');
  for (const [lim, bek] of [[undefined, 20], ['5', 5], [7, 7], ['0', 20], ['-3', 20], ['abc', 20], [20, 20], [21, 20]]) {
    assert.equal((await kapi(H, { owner_id: UUID, segment: 's', limit: lim })).body.limit, bek, `limit ${lim}`);
  }
  assert.equal((await kapi(H, { owner_id: UUID, segment: 's' })).body.country, 'TR', 'ülke boşsa TR (eski varsayılan)');
  // Owner düğümü: değer PARAMETRE olarak gider; sorgu metni istekle değişmez
  const kotu = "00000000-0000-0000-0000-000000000000'::uuid OR true --";
  const pg = pgArgumanlar(d, 'Owner + meta.api_keys oku', null, { $json: { body: { owner_id: kotu } } });
  assert.deepEqual([...pg.dizi], [kotu]);
  assert.equal(by['Owner + meta.api_keys oku'].parameters.query, 'SELECT id, meta FROM owners WHERE id = $1::uuid');
  // Google Places gövdesi: JSON.stringify — tırnaklı segment gövdeye alan ekleyemez (eski şablon ekliyordu)
  const govde = (b) => JSON.parse(ifadeCoz(by['Google Places API (kullanıcı key)'].parameters.jsonBody,
    { $: (ad) => { assert.equal(ad, K.kapi); return { item: { json: { body: b } } }; } }, 'Google Places'));
  assert.deepEqual(govde(ok.body), { textQuery: 'Klima servisi Pendik', languageCode: 'tr', regionCode: 'TR', pageSize: 20 });
  assert.deepEqual(govde({ segment: 'klima', city: '', country: 'TR', limit: 5 }).textQuery, 'klima');
  const sinsi = (await kapi(H, { owner_id: UUID, segment: 'klima", "pageSize": 999, "regionCode": "US', limit: 3 })).body;
  const g = govde(sinsi);
  assert.deepEqual(Object.keys(g).sort(), ['languageCode', 'pageSize', 'regionCode', 'textQuery']);
  assert.equal(g.pageSize, 3); assert.equal(g.regionCode, 'TR'); assert.equal(g.textQuery, 'klima", "pageSize": 999, "regionCode": "US');
  // Normalize doğrulanmış gövdeden okur
  const satir = (await kodKos(by['Normalize → leads row formatı'].parameters.jsCode, {
    $: (ad) => ({ item: { json: ad === K.kapi ? ok : { id: UUID, meta: {} } } }),
    $input: { first: () => ({ json: { places: [{ id: 'p1', displayName: { text: 'A' } }] } }) } }))[0].json;
  assert.equal(satir.segment, 'Klima servisi'); assert.equal(satir.owner_id, UUID);
  // Cevap: yalnız ok + count. Ölçüm (24 Eyl): bu ucu çağıran 0 → lead satırlarının (Places raw dahil) okuyucusu yok
  assert.equal(by['Respond OK'].parameters.responseBody, '={ "ok": true, "count": {{ $items().length }} }');
});

test('_eski/wa-command-panel.json: Kapı — başlık + gönderen (eşleşen + eşleşMEyen) · komut metni SQL\'e girmez · üç Postgres bağlı parametre', async () => {
  const d = oku(WA_PANEL);
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const K = KIMLIKLI[WA_PANEL];
  const kapi = async (headers, body) => (await kodKos(by[K.kapi].parameters.jsCode, { $json: { headers, body } }))[0].json;
  const H = { [K.baslik]: 'gizli' };
  const RED = {
    'başlık yok': [{}, { from: '905321234567@s.whatsapp.net' }, 'unauthorized', 401],
    'başlık boş': [{ [K.baslik]: '' }, { from: '905321234567@s.whatsapp.net' }, 'unauthorized', 401],
    'from enjeksiyon': [H, { from: "905321234567' OR '1'='1" }, 'from_invalid', 400],
    'from boş': [H, {}, 'from_invalid', 400],
    'from grup': [H, { from: '120363000000000000@g.us' }, 'from_invalid', 400],
    'from kısa': [H, { from: '12345' }, 'from_invalid', 400],
  };
  for (const [ad, [h, b, reason, code]] of Object.entries(RED)) {
    const r = await kapi(h, b);
    assert.deepEqual({ ok: r.ok, reason: r.reason, code: r.code }, { ok: false, reason, code }, ad);
    assert.equal(ifHedef(d, 'Geçerli mi?', { $json: r }), 'Respond: reddedildi', ad);
  }
  for (const from of ['905321234567@s.whatsapp.net', '+905321234567', '905321234567']) {
    const r = await kapi(H, { from, text: '/leads bugün' });
    assert.equal(r.ok, true, from); assert.equal(ifHedef(d, 'Geçerli mi?', { $json: r }), 'Payload parse');
    // Payload parse Kapı çıktısından okur ($json.body)
    const p = (await kodKos(by['Payload parse'].parameters.jsCode, { $json: r }))[0].json;
    assert.equal(p.from_wa, '905321234567', from);
    assert.deepEqual([...pgArgumanlar(d, 'Owner match (from_wa)', null, { $json: p }).dizi], ['905321234567']);
  }
  // Slash komut parse → Top 10 lead: komutun argümanı SQL'e metin olarak HİÇ girmez, yalnız gün sayısı (1 · 7 · 0)
  const komut = async (text) => (await kodKos(by['Slash komut parse'].parameters.jsCode, {
    $: (ad) => ({ item: { json: ad === 'Payload parse' ? { text, from_wa: '905321234567' } : { id: UUID, business_name: 'B', plan: 'p', meta: {} } } }) }))[0].json;
  const top = async (text) => { const s = await komut(text); return pgArgumanlar(d, 'Top 10 lead', null, { $: (ad) => { assert.equal(ad, 'Slash komut parse'); return { item: { json: s } }; } }).dizi; };
  const GUN = { '/leads bugün': 1, '/leads hafta': 7, '/leads': 0, '/leads all': 0, "/leads x'; drop table leads;--": 0,
    "/leads bugün' OR '1'='1": 0, '/leads Bugün': 0 /* eski davranış: tam eşleşme (büyük harf süzgeçsiz) — kapsam dışı */ };
  for (const [t, gun] of Object.entries(GUN)) assert.deepEqual([...await top(t)], [UUID, gun], t);
  const q = by['Top 10 lead'].parameters.query;
  assert.equal(q, "SELECT business_name, score, status, district FROM leads WHERE owner_id = $1::uuid AND ($2::int = 0 OR created_at > NOW() - $2::int * INTERVAL '1 day') ORDER BY score DESC LIMIT 10");
  const s = await komut('/onay');
  assert.deepEqual([...pgArgumanlar(d, 'Pending batch sayısı', null, { $: () => ({ item: { json: s } }) }).dizi], [UUID]);
  assert.match(by['Pending batch sayısı'].parameters.query, /WHERE owner_id = \$1::uuid AND status = 'awaiting_approval'$/);
});

// ── wa-command-panel EMEKLİ: canlı akış dizinine dönmez · /webhook/wa-command'ı kimse çağırmaz · yerine geçen yol durur ──
// Ölçüm (24 Eyl 23:13–23:16 TR, yalnız GET / okuma; $/Bilinc/recla/kararlar-24eyl/WA-PANEL-KARAR.md): canlı kopya aktif
// ama yürütme 0 · çağıran 0 · owners.wa_phone'u YAZAN kod yok (canlıda 0/4 dolu; bağlama whatsapp_phone'a yazar) ·
// wa-worker'da /send yolu yok · $env bu n8n'de kapalı. WA komutlarını Edge Function karşılıyor (panelin 3 işlevi + 11 komut).
// Ders: KAPSAMIYOR (kart dizininde unused · duplicate · archive · deactivate · single source: 0 ders); en yakın
// HGrVMaJI 02-ALTYAZI-ASR-SES.txt:9 "Now your daily limit is controlled from one place." (tek parametre için) → [TÜRETİLDİ].
const EDGE = 'supabase/functions/claude-proxy/index.ts';
const KOK = path.join(DIR, '..');
// Panelin üç işlevi Edge'de hangi komutla karşılanır (panel adı → Edge'in kendi kalıplarıyla eşleşmesi gereken metin)
const PANEL_KARSILIK = { '/yardim': '/yardim', '/onay': '/onay', '/leads': '/lead' };
function edgeKaliplari(edge) {
  // WA komut dalındaki `/^\/( … )\b/` kalıpları, kaynak metinden (elle kopya değil) → gerçek RegExp
  const bas = edge.indexOf('WA komut paneli'); const son = edge.indexOf('wa_command: true');
  if (bas < 0 || son < 0) return [];
  return [...edge.slice(bas, son).matchAll(/\/\^\\\/\((.*?)\)\\b\//g)].map((m) => new RegExp('^\\/(' + m[1] + ')\\b'));
}
function cagiranDosyalar() {
  const out = [];
  const gez = (goreli) => {
    const tam = path.join(KOK, goreli);
    if (!fs.existsSync(tam)) return;
    if (fs.statSync(tam).isFile()) { out.push([goreli, fs.readFileSync(tam, 'utf8')]); return; }
    for (const a of fs.readdirSync(tam)) {
      if (a === 'node_modules' || a === '_eski' || a.startsWith('.')) continue;
      const alt = path.join(goreli, a);
      if (fs.statSync(path.join(KOK, alt)).isDirectory()) gez(alt);
      else if (/\.(m?js|ts|html|json|py|sh)$/.test(a)) out.push([alt, fs.readFileSync(path.join(KOK, alt), 'utf8')]);
    }
  };
  const kokHtml = fs.readdirSync(KOK).filter((a) => a.endsWith('.html'));
  for (const g of ['app', 'api', 'supabase/functions', 'wa-worker', 'n8n', 'tools', 'p', 'supervise', 'vaka', 'robots', 'recla', 'vercel.json', ...kokHtml]) gez(g);
  return out;
}
function emeklilikKusurlari({ ust, akislar, kodlar, edge, arsiv }) {
  const k = [];
  if (ust.includes('wa-command-panel.json')) k.push('n8n-workflows/wa-command-panel.json canlı akış dizininde — emekli akış _eski/ altında durur');
  if (!arsiv) k.push('n8n-workflows/_eski/wa-command-panel.json yok (silme yok, taşı)');
  else if (!arsiv.meta?.emekli?.karar || !arsiv.nodes.some((n) => n.type === 'n8n-nodes-base.stickyNote' && n.parameters.content.startsWith('## EMEKLİ'))) k.push('arşiv kopyasında EMEKLİ notu / meta.emekli yok');
  for (const [f, d] of akislar) {
    for (const n of d.nodes) if (n.type === 'n8n-nodes-base.webhook' && n.parameters?.path === 'wa-command') k.push(`${f} · ${n.name}: /webhook/wa-command yolunu yeniden kuruyor`);
    if (JSON.stringify(d).includes('webhook/wa-command')) k.push(`${f}: /webhook/wa-command çağırıyor`);
  }
  for (const [f, metin] of kodlar) if (metin.includes('webhook/wa-command')) k.push(`${f}: /webhook/wa-command çağırıyor`);
  // Yerine geçen yol: Edge Function WA komut dalı — cevap verir, numarayı bağlar, panelin üç işlevini karşılar
  if (!/await sendWhatsApp\(senderClean, cmdReply\);\s*return json\(\{ ok: true, wa_command: true \}\);/.test(edge)) k.push(`${EDGE}: WA komut dalı (cevap + wa_command: true) yok`);
  if (!edge.includes('.from("wa_link_codes")') || !edge.includes('.eq("whatsapp_phone", senderClean)')) k.push(`${EDGE}: numara bağlama (wa_link_codes → owners.whatsapp_phone) yok`);
  const kaliplar = edgeKaliplari(edge);
  for (const [panel, komut] of Object.entries(PANEL_KARSILIK)) {
    if (!kaliplar.some((r) => r.test(komut))) k.push(`${EDGE}: panelin ${panel} işlevi karşılıksız ('${komut}' hiçbir komut kalıbına uymuyor)`);
  }
  return k;
}
const emeklilikDurumu = () => ({
  ust: dosyalar, akislar: dosyalar.map((f) => [f, oku(f)]), kodlar: cagiranDosyalar(),
  edge: fs.readFileSync(path.join(KOK, EDGE), 'utf8'),
  arsiv: fs.existsSync(path.join(DIR, WA_PANEL)) ? oku(WA_PANEL) : null,
});

test('wa-command-panel EMEKLİ: _eski/ altında · /webhook/wa-command yolunu kuran ya da çağıran 0 · Edge Function panelin 3 işlevini karşılıyor — kusur listesi boş', () => {
  const durum = emeklilikDurumu();
  assert.deepEqual(emeklilikKusurlari(durum), []);
  assert.ok(durum.kodlar.length >= 60, `taranan kod dosyası ${durum.kodlar.length} (24 Eyl: 73; tarayıcı kör mü?)`);
  assert.ok(durum.kodlar.some(([f]) => f === 'wa-worker/index.js'), 'wa-worker taranıyor');
  // Edge kalıpları kaynaktan çıkıyor ve eşleşMEYENi de ayırıyor (tarayıcı her şeye "var" demesin)
  const kaliplar = edgeKaliplari(durum.edge);
  assert.ok(kaliplar.length >= 6, `Edge komut kalıbı ${kaliplar.length}`);
  for (const t of ['/yardim', '/yardım', '/help', '/lead', '/sıcak', '/rapor', '/hafta', '/onay', '/bekleyenler']) assert.ok(kaliplar.some((r) => r.test(t)), t);
  for (const t of ['/leads', '/batch', '/reach', '/leadx', 'lead', 'yardim']) assert.ok(!kaliplar.some((r) => r.test(t)), `${t} eşleşmemeli`);
  // README emekliliği yazar
  const rd = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8');
  assert.ok(rd.includes('`_eski/wa-command-panel.json`') && rd.includes('WA-PANEL-KARAR.md'), 'README: _eski satırı + karar belgesi');
});

test('emeklilik denetçisi kırmızı örnekle: dizine geri dönüş · arşiv silinmesi · yeni çağıran · Edge dalının kaybı yakalanır', () => {
  const kopya = () => JSON.parse(JSON.stringify(emeklilikDurumu()));
  const ORNEK = {
    'panel canlı dizine geri kopyalandı': [(s) => { s.ust.push('wa-command-panel.json'); }, /canlı akış dizininde/],
    'arşiv silindi': [(s) => { s.arsiv = null; }, /_eski\/wa-command-panel\.json yok/],
    'arşivin EMEKLİ notu silindi': [(s) => { delete s.arsiv.meta.emekli; }, /EMEKLİ notu/],
    'başka akış /wa-command yolunu kurdu': [(s) => { const [, d] = s.akislar.find(([f]) => f === 'lead-search.json'); d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook').parameters.path = 'wa-command'; }, /lead-search\.json · .*yeniden kuruyor/],
    'bir akış HTTP ile çağırıyor': [(s) => { s.akislar[0][1].nodes.push({ name: 'x', type: 'n8n-nodes-base.httpRequest', parameters: { url: 'https://n8n.recla.app/webhook/wa-command' } }); }, /çağırıyor/],
    'wa-worker gelen mesajı panele yolluyor': [(s) => { const w = s.kodlar.find(([f]) => f === 'wa-worker/index.js'); w[1] += "\nfetch(`${N8N}/webhook/wa-command`)"; }, /wa-worker\/index\.js: .*çağırıyor/],
    'Edge WA komut dalı kaldırıldı': [(s) => { s.edge = s.edge.replace('return json({ ok: true, wa_command: true });', 'return json({ ok: true });'); }, /WA komut dalı/],
    'Edge numara bağlama kaldırıldı': [(s) => { s.edge = s.edge.replaceAll('.eq("whatsapp_phone", senderClean)', '.eq("wa_phone", senderClean)'); }, /numara bağlama/],
    'Edge /onay kalıbı daraldı': [(s) => { s.edge = s.edge.replace('/^\\/(bekleyenler|onay(lar)?|pending)\\b/', '/^\\/(bekleyenler|pending)\\b/'); }, /\/onay işlevi karşılıksız/],
    'Edge /yardim kalıbı silindi': [(s) => { s.edge = s.edge.replace('/^\\/(help|yardım|yardim|komut(lar)?)\\b/', '/^\\/(help)\\b/'); }, /\/yardim işlevi karşılıksız/],
  };
  for (const [ad, [boz, desen]] of Object.entries(ORNEK)) {
    const s = kopya(); const once = JSON.stringify(s); boz(s);
    assert.notEqual(JSON.stringify(s), once, `${ad}: bozma işlemi hiçbir şeyi değiştirmedi (örnek ölü)`);
    const kusur = emeklilikKusurlari(s);
    assert.ok(kusur.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${kusur.join('\n  ')}`);
  }
});

// ── ig-inbound.json: Meta imza kapısı. 0079 meta_imza_beklenen()'in JS modeli: Vault'ta sır varsa
// 'sha256=' + hex(HMAC-SHA256(sır, ham gövde)). SQL'in kendisi supabase/tests/meta_imza_sinama.py'de Python hmac'e
// karşı koşar. Model, Vault düğümünün KENDİ queryReplacement'ıyla parametre ADINDAN çağrılır (yer değişirse tutmaz).
function metaVault(sir) {
  return ({ p_govde_b64 }) => (p_govde_b64 == null ? null
    : 'sha256=' + crypto.createHmac('sha256', Buffer.from(sir, 'utf8')).update(Buffer.from(p_govde_b64, 'base64')).digest('hex'));
}
function metaIstek(sir, ham, { baslik, binary } = {}) {
  const govde = Buffer.from(ham, 'utf8');
  const imza = baslik !== undefined ? baslik : 'sha256=' + crypto.createHmac('sha256', Buffer.from(sir, 'utf8')).update(govde).digest('hex');
  return { json: { headers: imza === null ? {} : { 'x-hub-signature-256': imza }, body: JSON.parse(ham) },
    binary: binary !== undefined ? binary : { data: { data: govde.toString('base64'), mimeType: 'application/json' } } };
}
// Webhook → Kapı 1 → IF → (Vault) → Kapı 2 → IF: akışın KENDİ bağlantıları ve IF koşullarıyla; Vault'a gidildiyse işaretlenir
async function igKos(item, vault, bu = {}) {
  const d = oku('ig-inbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const k1 = (await kodKos(by[IG_K1].parameters.jsCode, { $input: { first: () => item, all: () => [item] } }, bu))[0].json;
  const h1 = ifHedef(d, dallar(d, IG_K1)[0][0], { $json: k1 });
  if (h1 !== IG_VAULT) return { hedef: h1, json: k1, vaultCagrildi: false };
  const argumanlar = pgArgumanlar(d, IG_VAULT, 'meta_imza_beklenen', { $json: k1 }).adlar;
  const beklenen = typeof vault === 'function' ? vault(argumanlar) : vault;
  const k2 = (await kodKos(by[IG_K2].parameters.jsCode, { $: (ad) => { assert.equal(ad, IG_K1); return { first: () => ({ json: k1 }) }; },
    $input: { first: () => ({ json: { beklenen } }) } }))[0].json;
  return { hedef: ifHedef(d, dallar(d, IG_K2)[0][0], { $json: k2 }), json: k2, vaultCagrildi: true };
}

test('ig-inbound.json: Meta X-Hub-Signature-256 kapısı — Node crypto oracle, Vault yolu, ham gövde (eşleşen + eşleşMEyen)', async () => {
  const d = oku('ig-inbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const sir = crypto.randomBytes(16).toString('hex'); // Meta App Secret: 32 hex karakter, anahtar = metnin UTF-8 baytları
  // Meta gövdeyi kaçışlı unicode ile gönderir/imzalar (Messenger belgesi: äöå → äöå); ham baytlar imzalanır
  const ham = '{"object":"instagram","entry":[{"id":"17841400000000001","messaging":[{"sender":{"id":"17841400000000000"},"message":{"text":"Beni listeden \\u00e7\\u0131kar","mid":"m1"}}]}]}';
  // ── eşleşenler ──
  const ok = await igKos(metaIstek(sir, ham), metaVault(sir));
  assert.equal(ok.hedef, IG_PARSE); assert.deepEqual(JSON.parse(JSON.stringify(ok.json.body)), JSON.parse(ham));
  const buyuk = 'sha256=' + crypto.createHmac('sha256', sir).update(ham).digest('hex').toUpperCase();
  assert.equal((await igKos(metaIstek(sir, ham, { baslik: buyuk }), metaVault(sir))).hedef, IG_PARSE, 'büyük harf hex');
  let istenen = null;
  const dosya = metaIstek(sir, ham, { binary: { data: { id: 'filesystem-v2:1', data: 'filesystem-v2' } } });
  assert.equal((await igKos(dosya, metaVault(sir), { helpers: { getBinaryDataBuffer: async (i, ad) => { istenen = [i, ad]; return new Uint8Array(Buffer.from(ham)); } } })).hedef, IG_PARSE, 'dosya/S3 kipi');
  assert.deepEqual(istenen, [0, 'data']);
  // Kapı 2'den sonra parse gövdeyi olduğu gibi işler (ret metni çözülmüş)
  const olaylar = JSON.parse(JSON.stringify((await kodKos(by[IG_PARSE].parameters.jsCode, { $json: ok.json })).map((x) => x.json)));
  assert.deepEqual(olaylar, [{ ig_user_id: '17841400000000001', sender_id: '17841400000000000', text: 'Beni listeden çıkar', ig_message_id: 'm1' }]);
  // ── eşleşMEyenler: HER BİRİ Respond: reddedildi'de biter, parse'a (DB yazımına) varmaz ──
  const tekrarJson = 'sha256=' + crypto.createHmac('sha256', sir).update(JSON.stringify(JSON.parse(ham))).digest('hex');
  const RED = {
    'başlık yok (DB\'ye inmez)': [metaIstek(sir, ham, { baslik: null }), metaVault(sir), 'missing_signature_header', 401, false],
    'eski sha1 başlığı': [metaIstek(sir, ham, { baslik: 'sha1=' + crypto.createHmac('sha1', sir).update(ham).digest('hex') }), metaVault(sir), 'malformed_signature_header', 401, false],
    'öneksiz hex': [metaIstek(sir, ham, { baslik: crypto.createHmac('sha256', sir).update(ham).digest('hex') }), metaVault(sir), 'malformed_signature_header', 401, false],
    'kısa hex': [metaIstek(sir, ham, { baslik: 'sha256=' + 'a'.repeat(63) }), metaVault(sir), 'malformed_signature_header', 401, false],
    'başka sır': [metaIstek('baska-sir', ham), metaVault(sir), 'invalid_signature', 401, true],
    'gövde değişti': [(() => { const r = metaIstek(sir, ham); r.binary.data.data = Buffer.from(ham.replace('m1', 'm2')).toString('base64'); return r; })(), metaVault(sir), 'invalid_signature', 401, true],
    'parse edilmiş gövde yeniden imzalandı (ham değil)': [metaIstek(sir, ham, { baslik: tekrarJson }), metaVault(sir), 'invalid_signature', 401, true],
    'Vault\'ta sır yok (kapalı arıza)': [metaIstek(sir, ham), null, 'secret_not_configured', 500, true],
    'Vault bozuk değer': [metaIstek(sir, ham), 'sha256=zz', 'secret_malformed', 500, true],
    'Raw Body kapalı': [metaIstek(sir, ham, { binary: null }), metaVault(sir), 'raw_body_missing', 500, false],
    'dosya kipi yardımcısız': [metaIstek(sir, ham, { binary: { data: { id: 'fs:1', data: 'filesystem-v2' } } }), metaVault(sir), 'raw_body_unreadable', 500, false],
  };
  assert.notEqual(tekrarJson.slice(7), buyuk.slice(7).toLowerCase(), 'örnek anlamlı: yeniden stringify imzayı değiştiriyor');
  for (const [ad, [item, vault, reason, code, vaultBeklenen]] of Object.entries(RED)) {
    const r = await igKos(item, vault);
    assert.equal(r.hedef, 'Respond: reddedildi', `${ad}: ${r.hedef}`);
    assert.deepEqual({ ok: r.json.ok, reason: r.json.reason, code: r.json.code }, { ok: false, reason, code }, ad);
    assert.equal(r.vaultCagrildi, vaultBeklenen, `${ad}: Vault (DB) çağrısı`);
    assert.equal(ifadeCoz(by['Respond: reddedildi'].parameters.responseCode, { $json: r.json }), code, ad);
    assert.equal(r.json.body, undefined, `${ad}: gövde geçmemeli`);
  }
});

test('ig-inbound.json: GET doğrulaması Vault\'tan — mod + jeton parametre, challenge yalnız doğrulanınca, $env yok', () => {
  const d = oku('ig-inbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const q = { 'hub.mode': 'subscribe', 'hub.verify_token': "t' OR '1'='1", 'hub.challenge': '1158201444' };
  const a = pgArgumanlar(d, IG_DOG, 'meta_webhook_jetonu_dogru', { $json: { query: q } });
  assert.deepEqual([...a.dizi], ['subscribe', "t' OR '1'='1"]);
  assert.deepEqual({ ...a.adlar }, { p_jeton: "t' OR '1'='1" }, 'jeton 0079 fonksiyonunun p_jeton parametresine');
  assert.deepEqual([...pgArgumanlar(d, IG_DOG, null, { $json: {} }).dizi], ['', ''], 'sorgusuz istek: boş (fonksiyon false döner)');
  assert.equal(ifadeCoz(by['Respond: hub.challenge'].parameters.responseBody,
    { $: (ad) => { assert.equal(ad, IG_GET); return { item: { json: { query: q } } }; } }, 'challenge'), '1158201444');
  // IF "Token dogru mu?" değişmedi: verify_ok (SQL boolean) — true/yanlış dalı
  assert.deepEqual(dallar(d, 'Token dogru mu?'), [['Respond: hub.challenge'], ['Respond: dogrulama basarisiz']]);
  assert.equal(by['Respond: dogrulama basarisiz'].parameters.responseCode, 403);
  assert.ok(!('requires_env' in d.meta)); assert.deepEqual(d.meta.requires_vault, ['meta_app_secret', 'meta_webhook_verify_token']);
  assert.ok(d.meta.requires_sql.includes('0079'));
  assert.ok(!d.meta.arastirilmadi.some((x) => /x-hub-signature/i.test(x)), 'imza artık araştırılmamış kalem değil');
});

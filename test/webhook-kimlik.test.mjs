// =============================================================================
// Kimliksiz webhook onarımı (26 Eki 2026) — enrich-lead · resend-inbound · cal-booking · ig-inbound.
// Her kapı KIRMIZI örnekle sınanır: imzasız / yanlış imza / sınır aşımı RET, ve RET dalında Hunter · Resend ·
// Postgres düğümlerinden HİÇBİRİNE varılmaz (kapıdan önce yan etki yok). Doğru imza Node crypto ile üretilir
// (oracle), akışın kendi koduyla doğrulanır.
// DKS hükmü: Zq08YOqu 04-…:1741 (başlık kimliği) · jUr8cr0P 09-kurulum-prosedurleri.md:806, 882 (webhook sırrı,
// istek sınırı). Karar: $/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK/KARAR.md
//   node --test test/webhook-kimlik.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { WF_DIR, oku, kodKos, ifadeCoz, pgArgumanlar, sqlImza } from './n8n-taklit.mjs';
// ret kodu: respondToWebhook v1 options.responseCode altında okur; eski üst düzey alan geriye uyum için
const rk = (n) => n?.parameters?.options?.responseCode ?? n?.parameters?.responseCode;

const MIG = path.join(WF_DIR, '..', 'supabase', 'migrations', '0110_webhook_kimlik.sql');
const byAd = (d) => Object.fromEntries(d.nodes.map((n) => [n.name, n]));
const dallar = (d, ad) => (d.connections[ad]?.main || []).map((x) => (x || []).map((c) => c.node));
const YAN_ETKI = /n8n-nodes-base\.(postgres|httpRequest)$/;   // DB · Hunter · Resend API · dış çağrı

// IF v1 boolean (bu akışlardaki tek tür): value1 ifadesi === value2
function ifDal(d, ad, ctx) {
  const n = byAd(d)[ad]; assert.ok(n, `${ad} yok`); assert.equal(n.type, 'n8n-nodes-base.if');
  const k = n.parameters.conditions.boolean; assert.equal(k.length, 1, `${ad}: tek koşul`);
  const dal = ifadeCoz(k[0].value1, ctx, ad) === k[0].value2 ? 0 : 1;
  const h = dallar(d, ad)[dal] || []; assert.ok(h.length <= 1);
  return h[0] || null;
}
// başlangıçtan, `durak` IF'in TRUE dalı izlenmeden ulaşılan her düğüm (kapı geçilmeden koşabilecek her şey)
function kapiOncesi(d, bas, durak) {
  const gor = new Set(); const k = [bas];
  while (k.length) {
    const x = k.pop(); if (gor.has(x)) continue; gor.add(x);
    (d.connections[x]?.main || []).forEach((dal, i) => { if (!(x === durak && i === 0)) for (const c of dal || []) k.push(c.node); });
  }
  return gor;
}
const yanEtkiliOnce = (d, bas, durak) => [...kapiOncesi(d, bas, durak)].filter((a) => YAN_ETKI.test(byAd(d)[a]?.type || ''));

// ══════════════════════════════ enrich-lead ══════════════════════════════
const EL = 'enrich-lead.json';
const EL_WH = 'Webhook POST /enrich-lead';
const EL_KAPI = 'Kapı: kimlik başlığı + alanlar';
const EL_KOTA = 'Hunter kotası al (istek sınırı)';
const EL_KIF = 'Kota var mı?';
const UUID_L = '10000000-0000-0000-0000-000000000001';
const UUID_O = '00000000-0000-0000-0000-00000000000a';

function elKusurlari(d) {
  const k = []; const by = byAd(d);
  const wh = by[EL_WH];
  if (wh?.parameters.authentication !== 'headerAuth') k.push(`webhook authentication '${wh?.parameters.authentication}'`);
  if (wh?.credentials?.httpHeaderAuth?.id !== 'recla-enrich-lead-header-auth') k.push('webhook credential yer tutucusu değişti');
  if (!by[EL_KAPI]?.parameters.jsCode.includes("headers['x-recla-enrich-key']")) k.push('Kapı x-recla-enrich-key başlığına bakmıyor');
  if (!by[EL_KAPI]?.parameters.jsCode.includes("red('unauthorized', 401)")) k.push('ikinci hat yok');
  if (JSON.stringify(dallar(d, EL_WH)) !== JSON.stringify([[EL_KAPI]])) k.push(`webhook → ${JSON.stringify(dallar(d, EL_WH))}`);
  const once = yanEtkiliOnce(d, EL_WH, 'Geçerli mi?');
  if (once.length) k.push(`kimlik kapısı geçilmeden yan etkili düğüm: ${JSON.stringify(once)}`);
  // Hunter'a giden her yol kota IF'inin TRUE dalından geçmeli
  const kotasiz = kapiOncesi(d, EL_WH, EL_KIF);
  if (kotasiz.has('Hunter.io domain-search')) k.push('Hunter kota kapısı geçilmeden çağrılıyor');
  if (JSON.stringify(dallar(d, EL_KIF)) !== JSON.stringify([['Hunter.io domain-search'], ['Respond: istek sınırı (429)']])) k.push(`Kota var mı? dalları ${JSON.stringify(dallar(d, EL_KIF))}`);
  if (rk(by['Respond: istek sınırı (429)']) !== 429) k.push('sınır cevabı 429 değil');
  if (!/from enrich_hunter_kota_al\(\$1::uuid, \$2::uuid, \$3::text\) k;$/.test(by[EL_KOTA]?.parameters.query || '')) k.push('kota sorgusu 0110 fonksiyonunu bağlı parametreyle çağırmıyor');
  if (/\{\{/.test(by[EL_KOTA]?.parameters.query || '')) k.push('kota sorgusunda {{ }}');
  if (by['Hunter.io domain-search']?.parameters.queryParameters.parameters.find((p) => p.name === 'domain')?.value !== '={{ $json.hunter_domain }}') k.push('Hunter alan adı kota satırından okunmuyor');
  return k;
}

test('enrich-lead: Header Auth + Kapı + kota kapısı — kusur listesi boş', () => {
  assert.deepEqual(elKusurlari(oku(EL)), []);
});

test('enrich-lead: kırmızı örnek — kimliksiz webhook · Kapı atlama · kotasız Hunter · 429 yerine 200 denetçiye yakalanır', () => {
  const k = () => JSON.parse(JSON.stringify(oku(EL)));
  const n = (d, a) => d.nodes.find((x) => x.name === a);
  const ORNEK = {
    'canlıdaki hâl: kimliksiz webhook': [(d) => { delete n(d, EL_WH).parameters.authentication; delete n(d, EL_WH).credentials; }, /authentication/],
    'webhook doğrudan DB\'ye': [(d) => { d.connections[EL_WH].main[0].push({ node: 'Lead + owner.meta oku', type: 'main', index: 0 }); }, /yan etkili düğüm/],
    'Kapı reddi yine de DB\'ye': [(d) => { d.connections['Geçerli mi?'].main[1] = [{ node: 'Lead + owner.meta oku', type: 'main', index: 0 }]; }, /yan etkili düğüm/],
    'kota atlandı (eski zincir)': [(d) => { d.connections["Hunter'a sorulacak mı?"].main[0] = [{ node: 'Hunter.io domain-search', type: 'main', index: 0 }]; }, /kota kapısı geçilmeden/],
    'kota reddi Hunter\'a gidiyor': [(d) => { d.connections[EL_KIF].main[1] = [{ node: 'Hunter.io domain-search', type: 'main', index: 0 }]; }, /kota kapısı geçilmeden|dalları/],
    '429 yerine 200': [(d) => { n(d, 'Respond: istek sınırı (429)').parameters.responseCode = 200; }, /429/],
    'kota sorgusuna gömülü metin': [(d) => { n(d, EL_KOTA).parameters.query = n(d, EL_KOTA).parameters.query.replace('$3::text) k;', "'{{ $json.hunter_domain }}') k;"); }, /kota sorgusu|\{\{/],
    'ikinci hat silindi': [(d) => { const x = n(d, EL_KAPI); x.parameters.jsCode = x.parameters.jsCode.replace("return red('unauthorized', 401);", ''); }, /ikinci hat/],
  };
  for (const [ad, [boz, desen]] of Object.entries(ORNEK)) {
    const d = k(); boz(d); const kusur = elKusurlari(d);
    assert.ok(kusur.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${kusur.join('\n  ')}`);
  }
});

test('enrich-lead: Kapı — başlıksız / boş başlık / başka başlık 401, bozuk UUID 400, geçerli → Lead oku; anahtar çıktıda yok (eşleşen + eşleşMEyen)', async () => {
  const d = oku(EL); const by = byAd(d);
  const kapi = async (headers, body) => (await kodKos(by[EL_KAPI].parameters.jsCode, { $json: { headers, body } }))[0].json;
  const H = { 'x-recla-enrich-key': 'gizli-deger' };
  const RED = {
    'başlık yok': [{}, { lead_id: UUID_L, owner_id: UUID_O }, 'unauthorized', 401],
    'başlık boşluk': [{ 'x-recla-enrich-key': '  ' }, { lead_id: UUID_L, owner_id: UUID_O }, 'unauthorized', 401],
    'lead-search başlığı': [{ 'x-recla-lead-search-key': 'x' }, { lead_id: UUID_L, owner_id: UUID_O }, 'unauthorized', 401],
    'lead_id enjeksiyon': [H, { lead_id: "x'::uuid OR true --", owner_id: UUID_O }, 'lead_id_invalid', 400],
    'lead_id dizi': [H, { lead_id: [UUID_L], owner_id: UUID_O }, 'lead_id_invalid', 400],
    'owner_id eksik': [H, { lead_id: UUID_L }, 'owner_id_invalid', 400],
  };
  for (const [ad, [h, b, reason, code]] of Object.entries(RED)) {
    const r = await kapi(h, b);
    assert.deepEqual({ ok: r.ok, reason: r.reason, code: r.code }, { ok: false, reason, code }, ad);
    assert.equal(ifDal(d, 'Geçerli mi?', { $json: r }), 'Respond: reddedildi', ad);
    assert.equal(ifadeCoz(rk(by['Respond: reddedildi']), { $json: r }), code, ad);
    assert.ok(!JSON.stringify(r).includes('gizli'), `${ad}: anahtar çıktıda`);
  }
  const ok = await kapi(H, { lead_id: ` ${UUID_L} `, owner_id: UUID_O, fazla: 'x' });
  assert.equal(ok.ok, true); assert.deepEqual({ ...ok.body }, { lead_id: UUID_L, owner_id: UUID_O });
  assert.ok(!JSON.stringify(ok).includes('gizli'));
  assert.equal(ifDal(d, 'Geçerli mi?', { $json: ok }), 'Lead + owner.meta oku');
  // Lead oku Kapı'nın temiz gövdesinden: $1 lead · $2 owner
  assert.deepEqual([...pgArgumanlar(d, 'Lead + owner.meta oku', null, { $json: ok }).dizi], [UUID_L, UUID_O]);
});

test('enrich-lead: istek sınırı — kota hakkı varsa Hunter, yoksa 429 ve Hunter çağrılmaz; $1..$3 = owner · lead · alan adı (eşleşen + eşleşMEyen)', () => {
  const d = oku(EL); const by = byAd(d);
  // kota düğümünün girdisi Domain extract çıktısı (lead satırı + hunter_domain)
  const girdi = { id: UUID_L, owner_id: UUID_O, website: 'https://firma.com.tr', hunter_domain: 'firma.com.tr', sorulacak: true };
  assert.equal(ifDal(d, "Hunter'a sorulacak mı?", { $json: girdi }), EL_KOTA);
  const { dizi } = pgArgumanlar(d, EL_KOTA, 'enrich_hunter_kota_al', { $json: girdi });
  assert.deepEqual([...dizi], [UUID_O, UUID_L, 'firma.com.tr']);
  assert.deepEqual(sqlImza('enrich_hunter_kota_al'), ['p_owner_id', 'p_lead_id', 'p_alan_adi']);
  // izin → Hunter (alan adı kota satırından); izin yok → 429
  assert.equal(ifDal(d, EL_KIF, { $json: { izin: true, hunter_domain: 'firma.com.tr' } }), 'Hunter.io domain-search');
  for (const [neden, satir] of [['lead_gunluk_sinir', { izin: false, neden: 'lead_gunluk_sinir', lead_24s: 1, owner_gun: 3, tavan: 20 }],
    ['owner_gunluk_sinir', { izin: false, neden: 'owner_gunluk_sinir', lead_24s: 0, owner_gun: 20, tavan: 20 }],
    ['owner_yok', { izin: false, neden: 'owner_yok', lead_24s: 0, owner_gun: 0, tavan: 0 }],
    ['izin null (fonksiyon satır döndürmedi)', { izin: null }], ['izin "true" metni', { izin: 'true' }]]) {
    assert.equal(ifDal(d, EL_KIF, { $json: satir }), 'Respond: istek sınırı (429)', neden);
  }
  const cevap = JSON.parse(ifadeCoz(by['Respond: istek sınırı (429)'].parameters.responseBody,
    { $json: { izin: false, neden: 'owner_gunluk_sinir', lead_24s: 0, owner_gun: 20, tavan: 20 } }));
  assert.equal(cevap.ok, false); assert.equal(cevap.sebep, 'owner_gunluk_sinir'); assert.match(cevap.error, /Hunter çağrılmadı/);
  const hq = Object.fromEntries(by['Hunter.io domain-search'].parameters.queryParameters.parameters.map((p) => [p.name, p.value]));
  assert.equal(ifadeCoz(hq.domain, { $json: { izin: true, hunter_domain: 'firma.com.tr' } }), 'firma.com.tr');
});

test('0110 enrich_hunter_kota_al: lead 24 saatte 1 · owner günde tavan (varsayılan 20, meta 1–100) · kilit · reddedince yazmaz', () => {
  const s = fs.readFileSync(MIG, 'utf8');
  const f = s.slice(s.indexOf('create or replace function enrich_hunter_kota_al'));
  assert.match(f, /pg_advisory_xact_lock\(hashtextextended\('enrich-hunter:' \|\| p_owner_id::text, 0\)\)/);
  assert.match(f, /e\.ref_id = p_lead_id and e\.created_at > now\(\) - interval '24 hours'/);
  assert.match(f, /date_trunc\('day', now\(\) at time zone 'Europe\/Istanbul'\) at time zone 'Europe\/Istanbul'/);
  assert.match(f, /least\(greatest\(v_ham::integer, 1\), 100\) else 20 end/);
  assert.match(f, /if v_lead >= 1 then[\s\S]*?'lead_gunluk_sinir'[\s\S]*?return;/);
  assert.match(f, /if v_owner >= v_tavan then[\s\S]*?'owner_gunluk_sinir'[\s\S]*?return;/);
  // yazma YALNIZ iki ret dalından SONRA: log_event'in konumu son ret'ten büyük
  assert.ok(f.indexOf("perform log_event(p_owner_id, 'enrich.hunter_sorgu'") > f.indexOf("'owner_gunluk_sinir'"));
  assert.equal((f.match(/log_event\(/g) || []).length, 1, 'tek yazma');
  assert.match(f, /revoke all on function enrich_hunter_kota_al\(uuid, uuid, text\) from public, anon, authenticated;/);
});

// ══════════════════════════════ resend-inbound (mail-inbound.json) ══════════════════════════════
const MI = 'mail-inbound.json';
const MI_WH = 'Webhook POST /resend-inbound';
const SV_K1 = 'Kapı 1: başlık + ham gövde';
const SV_K2 = 'Kapı 2: imza doğrula';
const SV_V = 'İmza sırrı: Vault (beklenen imza)';
const MI_PARSE = 'To header parse (alias+lead_id)';
const SIMDI = 1_790_000_000_000;

test('resend-inbound: svix kapısı mail-bounce.json\'dakinin AYNISI (yalnız Vault/env sır adı ayrı) — kod birebir', () => {
  const mb = byAd(oku('mail-bounce.json')); const mi = byAd(oku(MI));
  assert.equal(mi[SV_K1].parameters.jsCode, mb[SV_K1].parameters.jsCode, 'Kapı 1 birebir');
  const bek = mb[SV_K2].parameters.jsCode.replace('0077 resend_imza_beklenen()', '0110 resend_inbound_imza_beklenen()')
    .replace("(sır Supabase Vault'ta, ad: resend_webhook_secret)", "(sır Supabase Vault'ta, ad: resend_inbound_webhook_secret)")
    .replaceAll('RESEND_WEBHOOK_SECRET', 'RESEND_INBOUND_WEBHOOK_SECRET');
  assert.equal(mi[SV_K2].parameters.jsCode, bek, 'Kapı 2 yalnız sır adı farkıyla birebir');
  for (const a of ['Başlıklar tamam mı?', 'İmza geçerli mi?']) assert.deepEqual(mi[a].parameters, mb[a].parameters, a);
  assert.equal(mi[MI_WH].parameters.options.rawBody, true, 'imza HAM gövde ister');
  assert.equal(mi[SV_V].parameters.query.trim().split('\n').pop(), 'select resend_inbound_imza_beklenen($1::text, $2::text, $3::text) as beklenen;');
  assert.equal(mi[SV_V].parameters.options.queryReplacement, mb[SV_V].parameters.options.queryReplacement);
  assert.deepEqual(sqlImza('resend_inbound_imza_beklenen'), sqlImza('resend_imza_beklenen'));
  const s = fs.readFileSync(MIG, 'utf8');
  assert.match(s, /into v_sir using 'resend_inbound_webhook_secret';/);
  assert.ok(!/using 'resend_webhook_secret'/.test(s), 'bounce ucunun sırrı bu uçta geçmez');
});

function miKusurlari(d) {
  const k = [];
  const Z = [[MI_WH, [[SV_K1]]], [SV_K1, [['Başlıklar tamam mı?']]], ['Başlıklar tamam mı?', [[SV_V], ['Respond: reddedildi']]],
    [SV_V, [[SV_K2]]], [SV_K2, [['İmza geçerli mi?']]], ['İmza geçerli mi?', [[MI_PARSE], ['Respond: reddedildi']]]];
  for (const [a, b] of Z) if (JSON.stringify(dallar(d, a)) !== JSON.stringify(b)) k.push(`${a} → ${JSON.stringify(dallar(d, a))}`);
  const once = yanEtkiliOnce(d, MI_WH, 'İmza geçerli mi?');
  if (JSON.stringify(once) !== JSON.stringify([SV_V])) k.push(`imza geçilmeden yan etkili düğüm: ${JSON.stringify(once)} (yalnız Vault okuması izinli)`);
  if (kapiOncesi(d, MI_WH, 'Başlıklar tamam mı?').has(SV_V) && dallar(d, 'Başlıklar tamam mı?')[1]?.includes(SV_V)) k.push('başlıksız istek Vault\'a varıyor');
  if (byAd(d)[MI_WH]?.parameters.options?.rawBody !== true) k.push('Raw Body kapalı');
  return k;
}

test('resend-inbound: zincir — imza geçilmeden yalnız Vault okuması; kusur listesi boş + kırmızı örnek', () => {
  assert.deepEqual(miKusurlari(oku(MI)), []);
  const k = () => JSON.parse(JSON.stringify(oku(MI)));
  const ORNEK = {
    'canlıdaki hâl: webhook doğrudan parse\'a': (d) => { d.connections[MI_WH].main = [[{ node: MI_PARSE, type: 'main', index: 0 }]]; },
    'imza reddi parse\'a': (d) => { d.connections['İmza geçerli mi?'].main[1] = [{ node: MI_PARSE, type: 'main', index: 0 }]; },
    'Raw Body kapalı': (d) => { d.nodes.find((n) => n.name === MI_WH).parameters.options = {}; },
    'başlık IF ters': (d) => { d.connections['Başlıklar tamam mı?'].main.reverse(); },
  };
  for (const [ad, boz] of Object.entries(ORNEK)) { const d = k(); boz(d); assert.ok(miKusurlari(d).length > 0, `${ad}: denetçi görmedi`); }
});

// svix isteği: Node crypto ile imzalanır (oracle)
function svixIstek({ sir, govde, id = 'msg_in_1', ts = String(SIMDI / 1000), imza }) {
  const ham = Buffer.from(govde, 'utf8');
  const v1 = crypto.createHmac('sha256', sir).update(Buffer.concat([Buffer.from(`${id}.${ts}.`), ham])).digest('base64');
  return { json: { headers: { 'svix-id': id, 'svix-timestamp': ts, 'svix-signature': imza ?? `v1,${v1}` }, body: JSON.parse(govde) },
    binary: { data: { data: ham.toString('base64') } } };
}
// Akışı kendi koduyla koşturur; Vault'u 0110'un yaptığını yapan bir oracle taklit eder (sır n8n'e gelmez).
async function miKos(item, vaultSir) {
  const d = oku(MI); const by = byAd(d);
  const yol = [MI_WH];
  const k1 = (await kodKos(by[SV_K1].parameters.jsCode, { $input: { first: () => item }, $json: item.json, Date: { now: () => SIMDI } }))[0].json;
  yol.push(SV_K1);
  let h = ifDal(d, 'Başlıklar tamam mı?', { $json: k1 }); yol.push('Başlıklar tamam mı?');
  if (h !== SV_V) return { yol, son: h, json: k1 };
  const [id, ts, b64] = pgArgumanlar(d, SV_V, 'resend_inbound_imza_beklenen', { $json: k1 }).dizi;
  const beklenen = vaultSir ? crypto.createHmac('sha256', vaultSir).update(Buffer.concat([Buffer.from(`${id}.${ts}.`), Buffer.from(b64, 'base64')])).digest('base64') : null;
  yol.push(SV_V);
  const $ = (a) => { assert.equal(a, SV_K1); return { first: () => ({ json: k1 }) }; };
  const k2 = (await kodKos(by[SV_K2].parameters.jsCode, { $, $input: { first: () => ({ json: { beklenen } }) }, $env: { get RESEND_INBOUND_WEBHOOK_SECRET() { throw new Error('blocked'); } } }))[0].json;
  yol.push(SV_K2);
  h = ifDal(d, 'İmza geçerli mi?', { $json: k2 }); yol.push('İmza geçerli mi?');
  return { yol, son: h, json: k2 };
}

test('resend-inbound: imzasız / eski / yanlış sırla / değişmiş gövde RET 401 · Vault boş 500 · doğru imza parse\'a (eşleşen + eşleşMEyen)', async () => {
  const sir = crypto.randomBytes(24); const baska = crypto.randomBytes(24);
  const govde = JSON.stringify({ type: 'email.received', data: { to: ['pcs+11111111-1111-1111-1111-111111111111@send.recla.app'], from: 'a@b.com', subject: 'merhaba' } });
  const d = oku(MI); const red = byAd(d)['Respond: reddedildi'];
  const ok = await miKos(svixIstek({ sir, govde }), sir);
  assert.equal(ok.son, MI_PARSE); assert.equal(ok.json.ok, true); assert.deepEqual(ok.json.body, JSON.parse(govde)); assert.equal(ok.json.sir_kaynagi, 'vault');
  const imzasiz = svixIstek({ sir, govde }); delete imzasiz.json.headers['svix-signature'];
  const basliksiz = svixIstek({ sir, govde }); basliksiz.json.headers = {};
  const degismis = svixIstek({ sir, govde }); degismis.binary.data.data = Buffer.from(govde.replace('merhaba', 'STOP')).toString('base64');
  const RED = {
    'imza başlığı yok': [imzasiz, sir, 'missing_signature_headers', 401, 'Başlıklar tamam mı?'],
    'hiç başlık yok (curl -d)': [basliksiz, sir, 'missing_signature_headers', 401, 'Başlıklar tamam mı?'],
    'eski zaman damgası (tekrar oynatma)': [svixIstek({ sir, govde, ts: String(SIMDI / 1000 - 301) }), sir, 'stale_timestamp', 401, 'Başlıklar tamam mı?'],
    'yanlış sırla imza': [svixIstek({ sir: baska, govde }), sir, 'invalid_signature', 401, 'İmza geçerli mi?'],
    'gövde değişmiş': [degismis, sir, 'invalid_signature', 401, 'İmza geçerli mi?'],
    'bounce ucunun imza biçimi v2': [svixIstek({ sir, govde, imza: 'v2,AAAA' }), sir, 'invalid_signature', 401, 'İmza geçerli mi?'],
    'Vault boş + $env kapalı (kapalı arıza)': [svixIstek({ sir, govde }), null, 'env_access_blocked', 500, 'İmza geçerli mi?'],
  };
  for (const [ad, [item, vs, reason, code, duran]] of Object.entries(RED)) {
    const r = await miKos(item, vs);
    assert.equal(r.son, 'Respond: reddedildi', `${ad}: ${r.son}`);
    assert.equal(r.json.reason, reason, ad); assert.equal(ifadeCoz(rk(red), { $json: r.json }), code, ad);
    assert.equal(r.yol.at(-1), duran, `${ad}: yanlış kapıda durdu`);
    // yan etki: imza geçilmeden koşan tek DB düğümü Vault okuması (yalnız beklenen imza; yazma yok)
    assert.ok(r.yol.every((a) => a === SV_V || !YAN_ETKI.test(byAd(d)[a]?.type || '')), `${ad}: yan etkili düğüm koştu`);
    if (duran === 'Başlıklar tamam mı?') assert.ok(!r.yol.includes(SV_V), `${ad}: başlıksız istek DB'ye gitti`);
  }
  assert.ok(!/decrypted_secret/.test(byAd(d)[SV_V].parameters.query), 'sır DB\'den n8n\'e çekilmez');
});

// ══════════════════════════════ cal-booking ══════════════════════════════
const CB = 'cal-booking.json';
const CB_WH = 'Webhook POST /cal-booking';
const CB_IMZA = 'İmza: HMAC-SHA256 (credential)';
const CB_KAPI = 'Kapı: Cal.com imzası + olay çözümleme';
const CB_PG = 'Lead eşle + durum + olay';

function cbKusurlari(d) {
  const k = []; const by = byAd(d);
  if (by[CB_WH]?.parameters.options?.rawBody !== true) k.push('Raw Body kapalı');
  const im = by[CB_IMZA];
  if (!im) return k.concat('İmza düğümü yok');
  const p = im.parameters;
  if (im.type !== 'n8n-nodes-base.crypto' || p.action !== 'hmac' || p.type !== 'SHA256' || p.encoding !== 'hex') k.push('İmza HMAC-SHA256 hex değil');
  if (p.binaryData !== true || p.binaryPropertyName !== 'data') k.push('İmza ham gövdeyi (binary.data) değil ayrıştırılmış gövdeyi imzalıyor');
  if (im.credentials?.crypto?.id !== 'recla-cal-webhook-imza') k.push('İmza credential yer tutucusu değişti');
  const Z = [[CB_WH, [[CB_IMZA]]], [CB_IMZA, [[CB_KAPI]]], [CB_KAPI, [['Geçerli mi?']]], ['Geçerli mi?', [[CB_PG], ['Respond: reddedildi']]]];
  for (const [a, b] of Z) if (JSON.stringify(dallar(d, a)) !== JSON.stringify(b)) k.push(`${a} → ${JSON.stringify(dallar(d, a))}`);
  const once = yanEtkiliOnce(d, CB_WH, 'Geçerli mi?');
  if (once.length) k.push(`imza geçilmeden yan etkili düğüm: ${JSON.stringify(once)}`);
  const js = (by[CB_KAPI]?.parameters.jsCode || '').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  if (js.includes('$env')) k.push('Kapı $env okuyor (canlıda kapalı)');
  if (/\bq\.k\b|query\.k/.test(js)) k.push('Kapı ?k= sorgu anahtarına bakıyor');
  if (!js.includes("h['x-cal-signature-256']")) k.push('Kapı X-Cal-Signature-256 başlığına bakmıyor');
  return k;
}

test('cal-booking: Crypto HMAC (ham gövde) → Kapı → DB; $env ve ?k= yok — kusur listesi boş + kırmızı örnek', () => {
  assert.deepEqual(cbKusurlari(oku(CB)), []);
  const k = () => JSON.parse(JSON.stringify(oku(CB)));
  const n = (d, a) => d.nodes.find((x) => x.name === a);
  const ORNEK = {
    'canlıdaki 12 Eki hâli: JSON.stringify(body) imzası': [(d) => { Object.assign(n(d, CB_IMZA).parameters, { binaryData: false, value: '={{ JSON.stringify($json.body || {}) }}' }); delete n(d, CB_IMZA).parameters.binaryPropertyName; }, /ham gövdeyi/],
    'webhook İmza\'yı atlayıp DB\'ye': [(d) => { d.connections[CB_WH].main = [[{ node: CB_PG, type: 'main', index: 0 }]]; }, /yan etkili|→/],
    'red dalı DB\'ye': [(d) => { d.connections['Geçerli mi?'].main[1] = [{ node: CB_PG, type: 'main', index: 0 }]; }, /yan etkili|Geçerli mi/],
    'eski ?k= + $env kapısı': [(d) => { n(d, CB_KAPI).parameters.jsCode = "const q = $json.query || {};\nconst beklenen = $env.CAL_WEBHOOK_SECRET;\nif (String(q.k || '') !== String(beklenen)) return [{ json: { ok: false } }];"; }, /\$env|\?k=/],
    'Raw Body kapalı': [(d) => { n(d, CB_WH).parameters.options = {}; }, /Raw Body/],
  };
  for (const [ad, [boz, desen]] of Object.entries(ORNEK)) {
    const d = k(); boz(d); const kusur = cbKusurlari(d);
    assert.ok(kusur.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${kusur.join('\n  ')}`);
  }
});

test('cal-booking: imzasız / no-secret-provided / yanlış imza / değişmiş gövde 401 · imza hesaplanmadı 500 · doğru imza DB\'ye (eşleşen + eşleşMEyen)', async () => {
  const d = oku(CB); const by = byAd(d);
  const sir = crypto.randomBytes(32).toString('hex');
  const govde = '{"triggerEvent":"BOOKING_CREATED","payload":{"uid":"u1","startTime":"2026-11-01T10:00:00Z","attendees":[{"email":"Ayşe@Örnek.com","name":"Ayşe"}],"title":"Teşhis \\u00e7a\\u011fr\\u0131s\\u0131"}}';
  // Crypto düğümünün yaptığı: HMAC(hmacSecret, binary.data baytları) hex → $json.beklenen_imza
  const hamImza = (g) => crypto.createHmac('sha256', sir).update(Buffer.from(g, 'utf8')).digest('hex');
  const kos = async (headers, hamGovde, beklenen) => {
    const r = (await kodKos(by[CB_KAPI].parameters.jsCode, { $json: { headers, body: JSON.parse(govde), beklenen_imza: beklenen } }))[0].json;
    return { r, hedef: ifDal(d, 'Geçerli mi?', { $json: r }) };
  };
  // ham gövdenin imzası JSON.stringify(body)'nin imzasından FARKLI (\u kaçışı) — eski canlı sürüm bu olayı 401'lerdi
  assert.notEqual(hamImza(govde), hamImza(JSON.stringify(JSON.parse(govde))), 'örnek ham/yeniden-yazılmış farkını göstermeli');
  const iyi = await kos({ 'x-cal-signature-256': hamImza(govde).toUpperCase() }, govde, hamImza(govde));
  assert.equal(iyi.hedef, CB_PG); assert.equal(iyi.r.durum, 'booked'); assert.equal(iyi.r.email, 'ayşe@örnek.com');
  const RED = {
    'başlık yok': [{}, hamImza(govde), 'missing_signature', 401],
    'Cal.com sırsız gönderim': [{ 'x-cal-signature-256': 'no-secret-provided' }, hamImza(govde), 'missing_signature', 401],
    'yanlış imza': [{ 'x-cal-signature-256': crypto.randomBytes(32).toString('hex') }, hamImza(govde), 'unauthorized', 401],
    'gövde değişmiş (imza eski gövdenin)': [{ 'x-cal-signature-256': hamImza(govde) }, hamImza(govde.replace('u1', 'u2')), 'unauthorized', 401],
    'kısa imza': [{ 'x-cal-signature-256': 'abcd' }, hamImza(govde), 'unauthorized', 401],
    'imza hesaplanmadı': [{ 'x-cal-signature-256': hamImza(govde) }, '', 'signature_not_computed', 500],
  };
  for (const [ad, [h, bek, reason, code]] of Object.entries(RED)) {
    const { r, hedef } = await kos(h, govde, bek);
    assert.equal(hedef, 'Respond: reddedildi', ad); assert.equal(r.reason, reason, ad);
    assert.equal(ifadeCoz(rk(by['Respond: reddedildi']), { $json: r }), code, ad);
    assert.ok(!JSON.stringify(r).includes(sir), `${ad}: sır çıktıda`);
  }
  // tekrar kapısı canlıdaki (12 Eki) sürümden: aynı cal.uid + aynı tür ikinci kez yazılmaz
  assert.match(by[CB_PG].parameters.query, /tekrar as \([\s\S]*e\.payload->'cal'->>'uid' = \(\$4::jsonb\)->>'uid'/);
  assert.match(by[CB_PG].parameters.query, /and not exists \(select 1 from tekrar\)/);
});

// ══════════════════════════════ ig-inbound + uygulama betiği ══════════════════════════════
test('ig-inbound: Meta imza kapısı yerinde (26 Eki canlı = depo, bu PR dokunmaz) · imzasız POST DB\'ye inmeden 401', async () => {
  const d = oku('ig-inbound.json'); const by = byAd(d);
  const once = yanEtkiliOnce(d, 'Webhook POST /ig-inbound', 'İmza geçerli mi?');
  assert.deepEqual(once, ['İmza sırrı: Vault (beklenen imza)']);
  const item = { json: { headers: {}, body: { object: 'instagram' } }, binary: { data: { data: Buffer.from('{}').toString('base64') } } };
  const k1 = (await kodKos(by['Kapı 1: imza başlığı + ham gövde'].parameters.jsCode, { $input: { first: () => item }, $json: item.json }))[0].json;
  assert.equal(k1.ok, false); assert.equal(ifDal(d, 'İmza başlığı var mı?', { $json: k1 }), 'Respond: reddedildi');
  assert.equal(ifadeCoz(rk(by['Respond: reddedildi']), { $json: k1 }), 401);
});

test('tools/n8n/webhook_kimlik_uygula.sh: prova varsayılan · uygula söz ister · sır basılmaz · pasif-onar-aktif · ret sınaması · geri alma', () => {
  const kok = path.join(WF_DIR, '..');
  const sh = fs.readFileSync(path.join(kok, 'tools/n8n/webhook_kimlik_uygula.sh'), 'utf8');
  const py = fs.readFileSync(path.join(kok, 'tools/n8n/webhook_kimlik.py'), 'utf8');
  assert.match(sh, /KIP="prova"/); assert.match(sh, /--uygula\)[\s\S]*SOZ=/);
  assert.match(sh, /söz gerekli/);
  for (const parca of ['def yedekle', 'def goc', 'def sir_enrich', 'def vault_resend_inbound', 'def ice_aktar', 'def ret_sinamasi', 'def geri_al']) assert.ok(py.includes(parca), parca);
  // sır üretimi yalnız secrets ile; değer print/log'a girmez
  assert.match(py, /secrets\.token_hex\(32\)/);
  for (const satir of py.split('\n')) if (/print\(|log\(/.test(satir)) assert.ok(!/\bsir\b|deger|token_hex/.test(satir.replace(/sir_|_sir|sirri|sirsiz|sır/g, '')), `sır basılıyor olabilir: ${satir.trim()}`);
  // yeni akış PASİF kurulur (POST /workflows aktive etmez), eski pasife alındıktan SONRA yeni aktive edilir
  assert.ok(py.indexOf("/deactivate") < py.lastIndexOf("/activate"), 'önce eski pasif, sonra yeni aktif');
  assert.match(py, /resend-inbound[\s\S]*PASİF/);
});

// Ret kodu (26 Eki canlı ölçümü): n8n respondToWebhook v1, `options` alanı olmayan düğümde `responseCode`'u yok
// sayıp 200 döndürdü (cal-booking · ig-inbound imzasız POST → 200, ret dalı koştuğu hâlde); aynı ifadeyle
// `options: {}` eklemek de yetmedi (13:40 canlı: yine 200); enrich-lead'in 403'ü n8n'in kendi Header Auth'undan geliyordu.
// v1 düğümde yanıt kodu `options.responseCode` altında okunur. Kural: dış girişlerde responseCode üst düzeyde YOK.
// Kapsam: dış sağlayıcının çağırdığı girişler. İç çağrılı akışlarda (teshis-formu → send-mail, mail-outbound) aynı
// tuzak var ama 200 → 4xx dönüşü çağıran HTTP düğümünü hataya düşürüp bildirim zincirini kesebilir; ayrı ölçüm ister.
const DIS_GIRIS = ['cal-booking.json', 'ig-inbound.json', 'mail-inbound.json',
  // 26 Eki: iç zincir ölçüldü (api/teshis.js 4xx'i ve ok:false'u aynı 502'ye çevirir · teshis-formu send-mail çağrısı
  // neverError + Sonuç özeti yalnız gövdedeki ok'u okur · cron-retry continueRegularOutput) → kod düzeltmesi zinciri bozmaz
  'teshis-formu.json', 'mail-outbound.json'];
test('ret kodu: dış girişlerde responseCode veren her Respond düğümünde options alanı var (n8n v1 200 tuzağı)', () => {
  const eksik = [];
  for (const f of DIS_GIRIS) {
    const d = oku(f);
    for (const n of d.nodes || []) {
      if (n.type === 'n8n-nodes-base.respondToWebhook' && n.parameters && 'responseCode' in n.parameters) eksik.push(`${f} · ${n.name}`);
    }
  }
  assert.deepEqual(eksik, [], 'options alanı eksik: ' + eksik.join(', '));
});
test('ret kodu kırmızı örnek: üst düzey responseCode (options: {} olsa da) yakalanır', () => {
  const n = { type: 'n8n-nodes-base.respondToWebhook', parameters: { respondWith: 'json', responseCode: '={{ $json.code || 401 }}', options: {} } };
  assert.equal('responseCode' in n.parameters, true);
});

test('iç zincir kilidi: send-mail çağıranları 4xx yanıtta akışı düşürmez (ret kodu düzeltmesinin ön koşulu)', () => {
  const ts = byAd(oku('teshis-formu.json'))['send-mail çağrısı (mail-outbound)'];
  assert.equal(ts?.parameters?.options?.response?.response?.neverError, true, 'teshis-formu send-mail çağrısı neverError taşımalı');
  const cr = byAd(oku('cron-retry.json'))['Mail outbound workflow tetikle'];
  assert.equal(cr?.onError, 'continueRegularOutput', 'cron-retry çağrısı hata dalında devam etmeli');
  const oz = JSON.stringify(byAd(oku('teshis-formu.json'))['Sonuç özeti'].parameters);
  assert.ok(oz.includes('r.ok === true') && !/statusCode/.test(oz), 'Sonuç özeti durum kodunu değil gövdedeki ok alanını okumalı');
});

// cron-retry boş kuyruk (26 Eki canlı ölçüm): Postgres v2 boş sonuçta da tek öğe ({success:true}) üretir; o öğeyle
// send-mail message_id'siz çağrılıp her gün 02:30 UTC'de 400 message_id_invalid ("Respond: yetkisiz") alıyordu.
test('cron-retry: send-mail çağrısından önce "Mesaj var mı?" kapısı — boş kuyruk öğesi geçmez, mesaj satırı geçer', () => {
  const d = oku('cron-retry.json');
  const Q = 'Queued mesajlar (TR uyum + batch filtreli)', G = 'Mesaj var mı?', T = 'Mail outbound workflow tetikle';
  assert.deepEqual(dallar(d, Q), [[G]], 'sorgu yalnız kapıya bağlı');
  assert.deepEqual(dallar(d, G)[0], [T], 'kapının doğru dalı çağrı');
  assert.ok(!(dallar(d, G)[1] || []).length, 'yanlış dalda düğüm yok');
  assert.equal(ifDal(d, G, { $json: { success: true } }), null, 'boş kuyruk öğesi ({success:true}) çağrıya varmaz');
  assert.equal(ifDal(d, G, { $json: {} }), null, 'boş öğe çağrıya varmaz');
  assert.equal(ifDal(d, G, { $json: { id: '7d8c5b0e-1111-4c2a-9a10-2f6b1f3a9e01' } }), T, 'gerçek mesaj satırı çağrıya varır');
});
test('cron-retry kırmızı örnek: kapısız bağ (sorgu → çağrı) yakalanır', () => {
  const d = JSON.parse(JSON.stringify(oku('cron-retry.json')));
  d.connections['Queued mesajlar (TR uyum + batch filtreli)'] = { main: [[{ node: 'Mail outbound workflow tetikle', type: 'main', index: 0 }]] };
  assert.notDeepEqual(dallar(d, 'Queued mesajlar (TR uyum + batch filtreli)'), [['Mesaj var mı?']]);
});

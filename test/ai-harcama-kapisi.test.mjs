// =============================================================================
// G20 · YAPAY ZEKÂ HARCAMA KAPISI (6 Eki 2026) — claude-proxy harcama-kapisi.js + model-rol.js tavanları +
// n8n cron-followup kapısı + 0102 göçü sabitleri. Kırmızı örnekler: kill switch kapalı · koşu tavanı dolu ·
// $ tavanı dolu · karar okunamıyor → model isteği 0.
//   node --test test/ai-harcama-kapisi.test.mjs
// Veritabanı tarafı (gerçek PG16, eşzamanlılık dahil): supabase/tests/ai_harcama_sinama.py
//
// Kaynak izi: a0GjG6td ASR:5427-5432 "boundaries hard limits … audit everything … kill switch … log in to somewhere"
//   lX9YlG3M ASR:226-227 · :394-395 "cost per run" · :567-570 "max tokens" · YV7bVCQO ASR:48 "temporarily to 1"
//   HGrVMaJI ASR:9 "controlled from one place"
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { HarcamaRetHatasi, harcamaKapisiKur } from '../supabase/functions/claude-proxy/harcama-kapisi.js';
import {
  FIYAT_TARIFE, GUNLUK_TAVAN_USD, HAIKU, ISTEK_TAVAN_USD, KOSU_ISTEK_TAVANI, MAX_TOKENS_TAVANI, OPUS,
  PLATFORM_GUNLUK_TAVAN_USD, ROLLER, SONNET, istekEnKotuUsd, maliyetUsd, rolIstegi,
} from '../supabase/functions/claude-proxy/model-rol.js';
import { oku, kodKos } from './n8n-taklit.mjs';

const INDEX = fs.readFileSync(new URL('../supabase/functions/claude-proxy/index.ts', import.meta.url), 'utf8');
const GOC = fs.readFileSync(new URL('../supabase/migrations/0102_ai_harcama_kapisi.sql', import.meta.url), 'utf8');

// ── sahte veritabanı (rpc) + sahte Anthropic istemcisi ──────────────────────────────────────────────
function duzenek({ karar = { izin: true, sebep: null, kosu_id: 101 }, rpcHata = null, rpcAtar = false, kayitHata = null } = {}) {
  const cagri = { rpc: [], create: 0, stream: 0, kayit: [], gunluk: [] };
  const rpc = async (ad, p) => {
    cagri.rpc.push({ ad, p });
    if (ad === 'ai_kosu_ac') {
      if (rpcAtar) throw new Error('ağ yok');
      if (rpcHata) return { data: null, error: { message: rpcHata } };
      return { data: [karar], error: null };
    }
    if (ad === 'ai_istek_kaydet') {
      cagri.kayit.push(p);
      return kayitHata ? { data: null, error: { message: kayitHata } } : { data: 9001, error: null };
    }
    throw new Error(`beklenmeyen rpc: ${ad}`);
  };
  let saat = 1000;
  const kapi = harcamaKapisiKur({ rpc, saat: () => (saat += 250), gunluk: (o) => cagri.gunluk.push(o) });
  const usage = { input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  const istemci = {
    messages: {
      create: async (req) => { cagri.create++; return { content: [{ type: 'text', text: 'ok' }], usage, model: req.model }; },
      stream: (req) => {
        cagri.stream++;
        const olaylar = [
          { type: 'message_start', message: { usage: { input_tokens: 2000, output_tokens: 1 } } },
          { type: 'content_block_delta', delta: { type: 'text_delta', text: 'merhaba' } },
          { type: 'message_delta', usage: { output_tokens: 300 } },
          { type: 'message_stop' },
        ];
        return { async *[Symbol.asyncIterator]() { for (const o of olaylar) yield o; }, abort() { return 'durdu'; } };
      },
    },
  };
  return { kapi, istemci, cagri };
}
const sohbet = { yol: 'chat', ownerId: 'o-1', plan: 'pro', rol: 'sohbet', maxTokens: 8000 };
const istek = (k = {}) => ({ ...rolIstegi('sohbet', { maxTokens: 8000 }), messages: [], ...k });

// ── KIRMIZI: izin yok → model isteği 0 ─────────────────────────────────────────────────────────────
for (const sebep of ['ai_kill_switch', 'gunluk_kosu_tavani', 'isletme_gunluk_tavan', 'platform_gunluk_tavan', 'istek_tavani']) {
  test(`kırmızı · ${sebep} → istemci yok, Anthropic isteği 0, ret günlüğe`, async () => {
    const { kapi, istemci, cagri } = duzenek({ karar: { izin: false, sebep, kosu_id: null } });
    assert.equal(await kapi.ac(istemci, sohbet), null);
    assert.equal(cagri.create + cagri.stream, 0);
    assert.deepEqual(cagri.gunluk.map((g) => g.sebep), [sebep]);
  });
}

test('kırmızı · karar okunamıyor (rpc hatası / ağ yok / boş cevap) → fail-closed, istek 0', async () => {
  for (const ayar of [{ rpcHata: 'function ai_kosu_ac does not exist' }, { rpcAtar: true }, { karar: null }, { karar: { izin: true, kosu_id: null } }]) {
    const { kapi, istemci, cagri } = duzenek(ayar);
    assert.equal(await kapi.ac(istemci, sohbet), null, JSON.stringify(ayar));
    assert.equal(cagri.create, 0);
  }
});

test('kırmızı · K41 istemci yok (bayrak kapalı) → kapı veritabanına bile sormaz', async () => {
  const { kapi, cagri } = duzenek();
  assert.equal(await kapi.ac(null, sohbet), null);
  assert.equal(cagri.rpc.length, 0);
});

// ── izin → tek koşu, istek başına maliyet kaydı ───────────────────────────────────────────────────
test('izin: ai_kosu_ac parametreleri tek yerden (plan tavanı · platform tavanı · max tokens · en kötü $)', async () => {
  const { kapi, istemci, cagri } = duzenek();
  await kapi.ac(istemci, { yol: 'onboard', ownerId: 'o-2', plan: 'business', rol: 'plan', maxTokens: 64000 });
  const p = cagri.rpc[0].p;
  assert.equal(cagri.rpc[0].ad, 'ai_kosu_ac');
  assert.equal(p.p_owner_id, 'o-2');
  assert.equal(p.p_yol, 'onboard');
  assert.equal(p.p_model, OPUS);
  assert.equal(p.p_max_tokens, 32000, '64.000 isteyen plan rolü Opus tavanına (32.000) kırpılır');
  assert.equal(p.p_isletme_tavan_usd, GUNLUK_TAVAN_USD.business);
  assert.equal(p.p_platform_tavan_usd, PLATFORM_GUNLUK_TAVAN_USD);
  assert.equal(p.p_istek_en_kotu_usd, 0.64);
  // bilinmeyen plan → en düşük tavan
  const b = duzenek();
  await b.kapi.ac(b.istemci, { ...sohbet, plan: 'yok-boyle-plan' });
  assert.equal(b.cagri.rpc[0].p.p_isletme_tavan_usd, GUNLUK_TAVAN_USD.free);
});

test('izin: create → Anthropic 1 + ai_istek_kaydet 1 (resmi fiyatla $, kosu_id, sonuç, süre)', async () => {
  const { kapi, istemci, cagri } = duzenek();
  const a = await kapi.ac(istemci, sohbet);
  const res = await a.messages.create(istek());
  assert.equal(res.content[0].text, 'ok');
  assert.equal(cagri.create, 1);
  assert.equal(cagri.kayit.length, 1);
  const k = cagri.kayit[0];
  assert.equal(k.p_kosu_id, 101);
  assert.equal(k.p_owner_id, 'o-1');
  assert.equal(k.p_yol, 'chat');
  assert.equal(k.p_model, SONNET);
  assert.equal(k.p_sonuc, 'tamam');
  assert.equal(k.p_usd, maliyetUsd({ input_tokens: 1000, output_tokens: 500 }, SONNET));
  assert.equal(k.p_usd, 0.007); // 1000×2 + 500×10 = 7000 / 1M
  assert.ok(k.p_sure_ms > 0);
  // izin listesi: yalnız bu parametreler, jeton dört sayı (model cevabı/usage ham nesnesi gitmez)
  assert.deepEqual(Object.keys(k).sort(), ['p_jeton', 'p_kosu_id', 'p_model', 'p_owner_id', 'p_sonuc', 'p_sure_ms', 'p_usd', 'p_yol']);
  assert.deepEqual(k.p_jeton, { girdi: 1000, onbellek_yazma: 0, onbellek_okuma: 0, cikti: 500 });
});

test('stream: olaylar aynen geçer, usage olaylardan toplanır, bitince tek kayıt', async () => {
  const { kapi, istemci, cagri } = duzenek();
  const a = await kapi.ac(istemci, sohbet);
  const s = a.messages.stream(istek(), { signal: undefined });
  const tipler = [];
  for await (const ev of s) tipler.push(ev.type);
  assert.deepEqual(tipler, ['message_start', 'content_block_delta', 'message_delta', 'message_stop']);
  assert.equal(s.abort(), 'durdu', 'akışın kendi yöntemleri geçer');
  assert.equal(cagri.kayit.length, 1);
  assert.equal(cagri.kayit[0].p_sonuc, 'tamam');
  assert.equal(cagri.kayit[0].p_usd, maliyetUsd({ input_tokens: 2000, output_tokens: 300 }, SONNET));
});

test('stream: tüketici erken çıkarsa (break) kayıt yine yazılır, sonuç "yarida"', async () => {
  const { kapi, istemci, cagri } = duzenek();
  const a = await kapi.ac(istemci, sohbet);
  for await (const ev of a.messages.stream(istek())) { if (ev.type === 'message_start') break; }
  assert.equal(cagri.kayit.length, 1);
  assert.equal(cagri.kayit[0].p_sonuc, 'yarida');
  assert.equal(cagri.kayit[0].p_usd, maliyetUsd({ input_tokens: 2000, output_tokens: 1 }, SONNET));
});

test('create hata verirse kayıt "hata" yazılır ve hata yukarı geçer', async () => {
  const { kapi, cagri } = duzenek();
  const bozuk = { messages: { create: async () => { throw new Error('529 overloaded'); } } };
  const a = await kapi.ac(bozuk, sohbet);
  await assert.rejects(a.messages.create(istek()), /529/);
  assert.equal(cagri.kayit[0].p_sonuc, 'hata');
});

// ── koşu sınırları: model · max_tokens · istek sayısı ───────────────────────────────────────────
test('kırmızı · koşu açılan modelden başka model / daha büyük max_tokens → HarcamaRetHatasi, istek 0', async () => {
  const { kapi, istemci, cagri } = duzenek();
  const a = await kapi.ac(istemci, sohbet);
  await assert.rejects(a.messages.create(istek({ model: OPUS })), (e) => e instanceof HarcamaRetHatasi && e.sebep === 'model_kosu_disi');
  await assert.rejects(a.messages.create(istek({ max_tokens: 8001 })), (e) => e.sebep === 'max_tokens_kosu_disi');
  await assert.rejects(a.messages.create(istek({ max_tokens: undefined })), (e) => e.sebep === 'max_tokens_kosu_disi');
  assert.throws(() => a.messages.stream(istek({ model: HAIKU })), (e) => e.sebep === 'model_kosu_disi');
  assert.equal(cagri.create + cagri.stream, 0);
});

test(`kırmızı · koşu başı en çok ${KOSU_ISTEK_TAVANI} istek (lX9YlG3M :394-395 cost per run)`, async () => {
  const { kapi, istemci, cagri } = duzenek();
  const a = await kapi.ac(istemci, sohbet);
  for (let i = 0; i < KOSU_ISTEK_TAVANI; i++) await a.messages.create(istek());
  await assert.rejects(a.messages.create(istek()), (e) => e.sebep === 'kosu_istek_tavani');
  assert.equal(cagri.create, KOSU_ISTEK_TAVANI);
  assert.equal(KOSU_ISTEK_TAVANI, 2);
  assert.match(INDEX, /for \(let iter = 0; iter < 2; iter\+\+\)/, '/chat araç döngüsü 2 tur (tavanın dayanağı)');
});

test('kırmızı · koşu kaydı yazılamazsa sonraki koşu açılmaz (denetimsiz harcama yok)', async () => {
  const { kapi, istemci, cagri } = duzenek({ kayitHata: 'permission denied' });
  const a = await kapi.ac(istemci, sohbet);
  await a.messages.create(istek());
  assert.equal(await kapi.ac(istemci, sohbet), null);
  assert.equal(cagri.gunluk.at(-1).sebep, 'kayit_yazilamadi');
  assert.equal(cagri.create, 1);
});

// ── model-rol.js tavanları (tek yer) ↔ 0102 ────────────────────────────────────────────────────────
test('max tokens: her rol tavanın altında, istek başı en kötü $ ≤ ISTEK_TAVAN_USD, SQL kopyası aynı', () => {
  for (const [rol, r] of Object.entries(ROLLER)) {
    for (const mt of [1, 400, 8000, 64000, 1e6]) {
      const q = rolIstegi(rol, { maxTokens: mt });
      assert.ok(q.max_tokens <= MAX_TOKENS_TAVANI[r.model], `${rol} ${mt} → ${q.max_tokens}`);
      assert.ok(istekEnKotuUsd(q.model, q.max_tokens) <= ISTEK_TAVAN_USD, `${rol} ${mt}`);
    }
  }
  assert.equal(rolIstegi('sohbet', { maxTokens: 8000 }).max_tokens, 8000, '/chat bugünkü sınırı korunur');
  assert.equal(rolIstegi('plan', { maxTokens: 64000 }).max_tokens, 32000);
  assert.equal(rolIstegi('taslak', { maxTokens: 400 }).max_tokens, 400);
  assert.equal(istekEnKotuUsd(OPUS, 32000), 0.64);
  const sql = GOC.match(/v_istek_tavan numeric := ([0-9.]+);/);
  assert.ok(sql, '0102 v_istek_tavan yok');
  assert.equal(Number(sql[1]), ISTEK_TAVAN_USD);
});

test('0102: başlangıç değerleri (kill switch açık · koşu tavanı 1) · fail-closed · kiracıya yetki yok', () => {
  assert.match(GOC, /\('ai_harcama_enabled',\s+'true'::jsonb/);
  assert.match(GOC, /\('ai_gunluk_kosu_tavani', '1'::jsonb/);
  assert.match(GOC, /when coalesce\(v_acik, 'false'::jsonb\) <> 'true'::jsonb\s+then 'ai_kill_switch'/);
  assert.match(GOC, /else 0 end;/, 'tavan sayı değilse 0 → ret');
  for (const f of ['ai_kosu_ac', 'ai_istek_kaydet', 'ai_harcama_ozet', 'recla_kill_switch']) {
    assert.match(GOC, new RegExp(`revoke all on function ${f}\\([^)]*\\)\\s+from public, anon, authenticated;`), f);
    assert.match(GOC, new RegExp(`grant execute on function ${f}\\([^)]*\\)\\s+to service_role;`), f);
  }
  // Düğmeler #147 teshis_anahtari deseni: kiracı çağırır ama içeride PCS yönetici + aal2 (a0GjG6td :5431-5432 "2fa or mfa")
  for (const f of ['ai_harcama_anahtari', 'ai_kosu_tavani_ayarla']) {
    assert.match(GOC, new RegExp(`grant execute on function ${f}\\([^)]*\\)\\s+to authenticated, service_role;`), f);
    const govde = GOC.slice(GOC.indexOf(`create or replace function ${f}(`), GOC.indexOf('end $$;', GOC.indexOf(`create or replace function ${f}(`)));
    assert.match(govde, /if not pcs_yonetici_mi\(\) then\s+raise exception [^;]+errcode = '42501';/, f);
    assert.match(govde, /if coalesce\(auth\.jwt\(\) ->> 'aal', ''\) <> 'aal2' then\s+raise exception [^;]+errcode = '42501';/, f);
  }
  // Tek panik düğmesi: recla_kill_switch kapatırken #147 teshis_enabled + ai_harcama_enabled de kapanır
  assert.match(GOC, /or \(not p_acik and f\.key in \('teshis_enabled', 'ai_harcama_enabled'\)\)/);
  // 0055 kısıtındaki dört anahtar + #147'nin teshis_enabled'ı korunur (iki göç hangi sırayla uygulanırsa uygulansın)
  const kisit = GOC.match(/add constraint platform_flags_bilinen_anahtar\s+check \(key in \(([^)]*)\)\);/);
  assert.ok(kisit, 'bilinen anahtar kısıtı');
  for (const k of ['send_enabled', 'outreach_engine_enabled', 'call_engine_enabled', 'lead_search_enabled', 'teshis_enabled',
    'ai_harcama_enabled', 'ai_gunluk_kosu_tavani']) assert.ok(kisit[1].includes(`'${k}'`), k);
  assert.doesNotMatch(GOC, /recla_ai_kill_switch|recla_ai_kosu_tavani/, 'ikinci düğme yok');
});

// ── claude-proxy: kill switch girişli yöneticide · Gemini (işletme anahtarı) de durur ───────────────
test('kill switch düğmesi yalnız girişli yönetici: /admin/ai-kill, JWT + veritabanı yönetici kapısından SONRA', () => {
  const bas = INDEX.indexOf('async function handleAdmin(');
  const yonetici = INDEX.indexOf('if (yonetici !== true) return err("not an admin", 403);', bas);
  // Kontrol yalnız domain sahibi hesap (19 Kas): kodda e-posta listesi yok, kapı pcs_yonetici_mi (0098 + 0112)
  assert.doesNotMatch(INDEX, /SUPER_ADMIN_EMAILS/, 'kodda yönetici e-posta listesi var');
  assert.match(INDEX.slice(bas, yonetici), /userClient\.rpc\("pcs_yonetici_mi"\)/, 'kapı veritabanı yönetici kaydına bakmıyor');
  const dugme = INDEX.indexOf('if (resource === "ai-kill") {', bas);
  assert.ok(bas > 0 && yonetici > bas && dugme > yonetici, 'ai-kill bloğu yönetici kapısından sonra değil');
  const blok = INDEX.slice(dugme, INDEX.indexOf('if (resource === "upgrade-requests")', dugme));
  // Çevirme KULLANICI jetonuyla (veritabanı PCS yönetici + aal2 denetler); service anahtarıyla çevirme yok.
  assert.match(blok, /userClient\.rpc\("ai_harcama_anahtari", \{ p_acik: body\.acik, p_sebep: sebep \}\)/);
  assert.match(blok, /userClient\.rpc\("ai_kosu_tavani_ayarla", \{ p_tavan: body\.kosu_tavani, p_sebep: sebep \}\)/);
  assert.match(blok, /cagri\.error\.code === "42501" \? 403 : 500/);
  assert.match(blok, /if \(!sebep\) return err\("sebep zorunlu", 400\)/);
  assert.doesNotMatch(blok, /admin\.rpc\("ai_(harcama_anahtari|kosu_tavani_ayarla)"/);
  assert.equal((INDEX.match(/"ai_harcama_anahtari"/g) || []).length, 1, 'anahtar başka yerden çevrilmez');
  assert.doesNotMatch(INDEX, /recla_ai_kill_switch|recla_ai_kosu_tavani/);
});

test('her doğrudan kapı çağrısı, ardından gelen isteğin rolü ve max_tokens\'ıyla aynı (yoksa çalışırken model/max_tokens reddi)', () => {
  const sat = INDEX.split('\n');
  let sayi = 0;
  sat.forEach((s, i) => {
    const m = s.match(/await anthropicKapi\("([a-zA-Z-]+)", \{[^\n]*rol: ("[a-z]+"|opts\.rol), maxTokens: ([^}]+?) \}/);
    if (!m || s.trim().startsWith('//')) return;
    sayi++;
    const sonra = sat.slice(i, i + 60).join('\n');
    if (m[2] === 'opts.rol') {
      assert.match(sonra, /rolIstegi\(opts\.rol, \{ maxTokens: opts\.maxTokens \?\? 1024 \}\)/, m[1]);
      assert.equal(m[3], 'opts.maxTokens ?? 1024');
      return;
    }
    const r = sonra.match(/rolIstegi\("([a-z]+)", \{ maxTokens: (\d+)/);
    assert.ok(r, `${m[1]}: ardından rolIstegi yok`);
    assert.deepEqual([r[1], r[2]], [m[2].slice(1, -1), m[3]], `${m[1]}: kapı rolü/max_tokens ≠ istek`);
  });
  assert.equal(sayi, 9);
});

function islev(imza) {
  const b = INDEX.indexOf(imza);
  assert.ok(b >= 0, imza);
  return INDEX.slice(b, INDEX.indexOf('\n}\n', b) + 2);
}
function geminiKur(acik) {
  const sayac = { fetch: 0 };
  const js = stripTypeScriptTypes(islev('async function geminiGenerate(') + '\n' + islev('async function* geminiChatStream('));
  const kayit = [];
  const fab = new Function('fetch', 'aiAcikMi', 'maskeKur', 'GEMINI_MODEL_FAST', 'console', 'geminiKaydet', 'geminiTavanIzin', 'GUNLUK_TAVAN_MESAJI',
    `${js}\nreturn { geminiGenerate, geminiChatStream };`);
  const maske = () => ({ kaydet() {}, metin: (x) => x, derin: (x) => x, akis: () => ({}), kapi: (x) => ({ metin: x, bozuk: 0 }) });
  const f = fab(async () => { sayac.fetch++; return new Response('{}', { status: 500 }); }, async () => acik, maske, 'm',
    { log() {}, warn() {}, error() {} }, async (...a) => { kayit.push(a); }, async () => true, 'tavan');
  return { ...f, sayac, kayit };
}
test('kırmızı · kill switch kapalı → işletme anahtarıyla Gemini isteği de 0 (geminiGenerate + geminiChatStream)', async () => {
  const k = geminiKur(false);
  assert.equal(await k.geminiGenerate({ user: 'u', apiKey: 'isletme' }), null);
  const olay = [];
  for await (const e of k.geminiChatStream({ model: 'm', systemInstruction: 's', contents: [], tools: [], apiKey: 'isletme' })) olay.push(e);
  assert.equal(k.sayac.fetch, 0);
  assert.match(olay[0].error, /kill switch/);
  const acik = geminiKur(true); // karşı örnek: açıkken istek gider (test boş değil)
  await acik.geminiGenerate({ user: 'u', apiKey: 'isletme' });
  assert.equal(acik.sayac.fetch, 1);
});

test('aiAcikMi fail-closed: hata · satır yok · ağ yok · "true" metni → false; yalnız value === true açık', async () => {
  const js = stripTypeScriptTypes(islev('async function aiAcikMi('));
  // KA22 (#162 · DKS §AO1): G20 istemcisi E3 yardımcısıyla (yoneticiIstemci = createClient + iz başlığı); sınamada aynı enjekte istemciye gider
  const kur = (cevap, bozuk = null) => new Function('createClient', 'SUPABASE_URL', 'SERVICE_KEY', 'console', 'geminiKayitBozuk', `const yoneticiIstemci = () => createClient(SUPABASE_URL, SERVICE_KEY);\n${js}\nreturn aiAcikMi;`)(
    () => ({ from: (t) => ({ select: () => ({ eq: (k, v) => ({ maybeSingle: async () => {
      assert.deepEqual([t, k, v], ['platform_flags', 'key', 'ai_harcama_enabled']);
      if (cevap === 'atar') throw new Error('ağ yok');
      return cevap;
    } }) }) }) }), 'u', 'k', { warn() {} }, bozuk);
  const durum = [];
  for (const c of [{ data: null, error: { message: 'relation missing' } }, { data: null, error: null }, 'atar',
    { data: { value: 'true' }, error: null }, { data: { value: false }, error: null }, { data: { value: true }, error: null }]) {
    durum.push(await kur(c)());
  }
  assert.deepEqual(durum, [false, false, false, false, false, true]);
  // G20: Gemini koşu kaydı yazılamamışsa bayrak açık olsa da kapalı (denetimsiz koşu yok)
  assert.equal(await kur({ data: { value: true }, error: null }, 'permission denied')(), false);
});

// ── n8n Cron Follow-up: Anthropic isteği yalnız kapının izin dalından ─────────────────────────────
test('n8n cron-followup: Anthropic düğümüne tek yol Kapı → izin=true dalı; değerler model-rol.js ile aynı', () => {
  const d = oku('cron-followup.json');
  const dugum = (ad) => d.nodes.find((n) => n.name === ad);
  const gelen = (ad) => Object.entries(d.connections).flatMap(([k, v]) => v.main.flatMap((dal, i) => dal.filter((h) => h.node === ad).map(() => `${k}#${i}`)));
  assert.deepEqual(gelen('Recla takip mesaji yaz'), ['AI koşu izinli mi?#0']);
  assert.deepEqual(gelen('AI koşu izinli mi?'), ['Kapı: AI koşu aç (0102)#0']);
  assert.deepEqual(gelen('Kapı: AI koşu aç (0102)'), ['Stale lead secimi (TR uyum filtreli)#0']);
  assert.deepEqual(gelen('Koşu kaydı (ai_istek_kaydet)'), ['Maliyet (resmi tarife)#0']);
  assert.deepEqual(gelen('messages.out (followup draft, drafted)'), ['Metin var mı?#0']);
  assert.equal((d.connections['AI koşu izinli mi?'].main[1] || []).length, 0, 'izin yoksa hiçbir düğüm');
  assert.equal(dugum('Recla takip mesaji yaz').onError, 'continueRegularOutput', 'hata da kayda düşer');
  const http = JSON.stringify(dugum('Recla takip mesaji yaz').parameters);
  const kapi = dugum('Kapı: AI koşu aç (0102)').parameters.query;
  const model = http.match(/model: '([^']+)'/)[1];
  const mt = Number(http.match(/max_tokens: (\d+)/)[1]);
  assert.match(kapi, new RegExp(`ai_kosu_ac\\(o\\.id, 'n8n-cron-followup', 'anthropic', '${model}', ${mt},`));
  const vaka = kapi.match(/case o\.plan when 'business' then ([0-9.]+) when 'pro' then ([0-9.]+) else ([0-9.]+) end,\s+([0-9.]+), ([0-9.]+)\)/);
  assert.ok(vaka, 'kapı sorgusu biçimi');
  assert.deepEqual(vaka.slice(1, 4).map(Number), [GUNLUK_TAVAN_USD.business, GUNLUK_TAVAN_USD.pro, GUNLUK_TAVAN_USD.free]);
  assert.equal(Number(vaka[4]), PLATFORM_GUNLUK_TAVAN_USD);
  assert.equal(Number(vaka[5]), istekEnKotuUsd(model, mt));
  assert.match(dugum('Koşu kaydı (ai_istek_kaydet)').parameters.query, new RegExp(`'n8n-cron-followup', '${model}'`));
});

test('n8n cron-followup maliyet düğümü: model-rol.js tarifesiyle aynı $, metin yoksa sonuç "hata"', async () => {
  const d = oku('cron-followup.json');
  const kod = d.nodes.find((n) => n.name === 'Maliyet (resmi tarife)').parameters.jsCode;
  const tarife = FIYAT_TARIFE['claude-sonnet-4-6'];
  const T = kod.match(/const T = \{ in: ([0-9.]+), cw: ([0-9.]+), cr: ([0-9.]+), out: ([0-9.]+) \};/);
  assert.deepEqual(T.slice(1).map(Number), [tarife.in, tarife.cw, tarife.cr, tarife.out]);
  const kos = (json) => kodKos(kod, { $json: json, $: () => ({ item: { json: { kosu_id: 7 } } }) });
  const usage = { input_tokens: 900, output_tokens: 250, cache_read_input_tokens: 100 };
  const iyi = await kos({ content: [{ text: 'Merhaba' }], usage });
  assert.equal(iyi.json.usd, maliyetUsd(usage, 'claude-sonnet-4-6'));
  assert.deepEqual(JSON.parse(JSON.stringify(iyi.json.jeton)), { girdi: 900, onbellek_yazma: 0, onbellek_okuma: 100, cikti: 250 });
  assert.deepEqual(Object.keys(iyi.json).sort(), ['jeton', 'kosu_id', 'metin', 'sonuc', 'usd'], 'izin listesi');
  assert.equal(iyi.json.kosu_id, 7);
  assert.equal(iyi.json.sonuc, 'tamam');
  assert.equal(iyi.json.metin, 'Merhaba');
  const kotu = await kos({ error: { message: '401' } });
  assert.deepEqual([kotu.json.sonuc, kotu.json.usd, kotu.json.metin], ['hata', 0, '']);
});

// ── denetçi #151 onarımı (6 Eki) ─────────────────────────────────────────────────────────────────
import { ifadeCoz } from './n8n-taklit.mjs';

test('✗1 n8n istemi lead\'i seçim düğümünden okur: girdi Kapı çıktısı olsa da "undefined" 0', () => {
  const d = oku('cron-followup.json');
  const govde = d.nodes.find((n) => n.name === 'Recla takip mesaji yaz').parameters.jsonBody;
  const lead = { business_name: 'Örnek Kafe', segment: 'kafe', sender_name: 'Recla Ajans' };
  const $ = (ad) => { assert.equal(ad, 'Stale lead secimi (TR uyum filtreli)'); return { item: { json: lead } }; };
  // Gerçek girdi: Kapı → If düğümünden geçen kapı satırı (lead alanı taşımaz)
  const kapiCiktisi = { izin: true, sebep: null, kosu_id: 9, yol_bugun: 0, kosu_tavani: 1 };
  const istek = JSON.parse(ifadeCoz(govde, { $json: kapiCiktisi, $ }, 'istem'));
  const icerik = istek.messages[0].content;
  assert.match(icerik, /^Lead: Örnek Kafe \(kafe\)\. Gonderen: Recla Ajans\./);
  assert.doesNotMatch(icerik, /undefined/);
  assert.doesNotMatch(govde, /\$json\./, 'istem $json okumaz (girdi kapı satırı)');
});

test('kaçan mutant N7: n8n izin koşulu yalnız izin === true (metin "true", 1, eksik → geçmez)', () => {
  const d = oku('cron-followup.json');
  const kosul = d.nodes.find((n) => n.name === 'AI koşu izinli mi?').parameters.conditions.boolean[0];
  assert.equal(kosul.value2, true);
  const sonuc = [{ izin: true }, { izin: false }, { izin: 'true' }, { izin: 1 }, {}, { izin: null }]
    .map(($json) => ifadeCoz(kosul.value1, { $json }, 'izin'));
  assert.deepEqual(sonuc, [true, false, false, false, false, false]);
});

test('kaçan mutant N2: /chat turu tek koşu (koşu döngü dışında bir kez açılır)', () => {
  const sat = INDEX.split('\n');
  const dongu = sat.findIndex((s) => s.includes('for (let iter = 0; iter < 2; iter++) {'));
  assert.match(sat[dongu - 1], /^\s+let chatKosu: any = undefined;/, 'chatKosu döngüden hemen önce');
  const acan = sat.filter((s) => /anthropicKapi\("chat"/.test(s));
  assert.equal(acan.length, 1);
  assert.match(acan[0], /^\s+if \(chatKosu === undefined\) chatKosu = await anthropicKapi\("chat", /);
});

test('Gemini 3/3 gönderim yeri kill switch altında (generate · sohbet akışı · /owner/gemini-ping)', () => {
  const sat = INDEX.split('\n');
  const yerler = sat.map((s, i) => i).filter((i) => sat[i].includes('generativelanguage.googleapis.com/v1beta/models/') && !sat[i].trim().startsWith('//'));
  assert.equal(yerler.length, 3);
  for (const i of yerler) {
    assert.match(sat.slice(Math.max(0, i - 45), i).join('\n'), /if \(!\(await aiAcikMi\(\)\)\)/, `satır ${i + 1}`);
  }
});

test('Vapi web genel acil durdurmaya bağlı: Defter ilk red sebebi kill switch, satır yoksa kapalı', () => {
  const d = oku('vapi-web.json');
  const q = d.nodes.find((n) => n.name === 'Defter: yer ayır').parameters.query;
  const red = q.slice(q.indexOf('case when coalesce((select f.value'));
  assert.match(red, /^case when coalesce\(\(select f\.value from platform_flags f where f\.key = 'ai_harcama_enabled'\), 'false'::jsonb\) <> 'true'::jsonb\s+then 'ai_kill_switch'\s+when s\.toplam >= \$4::int then 'rate_total'/);
});

test('değer kanalı: SQL model kümesi = model-rol.js FIYAT_TARIFE · yol biçimi · usd/süre/jeton tavanı', () => {
  const m = GOC.match(/p_model = any \(array\[([^\]]+)\]\)/);
  assert.ok(m);
  const sql = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
  assert.deepEqual(sql, Object.keys(FIYAT_TARIFE).sort());
  // Yol: kapalı liste = koddaki bütün yol adları (Anthropic kapısı + Gemini kayıt bağlamı + n8n Kapı sorgusu)
  const sqlYol = [...GOC.match(/p_yol = any \(array\[([^\]]+)\]\)/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  const n8nKapi = oku('cron-followup.json').nodes.find((n) => n.name === 'Kapı: AI koşu aç (0102)').parameters.query;
  const kodYol = new Set([...INDEX.matchAll(/anthropicKapi\("([^"]+)"/g), ...INDEX.matchAll(/yol: "([^"]+)"/g)].map((m) => m[1]));
  kodYol.add(n8nKapi.match(/ai_kosu_ac\(o\.id, '([^']+)'/)[1]);
  assert.deepEqual(sqlYol, [...kodYol].sort());
  assert.doesNotMatch(GOC, /A-Za-z0-9-\]\{1,40\}/, 'biçim kuralı kalmadı (AhmetYilmaz-0532… biçime uyuyordu)');
  assert.match(GOC, /p_usd <> round\(p_usd, 6\)/, 'usd en çok 6 ondalık');
  assert.match(GOC, /p_usd > 2/);
  assert.match(GOC, /not between 0 and 600000/);
  assert.match(GOC, /not between 0 and 1000000/);
});

test('✗2 göç sırası: 0102 ilk iş 0100\'ü arar, yoksa hiçbir DDL koşmadan durur', () => {
  const koruma = GOC.indexOf("if to_regprocedure('public.teshis_acik_mi()') is null then");
  const ilkDdl = GOC.search(/^(alter|create|insert|revoke|grant) /m);
  assert.ok(koruma > 0 && koruma < ilkDdl, 'koruma ilk DDL\'den önce');
  assert.match(GOC.slice(koruma, ilkDdl), /raise exception '0102 durdu: önce 0100/);
});

// ── şef kararı (6 Eki): işletme anahtarıyla Gemini de koşu kaydında (usd 0) · a0GjG6td ASR:5428 "audit everything" ──
import { geminiJetonlar } from '../supabase/functions/claude-proxy/harcama-kapisi.js';
import { maskeKur as gercekMaske } from '../supabase/functions/claude-proxy/maske.js';

function geminiKayitKur(yanit, tavanAcik = true) {
  const kayit = [];
  const izinler = [];
  const js = stripTypeScriptTypes(islev('async function geminiGenerate(') + '\n' + islev('async function* geminiChatStream('));
  const sayac = { fetch: 0 };
  const f = new Function('fetch', 'aiAcikMi', 'maskeKur', 'GEMINI_MODEL_FAST', 'console', 'geminiKaydet', 'geminiTavanIzin', 'GUNLUK_TAVAN_MESAJI',
    `${js}\nreturn { geminiGenerate, geminiChatStream };`)(
    async () => { sayac.fetch++; return yanit(); }, async () => true, gercekMaske, 'gemini-2.5-flash-lite', { log() {}, warn() {}, error() {} },
    async (k, model, usage, sonuc) => { kayit.push({ k, model, usage, sonuc }); },
    async (k) => { izinler.push(k); return tavanAcik; }, 'GUNLUK_TAVAN_MESAJI_SAHTE');
  return { ...f, kayit, izinler, sayac };
}
const KAYIT = { owner: { id: 'o-9' }, yol: 'followup' };

test('Gemini koşu kaydı: generate tamam · HTTP hata · ağ hatası → her biri tek kayıt (yol · model · usage · sonuç)', async () => {
  const usage = { promptTokenCount: 120, cachedContentTokenCount: 20, candidatesTokenCount: 30, thoughtsTokenCount: 5 };
  const iyi = geminiKayitKur(() => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'merhaba' }] } }], usageMetadata: usage })));
  assert.equal((await iyi.geminiGenerate({ user: 'u', apiKey: 'isletme', kayit: KAYIT })).text, 'merhaba');
  assert.deepEqual(iyi.kayit.map((x) => [x.k.yol, x.k.owner.id, x.model, x.sonuc]), [['followup', 'o-9', 'gemini-2.5-flash-lite', 'tamam']]);
  assert.deepEqual(geminiJetonlar(iyi.kayit[0].usage), { girdi: 100, onbellek_yazma: 0, onbellek_okuma: 20, cikti: 35 });
  const kotu = geminiKayitKur(() => new Response('{}', { status: 429 }));
  assert.equal(await kotu.geminiGenerate({ user: 'u', apiKey: 'isletme', kayit: KAYIT }), null);
  assert.deepEqual(kotu.kayit.map((x) => x.sonuc), ['hata']);
  const ag = geminiKayitKur(() => { throw new Error('ağ yok'); });
  assert.equal(await ag.geminiGenerate({ user: 'u', apiKey: 'isletme', kayit: KAYIT }), null);
  assert.deepEqual(ag.kayit.map((x) => x.sonuc), ['hata']);
  const anahtarsiz = geminiKayitKur(() => { throw new Error('çağrılmamalı'); });
  assert.equal(await anahtarsiz.geminiGenerate({ user: 'u', kayit: KAYIT }), null);
  assert.equal(anahtarsiz.kayit.length, 0, 'istek yoksa kayıt yok');
});

test('Gemini koşu kaydı: sohbet akışı bitince "tamam" + usage · erken çıkışta "yarida" · hata akışı "hata"', async () => {
  const sse = (...o) => () => new Response(o.map((x) => `data: ${JSON.stringify(x)}\n\n`).join(''));
  const parca = { candidates: [{ content: { parts: [{ text: 'mer' }] } }] };
  const son = { candidates: [{ content: { parts: [{ text: 'haba' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 7 } };
  const g = { model: 'gemini-2.5-flash', systemInstruction: 's', contents: [], tools: [], apiKey: 'isletme', kayit: { owner: { id: 'o-1' }, yol: 'chat' } };
  const tam = geminiKayitKur(sse(parca, son));
  for await (const _ of tam.geminiChatStream(g)) { /* tüket */ }
  assert.deepEqual(tam.kayit.map((x) => [x.k.yol, x.model, x.sonuc, x.usage?.promptTokenCount]), [['chat', 'gemini-2.5-flash', 'tamam', 50]]);
  const yarida = geminiKayitKur(sse(parca, son));
  for await (const e of yarida.geminiChatStream(g)) { if (e.type === 'text') break; }
  assert.deepEqual(yarida.kayit.map((x) => x.sonuc), ['yarida']);
  const hata = geminiKayitKur(() => new Response('kota', { status: 429 }));
  for await (const _ of hata.geminiChatStream(g)) { /* tüket */ }
  assert.deepEqual(hata.kayit.map((x) => x.sonuc), ['hata']);
});

test('Gemini 12/12 çağrı yeri kayıt bağlamı taşır ({ owner, yol }) · ping 3 dönüşte kaydeder · SQL model kümesi = proxy sabitleri', () => {
  const cagrilar = [...INDEX.matchAll(/(geminiGenerate|geminiChatStream)\(\{/g)];
  assert.equal(cagrilar.length, 11);
  const yollar = cagrilar.map((m) => {
    const blok = INDEX.slice(m.index, INDEX.indexOf('})', m.index));
    const k = blok.match(/kayit: \{ owner: [^,]+(?:\?\? \{ id: [^}]+\})?, yol: "([A-Za-z0-9-]{1,40})" \}/);
    assert.ok(k, `kayıt bağlamı yok: ${blok.slice(0, 80)}`);
    return k[1];
  });
  assert.equal(new Set(yollar).size, 11, 'her çağrı yerinin yolu ayrı');
  const ping = INDEX.slice(INDEX.indexOf('segments[1] === "gemini-ping"'), INDEX.indexOf('segments[1] === "manual-send"'));
  assert.deepEqual([...ping.matchAll(/await geminiKaydet\(pingKayit, GEMINI_MODEL_FAST, [^,]+, "(\w+)", pingT0\)/g)].map((m) => m[1]), ['hata', 'tamam', 'hata']);
  const sabit = [...INDEX.matchAll(/^const GEMINI_MODEL_(?:FAST|PRO)\s+= "([^"]+)";/gm)].map((m) => m[1]).sort();
  const sql = GOC.match(/p_model = any \(array\['gemini[^\]]+\]\)/)[0];
  assert.deepEqual([...sql.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort(), sabit);
  // tavan/koşu sayacı dışında: ayrı olay türü, usd 0
  assert.match(GOC, /return log_event\(p_owner_id, 'ai\.isletme_kosu', null,/);
  assert.match(GOC, /'saglayici', 'gemini', 'anahtar', 'isletme', 'usd', 0,/);
});

// ── şef son kararı (6 Eki): işletme anahtarıyla Gemini İŞLETME BAŞI günlük tavan (Recla tavanından ayrı) ──
import { ISLETME_GEMINI_GUNLUK_VARSAYILAN } from '../supabase/functions/claude-proxy/model-rol.js';

test('kırmızı · işletmenin Gemini tavanı doldu → generate/akış isteği 0, kayıt 0, akış mevcut ifadeyle hata', async () => {
  const iste = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'x' }] } }] }));
  const g = geminiKayitKur(iste, false);
  assert.equal(await g.geminiGenerate({ user: 'u', apiKey: 'isletme', kayit: KAYIT }), null);
  const olay = [];
  for await (const e of g.geminiChatStream({ model: 'gemini-2.5-flash', systemInstruction: 's', contents: [], tools: [], apiKey: 'isletme', kayit: KAYIT })) olay.push(e);
  assert.equal(g.sayac.fetch, 0, 'Gemini isteği 0');
  assert.equal(g.kayit.length, 0, 'istek yoksa koşu kaydı yok (sayaç şişmez)');
  assert.deepEqual(olay, [{ type: 'error', error: 'GUNLUK_TAVAN_MESAJI_SAHTE' }]);
  assert.deepEqual(g.izinler.map((k) => k.yol), ['followup', 'followup'], 'izin işletme + yol bağlamıyla sorulur');
  const acik = geminiKayitKur(iste, true); // karşı örnek
  await acik.geminiGenerate({ user: 'u', apiKey: 'isletme', kayit: KAYIT });
  assert.equal(acik.sayac.fetch, 1);
});

test('işletme Gemini tavanı: varsayılan model-rol.js\'ten, karar okunamazsa kapalı · sohbet ve ping de denetler · mevcut ifade tek', () => {
  assert.deepEqual({ ...ISLETME_GEMINI_GUNLUK_VARSAYILAN }, { cagri: 200, jeton: 2000000 });
  const f = islev('async function geminiTavanIzin(');
  assert.match(f, /rpc\("ai_isletme_kosu_izin", \{[\s\S]*p_varsayilan_cagri: ISLETME_GEMINI_GUNLUK_VARSAYILAN\.cagri, p_varsayilan_jeton: ISLETME_GEMINI_GUNLUK_VARSAYILAN\.jeton/);
  assert.match(f, /if \(r\?\.izin === true\) return true;/);
  assert.match(f, /catch \(e\) \{[\s\S]*return false;/);
  // sohbet: Recla tavanından sonra, sohbet oturumu açılmadan önce
  const chat = INDEX.slice(INDEX.indexOf('async function handleChat('));
  const kapi = chat.indexOf('if (ownerGeminiKey(owner) && !(await geminiTavanIzin({ owner, yol: "chat" }))) {');
  assert.ok(kapi > 0 && kapi < chat.indexOf('const n8nBase'), 'sohbet erken kapısı');
  assert.match(chat.slice(kapi, kapi + 400), /message_user: GUNLUK_TAVAN_MESAJI/);
  const ping = INDEX.slice(INDEX.indexOf('segments[1] === "gemini-ping"'), INDEX.indexOf('segments[1] === "manual-send"'));
  // R12 (2. tur kaçış): indexOf -1 de "<" geçiyordu → önce VAR olduğunu ölç
  const pingTavan = ping.indexOf('if (!(await geminiTavanIzin(pingKayit))) {');
  assert.ok(pingTavan > 0 && pingTavan < ping.indexOf('generativelanguage.googleapis.com'), 'ping işletme tavanını Gemini isteğinden önce sorar');
  assert.match(ping.slice(pingTavan, pingTavan + 200), /durdu: "isletme_gemini_tavani", message: GUNLUK_TAVAN_MESAJI \}, \{ status: 429 \}/);
  assert.equal((INDEX.match(/"Recla bugünlük çalışmasını tamamladı\./g) || []).length, 1, 'mevcut ifade tek yerde');
  assert.match(INDEX, /message_user: GUNLUK_TAVAN_MESAJI,\n\s+cta: \{ label: "Bugünkü işleri gör"/, 'Recla tavanı da aynı ifadeyi kullanır');
});

test('0102 işletme tavanı: yalnız patron RPC (aal2 yok), tablo doğrudan yazılamaz, fail-closed varsayılan', () => {
  const f = GOC.slice(GOC.indexOf('create or replace function isletme_gemini_tavani_ayarla('), GOC.indexOf('create or replace function ai_isletme_kosu_izin('));
  assert.match(f, /if p_owner_id is null or isletme_rolu\(p_owner_id\) is distinct from 'patron' then\s+raise exception [^;]+errcode = '42501';/);
  assert.doesNotMatch(f, /aal/, 'kendi parası: aal2 şartı yok');
  assert.match(GOC, /revoke all on isletme_ai_tavani from public, anon, authenticated;\ngrant select on isletme_ai_tavani to authenticated;/);
  assert.match(GOC, /grant execute on function isletme_gemini_tavani_ayarla\(uuid, int, bigint\)\s+to authenticated, service_role;/);
  assert.match(GOC, /coalesce\(t\.gemini_gunluk_cagri, greatest\(coalesce\(p_varsayilan_cagri, 0\), 0\)\)/);
});

test('R5 (2. tur kaçış): Gemini koşu kaydı yazılamazsa sonraki yapay zekâ çağrısı durur (aiAcikMi false)', async () => {
  const kod = 'let geminiKayitBozuk = null;\nconst yoneticiIstemci = () => createClient(SUPABASE_URL, SERVICE_KEY);\n' + stripTypeScriptTypes(islev('async function aiAcikMi(') + '\n' + islev('async function geminiKaydet('));
  const kur = (rpcHata) => new Function('createClient', 'SUPABASE_URL', 'SERVICE_KEY', 'console', 'geminiJetonlar',
    `${kod}\nreturn { aiAcikMi, geminiKaydet };`)(
    () => ({
      rpc: async () => ({ data: rpcHata ? null : 1, error: rpcHata ? { message: rpcHata } : null }),
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { value: true }, error: null }) }) }) }),
    }), 'u', 'k', { warn() {}, error() {} }, geminiJetonlar);
  const bozuk = kur('permission denied');
  assert.equal(await bozuk.aiAcikMi(), true, 'önce açık');
  await bozuk.geminiKaydet({ owner: { id: 'o' }, yol: 'chat' }, 'gemini-2.5-flash', null, 'tamam', Date.now());
  assert.equal(await bozuk.aiAcikMi(), false, 'kayıt yazılamadı → kapalı');
  const bagsiz = kur(null);
  await bagsiz.geminiKaydet(undefined, 'gemini-2.5-flash', null, 'tamam', Date.now());
  assert.equal(await bagsiz.aiAcikMi(), false, 'kayıt bağlamı yok → kapalı');
  const iyi = kur(null); // karşı örnek
  await iyi.geminiKaydet({ owner: { id: 'o' }, yol: 'chat' }, 'gemini-2.5-flash', null, 'tamam', Date.now());
  assert.equal(await iyi.aiAcikMi(), true);
});

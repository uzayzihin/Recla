// claude-proxy model yönlendirme (5 Eki 2026 · fiş 20261005-1432):
//   1. rol → model tablosu (model-rol.js) ve index.ts'in her çağrısının rol adıyla istemesi;
//   2. Gemini ortak ücretsiz ("master") anahtar yolu 0 — kırmızı örnek: aynı ölçüm main 79e043e9'da ≥1;
//   3. tarife resmi fiyatta (https://platform.claude.com/docs/en/about-claude/pricing, 5 Eki 2026);
//   4. işletme başı günlük tavan değerleri main ile aynı, tek yerde.
// Kaynak izi: AA "use the right model for the right task" (01M080C5Z3J4NWG1WJXBY29WEM ASR:295).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROXY = path.join(KOK, 'supabase', 'functions', 'claude-proxy');
const M = await import(pathToFileURL(path.join(PROXY, 'model-rol.js')).href);
const KAYNAK = readFileSync(path.join(PROXY, 'index.ts'), 'utf8');
// Rol tablosundan önceki son main: kırmızı örnekler bu kaynakla koşar.
const ESKI_MAIN = '79e043e9ed150abc896515553b434bb72bd4fc2a';
function eskiKaynak(dosya) {
  const r = spawnSync('git', ['show', `${ESKI_MAIN}:supabase/functions/claude-proxy/${dosya}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout : null;
}
const ESKI = eskiKaynak('index.ts');

// Yorum satırlarını at (// ile başlayan): ölçüm kodun kendisinde.
const kodSatirlari = (s) => s.split('\n').filter((l) => !l.trim().startsWith('//'));

// ── 1) rol → model ──────────────────────────────────────────────────────────
test('rol tablosu: nişan · teşhis · plan → Opus 5.5 · taslak · sohbet · yanıt → Sonnet 5 · sınıflama · çıkarım · hacim → Haiku 4.5', () => {
  const beklenen = {
    nisan: 'claude-opus-5-5', teshis: 'claude-opus-5-5', plan: 'claude-opus-5-5',
    taslak: 'claude-sonnet-5', sohbet: 'claude-sonnet-5', yanit: 'claude-sonnet-5',
    siniflama: 'claude-haiku-4-5', cikarim: 'claude-haiku-4-5', hacim: 'claude-haiku-4-5',
  };
  assert.deepEqual(Object.fromEntries(Object.keys(M.ROLLER).map((r) => [r, M.rolModeli(r)])), beklenen);
  assert.throws(() => M.rolModeli('premium'), /bilinmeyen model rolü/);
  assert.throws(() => M.rolIstegi('yok'), /bilinmeyen model rolü/);
});

test('index.ts: model adı ve model env seçimi yok, her çağrı rol adıyla (14 yer)', () => {
  const kod = kodSatirlari(KAYNAK).join('\n');
  assert.doesNotMatch(kod, /["'`]claude-(opus|sonnet|haiku|fable)[^"'`]*["'`]/, 'index.ts kodunda elle yazılmış Claude model adı');
  assert.doesNotMatch(kod, /Deno\.env\.get\("CLAUDE_MODEL/);
  assert.doesNotMatch(kod, /\bMODEL_(LIGHT|HEAVY)\b/);
  assert.doesNotMatch(kod, /\bisPremium\b/);
  const roller = [...kod.matchAll(/(?:rol: |rolIstegi\(|rolModeli\()"([a-z]+)"/g)].map((m) => m[1]);
  for (const r of roller) assert.ok(M.ROLLER[r], `index.ts bilinmeyen rol: ${r}`);
  const say = (r) => roller.filter((x) => x === r).length;
  // /score siniflama · /lead-tip hacim · /onboard plan · /chat + WhatsApp sohbet · taslak (send_batch ×2, /draft, takip ×2) · yanıt
  // G20 (6 Eki): 8 doğrudan Anthropic yeri harcama kapısını da aynı rolle açar (anthropicKapi("…", { rol })) → plan +1 ·
  // sohbet +2 · taslak +2 · yanit +2 · hacim +1. Kapı rolü = istek rolü: test/ai-harcama-kapisi.test.mjs kilitler.
  assert.deepEqual(
    { plan: say('plan'), sohbet: say('sohbet'), taslak: say('taslak'), yanit: say('yanit'), siniflama: say('siniflama'), hacim: say('hacim') },
    { plan: 3, sohbet: 5, taslak: 7, yanit: 8, siniflama: 1, hacim: 2 },
  );
  // Kırmızı: main'de rol 0, MODEL_LIGHT ve isPremium var.
  if (ESKI) {
    const eski = kodSatirlari(ESKI).join('\n');
    assert.match(eski, /\bMODEL_LIGHT\b/);
    assert.equal((eski.match(/const isPremium = false/g) ?? []).length, 4);
  }
});

test('her Anthropic çağrısı rol isteğinden: create/stream gövdesinde model: elle yok', () => {
  const sat = KAYNAK.split('\n');
  const cagrilar = sat.map((s, i) => i).filter((i) => /\.messages\.(create|stream)\(/.test(sat[i]) && !sat[i].trim().startsWith('//'));
  assert.equal(cagrilar.length, 9);
  for (const i of cagrilar) {
    // create( … ) gövdesinde ya da stream'e verilen yapılandırmada rolIstegi geçer.
    const govde = sat.slice(Math.max(0, i - 40), i + 4).join('\n');
    assert.match(govde, /rolIstegi\(/, `satır ${i + 1}: rolIstegi yok`);
  }
});

// ── 2) ücretsiz ortak Gemini anahtarı yolu 0 ─────────────────────────────────
function ortakAnahtarIzi(s) {
  const kod = kodSatirlari(s).join('\n');
  return {
    envOkuma: (kod.match(/Deno\.env\.get\("GEMINI_API_KEY"\)/g) ?? []).length,
    kimlik: (kod.match(/\bGEMINI_API_KEY\b/g) ?? []).length,
    // Gemini'ye giden adresin key= değeri: opts.apiKey'den türeyen `key` ya da işletme anahtarı (pingKey) dışında bir şey
    adres: [...kod.matchAll(/generativelanguage\.googleapis\.com[^`]*key=\$\{(\w+)\}/g)].map((m) => m[1]),
  };
}

test('Gemini ortak ücretsiz anahtar yolu 0 (env okuma 0 · kimlik 0 · adres yalnız işletme anahtarından)', () => {
  const iz = ortakAnahtarIzi(KAYNAK);
  assert.equal(iz.envOkuma, 0);
  assert.equal(iz.kimlik, 0);
  assert.ok(iz.adres.length >= 3, 'üç Gemini gönderimi (geminiGenerate · geminiChatStream · ping) sayılmalı');
  for (const a of iz.adres) assert.ok(a === 'key' || a === 'pingKey', `Gemini adresi ${a} ile kuruluyor`);
  // key yalnız opts.apiKey'den (master'a düşüş yok)
  const atamalar = [...kodSatirlari(KAYNAK).join('\n').matchAll(/const key = (opts\.apiKey[^;\n]*);/g)].map((m) => m[1].trim());
  assert.deepEqual(atamalar, ['opts.apiKey', 'opts.apiKey']);
});

test('kırmızı örnek: aynı ölçüm main 79e043e9\'da ortak anahtar yolunu bulur', { skip: ESKI ? false : 'git geçmişi yok' }, () => {
  const iz = ortakAnahtarIzi(ESKI);
  assert.equal(iz.envOkuma, 1);
  assert.ok(iz.kimlik >= 10, `main'de GEMINI_API_KEY kullanımı ${iz.kimlik}`);
  assert.ok(iz.adres.includes('GEMINI_API_KEY'), 'main ping adresi ortak anahtarla');
  const atamalar = [...kodSatirlari(ESKI).join('\n').matchAll(/const key = (opts\.apiKey[^;\n]*);/g)].map((m) => m[1].trim());
  assert.deepEqual(atamalar, ['opts.apiKey || GEMINI_API_KEY', 'opts.apiKey || GEMINI_API_KEY']);
});

test('işletme anahtarı: yoksa undefined (Gemini çağrısı yok), varsa o; eğitim uyarısı Türkiye istisnasızlığını söyler', () => {
  assert.equal(M.geminiAnahtari(null), undefined);
  assert.equal(M.geminiAnahtari({ meta: {} }), undefined);
  assert.equal(M.geminiAnahtari({ meta: { api_keys: { gemini: 'kisa' } } }), undefined);
  assert.equal(M.geminiAnahtari({ meta: { api_keys: { gemini: 'AIza-isletme-test' } } }), 'AIza-isletme-test');
  assert.match(M.GEMINI_EGITIM_UYARISI, /ücretsiz katman/);
  assert.match(M.GEMINI_EGITIM_UYARISI, /Türkiye/);
  // ping yanıtı uyarıyı taşır
  assert.ok((KAYNAK.match(/uyari: GEMINI_EGITIM_UYARISI/g) ?? []).length >= 2);
});

// ── 3) istek ayarı (Anthropic API kuralları) ────────────────────────────────
test('istek ayarı: Opus 5.5 düşünme kapatmaz/zorunlu araç yok · Sonnet 5 kısa rolde düşünme kapalı · Haiku düşünme/effort yok', () => {
  for (const r of ['nisan', 'teshis', 'plan']) {
    for (const zorunluArac of [false, true]) {
      const i = M.rolIstegi(r, { maxTokens: 400, zorunluArac });
      assert.equal(i.model, 'claude-opus-5-5');
      assert.equal(i.thinking, undefined, 'Opus 5.5: thinking disabled 400');
      assert.notEqual(i.tool_choice?.type, 'any');
      assert.ok(i.max_tokens >= 16000, 'düşünce kısa sınırı yemesin');
      assert.equal(i.output_config.effort, 'high');
    }
  }
  assert.deepEqual(M.rolIstegi('taslak', { maxTokens: 400 }), { model: 'claude-sonnet-5', max_tokens: 400, thinking: { type: 'disabled' } });
  assert.deepEqual(M.rolIstegi('sohbet', { maxTokens: 8000, zorunluArac: true }),
    { model: 'claude-sonnet-5', max_tokens: 8000, thinking: { type: 'adaptive', display: 'summarized' }, output_config: { effort: 'medium' }, tool_choice: { type: 'any' } });
  assert.deepEqual(M.rolIstegi('sohbet', { maxTokens: 8000 }),
    { model: 'claude-sonnet-5', max_tokens: 8000, thinking: { type: 'adaptive', display: 'summarized' }, output_config: { effort: 'medium' } });
  assert.deepEqual(M.rolIstegi('siniflama', { maxTokens: 256 }), { model: 'claude-haiku-4-5', max_tokens: 256 });
});

test('araç döngüsü tek tur: her rolde zorunlu araçlı ve araçsız istek aynı thinking + output_config (denetçi 143 #14)', () => {
  // [RESMİ] build-with-claude/thinking: "you can't toggle thinking in the middle of a turn, including during the
  // tool-use loop" · değişirse "silently disables thinking". Sohbet iter 0 (araç zorunlu) ile iter 1 aynı asistan turu.
  for (const rol of Object.keys(M.ROLLER)) {
    const ilk = M.rolIstegi(rol, { maxTokens: 8000, zorunluArac: true });
    const sonra = M.rolIstegi(rol, { maxTokens: 8000 });
    assert.deepEqual(ilk.thinking, sonra.thinking, `${rol}: thinking turda değişiyor`);
    assert.deepEqual(ilk.output_config, sonra.output_config, `${rol}: effort turda değişiyor`);
  }
  // index.ts sohbet: tek rolIstegi çağrısı, iter'e göre yalnız tool_choice değişir; elle thinking/effort ataması yok.
  const sohbet = KAYNAK.slice(KAYNAK.indexOf('const chatModel = rolModeli("sohbet")'), KAYNAK.indexOf('const claudeStream = (anthropic as any).messages.stream(streamConfig'));
  assert.match(sohbet, /\.\.\.rolIstegi\("sohbet", \{ maxTokens: 8000, zorunluArac: firstIter \}\)/);
  assert.doesNotMatch(sohbet, /streamConfig\.(thinking|output_config) =/);
  assert.match(sohbet, /if \(!firstIter\) streamConfig\.tool_choice = \{ type: "auto" \};/);
});

// ── 4) tarife ───────────────────────────────────────────────────────────────
test('tarife resmi fiyat ($/1M: girdi · 5 dk yazma · okuma · çıktı) ve kaynak adresi', () => {
  assert.deepEqual(M.FIYAT_TARIFE['claude-opus-5-5'], { in: 4, cw: 5, cr: 0.20, out: 20 });
  assert.deepEqual(M.FIYAT_TARIFE['claude-sonnet-5'], { in: 2, cw: 2.50, cr: 0.20, out: 10 });
  assert.deepEqual(M.FIYAT_TARIFE['claude-haiku-4-5'], { in: 1, cw: 1.25, cr: 0.10, out: 5 });
  // kullanılmayan satırlar da resmi sayfayla aynı (eski kayıtlar o fiyatla okunur)
  assert.deepEqual(M.FIYAT_TARIFE['claude-opus-5'], { in: 5, cw: 6.25, cr: 0.50, out: 25 });
  assert.deepEqual(M.FIYAT_TARIFE['claude-opus-4-8'], { in: 5, cw: 6.25, cr: 0.50, out: 25 });
  assert.deepEqual(M.FIYAT_TARIFE['claude-sonnet-5-5'], { in: 2, cw: 2.50, cr: 0.20, out: 10 });
  assert.deepEqual(M.FIYAT_TARIFE['claude-sonnet-4-6'], { in: 3, cw: 3.75, cr: 0.30, out: 15 });
  assert.equal(Object.keys(M.FIYAT_TARIFE).length, 7);
  assert.equal(M.FIYAT_KAYNAGI, 'https://platform.claude.com/docs/en/about-claude/pricing');
  assert.match(readFileSync(path.join(PROXY, 'model-rol.js'), 'utf8'), /platform\.claude\.com\/docs\/en\/about-claude\/pricing/);
  // Kırmızı: main'in tablosu Opus'u 15/75, Sonnet'i 3/15 sayıyordu.
  if (ESKI) {
    assert.match(ESKI, /opus:\s+\{ in: 15, out: 75/);
    assert.match(ESKI, /sonnet:\s+\{ in: 3,\s+out: 15/);
  }
  assert.doesNotMatch(KAYNAK, /in: 15, out: 75/);
});

test('tarife hesabı: Ağu ölçülen sohbet (675.638 girdi · 12.319 çıktı) = SONUC §4 değerleri', () => {
  const u = { input_tokens: 675638, output_tokens: 12319 };
  assert.equal(M.maliyetUsd(u, 'claude-sonnet-5'), 1.47447);
  assert.equal(M.maliyetUsd(u, 'claude-opus-5-5'), 2.94893);
  assert.equal(M.maliyetUsd(u, 'claude-haiku-4-5'), 0.73723);
  // önbellek: Opus 5.5 okuma 0,05× (0,20) · 5 dk yazma 1,25× (5)
  assert.equal(M.maliyetUsd({ cache_read_input_tokens: 1_000_000, cache_creation_input_tokens: 1_000_000 }, 'claude-opus-5-5'), 5.2);
  // tarihli kimlik takma adına iner
  assert.equal(M.maliyetUsd(u, 'claude-haiku-4-5-20251001'), 0.73723);
  // Gemini (işletme anahtarı) Recla'ya 0
  assert.equal(M.maliyetUsd(u, 'gemini-2.5-flash'), 0);
  // bilinmeyen model: en pahalı satır (tavan düşük görünmesin) → Opus 5/4.8 5/25
  assert.equal(M.maliyetUsd(u, 'claude-yeni-model'), Math.round((675638 * 5 + 12319 * 25) / 1e6 * 1e5) / 1e5);
  assert.equal(M.maliyetUsd(u, undefined), M.maliyetUsd(u, 'claude-yeni-model'));
});

test('kayıt: model adı kayda girer, fiyat kaynağı yazılır, sağlayıcının cost_usd\'si korunur', () => {
  const k = M.kullanimMaliyetli({ input_tokens: 1000, output_tokens: 100 }, 'claude-sonnet-5');
  assert.deepEqual(k, { input_tokens: 1000, output_tokens: 100, model: 'claude-sonnet-5', cost_usd: 0.003, fiyat: M.FIYAT_KAYNAGI });
  assert.equal(M.kullanimMaliyetli({ input_tokens: 1000 }, undefined).fiyat, 'bilinmeyen_model_en_pahali');
  assert.deepEqual(M.kullanimMaliyetli({ input_tokens: 9, cost_usd: 0, source: 'gemini-byo' }), { input_tokens: 9, cost_usd: 0, source: 'gemini-byo' });
  assert.equal(M.kullanimMaliyetli({ input_tokens: 9, source: 'gemini-byo', model: 'gemini-2.5-flash' }).cost_usd, 0);
  // sohbet ve plan kaydına model adı veriliyor (eski kod usageWithCost'u modelsiz çağırıyordu)
  assert.match(KAYNAK, /partialUsage = \{ \.\.\.event\.message\.usage, model: chatModel \}/);
  assert.match(KAYNAK, /\{ \.\.\.\(finalMessage as any\)\.usage, model: chatModel \}/);
  assert.match(KAYNAK, /\.\.\.event\.message\.usage, model: onboardModel \}/);
});

// ── 5) günlük tavan korunur ─────────────────────────────────────────────────
test('işletme başı günlük tavan: değerler main ile aynı, tek yerden (iki kullanım)', () => {
  assert.deepEqual({ ...M.GUNLUK_TAVAN_USD }, { free: 0.10, pro: 0.30, business: 0.50 });
  assert.equal(M.gunlukTavanUsd(undefined), 0.10);
  assert.equal(M.gunlukTavanUsd('bilinmeyen'), 0.10);
  assert.equal((KAYNAK.match(/gunlukTavanUsd\(/g) ?? []).length, 2);
  assert.doesNotMatch(KAYNAK, /DAILY_BUDGET_BY_PLAN/);
  if (ESKI) {
    const eskiDeger = [...ESKI.matchAll(/(free|pro|business):\s*(0\.\d+)/g)].map((m) => `${m[1]}=${m[2]}`);
    assert.deepEqual([...new Set(eskiDeger)].sort(), ['business=0.50', 'free=0.10', 'pro=0.30']);
  }
});

// ── 6) kapalıyken görünenler (denetçi 143 #16 · #17) ─────────────────────────
test('health: Anthropic kapısı Core grubunda, yapay zekâ yolu ayrı alanda; send_batch metni Gemini denemesi iddia etmez', () => {
  const h = KAYNAK.slice(KAYNAK.indexOf('if (resource === "health")'), KAYNAK.indexOf('if (resource === "ben"'));
  assert.match(h, /ANTHROPIC_FALLBACK_ENABLED: anthropicAcik\(\),/);
  assert.match(h, /core: \{ vars: \["ANTHROPIC_API_KEY", "ANTHROPIC_FALLBACK_ENABLED",/);
  assert.match(h, /yapay_zeka: \{\s*anthropic_acik: anthropicAcik\(\) && envs\.ANTHROPIC_API_KEY,\s*isletme_gemini_anahtari: byoGemini \?\? 0,\s*ortak_ucretsiz_gemini: false,/);
  assert.doesNotMatch(KAYNAK, /Gemini yanıt vermedi/);
});

test('gemini-ping yeni yönetici istemcisi açmaz: düz service istemcisi sayısı main\'den fazla değil, sahip satırı kullanıcı jetonuyla', () => {
  const duz = (s) => (kodSatirlari(s).join('\n').match(/createClient\(SUPABASE_URL, SERVICE_KEY\);/g) ?? []).length;
  // main'den FAZLA değil (#118 birleşince bu sayı düşer; eşitlik birleşik ağaçta yanlış kırmızı verirdi).
  if (ESKI) assert.ok(duz(KAYNAK) <= duz(ESKI), `düz service istemcisi ${duz(KAYNAK)} > main ${duz(ESKI)}`);
  const ping = KAYNAK.slice(KAYNAK.indexOf('segments[1] === "gemini-ping"'), KAYNAK.indexOf('segments[1] === "manual-send"'));
  // G20: koşu kaydı sahip kimliğini ister → "id, meta" (yine kullanıcı jetonuyla, owners_self_select).
  assert.match(ping, /await userClient\.from\("owners"\)\.select\("id, meta"\)\.eq\("auth_user_id", user\.id\)/);
  assert.doesNotMatch(ping, /pingAdmin/);
});

// K41 kilit testi. Koşu (ağ yok, model çağrısı yok):
//   node --test supabase/functions/claude-proxy/anthropic-kapi.test.ts
// Node 24 tür silmeyi kendisi yapar. Üç katman:
//  1) kapı birimi: bayrak matrisi, tembel istemci, anahtarsız çökmeme
//  2) gerçek kod: index.ts'ten geminiGenerate + callClaude kaynağı alınır,
//     fetch sahte (Gemini 403), Anthropic sahte → bayrak kapalıyken çağrı 0
//  3) kapsam: index.ts'teki her messages.create/stream bir kapı değişkeninden
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import {
  ANTHROPIC_KAPALI_YANIT,
  AnthropicKapaliHatasi,
  anthropicAcik,
  anthropicKapisiKur,
} from "./anthropic-kapi.ts";
// geminiGenerate gövdeyi KVKK maskesinden geçirir (maske.js); gerçek kod onunla koşar.
import { maskeKur } from "./maske.js";
import { rolIstegi } from "./model-rol.js";

const INDEX = new URL("./index.ts", import.meta.url);
const kaynak = readFileSync(INDEX, "utf8");

const envDen = (o: Record<string, string | undefined>) => (ad: string) => o[ad];

test("anthropicAcik: yalnız tam 'true' açar", () => {
  for (const v of [undefined, "", "false", "0", "1", "TRUE", "True", "yes", " true"]) {
    assert.equal(anthropicAcik(envDen({ ANTHROPIC_FALLBACK_ENABLED: v })), false, `değer=${v}`);
  }
  assert.equal(anthropicAcik(envDen({ ANTHROPIC_FALLBACK_ENABLED: "true" })), true);
});

test("kapı: bayrak kapalı → istemci kurulmaz, null, olay kaydı", () => {
  let kurulan = 0;
  const olaylar: any[] = [];
  const kapi = anthropicKapisiKur({
    olustur: () => { kurulan++; return {}; },
    env: envDen({ ANTHROPIC_API_KEY: "sahte" }),
    kaydet: (o) => olaylar.push(o),
  });
  assert.equal(kapi("chat"), null);
  assert.equal(kapi("callClaude"), null);
  assert.equal(kurulan, 0);
  assert.deepEqual(olaylar.map((o) => `${o.yol}:${o.sebep}`), ["chat:bayrak_kapali", "callClaude:bayrak_kapali"]);
});

test("kapı: bayrak açık ama anahtar yok → kurucu çağrılmaz (çökmez)", () => {
  let kurulan = 0;
  const olaylar: any[] = [];
  const kapi = anthropicKapisiKur({
    olustur: () => { kurulan++; throw new Error("anahtarsız kurucu çağrıldı"); },
    env: envDen({ ANTHROPIC_FALLBACK_ENABLED: "true" }),
    kaydet: (o) => olaylar.push(o),
  });
  assert.equal(kapi("wa-cmd"), null);
  assert.equal(kurulan, 0);
  assert.equal(olaylar[0].sebep, "anahtar_yok");
});

test("kapı: bayrak açık + anahtar → tek istemci (tembel, önbellekli)", () => {
  let kurulan = 0;
  const kapi = anthropicKapisiKur({
    olustur: (k) => { kurulan++; return { k }; },
    env: envDen({ ANTHROPIC_FALLBACK_ENABLED: "true", ANTHROPIC_API_KEY: "sahte" }),
    kaydet: () => {},
  });
  const a = kapi("chat");
  const b = kapi("lead-tip");
  assert.equal(a, b);
  assert.deepEqual(a, { k: "sahte" });
  assert.equal(kurulan, 1);
});

// index.ts'ten üst düzey bir fonksiyonun kaynağını al (sütun 0'daki "}" ile biter).
function fonksiyonKaynagi(ad: string): string {
  const bas = kaynak.indexOf(`async function ${ad}(`);
  assert.ok(bas >= 0, `${ad} bulunamadı`);
  const son = kaynak.indexOf("\n}\n", bas);
  return kaynak.slice(bas, son + 2);
}

function callClaudeKur(env: Record<string, string | undefined>) {
  const sayac = { geminiFetch: 0, anthropicFetch: 0, kurulan: 0, create: 0 };
  const istekler: any[] = [];
  const sahteFetch = async (url: string) => {
    if (String(url).includes("generativelanguage.googleapis.com")) {
      sayac.geminiFetch++;
      return new Response('{"error":{"code":403,"status":"PERMISSION_DENIED"}}', { status: 403 });
    }
    if (String(url).includes("api.anthropic.com")) sayac.anthropicFetch++;
    throw new Error(`beklenmeyen fetch: ${url}`);
  };
  const anthropicKapi = anthropicKapisiKur({
    olustur: () => {
      sayac.kurulan++;
      return { messages: { create: async (p: any) => { sayac.create++; istekler.push(p); return { content: [{ type: "text", text: "ÜCRETLİ" }] }; } } };
    },
    env: envDen(env),
    kaydet: () => {},
  });
  const js = stripTypeScriptTypes(
    fonksiyonKaynagi("geminiGenerate") + "\n" + fonksiyonKaynagi("callClaude"),
  );
  // GEMINI_API_KEY hâlâ verilir: kod ortak anahtarı yeniden okursa "işletme anahtarı yok" sınaması kırmızı olur.
  const fab = new Function(
    "fetch", "GEMINI_API_KEY", "GEMINI_MODEL_FAST", "SANDBOX_MOCK_REPLY",
    "anthropicKapi", "AnthropicKapaliHatasi", "console", "maskeKur", "rolIstegi", "aiAcikMi", "geminiKaydet", "geminiTavanIzin",
    `${js}\nreturn callClaude;`,
  );
  const sessiz = { log() {}, error() {}, warn() {} };
  const callClaude = fab(
    sahteFetch, "sahte-master", "gemini-2.5-flash-lite", "SANDBOX",
    anthropicKapi, AnthropicKapaliHatasi, sessiz, maskeKur, rolIstegi, async () => true, async () => {}, async () => true, // G20 kill switch açık · Gemini kaydı sahte · işletme tavanı açık
  );
  return { callClaude, sayac, istekler };
}

// İşletmenin kendi Gemini anahtarı (BYO) olan çağrı: Gemini 403 → kapıya düşer.
const cagri = { rol: "taslak", system: "s", ownerBlock: "o", user: "u", geminiKey: "isletme-anahtari" };

test("gerçek callClaude: Gemini 403 + bayrak YOK → Anthropic 0, sabit yanıt hatası", async () => {
  const { callClaude, sayac } = callClaudeKur({ ANTHROPIC_API_KEY: "sahte" });
  await assert.rejects(callClaude(cagri), (e: any) => {
    assert.ok(e instanceof AnthropicKapaliHatasi);
    assert.equal(e.message, ANTHROPIC_KAPALI_YANIT);
    return true;
  });
  assert.deepEqual(sayac, { geminiFetch: 1, anthropicFetch: 0, kurulan: 0, create: 0 });
});

test("gerçek callClaude: Gemini 403 + bayrak 'false' → Anthropic 0", async () => {
  const { callClaude, sayac } = callClaudeKur({ ANTHROPIC_FALLBACK_ENABLED: "false", ANTHROPIC_API_KEY: "sahte" });
  await assert.rejects(callClaude(cagri), AnthropicKapaliHatasi);
  assert.equal(sayac.create + sayac.kurulan + sayac.anthropicFetch, 0);
});

test("gerçek callClaude: bayrak 'true' → düşüş çalışır (test boş değil kanıtı)", async () => {
  const { callClaude, sayac } = callClaudeKur({ ANTHROPIC_FALLBACK_ENABLED: "true", ANTHROPIC_API_KEY: "sahte" });
  assert.equal(await callClaude(cagri), "ÜCRETLİ");
  assert.deepEqual(sayac, { geminiFetch: 1, anthropicFetch: 0, kurulan: 1, create: 1 });
});

test("ortak ücretsiz Gemini anahtarı yolu 0: işletme anahtarı yoksa Gemini'ye istek yok, bayrak kapalı → Anthropic 0", async () => {
  const { callClaude, sayac } = callClaudeKur({ ANTHROPIC_API_KEY: "sahte" });
  const { geminiKey: _, ...anahtarsiz } = cagri;
  await assert.rejects(callClaude(anahtarsiz), AnthropicKapaliHatasi);
  assert.deepEqual(sayac, { geminiFetch: 0, anthropicFetch: 0, kurulan: 0, create: 0 });
});

test("işletme anahtarı yok + bayrak 'true' → doğrudan rolün Claude modeli (Gemini 0)", async () => {
  const { callClaude, sayac, istekler } = callClaudeKur({ ANTHROPIC_FALLBACK_ENABLED: "true", ANTHROPIC_API_KEY: "sahte" });
  const { geminiKey: _, ...anahtarsiz } = cagri;
  assert.equal(await callClaude(anahtarsiz), "ÜCRETLİ");
  assert.deepEqual(sayac, { geminiFetch: 0, anthropicFetch: 0, kurulan: 1, create: 1 });
  // İstek rol tablosundan: taslak → Sonnet 5, düşünme kapalı (kısa sınırda düşünce cevabı yemesin).
  assert.equal(istekler[0].model, "claude-sonnet-5");
  assert.deepEqual(istekler[0].thinking, { type: "disabled" });
  assert.equal(await callClaude({ ...anahtarsiz, rol: "siniflama", maxTokens: 256 }), "ÜCRETLİ");
  assert.equal(istekler[1].model, "claude-haiku-4-5");
  assert.equal(istekler[1].thinking, undefined);
});

test("kapsam: index.ts'te her Anthropic çağrısı kapı değişkeninden, modül yükünde istemci yok", () => {
  const satirlar = kaynak.split("\n");
  const cagriSatirlari = satirlar
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => /\.messages\.(create|stream)\(/.test(s) && !s.trim().startsWith("//"));
  assert.equal(cagriSatirlari.length, 9, "beklenen 9 çağrı noktası (7 create + 2 stream)");
  for (const { s, i } of cagriSatirlari) {
    assert.match(s, /\(?anthropic(!| as any\))?\.messages\./, `satır ${i + 1}: alıcı 'anthropic' değil`);
    const geri = satirlar.slice(Math.max(0, i - 80), i).join("\n");
    // G20: kapı async (harcama kapısı, 0102) → await + rol + max_tokens; /chat turu tek koşu (chatKosu).
    assert.match(geri, /(const anthropic|chatKosu) = .*await anthropicKapi\("[a-zA-Z-]+", \{/, `satır ${i + 1}: kapı bağlaması yok`);
  }
  // G20: kapı çağrılarının hepsi await'li ve rol + maxTokens taşır (işletme günlük $ tavanı + koşu kaydı).
  const kapiCagrilari = satirlar.filter((s) => /anthropicKapi\("/.test(s) && !s.trim().startsWith("//"));
  assert.equal(kapiCagrilari.length, 9, "beklenen 9 kapı çağrısı (callClaude + 8 doğrudan)");
  for (const s of kapiCagrilari) {
    assert.match(s, /await anthropicKapi\("[a-zA-Z-]+", \{ owner[^\n]*rol: [^\n]*maxTokens: /, `kapı çağrısı eksik: ${s.trim()}`);
  }
  // Üst düzeyde (sütun 0) istemci kurulumu ve ANTHROPIC_KEY! kalmadı.
  assert.doesNotMatch(kaynak, /^const anthropic = new Anthropic/m);
  assert.doesNotMatch(kaynak, /ANTHROPIC_API_KEY"\)!/);
  // api.anthropic.com'a doğrudan fetch yok.
  assert.doesNotMatch(kaynak, /api\.anthropic\.com/);
  // new Anthropic yalnız kapı fabrikasında.
  const kurucular = satirlar.filter((s) => s.includes("new Anthropic(") && !s.trim().startsWith("//"));
  assert.equal(kurucular.length, 1);
  assert.match(kurucular[0], /anthropicKapisiKur\(\{ olustur:/);
});

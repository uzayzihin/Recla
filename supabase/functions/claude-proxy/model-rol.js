// Rol başına model · resmi tarife · istek ayarı (5 Eki 2026). TEK NOKTA: claude-proxy'de model adı,
// fiyat ve düşünme ayarı yalnız burada yazılır; index.ts rol adıyla ister.
//
// Kaynak izi (Kaynak İzi, ham ders satırı birebir):
//   AA "use the right model for the right task" — 01M080C5Z3J4NWG1WJXBY29WEM 02-ALTYAZI-ASR:295
//   (Bilinc/orkestra/plan-anlik/20261005-MODEL-SECIMI-DERS-SONUC.md §2 A1). Büyük düşünme, plan ve yargı
//   en güçlü modelle; hacimli, dar, tekrar eden iş ucuz modelle (aynı SONUC A5–A8, A12–A14). Rol → model
//   eşlemesi o SONUC'un önerisidir [TÜRETİLDİ, dersten]; ders "şu rolde şu sürüm" demez.
//
// Fiyat: [RESMİ] https://platform.claude.com/docs/en/about-claude/pricing (5 Eki 2026 okundu; sayfa
// "For the most current pricing information, visit claude.com/pricing" diyor). $ / 1M token.
//
// Gemini: proxy'nin ortak ücretsiz ("master") anahtarı KALDIRILDI. Ücretsiz katmanda gönderilen içerik
// Google ürün/model geliştirmede kullanılır ve insan inceleyici okuyabilir; istisna yalnız AEA, İsviçre,
// Birleşik Krallık — Türkiye yok [RESMİ] ai.google.dev/gemini-api/terms (aynı SONUC §5). Kalan tek
// Gemini yolu işletmenin KENDİ anahtarıdır (owners.meta.api_keys.gemini); bkz. geminiAnahtari.
//
// Dış bağımlılık yok: Deno ve Node aynı dosyayı yükler (test/proxy-model-rol.test.mjs).

export const FIYAT_KAYNAGI = "https://platform.claude.com/docs/en/about-claude/pricing";

// Model kimlikleri (Anthropic API, tarihsiz takma ad).
export const OPUS = "claude-opus-5-5";
export const SONNET = "claude-sonnet-5";
export const HAIKU = "claude-haiku-4-5";

// Rol tablosu. dusun: modelin kendi düşünmesi açık mı. effort: output_config.effort (Haiku 4.5'te yok).
// Her satırın "nerede" alanı claude-proxy'de o rolü isteyen yerdir (0 = bugün çağıran yok).
export const ROLLER = Object.freeze({
  // Büyük beyin: Stratejik Nişan, teşhis, plan (SONUC §2 satır 1-2 · A12/A17/A39).
  nisan:     { model: OPUS,   dusun: true,  effort: "high", nerede: "0 (proxy'de çağıran yok)" },
  teshis:    { model: OPUS,   dusun: true,  effort: "high", nerede: "0 (teşhis formu n8n'de)" },
  plan:      { model: OPUS,   dusun: true,  effort: "high", nerede: "/onboard satış planı" },
  // Taslak, sohbet, yanıt: Sonnet 5 — fiş 20261005-1432 İŞ(1) kararı. SONUC §2 satır 5 taslakta Sonnet (A32) der;
  // satır 6 sohbette Haiku 4.5 yönlendirici + nişan sorusunda Opus 5.5 önerir (bu tablo onu uygulamaz).
  taslak:    { model: SONNET, dusun: false, effort: null,   nerede: "/draft · send_batch · takip (followup-now · followup-scan)" },
  sohbet:    { model: SONNET, dusun: true,  effort: "medium", nerede: "/chat · WhatsApp komut" },
  yanit:     { model: SONNET, dusun: false, effort: null,   nerede: "/reply · recla_draft_reply · gelen cevap taslağı (wa · gmail-poll)" },
  // Hacimli, dar iş: Haiku 4.5 (SONUC §2 satır 7 · A30 "Haiku 4.5 for normalisation", A36).
  siniflama: { model: HAIKU,  dusun: false, effort: null,   nerede: "/score" },
  cikarim:   { model: HAIKU,  dusun: false, effort: null,   nerede: "0 (proxy'de çağıran yok)" },
  hacim:     { model: HAIKU,  dusun: false, effort: null,   nerede: "/lead-tip" },
});

export function rolModeli(rol) {
  const r = ROLLER[rol];
  if (!r) throw new Error(`bilinmeyen model rolü: ${rol}`);
  return r.model;
}

// Düşünmesi kapatılamayan modelde (Opus 5.5) düşünce max_tokens'tan yer; kısa sınır cevabı boş bırakır.
const DUSUNEN_EN_AZ_TOKEN = 16000;

// ── G20 · HARCAMA TAVANLARI (6 Eki 2026) · TEK YER ──────────────────────────────────────────────────
// Kaynak izi: HGrVMaJI Multiple Models Part 2 ASR:9 "Now your daily limit is controlled from one place."
// $ değerleri yalnız burada; canlı düğmeler (kill switch · günlük koşu tavanı) platform_flags'te (0102).
//
// İstek başı token tavanı, model başına. lX9YlG3M Loops For Agentic Systems ASR:567-570 "how can you limit the
// number of tokens used on each run … maximum number of tokens you can set". Çağıran fazlasını isterse kırpılır.
// Değerler [TÜRETİLDİ]: Sonnet 8.000 = /chat'in bugünkü sınırı (index.ts "max_tokens 64K → 8K"); Opus 32.000 =
// /onboard plan rolünün 64.000'i yarıya (Opus düşüncesi max_tokens'ın içinde, 16.000 altı cevabı boş bırakır);
// Haiku 1.024 = callClaude varsayılanı. Ders sayı vermez.
export const MAX_TOKENS_TAVANI = Object.freeze({ [OPUS]: 32000, [SONNET]: 8000, [HAIKU]: 1024 });
export function maxTokensTavani(model) {
  return MAX_TOKENS_TAVANI[model] ?? Math.min(...Object.values(MAX_TOKENS_TAVANI));
}

// İstek başı en kötü $ = tavan token × modelin çıktı fiyatı (girdi tokeni çağrıdan önce bilinmez; kayıtta sayılır).
// a0GjG6td AI Graph Engineering ASR:5359-5360 "how much money you still have meaning can i still create this or not".
export function istekEnKotuUsd(model, maxTokens) {
  const { tarife } = tarifeSec(model);
  const t = Math.min(maxTokens ?? maxTokensTavani(model), maxTokensTavani(model));
  return Math.round(t * tarife.out / 1_000_000 * 100000) / 100000;
}
// En pahalı satır Opus 32.000 × 20 $/M = 0,64 $. SQL kopyası: 0102 ai_kosu_ac v_istek_tavan (test kilitler).
export const ISTEK_TAVAN_USD = 0.65;

// Platform (Recla'nın Anthropic anahtarı) günlük $ tavanı, bütün işletmeler toplamı. lX9YlG3M ASR:226-227 "how many
// tokens will i allow this system to use how much money do i have available in my api key". Değer [TÜRETİLDİ]:
// iş planı tavanlarının toplamı 0,10+0,30+0,50 = 0,90 → 1,00 $; ilk koşuda ölçülür, ödeme gelince yükselir.
export const PLATFORM_GUNLUK_TAVAN_USD = 1.00;

// İşletmenin KENDİ Gemini anahtarı: işletme başı günlük tavan VARSAYILANI (şef kararı 6 Eki). a0GjG6td ASR:5427-5428
// "make sure you have boundaries hard limits" · lX9YlG3M ASR:226-227 "how much money do i have available in my api key":
// sınır anahtarın sahibine bağlı, Recla tavanından ayrı. Değeri o işletmenin patronu değiştirir (0102
// isletme_gemini_tavani_ayarla). [YER TUTUCU · TÜRETİLDİ]: ders sayı vermez; 200 çağrı ≈ /chat + taslak günlük kullanımı,
// 2.000.000 jeton = 200 × (≈8.000 girdi + 2.000 çıktı). Gerçek değer ilk ölçümden sonra kullanıcı kararıdır.
export const ISLETME_GEMINI_GUNLUK_VARSAYILAN = Object.freeze({ cagri: 200, jeton: 2_000_000 });

// Koşu başı istek tavanı: lX9YlG3M ASR:395-397 "the cost per run … plus the number of times it needs to complete the
// task". Bir koşu = bir kullanıcı işi; /chat araç döngüsü en çok 2 tur (index.ts "for (let iter = 0; iter < 2").
export const KOSU_ISTEK_TAVANI = 2;

/**
 * Anthropic istek ayarı: { model, max_tokens, thinking?, output_config?, tool_choice? }.
 * zorunluArac: ilk turda araç çağrısı zorunlu (sohbet). Kurallar [RESMİ, platform.claude.com/docs/en/build-with-claude/thinking]:
 *  - Opus 5.5: düşünme kapatılamaz (thinking parametresi gönderilmez), zorunlu tool_choice 400 → "auto".
 *  - Sonnet 5: düşünme gönderilmezse açık çalışır; kapalı rolde {type:"disabled"} yazılır (kısa sınırda
 *    düşünce cevabı yemesin). "Forced tool use … works with adaptive thinking": zorunlu araç düşünme
 *    ayarını DEĞİŞTİRMEZ. "you can't toggle thinking in the middle of a turn, including during the tool-use
 *    loop" (değişirse "silently disables thinking"): aynı rolün araç döngüsündeki iki isteği aynı
 *    thinking + output_config'i taşır; yalnız tool_choice değişir.
 *  - Haiku 4.5: thinking/effort gönderilmez (effort bu modelde hata).
 */
export function rolIstegi(rol, { maxTokens = 1024, zorunluArac = false, dusun } = {}) {
  const r = ROLLER[rol];
  if (!r) throw new Error(`bilinmeyen model rolü: ${rol}`);
  // G20: istek başı token tavanı (lX9YlG3M ASR:567-570 "limit the number of tokens used on each run … max tokens").
  const istek = { model: r.model, max_tokens: Math.min(maxTokens, maxTokensTavani(r.model)) };
  const acik = dusun ?? r.dusun;
  if (r.model === OPUS) {
    istek.max_tokens = Math.min(Math.max(maxTokens, DUSUNEN_EN_AZ_TOKEN), maxTokensTavani(OPUS));
    istek.output_config = { effort: r.effort ?? "high" };
    if (zorunluArac) istek.tool_choice = { type: "auto" };
  } else if (r.model === SONNET) {
    if (acik) {
      istek.thinking = { type: "adaptive", display: "summarized" };
      if (r.effort) istek.output_config = { effort: r.effort };
    } else {
      istek.thinking = { type: "disabled" };
    }
    if (zorunluArac) istek.tool_choice = { type: "any" };
  }
  return istek;
}

// Resmi tarife ($ / 1M token): girdi · 5 dk önbellek yazma · önbellek okuma · çıktı.
// Eski kayıtlar için önceki modeller de durur (kayıt hangi modelle yazıldıysa o fiyatla okunur).
export const FIYAT_TARIFE = Object.freeze({
  "claude-opus-5-5":   { in: 4, cw: 5,    cr: 0.20, out: 20 },
  "claude-opus-5":     { in: 5, cw: 6.25, cr: 0.50, out: 25 },
  "claude-opus-4-8":   { in: 5, cw: 6.25, cr: 0.50, out: 25 },
  "claude-sonnet-5-5": { in: 2, cw: 2.50, cr: 0.20, out: 10 },
  "claude-sonnet-5":   { in: 2, cw: 2.50, cr: 0.20, out: 10 },
  "claude-sonnet-4-6": { in: 3, cw: 3.75, cr: 0.30, out: 15 },
  "claude-haiku-4-5":  { in: 1, cw: 1.25, cr: 0.10, out: 5 },
});
// Tanınmayan Claude modeli tavanı düşük göstermesin: tablodaki en pahalı satırla sayılır.
const EN_PAHALI = Object.values(FIYAT_TARIFE).reduce((a, b) => (b.out > a.out ? b : a));

/** model → { tarife, kaynak }. Tarihli kimlik (claude-haiku-4-5-20251001) takma adına iner. */
export function tarifeSec(model) {
  const m = String(model ?? "").toLowerCase().replace(/-\d{8}$/, "");
  if (FIYAT_TARIFE[m]) return { tarife: FIYAT_TARIFE[m], kaynak: "resmi" };
  return { tarife: EN_PAHALI, kaynak: "bilinmeyen_model" };
}

/**
 * Kullanım → $ (5 ondalık). Gemini turu işletmenin kendi anahtarıyla gider: Recla'ya maliyeti 0.
 * Sağlayıcı kendi maliyetini yazdıysa (cost_usd sayı) dokunulmaz.
 */
export function maliyetUsd(usage, model) {
  if (!usage) return 0;
  const ad = String(model ?? usage.model ?? "");
  if (/^gemini/i.test(ad) || usage.source === "gemini" || usage.source === "gemini-byo") return 0;
  const inT = usage.input_tokens || 0;
  const outT = usage.output_tokens || 0;
  const cr = usage.cache_read_input_tokens || 0;
  const cw = usage.cache_creation_input_tokens || 0;
  if (inT + outT + cr + cw === 0) return 0;
  const { tarife: T } = tarifeSec(ad);
  // Düşünce tokenleri output_tokens'ın içinde gelir; ayrı alan yalnız output_tokens 0 ise eklenir.
  const dusunce = (outT === 0 && usage.thinking_tokens) ? usage.thinking_tokens : 0;
  const usd = (inT * T.in + (outT + dusunce) * T.out + cr * T.cr + cw * T.cw) / 1_000_000;
  return Math.round(usd * 100000) / 100000;
}

/** usage + model + cost_usd + fiyat kaynağı (kayıt ve günlük tavan bu alanı toplar). */
export function kullanimMaliyetli(usage, model) {
  if (!usage) return null;
  if (typeof usage.cost_usd === "number") return { ...usage };
  const m = usage.model ?? model ?? null;
  const gemini = /^gemini/i.test(String(m ?? "")) || usage.source === "gemini" || usage.source === "gemini-byo";
  return {
    ...usage,
    model: m,
    cost_usd: maliyetUsd(usage, m),
    fiyat: gemini ? "isletme_anahtari" : tarifeSec(m).kaynak === "resmi" ? FIYAT_KAYNAGI : "bilinmeyen_model_en_pahali",
  };
}

// İşletme başı günlük tavan ($, son 24 saat · chat_messages.usage.cost_usd toplamı). Değerler 5 Eki 2026
// öncesiyle AYNI (index.ts handleChat + /owner/usage-today'de iki kopyaydı); yalnız sayılan $ resmi fiyatla.
export const GUNLUK_TAVAN_USD = Object.freeze({ free: 0.10, pro: 0.30, business: 0.50 });
export function gunlukTavanUsd(plan) {
  return GUNLUK_TAVAN_USD[String(plan ?? "free")] ?? GUNLUK_TAVAN_USD.free;
}

// Gemini yalnız işletmenin kendi anahtarıyla. Ortak ücretsiz anahtar yok (yukarıda).
export const GEMINI_EGITIM_UYARISI =
  "Gemini anahtarınız ücretsiz katmandaysa Google gönderilen içeriği ürün ve model geliştirmede kullanabilir ve insan inceleyiciler okuyabilir (Türkiye istisna bölgede değil). İşletme verisi için ücretli (faturalı) Gemini anahtarı kullanın.";

export function geminiAnahtari(owner) {
  const k = owner?.meta?.api_keys?.gemini;
  return (typeof k === "string" && k.length > 5) ? k : undefined;
}

// G20 (6 Eki 2026) · YAPAY ZEKÂ HARCAMA KAPISI. Recla'nın parasıyla giden her Anthropic isteği buradan geçer:
//   1. koşu açılmadan önce veritabanında TEK karar (0102 ai_kosu_ac): kill switch · yol başına günlük koşu tavanı ·
//      işletme günlük $ · platform günlük $ · istek başı en kötü $. Karar okunamazsa RET (fail-closed).
//   2. koşu açılınca istemci sarılır: yalnız açılan model ve max_tokens, koşu başı en çok KOSU_ISTEK_TAVANI istek.
//   3. her istekten sonra usage + resmi fiyatla $ + süre events'e (0102 ai_istek_kaydet). Kayıt yazılamazsa sonraki
//      koşular açılmaz: denetimsiz harcama olmaz.
//   Kayıt yalnız izin listesi: usd · jeton (4 sayı) · çağrı · süre · sonuç + kosu_id · yol · model (kişisel alan 0).
//   Düğme 0102 ai_harcama_anahtari / ai_kosu_tavani_ayarla: girişli PCS yönetici + aal2 (a0GjG6td :5431-5432 "that login must also have 2fa or mfa").
//
// Kaynak izi (ham ders satırı birebir):
//   a0GjG6td AI Graph Engineering 02-ALTYAZI-ASR-SES.txt:5427-5428 "make sure you have boundaries hard limits and make
//     sure you audit everything you do regardless of what you're doing"
//   a0GjG6td :5428-5432 "make sure you have a kill switch … available to you … you have to log in to somewhere to press
//     that kill switch and that login must also have 2fa or mfa" → düğme claude-proxy /admin/ai-kill (girişli yönetici), değer platform_flags'te.
//   lX9YlG3M Loops For Agentic Systems ASR:394-395 "we are not talking about about the cost per prompt we are talking about
//     the cost per run" → ai.kosu (koşu) + ai.istek (kosu_id ile) ayrı satır.
//   YV7bVCQO OpenAI API (Paid) ASR:48 "set your daily limit temporarily to 1 and run the workflow once" → 0102
//     ai_gunluk_kosu_tavani başlangıcı 1.
//
// Dış bağımlılık yok: Deno ve Node aynı dosyayı yükler (test/ai-harcama-kapisi.test.mjs).

import {
  ISTEK_TAVAN_USD, KOSU_ISTEK_TAVANI, PLATFORM_GUNLUK_TAVAN_USD,
  gunlukTavanUsd, istekEnKotuUsd, kullanimMaliyetli, rolIstegi,
} from "./model-rol.js";

export class HarcamaRetHatasi extends Error {
  constructor(yol, sebep) {
    super(`harcama kapısı: ${sebep} (${yol})`);
    this.name = "HarcamaRetHatasi";
    this.yol = yol;
    this.sebep = sebep;
  }
}

/** Anthropic usage → kayıt jetonu: yalnız dört sayısal alan (kişisel/serbest alan taşımaz). */
export function jetonlar(usage) {
  const s = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
  return {
    girdi: s(usage?.input_tokens), onbellek_yazma: s(usage?.cache_creation_input_tokens),
    onbellek_okuma: s(usage?.cache_read_input_tokens), cikti: s(usage?.output_tokens),
  };
}

/** Gemini usageMetadata → kayıt jetonu (aynı dört alan). promptTokenCount önbelleği içerir; düşünce çıktıya sayılır. */
export function geminiJetonlar(u) {
  const s = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
  const onbellek = s(u?.cachedContentTokenCount);
  return {
    girdi: Math.max(0, s(u?.promptTokenCount) - onbellek), onbellek_yazma: 0, onbellek_okuma: onbellek,
    cikti: s(u?.candidatesTokenCount) + s(u?.thoughtsTokenCount),
  };
}

function varsayilanGunluk(o) {
  console.warn(`[ai-harcama] ${JSON.stringify(o)}`);
}

/**
 * rpc(ad, parametreler) → Promise<{ data, error }> (supabase-js admin.rpc ile aynı biçim).
 * Dönen kapı: ac(istemci, { yol, ownerId, plan, rol, maxTokens }) → sarılmış istemci | null (ret).
 */
export function harcamaKapisiKur({ rpc, saat = () => Date.now(), gunluk = varsayilanGunluk, saglayici = "anthropic" }) {
  let kayitBozuk = null; // ilk yazılamayan kaydın nedeni; doluysa yeni koşu açılmaz

  async function istekKaydet(kosu, usage, sonuc, t0) {
    const u = usage ? kullanimMaliyetli({ ...usage }, kosu.model) : null;
    try {
      const { error } = await rpc("ai_istek_kaydet", {
        p_kosu_id: kosu.kosuId, p_owner_id: kosu.ownerId, p_yol: kosu.yol, p_model: kosu.model,
        // Yalnız izin listesi (0102 ai_istek_kaydet): jeton dört sayı + usd + sonuç + süre; model cevabı/istem yazılmaz.
        p_jeton: jetonlar(usage), p_usd: u?.cost_usd ?? 0, p_sonuc: sonuc, p_sure_ms: Math.max(0, saat() - t0),
      });
      if (error) throw error;
    } catch (e) {
      kayitBozuk = String(e?.message ?? e).slice(0, 200);
      gunluk({ olay: "ai_istek_kaydi_yazilamadi", yol: kosu.yol, kosu_id: kosu.kosuId, cost_usd: u?.cost_usd ?? null, hata: kayitBozuk });
    }
  }

  function sar(istemci, kosu) {
    let kalan = KOSU_ISTEK_TAVANI;
    const denetle = (req) => {
      if (kalan <= 0) throw new HarcamaRetHatasi(kosu.yol, "kosu_istek_tavani");
      if (req?.model !== kosu.model) throw new HarcamaRetHatasi(kosu.yol, "model_kosu_disi");
      if (!(req?.max_tokens > 0) || req.max_tokens > kosu.maxTokens) throw new HarcamaRetHatasi(kosu.yol, "max_tokens_kosu_disi");
      kalan--;
    };
    return {
      kosuId: kosu.kosuId,
      messages: {
        async create(req, opts) {
          denetle(req);
          const t0 = saat();
          let res;
          try {
            res = await istemci.messages.create(req, opts);
          } catch (e) {
            await istekKaydet(kosu, null, "hata", t0);
            throw e;
          }
          await istekKaydet(kosu, res?.usage, "tamam", t0);
          return res;
        },
        stream(req, opts) {
          denetle(req);
          const t0 = saat();
          const akis = istemci.messages.stream(req, opts);
          let usage = null;
          let kaydedildi = false;
          return new Proxy(akis, {
            get(hedef, ad) {
              if (ad === Symbol.asyncIterator) {
                return async function* () {
                  let sonuc = "yarida"; // tüketici döngüden erken çıkarsa (break) finally yine kaydeder
                  try {
                    for await (const ev of hedef) {
                      if (ev?.type === "message_start" && ev.message?.usage) usage = { ...ev.message.usage };
                      else if (ev?.type === "message_delta" && ev.usage) usage = { ...(usage ?? {}), ...ev.usage };
                      yield ev;
                    }
                    sonuc = "tamam";
                  } catch (e) {
                    sonuc = "hata";
                    throw e;
                  } finally {
                    if (!kaydedildi) { kaydedildi = true; await istekKaydet(kosu, usage, sonuc, t0); }
                  }
                };
              }
              const v = Reflect.get(hedef, ad, hedef);
              return typeof v === "function" ? v.bind(hedef) : v;
            },
          });
        },
      },
    };
  }

  async function ac(istemci, { yol, ownerId = null, plan = null, rol, maxTokens }) {
    const ret = (sebep, ek = {}) => { gunluk({ olay: "ai_kosu_ret", yol, sebep, ...ek }); return null; };
    if (!istemci) return null;
    if (kayitBozuk) return ret("kayit_yazilamadi", { hata: kayitBozuk });
    let istek;
    try { istek = rolIstegi(rol, { maxTokens }); } catch (e) { return ret("rol_yok", { rol }); }
    const enKotu = istekEnKotuUsd(istek.model, istek.max_tokens);
    if (!(enKotu <= ISTEK_TAVAN_USD)) return ret("istek_tavani", { en_kotu_usd: enKotu });
    let karar;
    try {
      const { data, error } = await rpc("ai_kosu_ac", {
        p_owner_id: ownerId, p_yol: yol, p_saglayici: saglayici, p_model: istek.model, p_max_tokens: istek.max_tokens,
        p_isletme_tavan_usd: gunlukTavanUsd(plan), p_platform_tavan_usd: PLATFORM_GUNLUK_TAVAN_USD,
        p_istek_en_kotu_usd: enKotu,
      });
      if (error) throw error;
      karar = Array.isArray(data) ? data[0] : data;
    } catch (e) {
      return ret("kapi_okunamadi", { hata: String(e?.message ?? e).slice(0, 200) });
    }
    if (!karar || karar.izin !== true || karar.kosu_id == null) return ret(karar?.sebep ?? "karar_yok", { karar });
    return sar(istemci, { kosuId: karar.kosu_id, yol, ownerId, model: istek.model, maxTokens: istek.max_tokens });
  }

  return { ac, durum: () => ({ kayitBozuk }) };
}

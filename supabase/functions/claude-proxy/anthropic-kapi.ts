// K41 (27 Eyl 2026): ücretli Anthropic düşüş kilidi.
// Tahsilat 0 iken Gemini hata verince ücretli Anthropic'e otomatik düşüş
// KAPALI. Tüm Anthropic çağrıları bu tek kapıdan geçer:
//   ANTHROPIC_FALLBACK_ENABLED === "true" değilse istemci kurulmaz, çağrı 0.
// Varsayılan (bayrak yok / "false" / başka her değer) = kapalı.
// İstemci tembel kurulur: ANTHROPIC_API_KEY yoksa modül yükü çökmez.
// Deno'ya özgü import yok; node:test ile de koşar (anthropic-kapi.test.ts).

export const ANTHROPIC_KAPALI_YANIT =
  "Asistan şu an sınırlı çalışıyor. Birazdan tekrar deneyebilirsin.";

export class AnthropicKapaliHatasi extends Error {
  yol: string;
  constructor(yol: string) {
    super(ANTHROPIC_KAPALI_YANIT);
    this.name = "AnthropicKapaliHatasi";
    this.yol = yol;
  }
}

type EnvOku = (ad: string) => string | undefined;
type KapiOlayi = { olay: "anthropic_kapali"; yol: string; sebep: "bayrak_kapali" | "anahtar_yok" };

const denoEnv: EnvOku = (ad) => (globalThis as any).Deno?.env?.get(ad);

export function anthropicAcik(env: EnvOku = denoEnv): boolean {
  return env("ANTHROPIC_FALLBACK_ENABLED") === "true";
}

// Olay kaydı: fonksiyon günlüğüne tek satır JSON (Supabase Logs'ta
// "anthropic_kapali" ile aranır). Ayrı events tablosu yok.
function varsayilanKaydet(o: KapiOlayi) {
  console.warn(`[anthropic-kilit] ${JSON.stringify(o)}`);
}

export function anthropicKapisiKur<T>(opts: {
  olustur: (apiKey: string) => T;
  env?: EnvOku;
  kaydet?: (o: KapiOlayi) => void;
}): (yol: string) => T | null {
  const env = opts.env ?? denoEnv;
  const kaydet = opts.kaydet ?? varsayilanKaydet;
  let istemci: T | null = null;
  return (yol: string) => {
    if (!anthropicAcik(env)) {
      kaydet({ olay: "anthropic_kapali", yol, sebep: "bayrak_kapali" });
      return null;
    }
    const apiKey = env("ANTHROPIC_API_KEY");
    if (!apiKey) {
      kaydet({ olay: "anthropic_kapali", yol, sebep: "anahtar_yok" });
      return null;
    }
    if (!istemci) istemci = opts.olustur(apiKey);
    return istemci;
  };
}

// vaka-geri · saf iş mantığı (recla-bilinc#785). Ağ ve Supabase yok; index.ts bağlar, kapi.test.ts sınar.
export const VAKA_RE = /^[a-z0-9-]{2,40}$/;
export const ANAHTAR_RE = /^[A-Za-z0-9_-]{24,64}$/;
export const SES_TUR: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg" };
export const SES_EN_COK_BAYT = 8 * 1024 * 1024;
export const SES_EN_COK_SANIYE = 300;
export const GUNLUK_TAVAN = 40;

export async function ozet(metin: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(metin));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

function esit(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let f = 0;
  for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}

/** VAKA_ANAHTARLARI ortamı: {"elifyatirim":"<sha256 hex>"}. Bozuk ya da yoksa herkes reddedilir (kapalı başarısız). */
export function anahtarlar(ham: string | undefined): Record<string, string> {
  try {
    const j = JSON.parse(ham ?? "");
    if (!j || typeof j !== "object" || Array.isArray(j)) return {};
    const o: Record<string, string> = {};
    for (const [k, v] of Object.entries(j)) if (VAKA_RE.test(k) && typeof v === "string" && /^[0-9a-f]{64}$/.test(v)) o[k] = v;
    return o;
  } catch { return {}; }
}

export async function yetkili(vaka: unknown, anahtar: unknown, tablo: Record<string, string>): Promise<boolean> {
  if (typeof vaka !== "string" || !VAKA_RE.test(vaka)) return false;
  if (typeof anahtar !== "string" || !ANAHTAR_RE.test(anahtar)) return false;
  const beklenen = tablo[vaka];
  if (!beklenen) return false;
  return esit(await ozet(anahtar), beklenen);
}

export function sesTuru(mime: string | null | undefined): string | null {
  const m = (mime ?? "").split(";")[0].trim().toLowerCase();
  return SES_TUR[m] ?? null;
}

export function adimTemizle(a: unknown): string | null {
  if (typeof a !== "string") return null;
  const t = a.replace(/[\u0000-\u001f]/g, " ").trim();
  return t ? t.slice(0, 300) : null;
}

export function kokenIzinli(koken: string | null, izinli: string[]): boolean {
  return !!koken && izinli.includes(koken);
}

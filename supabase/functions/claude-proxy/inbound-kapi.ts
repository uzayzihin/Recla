// /inbound sır kapısı (27 Eyl 2026, güvenlik fişi A).
// Eski davranış: RECLA_WEBHOOK_SECRET ortamda yoksa HER istek kabul
// ediliyordu ("pilot mode"). Canlıda bu değişken yok; yani telefon
// numarasını bilen herkes lead mesajı yazdırabiliyor, `manual` kanalıyla
// herhangi bir owner/lead'e mesaj ekleyebiliyordu.
// Yeni davranış, bu dosyadaki cron uçlarının deseninin aynısı:
//   env yok/boş → 503 (sunucu kurulu değil, kapalı başarısız)
//   başlık yok/yanlış → 401
//   başlık doğru → geçer
// Sır değeri yalnız ortamdan okunur; yanıt metnine ve kayda yazılmaz.
// Deno'ya özgü import yok; node:test ile de koşar (inbound-kapi.test.ts).

type EnvOku = (ad: string) => string | undefined;

export const INBOUND_SIR_ENV = "RECLA_WEBHOOK_SECRET";
export const INBOUND_SIR_BASLIK = "x-recla-webhook-secret";

const denoEnv: EnvOku = (ad) => (globalThis as any).Deno?.env?.get(ad);

// Sabit süreli karşılaştırma: uzunluk farkında da tüm baytlar gezilir,
// böylece yanıt süresi ön-ekin ne kadar tuttuğunu sızdırmaz.
function esitMi(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  const n = Math.max(x.length, y.length);
  let fark = x.length ^ y.length;
  for (let i = 0; i < n; i++) fark |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return fark === 0;
}

export type InboundKapiSonucu =
  | { ok: true }
  | { ok: false; durum: 401 | 503; mesaj: string };

export function inboundSirKontrol(saglanan: string | null, env: EnvOku = denoEnv): InboundKapiSonucu {
  const beklenen = env(INBOUND_SIR_ENV);
  if (!beklenen) {
    return { ok: false, durum: 503, mesaj: `${INBOUND_SIR_ENV} env not configured` };
  }
  if (!saglanan || !esitMi(saglanan, beklenen)) {
    return { ok: false, durum: 401, mesaj: "invalid webhook secret" };
  }
  return { ok: true };
}

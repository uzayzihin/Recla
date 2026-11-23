// vaka-geri · Supabase Edge Function (recla-bilinc#785). Vaka sayfasındaki «Onaylıyorum» ve «Sesli yorum bırak» düğmelerinin
// TEK arka kapısı. İş mantığı kapi.ts'te (sınanır); burada service_role istemcisi ve uçlar bağlanır.
//
// Uçlar (/functions/v1/vaka-geri altında; hepsi POST, anahtar gövdede — adres satırına ve loglara düşmez):
//   POST /onay   JSON { vaka, anahtar, adim }                    → 201 { id }
//   POST /ses    multipart: vaka, anahtar, saniye, ses (dosya)   → 201 { id }
//   POST /liste  JSON { vaka, anahtar }                          → 200 { kayitlar: [{ id, tur, adim, saniye, zaman, url? }] }
// Hata: 400 girdi · 401 anahtar · 403 köken · 404 yol · 413 boyut · 415 tür · 429 günlük tavan · 500 sunucu.
//
// Ortam (değer yalnız Supabase sırlarında): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//   Anahtar özetleri vaka_anahtar tablosunda (0118); isteğe bağlı VAKA_ANAHTARLARI sırrı {"vaka":"<sha256>"} tabloyu ezer.
//   Anahtarın kendisi yalnız müşteriye giden bağlantının # kısmında.
//   VAKA_KOKENLER     isteğe bağlı, virgüllü; varsayılan https://recla.app
// Dağıtım: supabase functions deploy vaka-geri --no-verify-jwt   (tarayıcıda Supabase oturumu yok; kapı anahtar özeti)
// AA: service_role yalnız sunucuda (Build Your Own Outreach & Copy Check Tool [hvcj0D2C] #9 «find the API keys, copy the
// service role key and pass it to the build.» — derleme/sunucu tarafına; tarayıcıya asla).
import { createClient } from "@supabase/supabase-js";
import {
  adimTemizle, anahtarlar, GUNLUK_TAVAN, kokenIzinli, SES_EN_COK_BAYT, SES_EN_COK_SANIYE, sesTuru, yetkili,
} from "./kapi.ts";

const env = (ad: string) => Deno.env.get(ad);
const admin = createClient(env("SUPABASE_URL") ?? "", env("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});
const KOKENLER = (env("VAKA_KOKENLER") ?? "https://recla.app").split(",").map((s) => s.trim()).filter(Boolean);

function yanit(durum: number, govde: unknown, koken: string | null): Response {
  const h = new Headers({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Vary": "Origin" });
  if (koken && kokenIzinli(koken, KOKENLER)) {
    h.set("Access-Control-Allow-Origin", koken);
    h.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    h.set("Access-Control-Allow-Headers", "content-type");
  }
  return new Response(durum === 204 ? null : JSON.stringify(govde), { status: durum, headers: h });
}

let onbellek: { zaman: number; tablo: Record<string, string> } | null = null;
async function anahtarTablosu(): Promise<Record<string, string>> {
  const ortam = anahtarlar(env("VAKA_ANAHTARLARI"));
  if (Object.keys(ortam).length) return ortam;
  if (onbellek && Date.now() - onbellek.zaman < 60_000) return onbellek.tablo;
  const { data, error } = await admin.from("vaka_anahtar").select("vaka,ozet");
  if (error) throw error;
  const tablo = anahtarlar(JSON.stringify(Object.fromEntries((data ?? []).map((r) => [r.vaka, r.ozet]))));
  onbellek = { zaman: Date.now(), tablo };
  return tablo;
}

async function tavanDoldu(vaka: string): Promise<boolean> {
  const bugun = new Date(); bugun.setUTCHours(0, 0, 0, 0);
  const { count, error } = await admin.from("vaka_geri_bildirim").select("id", { count: "exact", head: true })
    .eq("vaka", vaka).gte("olusturma", bugun.toISOString());
  if (error) throw error;
  return (count ?? 0) >= GUNLUK_TAVAN;
}

Deno.serve(async (req) => {
  const koken = req.headers.get("origin");
  if (req.method === "OPTIONS") return yanit(204, null, koken);
  if (!kokenIzinli(koken, KOKENLER)) return yanit(403, { hata: "koken" }, koken);
  if (req.method !== "POST") return yanit(404, { hata: "yol" }, koken);
  const yol = new URL(req.url).pathname.replace(/^.*\/vaka-geri/, "") || "/";
  try {
    const tablo = await anahtarTablosu();
    if (yol === "/onay" || yol === "/liste") {
      const g = await req.json().catch(() => null) as Record<string, unknown> | null;
      if (!g || !(await yetkili(g.vaka, g.anahtar, tablo))) return yanit(401, { hata: "anahtar" }, koken);
      const vaka = g.vaka as string;
      if (yol === "/liste") {
        const { data, error } = await admin.from("vaka_geri_bildirim").select("id,tur,adim,ses_yolu,ses_saniye,olusturma")
          .eq("vaka", vaka).order("olusturma", { ascending: false }).limit(20);
        if (error) throw error;
        const kayitlar = await Promise.all((data ?? []).map(async (r) => {
          let url: string | undefined;
          if (r.ses_yolu) {
            const s = await admin.storage.from("vaka-ses").createSignedUrl(r.ses_yolu, 3600);
            url = s.data?.signedUrl;
          }
          return { id: r.id, tur: r.tur, adim: r.adim, saniye: r.ses_saniye, zaman: r.olusturma, url };
        }));
        return yanit(200, { kayitlar }, koken);
      }
      const adim = adimTemizle(g.adim);
      if (!adim) return yanit(400, { hata: "adim" }, koken);
      if (await tavanDoldu(vaka)) return yanit(429, { hata: "tavan" }, koken);
      const { data, error } = await admin.from("vaka_geri_bildirim").insert({ vaka, tur: "onay", adim }).select("id").single();
      if (error) throw error;
      return yanit(201, { id: data.id }, koken);
    }
    if (yol === "/ses") {
      const boy = Number(req.headers.get("content-length") ?? "0");
      if (boy > SES_EN_COK_BAYT + 64 * 1024) return yanit(413, { hata: "boyut" }, koken);
      const f = await req.formData().catch(() => null);
      if (!f || !(await yetkili(f.get("vaka"), f.get("anahtar"), tablo))) return yanit(401, { hata: "anahtar" }, koken);
      const vaka = f.get("vaka") as string;
      const ses = f.get("ses");
      if (!(ses instanceof File)) return yanit(400, { hata: "ses" }, koken);
      if (ses.size === 0 || ses.size > SES_EN_COK_BAYT) return yanit(413, { hata: "boyut" }, koken);
      const uz = sesTuru(ses.type);
      if (!uz) return yanit(415, { hata: "tur" }, koken);
      const saniye = Math.min(Math.max(Number(f.get("saniye")) || 0, 0), SES_EN_COK_SANIYE);
      if (await tavanDoldu(vaka)) return yanit(429, { hata: "tavan" }, koken);
      const id = crypto.randomUUID();
      const yolu = `${vaka}/${id}.${uz}`;
      const y = await admin.storage.from("vaka-ses").upload(yolu, ses, { contentType: ses.type.split(";")[0], upsert: false });
      if (y.error) throw y.error;
      const adim = adimTemizle(f.get("adim"));
      const { error } = await admin.from("vaka_geri_bildirim").insert({ id, vaka, tur: "ses", ses_yolu: yolu, ses_saniye: saniye, adim });
      if (error) throw error;
      return yanit(201, { id }, koken);
    }
    return yanit(404, { hata: "yol" }, koken);
  } catch (e) {
    console.error("vaka-geri", yol, (e as Error)?.message ?? e);   // anahtar ve içerik loga basılmaz
    return yanit(500, { hata: "sunucu" }, koken);
  }
});

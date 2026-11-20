// orkestra-uzak · Supabase Edge Function (recla-bilinc#606). İş mantığı ve kapı kapi.ts'te; burada yalnız gerçek
// bağımlılıklar (service_role istemcisi, auth.getUser) bağlanır.
//
// Uçlar (/functions/v1/orkestra-uzak altında):
//   Tarayıcı (Bearer Supabase jetonu; yalnız kiracının Google hesabı):
//     GET  /durum            → son anlık görüntü + son 20 komutun durumu
//     POST /komut            → { uc, govde, nonce }  202 { id }   (izinli uçlar, 120 sn ömür, dakikada 30)
//     GET  /komut?id=<uuid>  → komutun durumu ve sonucu
//   Mac ajanı (Bearer <ajan anahtarı>):
//     POST /ajan/durum       → { anlik }
//     POST /ajan/komutlar    → bekleyen komutları alır (HMAC imzalı)
//     POST /ajan/sonuc       → { id, nonce, durum, sonuc }
//
// Ortam (değerleri yalnız Supabase sırlarında; bu depoda değer yok):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//   ORKESTRA_KIRACILAR    JSON dizi: [{ kiraci, owner_id, eposta, hd, sub, kullanici_id?, ajan_anahtar_env? }]
//   ORKESTRA_IZINLI_SUB   virgüllü Google sub listesi (kiracının sub'ı burada da olmalı)
//   ORKESTRA_AJAN_ANAHTARI  (ya da kiracının ajan_anahtar_env adı) en az 32 karakter
//   ORKESTRA_OTURUM_SAAT  isteğe bağlı, varsayılan 12 (Google girişinin üstünden en çok bu kadar saat)
//   ORKESTRA_KOKENLER     isteğe bağlı, varsayılan https://recla.app
//
// Ağ geçidi JWT doğrulaması kapalı olmalı (ajan anahtarı JWT değil): supabase/config.toml ya da
//   supabase functions deploy orkestra-uzak --no-verify-jwt
// Tarayıcı jetonunu bu işlev auth.getUser ile kendisi doğrular.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { type Bag, type Depo, isle, type KomutSatiri } from "./kapi.ts";

const env = (ad: string) => Deno.env.get(ad);
const admin = createClient(env("SUPABASE_URL") ?? "", env("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});

function at(e: unknown): never {
  throw new Error(typeof e === "object" && e && "message" in e ? String((e as any).message) : "db hatası");
}

const KOMUT_SUTUN = "id, owner_id, uc, govde, nonce, durum, sonuc, olusturuldu, son_gecerlilik, bitti";

const depo: Depo = {
  async durumOku(owner) {
    const { data, error } = await admin.from("orkestra_durum").select("anlik, guncellendi").eq("owner_id", owner).maybeSingle();
    if (error) at(error);
    return data ?? null;
  },
  async durumYaz(owner, anlik, simdiIso) {
    const { error } = await admin.from("orkestra_durum").upsert({ owner_id: owner, anlik, guncellendi: simdiIso });
    if (error) at(error);
  },
  async komutSayisi(owner, sinceIso) {
    const { count, error } = await admin.from("orkestra_komut").select("id", { count: "exact", head: true })
      .eq("owner_id", owner).gte("olusturuldu", sinceIso);
    if (error) at(error);
    return count ?? 0;
  },
  async komutEkle(k) {
    const { data, error } = await admin.from("orkestra_komut").insert({ ...k, durum: "bekliyor" }).select("id").single();
    if (error) return { ok: false, tekrar: (error as any).code === "23505" };
    return { ok: true, id: data.id };
  },
  async komutlarSon(owner, n) {
    const { data, error } = await admin.from("orkestra_komut").select(KOMUT_SUTUN).eq("owner_id", owner)
      .order("olusturuldu", { ascending: false }).limit(n);
    if (error) at(error);
    return (data ?? []) as KomutSatiri[];
  },
  async komutOku(owner, id) {
    const { data, error } = await admin.from("orkestra_komut").select(KOMUT_SUTUN).eq("owner_id", owner).eq("id", id).maybeSingle();
    if (error) at(error);
    return (data ?? null) as KomutSatiri | null;
  },
  async suresiGecenler(owner, simdiIso) {
    const { data, error } = await admin.from("orkestra_komut").update({ durum: "suresi_gecti", bitti: simdiIso })
      .eq("owner_id", owner).eq("durum", "bekliyor").lte("son_gecerlilik", simdiIso).select("id");
    if (error) at(error);
    return (data ?? []).length;
  },
  async komutlariAl(owner, simdiIso) {
    // Tek UPDATE … RETURNING: aynı komut iki kez alınamaz.
    const { data, error } = await admin.from("orkestra_komut").update({ durum: "alindi", alindi: simdiIso })
      .eq("owner_id", owner).eq("durum", "bekliyor").gt("son_gecerlilik", simdiIso).select(KOMUT_SUTUN);
    if (error) at(error);
    return (data ?? []) as KomutSatiri[];
  },
  async komutSonuc(owner, id, nonce, durum, sonuc, simdiIso) {
    const { data, error } = await admin.from("orkestra_komut").update({ durum, sonuc, bitti: simdiIso })
      .eq("owner_id", owner).eq("id", id).eq("nonce", nonce).eq("durum", "alindi").select("id");
    if (error) at(error);
    return (data ?? []).length === 1;
  },
  async denetim(s) {
    const { error } = await admin.from("orkestra_denetim").insert(s);
    if (error) at(error);
  },
};

const bag: Bag = {
  env,
  getUser: async (token) => {
    const { data, error } = await admin.auth.getUser(token);
    return { user: data?.user ?? null, error };
  },
  depo,
  simdi: () => Date.now(),
};

Deno.serve(async (req) => {
  try {
    return await isle(req, bag);
  } catch (_e) {
    // Hata ayrıntısı yanıta yazılmaz.
    return new Response(null, { status: 500, headers: { "cache-control": "no-store" } });
  }
});

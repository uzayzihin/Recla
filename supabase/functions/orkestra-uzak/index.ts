// orkestra-uzak · Supabase Edge Function (recla-bilinc#606). İş mantığı ve kapı kapi.ts'te; burada yalnız gerçek
// bağımlılıklar (service_role istemcisi, auth.getUser) bağlanır.
//
// Uçlar (/functions/v1/orkestra-uzak altında):
//   Tarayıcı (Bearer Supabase jetonu; yalnız kiracının Google hesabı):
//     GET  /durum            → son anlık görüntü + son 20 komutun durumu
//     POST /komut            → { uc, govde, nonce }  202 { id }   (izinli uçlar, 120 sn ömür, dakikada 30)
//     GET  /komut?id=<uuid>  → komutun durumu ve sonucu
//     POST /onay             → { kart, eylem }  201 { jeton, son_gecerlilik }  (5 dk, tek kullanım; uc "onay" ile tüketilir)
//   Mac ajanı (Bearer <ajan anahtarı>):
//     POST /ajan/durum       → { anlik }
//     POST /ajan/komutlar    → bekleyen komutları alır (HMAC imzalı)
//     POST /ajan/sonuc       → { id, nonce, durum, sonuc }
//
// Ortam (değerleri yalnız Supabase sırlarında; bu depoda değer yok):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//   ORKESTRA_KIRACILAR    JSON dizi: [{ kiraci, owner_id, eposta, hd, sub, kullanici_id, ajan_anahtar_env?, imza_anahtar_env? }]
//                         kullanici_id ZORUNLU (auth.users.id); eksikse kiracı yok sayılır (kapalı başarısız)
//   ORKESTRA_IZINLI_SUB   virgüllü Google sub listesi (kiracının sub'ı burada da olmalı)
//   ORKESTRA_AJAN_ANAHTARI  (ya da kiracının ajan_anahtar_env adı) en az 32 karakter: ajanın Bearer anahtarı
//   ORKESTRA_IMZA_ANAHTARI  (ya da kiracının imza_anahtar_env adı) en az 32 karakter, ajan anahtarından FARKLI:
//                         komut HMAC imzası; yetkisiz kaynak özetinin anahtarı da budur
//   ORKESTRA_OTURUM_SAAT  isteğe bağlı, varsayılan 3, en çok 12 (Google girişinin üstünden en çok bu kadar saat)
//   ORKESTRA_KOKENLER     isteğe bağlı, varsayılan https://recla.app
//
// Ağ geçidi JWT doğrulaması kapalı olmalı (ajan anahtarı JWT değil): supabase/config.toml ya da
//   supabase functions deploy orkestra-uzak --no-verify-jwt
// Tarayıcı jetonunu bu işlev auth.getUser ile kendisi doğrular.

// #606 tur 2 (ORTA-3): bağımlılık esm.sh'ten değil npm kayıt defterinden, istemciyle (assets/vendor) aynı sürüm; sürüm
// deno.json import haritasında sabit, bütünlük deno.lock'ta (KURULUM.md §2b).
import { createClient } from "@supabase/supabase-js";
import { anahtarCakismasi, type Bag, type Depo, isle, type KomutSatiri } from "./kapi.ts";

const env = (ad: string) => Deno.env.get(ad);
// HAFİF-3: kiracılar arası yinelenen ajan/imza anahtarı (ya da ajan = imza) → açılışta açık hata; işlev ayağa kalkmaz
// (kapalı başarısız). Hata metni yalnız değişken adlarını taşır, değeri değil.
const cakisma = anahtarCakismasi(env);
if (cakisma) throw new Error("orkestra-uzak açılmadı: " + cakisma);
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
  async komutEkleSinirli(k, tavan) {
    // Tek SQL işlemi (0117 orkestra_komut_ekle): kiracı kilidi + sayım + ekleme; yarış yok.
    const { data, error } = await admin.rpc("orkestra_komut_ekle", {
      p_owner: k.owner_id, p_uc: k.uc, p_govde: k.govde, p_nonce: k.nonce, p_olusturuldu: k.olusturuldu,
      p_son: k.son_gecerlilik, p_tavan: tavan,
    });
    if (error) return { ok: false, neden: "yazilamadi" };
    const r = Array.isArray(data) ? data[0] : data;
    if (r?.o_sonuc === "tamam" && r.o_id) return { ok: true, id: r.o_id };
    if (r?.o_sonuc === "hiz") return { ok: false, neden: "hiz", sayi: r.o_sayi };
    if (r?.o_sonuc === "tekrar") return { ok: false, neden: "tekrar" };
    return { ok: false, neden: "yazilamadi" };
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
  async yetkisizKaydet(s) {
    const { data, error } = await admin.rpc("orkestra_yetkisiz_kaydet", {
      p_kaynak: s.kaynak, p_simdi: s.simdiIso, p_tavan: s.tavan, p_genel_tavan: s.genelTavan,
      p_eylem: s.eylem, p_sonuc: s.sonuc, p_ayrinti: s.ayrinti,
    });
    if (error) at(error);
    return data === true;
  },
  async onayEkle(o) {
    const { error } = await admin.from("orkestra_onay").insert({ ...o, durum: "bekliyor" });
    return !error;
  },
  async onayTuket(owner, ozet, kart, simdiIso) {
    // Tek UPDATE … RETURNING (kullanildi boşken): aynı jeton iki kez geçemez.
    const { data, error } = await admin.from("orkestra_onay").update({ durum: "kullanildi", kullanildi: simdiIso })
      .eq("owner_id", owner).eq("ozet", ozet).eq("kart", kart).eq("durum", "bekliyor").gt("son_gecerlilik", simdiIso).select("id");
    if (error) at(error);
    if ((data ?? []).length === 1) return "tamam";
    const { data: o, error: e2 } = await admin.from("orkestra_onay").select("durum")
      .eq("owner_id", owner).eq("ozet", ozet).eq("kart", kart).maybeSingle();
    if (e2) at(e2);
    if (!o) return "yok";
    if (o.durum === "kullanildi") return "kullanildi";
    await admin.from("orkestra_onay").update({ durum: "suresi_gecti" }).eq("owner_id", owner).eq("ozet", ozet).eq("durum", "bekliyor");
    return "suresi_gecti";
  },
  async onayGeriAl(owner, ozet, kart, kullanildiIso) {
    const { error } = await admin.from("orkestra_onay").update({ durum: "bekliyor", kullanildi: null })
      .eq("owner_id", owner).eq("ozet", ozet).eq("kart", kart).eq("durum", "kullanildi").eq("kullanildi", kullanildiIso);
    if (error) at(error);
  },
  async onaySay(owner, sinceIso) {
    const { count, error } = await admin.from("orkestra_onay").select("id", { count: "exact", head: true })
      .eq("owner_id", owner).gte("olusturuldu", sinceIso);
    if (error) at(error);
    return count ?? 0;
  },
  async onaySupur(owner, simdiIso) {
    const { error } = await admin.from("orkestra_onay").update({ durum: "suresi_gecti" })
      .eq("owner_id", owner).eq("durum", "bekliyor").lte("son_gecerlilik", simdiIso);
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

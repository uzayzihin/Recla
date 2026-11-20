// orkestra-uzak · kapı ve iş mantığı (recla-bilinc#606, 20 Kas 2026).
// Söz (The Reader, birebir): «Kimse oraya ulaşamasın. Oraya ulaşmanın tek yolu recla app slash app mobil domainden …
// yusuf@reclaapp adresiyle, Google hesabıyla».
//
// İki tür çağıran:
//  (a) Tarayıcı (recla.app/app/recla): Bearer Supabase jetonu → auth.getUser → kiracı eşleşmesi. Hepsi tutmalı:
//      e-posta kiracınınki · email_confirmed_at dolu · Google kimliğinde email_verified === true · hd kiracınınki ·
//      Google sub ORKESTRA_IZINLI_SUB listesinde ve kiracınınki · jetonun amr'ı Google (oauth) girişi ve girişin
//      üstünden en çok ORKESTRA_OTURUM_SAAT (varsayılan 12) saat geçmiş. Biri tutmazsa 403, gövdesiz.
//      Kimlik yalnız identities[].identity_data'dan okunur: user_metadata kullanıcının kendisince değiştirilebilir.
//  (b) Mac ajanı: Bearer <ajan anahtarı> (kiracının ajan_anahtar_env değişkeni), SHA-256 özetleri sabit süreli
//      karşılaştırılır. Durum yükler, bekleyen komutları HMAC imzalı alır, sonucu yazar.
// Her eylem orkestra_denetim'e bir satır. Deno'ya özgü import yok; node --test ile de koşar (kapi.test.ts).

type EnvOku = (ad: string) => string | undefined;

export interface Kiraci {
  kiraci: string;
  owner_id: string;
  eposta: string;
  hd: string;
  sub: string;
  kullanici_id?: string;
  ajan_anahtar_env?: string;
}

export interface KomutSatiri {
  id: string;
  owner_id: string;
  uc: string;
  govde: Record<string, unknown>;
  nonce: string;
  durum: string;
  sonuc?: unknown;
  olusturuldu: string;
  son_gecerlilik: string;
  bitti?: string | null;
}

export interface Depo {
  durumOku(owner: string): Promise<{ anlik: unknown; guncellendi: string } | null>;
  durumYaz(owner: string, anlik: unknown, simdiIso: string): Promise<void>;
  komutSayisi(owner: string, sinceIso: string): Promise<number>;
  komutEkle(k: { owner_id: string; uc: string; govde: unknown; nonce: string; olusturuldu: string; son_gecerlilik: string }):
    Promise<{ ok: true; id: string } | { ok: false; tekrar: boolean }>;
  komutlarSon(owner: string, n: number): Promise<KomutSatiri[]>;
  komutOku(owner: string, id: string): Promise<KomutSatiri | null>;
  suresiGecenler(owner: string, simdiIso: string): Promise<number>;
  komutlariAl(owner: string, simdiIso: string): Promise<KomutSatiri[]>;
  komutSonuc(owner: string, id: string, nonce: string, durum: string, sonuc: unknown, simdiIso: string): Promise<boolean>;
  denetim(s: { owner_id: string | null; kim: string; eylem: string; sonuc: string; ayrinti: Record<string, unknown> }): Promise<void>;
}

export interface Bag {
  env: EnvOku;
  getUser: (token: string) => Promise<{ user: any; error: unknown }>;
  depo: Depo;
  simdi: () => number;
}

export const KOMUT_OMRU_SN = 120;
export const DAKIKA_TAVANI = 30;
export const ANLIK_TAVANI = 1_500_000;      // bayt: ajanın yüklediği anlık görüntü
export const SONUC_TAVANI = 256 * 1024;
export const GOVDE_TAVANI = 32 * 1024;
const VARSAYILAN_KOKENLER = ["https://recla.app"];
const NONCE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORK_ID_RE = /^(yerel|defter):[\p{L}\p{N}_.:#-]{1,160}$/u;
const KADEMELER = ["isci", "dal", "hepsi"];
const SONUC_DURUMLARI = ["tamam", "hata", "reddedildi", "suresi_gecti"];

// ── İzinli uçlar ve gövde şemaları: bilinmeyen alan reddedilir ─────────────
type Alan = { tur: "metin"; en: number; enaz?: number; re?: RegExp; zorunlu?: boolean; bos?: boolean }
  | { tur: "bool"; zorunlu?: boolean }
  | { tur: "secim"; secenek: string[]; zorunlu?: boolean };
const ID: Alan = { tur: "metin", en: 170, re: ORK_ID_RE, zorunlu: true };
const METIN: Alan = { tur: "metin", en: 8000, enaz: 1, zorunlu: true };
export const IZINLI_UCLAR: Record<string, Record<string, Alan>> = {
  yorum: { id: ID, metin: METIN, loop: { tur: "bool" } },
  ust: { metin: METIN, loop: { tur: "bool" } },
  yeni: { ad: { tur: "metin", en: 120, enaz: 1, zorunlu: true }, amac: { tur: "metin", en: 4000, bos: true } },
  durdur: { kademe: { tur: "secim", secenek: KADEMELER, zorunlu: true }, hedef: { tur: "metin", en: 200, bos: true } },
  devam: { kademe: { tur: "secim", secenek: KADEMELER }, hedef: { tur: "metin", en: 200, bos: true } },
  igne: { id: ID, igneli: { tur: "bool", zorunlu: true } },
  sohbet: { id: ID },
  baglilar: { id: ID },
};

export function govdeDogrula(uc: string, govde: unknown): string | null {
  const sema = IZINLI_UCLAR[uc];
  if (!sema) return "izinsiz uç";
  if (!govde || typeof govde !== "object" || Array.isArray(govde)) return "gövde nesne değil";
  const g = govde as Record<string, unknown>;
  for (const k of Object.keys(g)) if (!(k in sema)) return "bilinmeyen alan: " + k;
  for (const [ad, a] of Object.entries(sema)) {
    const v = g[ad];
    if (v === undefined || v === null) {
      if (a.zorunlu) return "eksik alan: " + ad;
      continue;
    }
    if (a.tur === "bool") { if (typeof v !== "boolean") return ad + " bool olmalı"; continue; }
    if (typeof v !== "string") return ad + " metin olmalı";
    if (a.tur === "secim") { if (!a.secenek.includes(v)) return ad + " geçersiz"; continue; }
    if (v.length > a.en) return ad + " çok uzun";
    if (!a.bos && v.length < (a.enaz ?? 1)) return ad + " boş";
    if (a.re && !a.re.test(v)) return ad + " biçimi geçersiz";
  }
  return null;
}

// ── Yardımcılar ─────────────────────────────────────────────────────────────
const enc = new TextEncoder();

function hex(b: ArrayBuffer): string {
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function sha256(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

// Sabit süreli: iki tarafın SHA-256 özeti karşılaştırılır (uzunluk sızmaz, erken çıkış yok).
export async function sabitEsit(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let fark = 0;
  for (let i = 0; i < x.length; i++) fark |= x[i] ^ y[i];
  return fark === 0;
}

// Python json.dumps(sort_keys=True, separators=(",", ":"), ensure_ascii=False) ile aynı çıktı (gövdeler yalnız metin ve bool).
export function kanonik(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(kanonik).join(",") + "]";
  const o = v as Record<string, unknown>;
  return "{" + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ":" + kanonik(o[k])).join(",") + "}";
}

export function imzaMetni(k: { id: string; owner_id: string; nonce: string; uc: string; govde: unknown; son_ms: number }): string {
  return [k.id, k.owner_id, k.nonce, k.uc, kanonik(k.govde), String(k.son_ms)].join("\n");
}

export async function imzala(anahtar: string, metin: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(anahtar), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(metin)));
}

function jetonAl(req: Request): string | null {
  const h = req.headers.get("authorization") || "";
  const m = /^Bearer\s+(\S{16,4096})$/i.exec(h.trim());
  return m ? m[1] : null;
}

function jwtYuku(token: string): any {
  try {
    const p = token.split(".")[1];
    if (!p) return null;
    const b = p.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((p.length + 3) % 4);
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

export function kiracilariOku(env: EnvOku): Kiraci[] {
  try {
    const v = JSON.parse(env("ORKESTRA_KIRACILAR") || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((k) => k && typeof k === "object" && typeof k.owner_id === "string" && UUID_RE.test(k.owner_id) &&
      typeof k.eposta === "string" && k.eposta.includes("@") && typeof k.hd === "string" && k.hd &&
      typeof k.sub === "string" && /^\d{5,40}$/.test(k.sub));
  } catch {
    return [];
  }
}

function izinliSubler(env: EnvOku): Set<string> {
  return new Set((env("ORKESTRA_IZINLI_SUB") || "").split(",").map((s) => s.trim()).filter(Boolean));
}

// ── (a) Tarayıcı kimliği: hepsi tutmalı ────────────────────────────────────
export type Karar = { ok: true; kiraci: Kiraci; eposta: string } | { ok: false; neden: string; eposta?: string };

export async function tarayiciYetki(token: string | null, bag: Bag): Promise<Karar> {
  if (!token) return { ok: false, neden: "jeton_yok" };
  const kiracilar = kiracilariOku(bag.env);
  const subler = izinliSubler(bag.env);
  if (!kiracilar.length || !subler.size) return { ok: false, neden: "kurulu_degil" };
  let user: any = null;
  try {
    const r = await bag.getUser(token);
    if (r.error || !r.user) return { ok: false, neden: "jeton_gecersiz" };
    user = r.user;
  } catch {
    return { ok: false, neden: "jeton_gecersiz" };
  }
  const eposta = String(user.email || "").toLowerCase();
  const k = kiracilar.find((x) => x.eposta.toLowerCase() === eposta);
  if (!k) return { ok: false, neden: "eposta", eposta };
  if (!user.email_confirmed_at) return { ok: false, neden: "eposta_onaysiz", eposta };
  if (!eposta.endsWith("@" + k.hd.toLowerCase())) return { ok: false, neden: "alan", eposta };
  if (k.kullanici_id && user.id !== k.kullanici_id) return { ok: false, neden: "kullanici_id", eposta };
  const kimlikler = Array.isArray(user.identities) ? user.identities : [];
  const g = kimlikler.find((i: any) => i && i.provider === "google" && i.identity_data &&
    String(i.identity_data.sub ?? i.identity_data.provider_id ?? "") === k.sub);
  if (!g) return { ok: false, neden: "google_sub", eposta };
  const d = g.identity_data;
  if (!subler.has(k.sub)) return { ok: false, neden: "sub_listede_yok", eposta };
  if (String(d.email || "").toLowerCase() !== eposta) return { ok: false, neden: "google_eposta", eposta };
  if (d.email_verified !== true) return { ok: false, neden: "email_verified", eposta };
  const hd = d.hd ?? d.custom_claims?.hd;
  if (hd !== k.hd) return { ok: false, neden: "hd", eposta };
  // Google girişi ve kısa oturum: jeton getUser'dan geçti, amr'ı okunabilir.
  const yuk = jwtYuku(token);
  const amr = Array.isArray(yuk?.amr) ? yuk.amr : [];
  const oauth = amr.find((a: any) => a && a.method === "oauth" && typeof a.timestamp === "number");
  if (!oauth) return { ok: false, neden: "google_girisi_degil", eposta };
  const saat = Math.max(1, Math.min(72, Number(bag.env("ORKESTRA_OTURUM_SAAT") || 12) || 12));
  if (bag.simdi() / 1000 - oauth.timestamp > saat * 3600) return { ok: false, neden: "oturum_eski", eposta };
  return { ok: true, kiraci: k, eposta };
}

// ── (b) Ajan kimliği ────────────────────────────────────────────────────────
export async function ajanYetki(token: string | null, bag: Bag): Promise<{ kiraci: Kiraci; anahtar: string } | null> {
  if (!token) return null;
  let bulunan: { kiraci: Kiraci; anahtar: string } | null = null;
  for (const k of kiracilariOku(bag.env)) {          // erken çıkış yok: her kiracı karşılaştırılır
    const ad = k.ajan_anahtar_env || "ORKESTRA_AJAN_ANAHTARI";
    if (!/^ORKESTRA_AJAN_ANAHTARI[A-Z0-9_]*$/.test(ad)) continue;
    const anahtar = bag.env(ad) || "";
    if (anahtar.length < 32) continue;
    if ((await sabitEsit(token, anahtar)) && !bulunan) bulunan = { kiraci: k, anahtar };
  }
  return bulunan;
}

// ── HTTP ────────────────────────────────────────────────────────────────────
function kokenler(env: EnvOku): string[] {
  const v = (env("ORKESTRA_KOKENLER") || "").split(",").map((s) => s.trim()).filter(Boolean);
  return v.length ? v : VARSAYILAN_KOKENLER;
}

function corsBasliklari(req: Request, env: EnvOku): Record<string, string> {
  const o = req.headers.get("origin");
  const b: Record<string, string> = { "cache-control": "no-store", "x-content-type-options": "nosniff", vary: "Origin" };
  if (o && kokenler(env).includes(o)) {
    b["access-control-allow-origin"] = o;
    b["access-control-allow-headers"] = "authorization, content-type, apikey, x-client-info";
    b["access-control-allow-methods"] = "GET, POST, OPTIONS";
    b["access-control-max-age"] = "600";
  }
  return b;
}

function yanit(req: Request, env: EnvOku, durum: number, govde?: unknown): Response {
  const b = corsBasliklari(req, env);
  if (govde === undefined) return new Response(null, { status: durum, headers: b });
  return new Response(JSON.stringify(govde), { status: durum, headers: { ...b, "content-type": "application/json; charset=utf-8" } });
}

async function govdeOku(req: Request, tavan: number): Promise<any> {
  const t = await req.text();
  if (!t || enc.encode(t).length > tavan) return undefined;
  try {
    const v = JSON.parse(t);
    return v && typeof v === "object" && !Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

async function denetle(bag: Bag, owner: string | null, kim: string, eylem: string, sonuc: string, ayrinti: Record<string, unknown> = {}) {
  try {
    await bag.depo.denetim({ owner_id: owner, kim, eylem, sonuc, ayrinti });
    return true;
  } catch {
    return false;
  }
}

function altYol(url: URL): string {
  const i = url.pathname.indexOf("/orkestra-uzak");
  const p = i >= 0 ? url.pathname.slice(i + "/orkestra-uzak".length) : url.pathname;
  return p.replace(/\/+$/, "") || "/";
}

export async function isle(req: Request, bag: Bag): Promise<Response> {
  const env = bag.env;
  const url = new URL(req.url);
  const yol = altYol(url);
  const iso = (ms: number) => new Date(ms).toISOString();

  if (req.method === "OPTIONS") {
    const o = req.headers.get("origin");
    return yanit(req, env, o && kokenler(env).includes(o) ? 204 : 403);
  }

  // ── Ajan uçları ──
  if (yol.startsWith("/ajan/")) {
    const a = await ajanYetki(jetonAl(req), bag);
    if (!a) {
      await denetle(bag, null, "yetkisiz", "ajan" + yol.slice(5), "red:ajan_anahtari");
      return yanit(req, env, 403);
    }
    const owner = a.kiraci.owner_id;
    if (req.method !== "POST") return yanit(req, env, 405);
    if (yol === "/ajan/durum") {
      const g = await govdeOku(req, ANLIK_TAVANI);
      if (!g || !g.anlik || typeof g.anlik !== "object") return yanit(req, env, 400, { hata: "anlik eksik ya da büyük" });
      await bag.depo.durumYaz(owner, g.anlik, iso(bag.simdi()));
      await denetle(bag, owner, "ajan", "durum_yaz", "izin");
      return yanit(req, env, 200, { ok: true });
    }
    if (yol === "/ajan/komutlar") {
      const simdi = bag.simdi();
      const gecen = await bag.depo.suresiGecenler(owner, iso(simdi));
      const ks = await bag.depo.komutlariAl(owner, iso(simdi));
      const cikti = [];
      for (const k of ks) {
        const son_ms = Date.parse(k.son_gecerlilik);
        if (!(son_ms > simdi) || !IZINLI_UCLAR[k.uc] || govdeDogrula(k.uc, k.govde)) continue;   // savunma: DB'de bozulmuş satır gitmez
        const imza = await imzala(a.anahtar, imzaMetni({ id: k.id, owner_id: owner, nonce: k.nonce, uc: k.uc, govde: k.govde, son_ms }));
        cikti.push({ id: k.id, owner_id: owner, nonce: k.nonce, uc: k.uc, govde: k.govde, son_ms, imza });
      }
      await denetle(bag, owner, "ajan", "komut_al", "izin", { sayi: cikti.length, suresi_gecen: gecen, ids: cikti.map((k) => k.id) });
      return yanit(req, env, 200, { komutlar: cikti, saat_ms: simdi });
    }
    if (yol === "/ajan/sonuc") {
      const g = await govdeOku(req, SONUC_TAVANI);
      if (!g || typeof g.id !== "string" || !UUID_RE.test(g.id) || typeof g.nonce !== "string" || !NONCE_RE.test(g.nonce) ||
        !SONUC_DURUMLARI.includes(g.durum)) return yanit(req, env, 400, { hata: "gövde geçersiz" });
      const ok = await bag.depo.komutSonuc(owner, g.id, g.nonce, g.durum, g.sonuc ?? null, iso(bag.simdi()));
      await denetle(bag, owner, "ajan", "komut_sonuc", ok ? "izin" : "red:eslesmedi", { id: g.id, durum: g.durum });
      return yanit(req, env, ok ? 200 : 409, { ok });
    }
    return yanit(req, env, 404);
  }

  // ── Tarayıcı uçları ──
  const o = req.headers.get("origin");
  if (o && !kokenler(env).includes(o)) {
    await denetle(bag, null, "yetkisiz", yol, "red:koken", { koken: o.slice(0, 200) });
    return yanit(req, env, 403);
  }
  const karar = await tarayiciYetki(jetonAl(req), bag);
  if (!karar.ok) {
    await denetle(bag, null, "yetkisiz", req.method + " " + yol, "red:" + karar.neden, karar.eposta ? { eposta: karar.eposta } : {});
    return yanit(req, env, 403);
  }
  const owner = karar.kiraci.owner_id;

  if (req.method === "GET" && yol === "/durum") {
    const d = await bag.depo.durumOku(owner);
    const ks = await bag.depo.komutlarSon(owner, 20);
    await denetle(bag, owner, "tarayici", "durum_oku", "izin");
    return yanit(req, env, 200, {
      kiraci: karar.kiraci.kiraci, eposta: karar.eposta, anlik: d?.anlik ?? null, guncellendi: d?.guncellendi ?? null,
      komutlar: ks.map((k) => ({ id: k.id, uc: k.uc, durum: k.durum, olusturuldu: k.olusturuldu, bitti: k.bitti ?? null })),
      uclar: Object.keys(IZINLI_UCLAR), omur_sn: KOMUT_OMRU_SN,
    });
  }
  if (req.method === "GET" && yol === "/komut") {
    const id = url.searchParams.get("id") || "";
    if (!UUID_RE.test(id)) return yanit(req, env, 400, { hata: "id geçersiz" });
    const k = await bag.depo.komutOku(owner, id);
    await denetle(bag, owner, "tarayici", "komut_oku", k ? "izin" : "red:yok", { id });
    if (!k) return yanit(req, env, 404);
    return yanit(req, env, 200, { id: k.id, uc: k.uc, durum: k.durum, sonuc: k.sonuc ?? null, olusturuldu: k.olusturuldu, bitti: k.bitti ?? null });
  }
  if (req.method === "POST" && yol === "/komut") {
    const g = await govdeOku(req, GOVDE_TAVANI);
    if (!g) return yanit(req, env, 400, { hata: "gövde JSON nesnesi değil" });
    const uc = typeof g.uc === "string" ? g.uc : "";
    const nonce = typeof g.nonce === "string" ? g.nonce : "";
    if (!IZINLI_UCLAR[uc]) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:izinsiz_uc", { uc: uc.slice(0, 40) });
      return yanit(req, env, 403);
    }
    const hata = govdeDogrula(uc, g.govde ?? {});
    if (hata || !NONCE_RE.test(nonce)) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:govde", { uc, hata: hata || "nonce" });
      return yanit(req, env, 400, { hata: hata || "nonce geçersiz" });
    }
    const simdi = bag.simdi();
    const sayi = await bag.depo.komutSayisi(owner, iso(simdi - 60_000));
    if (sayi >= DAKIKA_TAVANI) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:hiz", { uc, sayi });
      return yanit(req, env, 429, { hata: "dakikada en çok " + DAKIKA_TAVANI + " komut" });
    }
    if (!(await denetle(bag, owner, "tarayici", "komut_ekle", "istek", { uc, nonce }))) return yanit(req, env, 503);
    const r = await bag.depo.komutEkle({
      owner_id: owner, uc, govde: g.govde ?? {}, nonce, olusturuldu: iso(simdi), son_gecerlilik: iso(simdi + KOMUT_OMRU_SN * 1000),
    });
    if (!r.ok) {
      await denetle(bag, owner, "tarayici", "komut_ekle", r.tekrar ? "red:tekrar_nonce" : "red:yazilamadi", { uc, nonce });
      return yanit(req, env, r.tekrar ? 409 : 500, { hata: r.tekrar ? "nonce daha önce kullanıldı" : "yazılamadı" });
    }
    await denetle(bag, owner, "tarayici", "komut_ekle", "izin", { uc, nonce, id: r.id });
    return yanit(req, env, 202, { id: r.id, son_gecerlilik: iso(simdi + KOMUT_OMRU_SN * 1000) });
  }
  return yanit(req, env, 404);
}

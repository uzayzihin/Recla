// orkestra-uzak · kapı ve iş mantığı (recla-bilinc#606, 20 Kas 2026).
// Söz (The Reader, birebir): «Kimse oraya ulaşamasın. Oraya ulaşmanın tek yolu recla app slash app mobil domainden …
// yusuf@reclaapp adresiyle, Google hesabıyla».
//
// İki tür çağıran:
//  (a) Tarayıcı (recla.app/app/recla): Bearer Supabase jetonu → auth.getUser → kiracı eşleşmesi. Hepsi tutmalı:
//      e-posta kiracınınki · email_confirmed_at dolu · Google kimliğinde email_verified === true · hd kiracınınki ·
//      Google sub ORKESTRA_IZINLI_SUB listesinde ve kiracınınki · jetonun amr'ı Google (oauth) girişi ve girişin
//      üstünden en çok ORKESTRA_OTURUM_SAAT (varsayılan 3) saat geçmiş. Kimlik tutmazsa 403, gövdesiz.
//      Kimlik yalnız identities[].identity_data'dan okunur: user_metadata kullanıcının kendisince değiştirilebilir.
//      getUser'dan önce ucuz ön eleme: jeton JWT biçiminde, uzunluğu sınırlı, exp geçmemiş, amr'da oauth var.
//      Kimlik tuttuktan sonra oturum eskiyse ya da yazan uç (yeni/ust/yorum/devam) son 10 dk'da taze Google girişi
//      istiyorsa 401 { yeniden_dogrula: true } (yalnız sahibine; yabancı her durumda 403 görür).
//  (b) Mac ajanı: Bearer <ajan anahtarı> (kiracının ajan_anahtar_env değişkeni), SHA-256 özetleri sabit süreli
//      karşılaştırılır. Durum yükler, bekleyen komutları HMAC imzalı alır (imza anahtarı AYRI sır:
//      ORKESTRA_IMZA_ANAHTARI ya da kiracının imza_anahtar_env'i), sonucu yazar.
// Her eylem orkestra_denetim'e bir satır; yetkisiz satırlar kaynak (IP özeti) başı dakikada en çok YETKISIZ_KAYNAK_DAKIKA,
// toplamda YETKISIZ_GENEL_DAKIKA (fazlası orkestra_yetkisiz_sayac'ta sayılır). Deno'ya özgü import yok; node --test ile koşar.

type EnvOku = (ad: string) => string | undefined;

export interface Kiraci {
  kiraci: string;
  owner_id: string;
  eposta: string;
  hd: string;
  sub: string;
  kullanici_id: string;              // zorunlu: auth.users.id
  ajan_anahtar_env?: string;
  imza_anahtar_env?: string;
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
  // Atomik: sayım ve ekleme tek işlemde (kiracı kilidiyle); son 60 sn'de `tavan` komut varsa eklemez.
  komutEkleSinirli(k: { owner_id: string; uc: string; govde: unknown; nonce: string; olusturuldu: string; son_gecerlilik: string },
    tavan: number): Promise<{ ok: true; id: string } | { ok: false; neden: "hiz" | "tekrar" | "yazilamadi"; sayi?: number }>;
  komutlarSon(owner: string, n: number): Promise<KomutSatiri[]>;
  komutOku(owner: string, id: string): Promise<KomutSatiri | null>;
  suresiGecenler(owner: string, simdiIso: string): Promise<number>;
  komutlariAl(owner: string, simdiIso: string): Promise<KomutSatiri[]>;
  komutSonuc(owner: string, id: string, nonce: string, durum: string, sonuc: unknown, simdiIso: string): Promise<boolean>;
  denetim(s: { owner_id: string | null; kim: string; eylem: string; sonuc: string; ayrinti: Record<string, unknown> }): Promise<void>;
  // Yetkisiz denetim: kaynak/dakika sayacı artar; satır yalnız sınırın altındaysa yazılır. Yazıldıysa true.
  yetkisizKaydet(s: { kaynak: string; simdiIso: string; tavan: number; genelTavan: number; eylem: string; sonuc: string;
    ayrinti: Record<string, unknown> }): Promise<boolean>;
  // #839: onay jetonu; yalnız sha256 özeti saklanır. Tüketme tek UPDATE (kullanildi boşken) → tek kullanım.
  onayEkle(o: { owner_id: string; ozet: string; kart: string; eylem: string; olusturuldu: string; son_gecerlilik: string }): Promise<boolean>;
  onayTuket(owner: string, ozet: string, kart: string, simdiIso: string): Promise<"tamam" | "yok" | "kullanildi" | "suresi_gecti">;
  // Komut kuyruğa giremezse tüketim geri bırakılır (yalnız bu tüketimin zaman damgasıyla).
  onayGeriAl(owner: string, ozet: string, kart: string, kullanildiIso: string): Promise<void>;
  // Süresi dolup hiç tüketilmeyen jeton satırları 'bekliyor'da kalmasın: owner'ın son_gecerlilik <= simdi olanları suresi_gecti.
  onaySupur(owner: string, simdiIso: string): Promise<void>;
  // POST /onay hız sınırı: owner'ın since'ten bu yana ürettiği onay satırı sayısı.
  onaySay(owner: string, sinceIso: string): Promise<number>;
}

export interface Bag {
  env: EnvOku;
  getUser: (token: string) => Promise<{ user: any; error: unknown }>;
  depo: Depo;
  simdi: () => number;
}

export const KOMUT_OMRU_SN = 120;
export const ONAY_OMRU_SN = 300;                  // #839: onay jetonu 5 dk, tek kullanım
export const DAKIKA_TAVANI = 30;
export const ONAY_DAKIKA_TAVANI = 10;        // POST /onay: dakikada en çok bu kadar jeton
export const ANLIK_TAVANI = 1_500_000;      // bayt: ajanın yüklediği anlık görüntü
export const SONUC_TAVANI = 256 * 1024;
export const GOVDE_TAVANI = 32 * 1024;
export const TAZE_GIRIS_SN = 600;                 // yazan uçlar için son Google girişinin en çok yaşı
export const TAZE_UCLAR = new Set(["yeni", "ust", "yorum", "devam", "onay"]);
// #606 tur 2 (ORTA-1): sohbet ve bağlılar içerik okur (istem/yanıt metni); son 30 dk taze Google girişi ister.
// durum/bekleyen (GET /durum) oturum yaşı (varsayılan 3 sa) ile korunur.
export const OKUMA_TAZE_SN = 1800;
export const OKUMA_TAZE_UCLAR = new Set(["sohbet", "baglilar"]);
export const YETKISIZ_KAYNAK_DAKIKA = 10;        // kaynak (IP özeti) başı dakikada en çok denetim satırı
export const YETKISIZ_GENEL_DAKIKA = 300;        // bütün yetkisizler için dakikada en çok denetim satırı
const JETON_EN_UZUN = 4096;
const JWT_RE = /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/;
const VARSAYILAN_KOKENLER = ["https://recla.app"];
const NONCE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORK_ID_RE = /^(yerel|defter):[\p{L}\p{N}_.:#-]{1,160}$/u;
const KADEMELER = ["isci", "dal", "hepsi"];
const KART_RE = /^[\p{L}\p{N}_.:#-]{1,160}$/u;
const ONAY_JETON_RE = /^([A-Za-z0-9_-]{22})\.(\d{13})\.([0-9a-f]{64})$/;
const KART: Alan = { tur: "metin", en: 160, re: KART_RE, zorunlu: true };
const SONUC_DURUMLARI = ["tamam", "hata", "reddedildi", "suresi_gecti"];

// ── İzinli uçlar ve gövde şemaları: bilinmeyen alan reddedilir ─────────────
type Alan = { tur: "metin"; en: number; enaz?: number; re?: RegExp; zorunlu?: boolean; bos?: boolean }
  | { tur: "bool"; zorunlu?: boolean }
  | { tur: "secim"; secenek: string[]; zorunlu?: boolean };
const ID: Alan = { tur: "metin", en: 170, re: ORK_ID_RE, zorunlu: true };
const METIN: Alan = { tur: "metin", en: 8000, enaz: 1, zorunlu: true };
// Map: prototip zinciri yok ("constructor", "__proto__", "toString" uç ya da alan sayılmaz).
const sema = (o: [string, Alan][]) => new Map<string, Alan>(o);
export const IZINLI_UCLAR: ReadonlyMap<string, ReadonlyMap<string, Alan>> = new Map([
  ["yorum", sema([["id", ID], ["metin", METIN], ["loop", { tur: "bool" }]])],
  ["ust", sema([["metin", METIN], ["loop", { tur: "bool" }]])],
  ["yeni", sema([["ad", { tur: "metin", en: 120, enaz: 1, zorunlu: true }], ["amac", { tur: "metin", en: 4000, bos: true }]])],
  ["durdur", sema([["kademe", { tur: "secim", secenek: KADEMELER, zorunlu: true }], ["hedef", { tur: "metin", en: 200, bos: true }]])],
  ["devam", sema([["kademe", { tur: "secim", secenek: KADEMELER }], ["hedef", { tur: "metin", en: 200, bos: true }]])],
  ["igne", sema([["id", ID], ["igneli", { tur: "bool", zorunlu: true }]])],
  ["sohbet", sema([["id", ID]])],
  ["baglilar", sema([["id", ID]])],
  ["onay", sema([["kart", KART], ["eylem", { tur: "metin", en: 120, enaz: 1, zorunlu: true }], ["ozet", { tur: "metin", en: 64, re: /^[0-9a-f]{64}$/, zorunlu: true }]])],   // kuyrukta: jeton değil özeti
]);
// Tarayıcının gönderdiği onay gövdesi; tüketimden sonra { kart, eylem, ozet } olarak kuyruğa girer.
const ONAY_ISTEK = sema([["kart", KART], ["eylem", { tur: "metin", en: 120, enaz: 1, zorunlu: true }],
  ["jeton", { tur: "metin", en: 110, re: ONAY_JETON_RE, zorunlu: true }]]);

export function izinliUc(uc: unknown): uc is string {
  return typeof uc === "string" && IZINLI_UCLAR.has(uc);
}

// Düz JSON nesnesi mi (prototipi Object.prototype ya da null; dizi değil).
function duzNesne(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}

// Gövde yalnız izinli kendi alanlarını taşır; fazladan alan → hata metni.
export function yalnizAlanlar(g: Record<string, unknown>, izinli: readonly string[]): string | null {
  for (const k of Object.keys(g)) if (!izinli.includes(k)) return "bilinmeyen alan: " + k.slice(0, 40);
  return null;
}

export function govdeDogrula(uc: string, govde: unknown, ozel?: ReadonlyMap<string, Alan>): string | null {
  const s = ozel ?? (izinliUc(uc) ? IZINLI_UCLAR.get(uc) : undefined);
  if (!s) return "izinsiz uç";
  if (!duzNesne(govde)) return "gövde nesne değil";
  const g = govde;
  for (const k of Object.keys(g)) if (!s.has(k)) return "bilinmeyen alan: " + k.slice(0, 40);
  for (const [ad, a] of s) {
    const v = Object.hasOwn(g, ad) ? g[ad] : undefined;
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

// ── #839 onay jetonu: <rastgele>.<son_ms>.<HMAC(imza anahtarı, onayMetni)>; owner ve kart imzanın içinde ──
export function onayMetni(o: { r: string; owner_id: string; kart: string; eylem: string; son_ms: number }): string {
  return ["onay", o.r, o.owner_id, o.kart, o.eylem, String(o.son_ms)].join("\n");
}

export async function onayJetonUret(anahtar: string, owner_id: string, kart: string, eylem: string, simdiMs: number) {
  const r = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const son_ms = simdiMs + ONAY_OMRU_SN * 1000;
  const jeton = r + "." + son_ms + "." + await imzala(anahtar, onayMetni({ r, owner_id, kart, eylem, son_ms }));
  return { jeton, son_ms, ozet: await onayOzeti(jeton) };
}

// DB'ye gitmeden: biçim, imza (owner ve kart dahil), süre. null = geçti.
export async function onayJetonDogrula(anahtar: string, jeton: string, owner_id: string, kart: string, eylem: string, simdiMs: number):
  Promise<{ durum: "reddedildi" | "suresi_gecti"; neden: string } | null> {
  const m = ONAY_JETON_RE.exec(jeton);
  if (!m) return { durum: "reddedildi", neden: "bicim" };
  const son_ms = Number(m[2]);
  if (!(await sabitEsit(m[3], await imzala(anahtar, onayMetni({ r: m[1], owner_id, kart, eylem, son_ms }))))) return { durum: "reddedildi", neden: "imza" };
  if (!(son_ms > simdiMs)) return { durum: "suresi_gecti", neden: "sure" };
  return null;
}

export async function onayOzeti(jeton: string): Promise<string> {
  return hex((await sha256(jeton)).buffer as ArrayBuffer);
}

// Tarayıcı yolunda imza anahtarı: ajan yolundaki kuralla aynı (ayrı sır, ≥32, ajan anahtarından farklı).
function kiraciImza(k: Kiraci, env: EnvOku): string | null {
  return anahtarCakismasi(env) ? null : imzaAnahtari(k, env, env(k.ajan_anahtar_env || "ORKESTRA_AJAN_ANAHTARI") || "");
}

function jetonAl(req: Request): string | null {
  const h = req.headers.get("authorization") || "";
  if (h.length > JETON_EN_UZUN + 16) return null;
  const m = /^Bearer\s+(\S{16,4096})$/i.exec(h.trim());
  return m ? m[1] : null;
}

// getUser'dan önce ucuz ön eleme (imza doğrulanmaz; yalnız biçim): üç parçalı JWT, uzunluk sınırlı, yükü nesne,
// role authenticated, sub UUID, exp geçmemiş, iat geçerli, amr'da zaman damgalı oauth var. Tutmazsa getUser çağrılmaz.
export function jetonOnEleme(token: string, simdiSn: number): string | null {
  if (token.length < 60 || token.length > JETON_EN_UZUN || !JWT_RE.test(token)) return "jeton_bicim";
  const y = jwtYuku(token);
  if (!duzNesne(y)) return "jeton_bicim";
  if (y.role !== "authenticated" || typeof y.sub !== "string" || !UUID_RE.test(y.sub)) return "jeton_bicim";
  if (typeof y.exp !== "number" || y.exp <= simdiSn) return "jeton_suresi";
  if (typeof y.iat !== "number" || y.iat > simdiSn + 60) return "jeton_bicim";
  if (!oauthAmr(y)) return "google_girisi_degil";
  return null;
}

function oauthAmr(y: any): { timestamp: number } | null {
  const amr = Array.isArray(y?.amr) ? y.amr : [];
  const a = amr.find((x: any) => x && x.method === "oauth" && typeof x.timestamp === "number" && Number.isFinite(x.timestamp));
  return a ?? null;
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
    return v.filter((k) => duzNesne(k) && typeof k.owner_id === "string" && UUID_RE.test(k.owner_id) &&
      typeof k.eposta === "string" && k.eposta.includes("@") && typeof k.hd === "string" && k.hd &&
      typeof k.sub === "string" && /^\d{5,40}$/.test(k.sub) &&
      typeof k.kullanici_id === "string" && UUID_RE.test(k.kullanici_id)) as Kiraci[];
  } catch {
    return [];
  }
}

function izinliSubler(env: EnvOku): Set<string> {
  return new Set((env("ORKESTRA_IZINLI_SUB") || "").split(",").map((s) => s.trim()).filter(Boolean));
}

// ── (a) Tarayıcı kimliği: hepsi tutmalı ────────────────────────────────────
export type Karar = { ok: true; kiraci: Kiraci; eposta: string; girisSn: number }
  | { ok: false; neden: string; eposta?: string; yenidenDogrula?: boolean };

export function oturumSaat(env: EnvOku): number {
  return Math.max(1, Math.min(12, Number(env("ORKESTRA_OTURUM_SAAT") || 3) || 3));
}

export async function tarayiciYetki(token: string | null, bag: Bag): Promise<Karar> {
  if (!token) return { ok: false, neden: "jeton_yok" };
  const kiracilar = kiracilariOku(bag.env);
  const subler = izinliSubler(bag.env);
  if (!kiracilar.length || !subler.size) return { ok: false, neden: "kurulu_degil" };
  const simdiSn = bag.simdi() / 1000;
  const on = jetonOnEleme(token, simdiSn);
  if (on) return { ok: false, neden: on };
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
  if (user.id !== k.kullanici_id) return { ok: false, neden: "kullanici_id", eposta };
  const kimlikler = Array.isArray(user.identities) ? user.identities : [];
  // amr'daki "oauth" sağlayıcı adı taşımaz: hesapta Google dışında OAuth/SSO kimliği varsa giriş Google'a bağlanamaz → red.
  if (kimlikler.some((i: any) => !i || (i.provider !== "google" && i.provider !== "email"))) return { ok: false, neden: "amr_saglayici", eposta };
  const g = kimlikler.find((i: any) => i && i.provider === "google" && i.identity_data &&
    String(i.identity_data.sub ?? i.identity_data.provider_id ?? "") === k.sub);
  if (!g) return { ok: false, neden: "google_sub", eposta };
  const d = g.identity_data;
  if (!subler.has(k.sub)) return { ok: false, neden: "sub_listede_yok", eposta };
  if (String(d.email || "").toLowerCase() !== eposta) return { ok: false, neden: "google_eposta", eposta };
  if (d.email_verified !== true) return { ok: false, neden: "email_verified", eposta };
  const hd = d.hd ?? d.custom_claims?.hd;
  if (hd !== k.hd) return { ok: false, neden: "hd", eposta };
  // Google girişi ve kısa oturum: jeton getUser'dan geçti, yükü okunabilir. Yük bu kullanıcıya ait olmalı.
  const yuk = jwtYuku(token);
  if (!yuk || yuk.sub !== user.id) return { ok: false, neden: "jeton_kullanici", eposta };
  const oauth = oauthAmr(yuk);
  if (!oauth) return { ok: false, neden: "google_girisi_degil", eposta };
  // auth_time = amr oauth zaman damgası; iat (jeton yenilendikçe ilerler) ondan önce olamaz, gelecekte olamaz.
  if (oauth.timestamp > simdiSn + 60 || yuk.iat < oauth.timestamp - 60) return { ok: false, neden: "auth_time", eposta };
  if (simdiSn - oauth.timestamp > oturumSaat(bag.env) * 3600) return { ok: false, neden: "oturum_eski", eposta, yenidenDogrula: true };
  return { ok: true, kiraci: k, eposta, girisSn: oauth.timestamp };
}

// ── (b) Ajan kimliği ────────────────────────────────────────────────────────
// İmza anahtarı ajan anahtarından AYRI sırdır: ajan anahtarı (Bearer) sızsa da imzalı komut üretilemez.
export function imzaAnahtari(k: Kiraci, env: EnvOku, ajanAnahtari: string): string | null {
  const ad = k.imza_anahtar_env || "ORKESTRA_IMZA_ANAHTARI";
  if (!/^ORKESTRA_IMZA_ANAHTARI[A-Z0-9_]*$/.test(ad)) return null;
  const v = env(ad) || "";
  return v.length >= 32 && v !== ajanAnahtari ? v : null;
}

// HAFİF-3: iki kiracı aynı ajan ya da imza anahtarını (aynı değişken adı ya da aynı değer) paylaşamaz; bir kiracının ajan
// anahtarı başka kiracının imza anahtarı olamaz. Çakışma → açıklama (yalnız değişken adları), yoksa null.
export function anahtarCakismasi(env: EnvOku): string | null {
  const gorulen = new Map<string, string>();     // değer → "kiracı/tür/ad"
  for (const k of kiracilariOku(env)) {
    for (const [tur, ad] of [["ajan", k.ajan_anahtar_env || "ORKESTRA_AJAN_ANAHTARI"], ["imza", k.imza_anahtar_env || "ORKESTRA_IMZA_ANAHTARI"]]) {
      const v = env(ad) || "";
      if (!v) continue;
      const etiket = String(k.kiraci || k.owner_id).slice(0, 40) + "/" + tur + "/" + ad;
      const onceki = gorulen.get(v);
      if (onceki) return "yinelenen anahtar: " + onceki + " ile " + etiket;
      gorulen.set(v, etiket);
    }
  }
  return null;
}

export async function ajanYetki(token: string | null, bag: Bag): Promise<{ kiraci: Kiraci; anahtar: string; imza: string } | null> {
  if (!token) return null;
  if (anahtarCakismasi(bag.env)) return null;       // açılış denetimi (index.ts) ile aynı; kapalı başarısız
  let bulunan: { kiraci: Kiraci; anahtar: string; imza: string } | null = null;
  for (const k of kiracilariOku(bag.env)) {          // erken çıkış yok: her kiracı karşılaştırılır
    const ad = k.ajan_anahtar_env || "ORKESTRA_AJAN_ANAHTARI";
    if (!/^ORKESTRA_AJAN_ANAHTARI[A-Z0-9_]*$/.test(ad)) continue;
    const anahtar = bag.env(ad) || "";
    if (anahtar.length < 32) continue;
    const imza = imzaAnahtari(k, bag.env, anahtar);
    if ((await sabitEsit(token, anahtar)) && imza && !bulunan) bulunan = { kiraci: k, anahtar, imza };
  }
  return bulunan;
}

// ── Yetkisiz kaynak: IP (IPv6'da /64) HMAC özeti; ham IP saklanmaz ──────────
export function kaynakIp(req: Request): string {
  const ham = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0] || "";
  const ip = ham.trim().toLowerCase();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return ip;
  if (/^[0-9a-f:]{2,45}$/.test(ip) && ip.includes(":")) {
    const [bas, son = ""] = ip.split("::");
    const b = bas ? bas.split(":") : [], s = ip.includes("::") && son ? son.split(":") : [];
    const tam = ip.includes("::") ? [...b, ...Array(Math.max(0, 8 - b.length - s.length)).fill("0"), ...s] : b;
    return tam.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
  }
  return "bilinmiyor";
}

export async function kaynakOzeti(req: Request, env: EnvOku): Promise<string> {
  return imzala(env("ORKESTRA_IMZA_ANAHTARI") || "orkestra-uzak-kaynak", "kaynak\n" + kaynakIp(req));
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

// Yetkisiz istek: kaynak başı ve toplamda dakikalık tavan; fazlası yalnız sayaçta. Yazılamazsa sessiz.
async function yetkisizDenetle(bag: Bag, req: Request, eylem: string, sonuc: string, ayrinti: Record<string, unknown> = {}) {
  try {
    await bag.depo.yetkisizKaydet({
      kaynak: await kaynakOzeti(req, bag.env), simdiIso: new Date(bag.simdi()).toISOString(),
      tavan: YETKISIZ_KAYNAK_DAKIKA, genelTavan: YETKISIZ_GENEL_DAKIKA, eylem: eylem.slice(0, 120), sonuc: sonuc.slice(0, 60), ayrinti,
    });
  } catch { /* sayaç yazılamadı: istek yine reddedilir */ }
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
      await yetkisizDenetle(bag, req, "ajan" + yol.slice(5, 40), "red:ajan_anahtari");
      return yanit(req, env, 403);
    }
    const owner = a.kiraci.owner_id;
    if (req.method !== "POST") return yanit(req, env, 405);
    if (yol === "/ajan/durum") {
      const g = await govdeOku(req, ANLIK_TAVANI);
      if (!g || !duzNesne(g.anlik) || yalnizAlanlar(g, ["anlik"])) return yanit(req, env, 400, { hata: "anlik eksik, fazladan alan ya da büyük" });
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
        if (!(son_ms > simdi) || !izinliUc(k.uc) || govdeDogrula(k.uc, k.govde)) continue;   // savunma: DB'de bozulmuş satır gitmez
        const imza = await imzala(a.imza, imzaMetni({ id: k.id, owner_id: owner, nonce: k.nonce, uc: k.uc, govde: k.govde, son_ms }));
        cikti.push({ id: k.id, owner_id: owner, nonce: k.nonce, uc: k.uc, govde: k.govde, son_ms, imza });
      }
      await denetle(bag, owner, "ajan", "komut_al", "izin", { sayi: cikti.length, suresi_gecen: gecen, ids: cikti.map((k) => k.id) });
      return yanit(req, env, 200, { komutlar: cikti, saat_ms: simdi });
    }
    if (yol === "/ajan/sonuc") {
      const g = await govdeOku(req, SONUC_TAVANI);
      if (!g || yalnizAlanlar(g, ["id", "nonce", "durum", "sonuc"]) || typeof g.id !== "string" || !UUID_RE.test(g.id) ||
        typeof g.nonce !== "string" || !NONCE_RE.test(g.nonce) || typeof g.durum !== "string" || !SONUC_DURUMLARI.includes(g.durum)) {
        return yanit(req, env, 400, { hata: "gövde geçersiz" });
      }
      const ok = await bag.depo.komutSonuc(owner, g.id, g.nonce, g.durum, g.sonuc ?? null, iso(bag.simdi()));
      await denetle(bag, owner, "ajan", "komut_sonuc", ok ? "izin" : "red:eslesmedi", { id: g.id, durum: g.durum });
      return yanit(req, env, ok ? 200 : 409, { ok });
    }
    return yanit(req, env, 404);
  }

  // ── Tarayıcı uçları ──
  const o = req.headers.get("origin");
  if (o && !kokenler(env).includes(o)) {
    await yetkisizDenetle(bag, req, yol.slice(0, 80), "red:koken", { koken: o.slice(0, 200) });
    return yanit(req, env, 403);
  }
  const karar = await tarayiciYetki(jetonAl(req), bag);
  if (!karar.ok) {
    if (karar.yenidenDogrula) {       // kimlik tuttu, oturum eski: yalnız sahibine 401 + yeniden doğrula
      await denetle(bag, null, "tarayici", req.method + " " + yol.slice(0, 80), "red:" + karar.neden, { eposta: karar.eposta });
      return yanit(req, env, 401, { yeniden_dogrula: true, neden: karar.neden });
    }
    await yetkisizDenetle(bag, req, req.method + " " + yol.slice(0, 80), "red:" + karar.neden,
      karar.eposta ? { eposta: karar.eposta.slice(0, 200) } : {});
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
      uclar: [...IZINLI_UCLAR.keys()], omur_sn: KOMUT_OMRU_SN, taze_uclar: [...TAZE_UCLAR], taze_sn: TAZE_GIRIS_SN,
      okuma_taze_uclar: [...OKUMA_TAZE_UCLAR], okuma_taze_sn: OKUMA_TAZE_SN,
      giris_yas_sn: Math.max(0, Math.round(bag.simdi() / 1000 - karar.girisSn)),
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
  if (req.method === "POST" && yol === "/onay") {     // #839: onay kartı açılınca jeton üretilir
    const g = await govdeOku(req, GOVDE_TAVANI);
    const kart = typeof g?.kart === "string" ? g.kart : "", eylem = typeof g?.eylem === "string" ? g.eylem : "";
    if (!g || yalnizAlanlar(g, ["kart", "eylem"]) || !KART_RE.test(kart) || !eylem || eylem.length > 120) return yanit(req, env, 400, { hata: "kart ya da eylem geçersiz" });
    const simdi = bag.simdi(), anahtar = kiraciImza(karar.kiraci, env);
    if (simdi / 1000 - karar.girisSn > TAZE_GIRIS_SN) return yanit(req, env, 401, { yeniden_dogrula: true, neden: "taze_giris", taze_sn: TAZE_GIRIS_SN });
    if (!anahtar) return yanit(req, env, 503);
    if (!(await denetle(bag, owner, "tarayici", "onay_uret", "istek", { kart, eylem }))) return yanit(req, env, 503);   // iz yazılamazsa jeton yok
    const sayi = await bag.depo.onaySay(owner, iso(simdi - 60_000));
    if (sayi >= ONAY_DAKIKA_TAVANI) {
      await denetle(bag, owner, "tarayici", "onay_uret", "red:hiz", { kart, sayi });
      return yanit(req, env, 429, { hata: "dakikada en çok " + ONAY_DAKIKA_TAVANI + " onay kartı" });
    }
    await bag.depo.onaySupur(owner, iso(simdi));
    const j = await onayJetonUret(anahtar, owner, kart, eylem, simdi);
    const ok = await bag.depo.onayEkle({ owner_id: owner, ozet: j.ozet, kart, eylem, olusturuldu: iso(simdi), son_gecerlilik: iso(j.son_ms) });
    await denetle(bag, owner, "tarayici", "onay_uret", ok ? "izin" : "red:yazilamadi", { kart, eylem });
    return ok ? yanit(req, env, 201, { jeton: j.jeton, son_gecerlilik: iso(j.son_ms) }) : yanit(req, env, 500);
  }
  if (req.method === "POST" && yol === "/komut") {
    const g = await govdeOku(req, GOVDE_TAVANI);
    if (!g) return yanit(req, env, 400, { hata: "gövde JSON nesnesi değil" });
    const uc = typeof g.uc === "string" ? g.uc : "";
    const nonce = typeof g.nonce === "string" ? g.nonce : "";
    if (!izinliUc(uc)) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:izinsiz_uc", { uc: uc.slice(0, 40) });
      return yanit(req, env, 403);
    }
    let govde = Object.hasOwn(g, "govde") ? g.govde : {};
    const hata = yalnizAlanlar(g, ["uc", "govde", "nonce"]) || govdeDogrula(uc, govde, uc === "onay" ? ONAY_ISTEK : undefined);
    if (hata || !NONCE_RE.test(nonce)) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:govde", { uc, hata: hata || "nonce" });
      return yanit(req, env, 400, { hata: hata || "nonce geçersiz" });
    }
    const simdi = bag.simdi();
    // Adım yükseltme: yazan uçlar için son TAZE_GIRIS_SN içinde Google girişi.
    if (TAZE_UCLAR.has(uc) && simdi / 1000 - karar.girisSn > TAZE_GIRIS_SN) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:taze_giris", { uc, giris_yas_sn: Math.round(simdi / 1000 - karar.girisSn) });
      return yanit(req, env, 401, { yeniden_dogrula: true, neden: "taze_giris", taze_sn: TAZE_GIRIS_SN });
    }
    if (OKUMA_TAZE_UCLAR.has(uc) && simdi / 1000 - karar.girisSn > OKUMA_TAZE_SN) {
      await denetle(bag, owner, "tarayici", "komut_ekle", "red:taze_giris", { uc, giris_yas_sn: Math.round(simdi / 1000 - karar.girisSn) });
      return yanit(req, env, 401, { yeniden_dogrula: true, neden: "taze_okuma", taze_sn: OKUMA_TAZE_SN });
    }
    if (!(await denetle(bag, owner, "tarayici", "komut_ekle", "istek", { uc, nonce }))) return yanit(req, env, 503);
    if (uc === "onay") {        // jeton tüketilmeden komut kuyruğa girmez
      const anahtar = kiraciImza(karar.kiraci, env);
      if (!anahtar) return yanit(req, env, 503);
      const ozet = await onayOzeti(govde.jeton);
      let red = await onayJetonDogrula(anahtar, govde.jeton, owner, govde.kart, govde.eylem, simdi);
      if (!red) {
        const t = await bag.depo.onayTuket(owner, ozet, govde.kart, iso(simdi));
        if (t === "suresi_gecti") red = { durum: "suresi_gecti", neden: "sure" };
        else if (t !== "tamam") red = { durum: "reddedildi", neden: t === "kullanildi" ? "tekrar" : "yok" };
      }
      await denetle(bag, owner, "tarayici", "onay_tuket", red ? "red:" + red.durum : "izin", { kart: govde.kart, eylem: govde.eylem, neden: red?.neden ?? null });
      if (red?.durum === "suresi_gecti") await bag.depo.onaySupur(owner, iso(simdi));    // iz önce, süpürme sonra
      if (red) return yanit(req, env, 409, { hata: "onay geçmedi", ...red });
      govde = { kart: govde.kart, eylem: govde.eylem, ozet };       // jeton düz metin olarak kuyruğa yazılmaz
    }
    const r = await bag.depo.komutEkleSinirli({
      owner_id: owner, uc, govde, nonce, olusturuldu: iso(simdi), son_gecerlilik: iso(simdi + KOMUT_OMRU_SN * 1000),
    }, DAKIKA_TAVANI);
    if (!r.ok) {
      // hiz/tekrar: komut kesin eklenmedi, jeton geri bırakılır. yazilamadi: sonuç bilinmiyor, jeton yanık kalır (çift yürütme yok).
      if (uc === "onay" && (r.neden === "hiz" || r.neden === "tekrar")) await bag.depo.onayGeriAl(owner, govde.ozet, govde.kart, iso(simdi));
      const kod = r.neden === "hiz" ? 429 : r.neden === "tekrar" ? 409 : 500;
      await denetle(bag, owner, "tarayici", "komut_ekle", r.neden === "hiz" ? "red:hiz" : r.neden === "tekrar" ? "red:tekrar_nonce" : "red:yazilamadi",
        { uc, nonce, sayi: r.sayi ?? null });
      return yanit(req, env, kod, {
        hata: r.neden === "hiz" ? "dakikada en çok " + DAKIKA_TAVANI + " komut" : r.neden === "tekrar" ? "nonce daha önce kullanıldı" : "yazılamadı",
      });
    }
    await denetle(bag, owner, "tarayici", "komut_ekle", "izin", { uc, nonce, id: r.id });
    return yanit(req, env, 202, { id: r.id, son_gecerlilik: iso(simdi + KOMUT_OMRU_SN * 1000) });
  }
  return yanit(req, env, 404);
}

// orkestra-uzak kapı sınaması (recla-bilinc#606). Koşu (ağ yok, DB yok, sır değeri yok):
//   node --test supabase/functions/orkestra-uzak/kapi.test.ts
// Node 24 tür silmeyi kendisi yapar; kapi.ts Deno'ya özgü import taşımaz (Deno'da da aynı dosya koşar).
// Sahte getUser ve bellek içi depo ile: girişsiz, başka e-posta, doğru e-posta ama hd/sub yanlış, email_verified false,
// Google dışı giriş, eski oturum, tekrar nonce, süresi geçmiş komut, izinsiz uç, hız sınırı → hepsi red; doğru hesap → 200.
// Onarım (güvenlik denetimi SARI): prototip uçları, fazladan alan, yetkisiz satır tavanı, ön eleme, adım yükseltme,
// atomik hız sınırı, ayrı imza anahtarı, kullanici_id zorunlu, amr sağlayıcısı, /app/recla CSP ve yerel supabase-js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { anahtarCakismasi, type Bag, DAKIKA_TAVANI, ONAY_DAKIKA_TAVANI, type Depo, govdeDogrula, imzaMetni, isle, IZINLI_UCLAR, izinliUc, kaynakIp, kanonik,
  type KomutSatiri, OKUMA_TAZE_SN, onayJetonDogrula, onayJetonUret, YETKISIZ_GENEL_DAKIKA, YETKISIZ_KAYNAK_DAKIKA } from "./kapi.ts";

// Sınamada kullanılan sahte değerler; canlı sırlarla ilgisi yok.
const OWNER = "11111111-2222-4333-8444-555555555555";
const SUB = "100000000000000000001";
const AJAN = "sinama-ajan-anahtari-0123456789abcdef0123";
const IMZA = "sinama-imza-anahtari-fedcba9876543210fedc";
const UID = "a05b00d4-0000-4000-8000-000000000000";
const SIMDI0 = Date.parse("2026-11-20T21:00:00Z");
const SN0 = Math.floor(SIMDI0 / 1000);
const KIRACILAR = JSON.stringify([{ kiraci: "recla", owner_id: OWNER, eposta: "yusuf@recla.app", hd: "recla.app", sub: SUB, kullanici_id: UID }]);
const ENV: Record<string, string> = { ORKESTRA_KIRACILAR: KIRACILAR, ORKESTRA_IZINLI_SUB: SUB, ORKESTRA_AJAN_ANAHTARI: AJAN, ORKESTRA_IMZA_ANAHTARI: IMZA };

function b64u(o: unknown) {
  return Buffer.from(JSON.stringify(o)).toString("base64url");
}
// Varsayılan: Google girişi 60 sn önce (taze), jeton 1 sa geçerli.
function jeton(amr: unknown[] = [{ method: "oauth", timestamp: SN0 - 60 }], ek: Record<string, unknown> = {}) {
  return [b64u({ alg: "HS256", typ: "JWT" }),
    b64u({ sub: UID, role: "authenticated", aud: "authenticated", iat: SN0 - 30, exp: SN0 + 3600, amr, ...ek }), "imza-sahte-0123456789"].join(".");
}
const girisJetonu = (onceSn: number) => jeton([{ method: "oauth", timestamp: SN0 - onceSn }], { iat: SN0 - Math.min(onceSn, 3000) });

function kullanici(deg: any = {}, gdeg: any = {}) {
  const email = deg.email ?? "yusuf@recla.app";
  return {
    id: UID, email, email_confirmed_at: "2026-11-01T00:00:00Z",
    user_metadata: { custom_claims: { hd: "recla.app" } },
    identities: [{ provider: "google", id: SUB, identity_data: { sub: SUB, email, email_verified: true, custom_claims: { hd: "recla.app" }, ...gdeg } }],
    ...deg,
  };
}

function bellekDepo() {
  const komutlar: KomutSatiri[] = [];
  const denetim: any[] = [];
  const sayac = new Map<string, number>();
  let durum: any = null;
  let n = 0;
  const onaylar: any[] = [];
  const d: Depo & { komutlar: KomutSatiri[]; denetimSatir: any[]; sayac: Map<string, number>; onaylar: any[] } = {
    komutlar, denetimSatir: denetim, sayac, onaylar,
    async onayEkle(o) { onaylar.push({ ...o, durum: "bekliyor", kullanildi: null }); return true; },
    async onayTuket(o, ozet, kart, s) {     // index.ts gibi: owner + özet + kart; yalnız bekliyor ve süresi içinde
      const x = onaylar.find((y) => y.owner_id === o && y.ozet === ozet && y.kart === kart);
      if (!x) return "yok";
      if (x.durum === "kullanildi") return "kullanildi";
      if (!(x.son_gecerlilik > s)) { x.durum = "suresi_gecti"; return "suresi_gecti"; }
      x.durum = "kullanildi"; x.kullanildi = s; return "tamam";
    },
    async onaySay(o, since) { return onaylar.filter((y) => y.owner_id === o && y.olusturuldu >= since).length; },
    async onaySupur(o, s) { for (const y of onaylar) if (y.owner_id === o && y.durum === "bekliyor" && y.son_gecerlilik <= s) y.durum = "suresi_gecti"; },
    async onayGeriAl(o, ozet, kart, s) {
      const x = onaylar.find((y) => y.owner_id === o && y.ozet === ozet && y.kart === kart && y.durum === "kullanildi" && y.kullanildi === s);
      if (x) { x.durum = "bekliyor"; x.kullanildi = null; }
    },
    async durumOku() { return durum; },
    async durumYaz(_o, anlik, s) { durum = { anlik, guncellendi: s }; },
    // SQL orkestra_komut_ekle gibi: sayım ve ekleme arasında await yok (tek işlem).
    async komutEkleSinirli(k, tavan) {
      const since = new Date(Date.parse(k.olusturuldu) - 60_000).toISOString();
      const sayi = komutlar.filter((x) => x.owner_id === k.owner_id && x.olusturuldu >= since).length;
      if (sayi >= tavan) return { ok: false, neden: "hiz", sayi };
      if (komutlar.some((x) => x.nonce === k.nonce)) return { ok: false, neden: "tekrar" };
      const id = "00000000-0000-4000-8000-" + String(++n).padStart(12, "0");
      komutlar.push({ ...(k as any), id, durum: "bekliyor" });
      return { ok: true, id };
    },
    async komutlarSon(o, m) { return komutlar.filter((k) => k.owner_id === o).slice(-m).reverse(); },
    async komutOku(o, id) { return komutlar.find((k) => k.owner_id === o && k.id === id) ?? null; },
    async suresiGecenler(o, s) {
      let c = 0;
      for (const k of komutlar) if (k.owner_id === o && k.durum === "bekliyor" && k.son_gecerlilik <= s) { k.durum = "suresi_gecti"; c++; }
      return c;
    },
    async komutlariAl(o, s) {
      const r = komutlar.filter((k) => k.owner_id === o && k.durum === "bekliyor" && k.son_gecerlilik > s);
      r.forEach((k) => (k.durum = "alindi"));
      return r.map((k) => ({ ...k }));
    },
    async komutSonuc(o, id, nonce, durum_, sonuc) {
      const k = komutlar.find((x) => x.owner_id === o && x.id === id && x.nonce === nonce && x.durum === "alindi");
      if (!k) return false;
      k.durum = durum_; k.sonuc = sonuc; return true;
    },
    async denetim(s) { denetim.push(s); },
    // SQL orkestra_yetkisiz_kaydet gibi: toplam sayaç 16 dilimde ('*' + kaynağın ilk hex hanesi), dilim tavanı genel/16.
    async yetkisizKaydet(s) {
      const dk = s.simdiIso.slice(0, 16), dilim = "*" + s.kaynak[0];
      const a = (sayac.get(s.kaynak + "|" + dk) ?? 0) + 1;
      sayac.set(s.kaynak + "|" + dk, a);
      if (a > s.tavan) return false;                      // kaynak tavanı aşan dilime dokunmaz
      const g = (sayac.get(dilim + "|" + dk) ?? 0) + 1;
      sayac.set(dilim + "|" + dk, g);
      if (g > Math.max(1, Math.floor(s.genelTavan / 16))) return false;
      denetim.push({ owner_id: null, kim: "yetkisiz", eylem: s.eylem, sonuc: s.sonuc, ayrinti: { ...s.ayrinti, kaynak: s.kaynak } });
      return true;
    },
  };
  return d;
}

function kur(user: any = kullanici(), env: Record<string, string> = ENV) {
  const depo = bellekDepo();
  const saat = { t: SIMDI0 };
  const getUserSay = { n: 0 };
  const bag: Bag = {
    env: (a) => env[a],
    getUser: async (t) => { getUserSay.n++; return t.startsWith("eyJ") ? { user, error: null } : { user: null, error: new Error("x") }; },
    depo,
    simdi: () => saat.t,
  };
  return { bag, depo, saat, getUserSay };
}

const TABAN = "https://ornek.supabase.co/functions/v1/orkestra-uzak";
function istek(yol: string, o: { yontem?: string; jeton?: string | null; govde?: unknown; ham?: string; koken?: string; ip?: string } = {}) {
  const h: Record<string, string> = { "content-type": "application/json", origin: o.koken ?? "https://recla.app" };
  if (o.jeton !== null) h.authorization = "Bearer " + (o.jeton ?? jeton());
  if (o.ip) h["cf-connecting-ip"] = o.ip;
  const body = o.ham ?? (o.govde ? JSON.stringify(o.govde) : undefined);
  return new Request(TABAN + yol, { method: o.yontem ?? (body ? "POST" : "GET"), headers: h, body });
}
async function red403(r: Response) {
  assert.equal(r.status, 403);
  assert.equal(await r.text(), "", "403 gövdesiz olmalı");
}
let nonceSayac = 0;
const yeniNonce = () => "nonce-sinama-" + String(++nonceSayac).padStart(8, "0");
const komut = (uc = "ust", govde: unknown = { metin: "merhaba" }, nonce = yeniNonce()) => ({ uc, govde, nonce });

// ── Kimlik: hepsi red ───────────────────────────────────────────────────────
test("girişsiz istek 403 gövdesiz", async () => {
  const { bag, depo } = kur();
  await red403(await isle(istek("/durum", { jeton: null }), bag));
  await red403(await isle(istek("/komut", { jeton: null, govde: komut() }), bag));
  assert.equal(depo.komutlar.length, 0);
});

test("geçersiz jeton 403", async () => {
  const { bag } = kur();
  await red403(await isle(istek("/durum", { jeton: "rastgele-jeton-olmayan-deger" }), bag));
});

test("başka e-posta 403 (Google kimliği tam olsa da)", async () => {
  for (const e of ["baska@recla.app", "yusuf@gmail.com", "yusuf@recla.app.evil.com"]) {
    const { bag, depo } = kur(kullanici({ email: e }));
    await red403(await isle(istek("/durum"), bag));
    assert.ok(depo.denetimSatir.some((s) => s.sonuc === "red:eposta"));
  }
});

test("doğru e-posta ama hd yanlış ya da yok 403", async () => {
  for (const g of [{ custom_claims: { hd: "gmail.com" } }, { custom_claims: {} }, { custom_claims: undefined }]) {
    const { bag } = kur(kullanici({}, g));
    await red403(await isle(istek("/durum"), bag));
  }
});

test("hd yalnız user_metadata'da (kullanıcı değiştirebilir) yetmez", async () => {
  const u = kullanici({}, { custom_claims: undefined });
  u.user_metadata = { custom_claims: { hd: "recla.app" }, hd: "recla.app" };
  const { bag } = kur(u);
  await red403(await isle(istek("/durum"), bag));
});

test("doğru e-posta ama sub yanlış ya da listede yok 403", async () => {
  {
    const { bag } = kur(kullanici({}, { sub: "999999999999999999999" }));
    await red403(await isle(istek("/durum"), bag));
  }
  {
    const { bag } = kur(kullanici(), { ...ENV, ORKESTRA_IZINLI_SUB: "222222222222222222222" });
    await red403(await isle(istek("/durum"), bag));
  }
  {
    const { bag } = kur(kullanici(), { ...ENV, ORKESTRA_IZINLI_SUB: "" });
    await red403(await isle(istek("/durum"), bag));
  }
});

test("email_verified false ya da metin 'true' 403", async () => {
  for (const v of [false, "true", undefined]) {
    const { bag } = kur(kullanici({}, { email_verified: v }));
    await red403(await isle(istek("/durum"), bag));
  }
});

test("email_confirmed_at boş 403", async () => {
  const { bag } = kur(kullanici({ email_confirmed_at: null }));
  await red403(await isle(istek("/durum"), bag));
});

test("Google kimliği yok (yalnız e-posta hesabı) 403", async () => {
  const u = kullanici();
  u.identities = [{ provider: "email", id: "x", identity_data: { sub: SUB, email: "yusuf@recla.app", email_verified: true, custom_claims: { hd: "recla.app" } } }];
  const { bag } = kur(u);
  await red403(await isle(istek("/durum"), bag));
});

test("Google dışı giriş (parola/sihirli bağlantı amr) 403, getUser'a gitmeden", async () => {
  const t = SN0 - 60;
  for (const amr of [[{ method: "password", timestamp: t }], [{ method: "otp", timestamp: t }], []]) {
    const { bag, getUserSay } = kur();
    await red403(await isle(istek("/durum", { jeton: jeton(amr) }), bag));
    assert.equal(getUserSay.n, 0);
  }
});

test("adım yükseltme: varsayılan oturum 3 sa; eski oturumda sahibine 401 yeniden_dogrula", async () => {
  {
    const { bag } = kur();
    assert.equal((await isle(istek("/durum", { jeton: girisJetonu(2 * 3600 + 3000) }), bag)).status, 200);   // 2 sa 50 dk
  }
  for (const once of [3 * 3600 + 60, 13 * 3600]) {
    const { bag, depo } = kur();
    const r = await isle(istek("/durum", { jeton: girisJetonu(once) }), bag);
    assert.equal(r.status, 401);
    assert.deepEqual(await r.json(), { yeniden_dogrula: true, neden: "oturum_eski" });
    assert.ok(depo.denetimSatir.some((s) => s.sonuc === "red:oturum_eski"));
  }
  // yabancı (başka e-posta) eski oturumla da yalnız 403 görür: 401 yalnız kimliği tutan sahibe
  const { bag } = kur(kullanici({ email: "baska@recla.app" }));
  await red403(await isle(istek("/durum", { jeton: girisJetonu(13 * 3600) }), bag));
});

test("adım yükseltme: yeni/ust/yorum/devam son 10 dk taze Google girişi ister; ötekiler istemez", async () => {
  const { bag, depo } = kur();
  const eski = girisJetonu(11 * 60);
  const yaz = [komut("yeni", { ad: "x" }), komut("ust", { metin: "x" }), komut("yorum", { id: "defter:1", metin: "x" }), komut("devam", {})];
  for (const k of yaz) {
    const r = await isle(istek("/komut", { jeton: eski, govde: k }), bag);
    assert.equal(r.status, 401, k.uc);
    assert.equal((await r.json()).yeniden_dogrula, true);
  }
  assert.equal(depo.komutlar.length, 0);
  assert.equal(depo.denetimSatir.filter((s) => s.sonuc === "red:taze_giris").length, 4);
  for (const k of [komut("durdur", { kademe: "hepsi" }), komut("sohbet", { id: "defter:1" }), komut("igne", { id: "defter:1", igneli: true })]) {
    assert.equal((await isle(istek("/komut", { jeton: eski, govde: k }), bag)).status, 202, k.uc);
  }
  for (const k of yaz) assert.equal((await isle(istek("/komut", { jeton: girisJetonu(9 * 60), govde: { ...k, nonce: yeniNonce() } }), bag)).status, 202, k.uc);
});

test("jeton: auth_time gelecekte, iat girişten önce ya da yük başka kullanıcının 403", async () => {
  for (const t of [jeton([{ method: "oauth", timestamp: SN0 + 3600 }], { iat: SN0 + 3600 }),
    jeton([{ method: "oauth", timestamp: SN0 - 60 }], { iat: SN0 - 7200 }),
    jeton(undefined, { sub: "b05b00d4-0000-4000-8000-000000000000" })]) {
    const { bag } = kur();
    await red403(await isle(istek("/durum", { jeton: t }), bag));
  }
});

test("amr Google'a bağlı: hesapta Google dışı OAuth kimliği varsa 403", async () => {
  for (const p of ["github", "azure", "sso:okta"]) {
    const u = kullanici();
    u.identities.push({ provider: p, id: "x", identity_data: { sub: "x", email: "yusuf@recla.app" } } as any);
    const { bag, depo } = kur(u);
    await red403(await isle(istek("/durum"), bag));
    assert.ok(depo.denetimSatir.some((s) => s.sonuc === "red:amr_saglayici"));
  }
});

test("kullanici_id zorunlu: kiracı ayarında yoksa ya da uymazsa 403", async () => {
  const k = JSON.parse(KIRACILAR);
  for (const deg of [{ kullanici_id: undefined }, { kullanici_id: "" }, { kullanici_id: "b05b00d4-0000-4000-8000-000000000000" }]) {
    const { bag } = kur(kullanici(), { ...ENV, ORKESTRA_KIRACILAR: JSON.stringify([{ ...k[0], ...deg }]) });
    await red403(await isle(istek("/durum"), bag));
  }
});

test("ön eleme: bozuk/uzun/süresi geçmiş jeton getUser'a gitmez", async () => {
  const { bag, getUserSay } = kur();
  for (const t of ["rastgele-jeton-olmayan-deger", "a".repeat(5000), "eyJ.eyJ.x", jeton(undefined, { exp: SN0 - 1 }),
    jeton(undefined, { role: "anon" }), jeton(undefined, { sub: "u" }), [b64u({ alg: "x" }), "bm90LWpzb24tYXQtYWxs", "imza-sahte-0123"].join(".")]) {
    await red403(await isle(istek("/durum", { jeton: t }), bag));
  }
  assert.equal(getUserSay.n, 0);
});

test("yetkisiz tablo şişirmesi: kaynak başı dakikada 10 satır, fazlası sayaçta; başka kaynak ayrı; dakika dönünce yeniden", async () => {
  const { bag, depo, saat } = kur();
  for (let i = 0; i < 25; i++) await red403(await isle(istek("/durum", { jeton: null, ip: "203.0.113.7" }), bag));
  for (let i = 0; i < 5; i++) await red403(await isle(ajanIstek("/ajan/komutlar", {}, "yanlis-anahtar-0123456789abcdef", "203.0.113.7"), bag));
  let y = depo.denetimSatir.filter((s) => s.kim === "yetkisiz");
  assert.equal(y.length, YETKISIZ_KAYNAK_DAKIKA);
  assert.equal([...depo.sayac.entries()].find(([k]) => !k.startsWith("*"))![1], 30);
  assert.ok(y.every((s) => /^[0-9a-f]{64}$/.test(s.ayrinti.kaynak) && !JSON.stringify(s).includes("203.0.113.7")), "ham IP yazılmaz");
  for (let i = 0; i < 3; i++) await red403(await isle(istek("/durum", { jeton: null, ip: "2001:db8:1:2:aaaa::1" }), bag));
  await red403(await isle(istek("/durum", { jeton: null, ip: "2001:db8:1:2:bbbb::9" }), bag));   // aynı /64
  y = depo.denetimSatir.filter((s) => s.kim === "yetkisiz");
  assert.equal(y.length, YETKISIZ_KAYNAK_DAKIKA + 4);
  saat.t += 60_000;
  await red403(await isle(istek("/durum", { jeton: null, ip: "203.0.113.7" }), bag));
  assert.equal(depo.denetimSatir.filter((s) => s.kim === "yetkisiz").length, YETKISIZ_KAYNAK_DAKIKA + 5);
});

test("yetkisiz: IP döndürse de toplam tavan (dakikada YETKISIZ_GENEL_DAKIKA) aşılmaz", async () => {
  const { bag, depo } = kur();
  for (let i = 0; i < YETKISIZ_GENEL_DAKIKA + 40; i++) {
    await red403(await isle(istek("/durum", { jeton: null, ip: "198.51." + (i >> 8) + "." + (i & 255) }), bag));
  }
  const n = depo.denetimSatir.filter((s) => s.kim === "yetkisiz").length;
  assert.ok(n <= YETKISIZ_GENEL_DAKIKA && n >= YETKISIZ_GENEL_DAKIKA * 0.8, "toplam " + n);
  assert.ok([...depo.sayac.keys()].filter((k) => k.startsWith("*")).length > 8, "toplam sayaç tek satıra yığılmaz (dilimli)");
});

test("kaynakIp: IPv4, IPv6 /64, bozuk", () => {
  const r = (h: Record<string, string>) => kaynakIp(new Request(TABAN, { headers: h }));
  assert.equal(r({ "cf-connecting-ip": "203.0.113.7" }), "203.0.113.7");
  assert.equal(r({ "x-forwarded-for": "2001:0db8:0001:0002:aaaa::1, 10.0.0.1" }), "2001:db8:1:2::/64");
  assert.equal(r({ "x-real-ip": "::1" }), "0:0:0:0::/64");
  assert.equal(r({ "cf-connecting-ip": "<script>" }), "bilinmiyor");
  assert.equal(r({}), "bilinmiyor");
});

test("kiracı ayarı yok ya da bozuk: kapalı başarısız 403", async () => {
  for (const k of ["", "{", "[]", JSON.stringify([{ eposta: "yusuf@recla.app" }])]) {
    const { bag } = kur(kullanici(), { ...ENV, ORKESTRA_KIRACILAR: k });
    await red403(await isle(istek("/durum"), bag));
  }
});

test("yabancı köken 403", async () => {
  const { bag } = kur();
  await red403(await isle(istek("/durum", { koken: "https://yabanci-alan" }), bag));
});

// ── Doğru hesap ─────────────────────────────────────────────────────────────
test("doğru hesap: durum 200, CORS yalnız recla.app", async () => {
  const { bag, depo } = kur();
  const r = await isle(istek("/durum"), bag);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("access-control-allow-origin"), "https://recla.app");
  const j = await r.json();
  assert.equal(j.eposta, "yusuf@recla.app");
  assert.equal(j.anlik, null);
  assert.ok(depo.denetimSatir.some((s) => s.eylem === "durum_oku" && s.sonuc === "izin" && s.owner_id === OWNER));
});

test("doğru hesap: komut 202, tekrar nonce 409", async () => {
  const { bag, depo } = kur();
  const k = komut();
  const r1 = await isle(istek("/komut", { govde: k }), bag);
  assert.equal(r1.status, 202);
  const r2 = await isle(istek("/komut", { govde: k }), bag);
  assert.equal(r2.status, 409);
  assert.equal(depo.komutlar.length, 1);
  assert.ok(depo.denetimSatir.some((s) => s.sonuc === "red:tekrar_nonce"));
});

test("prototip uçları (constructor/__proto__/toString/hasOwnProperty) 403; govdeDogrula reddeder", async () => {
  const { bag, depo } = kur();
  for (const uc of ["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "__defineGetter__"]) {
    await red403(await isle(istek("/komut", { govde: komut(uc, {}) }), bag));
    assert.equal(govdeDogrula(uc, {}), "izinsiz uç");
    assert.equal(izinliUc(uc), false);
  }
  assert.equal(depo.komutlar.length, 0);
  assert.deepEqual([...IZINLI_UCLAR.keys()].sort(), ["baglilar", "devam", "durdur", "igne", "onay", "sohbet", "ust", "yeni", "yorum"]);
});

test("gövdede toString/constructor/__proto__/valueOf alanı 400 (zorunlu alan yerine geçmez)", async () => {
  const { bag, depo } = kur();
  for (const [uc, ham] of [
    ["ust", '{"metin":"x","toString":"y"}'], ["ust", '{"metin":"x","constructor":{}}'], ["ust", '{"metin":"x","__proto__":{"loop":true}}'],
    ["sohbet", '{"__proto__":{"id":"defter:1"}}'], ["igne", '{"id":"defter:1","valueOf":true,"igneli":true}'],
  ] as const) {
    const r = await isle(istek("/komut", { ham: '{"uc":"' + uc + '","nonce":"' + yeniNonce() + '","govde":' + ham + "}" }), bag);
    assert.equal(r.status, 400, ham);
    assert.match((await r.json()).hata, /bilinmeyen alan|eksik alan/);
    assert.ok(govdeDogrula(uc, JSON.parse(ham)), ham);
  }
  assert.ok(govdeDogrula("ust", Object.create({ metin: "miras" })), "miras alan ve düz olmayan nesne sayılmaz");
  assert.equal(depo.komutlar.length, 0);
});

test("üst düzey gövde yalnız uc/govde/nonce; ajan sonuç ve durum gövdeleri de yalnız kendi alanları", async () => {
  const { bag, depo } = kur();
  for (const ek of ['"owner_id":"' + OWNER + '"', '"durum":"tamam"', '"__proto__":{"uc":"ust"}', '"constructor":1', '"toString":"x"']) {
    const g = '{"uc":"ust","govde":{"metin":"x"},"nonce":"' + yeniNonce() + '",' + ek + "}";
    const r = await isle(istek("/komut", { ham: g }), bag);
    assert.equal(r.status, 400, g);
    assert.match((await r.json()).hata, /^bilinmeyen alan/);
  }
  assert.equal(depo.komutlar.length, 0);
  assert.equal((await isle(ajanIstek("/ajan/durum", { anlik: {}, fazla: 1 }), bag)).status, 400);
  assert.equal((await isle(ajanIstek("/ajan/durum", { anlik: [] }), bag)).status, 400);
  assert.equal((await isle(ajanIstek("/ajan/sonuc", { id: "00000000-0000-4000-8000-000000000001", nonce: "nonce-sinama-00000001", durum: "tamam", sonuc: {}, owner_id: OWNER }), bag)).status, 400);
  assert.equal((await isle(ajanIstek("/ajan/sonuc", { id: "00000000-0000-4000-8000-000000000001", nonce: "nonce-sinama-00000001", durum: "toString" }), bag)).status, 400);
});

test("izinsiz uç 403, bilinmeyen alan ve bozuk nonce 400", async () => {
  const { bag, depo } = kur();
  for (const uc of ["kabuk", "../api/yorum", "maliyet", ""]) await red403(await isle(istek("/komut", { govde: komut(uc, {}) }), bag));
  assert.equal((await isle(istek("/komut", { govde: komut("ust", { metin: "x", komut: "rm" }) }), bag)).status, 400);
  assert.equal((await isle(istek("/komut", { govde: komut("durdur", { kademe: "sistem" }) }), bag)).status, 400);
  assert.equal((await isle(istek("/komut", { govde: komut("yorum", { id: "../../etc", metin: "x" }) }), bag)).status, 400);
  assert.equal((await isle(istek("/komut", { govde: komut("ust", { metin: "x" }, "kisa") }), bag)).status, 400);
  assert.equal(depo.komutlar.length, 0);
});

test("hız sınırı: dakikada 30, 31. 429", async () => {
  const { bag, saat } = kur();
  for (let i = 0; i < 30; i++) assert.equal((await isle(istek("/komut", { govde: komut() }), bag)).status, 202);
  assert.equal((await isle(istek("/komut", { govde: komut() }), bag)).status, 429);
  saat.t += 61_000;
  assert.equal((await isle(istek("/komut", { govde: komut() }), bag)).status, 202);
});

test("hız sınırı atomik: 45 eşzamanlı istekten tam 30'u kabul", async () => {
  const { bag, depo } = kur();
  const r = await Promise.all(Array.from({ length: 45 }, () => isle(istek("/komut", { govde: komut("durdur", { kademe: "hepsi" }) }), bag)));
  const kodlar = r.map((x) => x.status);
  assert.equal(kodlar.filter((k) => k === 202).length, DAKIKA_TAVANI);
  assert.equal(kodlar.filter((k) => k === 429).length, 45 - DAKIKA_TAVANI);
  assert.equal(depo.komutlar.length, DAKIKA_TAVANI);
  const k = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
  assert.ok(k.includes('rpc("orkestra_komut_ekle"') && !/komutSayisi/.test(k), "canlı depo tek SQL işlemini çağırmalı");
});

// ── Ajan ────────────────────────────────────────────────────────────────────
const ajanIstek = (yol: string, govde: unknown = {}, anahtar = AJAN, ip?: string) =>
  new Request(TABAN + yol, {
    method: "POST", headers: { authorization: "Bearer " + anahtar, "content-type": "application/json", ...(ip ? { "cf-connecting-ip": ip } : {}) },
    body: JSON.stringify(govde),
  });

test("ajan: yanlış anahtar, kullanıcı jetonu ve anahtarsız 403", async () => {
  const { bag } = kur();
  await red403(await isle(ajanIstek("/ajan/komutlar", {}, AJAN + "x"), bag));
  await red403(await isle(ajanIstek("/ajan/komutlar", {}, jeton()), bag));
  await red403(await isle(new Request(TABAN + "/ajan/komutlar", { method: "POST" }), bag));
  // kısa anahtar ortamda olsa da kabul edilmez
  const k2 = kur(kullanici(), { ...ENV, ORKESTRA_AJAN_ANAHTARI: "kisa" });
  await red403(await isle(ajanIstek("/ajan/komutlar", {}, "kisa"), k2.bag));
});

test("ajan: durum yükler, tarayıcı görür", async () => {
  const { bag } = kur();
  assert.equal((await isle(ajanIstek("/ajan/durum", { anlik: { orkestralar: { orkestralar: [] } } }), bag)).status, 200);
  const j = await (await isle(istek("/durum"), bag)).json();
  assert.deepEqual(j.anlik, { orkestralar: { orkestralar: [] } });
});

test("ajan: komut imzalı gelir, bir kez alınır, sonuç yazılır; imza Python kanonik biçimiyle aynı", async () => {
  const { bag, depo } = kur();
  const k = komut("yorum", { id: "defter:553-ust-yönetici", metin: "Atak → «dur» \"tırnak\"\nsatır", loop: true });
  const r = await (await isle(istek("/komut", { govde: k }), bag)).json();
  const a = await (await isle(ajanIstek("/ajan/komutlar"), bag)).json();
  assert.equal(a.komutlar.length, 1);
  const c = a.komutlar[0];
  assert.equal(c.id, r.id);
  const beklenen = createHmac("sha256", IMZA).update(imzaMetni({ id: c.id, owner_id: OWNER, nonce: c.nonce, uc: c.uc, govde: c.govde, son_ms: c.son_ms })).digest("hex");
  assert.equal(c.imza, beklenen);
  assert.notEqual(c.imza, createHmac("sha256", AJAN).update(imzaMetni({ id: c.id, owner_id: OWNER, nonce: c.nonce, uc: c.uc, govde: c.govde, son_ms: c.son_ms })).digest("hex"),
    "imza ajan anahtarıyla değil, ayrı imza anahtarıyla");
  assert.equal(kanonik(c.govde), '{"id":"defter:553-ust-yönetici","loop":true,"metin":"Atak → «dur» \\"tırnak\\"\\nsatır"}');
  assert.equal((await (await isle(ajanIstek("/ajan/komutlar"), bag)).json()).komutlar.length, 0, "ikinci kez alınmaz");
  assert.equal((await isle(ajanIstek("/ajan/sonuc", { id: c.id, nonce: c.nonce, durum: "tamam", sonuc: { ok: true } }), bag)).status, 200);
  assert.equal((await isle(ajanIstek("/ajan/sonuc", { id: c.id, nonce: c.nonce, durum: "tamam", sonuc: {} }), bag)).status, 409, "sonuç bir kez");
  assert.equal(depo.komutlar[0].durum, "tamam");
});

test("süresi geçmiş komut ajana verilmez, suresi_gecti olur", async () => {
  const { bag, depo, saat } = kur();
  assert.equal((await isle(istek("/komut", { govde: komut("durdur", { kademe: "hepsi" }) }), bag)).status, 202);
  saat.t += 121_000;
  const a = await (await isle(ajanIstek("/ajan/komutlar"), bag)).json();
  assert.equal(a.komutlar.length, 0);
  assert.equal(depo.komutlar[0].durum, "suresi_gecti");
});

test("imza anahtarı ayrı sır: yoksa, kısaysa ya da ajan anahtarıyla aynıysa ajan 403", async () => {
  for (const imza of [undefined, "kisa", AJAN]) {
    const env = { ...ENV, ORKESTRA_IMZA_ANAHTARI: imza as any };
    if (imza === undefined) delete (env as any).ORKESTRA_IMZA_ANAHTARI;
    const { bag } = kur(kullanici(), env);
    await red403(await isle(ajanIstek("/ajan/komutlar"), bag));
  }
});

test("başka kiracının ajanı bu kiracının komutunu almaz", async () => {
  const O2 = "99999999-2222-4333-8444-555555555555";
  const env = {
    ...ENV, ORKESTRA_AJAN_ANAHTARI_ORTAK: "ortak-ajan-anahtari-0123456789abcdef0123",
    ORKESTRA_KIRACILAR: JSON.stringify([...JSON.parse(KIRACILAR),
      { kiraci: "ortak", owner_id: O2, eposta: "a@ortak.com", hd: "ortak.com", sub: "200000000000000000002", kullanici_id: "c05b00d4-0000-4000-8000-000000000000",
        ajan_anahtar_env: "ORKESTRA_AJAN_ANAHTARI_ORTAK", imza_anahtar_env: "ORKESTRA_IMZA_ANAHTARI_ORTAK" }]),
    ORKESTRA_IMZA_ANAHTARI_ORTAK: "ortak-imza-anahtari-0123456789abcdef01234",   // tur 2: kiracılar imza anahtarı paylaşamaz
  };
  const { bag } = kur(kullanici(), env);
  assert.equal((await isle(istek("/komut", { govde: komut() }), bag)).status, 202);
  const a = await (await isle(ajanIstek("/ajan/komutlar", {}, env.ORKESTRA_AJAN_ANAHTARI_ORTAK), bag)).json();
  assert.equal(a.komutlar.length, 0);
});

test("kaynak: kimlik user_metadata'dan okunmaz, pilot/atla dalı yok", () => {
  const k = readFileSync(new URL("./kapi.ts", import.meta.url), "utf8");
  assert.ok(!/user\.user_metadata/.test(k), "user_metadata kimlikte kullanılmamalı");
  assert.ok(!/(pilot|ATLA|SKIP_AUTH|bypass)/i.test(k));
});

// ── /app/recla: CSP ve üçüncü taraf betik (onarım 2) ─────────────────────────
const kok = (p: string) => new URL("../../../" + p, import.meta.url);

test("CSP /app/recla: script-src yalnız 'self', esm.sh yok, unsafe-inline betikte yok", () => {
  const v = JSON.parse(readFileSync(kok("vercel.json"), "utf8"));
  const h = v.headers.find((x: any) => x.source === "/app/recla");
  const csp: string = h.headers.find((x: any) => x.key === "Content-Security-Policy").value;
  const yon = Object.fromEntries(csp.split(";").map((d) => d.trim().split(/\s+/)).map(([k, ...r]) => [k, r]));
  assert.deepEqual(yon["script-src"], ["'self'"]);
  assert.ok(!csp.includes("esm.sh"), "CSP'de esm.sh kalmamalı");
  assert.ok(!yon["connect-src"].some((x: string) => x.includes("esm.sh")));
  assert.deepEqual(yon["object-src"], ["'none'"]);
});

test("/app/recla sayfası: satır içi betik ve olay özniteliği yok, betikler kendi alanından, vendor SRI tutuyor", () => {
  const h = readFileSync(kok("app/recla/index.html"), "utf8");
  const betikler = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(betikler.length >= 3);
  for (const [, oz, ic] of betikler) {
    assert.equal(ic.trim(), "", "satır içi betik olmamalı");
    const src = /\bsrc="([^"]+)"/.exec(oz)?.[1] ?? "";
    assert.match(src, /^\/assets\/[\w./-]+\.js$/, "yalnız kendi alanı: " + src);
  }
  assert.ok(!/\son[a-z]+\s*=/i.test(h), "olay özniteliği (onclick=…) olmamalı");
  assert.ok(!/esm\.sh|cdn\.|unpkg|jsdelivr/i.test(h));
  const vendor = /<script src="(\/assets\/vendor\/supabase-js-2\.117\.1\.min\.js)" integrity="(sha384-[^"]+)"/.exec(h);
  assert.ok(vendor, "vendor betiği SRI ile yüklenmeli");
  const b = readFileSync(kok(vendor![1].slice(1)));
  assert.equal("sha384-" + createHash("sha384").update(b).digest("base64"), vendor![2]);
  const sira = betikler.map(([, oz]) => /\bsrc="([^"]+)"/.exec(oz)![1]);
  assert.deepEqual(sira, ["/assets/vendor/supabase-js-2.117.1.min.js", "/assets/app-recla-oturum.js", "/assets/app-recla-savas.js", "/assets/app-recla-ana.js"]);
});

test("vendor supabase-js: başlıktaki sha256 gövdeyle aynı, eval/new Function/dinamik import yok", () => {
  const t = readFileSync(kok("assets/vendor/supabase-js-2.117.1.min.js"), "utf8");
  const ayrac = "// ---\n";
  const i = t.indexOf(ayrac);
  assert.ok(i > 0);
  const govde = t.slice(i + ayrac.length);
  const beyan = /Gövde sha256[^:]*: ([0-9a-f]{64})/.exec(t.slice(0, i))![1];
  assert.equal(createHash("sha256").update(govde, "utf8").digest("hex"), beyan);
  assert.match(t.slice(0, i), /registry\.npmjs\.org\/@supabase\/supabase-js\/-\/supabase-js-2\.117\.1\.tgz/);
  assert.ok(govde.startsWith("var supabase="));
  assert.ok(!/\beval\(|new Function|\bimport\(/.test(govde));
});

// ── Tur 2 (yeniden denetim SARI) ─────────────────────────────────────────────

test("ORTA-1: /app/recla ayrı oturum: /app'in localStorage anahtarını okumaz, kendi storageKey'i + sessionStorage", () => {
  const h = readFileSync(kok("app/recla/index.html"), "utf8");
  assert.ok(!/app-oturum\.js/.test(h), "/app/recla ortak /app oturum betiğini yüklememeli");
  const o = readFileSync(kok("assets/app-recla-oturum.js"), "utf8");
  const kod = o.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/localStorage/.test(kod), "localStorage'a hiç dokunmamalı");
  assert.ok(!/sb-ksbxeauuxzcwsccfjgpc-auth-token|recla\.kabuk_don|\/app#giris/.test(kod), "/app oturumu ve dönüş işareti yok");
  assert.match(kod, /storageKey: ANAHTAR/);
  assert.match(kod, /var ANAHTAR = 'recla\.orkestra\.oturum\.v1'/);
  assert.match(kod, /window\.sessionStorage/);
  assert.match(kod, /storage: depo/);
  assert.match(kod, /flowType: 'pkce'/);
  assert.match(kod, /redirectTo: location\.origin \+ YOL/);
  assert.match(kod, /var YOL = '\/app\/recla'/);
  assert.match(kod, /prompt: 'select_account', max_age: '0'/);
  assert.match(kod, /signOut\(\{ scope: 'local' \}\)/);
  assert.ok(!/import\(|esm\.sh/.test(kod));
  const a = readFileSync(kok("assets/app-oturum.js"), "utf8");
  assert.ok(!/data-sb|tazeGiris|vendor/.test(a), "app-oturum.js #606 öncesi hâline döndü (öteki /app sayfaları değişmez)");
  const r = readFileSync(kok("assets/app-recla-ana.js"), "utf8");
  assert.match(r, /O\.tazeGiris\(\)/);
  assert.match(r, /taze_okuma:/);
});

test("ORTA-1: sohbet/baglilar 30 dk taze giriş ister; durum 3 sa; durdur/igne istemez", async () => {
  const { bag, depo } = kur();
  const otuzBir = girisJetonu(OKUMA_TAZE_SN + 60);
  for (const k of [komut("sohbet", { id: "defter:1" }), komut("baglilar", { id: "defter:1" })]) {
    const r = await isle(istek("/komut", { jeton: otuzBir, govde: k }), bag);
    assert.equal(r.status, 401, k.uc);
    assert.deepEqual(await r.json(), { yeniden_dogrula: true, neden: "taze_okuma", taze_sn: OKUMA_TAZE_SN });
    assert.equal((await isle(istek("/komut", { jeton: girisJetonu(OKUMA_TAZE_SN - 60), govde: { ...k, nonce: yeniNonce() } }), bag)).status, 202, k.uc);
  }
  assert.equal(depo.komutlar.length, 2);
  assert.equal((await isle(istek("/durum", { jeton: girisJetonu(2 * 3600) }), bag)).status, 200);
  for (const k of [komut("durdur", { kademe: "hepsi" }), komut("igne", { id: "defter:1", igneli: false })]) {
    assert.equal((await isle(istek("/komut", { jeton: girisJetonu(2 * 3600), govde: k }), bag)).status, 202, k.uc);
  }
  const d = await (await isle(istek("/durum"), bag)).json();
  assert.deepEqual(d.okuma_taze_uclar, ["sohbet", "baglilar"]);
  assert.equal(d.okuma_taze_sn, OKUMA_TAZE_SN);
});

test("HAFİF-3: kiracılar arası yinelenen ajan/imza anahtarı → açılış hatası ve ajan 403 (kapalı başarısız)", async () => {
  const OWNER2 = "22222222-2222-4333-8444-555555555555", UID2 = "b05b00d4-0000-4000-8000-000000000000";
  const k2 = (ek: Record<string, string>) => ({ kiraci: "ortak", owner_id: OWNER2, eposta: "a@ortak.example", hd: "ortak.example",
    sub: "100000000000000000002", kullanici_id: UID2, ...ek });
  const AJAN2 = "ikinci-ajan-anahtari-0123456789abcdef0123", IMZA2 = "ikinci-imza-anahtari-0123456789abcdef0123";
  const durumlar: [string, Record<string, string>, boolean][] = [
    ["ayrı anahtarlar", { ORKESTRA_AJAN_ANAHTARI_2: AJAN2, ORKESTRA_IMZA_ANAHTARI_2: IMZA2 }, false],
    ["aynı ajan değeri", { ORKESTRA_AJAN_ANAHTARI_2: AJAN, ORKESTRA_IMZA_ANAHTARI_2: IMZA2 }, true],
    ["aynı imza değeri", { ORKESTRA_AJAN_ANAHTARI_2: AJAN2, ORKESTRA_IMZA_ANAHTARI_2: IMZA }, true],
    ["ajan = öteki kiracının imzası", { ORKESTRA_AJAN_ANAHTARI_2: IMZA, ORKESTRA_IMZA_ANAHTARI_2: IMZA2 }, true],
  ];
  for (const [ad, ek, cakisir] of durumlar) {
    const env = { ...ENV, ...ek, ORKESTRA_KIRACILAR: JSON.stringify([JSON.parse(KIRACILAR)[0],
      k2({ ajan_anahtar_env: "ORKESTRA_AJAN_ANAHTARI_2", imza_anahtar_env: "ORKESTRA_IMZA_ANAHTARI_2" })]) };
    const h = anahtarCakismasi((a) => env[a]);
    assert.equal(!!h, cakisir, ad);
    if (h) for (const v of [AJAN, IMZA, AJAN2, IMZA2]) assert.ok(!h.includes(v), "hata metni değer taşımamalı");
    const { bag } = kur(kullanici(), env);
    const r = await isle(ajanIstek("/ajan/komutlar", {}, AJAN), bag);
    assert.equal(r.status, cakisir ? 403 : 200, ad);
  }
  // aynı değişken adını iki kiracı paylaşırsa (varsayılan ad) da çakışma
  const env = { ...ENV, ORKESTRA_KIRACILAR: JSON.stringify([JSON.parse(KIRACILAR)[0], k2({})]) };
  assert.ok(anahtarCakismasi((a) => env[a]));
  const ix = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
  assert.match(ix, /const cakisma = anahtarCakismasi\(env\);\nif \(cakisma\) throw new Error/);
});

test("ORTA-3: sunucu bağımlılığı npm (esm.sh yok), istemciyle aynı sürüm, deno.json import haritası", () => {
  const ix = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
  const kod = ix.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.ok(!/esm\.sh|https?:\/\/[^"]*\.(?:ts|js)"/.test(kod), "uzak URL'den import olmamalı");
  assert.match(kod, /from "@supabase\/supabase-js";/);
  const dj = JSON.parse(readFileSync(new URL("./deno.json", import.meta.url), "utf8"));
  assert.equal(dj.imports["@supabase/supabase-js"], "npm:@supabase/supabase-js@2.117.1");
  assert.deepEqual(dj.lock, { path: "./deno.lock", frozen: true });
  assert.ok(readFileSync(kok("app/recla/index.html"), "utf8").includes("supabase-js-2.117.1.min.js"), "istemci sürümüyle aynı");
  const kur_ = readFileSync(new URL("./KURULUM.md", import.meta.url), "utf8");
  assert.match(kur_, /deno install --frozen=false/);
});

test("ORTA-3 (tur 3): dagit.sh kilitsiz/uyuşmayan kilitte düşer, kilitliyse cache --frozen sonra deploy; KURULUM yalnız onu anlatır", () => {
  const sh = readFileSync(new URL("./dagit.sh", import.meta.url), "utf8");
  assert.match(sh, /\[ -f deno\.lock \] \|\| hata/);
  assert.match(sh, /deno cache --lock=deno\.lock --frozen index\.ts/);
  assert.match(sh, /supabase functions deploy orkestra-uzak --no-verify-jwt/);
  assert.ok(sh.indexOf("deno cache") < sh.indexOf("supabase functions deploy"), "önce kilit");
  const kur_ = readFileSync(new URL("./KURULUM.md", import.meta.url), "utf8");
  const dagitimlar = kur_.split("\n").filter((l) => /^\s*(?:\d+\.\s*)?`?supabase functions deploy/.test(l));
  assert.deepEqual(dagitimlar, [], "elle deploy komutu satırı olmamalı");
  assert.match(kur_, /\n6\. .*`supabase\/functions\/orkestra-uzak\/dagit\.sh`/);
  assert.match(kur_, /brew install deno/);
  const sira = [/^1\. .*Google/m, /^2\. .*Redirect URLs.*https:\/\/recla\.app\/app\/recla/m, /^3\. .*göç/mi, /^4\. .*Deno.*deno\.lock/m,
    /^5\. .*[Ss]ır/m, /^6\. /m, /^7\. .*Vercel/m, /^8\. .*ajan\.env.*launchd/m];
  let son = -1;
  for (const r of sira) { const i = kur_.search(r); assert.ok(i > son, String(r)); son = i; }
});

test("ORTA-3 (tur 3): panel /app'e bağlanmaz, çıkış sessionStorage'ı boşaltır, window.open yok ya da noopener", () => {
  const h = readFileSync(kok("app/recla/index.html"), "utf8");
  assert.ok(!/href="\/app(?:["\/?#])/.test(h) && !/href="https?:\/\/recla\.app\/app(?:["\/?#])/.test(h), "/app bağlantısı yok");
  const o = readFileSync(kok("assets/app-recla-oturum.js"), "utf8");
  assert.match(o, /window\.sessionStorage\.clear\(\)/);
  for (const f of ["assets/app-recla-ana.js", "assets/app-recla-savas.js", "assets/app-recla-oturum.js"]) {
    for (const m of readFileSync(kok(f), "utf8").matchAll(/window\.open\([^)]*\)/g)) assert.match(m[0], /noopener/, f);
  }
});

test("HAFİF-1/2: göç: sayaç dakika kovası, temizleme işlevi, dilimli toplam ('*' tek satır yok)", () => {
  const g = readFileSync(kok("supabase/migrations/0117_orkestra_uzak.sql"), "utf8");
  assert.match(g, /create or replace function orkestra_yetkisiz_sayac_temizle\(/);
  assert.match(g, /check \(dakika = date_trunc\('minute', dakika\)\)/);
  assert.match(g, /v_dilim  text := '\*' \|\| substr\(p_kaynak, 1, 1\)/);
  assert.ok(!/values \('\*', v_dakika/.test(g), "tek '*' satırı kalmamalı");
  assert.match(g, /has_function_privilege\(r, 'orkestra_yetkisiz_sayac_temizle\(timestamptz, interval\)', 'execute'\)/);
});

// ── #839 onay ucu: 5 dk, tek kullanım, HMAC imzalı jeton ─────────────────────
const KART_ID = "kart:G9-onay#1";
async function onayAl(bag: Bag) {
  const r = await isle(istek("/onay", { govde: { kart: KART_ID, eylem: "durdur hepsi" } }), bag);
  assert.equal(r.status, 201);
  return (await r.json()).jeton as string;
}
const onayKomut = (jeton: string, kart = KART_ID, eylem = "durdur hepsi") => ({ govde: komut("onay", { kart, eylem, jeton }) });

test("#839: geçerli onay jetonu bir kez geçer, ajana imzalı gider; ikinci kullanım reddedildi", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  assert.equal(depo.onaylar.length, 1);
  assert.ok(!JSON.stringify(depo.onaylar).includes(j), "jetonun kendisi saklanmaz, yalnız özeti");
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 202);
  assert.equal(depo.onaylar[0].durum, "kullanildi");
  const a = await (await isle(ajanIstek("/ajan/komutlar"), bag)).json();
  assert.equal(a.komutlar.length, 1);
  assert.equal(a.komutlar[0].uc, "onay");
  const r2 = await isle(istek("/komut", onayKomut(j)), bag);
  assert.equal(r2.status, 409);
  assert.deepEqual(await r2.json(), { hata: "onay geçmedi", durum: "reddedildi", neden: "tekrar" });
  assert.equal(depo.komutlar.length, 1);
  assert.deepEqual(depo.denetimSatir.filter((d) => d.eylem === "onay_tuket").map((d) => d.sonuc), ["izin", "red:reddedildi"]);
});

test("#839: 300 sn sonra aynı jeton suresi_gecti", async () => {
  const { bag, depo, saat } = kur();
  const j = await onayAl(bag);
  saat.t += 300_000;
  const r = await isle(istek("/komut", onayKomut(j)), bag);
  assert.equal(r.status, 409);
  assert.equal((await r.json()).durum, "suresi_gecti");
  assert.equal(depo.komutlar.length, 0);
  assert.equal(depo.onaylar[0].son_gecerlilik, new Date(SIMDI0 + 300_000).toISOString());
});

test("#839: süresi dolan ve hiç tüketilmeyen jeton bekliyor'da kalmaz", async () => {
  const { bag, depo, saat } = kur();
  const j1 = await onayAl(bag);                    // hiç gönderilmeyecek
  const j2 = await onayAl(bag);                    // süresi dolunca gönderilecek
  saat.t += 300_000;
  const r = await isle(istek("/komut", onayKomut(j2)), bag);
  assert.equal(r.status, 409);
  assert.deepEqual(depo.onaylar.map((o) => o.durum), ["suresi_gecti", "suresi_gecti"]);
  void j1;
});

test("#839: yeni onay üretilirken eskimiş bekleyenler süpürülür, tazeler dokunulmaz", async () => {
  const { bag, depo, saat } = kur();
  await onayAl(bag);
  saat.t += 300_000;
  await onayAl(bag);
  assert.deepEqual(depo.onaylar.map((o) => o.durum), ["suresi_gecti", "bekliyor"]);
});

test("#839: yanlış imza, başka kart ve yanlış owner_id reddedildi", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  const bozuk = j.slice(0, -1) + (j.endsWith("0") ? "1" : "0");
  for (const [jt, kart] of [[bozuk, KART_ID], [j, "kart:baska"]]) {
    const r = await isle(istek("/komut", onayKomut(jt, kart)), bag);
    assert.equal(r.status, 409);
    assert.deepEqual(await r.json(), { hata: "onay geçmedi", durum: "reddedildi", neden: "imza" });
  }
  // aynı depo, başka kiracı (owner_id) adına sunulan jeton: imza owner_id'yi taşır
  const O2 = "99999999-2222-4333-8444-555555555555";
  const env2: Record<string, string> = { ...ENV, ORKESTRA_KIRACILAR: KIRACILAR.replace(OWNER, O2) };
  const r = await isle(istek("/komut", onayKomut(j)), { ...bag, env: (a) => env2[a] });
  assert.equal((await r.json()).neden, "imza");
  assert.equal(await onayJetonDogrula(IMZA, j, O2, KART_ID, "durdur hepsi", SIMDI0).then((x) => x?.durum), "reddedildi");
  assert.equal(await onayJetonDogrula(IMZA, j, OWNER, KART_ID, "durdur hepsi", SIMDI0), null);
  assert.equal(await onayJetonDogrula(AJAN, j, OWNER, KART_ID, "durdur hepsi", SIMDI0).then((x) => x?.neden), "imza", "başka anahtar");
  const u = await onayJetonUret(IMZA, OWNER, KART_ID, "x", SIMDI0);
  assert.equal(await onayJetonDogrula(IMZA, u.jeton, OWNER, KART_ID, "x", u.son_ms).then((x) => x?.durum), "suresi_gecti");
  assert.equal(depo.komutlar.length, 0);
  assert.equal(depo.onaylar[0].durum, "bekliyor", "reddedilen deneme jetonu yakmaz");
});

test("#839: komut kuyruğa giremezse (hız) jeton yanmaz, aynı jeton sonra geçer", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  const asil = depo.komutEkleSinirli;
  depo.komutEkleSinirli = async () => ({ ok: false, neden: "hiz", sayi: DAKIKA_TAVANI });
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 429);
  assert.equal(depo.onaylar[0].durum, "bekliyor");
  depo.komutEkleSinirli = asil;
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 202);
  assert.equal(depo.onaylar[0].durum, "kullanildi");
});

test("#839: yazilamadi (sonuç bilinmiyor) jetonu geri bırakmaz; ikinci deneme reddedildi", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  const asil = depo.komutEkleSinirli;
  depo.komutEkleSinirli = async () => ({ ok: false, neden: "yazilamadi" });
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 500);
  assert.equal(depo.onaylar[0].durum, "kullanildi");
  depo.komutEkleSinirli = asil;
  const r = await isle(istek("/komut", onayKomut(j)), bag);
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { hata: "onay geçmedi", durum: "reddedildi", neden: "tekrar" });
  assert.equal(depo.komutlar.length, 0);
});

test("#839: kuyruğa jeton düz metin yazılmaz; gövde { kart, eylem, ozet }", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 202);
  assert.deepEqual(depo.komutlar[0].govde, { kart: KART_ID, eylem: "durdur hepsi", ozet: depo.onaylar[0].ozet });
  assert.ok(!JSON.stringify(depo.komutlar).includes(j));
  assert.equal((await (await isle(ajanIstek("/ajan/komutlar"), bag)).json()).komutlar.length, 1, "ajan şeması özetli gövdeyi geçirir");
});

test("#839: aynı kartta başka eylemle tüketme reddedildi (imza)", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  const r = await isle(istek("/komut", onayKomut(j, KART_ID, "devam hepsi")), bag);
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { hata: "onay geçmedi", durum: "reddedildi", neden: "imza" });
  assert.equal(depo.onaylar[0].durum, "bekliyor");
});

test("#839: göç 0122 komut uç listesine onay ekler, 300 sn sınırı ve tek kullanım, 0117 sabit", () => {
  const g = readFileSync(kok("supabase/migrations/0122_orkestra_onay.sql"), "utf8");
  assert.match(g, /'baglilar','onay'\)\)/);
  assert.match(g, /son_gecerlilik <= olusturuldu \+ interval '300 seconds'/);
  assert.match(g, /ozet            text not null unique/);
  assert.match(g, /check \(\(durum = 'kullanildi'\) = \(kullanildi is not null\)\)/);
  assert.match(readFileSync(kok("supabase/migrations/0117_orkestra_uzak.sql"), "utf8"), /interval '120 seconds'/);
});

test("G9 izleyen: POST /onay dakikada en çok ONAY_DAKIKA_TAVANI jeton, fazlası 429 ve denetim satırı", async () => {
  const { bag, depo } = kur();
  for (let i = 0; i < ONAY_DAKIKA_TAVANI; i++) await onayAl(bag);
  const r = await isle(istek("/onay", { govde: { kart: KART_ID, eylem: "durdur hepsi" } }), bag);
  assert.equal(r.status, 429);
  assert.equal(depo.onaylar.length, ONAY_DAKIKA_TAVANI);
  assert.ok(depo.denetimSatir.some((x) => x.eylem === "onay_uret" && x.sonuc === "red:hiz"));
});

test("G9 izleyen: denetim satırı yazılamazsa POST /onay 503 ve jeton üretilmez", async () => {
  const { bag, depo } = kur();
  const asil = depo.denetim;
  depo.denetim = async () => { throw new Error("yazılamadı"); };
  assert.equal((await isle(istek("/onay", { govde: { kart: KART_ID, eylem: "durdur hepsi" } }), bag)).status, 503);
  assert.equal(depo.onaylar.length, 0);
  depo.denetim = asil;
});

test("G9 izleyen: kuyruk 'tekrar' (nonce) derse jeton geri bırakılır, 409", async () => {
  const { bag, depo } = kur();
  const j = await onayAl(bag);
  const asil = depo.komutEkleSinirli;
  depo.komutEkleSinirli = async () => ({ ok: false, neden: "tekrar" });
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 409);
  assert.equal(depo.onaylar[0].durum, "bekliyor");
  depo.komutEkleSinirli = asil;
  assert.equal((await isle(istek("/komut", onayKomut(j)), bag)).status, 202);
});

test("G9 izleyen: süresi geçmiş onayda denetim satırı süpürmeden önce yazılır", async () => {
  const { bag, depo, saat } = kur();
  const j = await onayAl(bag);
  const sira: string[] = [];
  const d0 = depo.denetim, s0 = depo.onaySupur;
  depo.denetim = async (x) => { sira.push("denetim:" + x.eylem); return d0(x); };
  depo.onaySupur = async (o, s) => { sira.push("supur"); return s0(o, s); };
  saat.t += 301_000;
  const r = await isle(istek("/komut", onayKomut(j)), bag);
  assert.equal(r.status, 409);
  const i = sira.indexOf("denetim:onay_tuket"), k = sira.lastIndexOf("supur");
  assert.ok(i >= 0 && k > i, sira.join(","));
});

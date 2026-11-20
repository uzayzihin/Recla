// orkestra-uzak kapı sınaması (recla-bilinc#606). Koşu (ağ yok, DB yok, sır değeri yok):
//   node --test supabase/functions/orkestra-uzak/kapi.test.ts
// Node 24 tür silmeyi kendisi yapar; kapi.ts Deno'ya özgü import taşımaz (Deno'da da aynı dosya koşar).
// Sahte getUser ve bellek içi depo ile: girişsiz, başka e-posta, doğru e-posta ama hd/sub yanlış, email_verified false,
// Google dışı giriş, eski oturum, tekrar nonce, süresi geçmiş komut, izinsiz uç, hız sınırı → hepsi red; doğru hesap → 200.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { type Bag, type Depo, imzaMetni, isle, kanonik, type KomutSatiri } from "./kapi.ts";

// Sınamada kullanılan sahte değerler; canlı sırlarla ilgisi yok.
const OWNER = "11111111-2222-4333-8444-555555555555";
const SUB = "100000000000000000001";
const AJAN = "sinama-ajan-anahtari-0123456789abcdef0123";
const SIMDI0 = Date.parse("2026-11-20T21:00:00Z");
const KIRACILAR = JSON.stringify([{ kiraci: "recla", owner_id: OWNER, eposta: "yusuf@recla.app", hd: "recla.app", sub: SUB }]);
const ENV: Record<string, string> = { ORKESTRA_KIRACILAR: KIRACILAR, ORKESTRA_IZINLI_SUB: SUB, ORKESTRA_AJAN_ANAHTARI: AJAN };

function b64u(o: unknown) {
  return Buffer.from(JSON.stringify(o)).toString("base64url");
}
function jeton(amr: unknown[] = [{ method: "oauth", timestamp: Math.floor(SIMDI0 / 1000) - 600 }]) {
  return [b64u({ alg: "HS256" }), b64u({ sub: "u", amr }), "imza-sahte"].join(".");
}

function kullanici(deg: any = {}, gdeg: any = {}) {
  const email = deg.email ?? "yusuf@recla.app";
  return {
    id: "a05b00d4-0000-4000-8000-000000000000", email, email_confirmed_at: "2026-11-01T00:00:00Z",
    user_metadata: { custom_claims: { hd: "recla.app" } },
    identities: [{ provider: "google", id: SUB, identity_data: { sub: SUB, email, email_verified: true, custom_claims: { hd: "recla.app" }, ...gdeg } }],
    ...deg,
  };
}

function bellekDepo() {
  const komutlar: KomutSatiri[] = [];
  const denetim: any[] = [];
  let durum: any = null;
  let n = 0;
  const d: Depo & { komutlar: KomutSatiri[]; denetimSatir: any[] } = {
    komutlar, denetimSatir: denetim,
    async durumOku() { return durum; },
    async durumYaz(_o, anlik, s) { durum = { anlik, guncellendi: s }; },
    async komutSayisi(o, since) { return komutlar.filter((k) => k.owner_id === o && k.olusturuldu >= since).length; },
    async komutEkle(k) {
      if (komutlar.some((x) => x.nonce === k.nonce)) return { ok: false, tekrar: true };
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
  };
  return d;
}

function kur(user: any = kullanici(), env: Record<string, string> = ENV) {
  const depo = bellekDepo();
  const saat = { t: SIMDI0 };
  const bag: Bag = {
    env: (a) => env[a],
    getUser: async (t) => (t.startsWith("eyJ") || t.includes(".") ? { user, error: null } : { user: null, error: new Error("x") }),
    depo,
    simdi: () => saat.t,
  };
  return { bag, depo, saat };
}

const TABAN = "https://ornek.supabase.co/functions/v1/orkestra-uzak";
function istek(yol: string, o: { yontem?: string; jeton?: string | null; govde?: unknown; koken?: string } = {}) {
  const h: Record<string, string> = { "content-type": "application/json", origin: o.koken ?? "https://recla.app" };
  if (o.jeton !== null) h.authorization = "Bearer " + (o.jeton ?? jeton());
  return new Request(TABAN + yol, { method: o.yontem ?? (o.govde ? "POST" : "GET"), headers: h, body: o.govde ? JSON.stringify(o.govde) : undefined });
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

test("Google dışı giriş (parola/sihirli bağlantı amr) ve eski oturum 403", async () => {
  const t = Math.floor(SIMDI0 / 1000) - 60;
  for (const amr of [[{ method: "password", timestamp: t }], [{ method: "otp", timestamp: t }], [], [{ method: "oauth", timestamp: t - 13 * 3600 }]]) {
    const { bag } = kur();
    await red403(await isle(istek("/durum", { jeton: jeton(amr) }), bag));
  }
});

test("kiracı ayarı yok ya da bozuk: kapalı başarısız 403", async () => {
  for (const k of ["", "{", "[]", JSON.stringify([{ eposta: "yusuf@recla.app" }])]) {
    const { bag } = kur(kullanici(), { ...ENV, ORKESTRA_KIRACILAR: k });
    await red403(await isle(istek("/durum"), bag));
  }
});

test("yabancı köken 403", async () => {
  const { bag } = kur();
  await red403(await isle(istek("/durum", { koken: "https://evil.example" }), bag));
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

// ── Ajan ────────────────────────────────────────────────────────────────────
const ajanIstek = (yol: string, govde: unknown = {}, anahtar = AJAN) =>
  new Request(TABAN + yol, { method: "POST", headers: { authorization: "Bearer " + anahtar, "content-type": "application/json" }, body: JSON.stringify(govde) });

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
  const beklenen = createHmac("sha256", AJAN).update(imzaMetni({ id: c.id, owner_id: OWNER, nonce: c.nonce, uc: c.uc, govde: c.govde, son_ms: c.son_ms })).digest("hex");
  assert.equal(c.imza, beklenen);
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

test("başka kiracının ajanı bu kiracının komutunu almaz", async () => {
  const O2 = "99999999-2222-4333-8444-555555555555";
  const env = {
    ...ENV, ORKESTRA_AJAN_ANAHTARI_ORTAK: "ortak-ajan-anahtari-0123456789abcdef0123",
    ORKESTRA_KIRACILAR: JSON.stringify([...JSON.parse(KIRACILAR),
      { kiraci: "ortak", owner_id: O2, eposta: "a@ortak.com", hd: "ortak.com", sub: "200000000000000000002", ajan_anahtar_env: "ORKESTRA_AJAN_ANAHTARI_ORTAK" }]),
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

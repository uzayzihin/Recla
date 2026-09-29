// /inbound sır kapısı kilit testi. Koşu (ağ yok, DB yok, sır değeri yok):
//   node --test supabase/functions/claude-proxy/inbound-kapi.test.ts
// Node 24 tür silmeyi kendisi yapar. Üç katman:
//  1) kapı birimi: env yok 503 · başlık yok/yanlış 401 · doğru başlık geçer
//  2) gerçek kod: index.ts'ten handleInbound'un kapı bölümü alınır, sahte
//     Request ile koşturulur; DB istemcisine ulaşılırsa istek KABUL sayılır
//  3) kapsam: "pilot mode" (env yoksa herkesi kabul et) dalı kaynakta yok
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const INDEX = new URL("./index.ts", import.meta.url);
const kaynak = readFileSync(INDEX, "utf8");

// Sınamada kullanılan sahte değer; canlı sırla ilgisi yok.
const SAHTE_SIR = "sinama-degeri-0123456789abcdef";
const envDen = (o: Record<string, string | undefined>) => (ad: string) => o[ad];

async function kapiModulu() {
  return await import("./inbound-kapi.ts");
}

test("kapı birimi: env yoksa 503 (kapalı başarısız), istek geçmez", async () => {
  const { inboundSirKontrol } = await kapiModulu();
  for (const baslik of [null, "", SAHTE_SIR]) {
    const s = inboundSirKontrol(baslik, envDen({}));
    assert.equal(s.ok, false, `başlık=${baslik}`);
    assert.equal((s as any).durum, 503);
  }
  // Boş env de "yok" sayılır
  assert.equal(inboundSirKontrol(SAHTE_SIR, envDen({ RECLA_WEBHOOK_SECRET: "" })).ok, false);
});

test("kapı birimi: başlık yok / yanlış / ön-ek / fazlası → 401", async () => {
  const { inboundSirKontrol } = await kapiModulu();
  const env = envDen({ RECLA_WEBHOOK_SECRET: SAHTE_SIR });
  for (const baslik of [null, "", "yanlis", SAHTE_SIR.slice(0, -1), SAHTE_SIR + "x", " " + SAHTE_SIR]) {
    const s = inboundSirKontrol(baslik, env);
    assert.equal(s.ok, false, `başlık=${JSON.stringify(baslik)}`);
    assert.equal((s as any).durum, 401);
  }
});

test("kapı birimi: doğru başlık geçer", async () => {
  const { inboundSirKontrol } = await kapiModulu();
  assert.deepEqual(inboundSirKontrol(SAHTE_SIR, envDen({ RECLA_WEBHOOK_SECRET: SAHTE_SIR })), { ok: true });
});

test("kapı birimi: yanıt metni sır değerini içermez", async () => {
  const { inboundSirKontrol } = await kapiModulu();
  for (const env of [{}, { RECLA_WEBHOOK_SECRET: SAHTE_SIR }]) {
    const s = inboundSirKontrol("yanlis", envDen(env)) as any;
    assert.ok(!String(s.mesaj).includes(SAHTE_SIR));
  }
});

// ── 2) Gerçek kod: handleInbound'un kapı bölümü ──────────────────────────
// index.ts'ten fonksiyon başı ile DB istemcisi kurulumu arası alınır.
// Oraya ulaşan istek kapıyı geçmiş (KABUL) demektir.
function handleInboundKapisi(ortam: Record<string, string | undefined>) {
  const bas = kaynak.indexOf("async function handleInbound(");
  assert.ok(bas >= 0, "handleInbound bulunamadı");
  // 30 Eyl (E3 AKTÖR): DB istemcisi artık yoneticiIstemci ile kurulur (göç 0090 §0c bildirimi); işaret o satır.
  const sonIsaret = "const admin = yoneticiIstemci(`inbound/${channelKind}`, \"engine\");";
  const son = kaynak.indexOf(sonIsaret, bas);
  assert.ok(son > bas, "handleInbound içinde DB istemcisi satırı bulunamadı");
  const govde = kaynak.slice(bas, son) + 'return "KABUL";\n}\n';
  const js = stripTypeScriptTypes(govde) + "return handleInbound;";
  const err = (mesaj: string, durum = 400) => ({ durum, mesaj });
  const Deno = { env: { get: (ad: string) => ortam[ad] } };
  return async (sir?: string) => {
    // Modül yoksa (düzeltme öncesi) eski kod kapısız koşar: kırmızı böyle görünür.
    // Canlıda kapı Deno.env okur; burada aynı sahte ortam elle verilir.
    const m = await kapiModulu().catch(() => null);
    const kontrol = m ? (b: string | null) => m.inboundSirKontrol(b, (ad) => ortam[ad]) : undefined;
    const fn = new Function("err", "Deno", "inboundSirKontrol", "INBOUND_SIR_BASLIK", js)(
      err, Deno, kontrol, m?.INBOUND_SIR_BASLIK,
    );
    const basliklar: Record<string, string> = { "content-type": "application/json" };
    if (sir !== undefined) basliklar["x-recla-webhook-secret"] = sir;
    const req = new Request("http://yerel.invalid/claude-proxy/inbound/manual", {
      method: "POST",
      headers: basliklar,
      body: "{}",
    });
    return await fn(req, "manual", {});
  };
}

test("gerçek kod: env yokken imzasız sahte istek KABUL EDİLMEZ (pilot mode kapalı)", async () => {
  const kos = handleInboundKapisi({});
  const sonuc = await kos();
  assert.notEqual(sonuc, "KABUL", "env yokken imzasız istek DB'ye ulaştı");
  assert.equal((sonuc as any).durum, 503);
});

test("gerçek kod: env varken başlıksız ve yanlış başlıklı istek 401", async () => {
  const kos = handleInboundKapisi({ RECLA_WEBHOOK_SECRET: SAHTE_SIR });
  assert.equal(((await kos()) as any).durum, 401);
  assert.equal(((await kos("yanlis")) as any).durum, 401);
});

test("gerçek kod: env varken doğru başlıklı istek geçer", async () => {
  const kos = handleInboundKapisi({ RECLA_WEBHOOK_SECRET: SAHTE_SIR });
  assert.equal(await kos(SAHTE_SIR), "KABUL");
});

// ── 3) Kapsam ────────────────────────────────────────────────────────────
test("kapsam: kaynakta 'env yoksa herkesi kabul et' dalı yok", () => {
  assert.ok(!/accept any \(pilot mode\)/.test(kaynak), "pilot mode yorumu/dalı duruyor");
  assert.ok(!/if \(expected && provided !== expected\)/.test(kaynak), "eski açık kapı koşulu duruyor");
});

test("kapsam: handleInbound kapıyı çağırıyor ve sır değeri kaynakta yazılı değil", () => {
  const bas = kaynak.indexOf("async function handleInbound(");
  const govde = kaynak.slice(bas, bas + 3000);
  assert.ok(govde.includes("inboundSirKontrol("), "handleInbound kapıyı çağırmıyor");
  assert.ok(!/RECLA_WEBHOOK_SECRET\s*[:=]\s*["'][^"']+["']/.test(kaynak), "sır değeri koda gömülmüş");
});

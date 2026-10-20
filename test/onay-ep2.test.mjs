// =============================================================================
// §EP · 2 — lead ekranı önizleme akışı (Y11) uçtan uca + otomatik yanıt taslakları
//   node --test test/onay-ep2.test.mjs
//
// Y11: lead ekranındaki "Gönder" düğmesinin GERÇEK kodu (arşiv: _arsiv/app-20261019/uygulama/index.html) sahte DOM ile, GERÇEK sunucu
// ucuna (/owner/manual-send, index.ts) bağlanarak koşar: önizleme (onizleme: true) → tam metin → onay penceresi →
// dokunuş → mühür → 1 gönderim. Kırmızı: önizlemesiz dokunuş · pencerede vazgeç · önizleme başarısız → 0.
// Otomatik yanıt (gelen mesaj · Gmail yoklaması) taslakları §EP biçiminde: önekli konu + gövde + yasal ek.
// Düzenek: test/_onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  INDEX, OK, U, UYUM, LEAD, retAnahtari, blokCikar, derle, sahteGmail, tazeVt, onayVer, dagiticilar, elleGonderim,
} from "./_onay-duzenek.mjs";

// KİKS §EQ (#220): /app/uygulama yayından arşive taşındı (308 → /app); yeni kabukta elle gönderim yok (gönderim yalnız onay
// ekranındaki dokunuş, #222). Y11 arşivdeki eski istemciyle sunucu §EK/§EP kapısının uçtan uca eşliğini sınamaya devam eder.
const APP = readFileSync(new URL("../_arsiv/app-20261019/uygulama/index.html", import.meta.url), "utf8");
const DUGME = "body.querySelector('[data-manual-send]')?.addEventListener('click', async (e) => {";
const GOVDE = "Merhaba, yarın 10:00'da arayabilir miyim?";
const TAM = U.onayaHazirEposta(`${LEAD.business_name} — mesaj`, GOVDE, UYUM);

// Gerçek düğme işleyicisi + rcMetinMuhru; fetch → gerçek manual-send işleyicisi (sahte VT / sahte Gmail).
function leadEkrani(vt, gmail, { onay = () => true, sunucu, app = APP } = {}) {
  const tanim = app.match(/const rcMetinMuhru = (async \(metin\) => [^\n]+);\n/);
  assert.ok(tanim, "rcMetinMuhru yok");
  const isleyici = blokCikar(app, DUGME).govde;
  const kayit = { istekler: [], pencere: [], toast: [] };
  const uc = sunucu ?? elleGonderim(vt, gmail);
  const fetch = async (url, opt) => {
    const govde = JSON.parse(opt.body);
    kayit.istekler.push(govde);
    const r = await uc(opt.headers.Authorization, govde);
    const ok = r.durum === 200;
    return { ok, status: r.durum, json: async () => (ok ? r.govde : { error: r.hata }) };
  };
  const ta = { value: GOVDE };
  const kanal = { value: "email" };
  const dugme = { disabled: false, textContent: "📤 Gönder" };
  const body = { querySelector: (q) => (q === "[data-manual-content]" ? ta : q === "[data-manual-channel]" ? kanal : null) };
  const calistir = new Function("body", "lead", "sb", "localStorage", "fetch", "confirm", "rcToast", "crypto", "TextEncoder", "setTimeout",
    `const rcMetinMuhru = ${tanim[1]};\nreturn async (e) => {${isleyici}};`)(
    body, { id: "L1", business_name: LEAD.business_name },
    { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } },
    { getItem: (k) => (k === "recla.supabase_url" ? "https://ornek.invalid" : "anon") },
    fetch, (m) => { kayit.pencere.push(m); return onay(m); }, (m) => kayit.toast.push(m), globalThis.crypto, TextEncoder, () => 0);
  return { dokun: () => calistir({ currentTarget: dugme }), kayit, ta, kanal };
}

test("Y11 YEŞİL · önizleme → tam metin onay penceresinde → dokunuş → 1 gönderim + onay kaydı", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const ekran = leadEkrani(vt, gmail);
  await ekran.dokun();
  const [on, gonder] = ekran.kayit.istekler;
  assert.equal(on.onizleme, true, "önce önizleme istenmedi");
  assert.equal(on.content, GOVDE);
  assert.equal(ekran.kayit.pencere.length, 1);
  assert.ok(ekran.kayit.pencere[0].includes(TAM), "onay penceresi tam metni (imza + ret yer tutucusu) göstermiyor");
  assert.ok(ekran.kayit.pencere[0].includes(U.RET_YER_TUTUCU) && ekran.kayit.pencere[0].includes(UYUM.legal_name));
  assert.equal(gonder.eylem, "gonder");
  assert.equal(gonder.content, GOVDE, "istemci tam metni dayatıyor");
  assert.equal(gonder.muhur, await OK.metinMuhru(TAM), "mühür pencerede gösterilen metnin değil");
  assert.equal(gmail.gmail(), 1);
  assert.equal(vt.tablolar.approvals.length, 1);
  assert.equal(vt.tablolar.messages[0].content, TAM);
  assert.match(ekran.kayit.toast.at(-1), /gönderildi/);
});

test("Y11 KIRMIZI · önizlemesiz dokunuş (pencere görülmeden yazılan gövdenin mührü) → 0", async () => {
  // Önizleme adımı atlanmış istemci: gösterdiği metin yazılan gövdeden ibaret.
  const onizlemesiz = APP.replace("if (channel === 'email') {\n          const on = await fetch(", "if (false) {\n          const on = await fetch(");
  assert.notEqual(onizlemesiz, APP);
  const gmail = sahteGmail();
  const vt = tazeVt();
  const ekran = leadEkrani(vt, gmail, { app: onizlemesiz });
  await ekran.dokun();
  assert.equal(ekran.kayit.istekler.length, 1);
  assert.equal(ekran.kayit.istekler[0].onizleme, undefined, "önizleme yine istendi (kırmızı örnek kurulamadı)");
  assert.equal(ekran.kayit.istekler[0].muhur, await OK.metinMuhru(GOVDE));
  assert.ok(!ekran.kayit.pencere[0].includes(U.RET_YER_TUTUCU), "pencere yasal eki göstermemeli (önizlemesiz)");
  assert.equal(gmail.giden.length, 0, "önizlemesiz dokunuş gönderdi");
  assert.equal(vt.kayit.yazim.length, 0);
  assert.match(ekran.kayit.toast.at(-1), /Gönderilemedi: .*muhur_uyusmuyor/);
});

test("Y11 KIRMIZI · onay penceresinde vazgeç → gönderim isteği 0", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const ekran = leadEkrani(vt, gmail, { onay: () => false });
  await ekran.dokun();
  assert.equal(ekran.kayit.istekler.length, 1, "vazgeçince de gönderim isteği gitti");
  assert.equal(ekran.kayit.istekler[0].onizleme, true);
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.kayit.yazim.length, 0);
});

test("Y11 KIRMIZI · önizleme başarısız (yasal kimlik yok) → pencere 0, gönderim 0", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  // Uyum kaydı olmayan işletme: aynı uç, uyumKaydiniAl → null.
  const g = blokCikar(INDEX, 'if (path === "owner" && segments[1] === "manual-send") {').govde;
  const uc = derle(`return async function (authHeader: any, body: any) {\n${g}\n}`, {
    createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: "U1" } }, error: null }) }, rpc: async () => ({ data: "onaylandi", error: null }) }),
    SUPABASE_URL: "x", SERVICE_KEY: "x", yoneticiIstemci: () => vt.admin,
    json: (o) => ({ durum: 200, govde: o }), err: (m, c = 400) => ({ durum: c, hata: m }),
    dispatchEmailBatch: async () => { throw new Error("gönderildi"); }, dispatchInstagramBatch: null, dispatchBatchById: null,
    onayAlani: () => ({}), elleGonderimKapisi: OK.elleGonderimKapisi, metinMuhru: OK.metinMuhru,
    uyumKaydiniAl: async () => null, onayaHazirEposta: U.onayaHazirEposta,
  });
  const ekran = leadEkrani(vt, gmail, { sunucu: uc });
  await ekran.dokun();
  assert.equal(ekran.kayit.pencere.length, 0, "önizleme başarısızken onay penceresi açıldı");
  assert.equal(ekran.kayit.istekler.length, 1);
  assert.match(ekran.kayit.toast.at(-1), /Gönderilemedi/);
  assert.equal(gmail.giden.length, 0);
});

// ── Otomatik yanıt taslakları (gelen mesaj · Gmail yoklaması) ──
const yanitMetni = derle(`${blokCikar(INDEX, "async function otomatikYanitMetni(").tam}\nreturn otomatikYanitMetni;`, {
  onayaHazirEposta: U.onayaHazirEposta, uyumKaydiniAl: async (_a, id) => (id === "O1" ? { ...UYUM } : null),
});

test("otomatik yanıt · e-posta: önekli konu + gövde + yasal ek (ret yer tutucusu); kimliksiz → taslak yok; öteki kanal gövde", async () => {
  const govde = "Teşekkürler, perşembe uygun.";
  const e = await yanitMetni(null, "O1", "email", LEAD.business_name, govde);
  assert.equal(e, U.onayaHazirEposta(`${LEAD.business_name} — yanıt`, govde, UYUM));
  assert.ok(e.includes(U.RET_YER_TUTUCU) && !e.includes("tok-"));
  assert.equal(await yanitMetni(null, "O-KIMLIKSIZ", "email", "X", govde), null);
  assert.equal(await yanitMetni(null, "O1", "whatsapp", "X", govde), govde);
  assert.equal((await yanitMetni(null, "O1", "email", "X", "a".repeat(9000))).split("\n\n")[1].length, 3000, "gövde kırpılmadı");
});

test("otomatik yanıt · iki yol da (gelen mesaj · Gmail yoklaması) taslağı §EP metniyle ve parti açılmadan önce kurar", () => {
  const yollar = [
    ["gelen mesaj", blokCikar(INDEX, "async function handleInbound(").govde, "channelType"],
    ["Gmail yoklaması", blokCikar(INDEX, 'if (path === "scheduled" && segments[1] === "gmail-poll") {').govde, '"email"'],
  ];
  for (const [ad, g, kanal] of yollar) {
    const kur = g.indexOf(`await otomatikYanitMetni(admin, `);
    assert.ok(kur > 0, `${ad}: otomatikYanitMetni yok`);
    assert.ok(g.slice(kur, kur + 120).includes(kanal), `${ad}: kanal ${kanal} değil`);
    const parti = g.indexOf('name: `Otomatik reply (', kur);
    assert.ok(parti > kur, `${ad}: metin partiden sonra kuruluyor`);
    const yaz = g.indexOf('direction: "out", content: yanitMetni, status: "pending"', parti);
    assert.ok(yaz > parti, `${ad}: taslak §EP metniyle yazılmıyor`);
    assert.ok(!/content: draftTxt\.slice\(0, 4000\)/.test(g), `${ad}: ham taslak yazımı kaldı`);
  }
});

test("otomatik yanıt · onaylanırsa: yalnız ret yer tutucusu dolar → 1; eski biçim (ham gövde) → 0", async () => {
  for (const [ad, icerik, beklenen] of [
    ["§EP biçimi", await yanitMetni(null, "O1", "email", LEAD.business_name, "Teşekkürler, perşembe uygun."), 1],
    ["eski ham taslak", "Teşekkürler, perşembe uygun.", 0],
  ]) {
    const gmail = sahteGmail();
    const vt = tazeVt();
    vt.tablolar.batches.push({ id: "BR", owner_id: "O1", channel_id: "C1", name: "Otomatik reply (19.10.2026)", status: "awaiting_approval" });
    vt.tablolar.batch_leads.push({ batch_id: "BR", lead_id: "L1" });
    vt.tablolar.messages.push({ id: "MR", owner_id: "O1", batch_id: "BR", lead_id: "L1", channel_id: "C1", direction: "out", content: icerik, status: "pending" });
    assert.equal(onayVer(vt.tablolar, "BR"), "onaylandi");
    const r = await dagiticilar(gmail).byId(vt.admin, { id: "O1" }, vt.tablolar.batches[0], null, "U1");
    assert.equal(gmail.gmail(), beklenen, `${ad}: ${JSON.stringify(r.errors)}`);
    if (beklenen) {
      const giden = gmail.giden.find((x) => x.to).metin;
      assert.ok(giden.includes(`https://recla.app/ret?t=${retAnahtari("L1")}`) && !giden.includes(U.RET_YER_TUTUCU));
    } else assert.match(String(r.errors), /konu_yok|yasal_ek_yok/);
  }
});

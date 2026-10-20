// =============================================================================
// KİKS §FH · günlük sınır dolunca parti ZAMANLANIR ("onay bekliyor"a dönmez) · tavan · eski ekran okuması
//   node --test test/onay-fh.test.mjs
//
// Kaynak günlük gönderimi tavanla sınırlar (Q325 "50 a day maximum."), aşan spamcı sayılır (Q326), fazlası sonraki
// güne zamanlanır (Q327 · Q328). Onay metne verilir, güne değil (§EP2). Bu yüzden:
//  FH1 sınır dolunca parti 'scheduled': onaylayan + onay zamanı korunur, sonraki pencere notta; kısmi → sayı + kalan
//  FH2 'awaiting_approval'a yalnız işlem isteyen sebepler (İYS · hukuk · kanal · adres · mühür) döner
//  FH3 onay kaydı tek; zamanlanmış gönderimde mühür + İYS + ret bağlantısı yeniden denetlenir
//  FH4 kırmızılar (1)-(5) · FH5 eski /app/uygulama ekranı 'sent' okur, zamanlandı + pencere yazar
// Zamanlanmış yeniden deneme = claude-proxy /scheduled/queued-retry dalı (koddan kesilir). Düzenek: _onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import {
  INDEX, OK, U, UYUM, LEAD, sahteGmail, tazeVt, dagiticilar, onayEkrani,
} from "./_onay-duzenek.mjs";

const hazir = (govde) => U.onayaHazirEposta("Örnek", govde, UYUM);
function parti(vt, n = 2) {
  vt.tablolar.batches.push({ id: "B1", owner_id: "O1", channel_id: "C1", name: "email batch", status: "awaiting_approval" });
  for (let i = 0; i < n; i++) {
    const l = { ...LEAD, id: `L${i + 1}`, short_id: 10 + i, business_name: `Örnek ${i + 1}`, email: `info@ornek${i + 1}.com.tr`, website: `https://ornek${i + 1}.com.tr` };
    vt.tablolar.leads.push(l);
    vt.tablolar.batch_leads.push({ batch_id: "B1", lead_id: l.id });
    vt.tablolar.messages.push({ id: `M${String(i).padStart(3, "0")}`, owner_id: "O1", batch_id: "B1", lead_id: l.id, channel_id: "C1",
      direction: "out", content: hazir(`Merhaba ${i + 1}`), status: "drafted", created_at: new Date().toISOString() });
  }
  vt.tablolar.platform_flags = [{ key: "send_enabled", value: true }];
  return vt.tablolar.batches[0];
}
// Bugün gönderilmiş N ileti (günlük sayaç). Ertesi gün = bu satırlar sayaçtan çıkar.
const bugunGiden = (vt, n) => { for (let i = 0; i < n; i++) vt.tablolar.messages.push({ id: `S${i}`, owner_id: "O1", channel_id: "C1", direction: "out", status: "sent", content: "x" }); };
const yeniGun = (vt) => { vt.tablolar.messages = vt.tablolar.messages.filter((m) => !String(m.id).startsWith("S")); };
const dokun = (vt, gmail, ek) => onayEkrani(vt, gmail, { ek })(new Request("https://x.invalid"), { batch_id: "B1" }, "Bearer t");

// Zamanlanmış yeniden deneme (/scheduled/queued-retry) — gerçek dal, gerçek dağıtıcı, sahte VT.
function yenidenDeneme(vt, gmail, ek = {}) {
  const bas = INDEX.indexOf('if (path === "scheduled" && segments[1] === "queued-retry") {');
  const son = INDEX.indexOf('if (path === "scheduled" && segments[1] === "followup-scan") {');
  assert.ok(bas > 0 && son > bas);
  const js = stripTypeScriptTypes(`async function __dal() {\n${INDEX.slice(bas, son)}\n}`);
  const ad = ["path", "segments", "req", "Deno", "createClient", "yoneticiIstemci", "SUPABASE_URL", "SERVICE_KEY", "json", "err",
    "dispatchEmailBatch", "partiOnayliMi", "ONAYLI_PARTI_DURUMLARI", "PARTI_ONAY_SOZLESMESI", "partiOnayKaydiVarMi",
    "platformGonderimAcikMi", "gonderimSonucuDurumu"];
  const f = new Function(...ad, `${js}\nreturn __dal();`);
  return f("scheduled", ["scheduled", "queued-retry"], { headers: { get: (k) => (k === "x-cron-secret" ? "sir" : null) } },
    { env: { get: (k) => (k === "CRON_SECRET" ? "sir" : null) } }, () => vt.admin, () => vt.admin, "u", "k", (x) => x, (m, c) => ({ hata: m, kod: c }),
    dagiticilar(gmail, ek).email, OK.partiOnayliMi, OK.ONAYLI_PARTI_DURUMLARI, OK.PARTI_ONAY_SOZLESMESI, OK.partiOnayKaydiVarMi,
    OK.platformGonderimAcikMi, OK.gonderimSonucuDurumu);
}
const durumYazimi = (vt, d) => vt.kayit.yazim.filter((y) => y.t === "batches" && y.veri?.status === d).length;

test("FH4(1) KIRMIZI · sınır 30/30 dolu, onaylı parti → 'scheduled', onaylayan korunur, awaiting_approval yazımı 0", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  bugunGiden(vt, 30);
  const c = await dokun(vt, gmail, {});
  assert.equal(gmail.gmail(), 0);
  assert.equal(c.govde.batches[0].parti_durumu, "scheduled");
  assert.equal(p.status, "scheduled", "sınır dolunca parti zamanlanmadı");
  assert.equal(p.approved_by, "U1", "onaylayan kayboldu");
  assert.ok(p.approved_at);
  assert.equal(durumYazimi(vt, "awaiting_approval"), 0, "sınır yüzünden 'onay bekliyor' yazıldı");
  assert.match(p.note, /^gönderim: 0 gönderildi · 2 zamanlandı: \d\d\.\d\d\.\d{4} 08:30 \(TSİ\)/);
  assert.ok(vt.tablolar.messages.filter((m) => m.batch_id === "B1").every((m) => m.status === "queued"));
  assert.equal(vt.tablolar.approvals.length, 1);
});

test("FH1 · kısmi: sınıra 1 kala 2 iletili parti → 1 gönderildi, 1 zamanlandı, durum 'scheduled'", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  bugunGiden(vt, 29);
  await dokun(vt, gmail, {});
  assert.equal(gmail.gmail(), 1);
  assert.equal(p.status, "scheduled");
  assert.match(p.note, /^gönderim: 1 gönderildi · 1 zamanlandı: /);
});

test("FH4(2) · ertesi pencere: ek dokunuş olmadan gönderim, onay kaydı 1, onaylayan korunur → 'approved'", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  bugunGiden(vt, 30);
  await dokun(vt, gmail, {});
  assert.equal(p.status, "scheduled");
  yeniGun(vt);
  const r = await yenidenDeneme(vt, gmail);
  assert.equal(r.total_sent, 2, JSON.stringify(r));
  assert.equal(gmail.gmail(), 2);
  assert.equal(p.status, "approved");
  assert.equal(p.approved_by, "U1");
  assert.equal(vt.tablolar.approvals.length, 1, "zamanlanmış gönderim yeni onay açtı");
});

test("FH4(3) KIRMIZI · zamanlanmış partinin metni değiştirilir → gönderim 0, 'awaiting_approval' + sebep", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  bugunGiden(vt, 30);
  await dokun(vt, gmail, {});
  yeniGun(vt);
  vt.tablolar.messages.find((m) => m.id === "M000").content = hazir("Merhaba 1 — sonradan değişti");
  await yenidenDeneme(vt, gmail);
  assert.equal(gmail.gmail(), 0);
  assert.equal(p.status, "awaiting_approval");
  assert.match(p.note, /metin_degisti/);
});

test("FH4(4) KIRMIZI · zamanlanmış partide İYS reddi → 'awaiting_approval' + sebep", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  bugunGiden(vt, 30);
  await dokun(vt, gmail, {});
  yeniGun(vt);
  await yenidenDeneme(vt, gmail, { iysKapisi: () => ({ gecer: false, sebep: "İYS onayı yok" }) });
  assert.equal(gmail.gmail(), 0);
  assert.equal(p.status, "awaiting_approval");
  assert.match(p.note, /İYS/);
});

test("FH3 · zamanlanmış gönderimde ret bağlantısı yeniden denetlenir (anahtar alınamaz → 0, onay bekler)", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt, 1);
  bugunGiden(vt, 30);
  await dokun(vt, gmail, {});
  yeniGun(vt);
  await yenidenDeneme(vt, gmail, { retTokenAl: async () => null });
  assert.equal(gmail.gmail(), 0);
  assert.equal(p.status, "awaiting_approval");
  assert.match(p.note, /ret_baglantisi_yok/);
});

test("FH4(5) KIRMIZI · günlük sınır kaynağın tavanını (50) aşan değere ayarlanırsa RET; hiçbir hesap tavanı aşmaz", async () => {
  assert.equal(OK.EPOSTA_GUNLUK_TAVAN, 50);
  for (const d of [51, 100, 500, 0, -1, 1.5, "50", NaN]) assert.equal(OK.gunlukSinirAyariGecerliMi(d), false, String(d));
  for (const d of [1, 30, 50]) assert.equal(OK.gunlukSinirAyariGecerliMi(d), true, String(d));
  for (const [gun, oran] of [[0, 0], [7, 0], [400, 0], [400, 60], [30, 35], [180, 99]]) {
    assert.ok(OK.epostaGunlukSinir(gun, oran) <= 50, `${gun} gün · %${oran}`);
  }
  // Kademe tablosu tavanı aşan değere ayarlanırsa modül yüklenmez (RET).
  const kaynak = readFileSync(new URL("../supabase/functions/claude-proxy/onay-kapisi.js", import.meta.url), "utf8");
  const asan = kaynak.replace("Object.freeze([[0, 30], [7, 50]])", "Object.freeze([[0, 30], [7, 50], [180, 500]])");
  assert.notEqual(asan, kaynak);
  await assert.rejects(import(`data:text/javascript;base64,${Buffer.from(asan).toString("base64")}`), /tavanı aşıyor/);
  // Dağıtıcı: 400 günlük kanal, yüksek cevap oranı, 60 iletili parti → bugün en çok 50, kalan 10 zamanlanır.
  const gmail = sahteGmail();
  const vt = tazeVt();
  vt.tablolar.channels[0].created_at = new Date(Date.now() - 400 * 86400000).toISOString();
  const p = parti(vt, 60);
  const c = await dokun(vt, gmail, {});
  assert.equal(gmail.gmail(), 50, "kaynak tavanı aşıldı");
  assert.equal(p.status, "scheduled");
  assert.match(p.note, /^gönderim: 50 gönderildi · 10 zamanlandı: /);
  assert.equal(c.govde.batches[0].ertelenen, 10);
});

test("FH2 · sebep sınıfı: kota → scheduled · öteki her sebep → awaiting_approval", () => {
  const D = OK.gonderimSonucuDurumu;
  assert.equal(D({ sent: 0, errors: ["cap doldu"], ertelenen: 3, sonraki_pencere: "2026-10-21T05:30:00.000Z" }).durum, "scheduled");
  assert.equal(D({ sent: 4, errors: [], ertelenen: 1 }).durum, "scheduled");
  for (const s of [{ sent: 0, errors: ["İYS kapısı kapalı"] }, { sent: 0, errors: ["email kanalı bağlı/aktif değil"] },
    { sent: 0, errors: ["onay kapısı: metin_degisti"] }, { sent: 0, errors: ["x: email yok"] }, { sent: 0, ertelenen: 0 }, { sent: 0, ertelenen: "3" }]) {
    assert.equal(D(s).durum, "awaiting_approval", JSON.stringify(s));
  }
  assert.equal(OK.pencereMetni("2026-10-21T05:30:00.000Z"), "21.10.2026 08:30 (TSİ)");
  assert.equal(OK.sonrakiPencere(new Date("2026-10-20T23:59:00Z")), "2026-10-21T05:30:00.000Z");
  assert.ok(OK.ONAYLI_PARTI_DURUMLARI.includes("scheduled"));
});

test("FH5 · eski /app/uygulama Onay ekranı: tekil onay 'sent' okur; zamanlandıysa pencereyi yazar", () => {
  const app = readFileSync(new URL("../app/uygulama/index.html", import.meta.url), "utf8");
  assert.ok(!/result\.batches\?\.\[0\]\?\.sent_count \|\| 0\} mesaj gönderildi/.test(app), "tekil satır hâlâ yalnız sent_count okuyor");
  const i = app.indexOf("const b0 = result.batches?.[0] || {};");
  assert.ok(i > 0);
  const blok = app.slice(i, i + 600);
  assert.match(blok, /b0\.parti_durumu === 'scheduled'\s*\? `Zamanlandı: \$\{b0\.pencere \?/);
  assert.match(blok, /`Tamam\. \$\{b0\.sent \?\? b0\.sent_count \?\? 0\} mesaj gönderildi\.`/);
  assert.match(app, /scheduled: 'zamanlandı'/, "Kaynak İzi durum adı yok");
  // Davranış: aynı ifade başarıda gerçek sayıyı, zamanlamada pencereyi verir.
  const ib = blok.indexOf("status.textContent = ") + "status.textContent = ".length;
  const ifade = blok.slice(ib, blok.indexOf(";\n", ib));
  const yaz = new Function("b0", `return ${ifade};`);
  assert.equal(yaz({ sent: 3, parti_durumu: "approved" }), "Tamam. 3 mesaj gönderildi.");
  assert.equal(yaz({ sent_count: 2 }), "Tamam. 2 mesaj gönderildi.");
  assert.match(yaz({ sent: 0, parti_durumu: "scheduled", pencere: "2026-10-21T05:30:00.000Z" }), /^Zamanlandı: 21\.10\.2026 08:30$/);
});

test("göç 0109 · batch_status enum'una yalnız 'scheduled' eklenir", () => {
  const g = readFileSync(new URL("../supabase/migrations/0109_parti_zamanlandi.sql", import.meta.url), "utf8").replace(/--[^\n]*/g, "").trim();
  assert.equal(g, "alter type batch_status add value if not exists 'scheduled' after 'approved';");
});

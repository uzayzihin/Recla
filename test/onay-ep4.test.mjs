// =============================================================================
// EP-4 · parti durumu gönderim SONUCUNA bağlı — başarısız gönderim partiyi onay ekranından düşürmez
//   node --test test/onay-ep4.test.mjs
//
// Bulgu (DL4 EK 42 · #222 r2 denetçisi): dispatchBatchById partiyi gönderimden ÖNCE 'approved'a çekiyordu; gönderim
// başarısız olsa da (sent 0 + errors: İYS, kanal, onay kapısı, günlük sınır …) sayfa yeniden açılınca parti onay
// bekleyenlerden düşüyordu. Artık: onay kaydı (approvals, kim · ne zaman · metin özeti) önce yazılır; parti 'approved'a
// YALNIZ gönderim gerçekleşince geçer (sent > 0 ya da n8n'e devredildi sent = -1), sent 0 → 'awaiting_approval'da
// kalır/geri döner. Her durumda sayı + ilk sebepler partinin notuna yazılır. Düzenek: test/_onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  INDEX, OK, U, UYUM, LEAD, blokCikar, sahteGmail, tazeVt, onayVer, dagiticilar, elleGonderim, onayEkrani,
} from "./_onay-duzenek.mjs";

const hazir = (govde, konu = "Örnek") => U.onayaHazirEposta(konu, govde, UYUM);
function parti(vt, { id = "B1", kanal = "C1", leadler = [LEAD], status = "awaiting_approval", icerik } = {}) {
  vt.tablolar.batches.push({ id, owner_id: "O1", channel_id: kanal, name: "email batch", status });
  leadler.forEach((l, i) => {
    if (!vt.tablolar.leads.find((x) => x.id === l.id)) vt.tablolar.leads.push({ ...l });
    vt.tablolar.batch_leads.push({ batch_id: id, lead_id: l.id });
    vt.tablolar.messages.push({ id: `M-${id}-${i}`, owner_id: "O1", batch_id: id, lead_id: l.id, channel_id: kanal,
      direction: "out", content: icerik ?? hazir(`Merhaba ${i}`), status: "drafted" });
  });
  return vt.tablolar.batches.find((b) => b.id === id);
}
const dokun = (vt, gmail, ek) => onayEkrani(vt, gmail, { ek })(new Request("https://x.invalid"), { batch_id: "B1" }, "Bearer t");
const IYS_KAPALI = { iysKapisi: () => ({ gecer: false, sebep: "İYS onayı yok" }) };

test("EP-4 KIRMIZI · İYS kapalı (sent 0 + errors) → parti onay bekliyor KALIR, not = sebep, onay kaydı korunur", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  const cevap = await dokun(vt, gmail, IYS_KAPALI);
  assert.equal(gmail.giden.length, 0);
  assert.equal(cevap.govde.batches[0].sent, 0);
  assert.equal(cevap.govde.batches[0].parti_durumu, "awaiting_approval");
  assert.equal(p.status, "awaiting_approval", "başarısız gönderimde parti onay ekranından düştü");
  assert.equal(p.approved_by, undefined, "gönderilmeyen partiye onaylayan yazıldı");
  assert.match(p.note, /^gönderim 0 · onay bekliyor: .*İYS/);
  assert.equal(vt.tablolar.approvals.length, 1, "§EP onay kaydı (kim · ne zaman · metin) yazılmalı");
  assert.equal(vt.kayit.yazim.filter((y) => y.t === "batches" && y.veri?.status === "approved").length, 0, "approved hiç yazılmamalı");
});

test("EP-4 KIRMIZI · kanal bağlı değil / onay kapısı / günlük sınır doldu → parti onay bekliyor kalır", async () => {
  const durumlar = [
    ["kanal bağlı değil", (vt) => { vt.tablolar.channels[0].status = "disconnected"; }, /kanalı bağlı/],
    ["günlük sınır doldu", (vt) => {
      for (let i = 0; i < 30; i++) vt.tablolar.messages.push({ id: `S${i}`, owner_id: "O1", channel_id: "C1", direction: "out", status: "sent", content: "x" });
    }, /cap doldu/],
  ];
  for (const [ad, kur, sebep] of durumlar) {
    const gmail = sahteGmail();
    const vt = tazeVt();
    const p = parti(vt);
    kur(vt);
    await dokun(vt, gmail, {});
    assert.equal(gmail.gmail(), 0, ad);
    assert.equal(p.status, "awaiting_approval", `${ad}: parti düştü`);
    assert.match(p.note, sebep, ad);
  }
  // Onay kapısı reddi (metin onaydan sonra değişti) da onay bekler.
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt, { status: "approved" });
  onayVer(vt.tablolar, p.id);
  vt.tablolar.messages[0].content = vt.tablolar.messages[0].content.replace("Merhaba", "Merhaba!");
  const r = await dagiticilar(gmail).byId(vt.admin, { id: "O1" }, p, null, "U1");
  assert.equal(r.sent, 0);
  assert.equal(p.status, "awaiting_approval", "onaylı partinin gönderimi düşünce onay bekleyene geri dönmeli");
  assert.match(p.note, /metin_degisti/);
});

test("EP-4 YEŞİL · başarılı gönderim → approved + onaylayan + not 'gönderim: 1 gönderildi'", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  const cevap = await dokun(vt, gmail, {});
  assert.equal(gmail.gmail(), 1);
  assert.equal(cevap.govde.batches[0].parti_durumu, "approved");
  assert.equal(p.status, "approved");
  assert.equal(p.approved_by, "U1");
  assert.ok(p.approved_at);
  assert.equal(p.note, "gönderim: 1 gönderildi");
});

test("EP-4 · kısmi gönderim → approved (kalan yeniden denemeye açık) + sayı ve sebep notta", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const kisi = { ...LEAD, id: "L2", email: "ayse.kaya@ornekfirma.com.tr", business_name: "Kişi Adresi" }; // TR'de kişi adresi: hukuk kapısı
  const p = parti(vt, { leadler: [LEAD, kisi] });
  await dokun(vt, gmail, {});
  assert.equal(gmail.gmail(), 1);
  assert.equal(p.status, "approved");
  assert.match(p.note, /^gönderim: 1 gönderildi · 1 sebep: Kişi Adresi: e-posta hukuk kapısından geçmedi/);
  assert.ok(!p.note.includes("ayse.kaya"), "notta adres var");
});

test("EP-4 · başarısızdan sonra yeniden onay → gönderim 1, iki onay kaydı, mühür (metin özeti) aynı", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt);
  await dokun(vt, gmail, IYS_KAPALI);
  assert.equal(p.status, "awaiting_approval");
  await dokun(vt, gmail, {});
  assert.equal(gmail.gmail(), 1);
  assert.equal(p.status, "approved");
  const [a1, a2] = vt.tablolar.approvals;
  assert.equal(vt.tablolar.approvals.length, 2);
  assert.equal(a1.content_hash, a2.content_hash, "aynı metin için mühür değişti");
  assert.equal(a2.decided_by, "U1");
});

test("EP-4 · n8n'e devredilen WhatsApp (sent = -1) → approved, not 'sıraya verildi'", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const p = parti(vt, { kanal: null, icerik: "Merhaba" });
  onayVer(vt.tablolar, p.id);
  const r = await dagiticilar(gmail).byId(vt.admin, { id: "O1" }, p, "https://n8n.ornek.invalid", "U1");
  assert.equal(r.sent, -1);
  assert.equal(p.status, "approved");
  assert.match(p.note, /sıraya verildi \(n8n\)/);
});

test("EP-4 KIRMIZI · elle gönderim başarısız (İYS) → 500, mini parti approved DEĞİL", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const metin = U.onayaHazirEposta(`${LEAD.business_name} — mesaj`, "Merhaba", UYUM);
  const r = await elleGonderim(vt, gmail, { ek: IYS_KAPALI })("Bearer t",
    { lead_id: "L1", content: "Merhaba", channel: "email", eylem: "gonder", muhur: await OK.metinMuhru(metin) });
  assert.equal(r.durum, 500, JSON.stringify(r));
  assert.equal(gmail.giden.length, 0);
  const b = vt.tablolar.batches[0];
  assert.equal(b.status, "awaiting_approval", "başarısız elle gönderimin partisi approved yazıldı");
  assert.match(b.note, /İYS/);
});

test("gonderimSonucuDurumu · varsayılan onay bekler; sayı/sebep notu sınırlı", () => {
  const D = OK.gonderimSonucuDurumu;
  for (const s of [null, undefined, {}, { sent: 0 }, { sent: "x" }, { sent: NaN, errors: "x" }, { sent: -2 }]) {
    assert.equal(D(s).durum, "awaiting_approval", JSON.stringify(s));
  }
  assert.equal(D({ sent: 2, errors: [] }).not, "gönderim: 2 gönderildi");
  assert.equal(D({ sent: -1, errors: [] }).durum, "approved");
  assert.ok(D({ sent: 0, errors: ["x".repeat(2000)] }).not.length <= 500);
  assert.equal(D({ sent: 0, errors: ["a", "b", "c", "d"] }).not, "gönderim 0 · onay bekliyor: a | b | c");
});

test("sıra kilidi · dispatchBatchById'de 'approved' yalnız gönderim sonucundan sonra; elle gönderimde de", () => {
  const g = blokCikar(INDEX, "async function dispatchBatchById(").govde;
  const sonuc = g.indexOf("const gecis = gonderimSonucuDurumu(sonuc);");
  assert.ok(sonuc > 0);
  assert.ok(g.indexOf('status: "approved"') > sonuc, "gönderimden önce approved yazılıyor");
  const e = blokCikar(INDEX, 'if (path === "owner" && segments[1] === "manual-send") {').govde;
  assert.ok(e.indexOf('status: "approved"') > e.indexOf("const elleGecis = gonderimSonucuDurumu(dispatchResult);"));
});

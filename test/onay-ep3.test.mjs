// =============================================================================
// §EP · 3 — otomatik yanıt taslağı YOL DÜZEYİNDE: yasal kimlik yoksa parti de ileti de yok
//   node --test test/onay-ep3.test.mjs
//
// Denetçi #215 B1: "kimliksiz → parti yok" yalnız otomatikYanitMetni'nin null dönmesiyle sınanıyordu; iki yoldaki
// korumayı eski hâline (if (draftTxt && draftTxt.length > 20)) çeviren O1 (gelen mesaj) · O2 (Gmail yoklaması) ve
// 20 karakter eşiğini kaldıran O6 yeşil kalıyordu. Burada iki yolun taslak yazan bölümü index.ts'ten METİN olarak
// kesilir (§EP işaretinden draft catch'ine kadar), gerçek otomatikYanitMetni ile sahte VT üzerinde koşar.
// Düzenek: test/_onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { INDEX, U, UYUM, LEAD, blokCikar, derle, sahteVt } from "./_onay-duzenek.mjs";

const ISARET = "// §EP: metin parti açılmadan kurulur";
const GOVDE = "Teşekkürler, perşembe 10:00 bizim için uygun olur.";
const KISA = "Tamam, görüşürüz.";   // ≤ 20 karakter: taslak yazılmaz

// Yolun taslak bölümü: §EP işaretinden o yolun draft catch'ine kadar (kaynaktan, elle kopya değil).
function bolum(kaynak, yolBas, bitis) {
  const y = kaynak.indexOf(yolBas);
  assert.ok(y > 0, `${yolBas} yok`);
  const i = kaynak.indexOf(ISARET, y);
  const j = kaynak.indexOf(bitis, i);
  assert.ok(i > y && j > i, `${yolBas}: taslak bölümü bulunamadı`);
  return kaynak.slice(i, j);
}
const yanitMetni = (uyum) => derle(`${blokCikar(INDEX, "async function otomatikYanitMetni(").tam}\nreturn otomatikYanitMetni;`, {
  onayaHazirEposta: U.onayaHazirEposta, uyumKaydiniAl: async () => (uyum ? { ...uyum } : null),
});

// Gelen mesaj (handleInbound) taslak bölümü.
function gelenMesaj(kaynak, uyum) {
  const seg = bolum(kaynak, "async function handleInbound(", "} catch (_) { /* draft hatasında");
  return derle(`return async function (admin: any, ownerId: string, channelType: string, leadRow: any, draftTxt: string, channelId: string, inboundSysId: any, leadId: string) {\n${seg}\n}`,
    { otomatikYanitMetni: yanitMetni(uyum) });
}
// Gmail yoklaması taslak bölümü.
function gmailYoklama(kaynak, uyum) {
  const seg = bolum(kaynak, 'if (path === "scheduled" && segments[1] === "gmail-poll") {', "} catch (_) { /* draft skip */ }");
  return derle(`return async function (admin: any, ch: any, lead: any, leadRow: any, ownerRow: any, draftTxt: string) {\n${seg}\n}`,
    { otomatikYanitMetni: yanitMetni(uyum) });
}

const vtKur = (ek = {}) => sahteVt({ batches: [], messages: [], ...ek });
const yazim = (vt, t) => vt.kayit.yazim.filter((y) => y.t === t).length;
const KANAL = { id: "C1", owner_id: "O1" };
const LEADV = { id: "L1", system_id: null };
const LEADROW = { business_name: LEAD.business_name };

const yollar = [
  ["gelen mesaj (handleInbound)", (k, u) => { const f = gelenMesaj(k, u); return (vt, g, kanal = "email") => f(vt.admin, "O1", kanal, LEADROW, g, "C1", null, "L1"); }],
  ["Gmail yoklaması", (k, u) => { const f = gmailYoklama(k, u); return (vt, g) => f(vt.admin, KANAL, LEADV, LEADROW, { meta: {} }, g); }],
];

for (const [ad, kur] of yollar) {
  test(`${ad} · KIRMIZI (O1/O2): yasal kimlik yokken parti 0 · ileti 0`, async () => {
    const vt = vtKur();
    await kur(INDEX, null)(vt, GOVDE);
    assert.equal(yazim(vt, "batches"), 0, "kimliksizken parti açıldı");
    assert.equal(yazim(vt, "messages"), 0, "kimliksizken ileti yazıldı");
  });

  test(`${ad} · KIRMIZI: yasal kimlik yokken bekleyen partiye de ileti eklenmez`, async () => {
    const vt = vtKur({ batches: [{ id: "B-ESKI", owner_id: "O1", channel_id: "C1", status: "awaiting_approval" }] });
    await kur(INDEX, null)(vt, GOVDE);
    assert.equal(vt.kayit.yazim.length, 0);
  });

  test(`${ad} · KIRMIZI (O6): 20 karakter ve altı taslak → parti 0 · ileti 0 (kimlik olsa da)`, async () => {
    const vt = vtKur();
    await kur(INDEX, UYUM)(vt, KISA);
    assert.equal(vt.kayit.yazim.length, 0);
  });

  test(`${ad} · YEŞİL: yasal kimlikle 1 parti + 1 ileti, metin §EP biçiminde (yer tutucu, anahtar yok)`, async () => {
    const vt = vtKur();
    await kur(INDEX, UYUM)(vt, GOVDE);
    assert.equal(yazim(vt, "batches"), 1);
    assert.equal(vt.tablolar.batches[0].status, "awaiting_approval");
    assert.equal(yazim(vt, "messages"), 1);
    const m = vt.tablolar.messages[0];
    assert.equal(m.content, U.onayaHazirEposta(`${LEAD.business_name} — yanıt`, GOVDE, UYUM));
    assert.equal(m.batch_id, vt.tablolar.batches[0].id);
    assert.ok(m.content.includes(U.RET_YER_TUTUCU) && !/\?t=/.test(m.content));
  });
}

test("gelen mesaj · öteki kanal (WhatsApp): yasal kimlik gerekmez, gövde yazılır", async () => {
  const vt = vtKur();
  await yollar[0][1](INDEX, null)(vt, GOVDE, "whatsapp");
  assert.equal(yazim(vt, "batches"), 1);
  assert.equal(vt.tablolar.messages[0].content, GOVDE);
});

test("kırmızı örnekler sınanır: O1 · O2 · O6 geri gelince yol testleri RET", async () => {
  const eski = "if (draftTxt && draftTxt.length > 20) {";
  const O1 = INDEX.replace(/(async function handleInbound\([\s\S]*?)    if \(yanitMetni\) \{/, `$1    ${eski}`);
  const O2 = INDEX.replace(/(segments\[1\] === "gmail-poll"\) \{[\s\S]*?)              if \(yanitMetni\) \{/, `$1              ${eski}`);
  const O6 = INDEX.replace(/const yanitMetni = draftTxt && draftTxt\.length > 20\n/g, "const yanitMetni = draftTxt\n");
  for (const [mad, k] of [["O1", O1], ["O2", O2], ["O6", O6]]) assert.notEqual(k, INDEX, `${mad} uygulanamadı`);
  // O1: gelen mesaj yolu kimliksizken parti açar.
  let vt = vtKur(); await yollar[0][1](O1, null)(vt, GOVDE);
  assert.ok(yazim(vt, "batches") > 0, "O1 kırmızı örneği davranışı değiştirmedi");
  // O2: Gmail yoklaması kimliksizken parti açar.
  vt = vtKur(); await yollar[1][1](O2, null)(vt, GOVDE);
  assert.ok(yazim(vt, "batches") > 0, "O2 kırmızı örneği davranışı değiştirmedi");
  // O6: kısa taslak yazılır (iki yol).
  for (const [, kur] of yollar) { vt = vtKur(); await kur(O6, UYUM)(vt, KISA); assert.ok(yazim(vt, "messages") > 0, "O6 kırmızı örneği davranışı değiştirmedi"); }
});

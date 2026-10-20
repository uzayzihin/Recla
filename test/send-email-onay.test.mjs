// =============================================================================
// recla_send_email ONAY KAPISI — sohbet aracı tek e-postayı GÖNDERMEZ, onay kuyruğuna taslak düşürür
//   node --test test/send-email-onay.test.mjs
//
// Site sözü: "Sen onaylamadan hiçbir mesaj gitmez." Eskiden recla_send_email modelin yazdığı e-postayı
// doğrudan Gmail'e yolluyordu; onay yalnız istem talimatıydı. Artık: tek kalemlik parti awaiting_approval'a
// düşer, gönderim yalnız Onay ekranındaki dokunuşla (parti_onay_ver → approvals → dispatchBatchById →
// dispatchEmailBatch, 0108 metin kapısı). Sohbetteki onay (recla_approve_batch) yalnız bağlantı döndürür.
// Bütün dış ileti yolları: test/onay-ef.test.mjs. Düzenek: test/_onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  INDEX, GMAIL, OK, U, UYUM, LEAD, blokCikar, sahteGmail, tazeVt, onayVer, dagiticilar, ctx, arac,
} from "./_onay-duzenek.mjs";

const GIRDI = { lead_id: "L1", subject: "Örnek Firma için kısa not", body: "Merhaba,\n\nSitenizde bir arıza gördük." };
const sendEmail = (kaynak, gmail, ek) => arac(kaynak, "recla_send_email", gmail, ek);

// Sert sınır (metin kapısı): araç gövdesinde dışarı çıkan hiçbir çağrı yok, taslak kuyruğa düşer;
// sohbet onay aracı durum değiştirmez, dışarı istek atmaz.
function tekEpostaKapisi(kaynak) {
  const g = blokCikar(kaynak, 'case "recla_send_email": {').govde;
  const sebep = [];
  if (g.includes(GMAIL)) sebep.push("Gmail gönderim adresi");
  if (/\bfetch\s*\(/.test(g)) sebep.push("fetch çağrısı");
  if (/status:\s*"sent"/.test(g)) sebep.push("'sent' yazımı");
  if (!/status:\s*"awaiting_approval"/.test(g)) sebep.push("awaiting_approval yok");
  if (!g.includes("TEK_EPOSTA_PARTI_ONEKI")) sebep.push("tek e-posta öneki yok");
  const o = blokCikar(kaynak, 'case "recla_approve_batch": {').govde.replace(/\/\/[^\n]*/g, "");
  if (/\.update\(|\.insert\(|\bfetch\s*\(|dispatch|batch-fire/.test(o)) sebep.push("sohbet onay aracı durum değiştiriyor ya da gönderiyor");
  if (!o.includes("ONAY_EKRANI_ADRESI")) sebep.push("sohbet onay aracı bağlantı vermiyor");
  return { gecer: sebep.length === 0, sebep };
}

test("onay kaydı yokken: Gmail çağrısı 0, tek kalemlik taslak awaiting_approval kuyruğunda", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
  assert.equal(r.isError, false, r.content);
  assert.equal(gmail.giden.length, 0, "araç dışarı istek attı");
  assert.match(r.content, /Taslak onay kuyruğunda/);
  assert.match(r.content, /GÖNDERİLMEDİ/);
  assert.ok(!r.content.includes(LEAD.email), "araç cevabı adresi taşıyor");
  assert.equal(vt.tablolar.batches.length, 1);
  const b = vt.tablolar.batches[0];
  assert.equal(b.status, "awaiting_approval");
  assert.equal(b.channel_id, "C1", "kanalsız parti onay ekranında WA dağıtımına düşer");
  assert.ok(b.name.startsWith(OK.TEK_EPOSTA_PARTI_ONEKI));
  assert.deepEqual(vt.tablolar.batch_leads.map((x) => [x.batch_id, x.lead_id]), [[b.id, "L1"]]);
  assert.equal(vt.tablolar.messages.length, 1);
  const m = vt.tablolar.messages[0];
  assert.equal(m.status, "drafted");
  assert.equal(m.direction, "out");
  // §EP: onay ekranının göstereceği TAM metin (önekli konu + gövde + yasal ek, ret bağlantısı yer tutucu).
  assert.equal(m.content, U.onayaHazirEposta(GIRDI.subject, GIRDI.body, UYUM));
  assert.ok(m.content.includes(U.RET_YER_TUTUCU) && !m.content.includes("tok-"), "taslakta alıcıya özel ret anahtarı");
  assert.equal(vt.kayit.yazim.filter((y) => y.veri?.status === "sent").length, 0);
  assert.equal(vt.tablolar.approvals.length, 0, "araç onay kaydı yazdı");
});

test("aktif sistemin kendi e-posta kanalı seçilir (sistem kanalı > eski kanal); sistem kanalı bağlı değilse taslak 0", async () => {
  const gmail = sahteGmail();
  const sistemKanali = { id: "C-SYS", owner_id: "O1", type: "email", system_id: "S1", status: "connected", active: true };
  const vt = tazeVt({ channels: [sistemKanali, { id: "C1", owner_id: "O1", type: "email", system_id: null, status: "connected", active: true }] });
  const r = await sendEmail(INDEX, gmail)(GIRDI, ctx(vt, { active_system_id: "S1" }));
  assert.equal(r.isError, false, r.content);
  assert.equal(vt.tablolar.batches[0].channel_id, "C-SYS");
  assert.equal(vt.tablolar.batches[0].system_id, "S1");
  assert.equal(gmail.giden.length, 0);
  const vt2 = tazeVt({ channels: [{ ...sistemKanali, status: "disconnected" }] });
  const r2 = await sendEmail(INDEX, gmail)(GIRDI, ctx(vt2, { active_system_id: "S1" }));
  assert.equal(r2.isError, true);
  assert.equal(vt2.kayit.yazim.length, 0, "bağlı olmayan sistem kanalıyla taslak açıldı");
});

test("sandbox açık da olsa araç taslak yazar, Gmail 0 ('sent' sandbox kaydı yok)", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await sendEmail(INDEX, gmail)(GIRDI, ctx(vt, { sandbox_mode: true }));
  assert.equal(r.isError, false);
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.tablolar.batches[0].status, "awaiting_approval");
  assert.equal(vt.tablolar.messages[0].status, "drafted");
});

test("e-posta kanalı bağlı değilse: parti 0, taslak 0, Gmail 0, 'Gmail bağla' yönlendirmesi", async () => {
  for (const kanal of [null, { id: "C1", owner_id: "O1", type: "email", system_id: null, status: "disconnected", active: true },
    { id: "C1", owner_id: "O1", type: "email", system_id: null, status: "connected", active: false }]) {
    const gmail = sahteGmail();
    const vt = tazeVt({ channels: kanal ? [kanal] : [] });
    const r = await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
    assert.equal(r.isError, true);
    assert.match(r.content, /Gmail bağla/);
    assert.equal(gmail.giden.length, 0);
    assert.equal(vt.kayit.yazim.length, 0);
  }
});

test("onay kaydı yokken dağıtıcı da göndermez; Onay ekranı onayıyla gönderim 1, alıcı lead, konu taslaktan", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
  const parti = vt.tablolar.batches[0];
  const d = dagiticilar(gmail);
  const r0 = await d.byId(vt.admin, { id: "O1" }, parti, null, "U1");
  assert.equal(gmail.giden.length, 0, "onay kaydı yokken gönderdi");
  assert.equal(r0.sent, 0);
  assert.match(r0.errors[0], /onay kapısı: onay_kaydi_yok/);
  assert.equal(onayVer(vt.tablolar, parti.id), "onaylandi");
  const sonuc = await d.byId(vt.admin, { id: "O1" }, parti, null, "U1");
  assert.equal(sonuc.sent, 1, JSON.stringify(sonuc.errors));
  assert.equal(gmail.gmail(), 1);
  assert.equal(gmail.giden[0].to, LEAD.email);
  const konu = decodeURIComponent(escape(atob(gmail.giden[0].konu.replace(/^=\?UTF-8\?B\?|\?=$/g, ""))));
  assert.equal(konu, U.konuyaOnekEkle(GIRDI.subject));
  assert.equal(vt.tablolar.messages[0].status, "sent");
});

test("sohbet onayı (recla_approve_batch): durum değişmez, dış istek 0, yalnız Onay ekranı bağlantısı", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
  const parti = vt.tablolar.batches[0];
  const yazimOnce = vt.kayit.yazim.length;
  const r = await arac(INDEX, "recla_approve_batch", gmail)({ batch_id: parti.id }, ctx(vt));
  assert.match(r.content, /sohbetten verilmez/);
  assert.ok(r.content.includes(OK.ONAY_EKRANI_ADRESI));
  assert.equal(parti.status, "awaiting_approval");
  assert.equal(gmail.giden.length, 0, "n8n/Gmail'e istek gitti");
  assert.equal(vt.kayit.yazim.length, yazimOnce, "sohbet aracı yazım yaptı");
  assert.equal(vt.tablolar.approvals.length, 0);
});

test("istem talimatı kaldırılınca bile gönderim 0 (sınır araçta, istemde değil)", async () => {
  // recla_send_email'i anan her istem/açıklama satırı silinir; araç gövdesi aynı kalır.
  const govde = blokCikar(INDEX, 'case "recla_send_email": {').tam;
  const istemsiz = INDEX.replace(govde, "\u0000").split("\n")
    .filter((s) => !(s.includes("recla_send_email") && !s.includes("\u0000"))).join("\n").replace("\u0000", govde);
  assert.ok(!/ADIM 2 — ÇAĞIR[^\n]*recla_send_email/.test(istemsiz));
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await sendEmail(istemsiz, gmail)(GIRDI, ctx(vt));
  assert.equal(r.isError, false);
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.tablolar.messages[0].status, "drafted");
});

test("kapı: güncel kod GEÇER; KIRMIZI örnekler (eski doğrudan gönderim · sohbet onayı geri gelir · 'sent' yazımı) RET", async () => {
  assert.deepEqual(tekEpostaKapisi(INDEX), { gecer: true, sebep: [] });
  const bas = INDEX.indexOf('case "recla_send_email": {');
  const isaret = INDEX.indexOf('const { data: tekParti, error: tpErr } = await ctx.admin.from("batches")', bas);
  assert.ok(isaret > bas);
  // Kırmızı 1: eski yol — taslaktan önce Gmail'e doğrudan gönderim.
  const eskiYol = INDEX.slice(0, isaret)
    + `const r0 = await fetch("https://${GMAIL}", { method: "POST", headers: {}, body: JSON.stringify({ raw: btoa("To: " + lead.email + "\\r\\nSubject: x\\r\\n\\r\\nx") }) });\n        `
    + INDEX.slice(isaret);
  const k1 = tekEpostaKapisi(eskiYol);
  assert.equal(k1.gecer, false);
  assert.ok(k1.sebep.includes("Gmail gönderim adresi"));
  const gmail = sahteGmail();
  await sendEmail(eskiYol, gmail)(GIRDI, ctx(tazeVt()));
  assert.equal(gmail.gmail(), 1, "kırmızı örnek gerçekten gönderiyor olmalı (sınama sınanır)");
  // Kırmızı 2: sohbet onayı geri gelir (durum yazar + n8n'i tetikler).
  const sohbetOnayi = INDEX.replace("        return {\n          content: `Onay sohbetten verilmez",
    "        await ctx.admin.from(\"batches\").update({ status: \"approved\" }).eq(\"id\", input.batch_id);\n        await fetch(`${ctx.n8nBase}/webhook/batch-fire`, { method: \"POST\" });\n        return {\n          content: `Onay sohbetten verilmez");
  assert.notEqual(sohbetOnayi, INDEX);
  const k2 = tekEpostaKapisi(sohbetOnayi);
  assert.equal(k2.gecer, false);
  assert.ok(k2.sebep.includes("sohbet onay aracı durum değiştiriyor ya da gönderiyor"));
  // Kırmızı 3: taslak yerine 'sent' yazımı (eski sandbox kaydı).
  const sentli = INDEX.replace('content: tekMetin,\n          status: "drafted",', 'content: tekMetin,\n          status: "sent",');
  assert.notEqual(sentli, INDEX);
  assert.equal(tekEpostaKapisi(sentli).gecer, false);
});

// =============================================================================
// recla_send_email ONAY KAPISI — sohbet aracı tek e-postayı GÖNDERMEZ, onay kuyruğuna taslak düşürür
//   node --test test/send-email-onay.test.mjs
//
// Site sözü: "Sen onaylamadan hiçbir mesaj gitmez." Eskiden recla_send_email modelin yazdığı e-postayı
// doğrudan Gmail'e yolluyordu; onay yalnız istem talimatıydı. Artık: tek kalemlik parti awaiting_approval'a
// düşer, gönderim yalnız Onay ekranındaki dokunuşla (/approve-batch → dispatchBatchById → dispatchEmailBatch).
// Sohbetteki onay (recla_approve_batch) bu partiyi reddeder.
//
// Yöntem (onay-kapisi-edge ile aynı): dallar index.ts'ten METİN olarak kesilir, node:module
// stripTypeScriptTypes ile JS'e çevrilir, sahte Supabase + sahte fetch (Gmail sayacı) ile koşar. Ağ 0.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import {
  TEK_EPOSTA_PARTI_ONEKI, sohbetOnayiReddedilirMi,
} from "../supabase/functions/claude-proxy/onay-kapisi.js";

const U = await import(new URL("../supabase/functions/claude-proxy/uyum.js", import.meta.url).href);
const INDEX = readFileSync(new URL("../supabase/functions/claude-proxy/index.ts", import.meta.url), "utf8");
const GMAIL = "gmail.googleapis.com/gmail/v1/users/me/messages/send";

function blokCikar(kaynak, bas) {
  const i0 = kaynak.indexOf(bas);
  assert.ok(i0 >= 0, `${bas} bulunamadı`);
  const g = kaynak.indexOf("{", i0 + bas.length - 1);
  let d = 0, i = g;
  for (; i < kaynak.length; i++) { if (kaynak[i] === "{") d++; else if (kaynak[i] === "}") { d--; if (d === 0) break; } }
  return { tam: kaynak.slice(i0, i + 1), govde: kaynak.slice(g + 1, i) };
}
const ALAN = (() => {
  const bas = INDEX.indexOf("const NON_CORPORATE_DOMAINS = ");
  const set = INDEX.slice(bas, INDEX.indexOf("]);", bas) + 3);
  const fn = blokCikar(INDEX, "function extractRealCorporateDomain(").tam;
  return new Function(`${stripTypeScriptTypes(`function __s() {\n${set}\n${fn}\nreturn extractRealCorporateDomain;\n}`)}\nreturn __s();`)();
})();
function derle(kod, enj) {
  const adlar = Object.keys(enj);
  const f = new Function(...adlar, `${stripTypeScriptTypes(`function __s() {\n${kod}\n}`)}\nreturn __s();`);
  return f(...adlar.map((a) => enj[a]));
}

// Sahte Gmail: her çağrı sayılır, alıcı ve konu çözülür.
function sahteGmail() {
  const giden = [];
  const fetch = async (url, opt) => {
    if (String(url).includes(GMAIL)) {
      const raw = JSON.parse(opt.body).raw.replace(/-/g, "+").replace(/_/g, "/");
      const metin = decodeURIComponent(escape(atob(raw)));
      giden.push({ to: metin.match(/^To: (.*)$/m)[1], konu: metin.match(/^Subject: (.*)$/m)[1] });
      return { ok: true, status: 200, json: async () => ({ id: "g" + giden.length }), text: async () => "" };
    }
    giden.push({ disUrl: String(url) });
    return { ok: true, status: 200, json: async () => ({}), text: async () => "" };
  };
  return { giden, fetch };
}

// Sahte Supabase: satırları süzer, yazımları tabloya ekler ve kaydeder.
function sahteVt(tablolar) {
  const kayit = { yazim: [] };
  let n = 0;
  const from = (t) => {
    const q = { islem: "select", sz: [], veri: null, head: false };
    const sat = () => (tablolar[t] ?? []).filter((r) => q.sz.every(([k, v, op]) =>
      op === "in" ? v.includes(r[k]) : op === "is" ? (r[k] ?? null) === v : op === "neq" ? r[k] !== v : r[k] === v));
    const bitir = () => {
      if (q.islem === "select") return null;
      kayit.yazim.push({ t, islem: q.islem, veri: q.veri, sz: q.sz.map((x) => [...x]) });
      if (q.islem === "insert") {
        const satirlar = (Array.isArray(q.veri) ? q.veri : [q.veri]).map((v) => ({ id: `${t}-${++n}`, ...v }));
        (tablolar[t] ??= []).push(...satirlar);
        return { data: satirlar[0], error: null };
      }
      const hedef = sat();
      for (const r of hedef) Object.assign(r, q.veri);
      return { data: hedef[0] ?? null, error: null };
    };
    Object.assign(q, {
      select(_k, o) { q.head = !!o?.head; return q; },
      eq(k, v) { q.sz.push([k, v, "eq"]); return q; }, in(k, v) { q.sz.push([k, v, "in"]); return q; },
      is(k, v) { q.sz.push([k, v, "is"]); return q; }, neq(k, v) { q.sz.push([k, v, "neq"]); return q; },
      gte() { return q; }, order() { return q; }, limit() { return q; },
      update(v) { q.islem = "update"; q.veri = v; return q; }, insert(v) { q.islem = "insert"; q.veri = v; return q; },
      async maybeSingle() { const y = bitir(); if (y) return y; return { data: sat()[0] ?? null, error: null }; },
      async single() { return q.maybeSingle(); },
      then(ok, ret) {
        const y = bitir();
        const r = y ?? { data: q.head ? null : sat(), count: sat().length, error: null };
        return Promise.resolve(r).then(ok, ret);
      },
    });
    return q;
  };
  return { kayit, tablolar, admin: { from } };
}

const PL = { addressComponents: [{ shortText: "TR", longText: "TR", types: ["country", "political"] }] };
const LEAD = { id: "L1", owner_id: "O1", business_name: "Örnek Firma", email: "info@ornekfirma.com.tr",
  website: "https://ornekfirma.com.tr", raw: PL, source: "google_places", contact_name: null };
const KANAL = { id: "C1", owner_id: "O1", type: "email", system_id: null, status: "connected", active: true,
  identifier: "sahip@ornekisletme.com.tr", credentials: { access_token: "x" }, created_at: new Date().toISOString() };
const DENETIM = { owner_id: "O1", lead_id: "L1", status: "ok", fetched_at: new Date().toISOString() };
const tazeVt = (ek = {}) => sahteVt({ leads: [{ ...LEAD }], channels: [{ ...KANAL }], site_audits: [{ ...DENETIM }],
  batches: [], batch_leads: [], messages: [], ...ek });
const GIRDI = { lead_id: "L1", subject: "Örnek Firma için kısa not", body: "Merhaba,\n\nSitenizde bir arıza gördük." };

function sendEmail(kaynak, gmail, ek = {}) {
  return derle(`return async function (input: any, ctx: any) {${blokCikar(kaynak, 'case "recla_send_email": {').govde}}`, {
    planAllowsChannel: () => true, leadAdresKapisi: U.leadAdresKapisi, extractRealCorporateDomain: ALAN,
    uyumKaydiniAl: async () => ({}), iysKapisi: () => ({ gecer: true }), retVerdiMi: async () => false,
    gateCheck: (row) => (row ? { gecer: true } : { gecer: false, sebep: "denetim yok" }),
    sendViaReclaInfra: async () => ({ content: "Ayarlar → Mail Kanalım → Gmail bağla", isError: true }),
    TEK_EPOSTA_PARTI_ONEKI, konuyaOnekEkle: (x) => x, appendCtaToBody: (b) => b, govdeyeImzaEkle: (b) => b,
    retTokenAl: async () => "t", refreshGoogleAccessToken: async () => null, unescape, btoa,
    fetch: gmail.fetch, ...ek,
  });
}
const dispatchEmailBatch = (gmail) => derle(`${blokCikar(INDEX, "async function dispatchEmailBatch(").tam}\nreturn dispatchEmailBatch;`, {
  uyumKaydiniAl: async () => ({}), iysKapisi: () => ({ gecer: true }), retVerdiMi: async () => false,
  leadAdresKapisi: U.leadAdresKapisi, extractRealCorporateDomain: ALAN,
  konuyaOnekEkle: (x) => x, ctaTazele: (m) => ({ degisti: false, metin: m }), appendCtaToBody: (b) => b,
  govdeyeImzaEkle: (b) => b, retTokenAl: async () => "t", refreshGoogleAccessTokenDetayli: async () => ({}),
  refreshGoogleAccessToken: async () => null, fetch: gmail.fetch,
});
const dispatchBatchById = (disp) => derle(`${blokCikar(INDEX, "async function dispatchBatchById(").tam}\nreturn dispatchBatchById;`, {
  onayAlani: () => ({}), dispatchEmailBatch: disp,
  dispatchWhatsAppBatch: async () => { throw new Error("WA dağıtımına düştü"); },
  dispatchInstagramBatch: async () => { throw new Error("IG dağıtımına düştü"); },
});
const approveBatch = (kaynak, gmail) => derle(`return async function (input: any, ctx: any) {${blokCikar(kaynak, 'case "recla_approve_batch": {').govde}}`, {
  uyumKaydiniAl: async () => ({}), iysKapisi: () => ({ gecer: true }), sohbetOnayiReddedilirMi, fetch: gmail.fetch,
});
const ctx = (vt, meta = {}) => ({ admin: vt.admin, owner: { id: "O1", plan: "pro", meta }, n8nBase: "https://n8n.ornek.invalid" });

// Sert sınır (metin kapısı): araç gövdesinde Gmail'e çıkan hiçbir çağrı yok, taslak kuyruğa düşer.
function tekEpostaKapisi(kaynak) {
  const g = blokCikar(kaynak, 'case "recla_send_email": {').govde;
  const sebep = [];
  if (g.includes(GMAIL)) sebep.push("Gmail gönderim adresi");
  if (/\bfetch\s*\(/.test(g)) sebep.push("fetch çağrısı");
  if (/status:\s*"sent"/.test(g)) sebep.push("'sent' yazımı");
  if (!/status:\s*"awaiting_approval"/.test(g)) sebep.push("awaiting_approval yok");
  if (!g.includes("TEK_EPOSTA_PARTI_ONEKI")) sebep.push("tek e-posta öneki yok");
  const o = blokCikar(kaynak, 'case "recla_approve_batch": {').govde;
  if (!/sohbetOnayiReddedilirMi\(/.test(o)) sebep.push("sohbet onayı reddi yok");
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
  assert.ok(b.name.startsWith(TEK_EPOSTA_PARTI_ONEKI));
  assert.deepEqual(vt.tablolar.batch_leads.map((x) => [x.batch_id, x.lead_id]), [[b.id, "L1"]]);
  assert.equal(vt.tablolar.messages.length, 1);
  const m = vt.tablolar.messages[0];
  assert.equal(m.status, "drafted");
  assert.equal(m.direction, "out");
  assert.equal(m.content, `Subject: ${GIRDI.subject}\n\n${GIRDI.body}`);
  assert.equal(vt.kayit.yazim.filter((y) => y.veri?.status === "sent").length, 0);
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
  for (const kanal of [null, { ...KANAL, status: "disconnected" }, { ...KANAL, active: false }]) {
    const gmail = sahteGmail();
    const vt = tazeVt({ channels: kanal ? [kanal] : [] });
    const r = await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
    assert.equal(r.isError, true);
    assert.match(r.content, /Gmail bağla/);
    assert.equal(gmail.giden.length, 0);
    assert.equal(vt.kayit.yazim.length, 0);
  }
});

test("onaylı kayıtla (Onay ekranı dokunuşu → dispatchBatchById): gönderim 1, alıcı lead, konu taslaktan", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
  assert.equal(gmail.giden.length, 0);
  const parti = vt.tablolar.batches[0];
  const sonuc = await dispatchBatchById(dispatchEmailBatch(gmail))(vt.admin, { id: "O1" }, parti, null, "U1");
  assert.equal(sonuc.sent, 1, JSON.stringify(sonuc.errors));
  assert.equal(gmail.giden.length, 1);
  assert.equal(gmail.giden[0].to, LEAD.email);
  const konu = decodeURIComponent(escape(atob(gmail.giden[0].konu.replace(/^=\?UTF-8\?B\?|\?=$/g, ""))));
  assert.equal(konu, GIRDI.subject);
  assert.equal(parti.status, "approved");
  assert.equal(vt.tablolar.messages[0].status, "sent");
});

test("sohbet onayı (recla_approve_batch) tek e-posta partisini göndermez; öteki partiler eskisi gibi", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  await sendEmail(INDEX, gmail)(GIRDI, ctx(vt));
  const parti = vt.tablolar.batches[0];
  const r = await approveBatch(INDEX, gmail)({ batch_id: parti.id }, ctx(vt));
  assert.equal(r.isError, true);
  assert.match(r.content, /sohbetten onaylanmaz/);
  assert.equal(parti.status, "awaiting_approval");
  assert.equal(gmail.giden.length, 0, "n8n/Gmail'e istek gitti");
  assert.equal(vt.kayit.yazim.filter((y) => y.islem === "update").length, 0);

  vt.tablolar.batches.push({ id: "B-TOPLU", owner_id: "O1", name: "email batch 2026-10-19", status: "awaiting_approval" });
  const r2 = await approveBatch(INDEX, gmail)({ batch_id: "B-TOPLU" }, ctx(vt));
  assert.equal(r2.isError, false, r2.content);
  assert.equal(vt.tablolar.batches.find((b) => b.id === "B-TOPLU").status, "approved");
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

test("kapı: güncel kod GEÇER; KIRMIZI örnekler (eski doğrudan gönderim geri gelir · sohbet reddi silinir) RET", async () => {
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
  assert.equal(gmail.giden.length, 1, "kırmızı örnek gerçekten gönderiyor olmalı (sınama sınanır)");
  // Kırmızı 2: sohbet onayı reddi silinir.
  const retsiz = INDEX.replace("if (sohbetOnayiReddedilirMi(onayOncesi)) {", "if (false) {");
  const k2 = tekEpostaKapisi(retsiz);
  assert.equal(k2.gecer, false);
  assert.ok(k2.sebep.includes("sohbet onayı reddi yok"));
  // Kırmızı 3: taslak yerine 'sent' yazımı (eski sandbox kaydı).
  const sentli = INDEX.replace('content: `Subject: ${subjectRaw}\\n\\n${bodyRaw}`,\n          status: "drafted",',
    'content: `Subject: ${subjectRaw}\\n\\n${bodyRaw}`,\n          status: "sent",');
  assert.notEqual(sentli, INDEX);
  assert.equal(tekEpostaKapisi(sentli).gecer, false);
});

test("sohbetOnayiReddedilirMi: yalnız tek e-posta öneki", () => {
  assert.equal(sohbetOnayiReddedilirMi({ name: `${TEK_EPOSTA_PARTI_ONEKI} 2026-10-19T00:00:00Z` }), true);
  for (const p of [null, undefined, {}, { name: null }, { name: "email batch 2026" }, { name: `x ${TEK_EPOSTA_PARTI_ONEKI}` }]) {
    assert.equal(sohbetOnayiReddedilirMi(p), false, JSON.stringify(p));
  }
});

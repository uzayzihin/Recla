// Onay kapısı sınamalarının ortak düzeneği (test/send-email-onay · test/onay-ef). Koşucu yalnız *.test.mjs koşar.
//
// claude-proxy index.ts'ten dallar METİN olarak kesilir, node:module stripTypeScriptTypes ile JS'e çevrilir ve
// sahte Supabase + sahte fetch (Gmail/n8n sayacı) ile koşar. Ağ 0. parti_onay_gecerli / parti_onay_ver burada
// 0108 göçünün AYNI kuralıyla taklit edilir (en son onay satırı · metin özeti); veritabanı davranışı ayrıca
// supabase/tests/parti_onay_sinama.sql'de gerçek Postgres'te sınanır.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { stripTypeScriptTypes } from "node:module";

export const U = await import(new URL("../supabase/functions/claude-proxy/uyum.js", import.meta.url).href);
export const OK = await import(new URL("../supabase/functions/claude-proxy/onay-kapisi.js", import.meta.url).href);
export const INDEX = readFileSync(new URL("../supabase/functions/claude-proxy/index.ts", import.meta.url), "utf8");
export const GMAIL = "gmail.googleapis.com/gmail/v1/users/me/messages/send";

export function blokCikar(kaynak, bas) {
  const i0 = kaynak.indexOf(bas);
  assert.ok(i0 >= 0, `${bas} bulunamadı`);
  const g = kaynak.indexOf("{", i0 + bas.length - 1);
  let d = 0, i = g;
  for (; i < kaynak.length; i++) { if (kaynak[i] === "{") d++; else if (kaynak[i] === "}") { d--; if (d === 0) break; } }
  return { tam: kaynak.slice(i0, i + 1), govde: kaynak.slice(g + 1, i) };
}
export const ALAN = (() => {
  const bas = INDEX.indexOf("const NON_CORPORATE_DOMAINS = ");
  const set = INDEX.slice(bas, INDEX.indexOf("]);", bas) + 3);
  const fn = blokCikar(INDEX, "function extractRealCorporateDomain(").tam;
  return new Function(`${stripTypeScriptTypes(`function __s() {\n${set}\n${fn}\nreturn extractRealCorporateDomain;\n}`)}\nreturn __s();`)();
})();
export function derle(kod, enj) {
  const adlar = Object.keys(enj);
  const f = new Function(...adlar, `${stripTypeScriptTypes(`function __s() {\n${kod}\n}`)}\nreturn __s();`);
  return f(...adlar.map((a) => enj[a]));
}

// Sahte dış dünya: Gmail gönderimi ve öteki her istek (n8n · WA işçisi · Graph) sayılır.
export function sahteGmail() {
  const giden = [];
  const fetch = async (url, opt) => {
    if (String(url).includes(GMAIL)) {
      const raw = JSON.parse(opt.body).raw.replace(/-/g, "+").replace(/_/g, "/");
      const metin = decodeURIComponent(escape(atob(raw)));
      giden.push({ to: metin.match(/^To: (.*)$/m)[1], konu: metin.match(/^Subject: (.*)$/m)[1], metin });
      return { ok: true, status: 200, json: async () => ({ id: "g" + giden.length }), text: async () => "" };
    }
    giden.push({ disUrl: String(url) });
    return { ok: true, status: 200, json: async () => ({}), text: async () => "" };
  };
  return { giden, fetch, gmail: () => giden.filter((g) => g.to).length };
}

// 0108 taklidi: partinin giden iletileri (id · lead_id · content) id sırasıyla → sha256.
export function metinOzeti(tablolar, partiId) {
  const ms = (tablolar.messages ?? []).filter((m) => m.batch_id === partiId && m.direction === "out")
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((m) => ({ id: m.id, lead_id: m.lead_id ?? null, content: m.content }));
  return ms.length ? createHash("sha256").update(JSON.stringify(ms)).digest("hex") : null;
}
let sira = 0;
function partiOnayGecerli(tablolar, partiId) {
  const parti = (tablolar.batches ?? []).find((b) => b.id === partiId);
  if (!parti) return { izin: false, sebep: "parti_yok" };
  const r = (tablolar.approvals ?? []).filter((a) => a.subject_type === "batches" && a.subject_id === partiId && a.owner_id === parti.owner_id)
    .sort((a, b) => b.sira - a.sira)[0];
  const h = metinOzeti(tablolar, partiId);
  if (!r) return { izin: false, sebep: "onay_kaydi_yok" };
  if (r.status !== "approved") return { izin: false, sebep: "onaylanmadi_" + r.status };
  if (!h || h !== r.content_hash) return { izin: false, sebep: "metin_degisti" };
  return { izin: true, sebep: "onaylandi" };
}
// Sahibin oturumuyla parti_onay_ver (Onay ekranı dokunuşu).
export function onayVer(tablolar, partiId, sahipUid = "U1") {
  const parti = (tablolar.batches ?? []).find((b) => b.id === partiId);
  if (!parti) return "bulunamadi";
  if (parti.status === "cancelled") return "iptal";
  const h = metinOzeti(tablolar, partiId);
  if (!h) return "bos_parti";
  (tablolar.approvals ??= []).push({ id: "A" + (++sira), owner_id: parti.owner_id, kind: "message_batch", subject_type: "batches",
    subject_id: partiId, status: "approved", decided_by: sahipUid, decided_at: new Date().toISOString(), content_hash: h, sira });
  return "onaylandi";
}

// Sahte Supabase: satırları süzer, yazımları tabloya ekler ve kaydeder; rpc parti_onay_gecerli taklidi.
export function sahteVt(tablolar) {
  const kayit = { yazim: [], rpc: [] };
  let n = 0;
  const from = (t) => {
    const q = { islem: "select", sz: [], veri: null, head: false, kolon: "*" };
    const sat = () => (tablolar[t] ?? []).filter((r) => q.sz.every(([k, v, op]) =>
      op === "in" ? v.includes(r[k]) : op === "is" ? (r[k] ?? null) === v : op === "neq" ? r[k] !== v : r[k] === v));
    // B1 (denetçi #201): istenen sütunlar YANSITILIR — select listesinden düşen alan satırda yoktur (PostgREST gibi).
    const yansit = (r) => {
      if (!r || q.kolon === "*" || q.kolon == null) return r;
      const o = {};
      for (const k of String(q.kolon).split(",").map((x) => x.trim()).filter(Boolean)) if (k in r) o[k] = r[k];
      return o;
    };
    const bitir = () => {
      if (q.islem === "select") return null;
      kayit.yazim.push({ t, islem: q.islem, veri: q.veri, sz: q.sz.map((x) => [...x]) });
      if (q.islem === "insert") {
        const satirlar = (Array.isArray(q.veri) ? q.veri : [q.veri]).map((v) => ({ id: `${t}-${String(++n).padStart(3, "0")}`, ...v }));
        (tablolar[t] ??= []).push(...satirlar);
        return { data: yansit(satirlar[0]), error: null };
      }
      const hedef = sat();
      for (const r of hedef) Object.assign(r, q.veri);
      return { data: yansit(hedef[0] ?? null), error: null };
    };
    Object.assign(q, {
      select(k, o) { q.kolon = k ?? "*"; q.head = !!o?.head; return q; },
      eq(k, v) { q.sz.push([k, v, "eq"]); return q; }, in(k, v) { q.sz.push([k, v, "in"]); return q; },
      is(k, v) { q.sz.push([k, v, "is"]); return q; }, neq(k, v) { q.sz.push([k, v, "neq"]); return q; },
      gte() { return q; }, lte() { return q; }, order() { return q; }, limit() { return q; },
      update(v) { q.islem = "update"; q.veri = v; return q; }, insert(v) { q.islem = "insert"; q.veri = v; return q; },
      async maybeSingle() { const y = bitir(); if (y) return y; return { data: yansit(sat()[0] ?? null), error: null }; },
      async single() { return q.maybeSingle(); },
      then(ok, ret) {
        const y = bitir();
        const r = y ?? { data: q.head ? null : sat().map(yansit), count: sat().length, error: null };
        return Promise.resolve(r).then(ok, ret);
      },
    });
    return q;
  };
  const rpc = async (ad, arg) => {
    kayit.rpc.push(ad);
    if (ad === "parti_onay_gecerli") return { data: [partiOnayGecerli(tablolar, arg.p_batch_id)], error: null };
    return { data: null, error: null };
  };
  return { kayit, tablolar, admin: { from, rpc } };
}

// İşletmenin yasal kimliği (owner_compliance) — §EP yasal ek bundan kurulur. Uydurma örnek, kişisel veri yok.
export const UYUM = { owner_id: "O1", legal_name: "Örnek İşletme Ltd. Şti.", mersis_no: "0000000000000001",
  address: "Örnek Mah. Örnek Sok. No:1 İstanbul", contact_phone: "0212 000 00 00", unsub_base_url: "https://recla.app/ret", iys_status: "approved" };
export const retAnahtari = (leadId) => `tok-${leadId}`;
export const PL = { addressComponents: [{ shortText: "TR", longText: "TR", types: ["country", "political"] }] };
export const LEAD = { id: "L1", owner_id: "O1", business_name: "Örnek Firma", email: "info@ornekfirma.com.tr",
  website: "https://ornekfirma.com.tr", raw: PL, source: "google_places", contact_name: null, short_id: 7, system_id: null, status: "discovered" };
export const KANAL = { id: "C1", owner_id: "O1", type: "email", system_id: null, status: "connected", active: true,
  identifier: "sahip@ornekisletme.com.tr", credentials: { access_token: "x" }, created_at: new Date().toISOString() };
export const DENETIM = { owner_id: "O1", lead_id: "L1", status: "ok", fetched_at: new Date().toISOString() };
export const tazeVt = (ek = {}) => sahteVt({ leads: [{ ...LEAD }], channels: [{ ...KANAL }], site_audits: [{ ...DENETIM }],
  owners: [{ id: "O1", auth_user_id: "U1", business_name: "Örnek İşletme", plan: "pro", meta: {} }],
  batches: [], batch_leads: [], messages: [], approvals: [], ...ek });

// Gerçek dağıtıcılar (onay kapısı + adres/İYS/ret kapıları kaynaktan), dış dünya sahte.
export function dagiticilar(gmail, ek = {}) {
  const ortak = {
    uyumKaydiniAl: async () => ({ ...UYUM }), iysKapisi: () => ({ gecer: true }), retVerdiMi: async () => false,
    leadAdresKapisi: U.leadAdresKapisi, extractRealCorporateDomain: ALAN, partiOnayIzni: OK.partiOnayIzni,
    onayliEpostaAc: U.onayliEpostaAc, epostaGunlukSinir: OK.epostaGunlukSinir, sonrakiPencere: OK.sonrakiPencere,
    konuyaOnekEkle: U.konuyaOnekEkle, ctaTazele: (m) => ({ degisti: false, metin: m }), appendCtaToBody: (b) => b,
    govdeyeImzaEkle: U.govdeyeImzaEkle, retTokenAl: async (_a, leadId) => retAnahtari(leadId), refreshGoogleAccessTokenDetayli: async () => ({}),
    refreshGoogleAccessToken: async () => null, fetch: gmail.fetch, unescape, btoa,
    Deno: { env: { get: () => null } }, ...ek,
  };
  const email = derle(`${blokCikar(INDEX, "async function dispatchEmailBatch(").tam}\nreturn dispatchEmailBatch;`, ortak);
  const ig = derle(`${blokCikar(INDEX, "async function dispatchInstagramBatch(").tam}\nreturn dispatchInstagramBatch;`, ortak);
  const wa = derle(`${blokCikar(INDEX, "async function dispatchWhatsAppBatch(").tam}\nreturn dispatchWhatsAppBatch;`, {
    ...ortak, dispatchWhatsAppBaileys: async () => { gmail.giden.push({ disUrl: "wa-isci" }); return { sent: 1 }; } });
  const byId = derle(`${blokCikar(INDEX, "async function dispatchBatchById(").tam}\nreturn dispatchBatchById;`, {
    onayAlani: (u) => (u ? { approved_by: u } : {}), dispatchEmailBatch: email, dispatchInstagramBatch: ig, dispatchWhatsAppBatch: wa,
    gonderimSonucuDurumu: OK.gonderimSonucuDurumu });
  return { email, ig, wa, byId };
}

export const ctx = (vt, meta = {}) => ({ admin: vt.admin, owner: { id: "O1", plan: "pro", meta, auth_user_id: "U1" }, n8nBase: "https://n8n.ornek.invalid" });

export function arac(kaynak, ad, gmail, ek = {}) {
  return derle(`return async function (input: any, ctx: any) {${blokCikar(kaynak, `case "${ad}": {`).govde}}`, {
    planAllowsChannel: () => true, leadAdresKapisi: U.leadAdresKapisi, extractRealCorporateDomain: ALAN,
    uyumKaydiniAl: async () => ({ ...UYUM }), iysKapisi: () => ({ gecer: true }), retVerdiMi: async () => false,
    onayaHazirEposta: U.onayaHazirEposta,
    gateCheck: (row) => (row ? { gecer: true } : { gecer: false, sebep: "denetim yok" }),
    sendViaReclaInfra: async () => ({ content: "Ayarlar → Mail Kanalım → Gmail bağla", isError: true }),
    TEK_EPOSTA_PARTI_ONEKI: OK.TEK_EPOSTA_PARTI_ONEKI, ONAY_EKRANI_ADRESI: OK.ONAY_EKRANI_ADRESI,
    konuyaOnekEkle: U.konuyaOnekEkle, appendCtaToBody: (b) => b, govdeyeImzaEkle: U.govdeyeImzaEkle,
    retTokenAl: async (_a, leadId) => retAnahtari(leadId), refreshGoogleAccessToken: async () => null, unescape, btoa,
    fetch: gmail.fetch, ...ek,
  });
}

// Elle gönderim ucu (/owner/manual-send): sahibin kendi yazıp dokunduğu ileti.
export function elleGonderim(vt, gmail, { kararVer = (id) => onayVer(vt.tablolar, id), ek = {} } = {}) {
  const d = dagiticilar(gmail, ek);
  const g = blokCikar(INDEX, 'if (path === "owner" && segments[1] === "manual-send") {').govde;
  const userClient = {
    auth: { getUser: async () => ({ data: { user: { id: "U1" } }, error: null }) },
    rpc: async (ad, arg) => (ad === "parti_onay_ver" ? { data: kararVer(arg.p_batch_id), error: null } : { data: null, error: null }),
  };
  return derle(`return async function (authHeader: any, body: any) {\n${g}\n}`, {
    createClient: () => userClient, SUPABASE_URL: "https://ornek.invalid", SERVICE_KEY: "x",
    yoneticiIstemci: () => vt.admin, json: (o) => ({ durum: 200, govde: o }), err: (m, c = 400) => ({ durum: c, hata: m }),
    dispatchEmailBatch: d.email, dispatchInstagramBatch: d.ig, dispatchBatchById: d.byId, onayAlani: (u) => ({ approved_by: u }),
    elleGonderimKapisi: OK.elleGonderimKapisi, metinMuhru: OK.metinMuhru, gonderimSonucuDurumu: OK.gonderimSonucuDurumu,
    uyumKaydiniAl: async () => ({ ...UYUM }), onayaHazirEposta: U.onayaHazirEposta,
  });
}

// Onay ekranının ucu (/approve-batch): sahibin oturumu → parti_onay_ver → dağıtım.
export function onayEkrani(vt, gmail, { kararVer = (id) => onayVer(vt.tablolar, id), ek = {} } = {}) {
  const d = dagiticilar(gmail, ek);
  const userClient = {
    auth: { getUser: async () => ({ data: { user: { id: "U1" } }, error: null }) },
    rpc: async (ad, arg) => (ad === "parti_onay_ver" ? { data: kararVer(arg.p_batch_id), error: null } : { data: null, error: { message: "yok" } }),
  };
  return derle(`${blokCikar(INDEX, "async function handleApproveBatch(").tam}\nreturn handleApproveBatch;`, {
    createClient: () => userClient, SUPABASE_URL: "https://ornek.invalid", SERVICE_KEY: "x",
    yoneticiIstemci: () => vt.admin, json: (o) => ({ durum: 200, govde: o }), err: (m, c = 400) => ({ durum: c, hata: m }),
    Deno: { env: { get: () => null } }, dispatchBatchById: d.byId, onayAlani: (u) => ({ approved_by: u }),
  });
}

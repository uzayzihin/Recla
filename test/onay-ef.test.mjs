// =============================================================================
// KİKS §EF · bütün dış ileti yolları tek kapıdan: parti → awaiting_approval → Onay ekranı dokunuşu →
// approvals satırı (kim · zaman · metin özeti) → gönderim. Sohbetten ya da WA'dan gelen komut onay sayılmaz.
//   node --test test/onay-ef.test.mjs
//
// EF5: dört kırmızı (WA komutu · sohbet onayı · onay kaydı olmadan gönderim · metin onaydan sonra değişti)
// + bir yeşil (onaylı aynı metin → 1). Veritabanı tarafı (0108 tetikleyici · RPC'ler) gerçek Postgres'te:
// supabase/tests/parti_onay_sinama.sql (calistir.sh). Düzenek: test/_onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  INDEX, OK, U, UYUM, LEAD, retAnahtari, blokCikar, derle, sahteGmail, tazeVt, onayVer, dagiticilar, ctx, arac,
} from "./_onay-duzenek.mjs";

// Taslak parti kur (Onay ekranında görünen hâl).
// §EP: taslak onaya hazır kurulur (önekli konu + gövde + yer tutuculu yasal ek).
const hazir = (govde, konu = "Örnek") => U.onayaHazirEposta(konu, govde, UYUM);
function taslakParti(vt, { id = "B1", kanal = "C1", icerik = [hazir("Merhaba")] } = {}) {
  vt.tablolar.batches.push({ id, owner_id: "O1", channel_id: kanal, name: "email batch", status: "awaiting_approval" });
  icerik.forEach((c, i) => {
    const leadId = i === 0 ? "L1" : `L${i + 1}`;
    if (i > 0) vt.tablolar.leads.push({ ...LEAD, id: leadId, short_id: 7 + i });
    vt.tablolar.batch_leads.push({ batch_id: id, lead_id: leadId });
    vt.tablolar.messages.push({ id: `M-${id}-${i}`, owner_id: "O1", batch_id: id, lead_id: leadId, channel_id: kanal,
      direction: "out", content: c, status: "drafted" });
  });
  return vt.tablolar.batches.find((b) => b.id === id);
}

// Onay ekranının ucu (/approve-batch): sahibin oturumu → parti_onay_ver → dağıtım.
function onayEkrani(vt, gmail, { kararVer = (id) => onayVer(vt.tablolar, id) } = {}) {
  const d = dagiticilar(gmail);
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

// WA komutu dalı (/mesaj N "...") — gelen WhatsApp mesajı.
function waKomutu(kaynak) {
  const g = blokCikar(kaynak, "} else if (/^\\/mesaj\\s+(\\d+)\\s+/i.test(trimmedText)) {").govde;
  return derle(`return async function (trimmedText: string, admin: any, ownerByWa: any) { let cmdReply: any = null;\n${g}\nreturn cmdReply; }`, {
    ONAY_EKRANI_ADRESI: OK.ONAY_EKRANI_ADRESI, onayaHazirEposta: U.onayaHazirEposta, uyumKaydiniAl: async () => ({ ...UYUM }),
    dispatchEmailBatch: async () => { throw new Error("WA komutu dağıtıcıyı çağırdı"); },
  });
}

// Elle gönderim ucu (/owner/manual-send): sahibin kendi yazıp dokunduğu ileti.
function elleGonderim(vt, gmail, { kararVer = (id) => onayVer(vt.tablolar, id), ek = {} } = {}) {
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
    elleGonderimKapisi: OK.elleGonderimKapisi, metinMuhru: OK.metinMuhru,
    uyumKaydiniAl: async () => ({ ...UYUM }), onayaHazirEposta: U.onayaHazirEposta,
  });
}

test("EF2 KIRMIZI · WA komutu (/mesaj N): gönderim 0, parti awaiting_approval, iş ortağına Onay ekranı bağlantısı", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const yanit = await waKomutu(INDEX)('/mesaj 7 "Merhaba, kısa bir not"', vt.admin, { id: "O1", meta: {} });
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.tablolar.batches.length, 1);
  assert.equal(vt.tablolar.batches[0].status, "awaiting_approval", "WA komutu partiyi onayladı");
  assert.equal(vt.tablolar.messages[0].status, "drafted");
  // §EP3: taslak onay ekranının göstereceği tam metinle (önekli konu + gövde + yer tutuculu yasal ek).
  assert.equal(vt.tablolar.messages[0].content, U.onayaHazirEposta(`${LEAD.business_name} — mesaj`, "Merhaba, kısa bir not", UYUM));
  assert.equal(vt.tablolar.approvals.length, 0, "WA komutu onay kaydı yazdı");
  assert.ok(yanit.includes(OK.ONAY_EKRANI_ADRESI), yanit);
  assert.match(yanit, /GÖNDERİLMEDİ/);
  assert.ok(!yanit.includes(LEAD.email), "yanıt adresi taşıyor");
  assert.equal(vt.kayit.yazim.filter((y) => y.t === "batches" && y.veri?.status === "approved").length, 0);
});

test("EF3 KIRMIZI · sohbetten onay (recla_approve_batch): gönderim 0, durum değişmez; recla_send_reply/batch yalnız taslak", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  const r = await arac(INDEX, "recla_approve_batch", gmail)({ batch_id: parti.id }, ctx(vt));
  assert.ok(r.content.includes(OK.ONAY_EKRANI_ADRESI));
  assert.equal(parti.status, "awaiting_approval");
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.kayit.yazim.length, 0);
  // recla_send_reply: taslak kurar, gönderim yok, onay kaydı yok.
  const rr = await arac(INDEX, "recla_send_reply", gmail)({ lead_id: "L1", content: "Teşekkürler" }, ctx(vt));
  assert.equal(rr.isError, false);
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.tablolar.batches.at(-1).status, "awaiting_approval");
  assert.equal(vt.tablolar.messages.at(-1).status, "drafted");
  assert.equal(vt.tablolar.approvals.length, 0);
  // recla_send_batch gövdesinde dışarı çıkan çağrı yok (taslak yazımı model çağrısı dışında yerel).
  const sb = blokCikar(INDEX, 'case "recla_send_batch": {').govde;
  assert.ok(!/gmail\/v1|batch-fire|dispatch\w*Batch\(/.test(sb), "recla_send_batch gönderim yolu taşıyor");
  assert.ok(!/status:\s*"approved"/.test(sb));
});

test("EF4 KIRMIZI · onay kaydı olmadan gönderim 0 — e-posta · Instagram · WhatsApp dağıtıcılarının üçü de", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  parti.status = "approved"; // durum tek başına kanıt değil
  const d = dagiticilar(gmail);
  const e = await d.email(vt.admin, parti, vt.tablolar.channels[0], { id: "O1" });
  const i = await d.ig(vt.admin, parti, { ...vt.tablolar.channels[0], type: "instagram" }, { id: "O1" });
  const w = await d.wa(vt.admin, parti, "https://n8n.ornek.invalid");
  for (const [ad, s] of [["email", e], ["instagram", i], ["whatsapp", w]]) {
    assert.equal(s.sent, 0, ad);
    assert.match(s.errors[0], /onay kapısı: onay_kaydi_yok/, ad);
  }
  assert.equal(gmail.giden.length, 0, "onay kaydı yokken dışarı istek gitti");
  assert.deepEqual(vt.kayit.rpc, ["parti_onay_gecerli", "parti_onay_gecerli", "parti_onay_gecerli"]);
  // Kapı RPC'si okunamazsa da RET (varsayılan kapalı).
  for (const r of [null, { error: { message: "x" } }, { data: [] }, { data: [{ izin: "true" }] }, { data: [{ izin: false, sebep: "metin_degisti" }] }]) {
    assert.equal(OK.partiOnayIzni(r).izin, false, JSON.stringify(r));
  }
  assert.deepEqual(OK.partiOnayIzni({ data: [{ izin: true, sebep: "onaylandi" }] }), { izin: true, sebep: "onaylandi" });
});

test("EF4 KIRMIZI · metin onaydan sonra değişti → gönderim 0, yeniden onayla 1", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  const ekran = onayEkrani(vt, gmail);
  // Onay ekranı onayı yazar ama dağıtımı burada bekletiriz: önce kayıt, sonra metin değişir, sonra yeniden deneme.
  assert.equal(onayVer(vt.tablolar, parti.id), "onaylandi");
  vt.tablolar.messages[0].content = vt.tablolar.messages[0].content.replace("Merhaba", "Merhaba — onaydan sonra değişti");
  const d = dagiticilar(gmail);
  const r = await d.byId(vt.admin, { id: "O1" }, parti, null, "U1");
  assert.equal(r.sent, 0);
  assert.match(r.errors[0], /metin_degisti/);
  assert.equal(gmail.giden.length, 0, "değişen metin onaysız gitti");
  // Yeniden onay (Onay ekranı dokunuşu) → yeni kayıt → gönderim 1.
  const cevap = await ekran(new Request("https://x.invalid"), { batch_id: parti.id }, "Bearer t");
  assert.equal(cevap.govde.batches[0].sent, 1, JSON.stringify(cevap));
  assert.equal(gmail.gmail(), 1);
  assert.equal(vt.tablolar.approvals.length, 2);
});

test("EF5 YEŞİL · Onay ekranı dokunuşu: approvals'a kim · zaman · metin özeti → aynı metin → gönderim 1", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  const cevap = await onayEkrani(vt, gmail)(new Request("https://x.invalid"), { batch_id: parti.id }, "Bearer t");
  assert.equal(cevap.durum, 200, JSON.stringify(cevap));
  assert.equal(cevap.govde.batches[0].sent, 1, JSON.stringify(cevap.govde));
  assert.equal(gmail.gmail(), 1);
  assert.equal(gmail.giden[0].to, LEAD.email);
  const a = vt.tablolar.approvals;
  assert.equal(a.length, 1);
  assert.equal(a[0].subject_type, "batches");
  assert.equal(a[0].kind, "message_batch");
  assert.equal(a[0].decided_by, "U1");
  assert.ok(a[0].decided_at);
  assert.match(a[0].content_hash, /^[0-9a-f]{64}$/);
});

test("Onay ekranı: onay kaydı yazılamazsa dağıtım 0 (kayıt kanıttır, düğme değil)", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  for (const karar of ["giris_yok", "muhur_uyusmuyor", null]) {
    const cevap = await onayEkrani(vt, gmail, { kararVer: () => karar })(new Request("https://x.invalid"), { batch_id: parti.id }, "Bearer t");
    assert.deepEqual(cevap.govde.batches, [], String(karar));
    assert.equal(cevap.govde.not_approved.length, 1);
  }
  assert.equal(gmail.giden.length, 0);
  assert.equal(parti.status, "awaiting_approval");
});

// ── KİKS §EK · elle gönderim: görülen metin + açık dokunuş + onay kaydı ──
const ELLE_GOVDE = "Merhaba, Perşembe 14:00'te uygun musunuz?";
const ELLE = U.onayaHazirEposta(`${LEAD.business_name} — mesaj`, ELLE_GOVDE, UYUM); // onay penceresinin gösterdiği tam metin
// İstemci yazdığı gövdeyi + ekranda gösterdiği TAM metnin mührünü yollar; gönderilecek metni sunucu kurar.
const elleIstek = async (ek = {}) => ({ lead_id: "L1", content: ELLE_GOVDE, channel: "email", eylem: "gonder", muhur: await OK.metinMuhru(ELLE), ...ek });

test("§EK YEŞİL · görülen metin + Gönder dokunuşu → gönderim 1 + onay kaydı (kim · zaman · özet)", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await elleGonderim(vt, gmail)("Bearer t", await elleIstek());
  assert.equal(r.durum, 200, JSON.stringify(r));
  assert.equal(gmail.gmail(), 1);
  const a = vt.tablolar.approvals;
  assert.equal(a.length, 1);
  assert.equal(a[0].decided_by, "U1");
  assert.match(a[0].content_hash, /^[0-9a-f]{64}$/);
  assert.equal(vt.tablolar.messages[0].content, ELLE, "kaydedilen metin ekranda görülenden farklı");
});

test("§EK KIRMIZI · ekranda görülen metnin mührü ≠ gönderilen metin → gönderim 0, taslak 0", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await elleGonderim(vt, gmail)("Bearer t", await elleIstek({ muhur: await OK.metinMuhru(ELLE + " (ekranda başka)") }));
  assert.equal(r.durum, 409, JSON.stringify(r));
  assert.match(r.hata, /muhur_uyusmuyor/);
  assert.equal(gmail.giden.length, 0);
  assert.equal(vt.kayit.yazim.length, 0, "mühür tutmadan taslak/parti açıldı");
});

test("§EK KIRMIZI · dokunuşsuz çağrı (eylem yok · mühür yok · biçimsiz mühür) → gönderim 0", async () => {
  for (const ek of [{ eylem: undefined }, { eylem: "otomatik" }, { muhur: undefined }, { muhur: "abc" }]) {
    const gmail = sahteGmail();
    const vt = tazeVt();
    const r = await elleGonderim(vt, gmail)("Bearer t", await elleIstek(ek));
    assert.equal(r.durum, 400, JSON.stringify(ek));
    assert.match(r.hata, /dokunus_yok|muhur_yok/);
    assert.equal(gmail.giden.length, 0);
    assert.equal(vt.kayit.yazim.length, 0);
  }
});

test("§EK KIRMIZI · kayıtsız elle gönderim (onay kaydı yazılamaz) → gönderim 0", async () => {
  for (const karar of ["giris_yok", null, "bulunamadi"]) {
    const gmail = sahteGmail();
    const vt = tazeVt();
    const r = await elleGonderim(vt, gmail, { kararVer: () => karar })("Bearer t", await elleIstek());
    assert.equal(r.durum, 409, String(karar));
    assert.equal(gmail.giden.length, 0);
    assert.equal(vt.tablolar.approvals.length, 0);
  }
});

// ── KİKS §EP · yasal ek onaydan ÖNCE; gönderimde YALNIZ ret yer tutucusu doldurulur ──
const gidenGovde = (g) => g.metin.split("Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n")[1].split("\r\n\r\n--recla-")[0];
const beklenenGovde = (icerik, leadId = "L1") => U.onayliEpostaAc(icerik, UYUM, retAnahtari(leadId)).govde;

test("§EP YEŞİL · tam metin + dokunuş → 1; gönderilen = onaylı metin, tek fark yer tutucu → alıcının ret bağlantısı", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await elleGonderim(vt, gmail)("Bearer t", await elleIstek());
  assert.equal(r.durum, 200, JSON.stringify(r));
  const g = gmail.giden.find((x) => x.to);
  const govde = gidenGovde(g);
  const onayli = ELLE.slice(ELLE.indexOf("\n\n") + 2);
  assert.equal(govde, onayli.replace(U.RET_YER_TUTUCU, `https://recla.app/ret?t=${retAnahtari("L1")}`));
  assert.ok(govde.includes("Perşembe 14:00'te uygun musunuz?"), "randevu yolda değişti");
  assert.ok(!govde.includes("Görüşmek isterseniz") && !govde.includes("📷"), "onaydan sonra satır eklendi");
  assert.ok(!govde.includes(U.RET_YER_TUTUCU));
});

test("§EP4 KIRMIZI · ekranda görünmeyen satır gönderimde → 0 (dağıtıcı onaydan sonra hiçbir şey eklemez)", async () => {
  // Toplu taslak da aynı kural: CTA tazeleme/eki, imza eki, ürün fotoğrafı satırı onaydan sonra yok.
  const ekle = { ctaTazele: (m) => ({ degisti: true, metin: m + "\nEK SATIR", yeni: "x" }), appendCtaToBody: (b) => `${b}\n\nGörüşmek isterseniz: x`,
    govdeyeImzaEkle: (b) => `${b}\nEK İMZA` };
  const gmail = sahteGmail();
  const vt = tazeVt();
  vt.tablolar.owners[0].product_photo_url = "https://ornek.invalid/foto.jpg";
  const parti = taslakParti(vt);
  onayVer(vt.tablolar, parti.id);
  const r = await dagiticilar(gmail, ekle).byId(vt.admin, { id: "O1", product_photo_url: "https://ornek.invalid/foto.jpg" }, parti, null, "U1");
  assert.equal(r.sent, 1, JSON.stringify(r.errors));
  const g = gmail.giden.find((x) => x.to);
  assert.equal(gidenGovde(g), beklenenGovde(vt.tablolar.messages[0].content));
  assert.ok(!/EK SATIR|EK İMZA|Görüşmek isterseniz|foto\.jpg/.test(g.metin), "onaylanmamış satır gitti");
  // Metin kapısı: dağıtıcı gövdesinde onay sonrası ekleme çağrısı yok.
  const d = blokCikar(INDEX, "async function dispatchEmailBatch(").govde.replace(/\/\/[^\n]*/g, "");
  for (const yasak of ["ctaTazele(", "appendCtaToBody(", "govdeyeImzaEkle(", "konuyaOnekEkle(", "product_photo_url"]) assert.ok(!d.includes(yasak), `dağıtıcı onaydan sonra ekliyor: ${yasak}`);
});

test("§EP4 KIRMIZI · yer tutucu dışı fark → 0 (metin değişti · ikinci yer tutucu · imzadan sonra satır)", async () => {
  const onayli = hazir("Merhaba");
  assert.equal(U.onayliEpostaAc(onayli + "\nP.S. ek", UYUM, "t").sebep, "yasal_ek_yok");
  assert.equal(U.onayliEpostaAc(onayli.replace("Merhaba", `Merhaba ${U.RET_YER_TUTUCU}`), UYUM, "t").sebep, "yer_tutucu_sayisi");
  // Onaydan sonra gövde değişirse parti kapısı (metin özeti) zaten 0 verir.
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  onayVer(vt.tablolar, parti.id);
  vt.tablolar.messages[0].content = vt.tablolar.messages[0].content.replace("Merhaba", "Merhaba!");
  const r = await dagiticilar(gmail).byId(vt.admin, { id: "O1" }, parti, null, "U1");
  assert.equal(r.sent, 0);
  assert.equal(gmail.giden.length, 0);
});

test("§EP4 KIRMIZI · ret bağlantısı ya da yasal imza eksik → 0 (İYS) — onaylı olsa da", async () => {
  const ornekler = [
    ["eski biçim (yasal eksiz)", "Subject: Tanıtım: Örnek\n\nMerhaba", {}, /yasal_ek_yok/],
    ["konu öneki yok", hazir("Merhaba").replace("Subject: Tanıtım: ", "Subject: "), {}, /konu_oneki_yok/],
    ["konu satırı yok", "Merhaba\n\n" + U.imzaBlogu(UYUM, null, { yerTutucu: true }), {}, /konu_yok/],
    ["yer tutucu silinmiş", hazir("Merhaba").replace(U.RET_YER_TUTUCU, "https://recla.app/ret?t=sabit"), {}, /yasal_ek_yok/],
    ["ret anahtarı alınamadı", hazir("Merhaba"), { retTokenAl: async () => null }, /ret_baglantisi_yok/],
    ["yasal kimlik silinmiş", hazir("Merhaba"), { uyumKaydiniAl: async () => null, iysKapisi: () => ({ gecer: true }) }, /yasal_kimlik_yok/],
    ["yasal kimlik onaydan sonra değişti", hazir("Merhaba"), { uyumKaydiniAl: async () => ({ ...UYUM, address: "Yeni Adres" }) }, /yasal_ek_yok/],
  ];
  for (const [ad, icerik, ek, sebep] of ornekler) {
    const gmail = sahteGmail();
    const vt = tazeVt();
    const parti = taslakParti(vt, { icerik: [icerik] });
    assert.equal(onayVer(vt.tablolar, parti.id), "onaylandi", ad);
    const r = await dagiticilar(gmail, ek).byId(vt.admin, { id: "O1" }, parti, null, "U1");
    assert.equal(gmail.gmail(), 0, `${ad}: gitti`);
    assert.match(String(r.errors), sebep, ad);
  }
});

test("§EP3 · taslak yazan yollar yasal eki onaydan ÖNCE koyar (tek e-posta · toplu · WA komutu · takip ×2 · elle önizleme)", async () => {
  const sayi = (INDEX.match(/onayaHazirEposta\(/g) || []).length;
  assert.ok(sayi >= 6, `onayaHazirEposta çağrısı ${sayi}`);
  for (const [ad, bas] of [["tek e-posta", 'case "recla_send_email": {'], ["toplu", 'case "recla_send_batch": {'],
    ["elle", 'if (path === "owner" && segments[1] === "manual-send") {']]) {
    assert.ok(blokCikar(INDEX, bas).govde.includes("onayaHazirEposta("), `${ad}: yasal ek taslakta değil`);
  }
  // Toplu: e-posta dalı yasal eki onaya hazır kurar (öteki kanallar eski yolda).
  assert.match(blokCikar(INDEX, 'case "recla_send_batch": {').govde,
    /if \(channelType === "email"\) \{\s*\/\/ ⛔ §EP[^\n]*\n\s*const km = [^\n]*\n\s*const hazir = onayaHazirEposta\([^\n]*\n\s*if \(!hazir\) \{[^\n]*continue; \}\n\s*draftGovde = hazir;/,
    "toplu e-posta taslağı yasal eki onaydan önce koymuyor");
  const takip = INDEX.split("const yazim = await takipTaslagiYaz(admin, {").length - 1;
  const takipHazir = (INDEX.match(/icerik: takipMetni,/g) || []).length;
  assert.equal(takipHazir, takip, "takip taslağı yasal eksiz yazılıyor");
  // Elle önizleme: tam metni sunucu kurar, yazım 0, gönderim 0.
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await elleGonderim(vt, gmail)("Bearer t", { lead_id: "L1", content: ELLE_GOVDE, channel: "email", onizleme: true });
  assert.equal(r.govde.metin, ELLE);
  assert.equal(vt.kayit.yazim.length, 0);
  assert.equal(gmail.giden.length, 0);
  assert.equal(r.govde.metin, U.onayaHazirEposta(`${LEAD.business_name} — mesaj`, ELLE_GOVDE, UYUM));
});

test("§EP4 KIRMIZI (X1) · ekranda yasal imza + ret bağlantısı yoktu (imzasız metin mühürlendi) → elle gönderim 0", async () => {
  for (const gorulen of [`Subject: ${U.konuyaOnekEkle(`${LEAD.business_name} — mesaj`)}\n\n${ELLE_GOVDE}`,   // imza + ret yok
    ELLE.replace(/\nListeden çıkmak için: [^\n]*$/, ""),                                                    // ret satırı yok
    ELLE.replace(U.RET_YER_TUTUCU, "https://recla.app/ret?t=sabit")]) {                                    // yer tutucu yerine bağlantı
    const gmail = sahteGmail();
    const vt = tazeVt();
    const r = await elleGonderim(vt, gmail)("Bearer t", await elleIstek({ muhur: await OK.metinMuhru(gorulen) }));
    assert.equal(r.durum, 409, gorulen.slice(-60));
    assert.match(r.hata, /muhur_uyusmuyor/);
    assert.equal(gmail.giden.length, 0);
    assert.equal(vt.kayit.yazim.length, 0);
  }
});

test("§EK KIRMIZI · mühür kendine dayalı değil: istemci gönderilecek metni dayatamaz (tam metni content diye yollasa da) → 0", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await elleGonderim(vt, gmail)("Bearer t", await elleIstek({ content: ELLE, muhur: await OK.metinMuhru(ELLE) }));
  assert.equal(r.durum, 409, JSON.stringify(r));
  assert.equal(gmail.giden.length, 0);
  const g = blokCikar(INDEX, 'if (path === "owner" && segments[1] === "manual-send") {').govde;
  assert.match(g, /elleGonderimKapisi\(\{ eylem: body\?\.eylem, muhur: body\?\.muhur \}, await metinMuhru\(gidecekMetin\)\)/, "mühür sunucunun kurduğu metinden hesaplanmıyor");
  assert.match(g, /content: gidecekMetin, status: "drafted"/, "kaydedilen metin sunucunun kurduğu metin değil");
});

test("§EP · sabit ret yer tutucusu şablon artığı sayılmaz; başka köşeli parantez yine yakalanır", () => {
  assert.equal(U.yerTutucuBul(hazir("Merhaba")).temiz, true);
  assert.equal(U.yerTutucuBul(hazir("Merhaba [Lead Adı]")).temiz, false);
});

test("elleGonderimKapisi · metinMuhru: varsayılan RET, mühür UTF-8 sha256", async () => {
  assert.equal(await OK.metinMuhru("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.notEqual(await OK.metinMuhru("Işık"), await OK.metinMuhru("Isik"));
  const m = await OK.metinMuhru("x");
  for (const [istek, durum] of [[null, 400], [{}, 400], [{ eylem: "GONDER", muhur: m }, 400], [{ eylem: "gonder" }, 400],
    [{ eylem: "gonder", muhur: m.toUpperCase() }, 400], [{ eylem: "gonder", muhur: await OK.metinMuhru("y") }, 409]]) {
    const k = OK.elleGonderimKapisi(istek, m);
    assert.equal(k.gecer, false, JSON.stringify(istek));
    assert.equal(k.durum, durum, JSON.stringify(istek));
  }
  assert.deepEqual(OK.elleGonderimKapisi({ eylem: "gonder", muhur: m }, m), { gecer: true, durum: 200, sebep: "gecti" });
});

// KİKS §EQ (#220): /app/uygulama yayından arşive taşındı (308 → /app); yeni kabukta elle gönderim yok (gönderim yalnız onay ekranındaki
// dokunuş, #222). Bu test arşivdeki eski istemcinin mühür eşliğini sınamaya devam eder (sunucu §EK kapısının başvuru istemcisi).
test("§EK · lead ekranı (arşivdeki /app/uygulama) gönderirken açık eylem + metnin mührünü yollar; ekran mührü sunucununkiyle aynı", async () => {
  const app = readFileSync(new URL("../_arsiv/app-20261019/uygulama/index.html", import.meta.url), "utf8");
  const i = app.indexOf("body.querySelector('[data-manual-send]')?.addEventListener('click'");
  assert.ok(i > 0, "elle gönderim düğmesi bulunamadı");
  const tik = app.slice(i, app.indexOf("eylem: 'gonder'", i) + 200);
  assert.match(tik, /onizleme: true/, "e-postada önce tam metin istenmiyor");
  assert.match(tik, /confirm\([^\n]*\$\{gidecek\}/, "onay penceresi tam metni göstermiyor");
  assert.match(tik, /body: JSON\.stringify\(\{ lead_id: lead\.id, content, channel, eylem: 'gonder', muhur: await rcMetinMuhru\(gidecek\) \}\)/);
  const tanim = app.match(/const rcMetinMuhru = (async \(metin\) => [^\n]+);\n/);
  assert.ok(tanim, "rcMetinMuhru tanımı yok");
  const ekranMuhru = new Function("crypto", "TextEncoder", `return ${tanim[1]};`)(globalThis.crypto, TextEncoder);
  for (const m of [ELLE, "Işık · ğüşiöç", "", "a\r\nb", "  baş ve son boşluk  "]) assert.equal(await ekranMuhru(m), await OK.metinMuhru(m), JSON.stringify(m));
});

// ── B2 (denetçi #205) · JS eşleniği: onaylı OLMAYAN satır doğru özetle de izin vermez ──
test("B2 KIRMIZI · bekleyen onay satırı + doğru metin özeti → dağıtım 0; göçteki durum denetimi yerinde", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const parti = taslakParti(vt);
  onayVer(vt.tablolar, parti.id);
  vt.tablolar.approvals[0].status = "pending"; // robotun açık bıraktığı bekleyen satır biçimi, özet doğru
  const r = await dagiticilar(gmail).byId(vt.admin, { id: "O1" }, parti, null, "U1");
  assert.equal(r.sent, 0);
  assert.match(r.errors[0], /onaylanmadi_pending/);
  assert.equal(gmail.giden.length, 0);
  // Düzenek taklidi göçle aynı kuralı taşır: parti_onay_gecerli durum denetimi silinirse bu satır RET verir.
  const goc = readFileSync(new URL("../supabase/migrations/0108_parti_onay.sql", import.meta.url), "utf8");
  const govde = goc.slice(goc.indexOf("create or replace function parti_onay_gecerli"), goc.indexOf("-- ── 5 · Yetkiler"));
  assert.match(govde, /elsif r\.status <> 'approved' then v_sebep := 'onaylanmadi_' \|\| r\.status;/, "göçte durum denetimi yok");
  assert.ok(govde.indexOf("r.status <> 'approved'") < govde.indexOf("'metin_degisti'"), "durum denetimi metin denetiminden sonra");
});

test("kapı metni: üç dağıtıcı da gönderimden önce parti_onay_gecerli'ye sorar; kırmızı örnek (kapı silinir) yakalanır", () => {
  const denetle = (kaynak) => {
    const sebep = [];
    for (const ad of ["dispatchEmailBatch", "dispatchInstagramBatch", "dispatchWhatsAppBatch"]) {
      const g = blokCikar(kaynak, `async function ${ad}(`).govde;
      const kapi = g.indexOf('partiOnayIzni(await admin.rpc("parti_onay_gecerli"');
      const disari = g.search(/fetch\(|dispatchWhatsAppBaileys\(/);
      if (kapi < 0) sebep.push(`${ad}: onay kapısı yok`);
      else if (disari >= 0 && disari < kapi) sebep.push(`${ad}: kapıdan önce dışarı çıkıyor`);
    }
    const wa = blokCikar(kaynak, "} else if (/^\\/mesaj\\s+(\\d+)\\s+/i.test(trimmedText)) {").govde;
    if (/dispatch\w*\(|status:\s*"approved"/.test(wa)) sebep.push("WA komutu gönderiyor ya da onaylıyor");
    const ekran = blokCikar(kaynak, "async function handleApproveBatch(").govde;
    if (ekran.indexOf('userClient.rpc("parti_onay_ver"') < 0 || ekran.indexOf('userClient.rpc("parti_onay_ver"') > ekran.indexOf("dispatchBatchById(")) {
      sebep.push("Onay ekranı dağıtımdan önce onay kaydı yazmıyor");
    }
    return sebep;
  };
  assert.deepEqual(denetle(INDEX), []);
  const kapisiz = INDEX.replace(/  \/\/ ⛔ PARTİ ONAY KAPISI \(0108\)[^\n]*\n  const partiKapi = [^\n]*\n  if \(!partiKapi\.izin\) \{\n    return \{ batch_id: batch\.id, channel: "email"[^\n]*\n  \}\n/, "");
  assert.notEqual(kapisiz, INDEX);
  assert.ok(denetle(kapisiz).includes("dispatchEmailBatch: onay kapısı yok"));
  const waGonderir = INDEX.replace("              cmdReply = `📝 #${sid}", "              await dispatchEmailBatch(admin, batch, ch, ownerByWa);\n              cmdReply = `📝 #${sid}");
  assert.notEqual(waGonderir, INDEX);
  assert.ok(denetle(waGonderir).includes("WA komutu gönderiyor ya da onaylıyor"));
});

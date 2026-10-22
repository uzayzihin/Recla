// =============================================================================
// EP-4 · §FH — elle gönderim (/owner/manual-send) sınır dolunca: parti 'scheduled', yanıt 200 + parti_durumu + pencere
//   node --test test/onay-ep4-kabuk.test.mjs
//
// #230 r2 (denetçi ölçümü): sınır doluyken elle gönderilen ileti zamanlanıyor (parti 'scheduled', onay korunur) ama uç
// "gönderim başarısız" 500 dönüyordu; zamanlama başarısızlık değildir (§FH1). Sınırdan BAŞKA her başarısızlık 500 kalır.
// Gerçek manual-send dalı + gerçek e-posta dağıtıcısı, sahte VT / sahte Gmail. Düzenek: test/_onay-duzenek.mjs.
//
// #230 r3 · yeni kabuk (§FH "ekranda"): veri katmanı (assets/app-kabuk-veri.js) sunucunun parti başına döndüğü parti_durumu · pencere ·
// ertelenen alanlarını aynen taşır, zamanlanan partiyi (status scheduled) ayrı sorguyla okur; onay ekranı (assets/app-kabuk-onay.js)
// zamanlanan parti için "Zamanlandı: <pencere TSİ>" yazar, "Gönderilemedi" yazmaz; zamanlananlar ayrı başlıkta, yeniden onay/düzenleme yok.
// Zincir sınaması: gerçek /approve-batch işleyicisi (sınır dolu) → gerçek veri katmanı → gerçek onay ekranı.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { OK, U, UYUM, LEAD, sahteGmail, tazeVt, elleGonderim, onayEkrani } from "./_onay-duzenek.mjs";

const GOVDE = "Merhaba, yarın 10:00'da arayabilir miyim?";
const TAM = U.onayaHazirEposta(`${LEAD.business_name} — mesaj`, GOVDE, UYUM);
const bugunGiden = (vt, n) => { for (let i = 0; i < n; i++) vt.tablolar.messages.push({ id: `S${i}`, owner_id: "O1", channel_id: "C1", direction: "out", status: "sent", content: "x" }); };
const durumYazimi = (vt, d) => vt.kayit.yazim.filter((y) => y.t === "batches" && y.veri?.status === d).length;
async function gonder(vt, gmail, ek) {
  vt.tablolar.platform_flags = [{ key: "send_enabled", value: true }];
  return elleGonderim(vt, gmail, { ek })("Bearer t", { lead_id: "L1", channel: "email", content: GOVDE, eylem: "gonder", muhur: await OK.metinMuhru(TAM) });
}

test("FH1 · elle gönderim, sınır 30/30 dolu → 200 + parti_durumu 'scheduled' + pencere; parti zamanlandı, onay korundu, gönderim 0", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  bugunGiden(vt, 30);
  const r = await gonder(vt, gmail);
  assert.equal(r.durum, 200, `zamanlanan ileti için uç ${r.durum} döndü: ${r.hata ?? ""}`);
  assert.equal(r.govde.parti_durumu, "scheduled");
  assert.equal(r.govde.pencere, OK.sonrakiPencere(new Date()), "pencere sunucunun sonrakiPencere'si değil");
  assert.match(r.govde.not, /^gönderim: 0 gönderildi · 1 zamanlandı: \d\d\.\d\d\.\d{4} 08:30 \(TSİ\)/);
  assert.equal(r.govde.sent, 0);
  assert.equal(gmail.gmail(), 0);
  const p = vt.tablolar.batches.at(-1);
  assert.equal(p.status, "scheduled");
  assert.equal(p.approved_by, "U1", "onaylayan kayboldu");
  assert.ok(p.approved_at);
  assert.equal(p.note, r.govde.not, "yanıttaki not partiye yazılan notla aynı değil");
  assert.equal(durumYazimi(vt, "awaiting_approval"), 1, "yalnız partinin açılış yazımı 'awaiting_approval' olmalı");
  assert.equal(vt.tablolar.leads[0].status, "discovered", "gönderilmeyen ileti için lead 'reached' yapıldı");
});

test("KIRMIZI · sınırdan başka sebep (İYS kapısı), gönderim 0 → 500 kalır, parti 'onay bekliyor', parti_durumu yok", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await gonder(vt, gmail, { iysKapisi: () => ({ gecer: false, sebep: "İYS izni yok" }) });
  assert.equal(r.durum, 500, "gerçek başarısızlık 200'e döndü");
  assert.match(r.hata, /^gönderim başarısız: /);
  assert.equal(gmail.gmail(), 0);
  assert.equal(vt.tablolar.batches.at(-1).status, "awaiting_approval");
  assert.equal(durumYazimi(vt, "scheduled"), 0);
});

test("YEŞİL · sınır boş → 200, 1 gönderildi, parti 'approved', parti_durumu alanı yok (eski yanıt biçimi)", async () => {
  const gmail = sahteGmail();
  const vt = tazeVt();
  const r = await gonder(vt, gmail);
  assert.equal(r.durum, 200);
  assert.equal(r.govde.sent, 1);
  assert.equal(r.govde.parti_durumu, undefined);
  assert.equal(gmail.gmail(), 1);
  assert.equal(vt.tablolar.batches.at(-1).status, "approved");
});

// ── yeni kabuk: onay ekranı (gerçek app-kabuk-onay.js, sahte belge) ──
const oku = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
function oge(t) {
  return { tagName: t, children: [], attrs: {}, className: "", _m: "", disabled: false, value: "", dinle: {},
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(""); },
    set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; }, click() { if (this.dinle.click) this.dinle.click(); } };
}
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];
const bul = (kap, ozn, deger) => tumu(kap).find((x) => x.attrs && x.attrs[ozn] !== undefined && (deger === undefined || x.attrs[ozn] === deger));
const dugme = (kap, metin) => tumu(kap).find((x) => x.tagName === "button" && x.textContent.startsWith(metin));
const bekle = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
function onayYukle() {
  const window = { confirm: () => true };
  vm.runInContext(oku("assets/app-kabuk-onay.js"), vm.createContext({ window, document: { createElement: oge, createTextNode: (m) => ({ textContent: m, children: [], attrs: {} }) }, Promise, String, Date, isNaN }));
  return window.RC_KABUK_ONAY;
}
function ekran(partiler, K) {
  const R = onayYukle(), kap = oge("div");
  R.Onay(kap, { ornek: false, partiler, giris: () => {}, K });
  return kap;
}
const PENCERE = "2026-10-22T05:30:00.000Z", PENCERE_TSI = "22.10.2026 08:30 (TSİ)";
const parti1 = (ek = {}) => ({ id: "b-1", kanal: "posta", saat: "10:00", parmak: "pz1", mesajlar: [{ id: "m-1", kime: "Örnek Kurum", konu: "Tanışma", metin: "Merhaba" }], ...ek });
const sahteK = (cevap, sonraki = []) => ({ partiOnayla: () => Promise.resolve(cevap), partiOku: () => Promise.resolve(sonraki), partiReddet: () => Promise.resolve(), mesajDuzenle: () => Promise.resolve() });
async function dokun(cevap, sonraki) {
  const kap = ekran([parti1()], sahteK(cevap, sonraki));
  bul(kap, "data-parti", "b-1").click(); bul(kap, "data-parti-gonder", "b-1").click(); await bekle();
  return kap.textContent;
}

test("§FH ekran · pencere metni sunucunun pencereMetni'yle birebir (TSİ); pencere yoksa 'sonraki gönderim penceresi'", () => {
  const R = onayYukle();
  for (const iso of [PENCERE, "2026-12-31T21:30:00.000Z", "2027-02-28T05:30:00.000Z", OK.sonrakiPencere(new Date())]) assert.equal(R.pencereMetni(iso), OK.pencereMetni(iso), iso);
  assert.equal(R.pencereMetni(PENCERE), PENCERE_TSI);
  assert.equal(R.pencereMetni(null), "sonraki gönderim penceresi");
});

test("§FH ekran YEŞİL · sınır dolu, gönderim 0, parti zamanlandı → 'Zamanlandı: <pencere>' + kalan sayı; 'Gönderilemedi' yok", async () => {
  const t = await dokun({ durum: "zamanlandi", parti_durumu: "scheduled", pencere: PENCERE, sayi: 0, ertelenen: 2, hatalar: ["Recla Reach günlük cap doldu (30 mesaj). 2 mesaj yarına ertelendi"] });
  assert.match(t, new RegExp("Zamanlandı: " + PENCERE_TSI.replace(/[().]/g, "\\$&") + " · 2 mesaj o saatte gider \\(günlük sınır doldu\\)\\."));
  assert.doesNotMatch(t, /Gönderilemedi/);
  assert.doesNotMatch(t, /gönderildi/, "hiç gitmeyen ileti 'gönderildi' sayıldı");
});

test("§FH ekran YEŞİL · kısmi: 1 gönderildi + 1 zamanlandı → 'Tamam. 1 mesaj gönderildi.' + 'Zamanlandı: <pencere>'; 'Gönderilemedi' yok", async () => {
  const t = await dokun({ durum: "zamanlandi", parti_durumu: "scheduled", pencere: PENCERE, sayi: 1, ertelenen: 1, hatalar: ["cap doldu"] });
  assert.match(t, /Tamam\. 1 mesaj gönderildi\. Zamanlandı: 22\.10\.2026 08:30 \(TSİ\) · 1 mesaj o saatte gider/);
  assert.doesNotMatch(t, /Gönderilemedi/);
});

test("§FH ekran KIRMIZI · sınırdan başka sebep (gonderilemedi) → 'Gönderilemedi: sebep', 'Zamanlandı' yok", async () => {
  const t = await dokun({ durum: "gonderilemedi", mesaj: "İYS izni yok" });
  assert.match(t, /Gönderilemedi: İYS izni yok/);
  assert.doesNotMatch(t, /Zamanlandı/);
});

test("§FH ekran · zamanlanan parti ayrı başlıkta ('Zamanlananlar' + 'Zamanlandı' işareti), onay sayısına girmez; ayrıntıda Onayla/Düzenle yok, İptal et var, sunucu notu aynen", () => {
  const not = "gönderim: 0 gönderildi · 1 zamanlandı: 22.10.2026 08:30 (TSİ) · Recla Reach günlük cap doldu (30 mesaj).";
  const kap = ekran([parti1(), parti1({ id: "b-2", parti_durumu: "scheduled", not })], sahteK({}));
  const basliklar = tumu(kap).filter((x) => x.tagName === "h2").map((x) => x.textContent);
  assert.deepEqual(basliklar, ["Onay bekleyenler1", "Zamanlananlar1"]);
  assert.ok(bul(kap, "data-parti-durumu", "scheduled"), "kartta 'Zamanlandı' işareti yok");
  bul(kap, "data-parti", "b-2").click();
  assert.equal(bul(kap, "data-parti-gonder"), undefined, "zamanlanan partide 'Onayla & gönder' var");
  assert.equal(dugme(kap, "Düzenle"), undefined, "zamanlanan partide 'Düzenle' var (metin değişirse onay düşer)");
  assert.ok(dugme(kap, "İptal et"));
  assert.ok(kap.textContent.includes("Not: " + not), "sunucu notu ekranda değil");
  assert.match(kap.textContent, /Zamanlandı\./);
});

test("§FH ekran KIRMIZI · parti_durumu yok/awaiting → olağan onay partisi: 'Onayla & gönder' + 'Düzenle', 'Zamanlananlar' yok", () => {
  for (const ek of [{}, { parti_durumu: "awaiting_approval" }]) {
    const kap = ekran([parti1(ek)], sahteK({}));
    assert.ok(!kap.textContent.includes("Zamanlananlar"));
    bul(kap, "data-parti", "b-1").click();
    assert.ok(bul(kap, "data-parti-gonder", "b-1"));
    assert.ok(dugme(kap, "Düzenle"));
  }
});

// ── yeni kabuk: veri katmanı (gerçek app-oturum.js + app-kabuk-veri.js, sahte REST) ──
const J = (x) => JSON.parse(JSON.stringify(x));
function veri({ bekleyen, zamanlanan = [], mesaj, onay }) {
  const istek = [];
  const cevap = (g, status = 200) => ({ ok: status < 400, status, headers: { get: () => null }, text: () => Promise.resolve(g == null ? "" : JSON.stringify(g)) });
  const fetch = async (url, o = {}) => {
    istek.push({ url, yontem: o.method || "GET", govde: o.body ? JSON.parse(o.body) : null });
    const u = new URL(url), yol = u.pathname;
    if (yol.endsWith("/claude-proxy/approve-batch")) { const r = await onay(JSON.parse(o.body)); return cevap(r.govde ?? { error: r.hata }, r.durum); }
    if (yol.endsWith("/rest/v1/owners")) return cevap([{ id: "own-1", business_name: "Örnek İşletme" }]);
    if (yol.endsWith("/rest/v1/batches")) return cevap(u.search.includes("status=eq.scheduled") ? zamanlanan : u.search.includes("status=eq.awaiting_approval") ? bekleyen : []);
    if (yol.endsWith("/rest/v1/messages")) return cevap(u.search.includes("direction=eq.out") ? mesaj : []);
    return cevap([]);
  };
  const ls = new Map([["sb-ksbxeauuxzcwsccfjgpc-auth-token", JSON.stringify({ access_token: "sahte-jeton", expires_at: 4102444800, user: { id: "u-0", email: "", user_metadata: {} } })]]);
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const window = {};
  const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} }, Date,
    document: { documentElement: { setAttribute() {} } }, location: { pathname: "/app", search: "", hash: "", replace() {}, assign() {} },
    TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, fetch });
  vm.runInContext(oku("assets/app-oturum.js"), ctx); vm.runInContext(oku("assets/app-kabuk-veri.js"), ctx);
  return { R: window.RC_KABUK, istek };
}
const SATIR = { id: "B1", name: "email batch", created_at: "2026-10-21T10:00:00Z", status: "awaiting_approval", note: null, channels: { type: "email", identifier: "gmail" } };
const MESAJ = [{ id: "m-1", batch_id: "B1", content: "Subject: Tanışma\n\nMerhaba", status: "drafted", leads: { business_name: "Örnek Kurum" } },
  { id: "m-2", batch_id: "B2", content: "Subject: Tanışma\n\nMerhaba 2", status: "queued", leads: { business_name: "Örnek Kurum 2" } }];
const SAHTE_ONAY = (b) => async () => ({ durum: 200, govde: { batches: b } });

test("§FH veri YEŞİL · approve-batch parti_durumu 'scheduled' → durum 'zamanlandi' + parti_durumu · pencere · ertelenen aynen; kısmi sayı", async () => {
  for (const [sent, ert] of [[0, 2], [1, 1]]) {
    const v = veri({ bekleyen: [SATIR], mesaj: MESAJ, onay: SAHTE_ONAY([{ batch_id: "B1", sent, errors: ["Recla Reach günlük cap doldu"], ertelenen: ert, sonraki_pencere: PENCERE, parti_durumu: "scheduled", pencere: PENCERE }]) });
    await v.R.yukle();
    const p = (await v.R.partiOku()).find((x) => x.id === "B1");
    const s = J(await v.R.partiOnayla("B1", p.parmak));
    assert.equal(s.durum, "zamanlandi");
    assert.equal(s.parti_durumu, "scheduled");
    assert.equal(s.pencere, PENCERE);
    assert.equal(s.ertelenen, ert);
    assert.equal(s.sayi, sent);
  }
});

test("§FH veri KIRMIZI · parti_durumu 'awaiting_approval' + hata (sınır dışı sebep) → 'gonderilemedi', zamanlandi değil; parti_durumu yok + gönderildi → eski biçim", async () => {
  const a = veri({ bekleyen: [SATIR], mesaj: MESAJ, onay: SAHTE_ONAY([{ batch_id: "B1", sent: 0, errors: ["İYS izni yok"], parti_durumu: "awaiting_approval", pencere: null }]) });
  await a.R.yukle(); let p = (await a.R.partiOku()).find((x) => x.id === "B1");
  assert.deepEqual(J(await a.R.partiOnayla("B1", p.parmak)), { durum: "gonderilemedi", mesaj: "İYS izni yok" });
  const b = veri({ bekleyen: [SATIR], mesaj: MESAJ, onay: SAHTE_ONAY([{ batch_id: "B1", sent_count: 1 }]) });
  await b.R.yukle(); p = (await b.R.partiOku()).find((x) => x.id === "B1");
  assert.deepEqual(J(await b.R.partiOnayla("B1", p.parmak)), { durum: "gonderildi", sayi: 1, test: false });
});

test("§FH veri · partiOku zamanlanan partiyi ayrı sorguyla okur (status + note); durum/not satırdan aynen; durumu 'scheduled' olmayan satır o sorgudan alınmaz", async () => {
  const not = "gönderim: 0 gönderildi · 1 zamanlandı: 22.10.2026 08:30 (TSİ)";
  const v = veri({ bekleyen: [SATIR], zamanlanan: [{ ...SATIR, id: "B2", status: "scheduled", note: not }, { ...SATIR, id: "B3" }], mesaj: [...MESAJ, { ...MESAJ[0], id: "m-3", batch_id: "B3" }], onay: SAHTE_ONAY([]) });
  await v.R.yukle();
  const l = J(await v.R.partiOku());
  assert.deepEqual(l.map((x) => [x.id, x.parti_durumu, x.not]), [["B1", "awaiting_approval", ""], ["B2", "scheduled", not]]);
  const q = v.istek.filter((x) => /\/rest\/v1\/batches\?/.test(x.url)).map((x) => decodeURIComponent(x.url));
  assert.ok(q.some((u) => /select=id,name,created_at,status,note,/.test(u) && /status=eq\.scheduled/.test(u) && /owner_id=eq\.own-1/.test(u)), "zamanlanan sorgusu yok");
  assert.ok(q.some((u) => /status=eq\.awaiting_approval/.test(u)), "onay bekleyen sorgusu kayboldu");
});

// ── zincir: gerçek /approve-batch (sınır 30/30 dolu) → gerçek veri katmanı → gerçek onay ekranı ──
function sunucuParti(vt) {
  vt.tablolar.batches.push({ id: "B1", owner_id: "O1", channel_id: "C1", name: "email batch", status: "awaiting_approval" });
  for (let i = 0; i < 2; i++) {
    const l = { ...LEAD, id: `L${i + 1}`, short_id: 10 + i, business_name: `Örnek ${i + 1}`, email: `info@ornek${i + 1}.com.tr`, website: `https://ornek${i + 1}.com.tr` };
    vt.tablolar.leads.push(l);
    vt.tablolar.batch_leads.push({ batch_id: "B1", lead_id: l.id });
    vt.tablolar.messages.push({ id: `M${i}`, owner_id: "O1", batch_id: "B1", lead_id: l.id, channel_id: "C1", direction: "out",
      content: U.onayaHazirEposta("Örnek", `Merhaba ${i + 1}`, UYUM), status: "drafted", created_at: new Date().toISOString() });
  }
  vt.tablolar.platform_flags = [{ key: "send_enabled", value: true }];
  bugunGiden(vt, 30);
}

test("§FH zincir · sınır dolu: sunucu parti 'scheduled' → veri katmanı parti_durumu/pencere taşır → ekranda 'Zamanlandı: <sunucu penceresi>', 'Gönderilemedi' yok", async () => {
  const gmail = sahteGmail(), vt = tazeVt();
  sunucuParti(vt);
  const uc = onayEkrani(vt, gmail);
  const v = veri({ bekleyen: [SATIR], mesaj: MESAJ, onay: (g) => uc(new Request("https://x.invalid"), g, "Bearer t") });
  await v.R.yukle();
  const l = await v.R.partiOku();
  const kap = ekran(l, v.R);
  bul(kap, "data-parti", "B1").click(); bul(kap, "data-parti-gonder", "B1").click(); await bekle(12);
  assert.equal(vt.tablolar.batches[0].status, "scheduled", "sunucu partiyi zamanlamadı");
  assert.equal(gmail.gmail(), 0);
  const pencere = OK.pencereMetni(OK.sonrakiPencere(new Date()));
  assert.ok(kap.textContent.includes("Zamanlandı: " + pencere + " · 2 mesaj o saatte gider"), `ekran: ${kap.textContent.slice(-200)}`);
  assert.doesNotMatch(kap.textContent, /Gönderilemedi/);
});

test("§FH rapor sayacı · zamanlanan parti 'onay bekliyor' sayısına girmez (app-kabuk-claude.js bekleyenParti)", () => {
  const c = oku("assets/app-kabuk-claude.js");
  const i = c.indexOf("function bekleyenParti(");
  assert.ok(i > 0, "bekleyenParti yok");
  assert.ok(c.includes("['onay bekliyor', String(v.onay.length + bekleyenParti(v.parti).length)]"), "rapor sayacı zamanlanan partiyi sayıyor");
  const f = new Function(c.slice(i, c.indexOf("\n", i)) + "\nreturn bekleyenParti;")();
  assert.equal(f([{ id: 1 }, { id: 2, parti_durumu: "awaiting_approval" }, { id: 3, parti_durumu: "scheduled" }]).length, 2);
  assert.equal(f(null).length, 0);
});

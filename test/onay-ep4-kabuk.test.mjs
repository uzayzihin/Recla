// =============================================================================
// EP-4 · §FH — elle gönderim (/owner/manual-send) sınır dolunca: parti 'scheduled', yanıt 200 + parti_durumu + pencere
//   node --test test/onay-ep4-kabuk.test.mjs
//
// #230 r2 (denetçi ölçümü): sınır doluyken elle gönderilen ileti zamanlanıyor (parti 'scheduled', onay korunur) ama uç
// "gönderim başarısız" 500 dönüyordu; zamanlama başarısızlık değildir (§FH1). Sınırdan BAŞKA her başarısızlık 500 kalır.
// Gerçek manual-send dalı + gerçek e-posta dağıtıcısı, sahte VT / sahte Gmail. Düzenek: test/_onay-duzenek.mjs.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { OK, U, UYUM, LEAD, sahteGmail, tazeVt, elleGonderim } from "./_onay-duzenek.mjs";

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

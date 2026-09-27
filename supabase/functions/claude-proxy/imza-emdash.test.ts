// Müşteri e-posta imzası + uyum.js görünen dizgeleri: em dash 0.
// Koşu (ağ yok, DB yok, sır yok):
//   node --test supabase/functions/claude-proxy/imza-emdash.test.ts
// Bulgu (27 Eyl 2026, bağımsız denetçi, PR #93 raporu): imzaBlogu imzayı
// "—" satırıyla başlatıyordu; bu satır lead'in kutusuna giden her ticari
// e-postada görünüyordu. Kök kural: kullanıcıya görünen metinde em dash yok.
// Üç katman:
//  1) imza birimi: imzaBlogu / govdeyeImzaEkle çıktısında em dash 0,
//     imza unvanla başlar
//  2) safGovde: yeni imza (em dash'siz) da, DB'de kalmış eski "\n—\n"
//     imzası da gövdeden ayıklanır (kalite kapıları imzayı gövde saymaz)
//  3) kapsam: uyum.js'te yorum ve regex dışındaki hiçbir satırda em dash yok
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { imzaBlogu, govdeyeImzaEkle, safGovde } from "./uyum.js";

const KIRACI = {
  legal_name: "Örnek Tekstil A.Ş.", mersis_no: "1111111111111111",
  address: "Bursa", contact_phone: "0224 000 00 00",
  unsub_base_url: "https://recla.app/ret.html", iys_status: "approved",
};
const TOKEN = "e".repeat(64);
const GOVDE = "Merhaba Örnek Tekstil ekibi,\n\nSitenizde bir ayrıntı gördüm.\n\nPerşembe 11:00 uygun mu?";

test("imza birimi: imzaBlogu çıktısında em dash yok, imza unvanla başlar", () => {
  const b = imzaBlogu(KIRACI, TOKEN) as string;
  assert.ok(!b.includes("—"), "imzada em dash var:\n" + b);
  assert.equal(b.split("\n")[0], KIRACI.legal_name, "imza unvanla başlamıyor");
  for (const p of [KIRACI.legal_name, KIRACI.mersis_no, KIRACI.address, KIRACI.contact_phone,
    "Bu ileti ticari elektronik iletidir.", "?t=" + TOKEN]) {
    assert.ok(b.includes(p), "imzada eksik: " + p);
  }
});

test("imza birimi: müşteriye giden tam gövde (gövde + imza) em dash taşımaz", () => {
  const g = govdeyeImzaEkle(GOVDE, KIRACI, TOKEN) as string;
  assert.ok(!g.includes("—"), "giden e-postada em dash var:\n" + g);
  assert.ok(g.startsWith(GOVDE + "\n\n" + KIRACI.legal_name), "imza gövdeden boş satırla ayrılmıyor");
  assert.equal(govdeyeImzaEkle(g, KIRACI, TOKEN), g, "çift imza");
});

test("safGovde: yeni imza gövdeden ayıklanır", () => {
  const g = govdeyeImzaEkle(GOVDE, KIRACI, TOKEN) as string;
  assert.equal(safGovde(g), GOVDE);
  assert.equal(safGovde("Subject: Konu\n\n" + g), GOVDE);
});

test("safGovde: eski \\n—\\n imzası (kayıtlı taslaklar) hâlâ ayıklanır", () => {
  const eski = GOVDE + "\n\n—\nÖrnek Tekstil A.Ş.\nMERSİS: 1111111111111111\n\nBu ileti ticari elektronik iletidir.\nListeden çıkmak için: https://recla.app/ret.html?t=x";
  assert.equal(safGovde(eski), GOVDE);
});

test("safGovde: imzasız metin değişmez", () => {
  assert.equal(safGovde(GOVDE), GOVDE);
});

// Bilinçli istisna: kvkkFiltresi'nin iki sebebi n8n-workflows/enrich-lead.json
// içindeki kopyayla birebir eşlik testine bağlı (test/enrich-lead.test.mjs).
// İkisi birlikte değişmeli; kopya bu PR'ın kapsamı dışında (uyum.js dışında
// davranış değişmez). index.ts yalnız .kabul'u okur; bu sebep ekrana basılmaz.
const ESLIK_ISTISNASI = [
  '"kişisel görünüyor (ad.soyad kalıbı) — KVKK"',
  '"kurumsal rol kutusu değil — KVKK (kişi adına kayıtlı olabilir)"',
];

test("kapsam: uyum.js'te yorum/regex dışında em dash yok", () => {
  const satirlar = readFileSync(new URL("./uyum.js", import.meta.url), "utf8").split("\n");
  const sorun: string[] = [];
  satirlar.forEach((satir, i) => {
    if (!satir.includes("—")) return;
    if (ESLIK_ISTISNASI.some((x) => satir.includes(x))) return;
    if (/^\s*(\/\/|\*|\/\*)/.test(satir)) return;                 // yorum satırı
    let s = satir.replace(/\s\/\/.*$/, "");                        // satır sonu yorumu
    s = s.replace(/\/(?:\\.|\[[^\]\n]*\]|[^/\n\\"'`])+\/[gimsuy]*/g, ""); // regex literal
    if (s.includes("—")) sorun.push(`${i + 1}: ${satir.trim().slice(0, 90)}`);
  });
  assert.deepEqual(sorun, [], "görünen dizgede em dash:\n" + sorun.join("\n"));
});

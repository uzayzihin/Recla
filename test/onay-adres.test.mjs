// =============================================================================
// Onay ekranı bağlantısı → kabuğun kendi Onay görünümü (/app#onay) · KİKS §EH2 · sıra kapısı
//   node --test test/onay-adres.test.mjs
//
// WA komutu ve sohbet onay aracı iş ortağına ONAY_EKRANI_ADRESI'ni verir. Adres eski uygulama yolundan
// (/app/uygulama/onay) kabuğun Onay sekmesine (/app#onay) taşındı. Kabuktaki gerçek Onay görünümü
// (partiler + açık dokunuşla gönderim) PR #208 ile gelir; o yokken bağlantı işe yaramaz. Bu yüzden son
// test #208 birleşmeden KIRMIZIDIR: adres değişikliği #208'den önce canlıya çıkamaz
// (sıra: #205 → dağıtım → #207 → #208 → bu commit → dağıtım).
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ONAY_EKRANI_ADRESI } from "../supabase/functions/claude-proxy/onay-kapisi.js";

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), "utf8");
const INDEX = oku("supabase/functions/claude-proxy/index.ts");

test("adres kabuğun Onay görünümü: https://recla.app/app#onay", () => {
  assert.equal(ONAY_EKRANI_ADRESI, "https://recla.app/app#onay");
  const u = new URL(ONAY_EKRANI_ADRESI);
  assert.equal(u.pathname, "/app");
  assert.equal(u.hash, "#onay");
});

test("eski uygulama yolu (/app/uygulama/onay) sunucu kodunda 0; bağlantı yalnız sabitten", () => {
  for (const y of ["supabase/functions/claude-proxy/index.ts", "supabase/functions/claude-proxy/onay-kapisi.js"]) {
    assert.equal((oku(y).match(/app\/uygulama\/onay/g) || []).length, 0, `${y}: eski yol`);
  }
  assert.ok(!/recla\.app\/app#onay/.test(INDEX), "index.ts adresi elle yazıyor; ONAY_EKRANI_ADRESI kullanılmalı");
  assert.ok((INDEX.match(/\$\{ONAY_EKRANI_ADRESI\}/g) || []).length >= 4, "bağlantı veren yollar sabiti kullanmıyor");
});

test("/app kabuğa gider ve #onay işareti Onay sekmesini açar", () => {
  const v = JSON.parse(oku("vercel.json"));
  const kural = (v.rewrites || []).find((r) => r.source === "/app");
  assert.equal(kural?.destination, "/app/index.html", "/app kabuğa yönlenmiyor");
  const kabuk = oku("app/index.html");
  assert.match(kabuk, /const KOK = \{[^}]*\bonay: OnayEkrani\b/, "kabukta onay sekmesi yok");
  assert.match(kabuk, /location\.hash\.slice\(1\)\.toLowerCase\(\)\.split\("-"\)/, "kabuk hash işaretini okumuyor");
  assert.match(kabuk, /sekme: t\.find\(x => KOK\[x\]\)/, "hash işareti sekmeye bağlanmıyor");
});

test("SIRA KAPISI · kabuktaki gerçek Onay görünümü (#208: partiler + açık dokunuşla gönderim) var", () => {
  const veri = oku("assets/app-kabuk-veri.js");
  assert.match(veri, /function partiOnayla\(id, gorulen\)/,
    "#208 (kabuk onay ekranı) birleşmeden /app#onay adresi canlıya çıkamaz: kabukta parti onayı yok");
  const i = veri.indexOf("function partiOnayla(");
  assert.ok(veri.slice(i, i + 2000).includes("approve-batch"), "kabuk onayı Onay ekranı ucuna (/approve-batch) gitmiyor");
});

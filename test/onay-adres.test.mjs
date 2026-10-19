// =============================================================================
// Onay ekranı bağlantısı · tek sabit + SIRA KAPISI (yeni kabuğun çekmece "Onay" satırı) · KİKS §EO · §EQ
//   node --test test/onay-adres.test.mjs
//
// WA komutu, sohbet onay aracı ve taslak cevapları iş ortağına ONAY_EKRANI_ADRESI'ni verir. Adres tek yerden kurulur
// (RECLA_KOKU + ONAY_EKRANI_YOLU). Kabuk içi Onay ekranı yeni kabuğun (claude.ai kabuğu) çekmece "Onay" satırı olacak
// (DL4 EK 31, dal app/kabuk-claude-onay); yolu ve kabuktaki işareti o PR'da belli olur. O güne dek:
//   · yol bugünkü canlı Onay ekranıdır (bağlantı kırılmaz),
//   · SIRA KAPISI testi KIRMIZIDIR: yeni kabuğun yolu/işareti yer tutucu (████) ve yol henüz ona çevrilmedi.
// Bu PR yeni kabuğun Onay ekranı canlıya çıkmadan birleşmez. Park edilen ilk deneme: proxy/onay-adres-park 3e904639.
// =============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  RECLA_KOKU, ONAY_EKRANI_YOLU, ONAY_EKRANI_ADRESI, YENI_KABUK_ONAY_YOLU, YENI_KABUK_ONAY_ISARETI,
} from "../supabase/functions/claude-proxy/onay-kapisi.js";

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), "utf8");
const INDEX = oku("supabase/functions/claude-proxy/index.ts");
const KAPI = oku("supabase/functions/claude-proxy/onay-kapisi.js");
const YER_TUTUCU = "████";
// Yeni kabuğun aday dosyaları (/app ve /m/app aynı kabuk, §EO); işaret bunlardan birinde aranır.
const KABUK_DOSYALARI = ["app/index.html", "m/app/index.html", "assets/app-kabuk-veri.js"];

test("adres tek sabitten: kök + yol; yol '/' ile başlar, kök https://recla.app", () => {
  assert.equal(RECLA_KOKU, "https://recla.app");
  assert.ok(ONAY_EKRANI_YOLU.startsWith("/"), ONAY_EKRANI_YOLU);
  assert.equal(ONAY_EKRANI_ADRESI, RECLA_KOKU + ONAY_EKRANI_YOLU);
  // onay-kapisi.js'te adres elle birleştirilmiş tek dizge olarak yazılmaz.
  assert.ok(!/ONAY_EKRANI_ADRESI = "https:\/\//.test(KAPI), "adres sabit dizge, yoldan kurulmuyor");
});

test("sunucu kodu adresi elle yazmaz; bağlantı veren her yol sabiti kullanır", () => {
  assert.ok(!/recla\.app\/app(\/uygulama)?(\/onay|#onay)/.test(INDEX), "index.ts Onay adresini elle yazıyor");
  assert.ok((INDEX.match(/\$\{ONAY_EKRANI_ADRESI\}/g) || []).length >= 4, "bağlantı veren yollar sabiti kullanmıyor");
});

test("bugünkü yol canlıda karşılanır (geçişe dek bağlantı kırılmaz)", () => {
  const v = JSON.parse(oku("vercel.json"));
  const yol = ONAY_EKRANI_YOLU.split("#")[0];
  const kural = (v.rewrites || []).find((r) => r.source === yol)
    || (v.rewrites || []).find((r) => r.source.endsWith("/:yol*") && yol.startsWith(r.source.replace("/:yol*", "/")));
  assert.ok(kural, `${yol} için vercel yönlendirmesi yok`);
});

test("SIRA KAPISI · yeni kabuğun çekmece 'Onay' satırı var ve adres ona çevrildi (DL4 EK 31 birleşmeden kırmızı)", () => {
  assert.notEqual(YENI_KABUK_ONAY_YOLU, YER_TUTUCU, "yeni kabuğun Onay yolu yer tutucu: DL4 EK 31 PR'ı (app/kabuk-claude-onay) bekleniyor");
  assert.notEqual(YENI_KABUK_ONAY_ISARETI, YER_TUTUCU, "yeni kabuğun Onay işareti yer tutucu: DL4 EK 31 PR'ı bekleniyor");
  const bulunan = KABUK_DOSYALARI.filter((y) => existsSync(new URL(`../${y}`, import.meta.url)) && oku(y).includes(YENI_KABUK_ONAY_ISARETI));
  assert.ok(bulunan.length > 0, `yeni kabukta '${YENI_KABUK_ONAY_ISARETI}' işareti yok (${KABUK_DOSYALARI.join(" · ")})`);
  assert.equal(ONAY_EKRANI_YOLU, YENI_KABUK_ONAY_YOLU, "adres yeni kabuğun Onay satırına çevrilmedi");
  assert.ok(!INDEX.includes("app/uygulama/onay") && !KAPI.includes('"/app/uygulama/onay"'), "eski uygulama yolu kaldı");
});

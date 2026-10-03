// Bölge × adres türü hukuk kapısı — uyum.js bolgeAdresKapisi / istemAdresKurali / leadBolgesi
// ve claude-proxy/index.ts bağlantısı.
// Koşu (ağ yok): node --test test/hukuk-bolge-kapisi.test.mjs
//
// Bulgu (3 Eki 2026, düzeltme turu §3.1 · §3.4): taslak istemi kural 10 "Mesajı asla info@,
// support@, admin@, receptionist@ gibi kapı bekçisi … adreslerine gidecek şekilde yazma" diyordu.
// Türkiye'de yasal küme YALNIZ kurumsal rol kutusu (ai-automation SKILL §2.3 · uyum.js
// kvkkFiltresi) → yasal ∩ istem = 0 adres. Kural: SKILL §0 "H (yerel hukuk) — her şeyi ezer".
// Hunter yolu (recla_enrich_emails + auto_enrich) kvkkFiltresi'ni bölgeden bağımsız uyguluyordu;
// artık alıcının bölgesine göre süzer, bölgesi bilinmeyen lead'e adres yazmaz (en sıkı kural).
//
// KIRMIZI: bu dosya eski ağaçta (origin/main) koşunca "TR yasal ∩ istem" ölçümü 0 verir ve
// yeni işlevler yok diye düşer. Kural 10 eski ağaçta index.ts'ten okunur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const UYUM = new URL("../supabase/functions/claude-proxy/uyum.js", import.meta.url);
const U = await import(UYUM.href);
const INDEX = readFileSync(new URL("../supabase/functions/claude-proxy/index.ts", import.meta.url), "utf8");

// ── Kural 10 metni: yeni kodda istemAdresKurali, eski kodda draftSystem şablonundaki satır ──
function kural10(bolge) {
  if (typeof U.istemAdresKurali === "function") return U.istemAdresKurali(bolge);
  const bas = INDEX.indexOf("const draftSystem");
  const govde = INDEX.slice(bas, INDEX.indexOf("`;", bas));
  const m = govde.match(/^10\. .*$/m);
  return m ? m[0] : "";
}

// İstem bir adres türüne yazmayı yasaklıyor mu? Yasak cümlesi = katlanmış metinde
// "asla · yazma · yasak · elenmeli · onerme" geçen cümle. Rol kutusu, cümle o kutuyu
// (local@) ya da "kapı bekçisi/gatekeeper" sınıfını anıyorsa yasaktır.
const YASAK_SOZ = ["asla", "yazma", "yasak", "elenmeli", "onerme"];
function istemIzinVerir(metin, email, tur) {
  const k = U.trKatla(metin);
  const cumleler = k.split(/(?<=[.!?;])\s+/).filter((c) => YASAK_SOZ.some((s) => c.includes(s)));
  const yerel = U.trKatla(email.split("@")[0]);
  return !cumleler.some((c) => {
    if (tur === "rol") return c.includes(`${yerel}@`) || c.includes("kapi bekcisi") || c.includes("gatekeeper");
    if (tur === "kisi") return c.includes("ad.soyad") || c.includes("kisi adli");
    return c.includes("gmail") || c.includes("kisisel posta");
  });
}

// Türkiye alıcısı · tacir: örnek adresler ve türü (kişi adlı örnekler uydurma kişidir).
const TR_ORNEK = [
  ["info@ornekfirma.com.tr", "rol"],
  ["destek@ornekfirma.com.tr", "rol"],
  ["ahmet.yilmaz@ornekfirma.com.tr", "kisi"],
  ["ornekfirma@gmail.com", "kisisel"],
];
// Türkiye yasası (SKILL §2.3): yalnız kurumsal kutu. kvkkFiltresi eski ağaçta da var.
const trYasal = (e) => U.kvkkFiltresi(e).kabul && !e.endsWith("@gmail.com");

test("KIRMIZI ölçüm: Türkiye alıcısında yasal ∩ istem kümesi boş değil", () => {
  const metin = kural10("TR");
  assert.ok(metin, "kural 10 metni bulunamadı");
  const kesisim = TR_ORNEK.filter(([e, tur]) => trYasal(e) && istemIzinVerir(metin, e, tur));
  console.log(`# TR yasal ∩ istem = ${kesisim.length} (${kesisim.map(([e]) => e).join(", ") || "yok"})`);
  assert.ok(kesisim.length > 0, "Türkiye'de istem yasal adreslerin hepsini eliyor (kural 10)");
  // Kişi adlı ve kişisel posta istemde de yasak kalmalı (KVKK).
  assert.equal(istemIzinVerir(metin, "ahmet.yilmaz@ornekfirma.com.tr", "kisi"), false, "TR istemi kişi adlı adrese izin veriyor");
  assert.equal(istemIzinVerir(metin, "ornekfirma@gmail.com", "kisisel"), false, "TR istemi kişisel postaya izin veriyor");
});

// ── Bölge × adres türü tablosu (düzeltme turu §3.1) ─────────────────────────────
const TABLO = [
  // [bölge, adres, ops, beklenen kabul, beklenen tür, açıklama]
  ["TR", "info@ornekfirma.com.tr", {}, true, "rol", "TR rol kutusu geçer"],
  ["TR", "Satis@OrnekFirma.com.tr", {}, true, "rol", "TR rol kutusu büyük harfle de geçer (trKatla)"],
  ["TR", "ahmet.yilmaz@ornekfirma.com.tr", {}, false, "kisi", "TR kişi adlı ret (KVKK)"],
  ["TR", "sbolat@ornekfirma.com.tr", {}, false, "kisi", "TR tek kelime kişi adı ret"],
  ["TR", "ornekfirma@gmail.com", {}, false, "kisisel", "TR kişisel posta ret"],
  ["TR", "info@ornekfirma.com.tr", { bicim: "tuketici" }, false, "rol", "TR tüketici: hepsi ret"],
  ["DE", "info@beispiel.de", {}, false, "rol", "AB · Almanya rol kutusu ret (rızasız)"],
  ["FR", "jean.dupont@exemple.fr", {}, true, "kisi", "AB · Fransa kişi adlı kurumsal izinli"],
  ["FR", "jean@gmail.com", {}, false, "kisisel", "AB · Fransa kişisel posta ret"],
  ["IE", "mary.byrne@example.ie", {}, false, "kisi", "AB · İrlanda kişi adlı ret"],
  ["US", "jane.doe@example.com", {}, true, "kisi", "ABD kişi adlı izinli (4 şart)"],
  ["US", "info@example.com", {}, true, "rol", "ABD rol kutusu izinli"],
  ["GB", "info@example.co.uk", {}, false, "rol", "BK biçim bilinmiyor: ret (sole trader olabilir)"],
  ["GB", "info@example.co.uk", { bicim: "tuzel" }, true, "rol", "BK Ltd/LLP rol kutusu izinli"],
  ["", "info@ornekfirma.com.tr", {}, false, "rol", "bölge bilinmiyor: en sıkı kural, rol kutusu da ret"],
  ["", "jane.doe@example.com", {}, false, "kisi", "bölge bilinmiyor: kişi adlı ret"],
  ["XX", "info@example.xx", {}, false, "rol", "haritada olmayan bölge: ret"],
  ["TR", "info@ajans.com", { alanAdi: "https://www.ornekfirma.com.tr/" }, false, "baska_alan", "firmanın alan adı dışı adres ret"],
];

test("bolgeAdresKapisi: bölge × adres türü tablosu", () => {
  assert.equal(typeof U.bolgeAdresKapisi, "function", "uyum.js bolgeAdresKapisi dışa vermiyor");
  for (const [bolge, email, ops, kabul, tur, ne] of TABLO) {
    const r = U.bolgeAdresKapisi(email, bolge, ops);
    assert.equal(r.kabul, kabul, `${ne}: ${r.sebep}`);
    assert.equal(r.tur, tur, `${ne}: tür`);
    assert.ok(r.sebep && !r.sebep.toLowerCase().includes(email.toLowerCase()), `${ne}: sebep boş ya da adresi içeriyor`);
    if (!kabul && bolge === "TR" && tur !== "baska_alan" && !ops.bicim) assert.match(r.sebep, /KVKK/, `${ne}: KVKK sebebi yok`);
    if (bolge === "") assert.match(r.sebep, /bilinmiyor — en sıkı kural/, `${ne}: bilinmeyen bölge kendi dalından geçmiyor`);
    if (bolge === "XX") assert.match(r.sebep, /haritasında yok/, `${ne}: haritada olmayan bölge sebebi`);
  }
});

test("bolgeAdresKapisi: Türkiye kuralı kvkkFiltresi ile aynı cevabı verir (kurumsal alan adında)", () => {
  const kulliyat = ["info@a.com.tr", "bilgi@a.com.tr", "iletisim@a.com.tr", "satis@a.com.tr", "INFO@a.com.tr",
    "info.istanbul@a.com.tr", "ahmet.yilmaz@a.com.tr", "mehmet@a.com.tr", "rezervasyon@a.com.tr", "hr@a.com.tr"];
  for (const e of kulliyat) {
    assert.equal(U.bolgeAdresKapisi(e, "TR").kabul, U.kvkkFiltresi(e).kabul, e);
  }
});

test("leadBolgesi: yalnız kayıtta yazılı ülke; tahmin yok", () => {
  assert.equal(typeof U.leadBolgesi, "function");
  const places = { raw: { addressComponents: [
    { longText: "Kadıköy", shortText: "Kadıköy", types: ["administrative_area_level_2", "political"] },
    { longText: "Türkiye", shortText: "TR", types: ["country", "political"] },
  ] } };
  assert.equal(U.leadBolgesi(places), "TR");
  assert.equal(U.leadBolgesi({ raw: { address_components: [{ short_name: "us", types: ["country"] }] } }), "US");
  assert.equal(U.leadBolgesi({ country: "de" }), "DE");
  // Telefon öneki ve alan adı uzantısı kanıt sayılmaz.
  assert.equal(U.leadBolgesi({ phone: "+90 212 000 00 00", website: "https://ornek.com.tr", raw: {} }), "");
  assert.equal(U.leadBolgesi(null), "");
});

test("istemAdresKurali: Türkiye'de izinli küme, izinli bölgede ders cümlesi, bilinmeyende adres yok", () => {
  assert.equal(typeof U.istemAdresKurali, "function");
  const tr = U.istemAdresKurali("TR");
  assert.ok(!/gatekeeper|kapı bekçisi/i.test(tr), "TR istemi rol kutusunu yasaklıyor");
  assert.match(tr, /info@/);
  assert.match(tr, /ad\.soyad@/);
  const us = U.istemAdresKurali("US");
  assert.ok(us.startsWith(U.DERS_ADRES_KURALI), "ABD'de ders cümlesi kalmalı");
  const bos = U.istemAdresKurali("");
  assert.ok(!bos.includes("info@") && !bos.includes("GATEKEEPER"), "bölgesi bilinmeyende adres/ders cümlesi var");
  assert.ok(!U.istemAdresKurali("DE").includes("GATEKEEPER"), "Almanya'da ders cümlesi kalmamalı (adres izni yok)");
  assert.ok(U.istemAdresKurali("TR", { bicim: "tuketici" }).includes("izinli adres kümesi yok"));
});

test("index.ts: kural 10 bölgeye bağlı, iki Hunter yolu bölge kapısından geçiyor", () => {
  assert.ok(!INDEX.includes("Mesajı asla info@, support@, admin@, receptionist@"), "eski kural 10 sabit metni duruyor");
  assert.match(INDEX, /const draftSystemFor = \(bolge: string\) => `/);
  assert.ok(INDEX.includes("${istemAdresKurali(bolge)}"), "draftSystemFor kural 10'u istemAdresKurali'dan almıyor");
  assert.ok(!/system: draftSystem[,\s]/.test(INDEX), "bölgesiz draftSystem kullanımı kaldı");
  const kapiCagrisi = INDEX.match(/bolgeAdresKapisi\(e\.value, bolge, \{ alanAdi: domain \}\)/g) ?? [];
  assert.equal(kapiCagrisi.length, 2, "iki Hunter yolundan biri bölge kapısını çağırmıyor");
  // Bölge iki yolda da lead kaydından okunur (sabit/varsayılan bölge yok).
  const bolgeOku = INDEX.match(/const bolge = (bolgeByPlace\.get\(lead\.place_id\) \|\| )?leadBolgesi\(lead\);/g) ?? [];
  assert.equal(bolgeOku.length, 2, "Hunter yollarından biri bölgeyi lead kaydından okumuyor");
  assert.ok(!/kvkkFiltresi\(e\.value\)/.test(INDEX), "bölgesiz kvkkFiltresi çağrısı kaldı");
  // recla_enrich_emails bölgeyi okuyabilmek için raw seçer; auto-enrich place_id ile eşler.
  assert.match(INDEX, /\.select\("id, business_name, website, email, raw"\)/);
  assert.match(INDEX, /bolgeByPlace\.get\(lead\.place_id\)/);
  // Elenen adres sonuçta dönmez: ret yalnız tür + sebep (+ dayanak).
  assert.ok(!/ret = kapi[^;]*email: x\.e/.test(INDEX), "ret listesi adresi taşıyor");
  // Sohbet istemindeki araç tarifi artık karar verici adresini Türkiye'de istemiyor.
  assert.ok(!INDEX.includes("Sadece karar vericilerin (Owner, Founder, Head of Sales, Operations Manager) doğrulanmış maillerine odaklanılmalı"));
});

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
  assert.match(INDEX, /\.select\("id, business_name, website, email, raw, source"\)/);
  assert.match(INDEX, /bolgeByPlace\.get\(lead\.place_id\)/);
  // Elenen adres sonuçta dönmez: ret yalnız tür + sebep (+ dayanak).
  // (denetçi #132: eski dar regex 'adres: x.e.value' mutantını kaçırıyordu) — map gövdesi x.e'ye hiç dokunmaz.
  const retMap = [...INDEX.matchAll(/const ret = kapi\.filter\(\(x\) => !x\.k\.kabul\)\.map\(\(x\) => \(\{([^}]*)\}\)\)/g)].map((m) => m[1]);
  assert.equal(retMap.length, 2, "iki Hunter yolunun ret listesi bulunamadı");
  for (const govde of retMap) {
    assert.ok(!/x\.e\b/.test(govde), `ret listesi adres nesnesine dokunuyor: ${govde}`);
    const anahtar = govde.split(",").map((p) => p.split(":")[0].trim()).filter(Boolean);
    assert.ok(anahtar.every((k) => ["tur", "sebep", "dayanak"].includes(k)), `ret listesinde fazla alan: ${anahtar}`);
  }
  // Sohbet istemindeki araç tarifi artık karar verici adresini Türkiye'de istemiyor.
  assert.ok(!INDEX.includes("Sadece karar vericilerin (Owner, Founder, Head of Sales, Operations Manager) doğrulanmış maillerine odaklanılmalı"));
});

// ── Onarım 2 (denetçi #132): bütün hücreler · lead yolu · update/add_lead gövdesi ──

// §3.1'den BAĞIMSIZ kopya: otomatik yolda kabul eden hücreler (geri kalan her hücre ret).
const KABUL = new Set([
  "TR|rol|", "US|rol|", "US|kisi|", "US|kisisel|", "FR|rol|", "FR|kisi|", "ES|kisi|",
  "SG|rol|", "SG|kisi|", "SG|kisisel|", "GB|rol|tuzel", "GB|kisi|tuzel", "SE|rol|tuzel", "SE|kisi|tuzel",
  // tüzel biçim, biçimsiz izinli hücreyi kapatmaz
  "TR|rol|tuzel", "US|rol|tuzel", "US|kisi|tuzel", "US|kisisel|tuzel", "FR|rol|tuzel", "FR|kisi|tuzel",
  "ES|kisi|tuzel", "SG|rol|tuzel", "SG|kisi|tuzel", "SG|kisisel|tuzel",
]);
const BOLGELER = ["TR", "US", "GB", "FR", "NL", "IE", "SE", "DE", "ES", "IT", "CA", "JP", "AU", "NZ", "BR", "AR", "SG", "AE"];
const TUR_ORNEK = { rol: "info@ornek.example", kisi: "ayse.kaya@ornek.example", kisisel: "ornek@gmail.com" };

test("bolgeAdresKapisi: 18 bölge × 3 tür × 2 biçim — her hücre §3.1'e uyar", () => {
  assert.deepEqual(Object.keys(U.BOLGE_ADRES_KURALI).sort(), [...BOLGELER].sort(), "bölge anahtarları 18 değil");
  let say = 0;
  for (const b of BOLGELER) for (const [tur, email] of Object.entries(TUR_ORNEK)) for (const bicim of ["", "tuzel"]) {
    const r = U.bolgeAdresKapisi(email, b, bicim ? { bicim } : {});
    assert.equal(r.tur, tur, `${b} ${email} tür`);
    assert.equal(r.kabul, KABUL.has(`${b}|${tur}|${bicim}`), `${b} · ${tur} · ${bicim || "biçimsiz"}: ${r.sebep}`);
    assert.ok(!JSON.stringify(r).includes(email), `${b} ${tur}: sonuç adresi taşıyor`);
    say++;
  }
  assert.equal(say, 108);
});

test("leadAdresKapisi: kayıtlı adres bölgesine göre; gelen ileti istisnası yalnız kendi adresi", () => {
  assert.equal(typeof U.leadAdresKapisi, "function");
  const trLead = { email: "ayse.kaya@ornekfirma.com.tr", raw: { country: "TR" }, source: "manual" };
  const r1 = U.leadAdresKapisi(trLead);
  assert.equal(r1.kabul, false); assert.match(r1.sebep, /KVKK/);
  assert.ok(!JSON.stringify(r1).includes("ayse.kaya"), "ret sonucu adresi taşıyor");
  assert.equal(U.leadAdresKapisi({ ...trLead, email: "info@ornekfirma.com.tr" }).kabul, true);
  assert.equal(U.leadAdresKapisi({ email: "info@ornekfirma.com.tr", raw: null }).kabul, false, "bölgesiz kayıtlı adres geçti");
  assert.equal(U.leadAdresKapisi({ raw: {} }, "jane.doe@acme.example", { bolge: "us" }).kabul, true, "kullanıcının yazdığı bölge okunmadı");
  // Gelen ileti: karşı taraf bize yazdı → kendi adresine cevap kapıdan geçer; başka adres geçmez.
  const gelen = { email: "ornek.kisi@gmail.com", raw: null, source: "inbound_email" };
  assert.equal(U.leadAdresKapisi(gelen).kabul, true);
  assert.equal(U.leadAdresKapisi(gelen, "baska.kisi@gmail.com").kabul, false);
  assert.equal(U.leadAdresKapisi({ ...gelen, source: "manual" }).kabul, false);
});

// update/add_lead işleyici gövdesini index.ts'ten çıkarıp sahte veritabanıyla koştur (Deno yok).
import { stripTypeScriptTypes } from "node:module";
function isleyici(ad) {
  const bas = INDEX.indexOf(`case "${ad}": {`);
  assert.ok(bas > 0, `${ad} bulunamadı`);
  const gIlk = INDEX.indexOf("{", bas) + 1;
  let d = 1, i = gIlk;
  for (; d > 0 && i < INDEX.length; i++) { if (INDEX[i] === "{") d++; else if (INDEX[i] === "}") d--; }
  const govde = INDEX.slice(gIlk, i - 1);
  const js = stripTypeScriptTypes(`async function f(input: any, ctx: any, leadAdresKapisi: any, extractRealCorporateDomain: any) {${govde}}`);
  return new Function(`${js}; return f;`)();
}
function sahteDb(mevcut) {
  const yazilan = [];
  const kur = () => {
    const q = { _islem: "select", _veri: null };
    for (const m of ["select", "eq", "in", "neq"]) q[m] = () => q;
    q.update = (v) => { q._islem = "update"; q._veri = v; return q; };
    q.insert = (v) => { q._islem = "insert"; q._veri = v; return q; };
    q.maybeSingle = async () => {
      if (q._islem === "select") return { data: mevcut, error: null };
      yazilan.push({ islem: q._islem, veri: q._veri });
      return { data: { id: "L1", ...(mevcut ?? {}), ...q._veri }, error: null };
    };
    return q;
  };
  return { yazilan, ctx: { admin: { from: () => kur() }, owner: { id: "O1", meta: {} } } };
}
const alanAdi = (w) => (w ? String(w).replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] : null);

test("recla_update_lead / recla_add_lead: kapıdan geçmeyen e-posta kayda geçmez, yanıtta adres yok", async () => {
  const upd = isleyici("recla_update_lead");
  const add = isleyici("recla_add_lead");
  const K = U.leadAdresKapisi;

  // update · TR kişi adlı → email yazılmaz (yalnız adres verildi → hata), yanıtta adres yok
  let db = sahteDb({ id: "L1", website: "https://ornekfirma.com.tr", raw: { country: "TR" } });
  let r = await upd({ lead_id: "L1", email: "ayse.kaya@ornekfirma.com.tr" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan.length, 0, "TR kişi adlı adres yazıldı");
  assert.ok(!r.content.includes("ayse.kaya"), "yanıt adresi taşıyor");
  assert.match(r.content, /E-posta yazılmadı/);

  // update · TR kişi adlı + not → not yazılır, email yazılmaz
  db = sahteDb({ id: "L1", website: "https://ornekfirma.com.tr", raw: { country: "TR" } });
  r = await upd({ lead_id: "L1", email: "ayse.kaya@ornekfirma.com.tr", notes: "ara" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan.length, 1); assert.equal(db.yazilan[0].veri.email, undefined); assert.equal(db.yazilan[0].veri.notes, "ara");
  assert.match(r.content, /E-posta yazılmadı/); assert.ok(!r.content.includes("ayse.kaya"), "kısmi güncelleme yanıtı adresi taşıyor");

  // update · TR rol kutusu → yazılır
  db = sahteDb({ id: "L1", website: "https://ornekfirma.com.tr", raw: { country: "TR" } });
  await upd({ lead_id: "L1", email: "info@ornekfirma.com.tr" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan[0]?.veri.email, "info@ornekfirma.com.tr");

  // update · bölgesiz kayıt → yazılmaz; kullanıcı bolge yazarsa raw.country'ye işlenir ve kapı onu okur
  db = sahteDb({ id: "L1", website: null, raw: null });
  await upd({ lead_id: "L1", email: "jane.doe@acme.example" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan.length, 0, "bölgesiz lead'e adres yazıldı");
  db = sahteDb({ id: "L1", website: null, raw: { rating: 4 } });
  await upd({ lead_id: "L1", email: "jane.doe@acme.example", bolge: "us" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan[0]?.veri.email, "jane.doe@acme.example");
  assert.deepEqual(db.yazilan[0]?.veri.raw, { rating: 4, country: "US" });

  // add · bölgesiz → lead eklenir, email eklenmez; TR + gmail → eklenmez; TR + info@ → eklenir
  db = sahteDb(null);
  r = await add({ business_name: "Örnek", email: "info@ornekfirma.com.tr" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan[0].veri.email, undefined, "bölgesiz manuel lead'e adres yazıldı");
  assert.ok(!r.content.includes("info@ornekfirma"), "yanıt reddedilen adresi taşıyor");
  db = sahteDb(null);
  await add({ business_name: "Örnek", email: "ornekfirma@gmail.com", bolge: "TR" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan[0].veri.email, undefined);
  db = sahteDb(null);
  await add({ business_name: "Örnek", email: "info@ornekfirma.com.tr", bolge: "TR" }, db.ctx, K, alanAdi);
  assert.equal(db.yazilan[0].veri.email, "info@ornekfirma.com.tr");
  assert.deepEqual(db.yazilan[0].veri.raw, { country: "TR" });
});

test("index.ts: gönderim ve taslak yolları kayıtlı adresi yeniden sınar", () => {
  const blok = (bas, son) => { const i = INDEX.indexOf(bas); assert.ok(i > 0, bas); return INDEX.slice(i, INDEX.indexOf(son, i)); };
  const yollar = {
    "recla_send_email": blok('case "recla_send_email": {', "gmail/v1/users/me/messages/send"),
    "dispatchEmailBatch": blok("async function dispatchEmailBatch(", "gmail/v1/users/me/messages/send"),
    "taslak (send_batch)": blok('const draftSysFor = (l: any)', "const auditBlock = buildDraftAuditBlock(auditByLead.get(leadId)"),
    "enrich kayıtlı adres": blok('case "recla_enrich_emails": {', "const domain = extractRealCorporateDomain(lead.website);"),
  };
  for (const [ad, metin] of Object.entries(yollar)) {
    const m = metin.match(/const (\w+) = leadAdresKapisi\(lead, lead\.email/);
    assert.ok(m, `${ad}: kayıtlı adres kapıdan geçmiyor`);
    assert.ok(new RegExp(`!${m[1]}\\.kabul|${m[1]}\\.kabul\\s*\\?`).test(metin), `${ad}: kapı sonucu kullanılmıyor`);
    // ret mesajında adres yok
    for (const satir of metin.split("\n").filter((s) => /hukuk kapısından geçme|Mail gönderilmedi — \$\{adresKapi/.test(s))) {
      assert.ok(!/lead\.email/.test(satir), `${ad}: ret iletisi adresi taşıyor: ${satir.trim()}`);
    }
  }
  // Gönderim selektleri bölge + istisna alanlarını okur.
  assert.match(yollar["recla_send_email"], /select\("id, email, business_name, contact_name, website, raw, source"\)/);
  assert.match(yollar["dispatchEmailBatch"], /select\("id, email, business_name, website, raw, source"\)/);
});

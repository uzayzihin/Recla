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
    if (bolge === "") assert.match(r.sebep, /bilinmiyor; en sıkı kural/, `${ne}: bilinmeyen bölge kendi dalından geçmiyor`);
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

// ── Düzenek: index.ts'ten blok çıkar, tiplerini sök, enjekte edilen bağımlılıklarla koştur (Deno yok) ──
import { stripTypeScriptTypes } from "node:module";
function blokCikar(bas) {
  const i0 = INDEX.indexOf(bas);
  assert.ok(i0 >= 0, `${bas} bulunamadı`);
  const g = INDEX.indexOf("{", i0 + bas.length - 1) ;
  let d = 0, i = g;
  for (; i < INDEX.length; i++) { if (INDEX[i] === "{") d++; else if (INDEX[i] === "}") { d--; if (d === 0) break; } }
  return { tam: INDEX.slice(i0, i + 1), govde: INDEX.slice(g + 1, i) };
}
// extractRealCorporateDomain + NON_CORPORATE_DOMAINS gerçek koddan.
const ALAN = (() => {
  const set = INDEX.slice(INDEX.indexOf("const NON_CORPORATE_DOMAINS = "), INDEX.indexOf("]);", INDEX.indexOf("const NON_CORPORATE_DOMAINS = ")) + 3);
  const fn = blokCikar("function extractRealCorporateDomain(").tam;
  return new Function(`${stripTypeScriptTypes(`function __s() {\n${set}\n${fn}\nreturn extractRealCorporateDomain;\n}`)}\nreturn __s();`)();
})();
const ENJ = { leadAdresKapisi: U.leadAdresKapisi, leadBolgeKaynagi: U.leadBolgeKaynagi, leadBolgesi: U.leadBolgesi,
  bolgeAdresKapisi: U.bolgeAdresKapisi, extractRealCorporateDomain: ALAN };
function derle(kod, ek = {}) {
  const enj = { ...ENJ, ...ek };
  const adlar = Object.keys(enj);
  const f = new Function(...adlar, `${stripTypeScriptTypes(`function __s() {\n${kod}\n}`)}\nreturn __s();`);
  return f(...adlar.map((a) => enj[a]));
}
const isleyici = (ad, ek) => derle(`return async function (input: any, ctx: any) {${blokCikar(`case "${ad}": {`).govde}}`, ek);

// Sahte veritabanı: seçilen sütunları YANSITIR (select'ten düşen alan yok olur), her sorgunun
// süzgeçlerini ve yazımlarını kaydeder.
function sahteVt(tablolar) {
  const kayit = { sorgu: [], yazim: [] };
  const from = (t) => {
    const q = { t, islem: "select", kolon: "*", sz: [], veri: null, head: false };
    const sat = () => (tablolar[t] ?? []).filter((r) => q.sz.every(([k, v, op]) =>
      op === "in" ? v.includes(r[k]) : op === "eq" ? r[k] === v : true));
    const yansit = (r) => {
      if (!r || q.kolon === "*" || q.kolon === "id") return r;
      const o = {}; for (const k of q.kolon.split(",").map((x) => x.trim())) if (k in r) o[k] = r[k]; return o;
    };
    const bitir = () => {
      kayit.sorgu.push({ t, islem: q.islem, sz: q.sz.map(([k, v, op]) => `${op}:${k}=${v}`) });
      if (q.islem !== "select") {
        kayit.yazim.push({ t, islem: q.islem, veri: q.veri, sz: q.sz });
        const hedef = q.islem === "insert" ? null : sat()[0];
        return { data: hedef || q.islem === "insert" ? yansit({ id: "YENI", ...(hedef ?? {}), ...q.veri }) : null, error: null };
      }
      return null;
    };
    Object.assign(q, {
      select(k, o) { if (q.islem === "select") q.kolon = k ?? "*"; else q.kolonDon = k; q.head = !!o?.head; return q; },
      eq(k, v) { q.sz.push([k, v, "eq"]); return q; }, in(k, v) { q.sz.push([k, v, "in"]); return q; },
      neq() { return q; }, gte() { return q; }, order() { return q; }, limit() { return q; },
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
  // parti_onay_gecerli (0108): bu dosya adres kapısını sınar; onay kapısı test/onay-ef.test.mjs'te.
  return { kayit, admin: { from, rpc: async () => ({ data: [{ izin: true, sebep: "onaylandi" }], error: null }) } };
}
const PL = (ulke) => ({ addressComponents: [{ shortText: ulke, longText: ulke, types: ["country", "political"] }] });

test("E1 · recla_update_lead: beyan edilen ülke kayıtlı ülkeyi ezemez (KIRMIZI: TR + US/FR/SG → 3/3 ret)", async () => {
  const upd = isleyici("recla_update_lead");
  for (const beyan of ["US", "FR", "SG"]) {
    const vt = sahteVt({ leads: [{ id: "L1", owner_id: "O1", website: "https://firma.com.tr", raw: PL("TR"), email: null }] });
    const r = await upd({ lead_id: "L1", email: "ayse.kaya@firma.com.tr", bolge: beyan }, { admin: vt.admin, owner: { id: "O1", meta: {} } });
    assert.equal(vt.kayit.yazim.length, 0, `TR kaydı + beyan ${beyan}: kişi adlı adres ya da ülke yazıldı`);
    assert.ok(!r.content.includes("ayse.kaya"), "yanıt adresi taşıyor");
    assert.match(r.content, /ezilemez|çelişiyor/);
  }
  // Rol kutusu + çelişen beyan: en sıkı kural → o da yazılmaz; beyan raw'a geçmez.
  let vt = sahteVt({ leads: [{ id: "L1", owner_id: "O1", website: "https://firma.com.tr", raw: PL("TR") }] });
  await upd({ lead_id: "L1", email: "info@firma.com.tr", bolge: "US", notes: "x" }, { admin: vt.admin, owner: { id: "O1", meta: {} } });
  assert.equal(vt.kayit.yazim[0].veri.email, undefined); assert.equal(vt.kayit.yazim[0].veri.raw, undefined);
  // Aynı ülke beyanı: kayıt değişmez, rol kutusu yazılır.
  vt = sahteVt({ leads: [{ id: "L1", owner_id: "O1", website: "https://firma.com.tr", raw: PL("TR") }] });
  await upd({ lead_id: "L1", email: "info@firma.com.tr", bolge: "tr" }, { admin: vt.admin, owner: { id: "O1", meta: {} } });
  assert.equal(vt.kayit.yazim[0].veri.email, "info@firma.com.tr"); assert.equal(vt.kayit.yazim[0].veri.raw, undefined);
  // Önceki beyan da ezilemez.
  vt = sahteVt({ leads: [{ id: "L1", owner_id: "O1", website: null, raw: { country: "TR", country_kaynak: "beyan" } }] });
  await upd({ lead_id: "L1", email: "jane.doe@acme.example", bolge: "US" }, { admin: vt.admin, owner: { id: "O1", meta: {} } });
  assert.equal(vt.kayit.yazim.length, 0, "önceki beyan ezildi");
  // Ülke boşsa beyan yazılır, kaynağı işaretlenir, kapı onu okur.
  vt = sahteVt({ leads: [{ id: "L1", owner_id: "O1", website: null, raw: { rating: 4 } }] });
  await upd({ lead_id: "L1", email: "jane.doe@acme.example", bolge: "us" }, { admin: vt.admin, owner: { id: "O1", meta: {} } });
  assert.equal(vt.kayit.yazim[0]?.veri.email, "jane.doe@acme.example");
  assert.deepEqual(vt.kayit.yazim[0]?.veri.raw, { rating: 4, country: "US", country_kaynak: "beyan" });
  // Beyan çelişkisi Places kaydında leadBolgesi'ni de bilinmeyene düşürür (gönderim kapıları için).
  assert.equal(U.leadBolgesi({ raw: { ...PL("TR"), country: "US" } }), "");
});

test("recla_update_lead / recla_add_lead: ret yazılmaz, yanıtta adres yok, sahip süzgeci her sorguda", async () => {
  const upd = isleyici("recla_update_lead");
  const add = isleyici("recla_add_lead");
  const ctx = (vt) => ({ admin: vt.admin, owner: { id: "O1", meta: {} } });
  const tr = () => sahteVt({ leads: [{ id: "L1", owner_id: "O1", website: "https://ornekfirma.com.tr", raw: PL("TR") }] });

  let vt = tr();
  let r = await upd({ lead_id: "L1", email: "ayse.kaya@ornekfirma.com.tr" }, ctx(vt));
  assert.equal(vt.kayit.yazim.length, 0, "TR kişi adlı adres yazıldı");
  assert.ok(!r.content.includes("ayse.kaya")); assert.match(r.content, /E-posta yazılmadı/);

  vt = tr();
  r = await upd({ lead_id: "L1", email: "ayse.kaya@ornekfirma.com.tr", notes: "ara" }, ctx(vt));
  assert.equal(vt.kayit.yazim.length, 1); assert.equal(vt.kayit.yazim[0].veri.email, undefined); assert.equal(vt.kayit.yazim[0].veri.notes, "ara");
  assert.match(r.content, /E-posta yazılmadı/); assert.ok(!r.content.includes("ayse.kaya"), "kısmi güncelleme yanıtı adresi taşıyor");

  vt = tr();
  await upd({ lead_id: "L1", email: "info@ornekfirma.com.tr" }, ctx(vt));
  assert.equal(vt.kayit.yazim[0]?.veri.email, "info@ornekfirma.com.tr");
  // alanAdi: firmanın sitesi dışındaki adres (ajans) yazılmaz.
  vt = tr();
  await upd({ lead_id: "L1", email: "info@ajans.example" }, ctx(vt));
  assert.equal(vt.kayit.yazim.length, 0, "başka alan adındaki adres yazıldı");

  // Sahip süzgeci: başka sahibin lead'i okunmaz/yazılmaz; her leads sorgusu owner_id=O1 süzer.
  vt = sahteVt({ leads: [{ id: "L1", owner_id: "BASKA", website: "https://ornekfirma.com.tr", raw: PL("TR") }] });
  r = await upd({ lead_id: "L1", email: "info@ornekfirma.com.tr" }, ctx(vt));
  assert.equal(r.isError, true); assert.equal(vt.kayit.yazim.length, 0);
  vt = tr();
  await upd({ lead_id: "L1", email: "info@ornekfirma.com.tr", bolge: "TR" }, ctx(vt));
  for (const q of vt.kayit.sorgu.filter((q) => q.t === "leads")) assert.ok(q.sz.includes("eq:owner_id=O1"), `sahip süzgeçsiz leads sorgusu: ${q.islem}`);

  vt = sahteVt({ leads: [] });
  r = await add({ business_name: "Örnek", email: "info@ornekfirma.com.tr" }, ctx(vt));
  assert.equal(vt.kayit.yazim[0].veri.email, undefined, "bölgesiz manuel lead'e adres yazıldı");
  assert.ok(!r.content.includes("info@ornekfirma"));
  vt = sahteVt({ leads: [] });
  await add({ business_name: "Örnek", email: "ornekfirma@gmail.com", bolge: "TR" }, ctx(vt));
  assert.equal(vt.kayit.yazim[0].veri.email, undefined);
  vt = sahteVt({ leads: [] });
  await add({ business_name: "Örnek", email: "info@ornekfirma.com.tr", bolge: "TR" }, ctx(vt));
  assert.equal(vt.kayit.yazim[0].veri.email, "info@ornekfirma.com.tr");
  assert.deepEqual(vt.kayit.yazim[0].veri.raw, { country: "TR", country_kaynak: "beyan" });
});

// Gönderim örnekleri: hangisi Gmail'e gider?
const GONDERIM_LEADS = [
  { id: "TR-ROL", owner_id: "O1", business_name: "A", email: "info@firma-a.com.tr", website: "https://firma-a.com.tr", raw: PL("TR"), source: "google_places" },
  { id: "TR-KISI", owner_id: "O1", business_name: "B", email: "ayse.kaya@firma-b.com.tr", website: "https://firma-b.com.tr", raw: PL("TR"), source: "google_places" },
  { id: "AJANS", owner_id: "O1", business_name: "C", email: "info@ajans-c.example", website: "https://firma-c.com.tr", raw: PL("TR"), source: "google_places" },
  { id: "BOLGESIZ", owner_id: "O1", business_name: "D", email: "info@firma-d.com", website: "https://firma-d.com", raw: null, source: "manual" },
  { id: "GELEN", owner_id: "O1", business_name: "E", email: "ornek.kisi@gmail.com", website: null, raw: null, source: "inbound_email" },
];
const GIDEBILIR = ["info@firma-a.com.tr", "ornek.kisi@gmail.com"];
const REDDEDILEN = ["ayse.kaya@firma-b.com.tr", "info@ajans-c.example", "info@firma-d.com"];

test("dispatchEmailBatch: kapıdan geçmeyen lead'e Gmail çağrısı 0 (sahte gönderici sayacı)", async () => {
  const giden = [];
  const sahteFetch = async (url, opt) => {
    const raw = JSON.parse(opt.body).raw.replace(/-/g, "+").replace(/_/g, "/");
    const to = decodeURIComponent(escape(atob(raw))).match(/^To: (.*)$/m)[1];
    giden.push(to);
    return { ok: true, status: 200, json: async () => ({ id: "g" + giden.length }), text: async () => "" };
  };
  const UYUM = { legal_name: "Örnek Ltd.", mersis_no: "1", address: "İstanbul", contact_phone: "0212", unsub_base_url: "https://recla.app/ret" };
  const disp = derle(`${blokCikar("async function dispatchEmailBatch(").tam}\nreturn dispatchEmailBatch;`, {
    onayliEpostaAc: U.onayliEpostaAc,
    uyumKaydiniAl: async () => UYUM, iysKapisi: () => ({ gecer: true }), retVerdiMi: async () => false,
    konuyaOnekEkle: (x) => x, ctaTazele: (m) => ({ degisti: false, metin: m }), appendCtaToBody: (b) => b,
    govdeyeImzaEkle: (b) => b, retTokenAl: async () => "t", refreshGoogleAccessTokenDetayli: async () => ({}),
    fetch: sahteFetch, partiOnayIzni: (r) => r.data[0],
    epostaGunlukSinir: () => 50, sonrakiPencere: () => null,
  });
  const vt = sahteVt({
    leads: GONDERIM_LEADS,
    batch_leads: GONDERIM_LEADS.map((l) => ({ batch_id: "B1", lead_id: l.id })),
    messages: GONDERIM_LEADS.map((l) => ({ id: "M-" + l.id, batch_id: "B1", lead_id: l.id, direction: "out", status: "pending", content: U.onayaHazirEposta("Konu", "Merhaba", UYUM) })),
  });
  const kanal = { id: "C1", active: true, status: "connected", credentials: { access_token: "x" }, created_at: new Date().toISOString() };
  const r = await disp(vt.admin, { id: "B1" }, kanal, { id: "O1" });
  assert.deepEqual(giden.sort(), [...GIDEBILIR].sort(), `Gmail'e giden: ${giden}`);
  assert.equal(r.sent, GIDEBILIR.length);
  const hatalar = JSON.stringify(r.errors);
  assert.equal(r.errors.filter((e) => /hukuk kapısından geçmedi/.test(e)).length, REDDEDILEN.length);
  for (const a of REDDEDILEN) assert.ok(!hatalar.includes(a), `hata listesi adresi taşıyor: ${a}`);
  // Reddedilen lead'in iletisi 'sent' işaretlenmez.
  const sentYazim = vt.kayit.yazim.filter((y) => y.t === "messages" && y.veri?.status === "sent").map((y) => y.sz.find(([k]) => k === "id")?.[1]);
  assert.deepEqual(sentYazim.sort(), ["M-GELEN", "M-TR-ROL"]);
});

test("recla_send_email: kapıdan geçmeyen adrese gönderim yok; geçen kapıdan sonraki adıma ilerler", async () => {
  const send = isleyici("recla_send_email", {
    planAllowsChannel: () => true,
    uyumKaydiniAl: async () => { throw new Error("KAPIYI_GECTI"); },
  });
  for (const lead of GONDERIM_LEADS) {
    const vt = sahteVt({ leads: GONDERIM_LEADS });
    let sonuc;
    try { sonuc = await send({ lead_id: lead.id }, { admin: vt.admin, owner: { id: "O1", plan: "pro", meta: {} } }); }
    catch (e) { sonuc = { gecti: e.message === "KAPIYI_GECTI" }; }
    if (GIDEBILIR.includes(lead.email)) assert.equal(sonuc.gecti, true, `${lead.id} kapıda kaldı: ${sonuc.content}`);
    else {
      assert.ok(sonuc.content && /Mail gönderilmedi/.test(sonuc.content), `${lead.id} kapıdan geçti`);
      assert.ok(!sonuc.content.includes(lead.email), `${lead.id}: ret iletisi adresi taşıyor`);
    }
  }
});

test("recla_enrich_emails: kayıtlı adres ret yanıtında görünmez; Hunter sonucu bölgeye göre yazılır", async () => {
  const hunter = async () => ({ ok: true, json: async () => ({ data: { emails: [
    { value: "mehmet.oz@firma-x.com.tr", confidence: 95 }, { value: "info@firma-x.com.tr", confidence: 40 }] } }) });
  const enr = isleyici("recla_enrich_emails", { fetch: hunter });
  const vt = sahteVt({ leads: [
    { id: "DOLU", owner_id: "O1", business_name: "B", email: "ayse.kaya@firma-b.com.tr", website: "https://firma-b.com.tr", raw: PL("TR") },
    { id: "BOS-TR", owner_id: "O1", business_name: "X", email: null, website: "https://firma-x.com.tr", raw: PL("TR") },
    { id: "BOS-DE", owner_id: "O1", business_name: "Y", email: null, website: "https://firma-x.com.tr", raw: PL("DE") },
  ] });
  const r = await enr({ lead_ids: ["DOLU", "BOS-TR", "BOS-DE"] }, { admin: vt.admin, owner: { id: "O1", meta: { api_keys: { hunter: "k" } } } });
  assert.ok(!r.content.includes("ayse.kaya"), "kayıtlı adres ret yanıtında");
  assert.ok(!r.content.includes("mehmet.oz"), "elenen Hunter adresi yanıtta");
  const yazilan = vt.kayit.yazim.filter((y) => y.t === "leads").map((y) => [y.sz.find(([k]) => k === "id")[1], y.veri.email]);
  assert.deepEqual(yazilan, [["BOS-TR", "info@firma-x.com.tr"]]);
  const sonuc = JSON.parse(r.content).results;
  assert.match(sonuc.find((x) => x.lead_id === "DOLU").skipped, /hukuk kapısından geçmiyor/);
});

test("index.ts: gönderim ve taslak yolları kayıtlı adresi yeniden sınar", () => {
  const blok = (bas, son) => { const i = INDEX.indexOf(bas); assert.ok(i > 0, bas); return INDEX.slice(i, INDEX.indexOf(son, i)); };
  const yollar = {
    "recla_send_email": blok('case "recla_send_email": {', 'case "recla_send_batch": {'),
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
  // Taslak kapısı e-posta kanalına bağlı (denetçi M7: kanal adı değişirse e-posta taslağı kapısız kalır).
  assert.match(yollar["taslak (send_batch)"], /if \(channelType === "email"\) \{\s*\/\/ ⛔ HUKUK KAPISI[^\n]*\n\s*const k = leadAdresKapisi\(lead, lead\.email/);
  assert.match(yollar["taslak (send_batch)"], /if \(!k\.kabul\) \{ skipped\.push\([^;]*\); continue; \}/);
  // Gönderim selektleri bölge + istisna alanlarını okur.
  assert.match(yollar["recla_send_email"], /select\("id, email, business_name, contact_name, website, raw, source"\)/);
  assert.match(yollar["dispatchEmailBatch"], /select\("id, email, business_name, website, raw, source"\)/);
});

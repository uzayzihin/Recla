// uyum.js Türkçe büyük/küçük harf eşleştirmesi — Recla/CLAUDE.md §2 kilidi.
// Koşu (ağ yok): node --test test/uyum-tr-katlama.test.mjs
//
// Bulgu (#85 denetçisi): verbatimKapisi karşılaştırmada toLocaleLowerCase("tr-TR")
// kullanıyordu. Türkçe yerel ASCII "I"yı "ı"ya çevirir → "LOREM IPSUM" alıntısı
// "Lorem ipsum" yazan mesajda bulunamıyor, mesaj reddediliyordu (canlı v248).
// Aynı aile: konum kapısı, açılış kapısı, KVKK filtresi, segment beyaz listesi,
// konu öneki, kanal adı. Düzeltme: iki tarafa da trKatla (app/index.html
// rcTrKatla'nın proxy kopyası).
//
// İkinci blok: test/uyum-test.html tarayıcı külliyatını (147 test) node'da koşar,
// böylece düzeltme mevcut kapı davranışını bozarsa CI'da görünür.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const UYUM = new URL("../supabase/functions/claude-proxy/uyum.js", import.meta.url);
const U = await import(UYUM.href);

// ── 1. Katlama tablosu: iki yanlış yöntem de en az bir satırda kırılır ─────
// Türkçe satırlar (İSTANBUL, IŞIK) toLocaleLowerCase('tr') ile zaten geçiyordu;
// burada durmalarının sebebi §2'nin uyarısı: yarım düzeltme hatanın yönünü
// değiştirir (toLowerCase'e geçmek İSTANBUL'u kırar).
const ESLER = [
  ["LOREM IPSUM", "Lorem ipsum"],
  ["İSTANBUL", "istanbul"],
  ["IŞIK", "ışık"],
  ["ISTANBUL", "İstanbul"],
  ["EMAIL", "email"],
  ["İŞLETME", "işletme"],
  ["Sağlık", "saglik"],
];

test("trKatla: her çiftin iki tarafı aynı uzaya iner", () => {
  assert.equal(typeof U.trKatla, "function", "uyum.js trKatla dışa vermiyor");
  for (const [a, b] of ESLER) assert.equal(U.trKatla(a), U.trKatla(b), `${a} ↔ ${b}`);
  assert.equal(U.trKatla("İŞLETME"), "isletme");
  assert.equal(U.trKatla(null), "");
});

test("trKatla, app/index.html rcTrKatla ile aynı sonucu verir (kopya kaymasın)", () => {
  const app = readFileSync(new URL("../app/uygulama/index.html", import.meta.url), "utf8");
  const govde = app.match(/function rcTrKatla\(metin\)\{[\s\S]*?\n\}/);
  assert.ok(govde, "app/index.html içinde rcTrKatla bulunamadı");
  const rcTrKatla = new Function(`${govde[0]}; return rcTrKatla;`)();
  const ornekler = [...ESLER.flat(), "Çarşamba Öğleden Sonra", "ÜRÜN AÇIKLAMA", "ﬁ x", "", null];
  for (const x of ornekler) assert.equal(U.trKatla(x), rcTrKatla(x), String(x));
});

test("tablo iki yanlış yöntemi de yakalar (§2)", () => {
  const kirilir = (f) => ESLER.some(([a, b]) => f(a) !== f(b));
  assert.ok(kirilir((x) => x.toLowerCase()), "toLowerCase tabloda kırılmıyor");
  assert.ok(kirilir((x) => x.toLocaleLowerCase("tr-TR")), "toLocaleLowerCase('tr') tabloda kırılmıyor");
});

// ── 2. Kapılar ─────────────────────────────────────────────────────────────
const bulgu = (alinti) => [{ kanit: `sitede "${alinti}" yazıyor` }];

test("verbatimKapisi: alıntı büyük/küçük harf farkıyla da bulunur", () => {
  for (const [alinti, mesajda] of ESLER.slice(0, 5)) {
    const metin = `Subject: x\n\nSitenizde "${mesajda} yazısı" duruyor.`;
    const r = U.verbatimKapisi(metin, bulgu(`${alinti} yazısı`));
    assert.equal(r.gecer, true, `${alinti} ↔ ${mesajda}: ${r.sebep}`);
  }
  // Hata kapalı yön korunur: alıntı gerçekten yoksa yine red.
  assert.equal(U.verbatimKapisi("Subject: x\n\nSitenizde bir sorun var.", bulgu("LOREM IPSUM")).gecer, false);
});

test("konumUydurmaKapisi: büyük harfle yazılan konum da yakalanır, kayıttaki konum da tanınır", () => {
  const uydur = U.konumUydurmaKapisi("Subject: x\n\nSIDEBAR alanında şablon metni duruyor.", { findings: [] });
  assert.equal(uydur.gecer, false, "büyük harf SIDEBAR uydurması kaçtı");
  assert.deepEqual(uydur.uydurulan, ["sidebar"]);
  const kayitta = U.konumUydurmaKapisi("Subject: x\n\nSlider alanında şablon metni duruyor.",
    { findings: [{ kanit: "SLIDER içinde örnek metin" }] });
  assert.equal(kayitta.gecer, true, "kayıttaki SLIDER tanınmadı: " + kayitta.sebep);
  // Türkçe konum: iki yönde de
  assert.equal(U.konumUydurmaKapisi("HAKKIMIZDA sayfanızda...", {}).gecer, false);
  assert.equal(U.konumUydurmaKapisi("Hakkımızda sayfanızda...", { x: "HAKKIMIZDA" }).gecer, true);
});

test("acilisKapisi: işletme adı / ilçe / site alıntısı harf büyüklüğünden bağımsız", () => {
  const ad = U.acilisKapisi("Kilim Evi'nin sitesi temiz duruyor.", { business_name: "KILIM EVI" });
  assert.equal(ad.gecer, true, "KILIM EVI ↔ Kilim Evi: " + ad.sebep);
  const ilce = U.acilisKapisi("Şişli'deki mağazanızın vitrini dikkat çekiyor.", { business_name: "X", district: "SISLI" });
  assert.equal(ilce.gecer, true, "SISLI ↔ Şişli: " + ilce.sebep);
  const trIlce = U.acilisKapisi("ışıklı tabelanız İstanbul'da tanınıyor.", { business_name: "X", district: "İSTANBUL" });
  assert.equal(trIlce.gecer, true, "İSTANBUL ↔ İstanbul: " + trIlce.sebep);
  const alinti = U.acilisKapisi("Sitenizdeki kaliteli urun garantisi cümlesi net.",
    { business_name: "X" }, { strengths: [{ alinti: "KALITELI URUN GARANTISI HER ZAMAN" }] });
  assert.equal(alinti.gecer, true, "site alıntısı: " + alinti.sebep);
  // Jenerik parça büyük harfle de jenerik kalır (özgün sayılmaz)
  const jen = U.acilisKapisi("Toptan sektöründe siteler benzer.", { business_name: "TOPTAN GIDA LIMITED" });
  assert.equal(jen.gecer, false, "jenerik ad parçası özgün sayıldı");
});

test("kvkkFiltresi: büyük harfli kurumsal kutu kabul, kişisel yine red", () => {
  for (const e of ["INFO@firma.com", "ILETISIM@firma.com", "İLETİŞİM@firma.com", "SATIS@firma.com", "Iletisim@firma.com"]) {
    assert.equal(U.kvkkFiltresi(e).kabul, true, "kurumsal kutu elendi: " + e);
  }
  for (const e of ["MEHMET@firma.com", "VELI.DEMIR@firma.com", "Işıl.Kaya@firma.com"]) {
    assert.equal(U.kvkkFiltresi(e).kabul, false, "kişisel adres kabul edildi: " + e);
  }
});

test("segmentBeyazListesi: büyük harf ASCII segment de dikeyini tanır", () => {
  assert.ok(U.segmentBeyazListesi({ segment: "KLINIK" }).has("klinik"), "KLINIK");
  assert.ok(U.segmentBeyazListesi({ segment: "FIRIN" }).has("fırın"), "FIRIN");
  assert.ok(U.segmentBeyazListesi({ segment: "Fırın" }).has("fırın"), "Fırın");
  assert.ok(U.segmentBeyazListesi({ segment: "FITNESS merkezi" }).has("spor salonu"), "FITNESS");
  assert.ok(U.segmentBeyazListesi({ segment: "İÇECEK toptan" }).has("market"), "İÇECEK → market");
  assert.ok(U.segmentBeyazListesi({ segment: "KURUYEMIS" }).has("bakkal"), "KURUYEMIS → bakkal");
  // sektör kapısı uçtan uca: KLINIK segmentinde "klinik" anmak serbest
  const r = U.sektorTutarliligiKapisi("Subject: x\n\nKliniklere hizmet veriyorsunuz.", { segment: "KLINIK" });
  assert.equal(r.gecer, true, r.sebep);
});

test("konuyaOnekEkle: önek varsa büyüklüğü ne olursa olsun tekrar eklenmez", () => {
  assert.equal(U.konuyaOnekEkle("TANITIM: X"), "TANITIM: X");
  assert.equal(U.konuyaOnekEkle("Tanitim: X"), "Tanitim: X");
  assert.equal(U.konuyaOnekEkle("X"), "Tanıtım: X");
});

test("ctaNetligiKapisi: açık kanal adı büyük harfle gelse de tanınır", () => {
  const m = "Subject: x\n\nInstagram üzerinden de yazabilirsiniz. Perşembe 11:00 uygun mu?";
  assert.equal(U.ctaNetligiKapisi(m, ["İnstagram"]).gecer, true);
  assert.equal(U.ctaNetligiKapisi(m, ["email"]).gecer, false);
});

// ── 3. Tarayıcı külliyatı (test/uyum-test.html) node'da ────────────────────
test("uyum-test.html külliyatı node'da tam geçer", async () => {
  const html = readFileSync(new URL("./uyum-test.html", import.meta.url), "utf8");
  let kod = html.split('<script type="module">')[1].split("</script>")[0];
  kod = kod.replace(/"\.\.\/supabase\/functions\/claude-proxy\/(\w+\.js)\?v=" \+ Date\.now\(\)/g,
    (_, f) => JSON.stringify(new URL(`../supabase/functions/claude-proxy/${f}`, import.meta.url).href));
  assert.ok(!kod.includes("?v="), "import yolu değiştirilemedi");
  kod = kod.split("const ul = document")[0] + "\nexport default sonuc;\n";
  const dizin = mkdtempSync(join(tmpdir(), "uyum-html-"));
  try {
    const yol = join(dizin, "kulliyat.mjs");
    writeFileSync(yol, kod);
    const { default: sonuc } = await import(pathToFileURL(yol).href);
    const kalan = sonuc.filter((s) => !s.ok).map((s) => `${s.ad}: ${s.hata}`);
    assert.ok(sonuc.length >= 100, "külliyat eksik okundu: " + sonuc.length);
    assert.deepEqual(kalan, [], "tarayıcı testleri kaldı");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
});

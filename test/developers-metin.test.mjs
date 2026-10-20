// /developers metin seti (19 Eki · dal site/developers-metin). Kullanıcı birebir: "evet, /developers metin seti (11×A + M1 + M2) yayına girsin".
// Metinler SM yazım sürecinin onaylı setinden BİREBİR (plan-anlik/20261019-COPY-BOSLUK/developers/02-TASLAK.md ADAY satırları; SONUC.md "Önerilen set").
// Ölçülenler: 1 · yer tutucu 0 (eski ████ / data-copy-bekliyor geri gelirse RET) · 2 · 18 metin sayfada birebir ve doğru yerde
// 3 · kamu süzgeci: görünür metinde kaynak kimliği / ders / uzman / fiyat 0 · 4 · görünür iç adresler depoda karşılıklı
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const oku = (r) => readFileSync(path.join(KOK, r), "utf8");
const SAYFA = oku("developers/index.html");
export const SET = {
 "Y1-A": "Hızlı rehber",
 "Y2-A": "OpenAPI belgesi",
 "Y3-A": "Açık kayıt uçlarının makinenin okuduğu tarifi: OpenAPI 3.1, üç JSON okuma ucu (canli, hareket, sayac) ve MCP ucu. Taban adres https://recla.app, kimlik istemez. Yanıt şeması bugün yalnız \"JSON nesnesi\" diye tanımlı; alanlar tek tek yazılmadı.",
 "Y4-A": "MCP sunucusu",
 "Y5-A": "Açık kayıt uçlarını üç araç olarak sunar; her araç bir ucu olduğu gibi okur, kendi hesabı yoktur. İstek JSON-RPC 2.0 ile POST olarak gelir, yanıt tek bir JSON'dur. Kimlik istemez, yazan araç yoktur.",
 "Y6-A": "WebMCP: tarayıcıdaki araçlar",
 "Y7-A": "MCP sunucusunu her istemci çağırabilir; sunucuda çalışan ajanın WebMCP'ye ihtiyacı yok. WebMCP aynı üç aracı, bu sayfayı açan tarayıcıdaki ajana kaydeder; çağrı yine MCP sunucusuna gider. Tarayıcı navigator.modelContext sunmuyorsa hiçbir araç kaydedilmez. Araçlar sayfa yüklenirken, beklemeden kaydolur; MCP sunucusuna yalnız bir araç çağrılınca gidilir.",
 "Y8-A": "Araç listesi",
 "Y9-A": "Üç araç da salt okur, girdi almaz, kimlik istemez. Bu tablo, MCP sunucusunun tools/list cevabı ve OpenAPI belgesi aynı listeden gelir.",
 "Y10-A": "Bu sayfanın başında schema.org JSON-LD durur: kurum (Organization), site (WebSite), sayfa (WebPage) ve MCP sunucusu (WebAPI: adresi /api/mcp, belgesi bu sayfa).",
 "Y11-A": "İnsanın yapacağı tek eylem müşteri kaçağı teşhisinin formudur: /teshis#teshis-formu. Bu formu dolduran araç yok; MCP araçları yalnız okur. Ajan, formu kişinin bilgisi ve onayı olmadan göndermez.",
 "M1-1": "MCP: POST https://recla.app/api/mcp · JSON-RPC 2.0 · kimlik yok · salt okur",
 "M1-2": "Araçlar: recla_robot_canli · recla_robot_hareket · recla_robot_sayac · girdi yok",
 "M1-3": "OpenAPI 3.1: https://recla.app/openapi.json",
 "M1-4": "Tek eylem: https://recla.app/teshis#teshis-formu (insan gönderir)",
 "M2-1": "curl -s https://recla.app/api/mcp -H 'content-type: application/json' -d '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}'",
 "M2-2": "curl -s https://recla.app/api/mcp -H 'content-type: application/json' -d '{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{\"name\":\"recla_robot_sayac\",\"arguments\":{}}}'",
 "M2-3": "Yanıt: result.content[0].text alanında ucun JSON gövdesi gelir."
};
const coz = (x) => x.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const ana = (h) => (h.match(/<main[\s\S]*?<\/main>/) || [''])[0];
const bolum = (h, ad) => (h.match(new RegExp(`<section data-ders-blok="${ad}"[\\s\\S]*?</section>`)) || [''])[0];

// --- 1 · yer tutucu 0 ---------------------------------------------------------------------------------------------------------
export const tutucuSayisi = (h) => (ana(h).match(/data-copy-bekliyor|████/g) || []).length;
test('1 · /developers ana bölümünde yer tutucu 0', () => assert.equal(tutucuSayisi(SAYFA), 0));
test('1 kırmızı · eski yer tutucu geri gelirse RET', () => {
  const eski = SAYFA.replace(`<h2 id="d-mcp">${SET['Y4-A']}</h2>`, '<h2 id="d-mcp"><span class="r-maske" data-copy-bekliyor title="copy SM yazım sürecinden gelecek">████</span></h2>');
  assert.notEqual(eski, SAYFA);
  assert.ok(tutucuSayisi(eski) > 0);
});

// --- 2 · set birebir ve yerinde ------------------------------------------------------------------------------------------------
const YER = { 'Y1-A': ['ajan-rehber', 'h2'], 'Y2-A': ['openapi', 'h2'], 'Y3-A': ['openapi', 'p'], 'Y4-A': ['mcp', 'h2'], 'Y5-A': ['mcp', 'p'],
  'Y6-A': ['webmcp', 'h2'], 'Y7-A': ['webmcp', 'p'], 'Y8-A': ['arac-listesi', 'h2'], 'Y9-A': ['arac-listesi', 'p'], 'Y10-A': ['yapilandirilmis-veri', 'p'],
  'Y11-A': ['tek-eylem', 'p'], 'M1-1': ['ajan-rehber', 'li'], 'M1-2': ['ajan-rehber', 'li'], 'M1-3': ['ajan-rehber', 'li'], 'M1-4': ['ajan-rehber', 'li'],
  'M2-1': ['mcp', 'pre'], 'M2-2': ['mcp', 'pre'], 'M2-3': ['mcp', 'p'] };
export function setSorunlari(h) {
  const s = [];
  for (const [k, [b, et]] of Object.entries(YER)) {
    const ogeler = [...bolum(h, b).matchAll(new RegExp(`<${et}\\b[^>]*>([\\s\\S]*?)</${et}>`, 'g'))].map((m) => coz(m[1]).trim());
    if (!ogeler.includes(SET[k])) s.push(`${k}: ${b} <${et}> içinde birebir yok`);
  }
  const m = bolum(h, 'mcp');
  if (!(m.indexOf('<table data-teknik="mcp">') < m.indexOf('<h3>Örnek çağrı</h3>'))) s.push('M2: örnek çağrı MCP tablosundan sonra değil');
  const r = bolum(h, 'ajan-rehber');
  if (!(r.indexOf('id="d-rehber"') < r.indexOf('data-hizli-rehber'))) s.push('M1: hızlı rehber başlığın altında değil');
  return s;
}
test('2 · 11×A + M1 (4) + M2 (3) sayfada birebir ve kendi bölümünde', () => assert.deepEqual(setSorunlari(SAYFA), []));
test('2 kırmızı · metin bir harf değişirse ya da örnek çağrı yerinden kayarsa RET', () => {
  assert.ok(setSorunlari(SAYFA.replace(SET['Y5-A'], SET['Y5-A'].replace('yazan araç yoktur', 'yazan araç yok'))).some((x) => /^Y5-A/.test(x)));
  const ust = SAYFA.replace(/\n  <h3>Örnek çağrı<\/h3>[\s\S]*?<\/p>/, '').replace('<table data-teknik="mcp">', SAYFA.match(/\n  <h3>Örnek çağrı<\/h3>[\s\S]*?<\/p>/)[0] + '<table data-teknik="mcp">');
  assert.ok(setSorunlari(ust).some((x) => /M2: örnek çağrı/.test(x)));
});

// --- 3 · kamu süzgeci (görünür metin) · KİKS §EN5 kırmızı seti -----------------------------------------------------------------
// Ham kimlik · kaynak başlığı · 6+ kelimelik kaynak alıntısı (§EM4/§EE2/§EL4) + fiyat/para + ders/uzman adı → RET.
// Depoda ham içerik okunmaz: yalnız sha256 özetleri (ilk 16 hane) —
//   tools/kur/gizlilik-kimlik-ozet.json  ders haritasındaki 8 harflik kimlikler (tools/kur/kur_kimlik_ozet.py)
//   tools/kur/kamu-suzgec-ozet.json       kaynak başlıkları + 6 kelimelik alıntı dizileri (tools/kur/kur_kamu_suzgec_ozet.py)
const ozet = (x) => createHash('sha256').update(x, 'utf8').digest('hex').slice(0, 16);
const KIMLIK_OZET = new Set(JSON.parse(oku('tools/kur/gizlilik-kimlik-ozet.json')));
const KAMU = JSON.parse(oku('tools/kur/kamu-suzgec-ozet.json'));
const BASLIK = new Set(KAMU.baslik), ALTI = new Set(KAMU.alti);
const kelimeler = (x) => (x.toLocaleLowerCase('en').match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) || []);
const pencere = (w, n, kume) => w.some((_, i) => i + n <= w.length && kume.has(ozet(w.slice(i, i + n).join(' '))));
const SURUM_ADI = /^[A-Za-z]+\d+$/;   // iPhone15 · MacBook2: sürüm/model adı, kimlik değil (listede olmadıkça)
// kamu_kart.py FIYAT deseninin para kısmı + "5 bin TL" · "$99"
const FIYAT = /\d[\d.,]*\s*(?:(?:bin|milyon|milyar)\s*)?(?:\$|₺|€|£|tl(?![\p{L}])|usd(?![\p{L}])|eur(?![\p{L}])|dolar|lira|euro)|[₺€£$]\s*\d|(?:binlerce|milyon|milyar)\s+(?:dolar|lira|euro|\$)|(?:^|[^\p{L}])(?:lira|dolar|euro)(?![\p{L}])/giu;
export function kamuSorunlari(h, { kimlik = KIMLIK_OZET, baslik = BASLIK, alti = ALTI, baslikKelime = KAMU.baslik_kelime } = {}) {
  const t = coz(ana(h).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ')), s = [];
  const jeton = t.match(/[A-Za-z0-9]+/g) || [];
  if (jeton.some((x) => x.length === 8 && kimlik.has(ozet(x)))                                     // bilinen kimlik (rakamsız dahil)
    || jeton.some((x) => x.length === 8 && /\d/.test(x) && /[a-z]/.test(x) && /[A-Z]/.test(x) && !SURUM_ADI.test(x))   // 8 harf karışık biçim
    || jeton.some((x) => x.length === 26 && /\d/.test(x))                                               // 26 harflik uzun kimlik (büyük/küçük)
    || /kareler-ocr|ALTYAZI|\.vtt(?![\p{L}])/u.test(t)) s.push('ham kimlik');
  const w = kelimeler(t);
  if (baslikKelime.some((n) => pencere(w, n, baslik))) s.push('kaynak başlığı');
  if (pencere(w, 6, alti)) s.push('6+ kelime alıntı');
  if (FIYAT.test(t)) s.push('fiyat/para');
  FIYAT.lastIndex = 0;
  if (/(^|[^\p{L}])(ders|uzman|eğitmen|egitmen|kampüs|kampus|campus|lesson|course|masterclass|masters|trw)\p{L}*|real world/iu.test(t)) s.push('ders/uzman adı');
  if (/@(?!recla\.app)[\w.-]+\.\w+/.test(t)) s.push('kişisel e-posta');
  return s;
}
test('3 · özet dosyası sağlam (kur_kamu_suzgec_ozet --sina) ve ham kaynak okunmadan: --sina ham dosyasız klasörde geçer', () => {
  // üretici + özet dosyası, ham kaynak (tools/kur/cevap-dayanak.json) OLMAYAN geçici klasöre kopyalanır: --sina orada geçer,
  // --kaynakla (ham kaynakla karşılaştırma, yalnız yerel) orada düşer → --sina ham dosyayı açmıyor
  const g = mkdtempSync(path.join(tmpdir(), 'kamu-ozet-'));
  for (const f of ['kur_kamu_suzgec_ozet.py', 'kamu-suzgec-ozet.json']) copyFileSync(path.join(KOK, 'tools/kur', f), path.join(g, f));
  const r = spawnSync('python3', [path.join(g, 'kur_kamu_suzgec_ozet.py'), '--sina'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /sorun 0/);
  assert.notEqual(spawnSync('python3', [path.join(g, 'kur_kamu_suzgec_ozet.py'), '--kaynakla'], { encoding: 'utf8' }).status, 0, 'kırmızı: --kaynakla ham dosyasız geçmemeli');
  assert.ok(!new RegExp("oku\\(['\"]tools/kur/cevap-" + 'dayanak').test(oku('test/developers-metin.test.mjs')), 'test ham kaynak dosyasını okumamalı');
});
test('3 · görünür metinde §EN5 seti 0 (ham kimlik · kaynak başlığı · 6+ kelime alıntı · fiyat/para · ders/uzman · kişisel e-posta)', () => {
  assert.ok(KIMLIK_OZET.size > 1000 && BASLIK.size > 0 && ALTI.size > 0, 'özet listesi boş');
  assert.deepEqual(kamuSorunlari(SAYFA), []);
});
test('3 kırmızı · §EN5 seti ve denetçi mutantları RET; 5 kelime, teknik ad, sürüm adı, "ücretsiz" geçer', () => {
  // başlık/alıntı kırmızısı SENTETİK özet kümesiyle: testte de ham kaynak metni yok; gerçek listelerle aynı mekanizma (pencere + sha256)
  const SB = 'kirmizi ornek kaynak basligi', SA = 'kirmizi ornek alti kelimelik alinti dizisi';
  const sentetik = { baslik: new Set([...BASLIK, ozet(SB)]), alti: new Set([...ALTI, ozet(kelimeler(SA).slice(0, 6).join(' '))]), baslikKelime: [...new Set([...KAMU.baslik_kelime, 4])] };
  // kimlik kırmızısı da SENTETİK: biçimi gerçek kimlikle aynı (8 harf, rakamsız karışık) uydurma kimlikler özet kümesine eklenir; testte gerçek kimlik 0
  const SK = ['QxRvTmKw', 'ZpLqWnBe'];
  sentetik.kimlik = new Set([...KIMLIK_OZET, ...SK.map(ozet)]);
  const k = (x) => kamuSorunlari(SAYFA.replace('<h2 id="d-eylem">Tek eylem</h2>', `<h2 id="d-eylem">Tek eylem</h2><p>${x}</p>`), sentetik);
  const k0 = (x) => kamuSorunlari(SAYFA.replace('<h2 id="d-eylem">Tek eylem</h2>', `<h2 id="d-eylem">Tek eylem</h2><p>${x}</p>`));
  for (const x of SK) assert.deepEqual(k0(`iz ${x}`), [], `${x} gerçek listede olmamalı (sentetik)`);   // yakalayan yalnız özet kümesi
  for (const [x, bek] of [[`kaynak ${SK[0]}`, 'ham kimlik'], [`iz ${SK[1]}.`, 'ham kimlik'], ['iz SENTETIKKIMLIK0123ORNEKXYZ', 'ham kimlik'],
    ['iz sentetikkimlik0123ornekxyz', 'ham kimlik'], ['kod aB3dE5gH burada', 'ham kimlik'], ['bkz. kareler-ocr satırı', 'ham kimlik'],
    ['Kirmizi Ornek Kaynak Basligi', 'kaynak başlığı'], ['Kırmızı: kirmizi ornek alti kelimelik alinti dizisi.', '6+ kelime alıntı'],
    ['aylık 5.000 ₺', 'fiyat/para'], ['yalnız 200 lira', 'fiyat/para'], ['on beş dolar', 'fiyat/para'], ['$99', 'fiyat/para'], ['5 bin TL', 'fiyat/para'], ['€ 20', 'fiyat/para'],
    ['dersten gelir', 'ders/uzman adı'], ['uzmanın sözü', 'ders/uzman adı'], ['eğitmen dedi', 'ders/uzman adı'], ['Masterclass kaydı', 'ders/uzman adı'], ['the lesson says', 'ders/uzman adı']])
    assert.ok(k(x).includes(bek), `${x} → ${k(x)}`);
  assert.deepEqual(k('kirmizi ornek alti kelimelik alinti'), []);   // 5 kelime: alıntı sayılmaz
  assert.deepEqual(k('JSON-RPC 2.0 · OpenAPI 3.1 · recla_robot_sayac · iPhone15 · ücretsiz deneme'), []);   // yanlış alarm 0
});

// --- 4 · görünür iç adresler depoda -----------------------------------------------------------------------------------------------
const UC = new Set(['/api/mcp', '/robots/canli.json', '/robots/hareket.json', '/robots/sayac.json']);   // vercel.json rewrite / api uçları
export function adresSorunlari(h) {
  const t = coz(ana(h).replace(/<[^>]+>/g, ' ')), s = [];
  const yollar = new Set([...t.matchAll(/https:\/\/recla\.app(\/[^\s#'"),;]*)?/g)].map((m) => m[1] || '/').concat([...t.matchAll(/(?:^|\s)(\/[a-z_][\w./-]*)(?:#[\w-]+)?/g)].map((m) => m[1])));
  for (const y of yollar) {
    const r = y.replace(/^\//, '').replace(/\/$/, '');
    if (UC.has(y) || !r || existsSync(path.join(KOK, r)) || existsSync(path.join(KOK, r + '.html')) || existsSync(path.join(KOK, r, 'index.html'))) continue;
    s.push(`karşılıksız: ${y}`);
  }
  return s;
}
test('4 · görünür iç adresler (https://recla.app/… ve /…) depoda ya da bilinen uç', () => assert.deepEqual(adresSorunlari(SAYFA), []));
test('4 kırmızı · karşılıksız adres RET', () => {
  assert.ok(adresSorunlari(SAYFA.replace(SET['M1-3'], 'OpenAPI 3.1: https://recla.app/openapi-yok.json')).some((x) => /openapi-yok/.test(x)));
});

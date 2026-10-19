// /developers metin seti (19 Eki · dal site/developers-metin). Kullanıcı birebir: "evet, /developers metin seti (11×A + M1 + M2) yayına girsin".
// Metinler SM yazım sürecinin onaylı setinden BİREBİR (plan-anlik/20261019-COPY-BOSLUK/developers/02-TASLAK.md ADAY satırları; SONUC.md "Önerilen set").
// Ölçülenler: 1 · yer tutucu 0 (eski ████ / data-copy-bekliyor geri gelirse RET) · 2 · 18 metin sayfada birebir ve doğru yerde
// 3 · kamu süzgeci: görünür metinde kaynak kimliği / ders / uzman / fiyat 0 · 4 · görünür iç adresler depoda karşılıklı
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

// --- 3 · kamu süzgeci (görünür metin) -------------------------------------------------------------------------------------------
export function kamuSorunlari(h) {
  const t = coz(ana(h).replace(/<script[\s\S]*?<\/script>/g, '')), s = [];
  if (/\b0[0-9A-Z]{7}\b|kareler-ocr|ALTYAZI|\.vtt\b/.test(t)) s.push('kaynak kimliği');
  if (/(^|[^\p{L}])(ders|dersi|dersin|dersler\p{L}*|uzman\p{L}*)([^\p{L}]|$)/iu.test(t)) s.push('ders/uzman');
  if (/\d[\d.,]*\s*(₺|TL|USD|\$|€)|(^|[^\p{L}])fiyat/iu.test(t)) s.push('fiyat');
  if (/@(?!recla\.app)[\w.-]+\.\w+/.test(t)) s.push('kişisel e-posta');
  return s;
}
test('3 · görünür metinde kaynak kimliği · ders/uzman · fiyat · kişisel e-posta 0', () => assert.deepEqual(kamuSorunlari(SAYFA), []));
test('3 kırmızı · kaynak kimliği, ders ya da fiyat sızarsa RET', () => {
  const k = (x) => kamuSorunlari(SAYFA.replace('<h2 id="d-eylem">Tek eylem</h2>', `<h2 id="d-eylem">Tek eylem</h2><p>${x}</p>`));
  assert.deepEqual(k('kaynak 01M2JG0G'), ['kaynak kimliği']);
  assert.deepEqual(k('bu dersin sözü'), ['ders/uzman']);
  assert.deepEqual(k('aylık 5.000 ₺'), ['fiyat']);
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

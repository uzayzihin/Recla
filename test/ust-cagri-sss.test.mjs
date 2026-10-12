// Üst çubuğun tek birincil çağrısı ("Teşhis al" → /#teshis-formu) ve /sss yönlendirmesi. Her kapı kırmızı örnekle sınanır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { k22Eski, k22Yeni } from './_ka22.mjs';

const K = new URL("..", import.meta.url).pathname;
const oku = (r) => readFileSync(K + r, "utf8");

function cagriBulgu(sayfa) {
  const b = [];
  const m = sayfa.match(/<script id="pb2-site-js">([\s\S]*?)<\/script>/);
  if (!m) return ["ortak katman yok"];
  const js = m[1];
  if ((js.match(/var CAGRI = \{yol: "\/#teshis-formu", tr: "Teşhis al", en: "Get the diagnosis"\};/g) || []).length !== 1) b.push("CAGRI tanımı tek değil ya da metni farklı");
  if ((js.match(/cg\.className = "pb2-cagri"/g) || []).length !== 1) b.push("çağrı tek yerde basılmıyor");
  if (!/y === "\/yatirimci"/.test(js.slice(js.indexOf("function cagriYok"), js.indexOf("function cagriYok") + 300))) b.push("/yatirimci istisnası yok");
  if (!/a\[href="' \+ CAGRI\.yol \+ '"\],a\[href="#teshis-formu"\]/.test(js)) b.push("çubukta aynı bağ varken ikinci kopya kapısı yok");
  return b;
}

const sayfalar = execSync("git ls-files '*.html'", { cwd: K }).toString().split("\n").filter((r) => r && !/^(tools|test|docs|outputs)\//.test(r));
const katmanli = sayfalar.filter((r) => oku(r).includes('<script id="pb2-site-js">'));

test("yeşil: ortak katmanlı her sayfada tek çağrı tanımı", () => {
  assert.ok(katmanli.length > 50, "katmanlı sayfa " + katmanli.length);
  const kotu = katmanli.map((r) => [r, cagriBulgu(oku(r))]).filter(([, b]) => b.length);
  assert.deepEqual(kotu, []);
});

test("yeşil: /app ortak katmanı almaz (kendi menüsü)", () => {
  assert.ok(!oku("app/index.html").includes('id="pb2-site-js"'));
});

test("kırmızı: çağrı metni değişir / ikinci tanım / /yatirimci istisnası düşer → yakalanır", () => {
  const s = oku(k22Eski("robots.html"));   // KA22: ortak katman (pb2) eski sayfalarda, old/
  assert.ok(cagriBulgu(s.replace('tr: "Teşhis al"', 'tr: "Teşhis"')).length > 0);
  assert.ok(cagriBulgu(s.replace('var CAGRI = {', 'var CAGRI = {yol: "/#teshis-formu", tr: "Teşhis al", en: "Get the diagnosis"};\nvar CAGRI = {')).length > 0);
  assert.ok(cagriBulgu(s.replace('y === "/yatirimci" || /^', '/^')).length > 0);
});

// KA22 (12 Eki · plan :3514 h2-ii): /sss artık gerçek sayfa (sss/index.html); /sss → /#sss yönlendirmesi kalktı. Eski kapı
// (yönlendirme 307 + ana sayfada #sss) yerine yeni kapı: yönlendirme 0, sayfa var, SSS görünür ve FAQPage'de (ka22_seo).
function sssBulgu(v, sss) {
  const b = [];
  const r = (JSON.parse(v).redirects || []).filter((x) => x.source === "/sss" || x.source === "/sss/");
  if (r.length) b.push("/sss yönlendirmesi " + r.length + " (gerçek sayfa gölgelenir)");
  if (!sss) return [...b, "sss/index.html yok"];
  if (!/<details><summary>/.test(sss)) b.push("görünür SSS yok");
  if (!/"@type":"FAQPage"/.test(sss)) b.push("FAQPage yok");
  return b;
}

test("yeşil: /sss gerçek sayfa (yönlendirme 0), SSS görünür ve FAQPage'de", () => {
  assert.deepEqual(sssBulgu(oku("vercel.json"), oku("sss/index.html")), []);
});

test("kırmızı: /sss yönlendirmesi geri gelir ya da sayfa kaybolur → yakalanır", () => {
  const v = oku("vercel.json"), sss = oku("sss/index.html");
  assert.ok(sssBulgu(v.replace('"redirects": [', '"redirects": [{ "source": "/sss", "destination": "/#sss", "permanent": false },'), sss).length > 0);
  assert.ok(sssBulgu(v, null).length > 0);
  assert.ok(sssBulgu(v, sss.replace(/"@type":"FAQPage"/g, '"@type":"WebPage"')).length > 0);
});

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
  const s = oku("robots.html");
  assert.ok(cagriBulgu(s.replace('tr: "Teşhis al"', 'tr: "Teşhis"')).length > 0);
  assert.ok(cagriBulgu(s.replace('var CAGRI = {', 'var CAGRI = {yol: "/#teshis-formu", tr: "Teşhis al", en: "Get the diagnosis"};\nvar CAGRI = {')).length > 0);
  assert.ok(cagriBulgu(s.replace('y === "/yatirimci" || /^', '/^')).length > 0);
});

function sssBulgu(v) {
  const r = (JSON.parse(v).redirects || []).filter((x) => x.source === "/sss");
  if (r.length !== 1) return ["/sss yönlendirmesi " + r.length];
  if (r[0].destination !== "/#sss") return ["hedef " + r[0].destination];
  if (r[0].permanent !== false) return ["kalıcı olmamalı (öteki prototip yönlendirmeleri gibi 307)"];
  return [];
}

test("yeşil: /sss → /#sss (307) ve ana sayfada #sss bölümü var", () => {
  assert.deepEqual(sssBulgu(oku("vercel.json")), []);
  assert.ok(oku("index.html").includes('id="sss"'));
});

test("kırmızı: /sss yönlendirmesi düşer ya da kalıcı olur → yakalanır", () => {
  const v = oku("vercel.json");
  assert.ok(sssBulgu(v.replace('"source": "/sss"', '"source": "/sss-yok"')).length > 0);
  assert.ok(sssBulgu(v.replace('"destination": "/#sss", "permanent": false', '"destination": "/#sss", "permanent": true')).length > 0);
});

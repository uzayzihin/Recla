// S hat · Focus yolu EK 2 (19 Eki · dal s/focus-site-2). WebMCP erken/eşzamanlı kayıt + llms.txt'te yazma vaadi 0.
// Ders AA 01M2JG0G "Web & Server MCPs Part II" kareler-ocr.jsonl:6600 (ve :6261):
//   "Register synchronously, early - a blocking script, not inside DOMContentLoaded or after a fetch"
//   "Unify the MCP layers - name, description and params must match exactly across registerTool(), the MCP server schema, …"
// Ölçülenler (saf dosya okuması + vm, ağ 0, CI dahil):
//   1 · _js/webmcp.js çalıştığı anda (aynı tik) 3/3 araç kaydolur, o ana dek fetch 0; execute → POST /api/mcp tools/call
//   2 · gömülü liste = api/mcp.js aracListesi() (ad · açıklama · girdi şeması · notlar birebir)
//   3 · ana sayfa + /developers: betik <head> içinde, defer/async yok
//   4 · llms.txt: "yazma ucu" vaadi 0; çıplak "Yazan uç yok" 0 (/api/teshis insan formundan POST alır); "Ajan için yazan araç yok"
//       diyorsa sunucunun bütün araçları salt okur; "tek yazan yol (… teşhis formu)" diyorsa depoda POST alan form ucu api/teshis.js
//       (parantez: anasayfa-landing / site_harita kapısı parantez dışı "teşhis formu"nu /teshis bağı ister; parantez içi anlatımdır)
// Her ölçücünün kırmızı örneği aynı dosyada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (r) => readFileSync(path.join(KOK, r), 'utf8');
const { aracListesi } = createRequire(import.meta.url)(path.join(KOK, 'api/mcp.js'));
const BETIK = oku('_js/webmcp.js');

// --- 1 · eşzamanlı kayıt --------------------------------------------------------------------------------------------------------
export function kosEsZamanli(kod) {
  const kayit = [], istek = [];
  const fetch = (u, o) => { istek.push({ u, govde: JSON.parse(o.body) }); return Promise.resolve({ json: () => Promise.resolve({ result: { tools: aracListesi() } }) }); };
  const ctx = vm.createContext({ navigator: { modelContext: { registerTool: (t) => kayit.push(t) } }, fetch, JSON, Promise, Error });
  vm.runInContext(kod, ctx);
  return { kayit, istekOnce: istek.length, istek };   // istekOnce: betik döndüğü anda (DOMContentLoaded'dan önce) yapılmış istek
}

test('1 · betik döndüğü anda 3/3 araç kayıtlı, fetch 0; execute POST /api/mcp tools/call gönderir', async () => {
  const { kayit, istekOnce, istek } = kosEsZamanli(BETIK);
  assert.equal(istekOnce, 0, 'kayıttan önce ağ isteği var');
  assert.deepEqual(kayit.map((t) => t.name), aracListesi().map((t) => t.name));
  assert.ok(kayit.every((t) => typeof t.execute === 'function'));
  await kayit[0].execute({});
  assert.equal(istek.length, 1);
  assert.equal(istek[0].u, '/api/mcp');
  assert.deepEqual(istek[0].govde.method, 'tools/call');
  assert.equal(istek[0].govde.params.name, kayit[0].name);
});

test('1 · navigator.modelContext yoksa kayıt 0, istek 0, hata 0', () => {
  const istek = [];
  vm.runInContext(BETIK, vm.createContext({ navigator: {}, fetch: () => { istek.push(1); return Promise.resolve(); }, JSON, Promise, Error }));
  assert.equal(istek.length, 0);
});

test('1 kırmızı · eski biçim (önce tools/list fetch, sonra kayıt) betik döndüğünde 0 kayıt + 1 istek verir', () => {
  const eski = `(function(){var mc=navigator.modelContext;fetch("/api/mcp",{method:"POST",body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/list"})})
    .then(function(r){return r.json();}).then(function(y){y.result.tools.forEach(function(t){mc.registerTool(t);});});})();`;
  const { kayit, istekOnce } = kosEsZamanli(eski);
  assert.equal(kayit.length, 0);
  assert.equal(istekOnce, 1);
});

// --- 2 · katmanlar birebir ------------------------------------------------------------------------------------------------------
const sade = (t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations });
test('2 · gömülü araç listesi = api/mcp.js aracListesi() (ad · açıklama · şema · notlar)', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(kosEsZamanli(BETIK).kayit.map(sade))), aracListesi().map(sade));
});

test('2 kırmızı · gömülü açıklama sunucudan ayrışırsa düşer', () => {
  const a = aracListesi()[0].description;
  const bozuk = BETIK.replace(JSON.stringify(a).slice(1, -1), 'eski açıklama');
  assert.notEqual(bozuk, BETIK);
  assert.notDeepEqual(JSON.parse(JSON.stringify(kosEsZamanli(bozuk).kayit.map(sade))), aracListesi().map(sade));
});

// --- 3 · betik etiketi ----------------------------------------------------------------------------------------------------------
export function etiketSorunlari(ad, h) {
  const s = [], bas = (h.match(/<head>([\s\S]*?)<\/head>/) || [, ''])[1];
  const hepsi = [...h.matchAll(/<script[^>]*src="\/_js\/webmcp\.js"[^>]*>/g)].map((m) => m[0]);
  if (hepsi.length !== 1) s.push(`${ad}: webmcp betiği ${hepsi.length} kez`);
  if (!/<script src="\/_js\/webmcp\.js"><\/script>/.test(bas)) s.push(`${ad}: betik <head> içinde engelleyen değil`);
  if (hepsi.some((e) => /\b(defer|async|type="module")/.test(e))) s.push(`${ad}: betik defer/async/module`);
  return s;
}

test('3 · ana sayfa + /developers: webmcp betiği <head> içinde, tek, defer/async yok', () => {
  assert.deepEqual([...etiketSorunlari('index.html', oku('index.html')), ...etiketSorunlari('developers', oku('developers/index.html'))], []);
});

test('3 kırmızı · defer ya da gövde sonuna taşınırsa düşer', () => {
  const h = oku('index.html');
  assert.ok(etiketSorunlari('x', h.replace('<script src="/_js/webmcp.js"></script>', '<script src="/_js/webmcp.js" defer></script>')).length > 0);
  assert.ok(etiketSorunlari('x', h.replace('<script src="/_js/webmcp.js"></script>\n', '').replace('</body>', '<script src="/_js/webmcp.js"></script>\n</body>')).length > 0);
});

// --- 4 · llms.txt yazma vaadi -----------------------------------------------------------------------------------------------------
export function yazmaSorunlari(llms, araclar = aracListesi(), formUcu = /req\.method\s*!==\s*'POST'|method\s*===\s*'POST'/.test(oku('api/teshis.js'))) {
  const s = [];
  for (const m of llms.matchAll(/yazma uç\S*|write endpoints?/gi)) s.push(`llms: "${m[0]}" vaadi`);
  if (/Yazan uç yok/.test(llms)) s.push('llms: çıplak "Yazan uç yok" (teşhis formu POST alır)');
  if (/Ajan için yazan araç yok/.test(llms) && !araclar.every((t) => t.annotations?.readOnlyHint === true)) s.push('llms: "Ajan için yazan araç yok" ama salt okur olmayan araç var');
  if (/tek yazan yol \(insanın doldurduğu teşhis formu\)/.test(llms) && !formUcu) s.push('llms: teşhis formu ucu (api/teshis.js POST) depoda yok');
  return s;
}

test('4 · llms.txt: yazma ucu vaadi 0; çıplak "Yazan uç yok" 0; ajan araçları salt okur; teşhis formu ucu var', () => {
  assert.deepEqual(yazmaSorunlari(oku('llms.txt')), []);
});

test('4 kırmızı · eski "yazma uçları" · çıplak "Yazan uç yok" · yazan araç · form ucu yoksa düşer', () => {
  const l = oku('llms.txt');
  assert.ok(yazmaSorunlari(l + '\nhızlı rehber, okuma uçları, yazma uçları.\n').some((x) => /yazma uçları/.test(x)));
  const yazan = aracListesi().map((t, i) => (i ? t : { ...t, annotations: { readOnlyHint: false } }));
  assert.ok(yazmaSorunlari(l, yazan).some((x) => /salt okur olmayan/.test(x)));
  assert.ok(yazmaSorunlari(l.replace('Ajan için yazan araç yok; tek yazan yol (insanın doldurduğu teşhis formu).', 'Yazan uç yok.')).some((x) => /çıplak/.test(x)));
  assert.ok(yazmaSorunlari(l, aracListesi(), false).some((x) => /teşhis formu ucu/.test(x)));
});

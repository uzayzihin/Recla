// Satır içi betik sözdizimi kapısı: depodaki her .html'nin JS betiği (src'siz; türsüz · text/javascript · module) derlenir.
//
// Neden (4 Eki, PR #130 dffe987f; TEK-TAM-SONUC §4 ve §8 m.1): bas.py kod_isaret() deseni /yatirimci ders() betiğindeki JS
// birleştirmesini (' <code class="k">' + esc(k) + "</code>") kaynak izi kimliği sandı ve data-k="' + esc(k) + "" yazdı →
// "SyntaxError: Unexpected identifier 'title'", ders() hiç koşmadı. Denetçi bu uca aligned dedi; kırık hükümde yoktu, çünkü
// sayfa açılıyor, yalnız o betiğin bastığı satırlar düşüyordu. application/ld+json ve application/json veri bloğudur, JS değil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GECICI = mkdtempSync(path.join(os.tmpdir(), 'satir-ici-betik-'));
let sira = 0;

// Dönüş: [{sira, tur, hata}] · yalnız JS betikleri (src'siz, türsüz ya da JS türü)
function betikler(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const a = m[1];
    if (/\bsrc\s*=/i.test(a) || !m[2].trim()) continue;
    const tur = (a.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1]?.toLowerCase() ?? '';
    if (tur && !['text/javascript', 'application/javascript', 'module'].includes(tur)) continue;
    out.push({ tur: tur === 'module' ? 'module' : 'klasik', kod: m[2] });
  }
  return out;
}

function derle({ tur, kod }) {
  if (tur === 'klasik') {
    try { new vm.Script(kod); return null; } catch (e) { return String(e.message); }
  }
  const p = path.join(GECICI, `m${sira++}.mjs`);          // modül: vm deneysel bayrak ister, node --check kullanılır
  writeFileSync(p, kod);
  const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8' });
  return r.status ? ((r.stderr.match(/SyntaxError[^\n]*/) || [r.stderr.trim()])[0]) : null;
}

function kiriklar(html) {
  return betikler(html).map((b, i) => [i + 1, derle(b)]).filter(([, h]) => h);
}

function htmller() {
  const r = spawnSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split('\n').filter(Boolean);
}

test('depodaki her .html: satır içi JS betikleri derlenir (kırık 0)', () => {
  const dosyalar = htmller();
  assert.ok(dosyalar.length >= 60, `html ${dosyalar.length}`);
  let toplam = 0;
  const sorun = [];
  for (const f of dosyalar) {
    const s = readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
    toplam += betikler(s).length;
    for (const [i, h] of kiriklar(s)) sorun.push(`${f} #${i}: ${h}`);
  }
  assert.ok(toplam >= 200, `betik ${toplam} (kalıp tutmadı mı?)`);
  assert.deepEqual(sorun, []);
});

test('kırmızı: dffe987f /yatirimci ders() satırı (data-k içinde kaçışsız tırnak) kapıda düşer', () => {
  const s = readFileSync(path.join(KOK, k22Eski('yatirimci.html')), 'utf8');
  const iyi = s.match(/function ders\(k\) \{[^\n]*\}/);
  assert.ok(iyi, 'ders() satırı bulunamadı: kırmızı kurulamadı');
  assert.deepEqual(kiriklar(s), []);
  const kirik = s.replace(iyi[0],
    'function ders(k) { return k ? \' <code class="k" data-k="\' + esc(k) + "" title="Kaynak İzi"></code>" : ""; }');
  const k = kiriklar(kirik);
  assert.equal(k.length, 1, JSON.stringify(k));
  assert.match(k[0][1], /Unexpected identifier 'title'/);
});

test('kırmızı: veri bloğu (application/json) JS sayılmaz; türsüz betikte aynı metin düşer', () => {
  const veri = '{"a": 1, "b": [2, 3]}';
  assert.deepEqual(kiriklar(`<script type="application/json">${veri}</script>`), []);
  assert.equal(kiriklar(`<script>x = ${veri.replace('1', '1 1')};</script>`).length, 1);
});

test('üretici: bas.kod_isaret betik içindeki birleştirmeyi kaçışlı işarete çevirir; betikte dönüşmeyen kod DURUR', () => {
  const py = `
import sys, json; sys.path.insert(0, "tools/kur")
src = open("tools/kur/bas.py", encoding="utf-8").read()
ns = {}; exec("import re\\n" + src[src.index("KOD_IZ = re.compile"):src.index("_AY_EN")], ns)
t1 = """<p><code class="k">AbC12345</code></p><script>function ders(k) { return k ? ' <code class="k">' + esc(k) + "</code>" : ""; }</script>"""
t2 = """<script>var a = "<code class=\\\\"k\\\\">x</code>"; var b = '<code class="k">x</code>';</script>"""
out = {"bir": ns["kod_isaret"](t1)}
try: ns["kod_isaret"](t2); out["iki"] = "GECTI"
except SystemExit as e: out["iki"] = str(e)
print(json.dumps(out, ensure_ascii=False))`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const o = JSON.parse(r.stdout);
  assert.match(o.bir, /<p><code class="k" data-k="AbC12345" title="Kaynak İzi"><\/code><\/p>/);
  assert.deepEqual(kiriklar(o.bir), []);
  const fn = new vm.Script(`${o.bir.match(/<script>([\s\S]*)<\/script>/)[1]}; ders`).runInNewContext({ esc: (x) => x });
  assert.equal(fn('Ab"C'), ' <code class="k" data-k="Ab"C" title="Kaynak İzi"></code>');   // esc() tırnağı sayfada &quot; yapar
  assert.match(o.iki, /satır içi betikte dönüşmeyen kaynak izi kodu kaldı/);
});

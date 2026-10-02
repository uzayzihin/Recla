// GİZLİLİK (şef Recla Move [2480c3] 2 Eki 18:1x): tek prototip adresi herkese açık → yayına giden /app sayfalarında iç dosya yolu,
// "(Mac'te)", iç defter/fiş başlığı, commit kısaltması, kullanıcı saat damgası 0. Süzgeç ve sayım: tools/kur/gizlilik.py.
import { test } from 'node:test';
import assert from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = ['app/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html', 'app/mentor/index.html'];
const sina = (...f) => spawnSync('python3', [join(K, 'tools/kur/gizlilik.py'), '--sina', ...f], { cwd: K, encoding: 'utf8' });

test('yeşil: yayına giden /app sayfalarında iz 0', () => {
  const r = sina(...SAYFA);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kalan iz 0/);
});

test('kırmızı: her desen yakalanır ve süzgeç kodu bozmadan yalnız yorumu siler', () => {
  const out = execFileSync('python3', [join(K, 'tools/kur/gizlilik.py'), '--kirmizi'], { cwd: K, encoding: 'utf8' });
  assert.doesNotMatch(out, /KAÇTI|^✗/m);
});

test('kırmızı: sayfaya iz eklenince kapı durur', () => {
  // geçici kopya depo DIŞINDA (paralel koşan testlerin git status ölçümünü bozmasın; silme yok, işletim sisteminin geçici klasörü)
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kirmizi.html');
  writeFileSync(tmp, readFileSync(join(K, SAYFA[0]), 'utf8') + '<p>kaynak Bilinc/orkestra/plan-anlik/a.md:3 · kullanıcı 28 Eyl 06:47 · uç 9aacc462</p>');
  const r = sina(tmp); assert.notStrictEqual(r.status, 0); assert.match(r.stdout, /iç yol': [1-9]/);
});

test('kırmızı: genişletilmiş desenler (onarım 1) sayfaya eklenince kapı durur', () => {
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kirmizi2.html');
  writeFileSync(tmp, readFileSync(join(K, SAYFA[0]), 'utf8') + '<p>D-A2 · S14 · N6 gw3Zs3Zn · Strategic Marketing §9 · fiş 20260928-0738 · KARAR-logo-pil:104 · 28 Eyl 06:29 · BM vtt:244 · app/index.html:2540</p><div data-k="K646"></div>');
  const r = sina(tmp); assert.notStrictEqual(r.status, 0);
  for (const d of ['tasarım kodu', 'anayasa kodu', 'kaynak kimliği', 'bölüm işareti', 'fiş numarası', 'karar dosyası', 'gün ay saat', 'ders altyazı satırı', 'dosya:satır', 'data-k kodu'])
    assert.match(r.stdout, new RegExp(`'${d}': [1-9]`), d);
});

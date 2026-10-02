// GİZLİLİK (şef Recla Move [2480c3] 2 Eki 18:1x): tek prototip adresi herkese açık → yayına giden /app sayfalarında iç dosya yolu,
// "(Mac'te)", iç defter/fiş başlığı, commit kısaltması, kullanıcı saat damgası 0. Süzgeç ve sayım: tools/kur/gizlilik.py.
import { test } from 'node:test';
import assert from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = ['app/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html'];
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
  const tmp = join(K, 'test', '.gizlilik-kirmizi.tmp.html');
  const s = readFileSync(join(K, SAYFA[0]), 'utf8').replace('</body>', '<!-- x --><p>kaynak Bilinc/orkestra/plan-anlik/a.md:3 · kullanıcı 28 Eyl 06:47 · uç 9aacc462</p></body>');
  execFileSync('python3', ['-c', `import sys;open(sys.argv[1],'w').write(sys.stdin.read())`, tmp], { input: s });
  try { const r = sina(tmp); assert.notStrictEqual(r.status, 0); assert.match(r.stdout, /iç yol': [1-9]/); }
  finally { execFileSync('python3', ['-c', `import os,sys,time;os.rename(sys.argv[1], sys.argv[1]+'.onceki-'+str(int(time.time())))`, tmp]); }
});

// Tek tasarım dili · MONEY IN kalıbı (TEK-DIL.md §3 K3): her sayfa ve yayın kopyası sözleşme işaretini taşır; üretici tekrar
// basınca işaret düşerse burada kırmızı. Kırmızı örnek: işaretsiz taban sayfası (git'te main'deki hâli) yakalanır.
//   node --test test/tek-dil-k3.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const py = args => spawnSync('python3', args, { cwd: K, encoding: 'utf8' });
const SAYFA = JSON.parse(py(['-c', 'import sys,json;sys.path.insert(0,"tools/kur");import tek_dil;print(json.dumps(tek_dil.SAYFALAR))']).stdout);
const isaretli = s => /<html\b[^>]*data-rd="koyu"/.test(s) && s.includes('/assets/recla-dil.css') && s.includes('/assets/recla-dil-kopru.css')
  && (s.match(/class="rd-ust"/g) || []).length === 1 && (s.match(/id="rd-menu"/g) || []).length === 1 && s.includes('/assets/recla-dil.js')
  && !/name="theme-color" content="(?!#04060c)/.test(s);
const yayin = a => '_yayin/' + a.replace(/\.html$/, '.htm');

test('K3 sayfa kümesi 15 ve hepsi depoda', () => {
  assert.equal(SAYFA.length, 15);
  for (const a of SAYFA) assert.ok(existsSync(join(K, a)), a);
});
test('her K3 kaynağı ve yayın kopyası sözleşme işaretini taşır', () => {
  for (const a of SAYFA) {
    assert.ok(isaretli(readFileSync(join(K, a), 'utf8')), a);
    if (existsSync(join(K, yayin(a)))) assert.ok(isaretli(readFileSync(join(K, yayin(a)), 'utf8')), yayin(a));
  }
});
test('tek_dil.py sınaması yeşil (ikinci koşu bayt değiştirmez, gövdesiz sayfa durur)', () => {
  const r = py(['tools/kur/tek_dil.py', '--sina']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
test('kırmızı örnek: işaretsiz eski sayfa yakalanır', () => {
  const r = spawnSync('git', ['-C', K, 'show', 'a4a6d8479:randevu.html'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) return;   // sığ klonda taban yok
  assert.equal(isaretli(r.stdout), false);
});

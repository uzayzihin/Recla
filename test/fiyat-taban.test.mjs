// DKS §BU6 (14 Eki 2026): ölçülmemiş "en az 5.000 $/ay" tabanı yayında 0 (K99: sabit taban düştü; fiyat = kârın %10-20'si ≥ gider × 3).
//   1 · yayına giden dosyalarda (sayfalar · _dil · llms.txt · prototip/asistan.js) "5.000 $" / "$5,000" 0; "%10-20" cümlesi duruyor
//   2 · dönüştürücünün kendi sınaması (tools/kur/fiyat_taban.py --sina) ve kalan sayımı yayın tarafında 0
//   3 · KIRMIZI: main 3d6ea8b4'te /randevu ve /satin-al "en az 5.000 $/ay" taşıyordu
//   node --test test/fiyat-taban.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABAN = /5\.000 \$|\$5,000/;
const YAYIN = execSync(`git -C "${KOK}" ls-files`, { encoding: 'utf8' }).split('\n')
  .filter((f) => /\.(html|js|txt|xml)$/.test(f) && !/^(old|docs|_arsiv|test|tools|supabase|outputs|n8n-workflows|Robotlar)\//.test(f) && !f.includes('.onceki'));

test('1 · yayında taban ifadesi 0, "%10-20" cümlesi duruyor', () => {
  const bulunan = YAYIN.filter((f) => TABAN.test(readFileSync(path.join(KOK, f), 'utf8')));
  assert.deepEqual(bulunan, []);
  for (const f of ['randevu.html', 'satin-al/index.html', 'llms.txt'])
    assert.match(readFileSync(path.join(KOK, f), 'utf8'), /kârın %10-20(&#x27;|')si\. Ölçülen/, f);
});

test('2 · dönüştürücü sınaması geçer', () => {
  const r = spawnSync('python3', ['tools/kur/fiyat_taban.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('3 · KIRMIZI: main 3d6ea8b4 /randevu ve /satin-al tabanı taşıyordu', (t) => {
  let r, s;
  try { r = execSync(`git -C "${KOK}" show 3d6ea8b4:randevu.html`).toString(); s = execSync(`git -C "${KOK}" show 3d6ea8b4:satin-al/index.html`).toString(); }
  catch { t.skip('git geçmişi yok'); return; }
  assert.ok(TABAN.test(r) && TABAN.test(s));
});

// Ders çözücü (tools/kur/ders_cozucu.py · 5 Eki 2026): ders kimliği → ham ders klasörü; canlı yol, yoksa 00-SITEDEN-KALKAN;
// iki aday ya da hiç yok = hata. Olay: Masters bekçisi a0GjG6td'yi kalkana taşıdı, elle yazılmış yollar 4 test kırdı (PR #140).
// Yapay Masters ile kırmızı örnekler: taşınmış ders · iki aday · hiç yok · kimliği yalnız metinde anan yeni sürüm.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('ders çözücü: canlı · kalkan · iki aday · hiç yok · alarm (ders_cozucu_test.py)', () => {
  const r = spawnSync('python3', ['tools/kur/ders_cozucu_test.py'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /Ran 13 tests[\s\S]*\nOK/);
});

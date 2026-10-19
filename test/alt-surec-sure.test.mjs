// Ö2 kırmızı örneği (DKS-KUYRUK #63): asılan alt süreç testi sonsuza dek tutmaz, süre sınırında anlaşılır hatayla düşer.
// Sahte çocuk 20 sn uyur ve stdout'u tutan bir torun (3 sn, kendiliğinden biter) açar; sınır 1 sn. Sınır kalkarsa (mutant) hata fırlamaz → bu test kırmızı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sinirliSpawnSync } from './_alt-surec.mjs';

test('Ö2 · asılan alt süreç süre sınırında anlaşılır hatayla durur (torun boruyu tutsa da)', () => {
  const a = Date.now();
  assert.throws(() => sinirliSpawnSync('python3', ['-c', 'import subprocess, time; subprocess.Popen(["sleep", "3"]); time.sleep(20)'],
    { encoding: 'utf8' }, 1000), /alt süreç 1 sn süre sınırını aştı \(asılma\): python3 -c/);
  assert.ok(Date.now() - a < 10_000, 'süre sınırı tutmadı: ' + (Date.now() - a) + ' ms');
});

test('Ö2 · süre içinde biten alt süreç olduğu gibi döner (çıkış kodu · çıktı · büyük çıktı)', () => {
  const r = sinirliSpawnSync('python3', ['-c', 'import sys; sys.stdout.write("x" * 2_000_000); sys.exit(3)'], { encoding: 'utf8' }, 30_000);
  assert.equal(r.status, 3);
  assert.equal(r.stdout.length, 2_000_000, 'varsayılan 1 MiB tampon sınırı kalktı mı');
});

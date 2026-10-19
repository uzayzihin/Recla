// Ö2 kırmızı örneği (DKS-KUYRUK #63): asılan alt süreç testi sonsuza dek tutmaz, süre sınırında anlaşılır hatayla düşer.
// Sahte çocuk 20 sn uyur ve stdout'u tutan bir torun (3 sn, kendiliğinden biter) açar; sınır 1 sn. Sınır kalkarsa (mutant) hata fırlamaz → bu test kırmızı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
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

// EK 3 kırmızı örneği: ilk deneme asılır (bayrak yoksa yazar ve 20 sn uyur), ikinci yeni süreç hemen biter → deneme 2 geçer,
// deneme 1 anlaşılır hatayla düşer. Yeniden deneme kalkarsa (mutant) ilk alt test kırmızı.
test('Ö2 · asılan deneme öldürülür, yeni süreçle bir kez daha denenir · iki deneme de asılırsa hata', (t) => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'recla-alt-surec-')); t.after(() => rmSync(d, { recursive: true, force: true }));
  const kod = (b) => `import os, time; b = ${JSON.stringify(path.join(d, b))}
if not os.path.exists(b): open(b, "w").close(); time.sleep(20)
print("ikinci")`;
  const a = Date.now();
  const r = sinirliSpawnSync('python3', ['-c', kod('b1')], { encoding: 'utf8' }, 1000, 2);
  assert.equal(r.stdout.trim(), 'ikinci', 'ikinci deneme koşmadı');
  assert.ok(Date.now() - a < 10_000, 'deneme süresi: ' + (Date.now() - a) + ' ms');
  assert.throws(() => sinirliSpawnSync('python3', ['-c', kod('b2')], { encoding: 'utf8' }, 1000, 1), /alt süreç 1 sn süre sınırını aştı \(asılma\)/);
  assert.throws(() => sinirliSpawnSync('python3', ['-c', 'import time; time.sleep(20)'], { encoding: 'utf8' }, 1000, 2),
    /alt süreç 1 sn süre sınırını aştı \(asılma, 2 denemede\)/);
});

// EK 4 kırmızı örneği (#204 denetçisi B1): asılmanın izi çocuk ÖLDÜRÜLMEDEN ÖNCE alınır. Eski iz SIGKILL'den sonra alınıyordu ve asılan
// süreci hiç göstermiyordu. Bekçi kalkarsa ya da iz öldürmeden sonra alınırsa (mutant) asılan komut izde yok → kırmızı.
test('Ö2 · asılma izi öldürmeden önce alınır: asılan çocuğun kendi satırı izde · zamanında biten çağrıda bekçi kalmaz', () => {
  let e;
  // sınır 12 sn → bekçi 6. sn'de (pay 6 sn; #214 r1: 4 sn sınırda pay 2 sn, yük 102→135'te 3/3 yetişmedi)
  try { sinirliSpawnSync('python3', ['-c', 'import time; time.sleep(40.4)'], { encoding: 'utf8' }, 12_000, 1); } catch (x) { e = x; }
  assert.ok(e, 'asılma hatası yok');
  assert.match(e.iz, /^ps \(öldürmeden önce · çocuk \d+\):/);
  const cocuk = e.iz.match(/çocuk (\d+)/)[1];
  assert.ok(e.iz.split('\n').some((l) => l.trim().startsWith(cocuk + ' ') && l.includes('time.sleep(40.4)')), 'asılan çocuğun satırı izde yok:\n' + e.iz);
  const r = sinirliSpawnSync('python3', ['-c', 'print(1)'], { encoding: 'utf8' }, 60_123, 1);   // bekçisi "sleep 50.123" (adıyla aranır)
  assert.equal(r.stdout.trim(), '1');
  const ps = spawnSync('ps', ['-axo', 'ppid,stat,command'], { encoding: 'utf8' }).stdout.split('\n');
  assert.ok(!ps.some((l) => /sleep 50\.123$/.test(l)), 'zamanında biten çağrının bekçisi yaşıyor');
  assert.ok(!ps.some((l) => l.trim().startsWith(process.pid + ' ') && /^\d+\s+Z/.test(l.trim())), 'bekçi <defunct> kaldı (#214 B1)');
});

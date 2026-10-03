// Kalıcı robotlar veri katmanı (tools/robot/kalici.py · fiş 20260929-1710 Aşama 1): Python sınamasını tam takıma bağlar.
//
// Neden (kullanıcı 29 Eyl 17:07, birebir): "tamam da su an recla.app/robotlari calisiyor ama sitede bunu auditable halde
// kodlamamissin kalici robotlar lazim." Kırmızı örnekler tools/robot/kalici_test.py içinde:
//   (a) sahte canlılık: dökümü eski / süreci olmayan / süreci ölçülemeyen koşu 'koşuyor' çıkarsa kırmızı; kapı eski kanıtlı
//       'koşuyor'u durdurmalı
//   (b) sızıntı: e-posta · yol · sır · müşteri/kişi adı · telefon · dosya adı · komut çıktıda görünürse kırmızı; maske kapalıyken
//       kapı tek başına durdurmalı
//   (c) uydurma rol: roller.json'da olmayan rol çıktıya girerse kırmızı; kapı sahte/eksik robotu durdurmalı
// Gerçek kök (Robotlar/kadro) bu makinede yoksa son sınıf atlanır; sahte kök sınaması her yerde koşar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('kalıcı robotlar: kırmızı örnekli Python sınaması yeşil', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'kalici-test-'));
  try {
    const r = spawnSync('python3', ['tools/robot/kalici_test.py'], {
      cwd: KOK, encoding: 'utf8', env: { ...process.env, TMPDIR: tmp }, timeout: 300000,
    });
    assert.equal(r.status, 0, `tools/robot/kalici_test.py kırmızı:\n${(r.stderr || '').slice(-4000)}`);
    assert.match(r.stderr, /^OK/m);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

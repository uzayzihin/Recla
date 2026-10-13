// =============================================================================
// /zincir/uzayzihin gizlilik kapısı (E dalgası · GİZLİLİK kuralı): yayına giden iki sayfada iç dosya yolu, "(Mac'te)",
// iç defter/fiş başlığı, commit kısaltması, kişisel biyografi, saat damgası, okunur adsız Kaynak İzi, HTML yorumu = 0.
// Kırmızı örnek: üretici --sina, her yasak izi temiz sayfaya tek tek ekler; hepsi durmalı, okunur adlı Kaynak İzi geçmeli.
//   node --test test/zincir-uzayzihin-gizlilik.test.mjs
// =============================================================================
import { test } from 'node:test';
import { diskYok, MUTLAK_KOK } from './_ortam.mjs';
// kur_zincir_uzayzihin.py --sina yayın önizlemesini (KAYNAK, Mac'teki depo dışı klasör) okur: CI'da sebebiyle atlanır
const ONIZLEME_YOK = diskYok(MUTLAK_KOK + '/Robotlar/site/cikti/20261002-zincir-bulunabilirlik/uzayzihin/yayin-onizleme');
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARAC = path.join(KOK, 'tools', 'kur', 'kur_zincir_uzayzihin.py');
const kos = (...a) => spawnSync('python3', [ARAC, ...a], { cwd: KOK, encoding: 'utf8' });

test('basılı /zincir/uzayzihin + /hikaye + /marka: gizlilik izi 0', () => {
  const r = kos('--denetle');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal((r.stdout.match(/: temiz$/gm) || []).length, 3, r.stdout);
});

test('kırmızı örnek: her yasak iz durur, okunur adlı Kaynak İzi yanlış alarm vermez', { skip: ONIZLEME_YOK }, () => {
  const r = kos('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kırmızı (\d+)\/\1 durdu · kaçan \[\] · okunur adlı Kaynak İzi yanlış alarm 0/);
});

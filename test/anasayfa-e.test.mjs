// E dalgası · anasayfa (2 Eki): ilk ekran (Recla Beyni sahnesi + kısa h1 + tek çağrı) · ilk vaka ücretsiz 0 · SSS fiyat cümlesi
// kullanıcı sözüyle · GİZLİLİK (iç yol, fiş başlığı, commit, kullanıcı saati 0). Kapı tools/kur/kur_anasayfa_e.py --sina; kırmızı örnekler
// betiğin içinde (her mutasyon en az bir ölçütte düşmeli, süzgeç sızıntılı yorumu çıkarmalı). Ağ yok.
// node --test test/anasayfa-e.test.mjs
import { test } from 'node:test';
import { diskYok } from './_ortam.mjs';
const OLCUM_YOK = diskYok();   // CI'da ölçüm kökü yoksa ölçüme bağlı testler sebebiyle atlanır; yerelde kök yoksa KIRMIZI
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BETIK = path.join(KOK, k22Eski('tools/kur/kur_anasayfa_e.py'));
const kos = (...a) => spawnSync('python3', [BETIK, ...a], { encoding: 'utf8' });

test('yeşil: basılı ana sayfa E ölçütlerini taşıyor, kırmızı örneklerin hepsi düşüyor, süzgeç kör değil', () => {
  const r = kos('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /sına: GEÇTİ · kırmızı (\d+)\/\1 düştü$/m);
});

test('tekrar koşturulabilir: uygulanmış sayfada değişen 0 (dosya yazılmaz)', { skip: OLCUM_YOK }, () => {
  const d = mkdtempSync(path.join(tmpdir(), 'anasayfa-e-'));
  const y = path.join(d, 'index.html');
  const s = readFileSync(path.join(KOK, k22Eski('index.html')), 'utf8');
  writeFileSync(y, s);
  const r = kos('--yol', y);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /değişen 0/);
  assert.equal(readFileSync(y, 'utf8'), s);
});

test('kırmızı: sızıntılı sayfa (iç yol yorumu + görünür commit) --sina ile durur', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'anasayfa-e-'));
  const y = path.join(d, 'index.html');
  const s = readFileSync(path.join(KOK, k22Eski('index.html')), 'utf8')
    .replace('</style>', '/* bkz Bilinc/orkestra/plan-anlik/x.md:3 */</style>')
    .replace('Sık sorulanlar</span>', 'Sık sorulanlar 7e51674d</span>');
  writeFileSync(y, s);
  const r = kos('--yol', y, '--sina');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /GİZLİLİK sızıntısı/);
});

test('süzgeç: sızıntılı yorum yama koşusunda çıkar; görünür metindeki commit kalırsa yazmadan DURUR', { skip: OLCUM_YOK }, () => {
  const d = mkdtempSync(path.join(tmpdir(), 'anasayfa-e-'));
  const y = path.join(d, 'index.html');
  const temiz = readFileSync(path.join(KOK, k22Eski('index.html')), 'utf8');
  writeFileSync(y, temiz.replace('</style>', '/* kullanıcı 06:5x istedi · LOCAL · fiş */</style>'));
  let r = kos('--yol', y);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readFileSync(y, 'utf8'), temiz, 'süzgeç yorumu çıkarmadı');
  const kirli = temiz.replace('Sık sorulanlar</span>', 'Sık sorulanlar 7e51674d</span>');
  writeFileSync(y, kirli);
  r = kos('--yol', y);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /DURDU/);
  assert.equal(readFileSync(y, 'utf8'), kirli, 'DURDU ama dosya yazıldı');
});

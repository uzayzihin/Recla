// KA22 · DKS §V V1 arşivi (12 Eki 2026): emekli kur_cerceve'nin kendi tarih sınaması (eski sayfa düzenini kurar).
// Varsayılan koşu (node --test test/*.test.mjs) bu klasörü taramaz. Elle: node --test test/_arsiv-ka22/sayfa-tarihi-kur-cerceve.test.mjs
// Eşleme: test/_arsiv-ka22/ESLEME.md
// Sayfa tarihi kapısı: bir sayfanın "ne zaman değişti" sözü her yerde aynı gün.
//
// Neden (24 Eyl, PR #51 öz-denetim 7. tur KALDI, head 8ded055): PR /robots, /hakkimizda, /gizlilik ve /kvkk'yı değiştirdi;
// sitemap.xml dördü için 2026-09-23 dedi (kur_cerceve.sitemap_lastmod yalnız EKSİK lastmod ekliyordu), robots.html kendi
// içinde dateModified 2026-09-24 dedi, kvkk ve gizlilik "Son güncelleme: 26 Mayıs 2026" dedi (veri yeri satırı 24 Eyl'de
// değişmişti). Kural: 12-MAGICIAN satır 17 (söz = ölçülmüş davranış) ve satır 13 (sitemap ajanın okuduğu katman).
// Tek kaynak: tools/kur/kur_ortak.py sayfa_tarihi() (içeriğin git'te ilk göründüğü gün). Bu dosya iki şey ölçer:
//   (1) bağımsız: sitemap lastmod ↔ sayfanın kendi beyanları (dateModified · "Son güncelleme") aynı gün;
//   (2) üreticinin kendisi: kur_cerceve --tarih-denetle (lastmod = sayfa_tarihi) ve --tarih-sina (kırmızı/yeşil).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CERCEVE = path.join(KOK, k22Eski('tools/kur/kur_cerceve.py'));
const AY = { Ocak: 1, 'Şubat': 2, Mart: 3, Nisan: 4, 'Mayıs': 5, Haziran: 6, Temmuz: 7, 'Ağustos': 8, 'Eylül': 9,
  Ekim: 10, 'Kasım': 11, 'Aralık': 12 };
const iki = (n) => String(n).padStart(2, '0');

// PR #130 denetçi ✗1 (3 Eki, sahte tazelik; scUvUjUp AA-B.md:1114 "Avoid also fake freshness"): gün yalnız GÖRÜNÜR gövde
// metni değişince ilerler. İki kırmızı eski kuralda (bütün dosya) KALDI verir: yalnız <head> değişen kvkk + gizlilik ve yalnız
// <script> + öznitelik değişen hakkımızda gününü korumalı. Görünür metni değişen kvkk/hakkımızda sınama gününü almaya devam eder.
test('üretici: kur_cerceve --tarih-sina kırmızı 12 · yeşil 2 · kalan 0 (depoya yazmaz)', () => {
  const r = spawnSync('python3', [CERCEVE, '--tarih-sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kur_cerceve tarih sınaması: kırmızı 12 · yeşil 2 · kalan 0/);
  assert.equal((r.stdout.match(/^(DÜZELDİ|DURDU ) \(kırmızı\)/gm) || []).length, 12, r.stdout);
  assert.match(r.stdout, /^DÜZELDİ \(kırmızı\) yalnız <head> değişti/m, r.stdout);
  assert.match(r.stdout, /^DÜZELDİ \(kırmızı\) yalnız <script> içi ve öznitelik değişti/m, r.stdout);
  assert.match(r.stdout, /^DÜZELDİ \(kırmızı\) kvkk metni değişti: yalnız kvkk sınama gününü alır/m, r.stdout);
  assert.equal((r.stdout.match(/^GEÇTİ {3}\(yeşil\)/gm) || []).length, 2, r.stdout);
});

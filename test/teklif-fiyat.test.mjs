// /teklif ve /fiyat (#623 m2 · fiyat modeli #637 · 21 Kas 2026).
// Kural: rakamlar yalnız #637 modelinden; ölçülmeyen kademe ████ (uydurma yok); eski «aylık 5.000 $» çapası sayfada yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DEPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(join(DEPO, y), 'utf8');
const gorunur = (h) => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

for (const yol of ['fiyat', 'teklif']) {
  test(`/${yol}: sayfa var, Türkçe, noindex, kanonik adres, tema belirteçleri`, () => {
    assert.ok(existsSync(join(DEPO, yol, 'index.html')));
    const h = oku(`${yol}/index.html`);
    assert.match(h, /<html lang="tr">/);
    assert.match(h, /<meta name="robots" content="noindex">/);
    assert.match(h, new RegExp(`<link rel="canonical" href="https://recla.app/${yol}">`));
    assert.match(h, /@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)/);
    assert.match(h, /:root\[data-theme="dark"\]/);
  });

  test(`/${yol}: fiyat modeli #637 ile aynı, eski çapa yok, uzun tire yok`, () => {
    const g = gorunur(oku(`${yol}/index.html`));
    assert.match(g, /maliyet(i)? × 3/);
    assert.match(g, /%1,5 ile %6 arası komisyon/);   // Yetkili 30 Kas (#833): aylık sabit abonelik + getirdiği satışlardan komisyon; eski «kârın %10-20'si» kalktı
    assert.doesNotMatch(g, /%10-20|kârının|kâr payı/);
    assert.ok(g.includes('████'), 'ölçülmeyen rakam ████ olmalı');
    assert.doesNotMatch(g, /5\.000 \$|5000 \$|\$ ?5\.?000/);
    assert.doesNotMatch(g, /[—–]/);
    assert.doesNotMatch(g, /ücretsiz pilot|indirim|son fırsat|garantili|kesin sonuç/i);
  });
}

test('/fiyat: üç kademe var, her birinin döngü ve tutarı ölçülene dek ████', () => {
  const h = oku('fiyat/index.html');
  for (const k of ['Basic', 'Pro', 'Business']) {
    const satir = h.match(new RegExp(`<tr><td>${k}</td>(.*?)</tr>`));
    assert.ok(satir, `${k} satırı yok`);
    assert.equal((satir[1].match(/████/g) || []).length, 2, `${k}: döngü ve tutar ████ olmalı`);
  }
  assert.match(gorunur(h), /ödenmezse abonelik ve döngü hakları iptal/);
});

test('/teklif: kapsam dört başlık, mekanizma üç adım, fiyat sayfasına bağ', () => {
  const h = oku('teklif/index.html');
  for (const b of ['Dahil', 'Hariç', 'Sizden gereken', 'Takvim']) assert.match(h, new RegExp(`<h3>${b}</h3>`));
  assert.match(gorunur(h), /Ölçeriz, eksiği sırasıyla listeleyip onayınızla kurarız, aynı soruları yeniden sorarız/);
  assert.match(h, /href="\/fiyat"/);
  assert.match(h, /href="\/teshis"/);
});

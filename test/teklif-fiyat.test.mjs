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
    // Yetkili 30 Kas (#833): «Kurulum bedeli kalksın». Fiyat iki parça: aylık sabit abonelik + getirdiği satışlardan komisyon; «maliyet × 3» / sabit sistem bedeli kalktı
    assert.doesNotMatch(g, /maliyet(i)? × 3|sistem bedeli|bir kez alınan|kurulum bedeli|Basic|Business/i);
    assert.match(g, /aylık sabit abonelik/i);
    assert.match(g, /%1,5 ile %6 arası komisyon/);   // Yetkili 30 Kas (#833): aylık sabit abonelik + getirdiği satışlardan komisyon; eski «kârın %10-20'si» kalktı
    assert.doesNotMatch(g, /%10-20|kârının|kâr payı/);
    if (yol === 'teklif') assert.ok(g.includes('████'), 'ölçülmeyen rakam ████ olmalı (Takvim)');   // /fiyat'ta ████ kalmadı: tutar ve oran görüşmede, seçenekli
    assert.doesNotMatch(g, /5\.000 \$|5000 \$|\$ ?5\.?000/);
    assert.doesNotMatch(g, /[—–]/);
    assert.doesNotMatch(g, /ücretsiz pilot|indirim|son fırsat|garantili|kesin sonuç/i);
  });
}

test('/fiyat: iki parça (abonelik + komisyon), kademe tablosu ve ████ yok, komisyon iptal maddesi duruyor', () => {
  // Yetkili 30 Kas (#833): «Kurulum bedeli kalksın»; boş Basic/Pro/Business tablosu «abonelik tutarı ve kesin oran görüşmede, seçenekli» cümlesine sadeleşti
  const h = oku('fiyat/index.html');
  assert.doesNotMatch(h, /<table|████/);
  assert.match(gorunur(h), /Abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir/);
  assert.match(gorunur(h), /Fiyat: iki parça/);
  assert.match(gorunur(h), /ödenmezse abonelik ve döngü hakları iptal/);
});

test('/teklif: kapsam dört başlık, mekanizma üç adım, fiyat sayfasına bağ', () => {
  const h = oku('teklif/index.html');
  for (const b of ['Dahil', 'Hariç', 'Sizden gereken', 'Takvim']) assert.match(h, new RegExp(`<h3>${b}</h3>`));
  assert.match(gorunur(h), /Ölçeriz, eksiği sırasıyla listeleyip onayınızla kurarız, aynı soruları yeniden sorarız/);
  assert.match(h, /href="\/fiyat"/);
  assert.match(h, /href="\/teshis"/);
});

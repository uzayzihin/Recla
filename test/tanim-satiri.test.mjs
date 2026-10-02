// Recla'nın tanım satırı: ana sayfa (hero giriş cümlesi) ve /yatirimci (ilk özet kutusunun ilk satırı) kullanıcının cümlesini
// birebir taşır (TR görünür + TR sözlük, EN sözlük). "İşi bilen" hedef dilidir: kanıt sözüyle aynı cümlede durmaz. Teklif örneği tek
// alıcı, tek sonuç (Kaynak İzi rRE438X3): Başlangıç kartı ve /yatirimci metriği seçenek saymaz. Her ölçütün kırmızı örneği aşağıda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const TR = 'Recla, işletmene yeni para getiren işi Strategic Marketing derslerinden bilen ve AI Automation motoruyla her gün yapan robottur; ücretini getirdiği yeni kârdan alır.';
const EN = 'Recla is a robot that knows, from Strategic Marketing lessons, the work that brings new money into your business, and does it every day with the AI Automation engine; its fee comes from the new profit it brings.';

function sozluk(h) {
  const m = h.match(/var TR=(\{.*?\}), EN=(\{.*?\});/s);
  return m ? { tr: JSON.parse(m[1]), en: JSON.parse(m[2]) } : null;
}

function denetle(ad, h) {
  const s = [];
  const d = sozluk(h);
  if (!d) return [`${ad}: sözlük okunamadı`];
  const satir = ad === 'index.html'
    ? h.match(/<p class="giris-cumle" data-giris="2"><span data-i18n="(k\d+)">([^<]+)<\/span><\/p>/)
    : h.match(/<div class="onbes" data-giris="2"><div class="p"><span><span data-i18n="k\d+">[^<]+<\/span><\/span><p><span data-i18n="(k\d+)">([^<]+)<\/span><\/p>/);
  if (!satir) s.push(`${ad}: tanım satırı yerinde yok`);
  else {
    if (satir[2] !== TR) s.push(`${ad}: görünür tanım kullanıcının cümlesi değil`);
    if (d.tr[satir[1]] !== TR) s.push(`${ad}: TR sözlükte tanım farklı`);
    if (d.en[satir[1]] !== EN) s.push(`${ad}: EN sözlükte tanım farklı`);
  }
  const cumleler = [...Object.values(d.tr), ...Object.values(d.en)].flatMap((t) => t.split(/[.;]/));
  if (cumleler.some((c) => /\bbil(en|ir)\b|\bknows?\b/.test(c) && /kanıtlandı|kanıtlı|proven/i.test(c))) s.push(`${ad}: "işi bilen" kanıt sözüyle aynı cümlede`);
  if (/ya da harita aramasında görünürlük|or visibility in map search|Metrik ikisinden biri|The metric is one of two/.test(h)) s.push(`${ad}: teklif örneği birden çok sonuç sayıyor`);
  return s;
}

const SAYFA = ['index.html', 'yatirimci.html'];

test('yeşil: ana sayfa ve /yatirimci tanım satırı kullanıcının cümlesi (TR görünür + iki sözlük), teklif tek sonuç', () => {
  for (const ad of SAYFA) assert.deepEqual(denetle(ad, oku(ad)), []);
});

test('yeşil: üreticiler aynı cümleyi basar (kur_anasayfa_e sabiti · kur_landing · kur_y) ve asistan alıntısı aynı', () => {
  const e = oku('tools/kur/kur_anasayfa_e.py');
  assert.ok(e.includes(TR.slice(0, 120)) && e.includes('ücretini getirdiği yeni kârdan alır.'), 'kur_anasayfa_e TANIM_TR');
  assert.ok(e.includes('every day with the AI Automation engine; its fee comes from the new profit it brings.'), 'kur_anasayfa_e TANIM_EN');
  assert.match(oku('tools/kur/kur_landing.py'), /S\(TANIM_TR, TANIM_EN\)/);
  assert.match(oku('tools/kur/kur_y.py'), /S\(TANIM_TR,TANIM_EN\)/);
  assert.ok(oku('prototip/asistan.js').includes(TR), 'asistan "Recla ne yapar?" alıntısı');
});

const KIRMIZI = [
  ['eski giriş cümlesi geri gelir', 'index.html', (h) => h.replaceAll(TR, 'Adını yapay zekâ cevaplarına taşımak için eksik olanı ölçer, onayınla sırasıyla kurarım.'), 'görünür tanım'],
  ['EN sözlükte tanım kısalır', 'index.html', (h) => h.replace(EN, EN.replace('; its fee comes from the new profit it brings', '')), 'EN sözlükte'],
  ['yatırımcıda eski Sonuç cümlesi', 'yatirimci.html', (h) => h.replace(`<span data-i18n="k3">${TR}</span>`, '<span data-i18n="k3">Firmalarınıza, reklam bütçesini büyütmeden, ölçülebilir alıcı kazandırıyoruz.</span>'), 'görünür tanım'],
  ['yatırımcı TR sözlük farklı', 'yatirimci.html', (h) => h.replace(`"k3": ${JSON.stringify(TR)}`, '"k3": "Recla bir satış robotu."'), 'TR sözlükte'],
  ['işi bilen kanıtlandı diye sunulur', 'index.html', (h) => h.replace(`"k11": ${JSON.stringify(TR)}`, `"k11": ${JSON.stringify(TR.replace('derslerinden bilen', 'derslerinden kanıtlandığı gibi bilen'))}`), 'kanıt sözüyle'],
  ['Başlangıç üç sonuç sayar', 'index.html', (h) => h.replace('onu getiren reklam. Dahil', 'onu getiren reklam, ya da harita aramasında görünürlük. Dahil'), 'birden çok sonuç'],
  ['metrik iki seçenek', 'yatirimci.html', (h) => h.replace('Metrik tek: ayda aranan alıcı sayısı.', 'Metrik ikisinden biri: ayda aranan alıcı sayısı, ya da alıcı başı maliyet.'), 'birden çok sonuç'],
];
for (const [ad, sayfa, boz, beklenen] of KIRMIZI) {
  test(`kırmızı: ${ad} → durur`, () => {
    const h = oku(sayfa), b = boz(h);
    assert.notEqual(b, h, 'mutasyon sayfada tutmadı (kırmızı örnek bayat)');
    assert.ok(denetle(sayfa, b).some((x) => x.includes(beklenen)), `beklenen bulgu yok: ${beklenen}`);
  });
}

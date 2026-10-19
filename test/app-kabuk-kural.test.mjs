// /app kabuğu kural kapıları (KİKS §EJ2, #209 kapandı → yeni kabuğa uyarlandı, şef 20 Eki 02:2x). #209'un dört kuralı:
//   1 · başlık: ilk <meta charset> <head> içinde ve <title>'dan önce, tek; <title> tek; görünür "prototip" yok        (bu dosya)
//   2 · §DL4: yol seçim paneli kodu (ParaTabaka · paraAc · yolSec · TOKEN_YOK) yorum dışında 0                         (bu dosya)
//   3 · F5: kabukta patronun müşterisine "aday" denmez ("Adaylar" · "aday" görünür 0)                                   (bu dosya)
//   4 · gizlilik --sina app/index.html iz 0 + kırmızı: test/app-gizlilik · üretici yazma 0 + md5: test/app-tek-kabuk EQ5-3
//   node --test test/app-kabuk-kural.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html';
const GORUNUR = [KABUK, 'assets/magician-app.js', 'assets/app-kabuk-claude.js', 'assets/app-kabuk-onay.js'];   // veri katmanı tablo adları (leads · aday) görünür değil
const yorumsuz = (t) => t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(?<![:'"\w\\])\/\/[^\n]*/g, ' ');

export function baslikIz(h) {
  const s = [], bas = h.indexOf('<head>'), son = h.indexOf('</head>'), cs = h.search(/<meta charset=/i), ti = h.indexOf('<title>');
  if ((h.match(/<meta charset=/gi) || []).length !== 1) s.push('meta charset tek değil');
  if ((h.match(/<title>/g) || []).length !== 1) s.push('<title> tek değil');
  if (!(bas >= 0 && cs > bas && cs < son)) s.push('meta charset <head> içinde değil');
  if (!(cs >= 0 && ti > cs)) s.push('meta charset <title>\'dan sonra');
  if (/<title>[^<]*[Pp]rototip/.test(h)) s.push('başlıkta "prototip"');
  return s;
}
export const dl4Iz = (t) => yorumsuz(t).match(/ParaTabaka|paraAc|yolSec|TOKEN_YOK/g) || [];
export const adayIz = (t) => yorumsuz(t).match(/(?<![\p{L}])[Aa]day\p{L}*/gu) || [];

test('1 · başlık: tek meta charset <head> içinde ve <title>\'dan önce; tek <title>; kırmızı: iki başlık · charset sonra · "Prototip" → RET', () => {
  const h = oku(KABUK);
  assert.deepEqual(baslikIz(h), []);
  assert.ok(baslikIz(h.replace('</title>', '</title><title>x</title>')).includes('<title> tek değil'));
  assert.ok(baslikIz(h.replace(/<meta charset="utf-8">/i, '').replace('</title>', '</title><meta charset="utf-8">')).includes('meta charset <title>\'dan sonra'));
  assert.ok(baslikIz(h.replace(/<title>[^<]*<\/title>/, '<title>Recla Prototip 4</title>')).includes('başlıkta "prototip"'));
  assert.ok(baslikIz(h.replace(/<meta charset="utf-8">/i, '<meta charset="utf-8"><meta charset="utf-8">')).includes('meta charset tek değil'));
});

test('2 · §DL4: yol seçim paneli kodu kabukta 0 (yorum sayılmaz); kırmızı: function ParaTabaka geri gelirse RET', () => {
  for (const f of GORUNUR) assert.deepEqual(dl4Iz(oku(f)), [], f);
  assert.ok(dl4Iz(oku('assets/magician-app.js') + '\nfunction ParaTabaka() {}').length >= 1);
  assert.deepEqual(dl4Iz('/* ParaTabaka eskiden buradaydı */'), []);
});

test('3 · F5: kabukta "aday" görünür 0 (patronun müşterisi "müşteri"); kırmızı: «Adaylar» → RET', () => {
  for (const f of GORUNUR) assert.deepEqual(adayIz(oku(f)), [], f);
  assert.ok(adayIz(oku(KABUK).replace('<span class="a-satir-ad">Müşteriler</span>', '<span class="a-satir-ad">Adaylar</span>')).length === 1);
  assert.deepEqual(adayIz('kadayıf · Müşteriler'), []);
});

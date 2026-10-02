// B62b: tools/kur/tek_app_esit.mjs GEREKCE tablosu — aynı anahtar iki kez atanmaz (sonraki atama öncekini sessizce ezer; B62'de
//   'E1M.Y.toplu:bildirim' gerekçesi :1212'deki eski atamayla ezildi, gerekçesiz 2 kaldı). Araç içe aktarılınca ölçüm başlattığı için
//   dosya metinden okunur. Kırmızı örnek: yinelenen anahtar yakalanır. Ayrıca toplu bildirim gerekçesi iki ölçülmüş biçimi de karşılar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAYNAK = readFileSync(path.join(KOK, 'tools/kur/tek_app_esit.mjs'), 'utf8');

export function yinelenen(src) {
  const anahtar = [];
  const bas = src.indexOf('const GEREKCE = {');
  if (bas >= 0) {
    const son = src.indexOf('\n};', bas);
    for (const m of src.slice(bas, son).matchAll(/^\s{2}'([^']+)':/gm)) anahtar.push(m[1]);
  }
  for (const m of src.matchAll(/^GEREKCE\['([^']+)'\]\s*=/gm)) anahtar.push(m[1]);
  const say = {};
  for (const a of anahtar) say[a] = (say[a] || 0) + 1;
  return Object.entries(say).filter(([, n]) => n > 1).map(([a, n]) => `${a} ×${n}`);
}

test('GEREKCE: aynı anahtar iki kez atanmaz', () => {
  assert.deepEqual(yinelenen(KAYNAK), []);
});

test('kırmızı: nesne içi + sonradan atama yinelemesi yakalanır', () => {
  const sahte = "const GEREKCE = {\n  'A:ek': 1,\n  'B:ek': 2,\n};\nGEREKCE['A:ek'] = 3;\n";
  assert.deepEqual(yinelenen(sahte), ['A:ek ×2']);
});

test('E1M.Y.toplu:bildirim gerekçesi iki ölçülmüş biçimi karşılar, başka metni karşılamaz', () => {
  const satir = KAYNAK.split('\n').find((l) => l.trimStart().startsWith("'E1M.Y.toplu:bildirim':"));
  assert.ok(satir, 'gerekçe satırı yok');
  const fn = eval('(' + satir.trim().replace(/^'E1M\.Y\.toplu:bildirim':\s*/, '').replace(/,\s*$/, '') + ')');
  assert.ok(fn(375, '0 mesaj kanala gitti', '2 taslak onaylandı · test modunda gitmedi'));
  assert.ok(fn(1280, '0 mesaj kanala gitti', 'Günlük hedef tamam · seri 4 gün oldu | 2 taslak onaylandı · test modunda gitmedi'));
  assert.ok(fn(375, '0 mesaj kanala gitti', 'Günlük hedef tamam | 2 taslak onaylandı · test modunda gitmedi'));
  assert.equal(fn(375, '0 mesaj kanala gitti', '2 mesaj kanala gitti'), null, 'kırmızı: P gönderdi derse gerekçe yok');
  assert.equal(fn(375, '0 mesaj kanala gitti', 'Seri 3 gün | 2 taslak onaylandı · test modunda gitmedi'), null, 'kırmızı: tanınmayan önek');
});

// /app derin bağlantıları · denetçi #202 r3 B5: #musteridetay müşteri yokken TypeError veriyordu (db.musteri[0].id). Müşteri yokken liste
// görünümünde kalır; müşteri varken ilkinin ayrıntısı açılır. Kırmızı: korumasız ifade → hata.
//   node --test test/app-kabuk-derin.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const h = readFileSync(path.join(KOK, 'app/index.html'), 'utf8');

export function musteriDetayKos(kaynak, musteri) {
  const v = (kaynak.match(/musteridetay: \{sk: "musteri", yol: 1, v: (\(\) => [^\n]*?)\},\s/) || [])[1];
  if (!v) return { hata: 'tanım yok' };
  try { return { deger: vm.runInNewContext('(' + v + ')()', { db: { musteri } }) }; } catch (e) { return { hata: e.constructor.name + ': ' + e.message }; }
}

test('B5 · #musteridetay: müşteri yokken hata 0 ve görünüm itilmez; müşteri varken ilkinin ayrıntısı; kırmızı: korumasız ifade → TypeError', () => {
  assert.deepEqual(musteriDetayKos(h, []), { deger: null });
  assert.deepEqual(JSON.parse(JSON.stringify(musteriDetayKos(h, [{ id: 'm-1' }, { id: 'm-2' }]))), { deger: { tur: 'musteri', id: 'm-1' } });
  assert.match(h, /if \(x\.v\) \{ const v = typeof x\.v === "function" \? x\.v\(\) : x\.v; if \(v\) setYigin\(/, 'boş değer yığına itilmez');
  const eski = h.replace('v: () => (db.musteri || []).length ? {tur: "musteri", id: db.musteri[0].id} : null},', 'v: () => ({tur: "musteri", id: db.musteri[0].id})},');
  assert.notEqual(eski, h);
  assert.match(musteriDetayKos(eski, []).hata || '', /TypeError/);
});

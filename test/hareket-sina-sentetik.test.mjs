// hareket.py sınama verisi yalnız türetilmiş değer taşır (DKS §CS1 · §CS7): e-posta alanı RFC 2606
// (example.com · .example · .test · .invalid · .localhost), TR telefonun abone kısmı 000 00 00.
// Gerçek alan adlı adres ya da gerçek biçimli telefon sınama verisinde de RET.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EPOSTA = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;
const TELEFON = /(?:\+90|0)5\d{2} ?(\d{3}) ?(\d{2}) ?(\d{2})/g;
const TURETILMIS_ALAN = /(^|\.)(example\.(com|net|org)|example|test|invalid|localhost)$/i;

function turetilmemis(metin) {
  const kalan = [];
  for (const m of metin.matchAll(EPOSTA)) if (!TURETILMIS_ALAN.test(m[1])) kalan.push(`eposta:${m[1]}`);
  for (const m of metin.matchAll(TELEFON)) if (`${m[1]}${m[2]}${m[3]}` !== '0000000') kalan.push('telefon');
  return kalan;
}

test('KIRMIZI: gerçek alan adlı adres ve gerçek biçimli telefon yakalanır', () => {
  assert.deepEqual(turetilmemis('rapor ali.veli@firma.com.tr adresine'), ['eposta:firma.com.tr']);
  assert.deepEqual(turetilmemis('Onay | x@ornek-is.com |'), ['eposta:ornek-is.com']);
  assert.deepEqual(turetilmemis('Müşteri 0532 111 22 33 arandı'), ['telefon']);
  assert.deepEqual(turetilmemis('+905321112233'), ['telefon']);
});

test('YEŞİL: türetilmiş değerler geçer', () => {
  assert.deepEqual(turetilmemis('a@b.example · ali@kirlangic.example · x@example.com · y@z.test · 0532 000 00 00 · +905320000000'), []);
});

test('tools/kur/hareket.py: sınama verisinde türetilmemiş e-posta/telefon 0', () => {
  const metin = fs.readFileSync(path.join(KOK, 'tools', 'kur', 'hareket.py'), 'utf8');
  assert.deepEqual(turetilmemis(metin), []);
});

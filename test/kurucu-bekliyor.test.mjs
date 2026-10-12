// KA22 · DKS §AN3 kurucu bekliyor kaydı (test/_kurucu-bekliyor.mjs) kendi kırmızı örnekleriyle (denetçi #162 B2: muafiyet adet sayar).
//   node --test test/kurucu-bekliyor.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KURUCU_BEKLIYOR, kurucuAyikla } from './_kurucu-bekliyor.mjs';

const KB1 = KURUCU_BEKLIYOR.find((r) => r.no === 'KB1').sorun;
const ornek = KB1.find((e) => / \d+$/.test(e));
const [, onek, n] = ornek.match(/^(.*) (\d+)$/);

test('yeşil: kayıttaki bulgular birebir (adet aynı) → kalan 0', () => {
  assert.deepEqual(kurucuAyikla('KB1', [...KB1]), []);
});

test('kırmızı: aynı dosyada fazladan bulgu (adet arttı) durur', () => {
  const s = KB1.map((e) => (e === ornek ? `${onek} ${Number(n) + 1}` : e));
  assert.deepEqual(kurucuAyikla('KB1', s), [`KB1 adet arttı: "${onek} ${Number(n) + 1}" (listede ${n}) → aynı dosyada yeni bulgu`]);
});

test('kırmızı: adet azalırsa listeyi güncelle diye durur; bulgu kapanırsa liste bayat', () => {
  const az = KB1.map((e) => (e === ornek ? `${onek} ${Number(n) - 1}` : e));
  if (Number(n) > 1) assert.match(kurucuAyikla('KB1', az).join(' | '), /adet azaldı/);
  assert.match(kurucuAyikla('KB1', KB1.filter((e) => e !== ornek)).join(' | '), /liste bayat/);
});

test('kırmızı: listede olmayan yeni dosya ya da yeni terim durur', () => {
  assert.deepEqual(kurucuAyikla('KB1', [...KB1, 'index.html: lider robot 1']), ['index.html: lider robot 1']);
  assert.deepEqual(kurucuAyikla('KB1', [...KB1, 'robots/index.html: aylık bakım 1']), ['robots/index.html: aylık bakım 1']);
});

test('kayıt biçimi: her satırda no · test · terim · copy · sorun; numaralar tekil', () => {
  for (const r of KURUCU_BEKLIYOR) for (const a of ['no', 'test', 'terim', 'copy', 'sorun']) assert.ok(r[a] && (a !== 'sorun' || r.sorun.length), `${r.no}: ${a}`);
  assert.equal(new Set(KURUCU_BEKLIYOR.map((r) => r.no)).size, KURUCU_BEKLIYOR.length);
});

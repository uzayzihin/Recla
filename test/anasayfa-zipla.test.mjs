// Ana sayfa · "Ücretsiz teşhisi başlat" tuşu zıplamasın (14 Eki 2026 · şef 6cdb5ae2 · DKS-KUYRUK.md#3).
// Ölçüm (canlı ae7e7d2b, 320/360/390/430 × WebKit+Chromium): "Onay kapısı" ve "MONEY IN" satırları veri gelince 1→2 satır
// (18→35 px) uzuyor; alt blok aşağıya yaslı olduğu için tuş ~0,5 sn sonra 35 px yukarı kayıyordu. Onarım: iki satıra baştan
// iki satırlık yer (2 × line-height 1,35 = 2,7em). Dolu hâlde görünüm aynı.
//   node --test test/anasayfa-zipla.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ANA = readFileSync(path.join(KOK, 'index.html'), 'utf8');

export function ziplamaSorun(h) {
  const s = [];
  const css = (h.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join('\n');
  const lh = css.match(/\.sb-satirlar\{[^}]*line-height:([\d.]+)/);
  if (!lh) s.push('.sb-satirlar line-height yok');
  const kural = css.match(/#sb-kapi,#sb-para\{min-height:([\d.]+)em\}/);
  if (!kural) s.push('#sb-kapi,#sb-para min-height kuralı yok');
  else if (lh && Math.abs(parseFloat(kural[1]) - 2 * parseFloat(lh[1])) > 0.01) s.push(`min-height ${kural[1]}em ≠ 2 × line-height ${lh[1]}`);
  for (const id of ['sb-kapi', 'sb-para']) if (!new RegExp(`<div id="${id}"`).test(h)) s.push(`#${id} öğesi yok`);
  return s;
}

test('ana sayfa: canlı satırlar baştan iki satırlık yer ayırır (tuş zıplaması 0)', () => {
  assert.deepEqual(ziplamaSorun(ANA), []);
});

test('kırmızı örnek: kural yoksa ya da yükseklik 2 satır değilse yakalanır', () => {
  const kuralsiz = ANA.replace('#sb-kapi,#sb-para{min-height:2.7em}\n', '');
  assert.ok(ziplamaSorun(kuralsiz).some((x) => x.includes('kuralı yok')));
  const tek = ANA.replace('#sb-kapi,#sb-para{min-height:2.7em}', '#sb-kapi,#sb-para{min-height:1.35em}');
  assert.ok(ziplamaSorun(tek).some((x) => x.includes('≠ 2 × line-height')));
});

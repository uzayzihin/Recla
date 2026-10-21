// B39 (kural 12 · V10): /app'te kullanıcı eylemi olmadan dönen zamanlayıcı yok; tek setInterval kullanıcının başlattığı iş paneline bağlı,
//   iş bitince durur. B40 (S6): /app/moduller menüsü dışarı tıklayınca ve Esc ile kapanır; "Sistemler" bir menüde iki kez görünmez.
//   Tarayıcı ölçümü (eski 516bcc9d → yeni): ipucu 20 sn'de 4 değer → 1 · moduller dışarı tık açık → kapalı · Sistemler 2 → 1.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f, uc) => {
  if (!uc) return readFileSync(join(K, f), 'utf8');
  const g = spawnSync('git', ['show', `${uc}:${f}`], { cwd: K, encoding: 'utf8', maxBuffer: 64 << 20 });
  return g.status === 0 ? g.stdout : null;
};
const zamanlayici = s => [...s.matchAll(/setInterval\(([^;]{0,80})/g)].map(m => m[1]);
const canlilik = s => zamanlayici(s).every(z => z.startsWith('() => { if (p.bitti) { clearInterval(p.zaman)'));
const disariKapanir = s => /document\.addEventListener\('click', e => \{ if \(\$\('#yan'\)\.classList\.contains\('acik'\) && !\$\('#yan'\)\.contains\(e\.target\)/.test(s);
const modullerSistemler = s => (s.match(/<a href="\/app\/moduller">Sistemler<\/a>/g) || []).length + (s.match(/<span class="grup">Sistemler<\/span>/g) || []).length;
const hesaplarTekil = s => s.includes("SAYFALAR.filter(([h])=>!menudeki.has(h))");

test('B39 yeşil: /app zamanlayıcıları yalnız iş paneline bağlı (kendiliğinden dönen ipucu 0)', () => {
  const s = oku('app/index.html');
  assert.strictEqual(zamanlayici(s).length, 1, zamanlayici(s).join(' | '));
  assert.ok(canlilik(s));
});
test('B40 yeşil: moduller dışarı tık kapanır, Sistemler tek; hesaplar sahip menüsü tekrar basmaz', () => {
  const m = oku('app/moduller/index.html');
  assert.ok(disariKapanir(m)); assert.strictEqual(modullerSistemler(m), 1);
  assert.ok(hesaplarTekil(oku('app/hesaplar/index.html')));
});
test('kırmızı: onarım 2 öncesi uç (516bcc9d) üç ölçütte de KALDI', (t) => {
  const a = oku('app/index.html', '516bcc9d'), m = oku('app/moduller/index.html', '516bcc9d'), h = oku('app/hesaplar/index.html', '516bcc9d');
  if (!a || !m || !h) { t.skip('git geçmişi yok (arşiv kopyası)'); return; }
  assert.strictEqual(canlilik(a), false, 'eski /app ipucu zamanlayıcısı yakalanmalı');
  assert.strictEqual(disariKapanir(m), false); assert.strictEqual(modullerSistemler(m), 2);
  assert.strictEqual(hesaplarTekil(h), false);
});

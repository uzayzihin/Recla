// P15 (tek prototip onarım 2 · 5 Eki 2026): /app ailesinde tek kabuk. Dört alt sayfa (/app/mentor · /app/runkeyboard · /app/moduller ·
// /app/hesaplar) /app'in üst çubuğunu taşır; ≡ /app'in kendi çekmecesini açar (6 Eki: basılı kopya kalktı, test/tek-cekmece).
// Kırmızı örnek: dfd0a000 (beş ayrı kabuk) aynı denetleyicide düşer. Tarayıcı ölçümü: kayit/20261004-tek-prototip-onarim1/p15_olc.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';

const K = new URL('..', import.meta.url).pathname;
const SAYFA = ['app/mentor/index.html', 'app/runkeyboard/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html'];
const TABAN = 'dfd0a000';
const oku = (f) => readFileSync(K + f, 'utf8');
const tabandan = (f) => { try { return execSync(`git show ${TABAN}:${f}`, { cwd: K, maxBuffer: 1 << 26 }).toString(); } catch { return null; } };

// 6 Eki (tek /app çekmecesi · test/tek-cekmece): çekmece artık burada BASILMAZ; ≡ /app'in kendi çekmecesini assets/app-cekmece.js ile açar
//   (kullanıcı 6 Eki 14:2x "kopyasını değil direkt aynınsını"). Eski "çekmece /app ile aynı sırada" denetimi kopyanın kendisini sınıyordu.
function denetle(html) {
  const b = [];
  if ((html.match(/<header class="ak-ust"/g) || []).length !== 1) b.push('tek kabuk çubuğu 1 değil');
  if (!/<button type="button" class="ak-yuv" id="ak-menu" data-app-cekmece aria-label="Menüyü aç" aria-controls="app-cek"/.test(html)) b.push('≡ /app çekmecesini açmıyor');
  if (!/<script id="app-cek-js" src="\/assets\/app-cekmece\.js" defer><\/script>/.test(html)) b.push('yükleyici yok');
  if (/<aside class="ak-cek"/.test(html)) b.push('basılı çekmece kopyası');
  if (!/header\.ust,#yan\{display:none!important\}/.test(html)) b.push('eski çubuk/yan menü görünür');
  if (!/\.kabuk\{grid-template-columns:minmax\(0,1fr\)!important\}/.test(html)) b.push('kalıcı yan sütun kalıyor');
  return b;
}

test('dört alt sayfa /app kabuğunu taşır: tek çubuk · ≡ /app\'in kendi çekmecesini açar · kopya 0 · eski kabuk gizli', () => {
  for (const f of SAYFA) assert.deepEqual(denetle(oku(f)), [], f);
});

test(`kırmızı örnek: taban ${TABAN} (beş ayrı kabuk) aynı denetleyicide düşer`, (t) => {
  const eski = SAYFA.map(tabandan);
  if (eski.some((x) => x == null)) { t.skip(`taban ${TABAN} bu kopyada yok`); return; }
  for (const [i, s] of eski.entries()) assert.ok(denetle(s).includes('tek kabuk çubuğu 1 değil'), SAYFA[i]);
});

test('katman üreticinin içinde: kur_app_kabuk --sina · kur_rk_menu --denetle bayt eşit', () => {
  const a = spawnSync('python3', ['tools/kur/kur_app_kabuk.py', '--sina'], { cwd: K, encoding: 'utf8' });
  assert.equal(a.status, 0, a.stdout + a.stderr);
  const r = spawnSync('python3', ['tools/kur/runkeyboard/kur_rk_menu.py', '--denetle'], { cwd: K, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// P15 (tek prototip onarım 2 · 5 Eki 2026): /app ailesinde tek kabuk. Dört alt sayfa (/app/mentor · /app/runkeyboard · /app/moduller ·
// /app/hesaplar) /app'in üst çubuğunu ve çekmecesini taşır; çekmece öğeleri /app'in kendi kaynağından (kur_tek_app.e_menu + E_MODUL).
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

// /app çekmecesinin bağ sırası, /app'in kendi kaynağından (yeni metin değil)
const BEKLENEN = JSON.parse(execSync(`python3 -c "import sys,json,re; sys.path.insert(0,'tools/kur'); import kur_tek_app as k; m=json.loads(re.search(r'const E_MODUL = (\\[.*?\\]);', k.E_BILESEN).group(1)); print(json.dumps(['/app/moduller']+['/app/moduller#/'+y for a,y in m]+['/app#a-robotlar','/app#a-isler','/app#a-onay','/app#a-aktifisler','/app/runkeyboard','/beyin']+[y for a,y in k.e_menu()]))"`, { cwd: K }).toString());

function denetle(html) {
  const b = [];
  if ((html.match(/<header class="ak-ust"/g) || []).length !== 1) b.push('tek kabuk çubuğu 1 değil');
  if (!/<button type="button" class="ak-yuv" id="ak-menu" aria-label="Menüyü aç"/.test(html)) b.push('≡ düğmesi yok');
  const cek = (html.match(/<aside class="ak-cek"[\s\S]*?<\/aside>/) || [''])[0];
  const nav = (cek.match(/<nav[\s\S]*?<\/nav>/) || [''])[0];
  const bag = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  if (JSON.stringify(bag) !== JSON.stringify(BEKLENEN)) b.push('çekmece /app ile aynı sırada değil');
  if (!/header\.ust,#yan\{display:none!important\}/.test(html)) b.push('eski çubuk/yan menü görünür');
  if (!/\.kabuk\{grid-template-columns:minmax\(0,1fr\)!important\}/.test(html)) b.push('kalıcı yan sütun kalıyor');
  if (/<!--/.test(cek)) b.push('yorum');
  return b;
}

test('dört alt sayfa /app kabuğunu taşır: tek çubuk · ≡ · çekmece /app sırasıyla · eski kabuk gizli', () => {
  assert.ok(BEKLENEN.length >= 12, 'beklenen bağ listesi kaynaktan okunamadı');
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

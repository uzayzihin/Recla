// /app/runkeyboard ana menüsü (S6) + /app çip dokunma hedefi 44×44 (X3) · tek prototip (3 Eki)
// Ölçüt: S6 · /app/runkeyboard'da menü paneli sınıfla işaretli (aside.yan.menu-panel), /app/mentor çekmecesiyle aynı kurulum,
//   bağları site ana menüsü + Recla /app sayfaları; menü düğmesi 44 px; kapalı çekmece odak almaz.
//   X3 · /app'te .cip kutusunun kendisi en az 44×44 (ölçülen kutu; ::after alanı sayılmaz).
// Üretici: tools/kur/runkeyboard/kur_rk_menu.py (yerinde; ikinci koşu bayt eşit) · tools/kur/tek_app.src.css (kur_tek_app.py basar).
// Kırmızı örnek: taban c3c74ac6 (eski üretici çıktısı) iki denetleyicide de KALDI.
//   node --test test/runkeyboard-erisim.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABAN = 'c3c74ac6';
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const taban = (y) => { try { return execSync(`git -C "${KOK}" show ${TABAN}:${y}`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } };
const stiller = (html) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
// taban nesnesi yoksa (sığ klon) kırmızı örnek gömülü örnekle koşar: tabanın sınanan özellikleri
const GOMULU = {
  rk: '<style>.cb-yuv{width:44px;height:44px}</style><header class="ust cb"><div class="cb-sol"><a class="cb-yuv" href="/app">x</a></div></header>',
  app: '<style>.e-araclar .cip{height:32px}\n#kok .cip{position:relative}\n#kok .cip::after{content:"";position:absolute;height:44px}</style>',
};

export function menuDenetle(html) {
  const b = [];
  const m = html.match(/<aside class="yan menu-panel" id="yan"[^>]*>([\s\S]*?)<\/aside>/);
  if (!m) return ['menü paneli yok'];
  const bag = [...m[1].matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
  if (bag.length < 10) b.push('menü bağı az: ' + bag.length);
  // K10 (onarım 2 · fabrika 4 Eki): /app/mentor · /mentor · /satin-al yayından çekildi → menüde OLMAMALI
  for (const y of ['/app/mentor', '/mentor', '/satin-al']) if (bag.includes(y)) b.push('çekilen sayfaya bağ: ' + y);
  for (const y of ['/', '/app', '/app/moduller', '/app/hesaplar', '/geo', '/robots', '/beyin', '/zincir'])
    if (!bag.includes(y)) b.push('menüde yok: ' + y);
  if (!bag.every((h) => h.startsWith('/'))) b.push('yerel olmayan bağ');
  if (!/aria-current="page">The Run Keyboard</.test(m[1])) b.push('bulunulan ekran işaretsiz');
  if (!/<button class="cb-yuv" id="menuDugme" type="button" aria-label="Menüyü aç" aria-controls="yan"/.test(html)) b.push('menü düğmesi yok');
  if (!/\.cb-yuv\{width:44px;height:44px/.test(stiller(html))) b.push('menü düğmesi 44 değil');
  if (!/\.yan nav a\{[^}]*min-height:44px/.test(stiller(html))) b.push('menü satırı 44 değil');
  if (!/yan\.inert = dar\.matches && !a/.test(html)) b.push('kapalı çekmece odak alır');
  return b;
}

export function cipDenetle(html) {
  const b = [], css = stiller(html);
  const kurallar = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  if (!kurallar.some(([s, g]) => s === '#kok .cip' && /min-height:44px/.test(g) && /min-width:44px/.test(g))) b.push('çip kutusu 44×44 değil');
  for (const [s, g] of kurallar) {
    if (!/\.cip\b/.test(s) || /::?(after|before)/.test(s)) continue;
    const mh = g.match(/(?:^|;)\s*min-height:\s*([\d.]+)px/);
    if (mh && +mh[1] < 44) b.push('çip min-height <44: ' + s);
  }
  if (/\.cip::after\{[^}]*height:44px/.test(css)) b.push('dokunma alanı ::after ile (ölçülen kutu küçük)');
  return b;
}

test('S6 · /app/runkeyboard ana menüsü: menü paneli sınıfla işaretli, /app/mentor çekmecesi gibi, 44 px', () => {
  assert.deepEqual(menuDenetle(oku('app/runkeyboard/index.html')), []);
});

test(`S6 · kırmızı örnek: taban ${TABAN} (yoksa gömülü) menü denetleyicisinde KALDI`, () => {
  const b = menuDenetle(taban('app/runkeyboard/index.html') ?? GOMULU.rk);
  assert.ok(b.includes('menü paneli yok'), b.join(' | '));
});

test('S6 · üretici yeniden basımı bayt eşit (--denetle) · tabandan aynı sayfayı basar · sökme tabana döner', (t) => {
  const r = spawnSync('python3', [path.join(KOK, 'tools/kur/runkeyboard/kur_rk_menu.py'), '--denetle'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const tb = taban('app/runkeyboard/index.html');
  if (tb == null) { t.skip('taban nesnesi yok'); return; }
  const py = `import sys, json\nsys.path.insert(0, ${JSON.stringify(path.join(KOK, 'tools/kur/runkeyboard'))})\nimport kur_rk_menu as k\n` +
    `import alici_geri\nt = sys.stdin.read()\nsys.stdout.write(json.dumps([k.kur(t), k.sok(k.kur(t)) == alici_geri.cevir(t)[0], k.sok(t) == t]))`;   // DKS §AV: sökme, tabanın F5 kelime katmanından geçmiş hâline döner
  const [basim, sokuluyor, tabanTemiz] = JSON.parse(spawnSync('python3', ['-c', py], { input: tb, maxBuffer: 1 << 26, cwd: KOK, encoding: 'utf8' }).stdout);
  assert.equal(basim, oku('app/runkeyboard/index.html'), 'tabandan basım yayındaki dosyayla bayt eşit');
  assert.ok(sokuluyor && tabanTemiz);
});

test('S6 · menü satırları site ana menüsünden (pb2_site MENU + kur_pb_v2_site.menu_ek), bağı olan her dosya depoda', () => {
  const py = `import sys, json\nsys.path.insert(0, ${JSON.stringify(path.join(KOK, 'tools/kur/runkeyboard'))})\nimport kur_rk_menu as k\nprint(json.dumps([y for y, _, _ in k.site_menu()]))`;
  const site = JSON.parse(spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' }).stdout);
  const m = oku('app/runkeyboard/index.html').match(/<nav aria-label="Ana menü">([\s\S]*?)<\/nav>/);
  assert.ok(m);
  const bag = [...m[1].matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
  const app = ['/app', '/app/moduller', '/app/hesaplar', '/app/runkeyboard', '/app/mentor'];
  assert.deepEqual(bag, site.filter((y) => !app.includes(y)));
});

test('X3 · /app çip kutusu en az 44×44 (basılı sayfa + üretici kaynağı)', () => {
  assert.deepEqual(cipDenetle(oku('app/index.html')), []);
  assert.match(oku('tools/kur/tek_app.src.css'), /#kok \.cip\{min-height:44px;min-width:44px;box-sizing:border-box\}/);
});

test(`X3 · kırmızı örnek: taban ${TABAN} (yoksa gömülü) çip denetleyicisinde KALDI`, () => {
  const b = cipDenetle(taban('app/index.html') ?? GOMULU.app);
  for (const x of ['çip kutusu 44×44 değil', 'dokunma alanı ::after ile (ölçülen kutu küçük)']) assert.ok(b.includes(x), x + ' → ' + b.join(' | '));
  const src = taban('tools/kur/tek_app.src.css');
  if (src != null) assert.doesNotMatch(src, /#kok \.cip\{min-height:44px;min-width:44px/, 'taban üretici kaynağında kural yok');
});

test('X3 · üretici kaynağında NUL baytı 0 (basılı /app ile kaynak aynı; yeniden basım bayt eşit)', () => {
  assert.equal(readFileSync(path.join(KOK, 'tools/kur/tek_app.src.js')).includes(0), false);
  assert.equal(readFileSync(path.join(KOK, 'app/index.html')).includes(0), false);
});

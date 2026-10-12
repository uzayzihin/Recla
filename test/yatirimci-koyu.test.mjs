// /yatirimci koyu sabit (E yatirimci · B35): kullanıcı 28 Eyl 05:49 "simdiki yatirimci sayfasi siyah oyle kalsin".
// Yeniden basım (bas.py · kur_pb_v2_site …) katmanı düşürürse bu test kırılır; onarım: python3 tools/kur/kur_yatirimci_koyu.py
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const IZIN = new Set(['323232', '363635', '262626', 'F9F9F7', 'F0EFEC']);
const GIZLI = [/\/Users\//, /Bilinc\//, /Robotlar\//, /eylem-defteri/, /Recla Move/, /\bB35\b/, /kullanıcı \d\d:\d/];

function kapi(html) {
  const sorun = [];
  if (!/<html lang="tr" data-theme="dark" data-koyu-sabit>/.test(html)) sorun.push('html data-theme=dark yok');
  const js = html.indexOf('<script id="koyu-sabit">'), son = html.indexOf('<!--/rc-proto-->'), bas = html.indexOf('</head>');
  if (js < 0) sorun.push('koyu betik yok');
  else if (!(son >= 0 && js > son && js < bas)) sorun.push('koyu betik rc-proto ile </head> arasında değil');
  const m = html.match(/<style id="koyu-sabit-css">([\s\S]*?)<\/style>/);
  if (!m) sorun.push('koyu stil yok');
  else {
    for (const h of m[1].matchAll(/#([0-9A-Fa-f]{6})\b/g)) if (!IZIN.has(h[1].toUpperCase())) sorun.push('izin dışı renk #' + h[1]);
    if (/rgba?\(0,\s*0,\s*0/.test(m[1])) sorun.push('saf siyah gölge');
    if (/\/\*|<!--/.test(m[1])) sorun.push('yorum');
  }
  const blok = (html.match(/<script id="koyu-sabit">[\s\S]*?<\/style>/) || [''])[0];
  for (const g of GIZLI) if (g.test(blok)) sorun.push('iç iz ' + g);
  return sorun;
}

test('yeşil: basılı /yatirimci koyu sabit katmanı taşıyor', () => {
  assert.deepEqual(kapi(readFileSync(join(KOK, k22Eski('yatirimci.html')), 'utf8')), []);
});

test('yeşil: kur_yatirimci_koyu --sina basılı hâlle aynı', () => {
  const r = spawnSync('python3', [join(KOK, 'tools/kur/kur_yatirimci_koyu.py'), '--sina'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('kırmızı: katmansız taban (b9356672) düşer', (t) => {
  let eski;
  try { eski = execFileSync('git', ['-C', KOK, 'show', 'b9356672:yatirimci.html'], { maxBuffer: 1 << 26 }).toString(); }
  catch { t.skip('git geçmişi yok'); return; }
  assert.ok(kapi(eski).length >= 3, 'taban geçmemeliydi');
});

test('kırmızı: izin dışı renk, saf siyah gölge ve iç iz düşer', () => {
  const y = readFileSync(join(KOK, k22Eski('yatirimci.html')), 'utf8');
  const bozuk = y.replace('--pb2-yuvarlak:#323232', '--pb2-yuvarlak:#303030').replace('rgba(18,17,16,.35)', 'rgba(0,0,0,.35)')
    .replace('<style id="koyu-sabit-css">', '<style id="koyu-sabit-css">/* Bilinc/ */');
  const s = kapi(bozuk).join(' | ');
  for (const b of ['#303030', 'saf siyah', 'yorum', 'iç iz']) assert.ok(s.includes(b), b + ' yakalanmadı: ' + s);
});

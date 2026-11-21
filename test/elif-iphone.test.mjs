// recla-bilinc#791 · Elif vaka + taslak iPhone standardı kapısı (#788 §3-§4):
// sabit piksel yazı boyu 0 (Dynamic Type kökü var), süs simgesi sesli okunmaz, onay/ses düğmeleri her zaman yerinde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = ['vaka/elifyatirim/index.html', 'vaka/elifyatirim/prototip1/index.html'];
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const kos = (arg) => spawnSync('python3', ['-I', 'tools/kur/dinamik_yazi.py', ...arg], { cwd: KOK, encoding: 'utf8' });

test('Dynamic Type: iki sayfada sabit piksel yazı boyu 0, kök kural var', () => {
  const r = kos(['--sina']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal((r.stdout.match(/sabit piksel yazı boyu 0 · kök var/g) || []).length, 2, r.stdout);
});

test('kırmızı örnek: sabit piksel yazı boyu yakalanır', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'dy-'));
  const f = path.join(d, 'k.html');
  writeFileSync(f, '<style>h1{font-size:34px}</style><p style="font-size:12px">x</p>');
  const r = kos(['--sina', path.relative(KOK, f)]);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /sabit piksel yazı boyu 2 · kök YOK/);
});

test('VoiceOver: süs SVG ve ▼ oku sesli okunmaz; düğme simgesi ayrı gizli kapta', () => {
  for (const f of SAYFA) {
    const s = oku(f);
    const svg = s.match(/<svg[^>]*>/g) || [];
    if (f === SAYFA[0]) assert.ok(svg.length > 0, f);
    for (const t of svg) assert.match(t, /aria-hidden="true"/, f + ' · ' + t);
  }
  const v = oku(SAYFA[0]);
  assert.doesNotMatch(v, /<div class="ok">▼/);
  assert.doesNotMatch(v, /textContent='(🎙|■|✓)/);
  assert.doesNotMatch(v, /type="button">(✓|🎙) /);
});

test('«Onaylıyorum» ve «Sesli yorum bırak» her habere görünür (gizli değil)', () => {
  const v = oku(SAYFA[0]);
  const onay = v.match(/<button class="gd gd-onay g-onay"[^>]*>[\s\S]*?<\/button>/g) || [];
  const ses = v.match(/<button class="gd gd-ses g-ses"[^>]*>[\s\S]*?<\/button>/g) || [];
  assert.ok(onay.length >= 1 && onay.length === ses.length, 'düğme sayısı ' + onay.length + '/' + ses.length);
  for (const b of [...onay, ...ses]) assert.doesNotMatch(b.match(/^<button[^>]*>/)[0], /\shidden\b/); // düğmenin kendisi gizli değil (içteki simge kabı aria-hidden)
  assert.ok(onay.every(b => /Onaylıyorum<\/button>$/.test(b)) && ses.every(b => /Sesli yorum bırak<\/button>$/.test(b)));
});

// =============================================================================
// Baloncuk ipucu kapısı · kullanıcı kararı 23 Eyl 09:2x (birebir): "'bir daha dokun: kaynak izi' onaylandı, bu."
// (Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md §3.2a · EN "tap again: Source Trail")
// Depodaki BÜTÜN sayfaları tools/kur/ipucu.py'den (tek kapı) geçirir. Üreticisi kur_ortak'ı çağırmayan sayfalar
// da taranır: PR #36'nın supervise/* sayfaları kur_musteri.py'den basılıyor ve o üretici bu kapıyı çağırmıyor
// (PR #47 2. tur, denetçi bulgu 2). GitHub robotu birleştirmeden önce bu testi origin/main + dal üstünde koşar;
// eski ipucuyla kalan bir sayfa birleşmeyi durdurur.
//   node --test test/ipucu-kapisi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAPI = path.join(KOK, 'tools', 'kur', 'ipucu.py');
const kos = (...a) => spawnSync('python3', [KAPI, ...a], { cwd: KOK, encoding: 'utf8' });

test('ipucu kapısı: kırmızılar durur, yeşiller geçer (--sina)', () => {
  const r = kos('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /· kalan 0$/m);
});

test('depodaki bütün sayfalar + kimlikler3.js: eski ipucu 0, yeni ipucu harfi harfine', () => {
  const r = kos();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /· durdu 0$/m);
});

test('kapı gerçekten durduruyor: eski ipucu taşıyan geçici sayfa → çıkış 1', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ipucu-'));
  const ornek = {
    'etiketle-bolunmus.html': '<p>izin <b>götürdüğü</b> talimat</p>',
    'kok.html': '<p>Koda dokun, izin götürdüğü kaynağı gör.</p>',
    'en-yanlis-harf.html': '<script>var b=document.createElement("span"); b.className="k-balon"; b.innerHTML=(x?"Tap again: source trail":"bir daha dokun: kaynak izi");</script>',
  };
  for (const [ad, icerik] of Object.entries(ornek)) {
    const f = path.join(d, ad);
    fs.writeFileSync(f, icerik);
    const r = kos(f);
    assert.equal(r.status, 1, `${ad} durmalıydı: ${r.stdout}`);
  }
});

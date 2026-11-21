// Recla sözlük kapısı (recla-bilinc #779, fabrika #759). Kaynak: $/Bilinc/orkestra/34-RECLA-SOZLUK.md.
// The Reader, 21 Kas 2026 12:4x, birebir: «robotların» için: «probot(Pre Organized Bot)larin» ·
// «on beş dakikalık» için: «15 saniyelik» · «beyin bir yapay zeka modeli degil kaynak izi karar sistemi var ya oglum.»
// Yayına giden görünen metinde yasaklı biçim varsa bu sınama kırılır (CI kapısı). Araç: tools/kur/sozluk_kapi.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const KOK = new URL('..', import.meta.url).pathname;
const py = (args) => execFileSync('python3', ['-I', 'tools/kur/sozluk_kapi.py', ...args], { cwd: KOK, encoding: 'utf8' });

test('sözlük kapısı: kırmızı örnek yakalanır, korunan kod dokunulmaz (--sina)', () => {
  const o = py(['--sina']);
  assert.match(o, /hata 0/, o);
});

test('sözlük kapısı: yayındaki görünen metinde yasaklı biçim 0', () => {
  let o = '';
  try { o = py(['--say']); } catch (e) { o = String(e.stdout || '') + '\n' + py(['--say', '-v']).slice(0, 3000); assert.fail(o); }
  assert.match(o, /robot → probot: 0/);
});

test('probot tanımı (Pre Organized Bot) giriş sayfalarında ve llms.txt\'de var', () => {
  for (const f of ['index.html', '_yayin/index.htm', 'hakkimizda/index.html', '_yayin/hakkimizda/index.htm', 'llms.txt']) {
    assert.match(readFileSync(KOK + f, 'utf8'), /\(Pre Organized Bot\)/, f);
  }
});

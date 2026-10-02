// Teklif dört parça (Kaynak İzi rRE438X3 · The Offer): ana sayfa · /yatirimci · /satin-al teklif bölümünde sonuç · mekanizma · sınır ·
// fiyat; mekanizmada araç adı 0; alıcı tekil; fiyat cümlesi sitedeki cümleyle birebir; "Teşhis ücretsiz." durur. Kırmızı örnekli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const TABAN = '9b576d77';
const py = (args, opt = {}) => spawnSync('python3', args, { cwd: K, encoding: 'utf8', ...opt });

test('yeşil: üç sayfada teklif dört parça kapısı geçer, her kırmızı örnek düşer', () => {
  const r = py(['tools/kur/kur_teklif.py', '--sina']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const s of ['anasayfa', 'yatirimci', 'satin-al']) assert.match(r.stdout, new RegExp(`${s}\\s+GEÇTİ · kırmızı (\\d+)/\\1 düştü`));
});

test('kırmızı: taban sayfalarında (dört parça öncesi) kapı düşer', () => {
  const kod = `import sys, subprocess; sys.path.insert(0,'tools/kur'); import kur_teklif as T
for ad, yol in (('anasayfa','index.html'),('yatirimci','yatirimci.html'),('satin-al','satin-al/index.html')):
    s = subprocess.run(['git','show','${TABAN}:'+yol], capture_output=True, text=True).stdout
    print(ad, len(T.kapi(s, ad)) > 0 if s else 'yok')`;
  const r = py(['-c', kod]);
  assert.equal(r.stdout.trim(), 'anasayfa True\nyatirimci True\nsatin-al True', r.stdout + r.stderr);
});

test('kırmızı: çoğul alıcı ve araç adı ölçütleri metinde yakalar, tekil alıcıyı geçirir', () => {
  const kod = `import sys; sys.path.insert(0,'tools/kur'); import kur_teklif as T
print(bool(T.COGUL.search("Ajanslar ve KOBİ'ler için alıcı getiririz.")), bool(T.COGUL.search("Firmalarınıza alıcı")), bool(T.COGUL.search("We help agencies and SMBs")),
      bool(T.COGUL.search(T.SONUC['sen'][0])), bool(T.COGUL.search(T.SINIR['siz'][0])),
      bool(T.ARAC.search("n8n ile kurulur")), bool(T.ARAC.search("built with Supabase")), bool(T.ARAC.search(T.MEKANIZMA[0] + " " + T.MEKANIZMA[1])))`;
  const r = py(['-c', kod]);
  assert.equal(r.stdout.trim(), 'True True True False False True True False', r.stdout + r.stderr);
});

test('ana sayfa üreticisi teklif yamasını taşır (kur_anasayfa_e --sina)', () => {
  const r = py(['tools/kur/kur_anasayfa_e.py', '--sina']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /teklif ·|GEÇTİ/);
});

// =============================================================================
// Kaynak/referans adı kuralı · 9 Eki 2026 (fiş Bilinc/orkestra/fisler/uretilen/20261008-2353-canl-s-cak-d-zeltme-robots-log-2.md;
// SONUC Bilinc/orkestra/plan-anlik/20261009-SICAK-KAYNAK-ADI-SONUC.md). Kullanıcı 8-9 Eki: "hayır geçmesin yok et cobrate gibi özel
// isim şahıs ve kurum kalıntılarını" · "B2B müşterilerimin adı ve kurumları olabilir · kaynaklarda şahıs ve kurum olamaz".
// Kırmızı örnekler tools/kur/kaynak_adi_test.py içinde: kaynak adı görünür metne çıkar ya da ████ ile örtülürse, kapı kalan adı
// yakalamazsa, yayına çıkan dosyada ad kalırsa KIRMIZI; iş ortağı adı (bekirzade) yerinde kalmazsa KIRMIZI.
//   node --test test/kaynak-adi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('kaynak adı: kırmızı örnekli Python sınaması yeşil', () => {
  const r = spawnSync('python3', ['tools/kur/kaynak_adi_test.py'], { cwd: KOK, encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, `tools/kur/kaynak_adi_test.py kırmızı:\n${(r.stderr || '').slice(-4000)}`);
  assert.match(r.stderr, /^OK/m);
});

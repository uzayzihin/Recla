// Ders çözücü (tools/kur/ders_cozucu.py · 5 Eki 2026): ders kimliği → ham ders klasörü; canlı yol, yoksa 00-SITEDEN-KALKAN;
// iki aday ya da hiç yok = hata. Olay: Masters bekçisi a0GjG6td'yi kalkana taşıdı, elle yazılmış yollar 4 test kırdı (PR #140).
// Yapay Masters ile kırmızı örnekler: taşınmış ders · iki aday · hiç yok · kimliği yalnız metinde anan yeni sürüm.
// 6 Eki: bekçi klasörü yeniden adlandırdı (WebMCP → Web & Server MCPs, kimlik aynı; #149 kapısı 3 kırık) → 3. adım kampüs
// ağacı (önce ders haritası): adı değişen · başka dala taşınan · ağaçta iki aday · bayat/taze harita · yeniden adlandırma alarmı.
// 7 Eki: bekçi modül klasörlerine '(0N) ' öneki ekledi → yolsuz çözüm (kimlikle) ve kimlikli belirteç (ders_belirteci): önekli klasör ·
// ad değişince aynı belirteç · kalkandaki ders · iki aday · bozuk kimlik · budanan kopya · ders dışı dosya.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('ders çözücü: canlı · kalkan · taşındı · iki aday · hiç yok · alarm · kimlikle · belirteç (ders_cozucu_test.py)', () => {
  const r = spawnSync('python3', ['tools/kur/ders_cozucu_test.py'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /Ran 32 tests[\s\S]*\nOK/);
});

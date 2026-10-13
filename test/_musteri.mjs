// KA23 "müşteri" kapısının test yardımcısı (DKS §AV, 13 Eki 2026): eski 1 Eki kuralı ("sitede müşteri 0") 9 Eki KESİN kararla değişti —
// patronun KENDİ müşterisine "müşteri" denir, iş ortağına denmez. Testler artık çıplak "müşteri" saymaz; KA23 tablosunun (tools/kur/
// musteri_metin.py IFADE: A izinli · O iş ortağı) DIŞINDA kalan görünür "müşteri"yi sayar → iş ortağına "müşteri" yine kırmızı.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** metin(ler)deki tablo dışı "müşteri" biçimleri; dizi verilirse dizi döner (tek süreç) */
export function tabloDisiMusteri(metin, ad = 'sayfa') {
  const tek = !Array.isArray(metin);
  const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur'); import musteri_metin as M
g = json.load(sys.stdin)
print(json.dumps([M.gorunur_kalan(m, a)[0] for m, a in g], ensure_ascii=False))`], { cwd: KOK, encoding: 'utf8', input: JSON.stringify((tek ? [metin] : metin).map((m, i) => [m, tek ? ad : `${ad}#${i}`])), maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(r.stderr);
  const o = JSON.parse(r.stdout);
  return tek ? o[0] : o;
}

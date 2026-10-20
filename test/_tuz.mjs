// KİKS §EI2: kaynak kimliği takma adının tuzu sır kasasında (kaynak-izi-tuz); depoda yok. Üreticiyi koşturup çıktıyı yayınla
// karşılaştıran sınama tuz olmadan aynı takma adı üretemez → kasasız makinede (CI) açık gerekçeyle atlanır; değer okunmaz, basılmaz.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, "tools/kur"); import kaynak_kimlik as K\ntry:\n    K.tuz(); print("var")\nexcept K.TuzYok: print("yok")'],
  { cwd: KOK, encoding: 'utf8' });
export const TUZ_YOK = (r.stdout || '').trim() === 'var' ? false : 'KİKS §EI2: takma ad tuzu sır kasasında, bu makinede kasa yok (basım karşılaştırması kasalı makinede koşar)';

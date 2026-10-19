// Kaynak kimliği kuralı · JS tarafı. Tek kaynak tools/kur/gizlilik.py (kimlik_bul): aynı iki dosyayı okur
//   (gizlilik-rakamsiz-kimlik.json · gizlilik-kimlik-ozet.json), aynı biçim deseni ve aynı sürüm adı muafiyeti.
//   Eşitlik: test/app-gizlilik.test.mjs (Python ile aynı külliyatta aynı sonuç). /app ve /robots testleri buradan okur.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
export const RAKAMSIZ = JSON.parse(oku('tools/kur/gizlilik-rakamsiz-kimlik.json'));
const OZET = new Set(JSON.parse(oku('tools/kur/gizlilik-kimlik-ozet.json')));
// gizlilik.py KIMLIK ile aynı desen (_SINIR_ON · biçim · rakamsız liste · _SINIR_SON)
export const KIMLIK = new RegExp('(?<![\\w$#/.\\\\-])(?:(?=[A-Za-z0-9]{8}(?![\\w$-]))(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\\d)[A-Za-z0-9]{8}|' + RAKAMSIZ.join('|') + ')(?![\\w$-])', 'g');
export const UZUN = /(?<![\w$#/.\\-])[0-9A-Z]{26}(?![\w$-])/g;
const SEKIZ = /(?<![A-Za-z0-9])[A-Za-z0-9]{8}(?![A-Za-z0-9])/g;
const SURUM_ADI = /^[A-Za-z]+\d+$/;
export const bilinenKimlik = (w) => w.length === 8 && /^[\x00-\x7f]+$/.test(w) && OZET.has(createHash('sha256').update(w).digest('hex').slice(0, 16));

// [{i, w, bilinen}] · bilinen kimlik her biçimde; biçimden yakalanan ama listede olmayan sürüm adı (iPhone15) sayılmaz.
// kodMu(i, j, w): çağıranın ek muafiyeti, yalnız listede OLMAYAN biçim adaylarına uygulanır (bilinen kimlik koddan da kaçamaz).
export function kimlikBul(s, { kodMu = null } = {}) {
  const b = [];
  for (const m of s.matchAll(SEKIZ)) if (bilinenKimlik(m[0])) b.push({ i: m.index, w: m[0], bilinen: true });
  const g = new Set(b.map((x) => x.i));
  for (const m of s.matchAll(KIMLIK)) {
    const w = m[0];
    if (g.has(m.index) || bilinenKimlik(w) || SURUM_ADI.test(w) || (kodMu && kodMu(m.index, m.index + w.length, w))) continue;
    b.push({ i: m.index, w, bilinen: false });
  }
  return b.sort((x, y) => x.i - y.i);
}

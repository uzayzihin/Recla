// h1 en çok 12 kelime (TR metni ve data-i18n EN karşılığı). Muaf: cevap/ soru başlıkları, h1'i betikle kurulan uygulama sayfaları.
// Kök H1_KOK ile değiştirilebilir (kırmızı örnek: eski basımın kopyası üzerinde koşturulur).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = process.env.H1_KOK || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SINIR = 12;
const MUAF = [/^cevap\//, /^old\/cevap\//, /^app\//, /^pb\//, /^test\//, /^tools\//, /^outputs\//, /^node_modules\//, /onceki/, /_arsiv/];
// Girdisi bu depoda olmayan sayfa: düzeltme girdinin sahibinde. Düzelince bu satır silinmeli (aşağıdaki sınama hatırlatır).
const BILINEN = { 'p/recla/index.html|en': 'girdi depo dışında (prototip girdisi recla.json)' };

function sayfalar(d = KOK, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const y = path.join(d, e.name), g = path.relative(KOK, y).split(path.sep).join('/');
    if (e.name.startsWith('.') || MUAF.some(r => r.test(g + (e.isDirectory() ? '/' : '')))) continue;
    if (e.isDirectory()) sayfalar(y, out);
    else if (e.name.endsWith('.html')) out.push(g);
  }
  return out;
}
const duz = s => s.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').split(/\s+/).filter(Boolean);

export function olc(kok = KOK) {
  const uzun = [];
  for (const g of sayfalar(kok)) {
    const s = fs.readFileSync(path.join(kok, g), 'utf8');
    let en = null;
    const m = s.match(/EN\s*=\s*(\{.*?\})\s*[;,]/s);
    if (m) { try { en = JSON.parse(m[1]); } catch { en = null; } }
    for (const h of s.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)) {
      if (h[1].includes('${')) continue;
      const tr = duz(h[1]).length;
      if (tr > SINIR) uzun.push(`${g}|tr ${tr}`);
      if (en) {
        const e = h[1].replace(/<span data-i18n="(k\d+)">.*?<\/span>/gs, (x, k) => (en[k] != null ? en[k] : x));
        const n = duz(e).length;
        if (n > SINIR) uzun.push(`${g}|en ${n}`);
      }
    }
  }
  return uzun;
}

test('h1 en çok 12 kelime (TR ve EN), bilinen istisna dışında', () => {
  const uzun = olc().filter(x => !(x.replace(/ \d+$/, '') in BILINEN));
  assert.deepEqual(uzun, []);
});

test('bilinen istisna hâlâ geçerli (düzelince BILINEN satırı silinir)', () => {
  const uzun = olc().map(x => x.replace(/ \d+$/, ''));
  for (const k of Object.keys(BILINEN)) if (fs.existsSync(path.join(KOK, k.split('|')[0]))) assert.ok(uzun.includes(k), `${k} artık kısa: BILINEN'den sil`);
});

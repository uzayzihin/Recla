// Tembel dil sözlüğü eşliği (KA22 · 12 Eki 2026). Sayfa sözlüğü iki yerde anar: yüklenen dosya (/_dil/<özet>.js) ve betikteki
// arama (window.__rcDil["<özet>"]); dosya kendini aynı özetle kaydeder. Üretici yalnız yolu değiştirip aramayı eski bırakırsa sayfa
// yüklenir ama EN çevirisi sessizce boş kalır (12 Eki: site_sayi · site_log ilk sürümü 29 sayfada böyle bıraktı, bu kapı o olaydan).
//   node --test test/dil-sozluk-esligi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DISARI = /^(tools|test|docs|n8n|n8n-workflows|supabase|infra|outputs|wa-worker|node_modules|palet|pb|\.)/;
function sayfalar(d = '') {
  const out = [];
  for (const ad of readdirSync(path.join(KOK, d))) {
    const rel = d ? `${d}/${ad}` : ad;
    if (!d && DISARI.test(ad)) continue;
    if (statSync(path.join(KOK, rel)).isDirectory()) out.push(...sayfalar(rel));
    else if (ad.endsWith('.html')) out.push(rel);
  }
  return out;
}

export function sorunlar(icerik, dosyaVar = (oz) => existsSync(path.join(KOK, '_dil', oz + '.js')),
  kayit = (oz) => readFileSync(path.join(KOK, '_dil', oz + '.js'), 'utf8')) {
  const s = [];
  for (const [f, h] of Object.entries(icerik)) {
    const yol = new Set([...h.matchAll(/\/_dil\/([0-9a-f]{10})\.js/g)].map((m) => m[1]));
    const ara = new Set([...h.matchAll(/__rcDil\["([0-9a-f]{10})"\]/g)].map((m) => m[1]));
    for (const x of ara) if (!yol.has(x)) s.push(`${f}: arama ${x} yüklenmiyor (yüklenen ${[...yol].join(',') || 'yok'})`);
    for (const x of yol) {
      if (!dosyaVar(x)) { s.push(`${f}: /_dil/${x}.js yok`); continue; }
      if (ara.size && !ara.has(x)) s.push(`${f}: /_dil/${x}.js yükleniyor ama aranmıyor`);
      if (!kayit(x).startsWith(`(window.__rcDil=window.__rcDil||{})["${x}"]=`)) s.push(`_dil/${x}.js kendini başka adla kaydediyor`);
    }
  }
  return s;
}

const ICERIK = Object.fromEntries(sayfalar().map((f) => [f, readFileSync(path.join(KOK, f), 'utf8')]));

test('yeşil: her sayfada yüklenen sözlük = aranan sözlük, dosya kendi adıyla kayıtlı', () => {
  const n = Object.values(ICERIK).filter((h) => h.includes('/_dil/')).length;
  assert.ok(n > 50, `tembel sözlüklü sayfa ${n}`);
  assert.deepEqual(sorunlar(ICERIK), []);
});

test('kırmızı: yalnız yol değişir, arama eski kalırsa (12 Eki olayı) durur', () => {
  const [f, h] = Object.entries(ICERIK).find(([, x]) => /__rcDil\["[0-9a-f]{10}"\]/.test(x));
  const oz = h.match(/\/_dil\/([0-9a-f]{10})\.js/)[1];
  const bozuk = { [f]: h.split(`/_dil/${oz}.js`).join('/_dil/0123456789.js') };
  const s = sorunlar(bozuk, (x) => x === '0123456789' || x === oz, () => '(window.__rcDil=window.__rcDil||{})["0123456789"]=[{},{}];\n');
  assert.ok(s.some((x) => x.includes(`arama ${oz} yüklenmiyor`)), s.join('\n'));
});

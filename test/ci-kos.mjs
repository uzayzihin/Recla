#!/usr/bin/env node
// CI test koşturucusu. `node test/ci-kos.mjs` (ya da `npm run test:ci`).
// test/*.test.mjs'in hepsini koşar; test/ci-ayrik.json'da gerekçesiyle yazılı dosyalar ayrı kümededir
// ve CI'da koşmaz (ağ · depo dışı disk · tarayıcı · saat). Dış ağ test/ag-kapali.mjs ile kapalıdır.
// Çıkış kodu node --test'in çıkış kodudur: tek kırmızı test → ≠ 0.
//   --ayrik   yalnız ayrık kümeyi koşar (yerelde; ağ kapısı yüklenmez)
//   --liste   koşacak dosyaları basar, koşmaz
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.dirname(TEST);
const hepsi = readdirSync(TEST).filter((f) => f.endsWith('.test.mjs')).sort();
const ayrik = JSON.parse(readFileSync(path.join(TEST, 'ci-ayrik.json'), 'utf8')).dosyalar;

const bilinmeyen = Object.keys(ayrik).filter((f) => !hepsi.includes(f));
if (bilinmeyen.length) {
  console.error(`ci-ayrik.json bayat: ${bilinmeyen.join(', ')} test/ altında yok.`);
  process.exit(2);
}
const gerekcesiz = Object.entries(ayrik).filter(([, v]) => !v.neden || !v.gerekce);
if (gerekcesiz.length) {
  console.error(`ci-ayrik.json: neden/gerekçe boş: ${gerekcesiz.map(([f]) => f).join(', ')}`);
  process.exit(2);
}

const yalnizAyrik = process.argv.includes('--ayrik');
const secilen = hepsi.filter((f) => (f in ayrik) === yalnizAyrik).map((f) => path.join('test', f));
if (process.argv.includes('--liste')) {
  console.log(secilen.join('\n'));
  process.exit(0);
}
if (!secilen.length) {
  console.error('koşacak test dosyası yok');
  process.exit(2);
}

const bayrak = yalnizAyrik ? [] : ['--import', './test/ag-kapali.mjs'];
const ek = process.argv.slice(2).filter((a) => !a.startsWith('--ayrik') && a !== '--liste');
const r = spawnSync(process.execPath, [...bayrak, '--test', ...ek, ...secilen], { cwd: KOK, stdio: 'inherit' });
process.exit(r.status ?? 1);

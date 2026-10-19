// KA22 (12 Eki 2026): tek prototip köke taşındı. Eski kök sayfalar old/<aynı yol>'da (noindex) durur;
// aynı adresi bugün sunan dosya kökteki yeni (magician) sayfadır. Eşleme tek kaynaktan: tools/kur/ka22-tasima.json.
//   eski(rel): eski sayfayı ya da onun üreticisinin çıktısını sınayan test için → 'old/<rel>' (taşınmadıysa rel)
//   yeni(rel): canlı adresin bugünkü dosyasını sınayan test için → kökteki karşılık (taşınmadıysa rel)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/ka22-tasima.json'), 'utf8'));
const ESKI = new Set(H.eski);
// KİKS §EI3: eski /robots alt sayfaları yayınlanmayan arşivde (_arsiv/old/robots/**; tools/kur/ka22_yol.py ARSIV ile aynı)
// §EE2 EK 14: robots.html da (old/robots.html → _arsiv/old/robots.html)
export const eski = (rel) => (ESKI.has(rel) ? (rel.startsWith('robots/') || rel === 'robots.html' ? '_arsiv/old/' : 'old/') + rel : rel);
import { existsSync } from 'node:fs';
export const yeni = (rel) => H.yeni[rel] || (/\.html$/.test(rel) && !rel.endsWith('index.html') && !existsSync(path.join(KOK, rel)) && existsSync(path.join(KOK, rel.slice(0, -5), 'index.html')) ? rel.slice(0, -5) + '/index.html' : rel);
export const TASINAN = [...ESKI];
// testlerde yerel 'eski'/'yeni' adları çok: çağrılar bu adlarla yapılır
export const k22Eski = eski;
export const k22Yeni = yeni;
// yeni (magician) sayfalarda EN/TR sözlüğü sayfanın içinde değil, bağladığı tembel dosyada: /_dil/<özet>.js
export const k22Dil = (ham) => [...new Set([...ham.matchAll(/\/_dil\/([0-9a-f]{10})\.js/g)].map((m) => m[1]))]
  .map((oz) => { try { return readFileSync(path.join(KOK, '_dil', `${oz}.js`), 'utf8'); } catch { return ''; } }).join('\n');

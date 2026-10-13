// TEK TAM · yerel durağan sunucu: bir ağacı vercel.json kurallarıyla sunar (redirects → dosya sistemi + cleanUrls → rewrites).
// Eksiltme kapısı (tek_tam_kapi.mjs) canlı + PR ağacını (önizlemeleri Vercel girişi ister) ve tek-son ağacını yerelde karşılaştırsın diye.
// node tools/kur/tek_tam_sunucu.mjs <kök> <port>   · /api/* sunucu işlevleri yok (501), dış veri istekleri tarayıcıda olduğu gibi gider.
import { createServer } from 'node:http';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const [kok, port] = [process.argv[2], Number(process.argv[3] || 5601)];
const v = JSON.parse(readFileSync(join(kok, 'vercel.json'), 'utf8'));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };

// vercel kaynak deseni → RegExp (:ad · :ad* · :ad(regex) · (regex))
function desen(src) {
  const adlar = [];
  let r = src.replace(/[.+?^${}|[\]\\]/g, (c) => (c === '(' || c === ')' ? c : '\\' + c));
  r = r.replace(/:([A-Za-z_]\w*)(\([^)]*\))?(\*)?/g, (_, ad, rx, yildiz) => {
    adlar.push(ad);
    if (rx) return rx.replace(/\\/g, '\\');
    return yildiz ? '(.*)' : '([^/]+)';
  });
  return { re: new RegExp('^' + r + '$'), adlar };
}
const kural = (liste) => (liste || []).map((x) => ({ ...x, ...desen(x.source) }));
const YON = kural(v.redirects), YAZ = kural(v.rewrites);
const doldur = (hedef, m, adlar) => adlar.reduce((h, ad, i) => h.replace(new RegExp(':' + ad + '\\*?', 'g'), m[i + 1] || ''), hedef);

function dosya(yol) {
  const p = normalize(join(kok, decodeURIComponent(yol)));
  if (!p.startsWith(normalize(kok))) return null;
  for (const a of [p, p + '.html', join(p, 'index.html')]) {
    try { if (statSync(a).isFile()) return a; } catch {}
  }
  return null;
}

createServer((q, s) => {
  const u = new URL(q.url, 'http://x');
  let yol = u.pathname.replace(/\/+$/, '') || '/';
  for (const k of YON) {
    const m = yol.match(k.re);
    if (m) { s.writeHead(k.permanent ? 308 : 307, { Location: doldur(k.destination, m, k.adlar) + u.search }); return s.end(); }
  }
  if (yol.startsWith('/api/')) { s.writeHead(501); return s.end('api yok (yerel)'); }
  let f = yol === '/' ? dosya('/index.html') : dosya(yol);
  if (!f) {
    for (const k of YAZ) {
      const m = yol.match(k.re);
      if (!m) continue;
      const h = doldur(k.destination, m, k.adlar);
      if (/^https?:/.test(h)) { s.writeHead(502); return s.end('dış yeniden yazma (yerel yok): ' + h); }
      f = dosya(h.split('?')[0]);
      if (f) break;
    }
  }
  if (!f) { const n = dosya('/404.html'); s.writeHead(404, { 'Content-Type': TUR['.html'] }); return s.end(n ? readFileSync(n) : 'yok'); }
  s.writeHead(200, { 'Content-Type': TUR[extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  s.end(readFileSync(f));
}).listen(port, '127.0.0.1', () => console.log(`sunucu ${kok} → http://127.0.0.1:${port}`));

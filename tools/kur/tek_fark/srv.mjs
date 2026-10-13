// Tek prototip fark listesi (şef 2 Eki) A kapılarının ortak sunucusu: yerel statik sunucu + playwright. TEK_KOK=<başka ağaç> kırmızı örnek,
//   TEK_EK=<klasör> o klasördeki dosyalar ağacın üstüne (gerçek hareket.json gibi). Kapılar: f1 (F1) · f4 (F4) · f5 (F5) · fa (F10 F12 F13 F14).
//   node tools/kur/tek_fark/f5.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
export const { chromium } = require('playwright');
export const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
export async function sunucu() {
  const srv = http.createServer((q, s) => { let y = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (y === '/app') y = '/app/index.html'; let f = join(K, y); const EK = process.env.TEK_EK; if (EK && existsSync(join(EK, y)) && !statSync(join(EK, y)).isDirectory()) f = join(EK, y);
    if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html'); else if (existsSync(f + '.html')) f = f + '.html';
    if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { srv, U: (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '') };
}

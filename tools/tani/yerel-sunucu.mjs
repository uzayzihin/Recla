#!/usr/bin/env node
// Yerel sınama sunucusu: siteyi statik sunar, /api/tani'yi Vercel işleyicisiyle çalıştırır. Canlıya gitmez.
// Kullanım: node tools/tani/yerel-sunucu.mjs [kapı]
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const tani = require(path.join(KOK, 'api/tani.js'));
const TUR = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const kapi = +(process.argv[2] || 8793);
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/tani') {
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
    return tani(req, res);
  }
  let yol = path.join(KOK, decodeURIComponent(u.pathname));
  if (!yol.startsWith(KOK)) { res.statusCode = 403; return res.end(); }
  try {
    let s = await stat(yol).catch(() => null);
    if (s && s.isDirectory()) { yol = path.join(yol, 'index.html'); s = await stat(yol).catch(() => null); }
    if (!s) { yol += '.html'; s = await stat(yol).catch(() => null); }
    if (!s) { res.statusCode = 404; return res.end('yok'); }
    res.setHeader('content-type', TUR[path.extname(yol)] || 'application/octet-stream');
    res.end(await readFile(yol));
  } catch { res.statusCode = 500; res.end(); }
}).listen(kapi, '127.0.0.1', () => console.log(`http://127.0.0.1:${kapi}`));

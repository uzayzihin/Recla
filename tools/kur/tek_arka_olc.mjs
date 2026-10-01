// TEK UYUM (2 Eki · S5 "direkt sitenin arka planina ucarak otursunlar sitede yasasinlar" · S1 · kural 12) · arka plan robotları ölçümü · YALNIZ PROTOTİP
// Her sayfa × 375/1280 × açık/koyu: (1) #rc-arka var · sabit · z-index -1 · tıklama almaz (2) oturan robotların (etiket dahil) altında yazı/düğme/görsel 0
// (4 px ızgara, elementFromPoint) (3) oturduktan sonra 1,5 sn'de kare çizimi 0 (sonsuz animasyon yok) (4) kural 12, üç fikstür (hareket.json route):
// yok → hepsi sönük · 3 sa eski → hepsi sönük · "akis" için şimdi → yalnız akis canlı. Çıkış 1: herhangi biri tutmazsa.
// node tools/kur/tek_arka_olc.mjs [çıktı.json] · TEK_URL (önizleme) ya da yerel ağaç (TEK_KOK)
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let y = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (y === '/app') y = '/app/index.html'; let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html'); else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const KUME = ['organizasyon', 'site', 'satis', 'kurulum', 'musteri-bulma', 'birlestirme', 'yayin', 'akis'];
const sayac = { robot: Object.fromEntries(KUME.map((k, i) => [k, [97, 87, 0, 16, 0, 43, 15, 118][i]])) };
const iso = ms => new Date(Date.now() - ms).toISOString().replace(/\.\d+Z$/, '+00:00');
const FIKSTUR = { yok: null, eski: { son: [{ robot: 'akis', zaman: iso(3 * 3600e3), sonuc: 'basarili', tr: 'x', en: 'x' }], sayac }, taze: { son: [{ robot: 'akis', zaman: iso(60e3), sonuc: 'basarili', tr: 'x', en: 'x' }, { robot: 'site', zaman: iso(3 * 3600e3), sonuc: 'basarili', tr: 'x', en: 'x' }], sayac } };
// 1280'de robot + etiketin sığacağı 92×70 px boş alanı olmayan sayfa (gerekçe ölçüldü, 2 Eki): 0 robot kabul
const BOS_YOK = { '/yatirimci': 'içerik sütunu ~1160 px, kenar 60 px; sabit alt çubuk ve bant ekranın geri kalanını kaplıyor' };
const b = await chromium.launch(); const sonuc = []; let kotu = 0;
async function ac(yol, w, t, fx) {
  const p = await b.newPage({ viewport: { width: w, height: 812 }, colorScheme: t }); const h = []; p.on('pageerror', e => h.push(e.message));
  await p.route('**/robots/hareket.json', r => FIKSTUR[fx] ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIKSTUR[fx]) }) : r.fulfill({ status: 404, body: '' }));
  await p.addInitScript(() => { let n = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { n++; return o(f); }; window.__raf = () => n; });
  await p.goto(U + yol); await p.waitForTimeout(4200); return { p, h };
}
const OLC = () => {
  const cv = document.getElementById('rc-arka'); if (!cv) return { var: false, oturan: 0, carpisma: [], canli: [] };
  const cs = getComputedStyle(cv), a = window.__rcArka ? window.__rcArka() : null;
  const DOLU = /^(IMG|SVG|PATH|BUTTON|A|INPUT|TEXTAREA|SELECT|VIDEO|CANVAS|IFRAME)$/i;
  let carpisma = [];
  for (const r of (a && a.yer || []).filter(Boolean)) for (let y = r.y; y <= r.y + r.h; y += 4) for (let x = r.x; x <= r.x + r.w; x += 4) {
    const e = document.elementFromPoint(x, y); if (!e || e === document.body || e === document.documentElement) continue;
    const yazi = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (yazi || DOLU.test(e.tagName)) { carpisma.push(`${r.k}@${x},${y}:${e.tagName}`); if (carpisma.length > 5) break; } }
  return { var: true, sabit: cs.position === 'fixed', z: cs.zIndex, tik: cs.pointerEvents, ucti: a && a.ucti, oturan: (a && a.yer || []).filter(Boolean).length, canli: (a && a.yer || []).filter(x => x && x.canli).map(x => x.k), carpisma };
};
for (const yol of ['/', '/beyin', '/robots', '/yatirimci', '/app', '/cevaplar']) for (const w of [375, 1280]) for (const t of ['light', 'dark']) {
  const { p, h } = await ac(yol, w, t, 'eski'); const r = await p.evaluate(OLC);
  const r0 = await p.evaluate(() => window.__raf()); await p.waitForTimeout(1500); const bos = (await p.evaluate(() => window.__raf())) - r0;
  const ok = r.var && r.sabit && r.z === '-1' && r.tik === 'none' && r.ucti && !r.carpisma.length && bos === 0 && !r.canli.length && !h.length && (w < 640 || r.oturan >= 1 || BOS_YOK[yol]);
  if (!ok) kotu++; sonuc.push({ yol, w, t, ...r, bosKare: bos, hata: h, ok }); console.log(ok ? '✓' : '✗', yol, w, t, `oturan ${r.oturan} · çarpışma ${r.carpisma.length} · boşta kare ${bos}`, h[0] || '');
  await p.close(); }
for (const fx of ['yok', 'eski', 'taze']) { const { p } = await ac('/', 1280, 'light', fx); const r = await p.evaluate(OLC);
  const ok2 = fx === 'taze' ? (r.canli.length === 1 && r.canli[0] === 'akis') : r.canli.length === 0; if (!ok2) kotu++; sonuc.push({ fikstur: fx, canli: r.canli, ok: ok2 });
  console.log(ok2 ? '✓' : '✗', 'kural 12 ·', fx, '→ canlı:', r.canli.join(',') || '0'); await p.close(); }
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(sonuc, null, 1));
console.log(`arka: ${sonuc.length - kotu}/${sonuc.length}`); await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

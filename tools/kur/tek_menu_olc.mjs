// S15-2 (liste35 · SONUC S15 · dogrula:gezinme:3[4]) · açık menüde ilk iki öğe. Söz (28 Eyl 05:49, söz tablosu #15, birebir):
//   "acilan menunun en ustunde  recla.app/app girisi olsun, altinda GEO Robot olsun".
// Kusur: çekmece başındaki arama yuvarlağı ("Sayfa ara", pb2_site.src.js) DOM'da bağlantılardan önceydi → odak/okuma sırasında 1. öğe.
// Ölçüt: menüsü olan her sayfa (basılı .html'de id="menu-panel"; /app ve /pb hariç) × 375/1280 × açık/koyu: menü açılınca DOM sırasına göre ilk görünür
//   (≥ 2×2 px, visibility) etkileşimli öğe "Giriş recla.app/app", ikincisi "GEO robotu"; "Sayfa ara" ikisinden sonra ya da panel dışında. Arama yuvarlağının yeri
//   değişmez (panelin üstünden 18 px, sağından 14 px) ve basınca Gezin haritası açılır. Bir hâl tutmazsa ya da menü açılamazsa çıkış 1.
// node tools/kur/tek_menu_olc.mjs [çıktı.json] · önizleme: TEK_URL · başka ağaç: TEK_KOK · PARALEL=4
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html');
  else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const sayfa = []; const gez = d => { for (const a of readdirSync(join(K, d), { withFileTypes: true })) { const r = join(d, a.name);
  if (a.isDirectory()) { if (!/^(\.git|node_modules|tools|\.claude|test|supabase)$/.test(a.name)) gez(r); continue; }
  if (!r.endsWith('.html')) continue; const s = readFileSync(join(K, r), 'utf8'); if (!s.includes('id="menu-panel"')) continue;
  const y = '/' + r.replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, ''); if (/^\/(app|pb)(\/|$)/.test(y)) continue; sayfa.push(y === '/' ? '/' : y.replace(/\/$/, '')); } };
gez('.'); sayfa.sort();
const b = await chromium.launch();
const isler = []; for (const y of sayfa) for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) isler.push({ y, w, tema });
const satir = []; let kotu = 0;
async function kos({ y, w, tema }) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema === 'koyu' ? 'dark' : 'light' }); const p = await c.newPage(); const r = { y, w, tema };
  try {
    await p.goto(`${U}${y}?tema=${tema}`, { waitUntil: 'load', timeout: 30000 }); await p.waitForTimeout(900);
    await p.locator('[data-menu]').first().click({ timeout: 8000 }); await p.waitForTimeout(600);
    Object.assign(r, await p.evaluate(() => { const pn = document.getElementById('menu-panel'); const pr = pn.getBoundingClientRect();
      const el = [...pn.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(e => { const q = e.getBoundingClientRect(); return q.width >= 2 && q.height >= 2 && getComputedStyle(e).visibility !== 'hidden'; });
      const ad = e => (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim();
      const ara = pn.querySelector('.pb2-ara'), ar = ara && ara.getBoundingClientRect();
      return { sira: el.slice(0, 3).map(ad), araSira: ara ? el.indexOf(ara) : null, araYer: ar ? [+(ar.top - pr.top).toFixed(2), +(pr.right - ar.right).toFixed(2)] : null }; }));
    if (r.araYer) { await p.locator('#menu-panel .pb2-ara').click({ timeout: 6000 }); await p.waitForTimeout(500); r.gezin = await p.evaluate(() => { const g = document.querySelector('[data-rc-gezin]'); return g ? g.getAttribute('aria-expanded') : 'yok'; }); }
    const giris = /^(Giriş|Sign in) ?recla\.app\/app$/.test(r.sira[0] || ''), geo = ['GEO robotu', 'The GEO robot'].includes(r.sira[1]);  // İngilizce sayfalar (cevap/*) aynı menü, EN adlarıyla
    r.gecti = giris && geo && (r.araSira == null || r.araSira > 1) && (!r.araYer || (Math.abs(r.araYer[0] - 18) < 0.6 && Math.abs(r.araYer[1] - 14) < 0.6 && r.gezin === 'true'));
  } catch (e) { r.kor = String(e.message || e).split('\n')[0].slice(0, 160); r.gecti = false; }
  await c.close(); return r;
}
const PAR = +(process.env.PARALEL || 4); let i = 0;
await Promise.all(Array.from({ length: PAR }, async () => { while (i < isler.length) { const r = await kos(isler[i++]); satir.push(r); if (!r.gecti) { kotu++; console.log(`✗ ${r.w} ${r.tema} ${r.y} ${r.kor ? 'KÖR ' + r.kor : JSON.stringify({ sira: r.sira, araSira: r.araSira, araYer: r.araYer, gezin: r.gezin })}`); } } }));
console.log(`\nS15-2 · ${sayfa.length} sayfa × 375/1280 × açık/koyu = ${satir.length} hâl · tutan ${satir.length - kotu} · tutmayan ${kotu} · ${U}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ adres: U, sayfa, satir }, null, 1));
await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

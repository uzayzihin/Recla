// S11-1 (liste35 · SONUC S11 · dogrula:renk-palet:3[1] · kural 6 "tek tıkla") · şeridin #FF0033 anahtarı (.rc-ff): 1. dokunuş P4, 2. dokunuş ÖNCEKİ palet.
// Kusur (ölçüldü, 1 Eki şef ve 29 Eyl D3): 2. dokunuş hep PPB'ye düşüyordu. Sebep: ?palet= gelince baş betiği rc-proto'yu {v,palet,tema,baslik} ile
//   yeniden yazıp şeridin "onceki" alanını siliyordu (tools/kur/kur_birlesik.py anahtar()). Onarım: kayıt birleştirerek yazılır.
// Ölçüt: Playwright, gerçek dokunuş · 375×812 ve 1280×812 × açık/koyu × dört yol: / P0→P4→P0 · /app P2→P4→P2 · /robots P3→P4→P3 · / PPB→P4→PPB
//   (+ /app PPB→P4→PPB). Her adımda <html data-pp> ve düğmenin aria-pressed'i; dokunmadan önce düğme pencerede ve merkezde en üstte mi (elementFromPoint).
//   Son adımda rc-proto'daki önceki alanlar (baslik) korunmuş mu. Bir yol tutmazsa ya da düğme bulunamazsa (kör) çıkış 1.
// Kırmızı örnek: TEK_KOK=<onarımsız ağaç> ile koşunca 2. dokunuşta "ppb" bulup DURMALI.
// node tools/kur/tek_ff_olc.mjs [çıktı.json] · önizleme: TEK_URL=https://recla-git-prototip-tek-uzayzihin.vercel.app · başka ağaç: TEK_KOK=<kök>
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html');
  else if (existsSync(f + '.html')) f = f + '.html';  // /robots → robots.html (robots/ klasörü de var; Vercel cleanUrls gibi)
  if (!existsSync(f)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const YOL = [['/', 'p0'], ['/app', 'p2'], ['/robots', 'p3'], ['/', 'ppb'], ['/app', 'ppb']];
const b = await chromium.launch();
const durum = p => p.evaluate(() => { const ff = document.querySelector('#rc-serit .rc-ff'); let L = null; try { L = JSON.parse(localStorage.getItem('rc-proto') || 'null'); } catch (e) {}
  return { pp: document.documentElement.getAttribute('data-pp'), basildi: ff ? ff.getAttribute('aria-pressed') : null, kayit: L }; });
const dokun = async p => {
  const ff = p.locator('#rc-serit .rc-ff'); await ff.scrollIntoViewIfNeeded({ timeout: 6000 });
  const ust = await ff.evaluate(e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.bottom <= 0 || r.top >= innerHeight) return 'pencere dışı'; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return u && (u === e || e.contains(u)) ? 'üstte' : 'örtülü: ' + (u ? u.tagName + '.' + u.className : 'yok'); });
  if (ust !== 'üstte') throw new Error('düğme ' + ust);
  await Promise.all([p.waitForEvent('load', { timeout: 15000 }), ff.click({ timeout: 6000 })]); await p.waitForTimeout(900);
};
const satir = []; let kotu = 0;
for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) for (const [yol, ilk] of YOL) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema === 'koyu' ? 'dark' : 'light' }); const p = await c.newPage();
  const r = { w, tema, yol, ilk, adim: [] };
  try {
    await p.goto(`${U}${yol}?palet=${ilk}&tema=${tema}`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
    r.adim.push(await durum(p)); await dokun(p); r.adim.push(await durum(p)); await dokun(p); r.adim.push(await durum(p));
    const [a0, a1, a2] = r.adim;
    r.gecti = a0.pp === ilk && a0.basildi === 'false' && a1.pp === 'p4' && a1.basildi === 'true' && a2.pp === ilk && a2.basildi === 'false' && !!a2.kayit && a2.kayit.palet === ilk && a2.kayit.baslik === 'claude';
  } catch (e) { r.kor = String(e.message || e).split('\n')[0].slice(0, 160); r.gecti = false; }
  await c.close(); satir.push(r); if (!r.gecti) kotu++;
  console.log(`${w} ${tema.padEnd(4)} ${(yol + ' ' + ilk).padEnd(12)} ${r.gecti ? '✓' : '✗'} ${r.kor ? 'KÖR ' + r.kor : r.adim.map(x => x.pp + (x.basildi === 'true' ? '●' : '○')).join(' → ')}`);
}
console.log(`\nS11-1 · ${satir.length} yol × hâl · geçen ${satir.length - kotu} · tutmayan ${kotu} · ${U}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ adres: U, satir }, null, 1));
await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

// S16-3 (liste35 · SONUC S16 · dogrula:renk-palet:3[3] · kural 7) · PPB açık temada vurgunun iki hâli. Varsayılan türetilmiş koyu ton [TÜRETİLDİ]
//   (#1F9D45 işaret · #1F7A3A vurgu metni, AA geçer); ikinci hâl beyin.js renkleri (#34C759 · #1FA84A), şerit Aa › PPB vurgusu ya da ?ppv=beyin.
// Ölçüt: PPB · 375/1280 · /, /robots, /hakkimizda · açık: varsayılan jetonlar türetilmiş, Aa panelinde "[TÜRETİLDİ]" künyeli seçenek seçili; ikinci seçeneğe
//   dokununca jetonlar beyin.js, yeniden yüklemede kalır, ?ppv=tur geri alır · koyu: iki hâlde de #34C759 (koyu tema değişmez) · AA tablosunda ikinci hâlin 4 satırı.
// node tools/kur/tek_ppv_olc.mjs [çıktı.json] · önizleme: TEK_URL · başka ağaç: TEK_KOK
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { const y = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html'); else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const jeton = p => p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return ['--vurgu', '--pp-isaret', '--vurgu-metin'].map(k => cs.getPropertyValue(k).trim().toUpperCase()).join(' '); });
const TUR_J = '#1F9D45 #1F9D45 #1F7A3A', BEYIN_J = '#34C759 #34C759 #1FA84A', KOYU_J = '#34C759 #34C759 #34C759';
const b = await chromium.launch(); const satir = []; let kotu = 0;
for (const y of ['/', '/robots', '/hakkimizda']) for (const w of [375, 1280]) {
  const r = { y, w }; const hata = [];
  try {
    const c = await b.newContext({ viewport: { width: w, height: 812 } }); const p = await c.newPage(); p.on('pageerror', e => hata.push(String(e).slice(0, 120)));
    await p.goto(`${U}${y}?palet=ppb&tema=acik`); await p.waitForTimeout(1200); r.varsayilan = await jeton(p);
    await p.locator('#rc-serit .rc-aa').click(); await p.waitForTimeout(400);
    r.panel = await p.evaluate(() => [...document.querySelectorAll('#rc-gorunum [data-ppv]')].map(b => b.getAttribute('data-ppv') + ':' + b.getAttribute('aria-checked') + ':' + /\[TÜRETİLDİ\]/.test(b.innerText)).join(' '));
    await p.locator('#rc-gorunum [data-ppv="beyin"]').click(); await p.waitForTimeout(300); r.beyin = await jeton(p);
    await p.reload(); await p.waitForTimeout(1200); r.kalici = await jeton(p);
    await p.goto(`${U}${y}?palet=ppb&tema=acik&ppv=tur`); await p.waitForTimeout(1200); r.geri = await jeton(p);
    await p.goto(`${U}${y}?palet=ppb&tema=koyu&ppv=beyin`); await p.waitForTimeout(1200); r.koyuBeyin = await jeton(p);
    await p.goto(`${U}${y}?palet=ppb&tema=koyu&ppv=tur`); await p.waitForTimeout(1200); r.koyuTur = await jeton(p);
    await c.close();
    r.gecti = !hata.length && r.varsayilan === TUR_J && r.panel === 'tur:true:true beyin:false:false' && r.beyin === BEYIN_J && r.kalici === BEYIN_J && r.geri === TUR_J && r.koyuBeyin === KOYU_J && r.koyuTur === KOYU_J;
    if (hata.length) r.kor = 'sayfa hatası: ' + hata[0];
  } catch (e) { r.kor = String(e.message || e).split('\n')[0].slice(0, 140); r.gecti = false; }
  satir.push(r); if (!r.gecti) kotu++;
  console.log(`${r.gecti ? '✓' : '✗'} ${y.padEnd(12)} ${w} ${r.kor ? 'KÖR ' + r.kor : `açık: ${r.varsayilan} → ${r.beyin} · kalıcı ${r.kalici === BEYIN_J} · geri ${r.geri === TUR_J} · koyu ${r.koyuBeyin === KOYU_J && r.koyuTur === KOYU_J} · panel ${r.panel}`}`);
}
const aa = JSON.parse(readFileSync(join(K, 'palet/paletler.json'), 'utf8')).aa.filter(x => /ikinci hâl \(beyin\.js\)/.test(x.cift));
console.log(`AA tablosu ikinci hâl satırı ${aa.length}: ` + aa.map(x => `${x.cift.split(' · ')[1]} ${x.oran}${x.gecti ? '' : ' (gerekçeli)'}`).join(' · '));
const aaTamam = aa.length === 4; if (!aaTamam) kotu++;
console.log(`\nS16-3 · 3 sayfa × 375/1280 = ${satir.length} · tutan ${satir.filter(x => x.gecti).length} · tutmayan ${satir.filter(x => !x.gecti).length} · AA satırı ${aaTamam ? 'tamam' : 'EKSİK'} · ${U}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ adres: U, satir, aa }, null, 1));
await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

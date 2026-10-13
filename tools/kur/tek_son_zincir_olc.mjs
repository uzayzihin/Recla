// TEK SON · /zincir sayfaları: menü var mı (görünür menü düğmesi + açınca /app ve /zincir bağlantısı) · zemin rengi (pcssoft/marka #FFFFFF).
// TEK_URL=… node tools/kur/tek_son_zincir_olc.mjs <kanıt klasörü>
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const B = process.env.TEK_URL.replace(/\/$/, ''), OUT = process.argv[2]; mkdirSync(join(OUT, 'zincir'), { recursive: true });
const S = ['/zincir', '/zincir/pcssoft', '/zincir/pcssoft/marka', '/zincir/cryptohighway', '/zincir/cryptohighway/marka', '/zincir/cryptohighway/mentor', '/zincir/uzayzihin', '/zincir/uzayzihin/hikaye', '/zincir/uzayzihin/marka'];
const b = await chromium.launch(); const sonuc = [];
for (const w of [375, 1280]) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: 'light' });
  for (const y of S) {
    const p = await c.newPage(); const r = { yol: y, w };
    try {
      const g = await p.goto(B + y, { waitUntil: 'load' }); r.http = g.status(); await p.waitForTimeout(900);
      r.zemin = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const d = p.locator('button[aria-label*="enü"]:visible, button[aria-label*="enu"]:visible, button[aria-controls]:visible').first();
      r.menuDugme = await d.count();
      if (r.menuDugme) { await d.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(600); }
      r.baglanti = await p.evaluate(() => [...document.querySelectorAll('a[href]')].filter(a => { const s = getComputedStyle(a), q = a.getBoundingClientRect(); return s.visibility !== 'hidden' && q.width > 0 && q.height > 0; }).map(a => a.getAttribute('href')));
      r.menuApp = r.baglanti.some(h => /^\/app\/?$/.test(h)); r.menuZincir = r.baglanti.some(h => /^\/zincir\/?$/.test(h)); r.menuAna = r.baglanti.includes('/');
      r.baglanti = r.baglanti.length;
      if (w === 375) await p.screenshot({ path: join(OUT, 'zincir', y.slice(1).replace(/\//g, '_') + '-375-menu.png') });
    } catch (e) { r.hata = String(e).slice(0, 100); }
    sonuc.push(r); await p.close();
  }
  await c.close();
}
writeFileSync(join(OUT, 'zincir-olc.json'), JSON.stringify(sonuc, null, 1));
for (const r of sonuc) console.log(`${r.yol} ${r.w} · ${r.http} · zemin ${r.zemin} · menü düğmesi ${r.menuDugme} · açınca /app ${r.menuApp} /zincir ${r.menuZincir} / ${r.menuAna} · görünür bağlantı ${r.baglanti}${r.hata ? ' · ' + r.hata : ''}`);
await b.close();

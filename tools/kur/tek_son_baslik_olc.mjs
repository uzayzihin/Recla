// TEK SON · /app alt ekranlarında ortada başlık (375): /app/* sayfaları + /app çekmecesinden açılan her ekran.
// Ölçüt: üst çubukta (y < 72 px) görünür, metinli, yatay merkezi ekran ortasına ±12 px olan öğe var mı;
// üst çubuğu olmayan giriş ekranında ilk h1 (ilk 260 px, text-align center, merkez ±12 px).
// TEK_URL=https://…vercel.app node tools/kur/tek_son_baslik_olc.mjs <kanıt klasörü>
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const B = (process.env.TEK_URL || '').replace(/\/$/, ''); const OUT = process.argv[2]; mkdirSync(join(OUT, 'baslik'), { recursive: true });
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true }); const p = await c.newPage();
const olc = () => p.evaluate(() => { const W = innerWidth / 2, o = [];
  for (const e of document.querySelectorAll('body *')) { if (e.children.length > 2) continue; const t = (e.innerText || '').trim(); if (!t || t.length > 40) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.top < 0 || r.bottom > 72 || r.width === 0 || s.visibility === 'hidden' || +s.opacity === 0) continue;
    o.push({ t: t.replace(/\s+/g, ' '), m: Math.round(r.left + r.width / 2 - W), w: Math.round(r.width) }); }
  const orta = o.filter(x => Math.abs(x.m) <= 12 && x.w < innerWidth * 0.8);
  // üst çubuğu olmayan giriş ekranı (iPhone giriş düzeni): ilk h1 ilk 260 px'te ve ortadaysa sayılır, 'giriş:' önekiyle
  const h = document.querySelector('h1'); if (!orta.length && h) { const r = h.getBoundingClientRect(), m = Math.round(r.left + r.width / 2 - W);
    if (r.top >= 0 && r.top < 260 && Math.abs(m) <= 12 && getComputedStyle(h).textAlign === 'center') orta.push({ t: 'giriş: ' + h.innerText.trim(), m, w: Math.round(r.width) }); }
  return { orta: orta.map(x => x.t).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3), ust: o.slice(0, 6).map(x => `${x.t}@${x.m}`) }; });
const sonuc = [];
for (const y of ['/app', '/app/moduller', '/app/hesaplar', '/app/mentor', '/app/runkeyboard']) {
  await p.goto(B + y, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const r = await olc(); sonuc.push({ ekran: y, ...r }); await p.screenshot({ path: join(OUT, 'baslik', (y.slice(1).replace(/\//g, '_')) + '.png') });
}
// çekmece: /app'te sol üst düğme → her öğe → açılan ekranın üst çubuğu
await p.goto(B + '/app', { waitUntil: 'load' }); await p.waitForTimeout(1500);
const ac = async () => { await p.locator('button.nav-dugme[aria-label="Menüyü aç"]:visible').first().click({ force: true }); await p.waitForTimeout(700); };
await ac();
const SEC = '.cm:not(.gecmis):not(.cm-marka), .cm-bas, .cip';
const ogeler = await p.evaluate(S => [...document.querySelectorAll(S)].filter(e => e.getBoundingClientRect().width > 0 && e.closest('[class*="cekmece"],aside,nav,.cm-liste,.menu') !== null || e.classList.contains('cm') || e.classList.contains('cm-bas')).map(e => (e.innerText || '').trim().split('\n')[0]).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 16), SEC);
console.log('çekmece:', ogeler.join(' · '));
for (const ad of ogeler) {
  try {
    await p.goto(B + '/app', { waitUntil: 'load' }); await p.waitForTimeout(1200); await ac();
    await p.locator(SEC).filter({ hasText: ad }).first().click({ timeout: 4000, force: true }); await p.waitForTimeout(1000);
    const r = await olc(); sonuc.push({ ekran: '/app › ' + ad, adres: p.url().replace(B, ''), ...r });
    await p.screenshot({ path: join(OUT, 'baslik', 'app-' + ad.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]+/g, '-').slice(0, 30) + '.png') });
  } catch (e) { sonuc.push({ ekran: '/app › ' + ad, hata: String(e).slice(0, 100) }); }
}
writeFileSync(join(OUT, 'baslik-olc.json'), JSON.stringify(sonuc, null, 1));
for (const r of sonuc) console.log(r.ekran, '|', r.hata || (r.orta.length ? 'ORTA: ' + r.orta.join(' / ') : 'ORTA YOK · üst: ' + r.ust.join(', ')));
await b.close();

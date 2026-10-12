// TEK SON · S1-S16 birleşik uç ölçümü (/ · /app · /yatirimci · /karsilastirma; 375 + 1280) + bütün iç bağlantıların kırık taraması.
// TEK_URL=https://…vercel.app node tools/kur/tek_son_s_olc.mjs <kanıt klasörü> [sayfa listesi olcum.json]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const B = (process.env.TEK_URL || '').replace(/\/$/, ''); if (!B) process.exit(2);
const OUT = process.argv[2] || '.';
const liste = JSON.parse(readFileSync(process.argv[3] || join(OUT, 'olcum.json'), 'utf8')).sayfa.filter(r => r.http === 200).map(r => r.yol);
const b = await chromium.launch(); const c0 = await b.newContext(); const req = c0.request;
const s = { taban: B, uc: {}, baglanti: {} };

// 1 · bağlantılar: her sayfanın HTML'indeki aynı kökenli href'ler; /app ve / bağlantısı var mı; hedefler 200 mü
const hedef = new Map();
for (const y of liste) {
  const h = await (await req.get(B + y)).text();
  const hr = [...h.matchAll(/href="(\/[^"#?]*)/g)].map(m => m[1]).filter(x => !x.startsWith('//') && !/\.(css|js|png|svg|ico|webmanifest|json|xml|txt|webp)$/.test(x));
  s.baglanti[y] = { toplam: hr.length, app: hr.some(x => /^\/app\/?$/.test(x)), ana: hr.includes('/'), yatirimci: hr.some(x => x.startsWith('/yatirimci')) };
  for (const x of hr) if (!hedef.has(x)) hedef.set(x, y);
}
s.kirik = [];
for (const [x, kaynak] of hedef) { const r = await req.get(B + x, { maxRedirects: 5 }).catch(() => null); if (!r || r.status() >= 400) s.kirik.push({ yol: x, kod: r ? r.status() : 0, kaynak }); }
s.hedefSayisi = hedef.size;

// 2 · uç ölçümleri
for (const w of [375, 1280]) for (const y of ['/', '/app', '/yatirimci', '/karsilastirma']) {
  const c = await b.newContext({ viewport: { width: w, height: w === 375 ? 812 : 800 }, colorScheme: 'light' });
  const p = await c.newPage(); await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(1500);
  s.uc[`${y} ${w}`] = await p.evaluate(() => {
    const cs = e => getComputedStyle(e), t = document.body.innerText;
    const sonsuz = document.getAnimations().filter(a => { const e = a.effect && a.effect.target; if (!e || !e.getBoundingClientRect) return false;
      const r = e.getBoundingClientRect(); return a.effect.getTiming().iterations === Infinity && r.top < innerHeight && r.bottom > 0 && r.width > 0; }).length;
    const gorunur = e => { const s = cs(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
    const ad = ['Recla', 'Sistemler', 'Robot', 'İşler', 'Onay', 'Aktif İşler', 'Strategic Marketing', 'AI Automation', 'Business Mastery', 'Profit Systems', 'Kaynak İzi', 'CryptoHighway', 'Recla Beyni', 'GEO Robot'];
    const html = document.documentElement.outerHTML;
    return {
      zemin: cs(document.body).backgroundColor, yazi: cs(document.body).fontFamily.slice(0, 80), boy: cs(document.body).fontSize,
      vurgu: cs(document.documentElement).getPropertyValue('--vurgu').trim(), sonsuzIlkEkran: sonsuz,
      adMetin: Object.fromEntries(ad.map(a => [a, t.includes(a)])), adKaynak: Object.fromEntries(ad.map(a => [a, html.includes(a)])),
      beyin: document.querySelectorAll('[class*="bb-"],[id*="beyin"],[class*="beyin"]').length,
      ucgen: document.querySelectorAll('header svg polygon, nav svg polygon, header svg path, .logo svg, [class*="logo"] svg').length,
      pilRobot: /pil|robot-simge|rc-robot|robot-svg/i.test(html), menuDugmeMetin: [...document.querySelectorAll('button[aria-label*="enü"],button[aria-label*="enu"],button[aria-controls]')].filter(gorunur).map(x => x.innerText.trim()).slice(0, 3),
      enTr: /\bTR\b/.test(html) && /\bEN\b/.test(html), sohbet: [...document.querySelectorAll('[class*="sohbet"],[id*="sohbet"],[aria-label*="ohbet"]')].filter(gorunur).map(x => Math.round(x.getBoundingClientRect().width)).slice(0, 3),
      karsilastirmaGorsel: [...document.images].filter(i => /eski|mevcut|yeni|guncel/.test(i.src)).length,
      seciciPalet: document.querySelectorAll('[data-palet-sec],select[name=palet],#rc-serit').length
    };
  });
  await p.screenshot({ path: join(OUT, 'ekran', `S-${y === '/' ? 'ana' : y.slice(1)}-${w}.png`) });
  await c.close();
}
writeFileSync(join(OUT, 's-olcum.json'), JSON.stringify(s, null, 1));
await b.close(); console.error('kirik', s.kirik.length, 'hedef', s.hedefSayisi);

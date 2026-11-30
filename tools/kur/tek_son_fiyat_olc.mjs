// TEK SON · B56 fiyat dili ölçümü (şef [87765c] 3 Eki): (a) eski "aylık/ayda 5.000 $" dili yalnız /zincir/cryptohighway/mentor'da
// (b) B56 cümlesi (kur_tek_kars.py:18 FIYAT_B56) ana sayfa · /satin-al · fiyat SSS'sinde birebir. Ham HTML (meta · JSON-LD dahil) + DOM metni.
// TEK_URL=… node tools/kur/tek_son_fiyat_olc.mjs <kanıt klasörü> <olcum.json>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const B = process.env.TEK_URL.replace(/\/$/, ''), OUT = process.argv[2];
const L = [...new Set(JSON.parse(readFileSync(process.argv[3], 'utf8')).sayfa.map(r => r.yol).concat(['/randevu', '/hakkimizda', '/geo', '/mentor', '/yatirimci', '/zincir/cryptohighway/mentor']))].sort();
const ESKI = /(?:aylık|ayda)\s+5\.000\s*\$/gi;
const B56 = ["Aylık sabit abonelik ve Recla'nın getirdiği satışlardan %1,5 ile %6 arası komisyon alınır;", 'abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir.'];   // Yetkili 30 Kas: aylık sabit abonelik + komisyon
const n = s => s.replace(/[’']/g, "'").replace(/\s+/g, ' ');
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
const sonuc = { taban: B, b56: B56.join(' '), sayfa: [] };
for (const y of L) {
  const p = await c.newPage(); const r = { yol: y };
  try {
    const g = await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(700);
    const html = n(await g.text()); const dom = n(await p.evaluate(() => { const k = document.body.cloneNode(true); k.querySelectorAll('script,style,noscript').forEach(e => e.remove()); return k.textContent; }));
    const bag = (t, m) => t.slice(Math.max(0, m.index - 40), m.index + 30);
    r.http = g.status(); r.eskiHtml = [...html.matchAll(ESKI)].map(m => bag(html, m)); r.eskiDom = [...dom.matchAll(ESKI)].map(m => bag(dom, m));
    r.b56Dom = B56.map(x => dom.split(n(x)).length - 1); r.b56Html = B56.map(x => html.split(n(x)).length - 1);
    r.b56TamDom = dom.split(n(B56.join(' '))).length - 1;
  } catch (e) { r.hata = String(e).slice(0, 100); }
  sonuc.sayfa.push(r); await p.close();
}
writeFileSync(join(OUT, 'fiyat-olc.json'), JSON.stringify(sonuc, null, 1));
const eski = sonuc.sayfa.filter(r => (r.eskiDom || []).length || (r.eskiHtml || []).length);
console.log('ESKİ DİL:', eski.map(r => `${r.yol} dom ${r.eskiDom.length} · html ${r.eskiHtml.length}`).join(' | ') || '0');
for (const r of eski) console.log('  ', r.yol, JSON.stringify(r.eskiDom.slice(0, 3)));
console.log('B56 (tam cümle DOM · 1. yarı DOM · 2. yarı DOM · 1. yarı ham HTML):');
for (const r of sonuc.sayfa) if (r.b56Dom && (r.b56Dom[0] || r.b56Html[0] || ['/', '/satin-al'].includes(r.yol))) console.log('  ', r.yol, r.b56TamDom, r.b56Dom[0], r.b56Dom[1], r.b56Html[0]);
await b.close();

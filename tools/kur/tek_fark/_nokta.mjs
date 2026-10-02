import { chromium, sunucu } from './srv.mjs';
const { srv, U } = await sunucu(); const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
await p.goto(U + '/satin-al', { waitUntil: 'load' }); await p.waitForTimeout(600); await p.screenshot({ path: process.argv[2] + '/_t1.png' });
await p.waitForTimeout(5000); await p.screenshot({ path: process.argv[2] + '/_t2.png' });
console.log(await p.evaluate(() => [...document.querySelectorAll('canvas,svg')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 300 && r.height > 300; }).map(e => e.tagName + '.' + e.className.baseVal + e.className + ' ' + getComputedStyle(e).position).join(' | ')));
await b.close(); srv.close();

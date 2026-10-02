// /app yükleme ölçümü: CLS < 0,1 ve LCP < 2,5 sn; iki koşul (yavaşlatmasız · 4x işlemci yavaşlatması), iki genişlik (375 · 1280).
//   node tools/kur/tek_fark/perf.mjs [yol]
import { chromium, sunucu } from './srv.mjs';
const { srv, U } = await sunucu();
const yol = process.argv[2] || '/app';
const b = await chromium.launch();
let kotu = 0;
for (const yav of [1, 4]) for (const [w, hh] of [[375, 812], [1280, 800]]) {
  const c = await b.newContext({ viewport: { width: w, height: hh } });
  const p = await c.newPage();
  await p.addInitScript(() => { window.__cls = 0; window.__lcp = 0; window.__kay = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__kay.push([Math.round(e.startTime), +e.value.toFixed(4), (e.sources || []).map(s => s.node ? (s.node.id || s.node.className || s.node.nodeName) : '?').join('|')]); } }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = e.element ? (e.element.nodeName + '.' + (e.element.className || '')) : '?'; } }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {} });
  if (yav > 1) { const s = await c.newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: yav }); }
  await p.goto(U + yol, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  await p.mouse.click(1, 1).catch(() => {});
  const r = await p.evaluate(() => ({ cls: window.__cls, lcp: window.__lcp, el: window.__lcpEl, kay: window.__kay }));
  const ok = r.cls < 0.1 && r.lcp < 2500;
  if (!ok) kotu++;
  console.log(`${ok ? 'TAMAM' : 'KÖTÜ '} ${yol} ${w} işlemci×${yav} CLS ${r.cls.toFixed(4)} LCP ${Math.round(r.lcp)} ms (${r.el}) kaymalar ${JSON.stringify(r.kay)}`);
  await c.close();
}
await b.close(); srv.close();
console.log(kotu ? `KIRMIZI ${kotu}` : 'YEŞİL');
process.exit(kotu ? 1 : 0);

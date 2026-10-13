// S5-3 (liste35 · SONUC S5 · dogrula:dil-her-yer:3[7] · anayasa S5 + kural 12): /pb 375'te mobil kısıtlamayla CLS ≤ 0,1.
// YALNIZ PROTOTİP · ölçüm (yazma 0; çıktı dosyası verilirse yalnız o).
// Kısıtlama Lighthouse mobil varsayılanıyla aynı sayılar: CPU 4×, indirme 1,6 Mbps (1638,4 kbps), yükleme 750 kbps, gecikme 150 ms (CDP).
// CLS: PerformanceObserver('layout-shift', buffered) · hadRecentInput olan kayma sayılmaz · Lighthouse/web-vitals tanımı: oturum pencereleri
//   (kaymalar arası < 1 s, pencere ≤ 5 s), en büyük pencere. Toplam da yazılır. Her kaymanın kaynak düğümleri (etiket.sınıf) ve yer değişimi yazılır.
// Bekleme: load + 6 s sessizlik (Lighthouse'un ağ/CPU sessizliği kadar; bant verisi ve robot katmanı bu sürede gelir). Etkileşim 0.
// Ölçüt: her tekrar ≤ 0,1. Kör (gözlemci desteklenmiyor, sayfa boş) → DURUR (çıkış 1). Eşik aşımı → çıkış 1.
// node tools/kur/tek_pb_cls.mjs [çıktı.json] · önizleme: TEK_ORIGIN=https://recla-git-prototip-tek-uzayzihin.vercel.app
//   yollar: TEK_YOL="/pb,/app" (varsayılan /pb) · tekrar: TEK_TEKRAR=3 · genişlik: TEK_GEN="375" (virgüllü) · tema: TEK_TEMA="light"
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, s) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  else if (!existsSync(f) && existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const O = (process.env.TEK_ORIGIN || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const YOL = (process.env.TEK_YOL || '/pb').split(',').filter(Boolean);
const TEKRAR = +(process.env.TEK_TEKRAR || 3);
const GEN = (process.env.TEK_GEN || '375').split(',').map(Number);
const TEMA = (process.env.TEK_TEMA || 'light').split(',');
const ESIK = 0.1;
const AG = { offline: false, latency: 150, downloadThroughput: 1638.4 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 };

const GOZ = () => {
  window.__cls = [];
  try {
    new PerformanceObserver(l => {
      for (const e of l.getEntries()) window.__cls.push({
        t: Math.round(e.startTime), v: e.value, girdi: e.hadRecentInput,
        kaynak: (e.sources || []).map(s => { const n = s.node; const ad = !n ? '?' : n.nodeType === 1 ? n.tagName + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).join('.') : '') : '#text';
          return { ad, once: [s.previousRect.y, s.previousRect.height].map(Math.round), sonra: [s.currentRect.y, s.currentRect.height].map(Math.round) }; }),
      });
    }).observe({ type: 'layout-shift', buffered: true });
    window.__clsVar = true;
  } catch (e) { window.__clsVar = false; }
};
const pencere = k => {  // web-vitals oturum penceresi
  let en = 0, cur = 0, ilk = 0, son = 0;
  for (const e of k.filter(x => !x.girdi)) {
    if (cur && e.t - son < 1000 && e.t - ilk < 5000) { cur += e.v; son = e.t; }
    else { cur = e.v; ilk = son = e.t; }
    en = Math.max(en, cur);
  }
  return en;
};

const b = await chromium.launch();
const sonuc = [], kor = [], asim = [];
for (const yol of YOL) for (const w of GEN) for (const tema of TEMA) for (let i = 1; i <= TEKRAR; i++) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema, hasTouch: w < 768, isMobile: w < 768, deviceScaleFactor: w < 768 ? 2 : 1 });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', AG);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(GOZ);
  const t0 = Date.now();
  await p.goto(O + yol, { waitUntil: 'load', timeout: 120000 });
  await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ var: window.__clsVar, k: window.__cls || [], boy: document.body ? document.body.innerText.trim().length : 0 }));
  await c.close();
  const cls = +pencere(r.k).toFixed(4), top = +r.k.filter(x => !x.girdi).reduce((a, x) => a + x.v, 0).toFixed(4);
  const kay = { yol, w, tema, tekrar: i, cls, toplam: top, kayma: r.k.length, sure_ms: Date.now() - t0, ayrinti: r.k };
  sonuc.push(kay);
  if (!r.var || r.boy < 20) kor.push(kay);
  if (cls > ESIK) asim.push(kay);
  console.log(`${yol} ${w} ${tema} #${i}: CLS ${cls} (toplam ${top}, ${r.k.length} kayma)` + (cls > 0 ? ' · ' + r.k.filter(x => x.v > 0.001).map(x => `${x.v.toFixed(4)}@${x.t}ms[${x.kaynak.map(s => s.ad.slice(0, 40)).join(' + ')}]`).join(' ; ') : ''));
}
await b.close(); srv.close();
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ origin: O, ag: AG, cpu: 4, esik: ESIK, sonuc }, null, 1));
if (kor.length) { console.error(`DURDU · kör ${kor.length}`); process.exit(1); }
if (asim.length) { console.error(`KALAN · CLS > ${ESIK}: ${asim.length}/${sonuc.length}`); process.exit(1); }
console.log(`GEÇTİ · ${sonuc.length}/${sonuc.length} ≤ ${ESIK} · ${O}`);

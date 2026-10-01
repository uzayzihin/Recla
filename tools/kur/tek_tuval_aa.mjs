// S16-1 (liste35 · SONUC S16 · dogrula:renk-palet:3[0]) · Recla Beyni tuval (canvas) yazılarının kontrastı. fillText yazısı DOM AA taramasına görünmez
//   (onarım 2'nin "S16 AA ✓" iddiası bu yüzden çürüdü: "MONEY IN · 0" 1,90:1 · "● boşta" 2,11:1 · /beyin "ÖDÜL · MONEY IN · 0" 1,71:1 · "sen onaylamadan gitmez" 4,31:1).
// Ölçüm: fillText kancası (sayfa betiklerinden önce): her yazı çizilmeden ÖNCE kutusunun altındaki tuval pikselleri okunur (saydamsa tuvalin arkasındaki
//   sayfa zemini: tuvalin atalarından ilk opak arka plan), yazı rengi (fillStyle + globalAlpha) o zeminin üstüne karıştırılır, WCAG oranı hesaplanır.
//   Eşik 4,5 (yazılar 8,5-13 px; büyük yazı sınırının altında). Her yazı ilk çizildiği anda ve canlı akışta (animasyon) en düşük oranıyla sayılır.
// Ölçüt: bant olan sayfalar + /beyin + /app (1280 sağ panel) × 375/1280 × açık/koyu × PPB · P0-P4: gerekçesiz AA düşüğü 0. Kırmızı: onarımsız ağaçta 1,90'ı yakalar.
// node tools/kur/tek_tuval_aa.mjs [çıktı.json] · önizleme: TEK_URL · başka ağaç: TEK_KOK · PARALEL=4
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
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html');
  else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const SAYFA = (process.env.SAYFA || '/,/robots,/robots/hareket,/yatirimci,/beyin,/hakkimizda,/karsilastirma,/timeturk,/vaka,/app').split(',');
const PALET = (process.env.PALET || 'ppb,p0,p1,p2,p3,p4').split(',');
const KANCA = () => {
  const P = CanvasRenderingContext2D.prototype, asil = P.fillText; window.__tuval = {};
  const rgb = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
    const h = String(s).replace('#', ''); if (/^[0-9a-f]{6}$/i.test(h)) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1]; return null; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const oran = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const sayfaZemin = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
  P.fillText = function (t, x, y, ...r) {
    try {
      const s = String(t).trim(); if (s && /\p{L}|\d/u.test(s)) {
        const c = this.canvas, m = this.measureText(t), tr = this.getTransform(), sx = tr.a || 1;
        const al = this.textAlign, w = m.width, x0 = al === 'center' ? x - w / 2 : (al === 'right' || al === 'end') ? x - w : x;
        const asc = m.actualBoundingBoxAscent || 8, dsc = m.actualBoundingBoxDescent || 2;
        const bx = Math.max(0, Math.floor((x0 * tr.a + tr.e))), by = Math.max(0, Math.floor(((y - asc) * tr.d + tr.f))), bw = Math.max(1, Math.min(c.width - bx, Math.ceil(w * sx))), bh = Math.max(1, Math.min(c.height - by, Math.ceil((asc + dsc) * (tr.d || 1))));
        let zemin = sayfaZemin(c);
        if (bw > 0 && bh > 0 && bx < c.width && by < c.height) { const d = this.getImageData(bx, by, bw, bh).data; const say = new Map();
          for (let i = 0; i < d.length; i += 4) { const z = d[i + 3] / 255; const px = [0, 1, 2].map(j => Math.round(d[i + j] * z + zemin[j] * (1 - z))); const k = px.join(','); say.set(k, (say.get(k) || 0) + 1); }
          const enCok = [...say.entries()].sort((a, b) => b[1] - a[1])[0]; if (enCok) zemin = enCok[0].split(',').map(Number); }
        const font = parseFloat((this.font.match(/([\d.]+)px/) || [])[1] || 0) * sx;  // 4 px altı çizim görünmez (yerleşimden önceki ilk kare: L.u = 0), sayılmaz
        const f = rgb(this.fillStyle); if (f && font >= 4) { const a = f[3] * this.globalAlpha; const renk = [0, 1, 2].map(j => f[j] * a + zemin[j] * (1 - a)); const o = oran(renk, zemin);
          const k = (c.closest('[id]') || c).id + '|' + s.replace(/\d+/g, 'N').slice(0, 60); const e = window.__tuval[k];
          if (!e || o < e.oran) window.__tuval[k] = { yazi: s.slice(0, 60), renk: this.fillStyle, alfa: +a.toFixed(3), zemin: 'rgb(' + zemin.slice(0, 3).join(',') + ')', oran: +o.toFixed(2), px: +font.toFixed(1), tuval: (c.closest('[id]') || {}).id || c.className || 'canvas' }; } }
    } catch (e) {}
    return asil.call(this, t, x, y, ...r);
  };
};
const b = await chromium.launch();
const isler = []; for (const y of SAYFA) for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) for (const pal of PALET) isler.push({ y, w, tema, pal });
const satir = []; const dusuk = new Map(); let kor = 0;
async function kos({ y, w, tema, pal }) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema === 'koyu' ? 'dark' : 'light' }); await c.addInitScript(KANCA); const p = await c.newPage();
  const r = { y, w, tema, pal }, hata = []; p.on('pageerror', e => hata.push(String(e).slice(0, 140)));  // sayfa hatası = kör (bozuk betik tuvali hiç çizmez, yazı sayısı sessizce düşer)
  try { await p.goto(`${U}${y}?palet=${pal}&tema=${tema}`, { waitUntil: 'load', timeout: 30000 }); await p.waitForTimeout(3500);
    await p.evaluate(async () => { for (let i = 0; i < 6; i++) { scrollBy(0, innerHeight * .8); await new Promise(r => setTimeout(r, 350)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 600)); });
    r.yazi = Object.values(await p.evaluate(() => window.__tuval || {}));
    if (hata.length) { r.kor = 'sayfa hatası: ' + hata[0]; kor++; }
  } catch (e) { r.kor = String(e.message || e).split('\n')[0].slice(0, 160); kor++; }
  await c.close(); return r;
}
const PAR = +(process.env.PARALEL || 4); let i = 0;
await Promise.all(Array.from({ length: PAR }, async () => { while (i < isler.length) { const r = await kos(isler[i++]); satir.push(r);
  for (const x of r.yazi || []) if (x.oran < 4.5) { const k = x.yazi.replace(/\d+/g, 'N') + ' | ' + x.renk; const v = dusuk.get(k) || { ...x, hal: [] }; v.oran = Math.min(v.oran, x.oran); v.hal.push(`${r.y} ${r.w} ${r.tema} ${r.pal}`); dusuk.set(k, v); } } }));
const yazilar = satir.reduce((n, r) => n + (r.yazi || []).length, 0);
console.log(`S16-1 · ${SAYFA.length} sayfa × 375/1280 × açık/koyu × ${PALET.length} palet = ${satir.length} yükleme · tuval yazısı ${yazilar} · 4,5 altı ${dusuk.size} tür · kör ${kor} · ${U}`);
for (const v of [...dusuk.values()].sort((a, b) => a.oran - b.oran)) console.log(`  ${v.oran.toFixed(2)}:1  «${v.yazi}» ${v.renk} α${v.alfa} üstünde ${v.zemin} · ${v.px}px · ${v.hal.length} hâl (ör. ${v.hal.slice(0, 3).join(' · ')})`);
for (const r of satir.filter(r => r.kor)) console.log(`  KÖR ${r.y} ${r.w} ${r.tema} ${r.pal}: ${r.kor}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ adres: U, satir, dusuk: [...dusuk.values()] }, null, 1));
await b.close(); srv.close(); process.exit(dusuk.size || kor ? 1 : 0);

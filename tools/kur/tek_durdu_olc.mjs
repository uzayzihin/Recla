// S5-2 (liste35 · SONUC S5 · dogrula:dil-her-yer:3[6] · kural 12 "veri yoksa akış durdu") · "akış durdu" kararı en yeni kaydın zamanından mı.
// Kusur (ölçüldü): karar ve saat son_yazim'dan (dosyanın yazıldığı an; yazıcı 15 dk'da bir tazeler) → en yeni kayıt 2 sa 10 dk eskiyken "canlı · son yazım 27 dk önce".
// Ölçüt: Playwright route ile /robots/hareket.json üç hâlde · 375 ve 1280 · sayfalar /, /beyin, /app:
//   (a) son_yazim 2 dk önce, en yeni kayıt 130 dk önce → bant ve /beyin "akış durdu" (data-durdu var), "son yazım" 0
//   (b) en yeni kayıt 10 dk önce → "son yazım" (canlı), data-durdu yok · (c) istek engellenir → "akış durdu · veri alınamadı" (bugünkü davranış)
// Okunan: bant durum satırı (.bb-durum) ve kökünün data-durdu'su · /beyin durum satırı ([data-b=durum-yazi]) ve data-durdu · tuvale çizilen yazılar (fillText).
// node tools/kur/tek_durdu_olc.mjs [çıktı.json] · önizleme: TEK_URL · başka ağaç: TEK_KOK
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
// şablon: önizlemenin gerçek hareket.json'u (depoda yok; vercel yönlendirmesiyle robot_canli_oku), tek GET; yalnız zamanlar değiştirilir
const taban = await fetch('https://recla-git-prototip-tek-uzayzihin.vercel.app/robots/hareket.json').then(r => r.json());
const dkOnce = dk => new Date(Date.now() - dk * 60000).toISOString();
const veri = (yazim, kayit) => { const v = JSON.parse(JSON.stringify(taban)); v.son_yazim = dkOnce(yazim); v.son = (v.son || []).map((r, i) => ({ ...r, zaman: dkOnce(kayit + i * 7) })); return JSON.stringify(v); };
const HAL = { a: { ad: 'son_yazim 2 dk · en yeni kayıt 130 dk', govde: () => veri(2, 130), bek: 'durdu' }, b: { ad: 'en yeni kayıt 10 dk', govde: () => veri(2, 10), bek: 'canli' }, c: { ad: 'istek engellendi', govde: null, bek: 'veriyok' } };
const KANCA = () => { const a = CanvasRenderingContext2D.prototype.fillText; window.__ty = new Set(); CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { try { window.__ty.add(String(t)); } catch (e) {} return a.call(this, t, ...r); }; };
const b = await chromium.launch();
const satir = []; let kotu = 0;
for (const y of ['/', '/beyin', '/app']) for (const w of [375, 1280]) for (const [h, H] of Object.entries(HAL)) {
  const c = await b.newContext({ viewport: { width: w, height: 812 } }); await c.addInitScript(KANCA);
  await c.route('**/robots/hareket.json*', r => H.govde ? r.fulfill({ status: 200, contentType: 'application/json', body: H.govde() }) : r.abort());
  const p = await c.newPage(); const r = { y, w, hal: h, ad: H.ad }, hata = []; p.on('pageerror', e => hata.push(String(e).slice(0, 140)));
  try {
    await p.goto(U + y, { waitUntil: 'load', timeout: 30000 }); await p.waitForTimeout(4000);
    Object.assign(r, await p.evaluate(() => { const t = x => x ? x.innerText.replace(/\s+/g, ' ').trim() : null;
      const bant = [...document.querySelectorAll('.bb-durum')].map(e => ({ yazi: t(e), durdu: !!e.closest('[data-durdu]') }));
      const by = document.querySelector('[data-b="durum-yazi"]'), bd = document.querySelector('[data-b="durum"]');
      return { bant, beyin: by ? { yazi: t(by), durdu: !!(bd && bd.hasAttribute('data-durdu')) } : null, tuval: [...window.__ty].filter(x => /durdu|stopped|veri yok/i.test(x)) }; }));
    if (hata.length) throw new Error('sayfa hatası: ' + hata[0]);  // bozuk betik durum satırını 'veri okunuyor…'da bırakır
    const hepsi = [...r.bant, ...(r.beyin ? [r.beyin] : [])];
    r.olculen = hepsi.length;
    r.gecti = hepsi.length > 0 && hepsi.every(x => H.bek === 'canli' ? (!x.durdu && /son yazım/.test(x.yazi) && !/akış durdu/.test(x.yazi))
      : H.bek === 'durdu' ? (x.durdu && /akış durdu/.test(x.yazi) && !/son yazım/.test(x.yazi)) : (x.durdu && /veri alınamadı|veri yok/.test(x.yazi)));
  } catch (e) { r.kor = String(e.message || e).split('\n')[0].slice(0, 160); r.gecti = false; }
  await c.close(); satir.push(r); if (!r.gecti) kotu++;
  console.log(`${r.gecti ? '✓' : '✗'} ${y.padEnd(7)} ${w} (${h}) ${H.ad.padEnd(38)} ${r.kor ? 'KÖR ' + r.kor : [...(r.bant || []), ...(r.beyin ? [r.beyin] : [])].map(x => (x.durdu ? '[durdu] ' : '[canlı] ') + (x.yazi || '').slice(0, 70)).join(' ‖ ')}`);
}
console.log(`\nS5-2 · 3 sayfa × 375/1280 × 3 hâl = ${satir.length} · tutan ${satir.length - kotu} · tutmayan ${kotu} · ${U}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ adres: U, satir }, null, 1));
await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

// S5-1 (SONUC S5 · dogrula:dil-her-yer:3[0]) · /app'te sonsuz tekrarlı animasyon 0 (anayasa kural 12 "sahte canlılık, sonsuz animasyon yok"). YALNIZ PROTOTİP.
// Eski ölçüm (tek_app_olc.mjs ilk_ekran_sonsuz) yalnız #a ilk ekranını ölçtü → #b · #a-onay 'suzul', #a-robotlar 'don', #a-musteridetay 'simdi' kaçtı.
// Ölçüt: Playwright · prefers-reduced-motion YOK · 375 ve 1280 × açık/koyu · Gezin haritasındaki 45 /app ekranı (liste elle değil /prototip/serit.js harita.app).
//   Her ekran: about:blank → adres · 300 / 1000 / 2400 ms'de ölçüm · sonra her kaydırılabilir kap (ve pencere) ekran ekran ALTA kaydırılır, her adımda ölçülür ·
//   en altta 4 sn'de bir daha. Sayılan: document.getAnimations() içinde getTiming().iterations === Infinity VE hedef öğe görünür (boyut > 0, ekranda).
//   + akışlar (derin bağlantıda görünmeyen "iş sürerken" hâlleri): B fikir → kuruluyor · C tarama → taslak yazımı · Konuşma öneri çipi (Recla yazıyor).
// Sayılan ≥ 1 ya da harita okunamazsa DURUR (çıkış 1).
// node tools/kur/tek_app_sonsuz.mjs [çıktı.json]  ·  önizleme: TEK_URL=https://recla-git-prototip-tek-uzayzihin.vercel.app/app node tools/kur/tek_app_sonsuz.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  else if (!existsSync(f) && existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const A = process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}/app`;
const b = await chromium.launch();

// sayfanın içinde: sonsuz animasyon + hedef görünür mü (boyut > 0 ve pencereyle kesişiyor)
const SONSUZ = () => document.getAnimations().filter(a => a.effect && a.effect.getTiming().iterations === Infinity).map(a => {
  const t = a.effect.target, r = t && t.getBoundingClientRect ? t.getBoundingClientRect() : null;
  const gorunur = !!r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const ad = t ? t.tagName.toLowerCase() + (String(t.className && (t.className.baseVal ?? t.className)).trim() ? '.' + String(t.className.baseVal ?? t.className).trim().split(/\s+/).join('.') : '') + (a.effect.pseudoElement || '') : '?';
  return { anim: a.animationName || a.id || a.constructor.name, hedef: ad.slice(0, 60), gorunur, durum: a.playState };
});
// bütün kaydırılabilir kaplar (pencere dahil) bir ekran boyu aşağı; hepsi en altta mı?
const KAYDIR = () => {
  let hepsi = true;
  const kaplar = [document.scrollingElement, ...[...document.querySelectorAll('*')].filter(e => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1; })];
  for (const e of kaplar) {
    if (!e) continue;
    const adim = Math.max(80, (e === document.scrollingElement ? innerHeight : e.clientHeight) * 0.8);
    const once = e.scrollTop; e.scrollTop = Math.min(e.scrollHeight, once + adim);
    if (e.scrollTop + e.clientHeight < e.scrollHeight - 1 && e.scrollTop !== once) hepsi = false;
  }
  return hepsi;
};

const serit = await (await fetch(new URL('/prototip/serit.js', A))).text();
const HV = /^  var V = (.+);$/m.exec(serit);
const EKRANLAR = HV ? JSON.parse(HV[1]).harita.app.flatMap(([, e]) => e) : [];
const bekle = ms => new Promise(r => setTimeout(r, ms));

async function gorunum(w, h, tema) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, reducedMotion: 'no-preference' });
  const p = await c.newPage(); const hata = [];
  p.on('pageerror', e => hata.push(String(e).slice(0, 160)));
  const bulgu = [], olcum = { ekran: 0, olcum: 0, kaydirma: 0 };
  const olc = async (yer, an) => {
    const x = await p.evaluate(SONSUZ); olcum.olcum++;
    for (const s of x) if (s.gorunur) bulgu.push({ yer, an, ...s });
    return x;
  };
  // 1 · 45 ekran (derin bağlantı)
  for (const [ad, id] of EKRANLAR) {
    olcum.ekran++;
    await p.goto('about:blank'); await p.goto(A + '#' + id, { waitUntil: 'load' });
    const t0 = Date.now();
    for (const t of [300, 1000, 2400]) { await bekle(Math.max(0, t - (Date.now() - t0))); await olc('#' + id, t + ' ms'); }
    for (let i = 0; i < 40; i++) {  // ekran ekran alta (en çok 40 adım)
      const son = await p.evaluate(KAYDIR); olcum.kaydirma++; await bekle(250); await olc('#' + id, 'kaydırma ' + (i + 1));
      if (son) break;
    }
    await bekle(Math.max(0, 4000 - (Date.now() - t0))); await olc('#' + id, 'altta 4 sn');
  }
  // 2 · akışlar: derin bağlantıda görünmeyen "iş sürerken" hâlleri (tarama, kurulum, taslak yazımı, Recla yazıyor)
  const akis = async (ad, f) => { try { await p.goto('about:blank'); await f(); } catch (e) { hata.push(ad + ': ' + String(e).split('\n')[0].slice(0, 160)); } };
  const tik = async (sec, ms = 700) => { await p.locator(sec).first().click({ timeout: 6000 }); await bekle(ms); };
  const yazi = async (t, ms = 700) => { await p.getByText(t, { exact: true }).first().click({ timeout: 6000 }); await bekle(ms); };
  const seri = async (yer, n, ara) => { for (let i = 0; i < n; i++) { await olc(yer, 'akış ' + (i * ara) + ' ms'); await bekle(ara); } };
  await akis('B', async () => {
    await p.goto(A + '#b', { waitUntil: 'load' }); await bekle(2400); await yazi('Google ile devam et', 1000);
    await yazi('Başla', 700); await tik('.secim-ciple button:has-text("Yazı yazarım")', 300);
    await p.getByText('3 fikir getir', { exact: true }).first().click({ timeout: 6000 }); await seri('B · fikir hazırlanıyor', 8, 350);
    await tik('.fikir >> nth=0', 400); await p.locator('.kz-alt .dg.birincil').first().click({ timeout: 6000 }); await seri('B · iş kuruluyor', 12, 350);
  });
  await akis('C', async () => {
    await p.goto(A + '#c', { waitUntil: 'load' }); await bekle(2400); await yazi('Google ile devam et', 1000);
    await p.getByText('İşimi tara', { exact: true }).first().click({ timeout: 6000 }); await seri('C · tarama', 16, 350);
    await yazi('Ne anladığını göster', 900); await p.getByText('Doğru, başla', { exact: true }).first().click({ timeout: 6000 }); await seri('C · taslak yazımı', 10, 300);
  });
  await akis('Konuşma', async () => {
    await p.goto(A + '#a-konusma', { waitUntil: 'load' }); await bekle(2400);
    await p.locator('.oneriler .hap').first().click({ timeout: 6000 }); await seri('#a-konusma · öneri çipi (Recla yazıyor)', 10, 300);
  });
  await c.close();
  return { w, tema, ...olcum, hata, bulgu };
}

const v = await Promise.all([[375, 812, 'light'], [375, 812, 'dark'], [1280, 820, 'light'], [1280, 820, 'dark']].map(([w, h, t]) => gorunum(w, h, t)));
await b.close(); srv.close();
const tum = v.flatMap(x => x.bulgu.map(y => ({ v: x.w + ' ' + x.tema, ...y })));
const ozet = {
  adres: A, harita_ekran: EKRANLAR.length,
  gorunum: v.map(x => ({ v: x.w + ' ' + x.tema, ekran: x.ekran, olcum: x.olcum, kaydirma: x.kaydirma, sonsuz_gorunur: x.bulgu.length, hata: x.hata })),
  sonsuz_gorunur: tum.length,
  yer: [...new Set(tum.map(x => x.v + ' ' + x.yer + ' · ' + x.anim + ' @ ' + x.hedef))]
};
writeFileSync(process.argv[2] || join(K, '..', 'tek-app-sonsuz.json'), JSON.stringify({ ozet, bulgu: tum }, null, 1));
console.log(JSON.stringify(ozet, null, 1));
if (!EKRANLAR.length || tum.length) {
  console.error(`DURDU · S5-1: görünür sonsuz animasyon ${tum.length} · harita ekran ${EKRANLAR.length}`);
  process.exitCode = 1;
}

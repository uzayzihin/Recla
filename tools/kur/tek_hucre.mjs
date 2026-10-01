// S1-1 (liste35 · anayasa kural 4 · 64 hücre = 16 S × {recla.app, /app} × {375, 1280}) · iki yüzeyin ORTAK ölçümleri, dal ucunda, açık + koyu.
// Maddeye özgü araçlar ayrıca koşar (tek_ff_olc · tek_alt_olc · tek_menu_olc · tek_tuval_aa · tek_durdu_olc · tek_ppv_olc · tek_app_* · tek_app_esit);
// bu araç her hücrenin ortak ölçülerini basar: S1 tek dil (şerit · PPB · zemin · gövde yazısı · yatay taşma) · S2 "Recla Beyni" görünür ·
// S3 dokunma hedefi ≥ 44 px (prototip şeridi hariç; satır içi metin bağlantısı WCAG 2.5.8 istisnası) + h1 · S4 /app çekmece sırası + yasak adlar ·
// S5 bant var + görünür sonsuz animasyon 0 · S6 menü/çekmece açılır, /app'ten Recla → / · S7 canlı = origin/main (yalnız GET) · S8/S9 yasak sözler ·
// S13 logo + sohbet düğmesi robotu · S15 menü tuşunda yazı yok, sohbet düğmesi geç çıkar · S16 parametresiz açılış PPB.
// node tools/kur/tek_hucre.mjs <çıktı.json> · TEK_URL (önizleme) ya da yerel ağaç · çıkış her zaman 0 (karar SONUC tablosunda, araç yalnız ölçer)
import { createRequire } from 'node:module';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..'), REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let y = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (y === '/app') y = '/app/index.html'; let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html'); else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const sha = b => createHash('sha256').update(b).digest('hex').slice(0, 12);
// S7: canlı baytlar = origin/main (prototip canlıya gitmedi) · yalnız GET
const s7 = {}; for (const [yol, dosya] of [['/', 'index.html'], ['/app', 'app/index.html']]) { const c = Buffer.from(await (await fetch('https://recla.app' + yol)).arrayBuffer());
  s7[yol] = { canli: sha(c), main: sha(execSync(`git -C "${REPO}" show origin/main:${dosya}`, { maxBuffer: 64 << 20 })), dal: sha(execSync(`git -C "${REPO}" show HEAD:${dosya}`, { maxBuffer: 64 << 20 })) }; }
s7.uc = execSync(`git -C "${REPO}" rev-parse --short HEAD`).toString().trim(); s7.main = execSync(`git -C "${REPO}" rev-parse --short origin/main`).toString().trim();
const YASAK = ['Sohbetler', 'Son Sohbet', 'Şu an çalışılanlar', 'Çıktılar', 'Seçim senin', 'Onay ver', 'robot ordusu', 'savaş lordu', 'First Systemized', 'emekli'];
const OLC = (YASAK) => { const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const proto = e => !!e.closest('#rc-serit,#rc-harita,#rc-gorunum,.rc-renk,.renk-serit,.bb,.bb-app,[data-proto]');
  const kucuk = [...document.querySelectorAll('a[href],button,[role=button],input:not([type=hidden]),select,textarea,summary')].filter(e => vis(e) && !proto(e) && !e.disabled)
    .filter(e => { const cs = getComputedStyle(e); if (cs.display === 'inline' && e.closest('p,li,span,small')) return false; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > document.documentElement.scrollHeight) return false; return r.width < 43.5 || r.height < 43.5; })
    .map(e => (e.getAttribute('aria-label') || e.innerText || e.className || e.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height));
  const metin = document.body.innerText; const yasak = YASAK.filter(w => metin.toLocaleLowerCase('tr').includes(w.toLocaleLowerCase('tr')));
  const sonsuz = document.getAnimations().filter(a => { try { return a.effect.getComputedTiming().iterations === Infinity && a.playState === 'running' && a.effect.target && vis(a.effect.target.nodeType === 1 ? a.effect.target : a.effect.target.parentElement); } catch (e) { return false; } }).map(a => (a.animationName || a.id || 'anim') + '@' + (a.effect.target.className || a.effect.target.tagName).toString().slice(0, 30));
  const h1 = [...document.querySelectorAll('h1')].find(vis);
  return { tasma: Math.max(0, document.documentElement.scrollWidth - innerWidth), pp: document.documentElement.getAttribute('data-pp'), serit: !!document.getElementById('rc-serit'),
    zemin: getComputedStyle(document.body).backgroundColor, govde: getComputedStyle(document.body).fontSize, h1: h1 ? getComputedStyle(h1).fontSize : null,
    beyin: /recla beyni/i.test(metin) || !!document.querySelector('.bb,[data-b="durum"],canvas'), kucuk, yasak, sonsuz }; };
const b = await chromium.launch(); const satir = [];
for (const [yuzey, yol] of [['recla.app', '/'], ['/app', '/app']]) for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema === 'koyu' ? 'dark' : 'light' }); const p = await c.newPage(); const hata = []; p.on('pageerror', e => hata.push(String(e).slice(0, 120)));
  const r = { yuzey, w, tema };
  try {
    await p.goto(U + yol, { waitUntil: 'load', timeout: 30000 }); await p.waitForTimeout(1200);
    if (yuzey === 'recla.app') r.sohbet1sn = await p.evaluate(() => { const e = document.getElementById('sohbet-dugmesi'); if (!e) return 'yok'; const cs = getComputedStyle(e), q = e.getBoundingClientRect(); return cs.visibility === 'hidden' || +cs.opacity < .05 || q.width === 0 ? 'gizli' : 'görünür'; });
    await p.waitForTimeout(2400);
    Object.assign(r, await p.evaluate(OLC, YASAK));
    // aşağı inerek görünür sonsuz animasyon ve yasak söz (alt ekranlar)
    for (let i = 0; i < 6; i++) { await p.evaluate(() => scrollBy(0, innerHeight * .85)); await p.waitForTimeout(300); const x = await p.evaluate(OLC, YASAK); r.sonsuz = [...new Set([...r.sonsuz, ...x.sonsuz])]; r.yasak = [...new Set([...r.yasak, ...x.yasak])]; r.tasma = Math.max(r.tasma, x.tasma); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    if (yuzey === 'recla.app') {
      await p.waitForTimeout(4000); r.sohbet8sn = await p.evaluate(() => { const e = document.getElementById('sohbet-dugmesi'); if (!e) return 'yok'; const cs = getComputedStyle(e); return cs.visibility === 'hidden' || +cs.opacity < .05 ? 'gizli' : 'görünür'; });
      r.logo = await p.evaluate(() => { const m = document.querySelector('header.ust-menu .marka'); const bf = m && getComputedStyle(m, '::before'); return { ad: m ? m.textContent.trim() : null, ucgen: !!bf && /polygon/.test(bf.clipPath || ''), robot: !!document.querySelector('#sohbet-dugmesi svg') }; });
      r.menuTusYazi = await p.evaluate(() => { const m = document.querySelector('[data-menu]'); return m ? m.innerText.trim() : null; });
      await p.locator('[data-menu]').first().click(); await p.waitForTimeout(600);
      r.menu = await p.evaluate(() => [...document.querySelectorAll('#menu-panel a[href],#menu-panel button')].filter(e => { const q = e.getBoundingClientRect(); return q.width >= 2 && q.height >= 2; }).slice(0, 4).map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\s+/g, ' ').trim().slice(0, 24)));
      r.trEn = await p.evaluate(() => !!document.querySelector('#menu-panel [data-dil="tr"], #menu-panel .dil, #menu-panel [data-dil]'));
    } else {
      r.logo = await p.evaluate(() => ({ robot: !!document.querySelector('img[src*="robot"], .yer-av img, img[alt*="Recla"]') }));
      await p.locator('[aria-label="Menüyü aç"]:visible').first().click().catch(() => {}); await p.waitForTimeout(700);
      r.cekmece = await p.evaluate(() => { const c = document.querySelector('.cekmece.acik') || document.querySelector('.cekmece'); return c ? [...c.querySelectorAll('button, a')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText.replace(/\s+/g, ' ').trim().split(' ')[0]).filter(Boolean).slice(0, 9) : null; });
      r.recla = await p.evaluate(() => { const c = document.querySelector('.cekmece.acik') || document.querySelector('.cekmece'); const a = c && [...c.querySelectorAll('a')].find(x => x.getAttribute('href') === '/'); return a ? a.innerText.replace(/\s+/g, ' ').trim().slice(0, 20) + ' → /' : null; });
    }
    r.hata = hata;
  } catch (e) { r.kor = String(e.message || e).split('\n')[0].slice(0, 160); }
  await c.close(); satir.push(r);
  console.log(`${yuzey.padEnd(9)} ${w} ${tema.padEnd(4)} ${r.kor ? 'KÖR ' + r.kor : `pp=${r.pp} şerit=${r.serit} zemin=${r.zemin} gövde=${r.govde} h1=${r.h1} taşma=${r.tasma} <44=${r.kucuk.length} sonsuz=${r.sonsuz.length} yasak=${r.yasak.join('|') || 0} hata=${r.hata.length}` + (yuzey === 'recla.app' ? ` sohbet ${r.sohbet1sn}→${r.sohbet8sn} menü=${r.menu.join(' · ')} tuşYazı="${r.menuTusYazi}"` : ` çekmece=${(r.cekmece || []).join(' · ')} ${r.recla}`)}`);
  if (r.kucuk && r.kucuk.length) console.log('    <44: ' + r.kucuk.slice(0, 8).join(' ‖ '));
  if (r.sonsuz && r.sonsuz.length) console.log('    sonsuz: ' + r.sonsuz.slice(0, 6).join(' ‖ '));
}
console.log('S7 ' + JSON.stringify(s7));
writeFileSync(process.argv[2] || '/dev/null', JSON.stringify({ adres: U, s7, satir }, null, 1));
await b.close(); srv.close();

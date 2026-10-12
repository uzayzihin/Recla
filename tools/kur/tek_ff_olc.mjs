// S11 / F3 · PPB renk jetonları (şef fark listesi 2 Eki) · YALNIZ PROTOTİP. Dosya adı eski (S11-1 #FF0033 anahtarı, F1 ile kalktı).
//   Kullanıcı 29 Eyl 04:17 "rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde" · 1 Eki 23:06 "Recla Beyni ile ff0033 ün ne
//   alakası var" · 2 Eki 03:2x "renkler recla beyni ve claude iphone gibi olacak, sadece recla beyni degil".
// F3 05:3x DÜZELTME (şef [fc9292] 2 Eki · fark listesi sonu): zemin · kart · yazı · ayırıcı = Claude iPhone ölçümü; vurgu = Recla Beyni --vurgu #C85A3A /
//   #E07A57 (+ --vurgu-metin #A03F24 / #F0A188); pil · durum = #34C759; iyi · kötü · bekle = Recla Beyni; #FF0033 · #E0002E 0; iki kaynakta olmayan renk 0.
//   Logo üçgeni aynı jeton (#C85A3A; kullanıcı 24 Eyl 02:15 "o da turuncu ucgen logo olacak", soz_topla e0036ab6) — istisna değil.
// Ölçüt (Playwright · / · /app · /robots × 375×812 ve 1280×812 × açık/koyu · parametresiz açılış):
//   (1) data-pp = ppb · (2) sayfa zemini Claude iPhone ölçümü: açık #F9F9F7 · koyu #151515
//   (3) /app: görünür her öğenin hesaplanmış zemin · yazı · kenar · SVG dolgu/çizgi rengi, doygunluk > 0,25 ise iki kaynağın jetonlarından biri (KAYNAKLI);
//       / ve /robots (C'nin sayfaları): yalnız YASAK aile (#FF0033 · #E0002E · #D67554 · #E5484D · iOS #FF3B30 #FF9500 #5856D6 #0A84FF · #0066CC)
//   (4) ekran görüntüsünün piksellerinde (tuval dahil, denetçi B6 yöntemi) YASAK aile ≤ 30 piksel (kenar yumuşatma payı)
//   (5) logo üçgeni #C85A3A · (6) /app gönder: açık #A03F24 + beyaz ikon · koyu #E07A57 + koyu ikon
//   (7) palet/paletler.json: PPB'nin her rengi kur_palet.PPB_KAYNAK'ta kaynaklı (kaynaksız 0)
// Kırmızı örnek: TEK_KOK=<bc207064 ağacı> (yeşil vurgu, iOS renkleri, yarı saydam kapı) DURMALI. Çıkış 1: herhangi biri tutmazsa ya da ölçüm kör kalırsa.
// node tools/kur/tek_ff_olc.mjs [çıktı.json] · önizleme: TEK_URL=… · başka ağaç: TEK_KOK=<kök>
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
  let y = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (y === '/app') y = '/app/index.html';
  let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html');
  else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const YASAK = ['rgb(255, 0, 51)', 'rgb(224, 0, 46)', 'rgb(214, 117, 84)', 'rgb(229, 72, 77)', 'rgb(255, 59, 48)', 'rgb(255, 149, 0)', 'rgb(88, 86, 214)', 'rgb(10, 132, 255)', 'rgb(0, 102, 204)'];
const KAYNAKLI = ['#C85A3A', '#A03F24', '#E07A57', '#F0A188', '#34C759', '#1F7A3A', '#6FC48A', '#B3261E', '#F28B82', '#8A5A00', '#E8B45A']
  .map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', '));
const ZEMIN = { light: 'rgb(249, 249, 247)', dark: 'rgb(21, 21, 21)' }, GONDER = { light: 'rgb(160, 63, 36)', dark: 'rgb(224, 122, 87)' };
const hata = [], sonuc = [];
// (5) kaynak tablosu
try { const j = JSON.parse(readFileSync(join(K, 'palet/paletler.json'), 'utf8')); const kay = (j.kaynak || {}).ppb || null;
  if (!kay) hata.push('paletler.json: PPB kaynak tablosu yok');
  else { const renk = new Set(); const gez = o => { for (const v of Object.values(o)) { if (typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v)) renk.add(v.toUpperCase()); else if (v && typeof v === 'object') gez(v); } };
    gez(j.paletler.ppb.acik); gez(j.paletler.ppb.koyu);
    const eksik = [...renk].filter(r => !kay[r] && !kay[r + '|koyu'] && !Object.keys(kay).some(k => k.split('|')[0].toUpperCase() === r));
    if (eksik.length) hata.push('PPB kaynaksız renk: ' + eksik.join(' · ')); console.log(eksik.length ? '✗' : '✓', `kaynak tablosu: ${renk.size} renk, kaynaksız ${eksik.length}`); } }
catch (e) { hata.push('paletler.json okunamadı: ' + e.message); }
const OLC = ([YASAK, KAYNAKLI, siki]) => {
  const rgbOf = v => { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(v || ''); return m && (m[4] === undefined || +m[4] > 0) ? [+m[1], +m[2], +m[3]] : null; };
  const kaynaksiz = v => { const c = rgbOf(v); if (!c) return false; const mx = Math.max(...c), mn = Math.min(...c); return mx > 0 && (mx - mn) / mx > .25 && !KAYNAKLI.includes(c.join(', ')); };
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const k = [], lg = [];
  for (const e of document.querySelectorAll('body *')) {
    if (!gor(e)) continue; const logo = e.matches('polygon[points="2,1 2,4 5,4"]');
    if (logo) { lg.push(getComputedStyle(e).fill); continue; }
    const cs = getComputedStyle(e), yaz = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    for (const [ad, v] of [['zemin', cs.backgroundColor], ['kenar', cs.borderTopWidth !== '0px' && cs.borderTopStyle !== 'none' ? cs.borderTopColor : ''], ['yazı', yaz ? cs.color : ''],
      ['dolgu', e instanceof SVGElement ? cs.fill : ''], ['çizgi', e instanceof SVGElement && cs.stroke !== 'none' ? cs.stroke : '']])
      if (v && (YASAK.some(y => v.startsWith(y)) || (siki && !(e instanceof HTMLCanvasElement) && kaynaksiz(v)))) k.push(`${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).slice(0, 22)} ${ad} ${v}`);
    for (const b of ['::before', '::after']) { const p = getComputedStyle(e, b); if (p.content && p.content !== 'none' && YASAK.some(y => p.backgroundColor.startsWith(y))) k.push(`${e.tagName.toLowerCase()}${b} ${p.backgroundColor}`); }
  }
  const bz = getComputedStyle(document.body).backgroundColor, hz = getComputedStyle(document.documentElement).backgroundColor;
  const g = [...document.querySelectorAll('.gonder2, .yazim .gonder')].find(gor), gs = g && getComputedStyle(g), ik = g && g.querySelector('svg') && getComputedStyle(g.querySelector('svg')).color;
  return { pp: document.documentElement.getAttribute('data-pp'), zemin: bz !== 'rgba(0, 0, 0, 0)' ? bz : hz, yasak: [...new Set(k)].slice(0, 10), yasakSay: k.length, gonder: g ? { bg: gs.backgroundColor, ikon: ik || gs.color } : null, logo: lg };
};
// /app iç ekran listesi: prototip/serit.js Gezin haritası verisi (harita.app). Liste boşsa ölçüm kör kalır → tarayıcı açılmadan DURUR.
const SER = readFileSync(join(K, 'prototip/serit.js'), 'utf8');
const EKRAN = [...new Set([...SER.matchAll(/\["[^"]+","(a(?:-[a-z0-9]+)*)"\]/g)].map(m => m[1]))];
if (!EKRAN.length) { console.log('DURDU · /app iç ekran listesi boş (prototip/serit.js harita.app) · ölçüm kör'); srv.close(); process.exit(1); }
const b = await chromium.launch();
for (const yol of ['/', '/app', '/robots']) for (const [w, h] of [[375, 812], [1280, 812]]) for (const tema of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema }); const p = await ctx.newPage(); const kons = []; p.on('pageerror', e => kons.push(String(e).slice(0, 120)));
  await p.goto(U + yol, { waitUntil: 'load' }); await p.waitForTimeout(2600);
  const r = await p.evaluate(OLC, [YASAK, KAYNAKLI, yol === '/app']); const bul = [];
  // (4) piksel: ekran görüntüsü sayfada çözülür (tuval dahil bileşik renk)
  const png = (await p.screenshot()).toString('base64');
  const pik = await p.evaluate(async ([b64, yasak]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const c = cv.getContext('2d'); c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, cv.width, cv.height).data, ys = new Set(yasak.map(y => y.replace(/^rgb\(|\)$/g, ''))), o = {};
    for (let i = 0; i < d.length; i += 4) { const k = d[i] + ', ' + d[i + 1] + ', ' + d[i + 2]; if (ys.has(k)) o[k] = (o[k] || 0) + 1; } return o; }, [png, YASAK]);
  const pikToplam = Object.values(pik).reduce((a, x) => a + x, 0); if (pikToplam > 30) bul.push(`ekran pikselinde kaynaksız renk ${pikToplam}: ${JSON.stringify(pik)}`);
  if (r.pp !== 'ppb') bul.push(`data-pp ${r.pp}`);
  if (r.zemin !== ZEMIN[tema]) bul.push(`zemin ${r.zemin} ≠ ${ZEMIN[tema]}`);
  const lgYanlis = r.logo.filter(f => f !== 'rgb(200, 90, 58)'); if (lgYanlis.length) bul.push(`logo üçgeni kendi renginde değil (#C85A3A): ${[...new Set(lgYanlis)].join(' · ')}`);
  if (r.yasakSay) bul.push(`kaynaksız renk ${r.yasakSay}: ${r.yasak.join(' | ')}`);
  if (yol === '/app') { if (!r.gonder) bul.push('gönder bulunamadı (kör)'); else { if (r.gonder.bg !== GONDER[tema]) bul.push(`gönder ${r.gonder.bg} ≠ ${GONDER[tema]}`); const acikIkon = /^rgb\(2[0-5]\d, 2[0-5]\d, 2[0-5]\d\)/.test(r.gonder.ikon), koyuIkon = /^rgb\(([0-3]?\d), ([0-3]?\d), ([0-3]?\d)\)/.test(r.gonder.ikon); if (tema === 'light' ? !acikIkon : !koyuIkon) bul.push(`gönder ikonu ${r.gonder.ikon}`); } }
  if (kons.length) bul.push('sayfa hatası: ' + kons.join(' | '));
  hata.push(...bul); sonuc.push({ yol, w, tema, ...r, bulgu: bul });
  console.log(bul.length ? '✗' : '✓', yol, `${w}×${h}`, tema === 'dark' ? 'koyu' : 'açık', `logo ${r.logo.length}`, bul.join(' ; ').slice(0, 300)); await ctx.close();
}
// (3b) /app iç ekranları (denetçi B7: simge renkleri Daha · Menü · İşletmeler'de): sıkı ölçüm 375 + 1280 × açık/koyu
let ic = 0;
for (const [w, h] of [[375, 812], [1280, 812]]) for (const tema of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema }); const p = await ctx.newPage();
  for (const e of EKRAN) { await p.goto('about:blank'); await p.goto(U + '/app#' + e, { waitUntil: 'load' }); await p.waitForTimeout(900);
    const r = await p.evaluate(OLC, [YASAK, KAYNAKLI, true]); ic++;
    if (r.yasakSay) { const m = `/app#${e} ${w} ${tema === 'dark' ? 'koyu' : 'açık'} kaynaksız renk ${r.yasakSay}: ${r.yasak.slice(0, 4).join(' | ')}`; hata.push(m); console.log('✗', m.slice(0, 300)); } }
  await ctx.close();
}
console.log(`/app iç ekran: ${EKRAN.length} × 4 = ${ic} yükleme · bulgu ${hata.filter(x => x.startsWith('/app#')).length}`);
await b.close(); srv.close();
console.log(`F3 renk: ${sonuc.filter(x => !x.bulgu.length).length}/${sonuc.length} · bulgu ${hata.length}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ olcut: 'F3 05:3x · PPB = Claude iPhone yüzeyi × Recla Beyni vurgusu (CI+RB) · iki kaynakta olmayan renk 0', sonuc, hata }, null, 1));
process.exit(hata.length ? 1 : 0);

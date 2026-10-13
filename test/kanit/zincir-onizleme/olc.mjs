import { chromium, sunucu, K } from 'file:///Users/thereader/Documents/$/Recla-wt/e-zincir-onizleme/tools/kur/tek_fark/srv.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const OUT = process.argv[2];
// çıktı klasörü zorunlu: argümansız koşu depo kökünde "undefined/" klasörüne yazıyordu (13 Eki ölçümü)
if (!OUT) { console.error('kullanım: node test/kanit/zincir-onizleme/olc.mjs <çıktı-klasörü>'); process.exit(2); }
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
const rb = gorunur(readFileSync(K + '/beyin/index.html', 'utf8')), ci = gorunur(readFileSync(K + '/tools/kur/pb2_katman.src.css', 'utf8'));
const IZIN = [...new Set([...hexler(rb), ...hexler(ci), 'F3F3F0', '111111', '6E6D68'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')))];
const { srv, U } = await sunucu(); const b = await chromium.launch(); const rapor = { url: U + '/zincir', olcum: [] };
for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema }); const p = await c.newPage();
  const dis = [], hata = [], yanit = {};
  p.on('request', r => { const u = r.url(); if (!u.startsWith(U)) dis.push(u); });
  p.on('response', r => { yanit[r.url().replace(U, '')] = r.status(); });
  p.on('console', m => { if (m.type() === 'error') hata.push(m.text()); }); p.on('pageerror', e => hata.push(String(e)));
  await p.goto(U + '/zincir', { waitUntil: 'load' });
  for (const d of await p.$$('details')) await d.evaluate(e => e.open = true);
  await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; } await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); });
  await p.waitForTimeout(400);
  const r = await p.evaluate((IZ) => {
    const IZS = new Set(IZ), dis = {};
    const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
    const yaz = (x, e, ne) => { if (!IZS.has(x)) { (dis[x] ||= []).length < 3 && dis[x].push(e.tagName + '.' + (e.className || '') + ' ' + ne); } };
    let siyah = 0;
    for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if (cs.display === 'none') continue; const rr = e.getBoundingClientRect(); if (rr.width < 1 || rr.height < 1) continue;
      if (!(e instanceof SVGElement)) { rgbs(cs.backgroundColor).forEach(x => yaz(x, e, 'zemin'));
        if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) rgbs(cs.color).forEach(x => yaz(x, e, 'yazı'));
        for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none') rgbs(cs['border' + k + 'Color']).forEach(x => yaz(x, e, 'kenar'));
        if (cs.boxShadow !== 'none') rgbs(cs.boxShadow).forEach(x => yaz(x, e, 'gölge')); }
      else if (e.tagName.toLowerCase() === 'polygon') { rgbs(cs.fill).forEach(x => { if (x === '0,0,0') siyah++; yaz(x, e, 'dolgu'); }); } }
    rgbs(getComputedStyle(document.body).backgroundColor).forEach(x => yaz(x, document.body, 'body'));
    const metin = document.body.innerText;
    return { tasma: document.documentElement.scrollWidth > document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
      kirikGorsel: [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')), gorsel: document.images.length,
      izinDisi: dis, siyah, musteri: (metin.match(/müşteri/gi) || []).length, ders: (metin.match(/\bders(?!t)\w*/gi) || []).filter(x => !/^derst/i.test(x)), emdash: (metin.match(/—/g) || []).length,
      kucukDokunma: [...document.querySelectorAll('a,button,summary')].filter(a => { const q = a.getBoundingClientRect(); return q.height > 0 && q.height < 44 && !a.closest('.iz-yolu'); }).map(a => a.textContent.trim().slice(0, 30)),
      baglar: [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')))] };
  }, IZIN);
  if (tema === 'light') { await p.screenshot({ path: `${OUT}/zincir-${w}-ilk.png` }); await p.screenshot({ path: `${OUT}/zincir-${w}-tam.png`, fullPage: true }); }
  else await p.screenshot({ path: `${OUT}/zincir-${w}-koyu-ilk.png` });
  rapor.olcum.push({ w, tema, dis: dis.length, hata, ...r, gorselYanit: Object.entries(yanit).filter(([k]) => k.includes('/zincir/gorsel/')).map(([k, v]) => v) });
  await c.close(); }
// iç bağlar: 200 mü, gerçek sayfa mı (başka sayfanın kopyası değil)
const baglar = rapor.olcum[0].baglar.filter(h => h.startsWith('/'));
const ana = await (await fetch(U + '/')).text(), app = await (await fetch(U + '/app')).text();
rapor.baglar = [];
for (const h of baglar) { const r = await fetch(U + h); const t = r.status === 200 ? await r.text() : ''; rapor.baglar.push({ h, durum: r.status, title: (t.match(/<title>([^<]*)/) || [])[1] || '', kopya: h !== '/' && h !== '/app' && (t === ana || t === app) }); }
await b.close(); srv.close();
writeFileSync(`${OUT}/olcum.json`, JSON.stringify(rapor, null, 1));
for (const o of rapor.olcum) console.log(o.w, o.tema, 'dış', o.dis, 'hata', o.hata.length, 'taşma', o.tasma, o.sw, 'görsel', o.gorsel, 'kırık', o.kirikGorsel.length, 'izinDışı', JSON.stringify(o.izinDisi), 'siyah', o.siyah, 'müşteri', o.musteri, 'ders', o.ders.join(','), 'emdash', o.emdash, 'küçük', o.kucukDokunma.length, JSON.stringify(o.kucukDokunma.slice(0,5)));
for (const x of rapor.baglar) console.log(x.durum, x.kopya ? 'KOPYA' : '', x.h, '·', x.title.slice(0, 60));

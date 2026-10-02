// sss-ajan kanıtı (E dalgası, madde 19): ekran 375 + 1280 (açık + koyu) · görünen renk ölçümü (fr.mjs ile aynı OLC kuralı) · iç bağlantılar
//   (200 + gerçek sayfa, sahte 200 = başka sayfanın kopyası) · yatay taşma · sayfa hatası · EN dil anahtarında SSS.
//   Önce: python3 tools/kur/kur_sss_ajan.py --onizle <EK>   ·   sonra: TEK_EK=<EK> KANIT=<klasör> node tools/kur/sss_ajan_ekran.mjs
//   Ana sayfa yalnız KOPYA ile açılır (TEK_EK, adres /index.html: srv.mjs ek klasörü '/' için okumaz): index.html'e yazılmaz. Rewrite'lı dış veri uçları (hareket.json) yerelde yok → canlıya yalnız GET.
import { chromium, sunucu, K } from './tek_fark/srv.mjs';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
const KANIT = process.env.KANIT || join(K, 'tools/kur/parca/kanit/sss-ajan');
mkdirSync(KANIT, { recursive: true });
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
let rb; try { rb = execSync(`git -C "${K}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { rb = execSync('git -C "/Users/thereader/Documents/$/Recla" show eeab1bc3:beyin/index.html', { maxBuffer: 1 << 26 }).toString(); }
const IZIN = [...new Set([...hexler(gorunur(rb)), ...hexler(gorunur(readFileSync(K + '/tools/kur/pb2_katman.src.css', 'utf8'))), 'F3F3F0', '111111', '6E6D68'])]
  .map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(','));
// fr.mjs OLC'nin aynısı, kök seçilebilir (ana sayfada yalnız #sss bölümü ölçülür: öteki bölümler e-anasayfa işçisinin)
const OLC = ([IZIN_L, kokSec]) => { const IZ = new Set(IZIN_L), dis = {}; let siyah = 0;
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const ad = e => e.tagName.toLowerCase() + (e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0].slice(0, 20) : '');
  const yaz = (rgb, e, ne) => { if (rgb === '0,0,0') siyah++; if (IZ.has(rgb)) return; (dis[rgb] ||= { say: 0, ornek: [] }).say++; if (dis[rgb].ornek.length < 3) dis[rgb].ornek.push(ad(e) + ' ' + ne); };
  const kok = document.querySelector(kokSec); if (!kok) return { yok: 1 };
  for (const e of [kok, ...kok.querySelectorAll('*')]) { if (!gor(e)) continue; const cs = getComputedStyle(e);
    if (!(e instanceof SVGElement)) { for (const x of rgbs(cs.backgroundColor)) yaz(x, e, 'zemin');
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const x of rgbs(cs.color)) yaz(x, e, 'yazı');
      for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none') for (const x of rgbs(cs['border' + k + 'Color'])) yaz(x, e, 'kenar');
      if (cs.boxShadow !== 'none') for (const x of rgbs(cs.boxShadow)) yaz(x, e, 'gölge'); } }
  return { dis, siyah }; };
const hex = k => '#' + k.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();

const { srv, U } = await sunucu(); const b = await chromium.launch(); const sonuc = { ekran: [], renk: {}, bag: [], hata: [], tasma: [], en: null };
const SAYFA = [['ana', '/index.html', '#sss'], ['developers', '/developers', 'main']];
for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: tema, deviceScaleFactor: 1 }); const p = await c.newPage();
  p.on('pageerror', x => sonuc.hata.push(`${w}${tema[0]} ${x.message}`));
  for (const [ad, yol, kokSec] of SAYFA) {
    await p.goto(U + yol, { waitUntil: 'load' }); await p.waitForTimeout(900);
    if (ad === 'ana') { await p.evaluate(() => { const s = document.querySelector('#sss'); s.querySelector('details').open = true; s.scrollIntoView({ block: 'start' }); }); await p.waitForTimeout(300); }
    const tas = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (tas > 0) sonuc.tasma.push(`${ad} ${w}${tema[0]} +${tas}px`);
    const dosya = `${ad}-${w}-${tema === 'dark' ? 'koyu' : 'acik'}.png`;
    if (ad === 'ana') await p.locator('#sss').screenshot({ path: join(KANIT, dosya) }); else await p.screenshot({ path: join(KANIT, dosya), fullPage: true });
    sonuc.ekran.push(dosya);
    const r = await p.evaluate(OLC, [IZIN, kokSec]);
    for (const [k, v] of Object.entries(r.dis || {})) { const s = (sonuc.renk[hex(k)] ||= { say: 0, ornek: new Set() }); s.say += v.say; v.ornek.forEach(o => s.ornek.add(`${ad} ${w}${tema[0]} ${o}`)); }
    if (r.siyah) sonuc.hata.push(`${ad} ${w}${tema[0]} görünen siyah ${r.siyah}`);
  }
  await c.close(); }
// iç bağlantılar: SSS bölümü + /developers main
const c = await b.newContext(); const p = await c.newPage(); const govde = {};
const al = async y => { const r = await p.request.get(y.startsWith('http') ? y : U + y, { maxRedirects: 0 }); return { s: r.status(), t: await r.text() }; };
const ana = (await al('/')).t;
for (const [ad, yol, kokSec] of SAYFA) { await p.goto(U + yol); const hrefs = await p.$$eval(kokSec + ' a[href]', a => [...new Set(a.map(x => x.getAttribute('href')))]);
  for (const h of hrefs) { const [y, cip] = h.split('#'); let r, not = '';
    // vercel.json'da dış veri kaynağına rewrite'lı yol (hareket.json): yerel sunucuda yok, canlı recla.app'e yalnız GET
    const dis = JSON.parse(readFileSync(K + '/vercel.json', 'utf8')).rewrites.filter(r => r.destination.startsWith('https://')).map(r => r.source);
    if (h.startsWith('https://recla.app/')) { r = await al(h); not = 'canlı GET'; }
    else if (dis.includes(y)) { r = await al('https://recla.app' + y); not = 'rewrite → canlı GET'; }
    else if (h.startsWith('/')) r = await al(y || '/'); else { sonuc.bag.push({ ad, h, s: 'dış', not: 'atlandı' }); continue; }
    let sahte = (y && y !== '/' && r.t === ana) ? 'SAHTE 200 (ana sayfanın kopyası)' : '';
    if (cip && r.s === 200 && !new RegExp(`id="${cip}"`).test(r.t)) sahte = `çapa #${cip} yok`;
    sonuc.bag.push({ ad, h, s: r.s, not: [not, sahte].filter(Boolean).join(' · ') }); } }
// EN dil anahtarı: SSS 1. cevap + tarih
await p.goto(U + '/index.html'); await p.evaluate(() => { try { localStorage.setItem('rc-dil', 'en'); } catch (e) {} }); await p.goto(U + '/index.html'); await p.waitForTimeout(600);
sonuc.en = await p.evaluate(() => { const s = document.querySelector('#sss'); return { cevap1: s.querySelector('.cevap span').textContent, tarih: s.querySelector('time').textContent, on: s.querySelector('.sss-tarih span').textContent }; });
// Kaynak İzi çipleri bağlandı mı (okunur etiket = sözlük anahtarı; bağlanmamış çip = kırık iz)
sonuc.cip = {};
for (const [ad, yol, kokSec] of SAYFA) { await p.goto(U + yol); await p.waitForTimeout(400);
  sonuc.cip[ad] = await p.evaluate(s => { const c = [...document.querySelectorAll(s + ' code.k')]; return { toplam: c.length, bagsiz: c.filter(x => !x.getAttribute('data-id')).map(x => x.textContent) }; }, kokSec);
  if (sonuc.cip[ad].bagsiz.length) sonuc.hata.push(`${ad} bağlanmamış Kaynak İzi: ${sonuc.cip[ad].bagsiz.join(', ')}`); }
await c.close(); await b.close(); srv.close();
const renk = Object.entries(sonuc.renk).map(([k, v]) => ({ hex: k, say: v.say, ornek: [...v.ornek].slice(0, 4) }));
const bagKotu = sonuc.bag.filter(x => x.s !== 'dış' && (x.s !== 200 || /SAHTE|yok/.test(x.not)));
writeFileSync(join(KANIT, 'olcum.json'), JSON.stringify({ ...sonuc, renk, bagKotu: bagKotu.length }, null, 1));
console.log(`ekran ${sonuc.ekran.length} · izin dışı renk ${renk.length} tür${renk.length ? ': ' + renk.map(r => r.hex + '×' + r.say + ' (' + r.ornek[0] + ')').join(' | ') : ''}`);
console.log(`bağlantı ${sonuc.bag.length} · kötü ${bagKotu.length}${bagKotu.length ? ': ' + JSON.stringify(bagKotu) : ''} · taşma ${sonuc.tasma.length} ${sonuc.tasma.join(' ')} · sayfa hatası ${sonuc.hata.length} ${sonuc.hata.slice(0, 3).join(' | ')}`);
console.log('EN', JSON.stringify(sonuc.en)); console.log('Kaynak İzi', JSON.stringify(sonuc.cip));
process.exit(renk.length || bagKotu.length || sonuc.tasma.length || sonuc.hata.length ? 1 : 0);

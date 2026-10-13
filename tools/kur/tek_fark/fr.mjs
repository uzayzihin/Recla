// C4 · F3 tam renk kapısı (şef Recla Move [d03005] 2 Eki · A denetçisi 3. tur C4): /app'in görünen HER rengi — doygunluk süzgeci yok — iki kaynağın
//   birinde: Recla Beyni @eeab1bc3 beyin/index.html hex'leri ∪ Claude iPhone ölçümü (tools/kur/pb2_katman.src.css hex'leri + #F3F3F0 · #111111 · #6E6D68).
//   Ölçülen: zemin · doğrudan metni olan öğenin yazısı · kenar (genişlik > 0) · gölge renkleri · svg şekillerinin dolgusu (boyalı: fill ≠ none, saydam değil,
//   alanı > 0) ve çizgisi. Saydamlık (rgba) kaynak rengin saydamı sayılır (rgb kısmı kümede olmalı). /app 47 ekran × 375/1280 × açık/koyu.
//   Siyah #000000 svg dolgusu ayrıca sayılır (C4: boyalı siyah dolgu jetona/currentColor'a bağlanır → 0).
// Kırmızı örnek: TEK_KOK=<2580a33a> → #2B2A28 · #8E8E93 · #1C1C1E · #636366 · #555555 · #3B3B3B bulunmalı (--kirmizi);
//   C6: TEK_KOK=<9aacc462> → görünen siyah #000000 (ada · rgba(0,0,0,a) gölge/perde) > 0 bulunmalı (--kirmizi-siyah).
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// 13 Eki (fix/ci-hermetik): --izin tarayıcı istemez; srv.mjs (playwright) yalnız ölçüm yolunda yüklenir. Önce statik içe aktarmaydı →
// playwright'sız makinede (CI) izin kümesi de basılamıyordu (run 38323194495: kars-duragan · tek-kars · e-kucuk-sayfa). K, srv.mjs ile aynı.
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
import { execSync } from 'node:child_process';
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
let rb; try { rb = execSync(`git -C "${K}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { rb = execSync('git -C "/Users/thereader/Documents/$/Recla-wt/tek-prototip" show eeab1bc3:beyin/index.html', { maxBuffer: 1 << 26 }).toString(); }
// C6 (A denetçisi 4. tur · şef [2480c3]): yalnız GÖRÜNEN renkler kaynak sayılır — <mask> · <clipPath> · <defs> · <symbol> içindeki renkler saydamlık/şekil
//   bilgisidir (maskede siyah = saydam), izin kümesine girmez. Recla Beyni'nde #000 yalnız robot simgesinin mask dolgusunda.
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
rb = gorunur(rb);
const ci = gorunur(readFileSync(K + '/tools/kur/pb2_katman.src.css', 'utf8'));
const IZIN = new Set([...hexler(rb), ...hexler(ci), 'F3F3F0', '111111', '6E6D68'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')));
const KIRMIZI6 = ['2B2A28', '8E8E93', '1C1C1E', '636366', '555555', '3B3B3B'];
if (process.argv.includes('--izin')) { console.log([...IZIN].map(k => '#' + k.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase()).sort().join(' ')); process.exit(0); }
const { chromium, sunucu } = await import('./srv.mjs');
const ser = readFileSync(K + '/prototip/serit.js', 'utf8');
// B43 (birleştirici): --yol /yatirimci → o sayfa tek ekran, görünüm sayfa boyuna uzatılır (bütün sayfa ölçülür); izin kümesi aynı
const YOL = process.argv.includes('--yol') ? process.argv[process.argv.indexOf('--yol') + 1] : '';
const ekran = YOL ? [''] : [...new Set(['', ...[...ser.matchAll(/\["[^"]+","([abc](?:-[a-z0-9]+)*)"\]/g)].map(m => m[1])])];
if (!YOL && ekran.length < 2) { console.log('DURDU · /app iç ekran listesi boş (prototip/serit.js harita.app) · ölçüm kör'); process.exit(1); }
const OLC = IZIN_L => { const IZ = new Set(IZIN_L), dis = {}, siyah = [];
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const ad = e => e.tagName.toLowerCase() + (e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0].slice(0, 20) : '');
  const yaz = (rgb, e, ne) => { if (IZ.has(rgb)) return; (dis[rgb] ||= { say: 0, ornek: new Set() }).say++; if (dis[rgb].ornek.size < 3) dis[rgb].ornek.add(ad(e) + ' ' + ne); };
  for (const e of document.querySelectorAll('body *')) {
    if (!gor(e)) continue; const cs = getComputedStyle(e), svgSekil = e instanceof SVGGeometryElement || e.tagName.toLowerCase() === 'text';
    if (!(e instanceof SVGElement)) { for (const x of rgbs(cs.backgroundColor)) yaz(x, e, 'zemin');
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const x of rgbs(cs.color)) yaz(x, e, 'yazı');
      for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none') for (const x of rgbs(cs['border' + k + 'Color'])) yaz(x, e, 'kenar');
      if (cs.boxShadow !== 'none') for (const x of rgbs(cs.boxShadow)) yaz(x, e, 'gölge'); }
    if (svgSekil) { let alan = 0; try { const b = e.getBBox(); alan = b.width * b.height; } catch {}
      if (cs.fill !== 'none' && +cs.fillOpacity > 0 && alan > 0) for (const x of rgbs(cs.fill)) { if (x === '0,0,0') siyah.push(ad(e)); yaz(x, e, 'dolgu'); }
      if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && +cs.strokeOpacity > 0) for (const x of rgbs(cs.stroke)) yaz(x, e, 'çizgi'); } }
  return { dis: Object.fromEntries(Object.entries(dis).map(([k, v]) => [k, { say: v.say, ornek: [...v.ornek] }])), siyah: siyah.length, siyahOrnek: [...new Set(siyah)].slice(0, 4) }; };
const { srv, U } = await sunucu(); const b = await chromium.launch(); const top = {}; let siyah = 0, yuk = 0; const siyahOrnek = new Set();
for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema }); const p = await c.newPage();  // --yol: her ekranda görünüm yeniden uzatılır
  for (const e of ekran) { await p.goto('about:blank'); await p.goto(U + (YOL || '/app') + (e ? '#' + e : '')); await p.waitForTimeout(1100); yuk++;
    if (YOL) { const h = await p.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000)); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(7000); }  // açılış akışı (~6 sn) bitsin: geçiş ara rengi ölçülmez
    const r = await p.evaluate(OLC, [...IZIN]); siyah += r.siyah; r.siyahOrnek.forEach(x => siyahOrnek.add(x));
    for (const [k, v] of Object.entries(r.dis)) { (top[k] ||= { say: 0, ornek: new Set(), yer: new Set() }); top[k].say += v.say; v.ornek.forEach(x => top[k].ornek.size < 4 && top[k].ornek.add(x)); top[k].yer.size < 4 && top[k].yer.add(`${w}${tema === 'dark' ? 'k' : 'a'} #${e || '-'}`); } }
  await c.close(); }
await b.close(); srv.close();
const hex = k => '#' + k.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
for (const [k, v] of Object.entries(top).sort((x, y) => y[1].say - x[1].say)) console.log('✗', hex(k), v.say, [...v.ornek].join(' | '), '·', [...v.yer].join(' '));
console.log(`siyah svg dolgu (boyalı) ${siyah}${siyah ? ': ' + [...siyahOrnek].slice(0, 6).join(' | ') : ''}`);
const kalan = Object.keys(top).length; console.log(`yükleme ${yuk} · izin dışı renk ${kalan} tür · kayıt ${Object.values(top).reduce((a, x) => a + x.say, 0)}`);
// --kirmizi: kırmızı örnek sınaması — eski ağaçta (TEK_KOK) C4'ün altı tonunun HEPSİ bulunmalı (kapı kör değil)
if (process.argv.includes('--kirmizi-siyah')) { const n = top['0,0,0'] ? top['0,0,0'].say : 0; console.log(`kırmızı örnek C6: görünen siyah ${n} kayıt`); process.exit(n > 0 ? 0 : 1); }
if (process.argv.includes('--kirmizi')) { const bul = KIRMIZI6.filter(h => Object.keys(top).some(k => hex(k) === '#' + h)); console.log(`kırmızı örnek: C4 altı tonun ${bul.length}/6'sı bulundu (${bul.map(h => '#' + h).join(' ')})`); process.exit(bul.length === 6 ? 0 : 1); }
process.exit(kalan || siyah ? 1 : 0);

// S6-2 (SONUC S6 · dogrula:gezinme:3[1] · anayasa S6 "her yerde her yeri gezebilmeliyim" · S13 "Recla nın logosu bizim üçgen … yatay üçgen")
// /pb karşılaştırma kopyasında üst çubuk logosu ve çekmecenin başındaki "Recla → /" satırı, P/app çekmecesiyle aynı davranış. YALNIZ PROTOTİP.
// Kök neden (ölçüldü): /pb gövdesi P4 v2 tabanı; ana ekran başlığı düz "Recla" yazısı (üçgen yok) → 375'te üst çubukta logo 0 (geniş ekran
//   üst çubuğu .app-ust 640 px altında gizli). Çekmecenin başı iş seçici + Ara; "Recla → /" satırı yalnız TEK /app'e basılmıştı (kur_tek_app).
// Ölçüt (liste35 S6-2): P/pb ve P/app · 375×812 · 1280×812 × açık/koyu · ilk açılış (2,6 sn: açılış perdesi ~2 sn):
//   (1) görünür her üst çubukta (telefon: cihazın en üstteki .nav'ı · geniş ekran: sayfa üst çubuğu .app-ust + cihazın .nav'ı) üçgen logo:
//       genişlik ve yükseklik > 0, çubuğun içinde, üstü örtülü değil (elementFromPoint) ve ekranda boyalı (logo renginde piksel > 0; tuval/sözde öğe
//       DOM taramasına görünmez, piksel şart).
//   (2) ≡ tek gerçek dokunuş (375: touchscreen.tap · 1280: mouse.click, merkezde elementFromPoint düğmenin kendisi) → .cekmece.acik.
//   (3) çekmecede görünür ilk etkileşimli öğe (üstten) a[href="/"] "Recla" (üçgen logolu); tek gerçek dokunuşla / açılır, belge yanıtı 200.
//   (4) P/app çekmecesiyle aynı davranış: iki sayfada ilk satır aynı (etiket · href · logo), dokunuş sayısı aynı (≡ + Recla = 2).
// Kör ölçüm → DURUR (çıkış 1): üst çubuk ya da ≡ bulunamazsa, tıklama zaman aşımına düşerse.
// node tools/kur/tek_pb_gezin.mjs [çıktı.json] · önizleme: TEK_ORIGIN=https://recla-git-prototip-tek-uzayzihin.vercel.app · başka ağaç: TEK_KOK=<kök>
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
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
const b = await chromium.launch();
const VP = [[375, 812], [1280, 812]], TEMA = ['light', 'dark'], SAYFA = ['/pb', '/app'];

// sayfanın içinde: görünür üst çubuklar ve içlerindeki üçgen logo adayları (sözde öğe ::before clip-path üçgeni · svg polygon 2,1 2,4 5,4)
const UST = () => {
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false; } return true; };
  const ustte = e => { const r = e.getBoundingClientRect(); const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (e.contains(u) || u.contains(e)); };
  const cubuk = [];
  const au = document.querySelector('header.app-ust'); if (au && gor(au)) cubuk.push({ ad: 'sayfa üst çubuğu (.app-ust)', e: au });
  // cihazın en üstteki (görünür, üstü örtülmemiş) sayfa başlığı
  const nv = [...document.querySelectorAll('.cihaz .sayfa > header.nav')].filter(e => gor(e) && ustte(e.querySelector('.nav-baslik') || e));
  if (nv.length) cubuk.push({ ad: 'cihaz üst çubuğu (.nav)', e: nv[nv.length - 1] });
  const rgb = s => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(s); if (m) return [+m[1], +m[2], +m[3]]; const c = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(s); return c ? [c[1] * 255, c[2] * 255, c[3] * 255].map(Math.round) : null; };
  return cubuk.map(({ ad, e }) => {
    const aday = [];
    for (const x of e.querySelectorAll('*')) {
      if (!gor(x)) continue;
      const ps = getComputedStyle(x, '::before');
      if (ps.content && ps.content !== 'none' && ps.display !== 'none' && /polygon/.test(ps.clipPath)) {
        const r = x.getBoundingClientRect(); const w = parseFloat(ps.width) || 0, hh = parseFloat(ps.height) || 0;
        aday.push({ tur: '::before', sinif: x.className, w, h: hh, renk: rgb(ps.backgroundColor), kutu: { x: r.left, y: r.top, w: Math.max(w, 1) + 2, h: r.height }, ustte: ustte(x) });
      }
      if (x.tagName.toLowerCase() === 'svg' && x.querySelector('polygon[points="2,1 2,4 5,4"]')) {
        const r = x.getBoundingClientRect();
        aday.push({ tur: 'svg', sinif: x.getAttribute('class') || x.parentElement.className, w: r.width, h: r.height, renk: rgb(getComputedStyle(x).color), kutu: { x: r.left, y: r.top, w: r.width, h: r.height }, ustte: ustte(x) });
      }
    }
    const r = e.getBoundingClientRect();
    return { ad, cubuk: { x: r.left, y: r.top, w: r.width, h: r.height }, baslik: (e.querySelector('.nav-baslik, .orta') || e).innerText.replace(/\s+/g, ' ').trim().slice(0, 40), aday };
  });
};
// çekmecede üstten ilk görünür etkileşimli öğe
const CEK = () => {
  const c = document.querySelector('.cekmece'); if (!c) return { var: false };
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false; } return true; };
  const ogeler = [...c.querySelectorAll('a[href], button, [role="button"]')].filter(gor)
    .map(e => ({ e, r: e.getBoundingClientRect() })).sort((a, z) => a.r.top - z.r.top || a.r.left - z.r.left);
  const ilk = ogeler[0];
  if (!ilk) return { var: true, acik: c.classList.contains('acik'), ilk: null };
  const u = document.elementFromPoint(ilk.r.left + ilk.r.width / 2, ilk.r.top + ilk.r.height / 2);
  return { var: true, acik: c.classList.contains('acik'), sira: ogeler.slice(0, 4).map(o => (o.e.getAttribute('aria-label') || o.e.textContent).replace(/\s+/g, ' ').trim().slice(0, 32)),
    ilk: { etiket: ilk.e.textContent.replace(/\s+/g, ' ').trim(), aria: ilk.e.getAttribute('aria-label'), href: ilk.e.getAttribute('href'), etiket_adi: ilk.e.tagName.toLowerCase(),
      ucgen: !!ilk.e.querySelector('svg polygon[points="2,1 2,4 5,4"]'), x: ilk.r.left + ilk.r.width / 2, y: ilk.r.top + ilk.r.height / 2, w: ilk.r.width, h: ilk.r.height, ustte: !!u && ilk.e.contains(u) } };
};

const sonuc = { olcut: [], hata: [], kor: [] };
const dokun = async (p, vp, x, y) => { if (vp[0] < 768) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); };
// logo renginde piksel sayısı (ekran görüntüsünden): sözde öğe ve svg DOM taramasında "var" görünüp boyanmamış olabilir
async function boyali(p, a) {
  if (!a.renk || a.w <= 0 || a.h <= 0) return 0;
  const k = { x: Math.max(0, Math.floor(a.kutu.x)), y: Math.max(0, Math.floor(a.kutu.y)), width: Math.max(1, Math.ceil(a.kutu.w)), height: Math.max(1, Math.ceil(a.kutu.h)) };
  const png = await p.screenshot({ clip: k });
  const cz = await p.evaluate(async ([b64, renk]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - renk[0]) + Math.abs(d[i + 1] - renk[1]) + Math.abs(d[i + 2] - renk[2]) < 60) n++;
    return n;
  }, [png.toString('base64'), a.renk]);
  return cz;
}

for (const s of SAYFA) for (const vp of VP) for (const t of TEMA) {
  const c = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, colorScheme: t, isMobile: vp[0] < 768, hasTouch: vp[0] < 768 });
  const p = await c.newPage(); p.on('pageerror', e => sonuc.hata.push(`${s} ${vp.join('×')} ${t} ` + String(e).slice(0, 160)));
  await p.goto('about:blank'); await p.goto(O + s, { waitUntil: 'load' }); await p.waitForTimeout(2600);
  const hal = `${s} ${vp.join('×')} ${t}`;
  // (1) üst çubuk logosu
  const ust = await p.evaluate(UST);
  if (!ust.length) sonuc.kor.push(`${hal}: üst çubuk bulunamadı`);
  for (const u of ust) for (const a of u.aday) a.boyali_piksel = await boyali(p, a);
  const logo = ust.map(u => { const en = u.aday.filter(a => a.w > 0 && a.h > 0 && a.ustte && a.boyali_piksel > 0);
    return { cubuk: u.ad, baslik: u.baslik, logo: en.length ? { tur: en[0].tur, sinif: en[0].sinif, w: en[0].w, h: en[0].h, piksel: en[0].boyali_piksel } : null, aday: u.aday.length }; });
  const logo_tamam = logo.length > 0 && logo.every(x => x.logo);
  // (2) ≡ tek dokunuş
  const men = await p.evaluate(gen => {
    const e = gen ? document.querySelector('header.app-ust [data-app-ust="menu"]') : [...document.querySelectorAll('.cihaz .nav-dugme[aria-label="Menüyü aç"]')].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!e) return null; const r = e.getBoundingClientRect(); const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, ustte: !!u && e.contains(u), ust: u ? (u.className || u.tagName) + '' : null };
  }, vp[0] >= 640);
  let cek = null, git = null;
  if (!men) sonuc.kor.push(`${hal}: ≡ bulunamadı`);
  else {
    await dokun(p, vp, men.x, men.y); await p.waitForTimeout(700);
    cek = await p.evaluate(CEK);
    // (3) ilk satır tek dokunuş → /
    if (cek.ilk && cek.ilk.href === '/') {
      const bekle = p.waitForResponse(r => r.request().resourceType() === 'document' && new URL(r.url()).pathname === '/', { timeout: 8000 }).catch(() => null);
      await dokun(p, vp, cek.ilk.x, cek.ilk.y);
      const yan = await bekle; await p.waitForURL(u => new URL(u).pathname === '/', { timeout: 8000 }).catch(() => {}); await p.waitForLoadState('load').catch(() => {});
      git = { durum: yan ? yan.status() : null, adres: new URL(p.url()).pathname };
    }
  }
  await c.close();
  const cek_tamam = !!(men && men.ustte && cek && cek.acik);
  const recla_tamam = !!(cek && cek.ilk && cek.ilk.href === '/' && cek.ilk.etiket === 'Recla' && cek.ilk.ucgen && cek.ilk.ustte && cek.ilk.h >= 44 && git && git.durum === 200 && git.adres === '/');
  sonuc.olcut.push({ sayfa: s, vp: vp.join('×'), tema: t, gecti: logo_tamam && cek_tamam && recla_tamam, logo_tamam, cek_tamam, recla_tamam, logo, menu: men, cekmece: cek && { acik: cek.acik, sira: cek.sira, ilk: cek.ilk }, git });
}
// (4) P/app ile aynı davranış: ilk satır (etiket · href · logo) ve dokunuş sayısı iki sayfada aynı
const esit = [];
for (const vp of VP) for (const t of TEMA) {
  const [a, z] = ['/pb', '/app'].map(s => sonuc.olcut.find(x => x.sayfa === s && x.vp === vp.join('×') && x.tema === t));
  const imza = x => x && x.cekmece && x.cekmece.ilk ? [x.cekmece.ilk.etiket, x.cekmece.ilk.href, x.cekmece.ilk.aria, x.cekmece.ilk.ucgen, x.git && x.git.durum].join('|') : null;
  esit.push({ vp: vp.join('×'), tema: t, pb: imza(a), app: imza(z), ayni: !!imza(a) && imza(a) === imza(z) });
}
const ok = sonuc.olcut.filter(x => x.gecti).length, ek = esit.filter(x => x.ayni).length;
const ozet = { koken: O, olcut: `${ok}/${sonuc.olcut.length}`, app_ile_ayni: `${ek}/${esit.length}`,
  pb_logo_yok: sonuc.olcut.filter(x => x.sayfa === '/pb' && !x.logo_tamam).map(x => x.vp + ' ' + x.tema),
  pb_recla_satiri_yok: sonuc.olcut.filter(x => x.sayfa === '/pb' && !x.recla_tamam).map(x => x.vp + ' ' + x.tema),
  sayfa_hatasi: sonuc.hata.length, kor: sonuc.kor.length };
writeFileSync(process.argv[2] || join(K, '..', 'tek-pb-gezin.json'), JSON.stringify({ ozet, esit, ...sonuc }, null, 1));
console.log(JSON.stringify(ozet));
for (const x of sonuc.olcut) console.log(x.gecti ? '✓' : '✗', x.sayfa, x.vp, x.tema, JSON.stringify({ logo: x.logo.map(l => l.cubuk + ':' + (l.logo ? `${l.logo.tur} ${l.logo.w}×${l.logo.h} px ${l.logo.piksel}` : '0')), menu_ustte: x.menu && x.menu.ustte, acik: x.cekmece && x.cekmece.acik, ilk: x.cekmece && x.cekmece.sira, git: x.git }));
for (const x of esit) console.log(x.ayni ? '✓' : '✗', 'P/app ile aynı', x.vp, x.tema, x.pb, '↔', x.app);
for (const x of sonuc.kor) console.log('KÖR', x);
for (const x of [...new Set(sonuc.hata)]) console.log('HATA', x);
await b.close(); srv.close();
process.exit(ok === sonuc.olcut.length && ek === esit.length && !sonuc.kor.length && !sonuc.hata.length ? 0 : 1);

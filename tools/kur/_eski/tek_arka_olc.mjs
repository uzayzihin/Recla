// ARKA ROBOTLAR · yalnız hareket anında + onaylı logo (fiş 20261003-0313 · kullanıcı 03:1x "sayfalar ekranlar o sirada kaydirilmiyorsa yok olmalilar
//   direkt hic hissedilmemeliler / sadece kayaerken ya da sayfa yuklenirken degistirirken hissedilsinler" · "direkt secilen logoyu kullanmalisin
//   her yerde malzeme olarak") · S5 · kural 12 · YALNIZ PROTOTİP
// Her sayfa × 375/1280 × açık/koyu:
// (1) BOŞTA (yükten 4,2 sn sonra): görünür robot 0 (tuval visibility hidden ya da opacity 0 → 0; açıksa boyalı robot kutusu sayılır) · 1,5 sn'de kare 0 ·
//     tuval sabit, tıklama almaz, z -1 (ya da /app'te .ekranlar + 1) · /robots/hareket.json isteği ≤ izin, düşen 0
// (2) YÜKLEME: açılıştan 2,5 sn içinde 100 ms'de bir örnek → görünür robot en çok > 0 (boş yer varsa) · bilgi
// (3) KAYDIRIRKEN (gerçek tekerlek, pencere ya da iç ekran): görünür robot en çok > 0 · boyalı pikselin DOLU hücre üstüne düşeni (yazı/düğme/kart) ·
//     tutma (kaydırma olayı sürerken içerik durağan) ekran görüntüsü: robot kutusunda tuval açık ↔ gizli farklı (görünür) ve tuval gizliyken kutu tek
//     renk (altı boş) + kutuda düğme 0
// (4) KAYDIRMA SONRASI (son kaydırmadan ~1 sn): görünür robot 0 · tuval boş · 1 sn'de kare 0
// (5) LOGO: kaydırırken arka tuvaline drawImage kaynağı yalnız /prototip/recla-logo-ana.svg (> 0) · elle çizim çağrısı (fill · stroke · fillRect ·
//     strokeRect · roundRect · arc · ellipse · lineTo · bezierCurveTo · quadraticCurveTo) 0 · bant (.bb) tuvallerinde roundRect 0 + logo çizimi > 0 · yayındaki dosya
//     Bilinc/recla/marka/logo-ana/recla-logo-ana.svg ile bayt eşit
// (6) HAREKET AZALTMA: yükleme + kaydırma boyunca görünür robot 0
// (7) GEÇİŞ: ana sayfada aynı kökenli bağlantı tıklaması (gezinme ölçerde durdurulur) → görünür > 0, ~1,6 sn sonra 0
// (8) /app: menü (ekran geçişi) → görünür > 0, sonra 0 · yazı kutusuna yazma → görünür 0 (tetik değil) · geçişte dolu üstü boyalı piksel
// (9) ölçerin kendi kırmızısı: boşta tuvale el ile 40 px kutu basılıp açılınca görünür ≥ 1 çıkmalı · yazı satırı kutusu 'tek renk' DEĞİL çıkmalı
// Bantlar: (10) veri yok · (11) renk · (13) 'müşteri' 0 · (14) eski kayıt · kural 12 fikstürleri (kanca yer[].canli) değişmedi.
// Çıkış 1: herhangi biri tutmazsa. node tools/kur/tek_arka_olc.mjs [çıktı.json] · TEK_URL (önizleme) ya da yerel ağaç (TEK_KOK) · ARKA_KARE=<klasör> ekran dizisi
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let y = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (y === '/app') y = '/app/index.html'; let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html'); else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const U = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const KUME = ['organizasyon', 'site', 'satis', 'kurulum', 'musteri-bulma', 'birlestirme', 'yayin', 'akis'];
const sayac = { robot: Object.fromEntries(KUME.map((k, i) => [k, [97, 87, 0, 16, 0, 43, 15, 118][i]])) };
const iso = ms => new Date(Date.now() - ms).toISOString().replace(/\.\d+Z$/, '+00:00');
const FIKSTUR = { yok: null, eski: { son: [{ robot: 'akis', zaman: iso(3 * 3600e3), sonuc: 'basarili', tr: 'x', en: 'x' }], sayac }, taze: { son: [{ robot: 'akis', zaman: iso(60e3), sonuc: 'basarili', tr: 'x', en: 'x' }, { robot: 'site', zaman: iso(3 * 3600e3), sonuc: 'basarili', tr: 'x', en: 'x' }], sayac } };
// sayfanın kendi satır içi canlı okuyucusu katman betiğinden önce (ayrıştırma sırasında) koşuyorsa paylaşılan isteğe katılamaz (robots.html:733 yenile())
const ISTEK_IZIN = { '/robots': 2 };
const b = await chromium.launch(); const sonuc = []; let kotu = 0;
const an = await b.newPage();   // piksel çözücü (ölçülen sayfada tuval/rAF açmamak için ayrı sayfa)
async function piksel(buf) { return an.evaluate(async b64 => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
  const c = new OffscreenCanvas(bm.width, bm.height), x = c.getContext('2d'); x.drawImage(bm, 0, 0); return Array.from(x.getImageData(0, 0, bm.width, bm.height).data); }, buf.toString('base64')); }
function tekRenk(px) { const say = new Map(); for (let i = 0; i < px.length; i += 4) { const k = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; say.set(k, (say.get(k) || 0) + 1); }
  let mod = 0, n = 0; for (const [k, v] of say) if (v > n) { n = v; mod = k; } const r = mod >> 16, g = (mod >> 8) & 255, bb = mod & 255; let kirli = 0;
  for (let i = 0; i < px.length; i += 4) if (Math.max(Math.abs(px[i] - r), Math.abs(px[i + 1] - g), Math.abs(px[i + 2] - bb)) > 12) kirli++; return kirli; }
function fark(a, c) { let f = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - c[i]), Math.abs(a[i + 1] - c[i + 1]), Math.abs(a[i + 2] - c[i + 2])) > 12) f++; return f; }
const kirp = (r, W) => { const x = Math.max(0, Math.floor(r.x)), y = Math.max(0, Math.floor(r.y)); return { x, y, width: Math.min(W, Math.ceil(r.x + r.w)) - x, height: Math.min(812, Math.ceil(r.y + r.h)) - y }; };
const tuvalGizle = (p, g) => p.evaluate(g => { const c = document.getElementById('rc-arka'); if (!c) return; if (g) { c.__vis = c.style.visibility; c.style.visibility = 'hidden'; } else c.style.visibility = c.__vis ?? ''; }, g);
const LOGO_YOL = '/prototip/recla-logo-ana.svg', LOGO_KAYNAK = '/Users/thereader/Documents/$/Bilinc/recla/marka/logo-ana/recla-logo-ana.svg';
const EL = ['fill', 'stroke', 'fillRect', 'strokeRect', 'roundRect', 'arc', 'ellipse', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo'];
async function ac(yol, w, t, fx, o = {}) {
  const p = await b.newPage({ viewport: { width: w, height: 812 }, colorScheme: t, reducedMotion: o.az ? 'reduce' : 'no-preference' }); const h = [], ag = { istek: 0, dusen: 0 }; p.on('pageerror', e => h.push(e.message));
  p.on('requestfailed', r => { if (r.url().includes('/robots/hareket.json')) ag.dusen++; });
  await p.route('**/robots/hareket.json', r => { ag.istek++; return FIKSTUR[fx] ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIKSTUR[fx]) }) : r.fulfill({ status: 404, body: '' }); });
  await p.addInitScript(EL => { let n = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { n++; return o(f); }; window.__raf = () => n;
    // tuvale çizilen yazı DOM'da yok: fillText kancası (14 · "akış durdu" tuvalde de 0)
    const P = CanvasRenderingContext2D.prototype, ft = P.fillText; window.__tuvalYazi = new Set(); P.fillText = function (t, ...r) { window.__tuvalYazi.add(String(t)); return ft.call(this, t, ...r); };
    // (5) logo: arka tuvalinde drawImage kaynağı ve elle çizim çağrıları; bant tuvallerinde roundRect ve logo
    const C = window.__ciz = { arka: { resim: 0, logo: 0, yabanci: [], el: {} }, bant: { logo: 0, roundRect: 0 } }, logoMu = s => /\/prototip\/recla-logo-ana\.svg$/.test(s || '');
    const di = P.drawImage; P.drawImage = function (img, ...r) { const s = img && (img.currentSrc || img.src) || (img && img.tagName) || '?';
      if (this.canvas && this.canvas.id === 'rc-arka') { C.arka.resim++; if (logoMu(s)) C.arka.logo++; else if (C.arka.yabanci.length < 5) C.arka.yabanci.push(String(s).slice(-60)); } else if (logoMu(s) && this.canvas && this.canvas.closest && this.canvas.closest('.bb')) C.bant.logo++;
      return di.call(this, img, ...r); };
    for (const m of EL) { const f = P[m]; if (!f) continue; P[m] = function (...r) { if (this.canvas && this.canvas.id === 'rc-arka') C.arka.el[m] = (C.arka.el[m] || 0) + 1; else if (m === 'roundRect' && this.canvas && this.canvas.closest && this.canvas.closest('.bb')) C.bant.roundRect++; return f.apply(this, r); }; }
  }, EL);
  const t0 = Date.now(); await p.goto(U + yol, { waitUntil: 'commit' }); const acilis = [];
  // (2) yükleme: ilk 2,5 sn 100 ms'de bir görünür robot
  while (Date.now() - t0 < 2500) { acilis.push((await p.evaluate(GOR).catch(() => null))?.robot || 0); await p.waitForTimeout(100); }
  await p.waitForLoadState('load').catch(() => {}); const kalan = 4200 - (Date.now() - t0); if (kalan > 0) await p.waitForTimeout(kalan);
  return { p, h, ag, acilis };
}
// görünür robot: tuval açıksa (visibility ≠ hidden, opacity > 0) boyalı (> 20 px) robot kutusu sayısı; kutu = kancanın son karede çizdikleri (yoksa yerleşim)
const GOR = () => { const cv = document.getElementById('rc-arka'); if (!cv) return { var: false, robot: 0, boyali: 0, acik: false };
  const cs = getComputedStyle(cv), a = window.__rcArka && window.__rcArka(), acik = cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0;
  const kutu = ((a && (a.cizilen || a.yer)) || []).filter(Boolean), dpr = cv.width / Math.max(1, cv.clientWidth), d = cv.width && cv.height ? cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data : [];
  const kp = kutu.map(() => 0); let boyali = 0;
  for (let i = 3, j = 0; i < d.length; i += 4, j++) if (d[i] > 8) { boyali++; const x = (j % cv.width) / dpr, y = Math.floor(j / cv.width) / dpr; for (let k = 0; k < kutu.length; k++) { const r = kutu[k]; if (x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2) { kp[k]++; break; } } }
  const robot = acik ? (kutu.length ? kp.filter(n => n > 20).length : (boyali > 200 ? 1 : 0)) : 0;
  return { var: true, acik, opak: +cs.opacity, vis: cs.visibility, robot, boyali, hal: a && a.hal, tetik: a && a.tetik, sabit: cs.position === 'fixed', z: +cs.zIndex, tik: cs.pointerEvents, ust: !!(a && a.ust),
    ekZ: document.querySelector('.cihaz .ekranlar') ? +getComputedStyle(document.querySelector('.cihaz .ekranlar')).zIndex : null, kutu: kutu.map(({ k, x, y, w, h }) => ({ k, x, y, w, h })) }; };
// boyalı pikselin doluluk haritasında DOLU hücreye düşeni (robot yazı/düğme/kart üstünde ya da önünde)
const UCUS = () => { const cv = document.getElementById('rc-arka'); if (!cv || !window.__rcArkaHarita) return { boyali: 0, dolu: 0 }; const cs = getComputedStyle(cv);
  if (cs.visibility === 'hidden' || +cs.opacity === 0) return { boyali: 0, dolu: 0 };
  const hr = window.__rcArkaHarita(), dpr = cv.width / Math.max(1, cv.clientWidth), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let boyali = 0, dolu = 0;
  for (let i = 3, j = 0; i < d.length; i += 4, j++) if (d[i] > 8) { const x = (j % cv.width) / dpr, y = Math.floor(j / cv.width) / dpr; boyali++; if (hr.m[Math.floor(y / hr.G) * hr.cw + Math.floor(x / hr.G)] === '1') dolu++; }
  return { boyali, dolu }; };
const OLC = () => { const a = window.__rcArka ? window.__rcArka() : null, yer = (a && a.yer || []).filter(Boolean); return { yer, canli: yer.filter(x => x.canli).map(x => x.k) }; };
const DUGME = () => { const a = window.__rcArka && window.__rcArka(), kutu = ((a && (a.cizilen || a.yer)) || []).filter(Boolean), D = 'a,button,input,select,textarea,label,[role=button]', out = [];
  for (const r of kutu) for (let y = r.y; y <= r.y + r.h; y += 4) for (let x = r.x; x <= r.x + r.w; x += 4) { const e = document.elementFromPoint(x, y); if (e && e.closest(D)) { out.push(`${r.k}@${Math.round(x)},${Math.round(y)}:${e.tagName}`); if (out.length > 5) return out; } }
  return out; };
async function pikselOlc(p, w, yer) {
  const acik = [], gizli = []; for (const r of yer) acik.push(await p.screenshot({ clip: kirp(r, w) }));
  await tuvalGizle(p, true); for (const r of yer) gizli.push(await p.screenshot({ clip: kirp(r, w) })); await tuvalGizle(p, false);
  const gorunmez = [], kirli = [];
  for (let i = 0; i < yer.length; i++) { const A = await piksel(acik[i]), G = await piksel(gizli[i]); if (fark(A, G) < 20) gorunmez.push(yer[i].k); const k = tekRenk(G); if (k) kirli.push(`${yer[i].k}:${k}px`); }
  return { gorunmez, kirli };
}
// kaydırma hedefi: pencere kayabiliyorsa sayfa ortası, yoksa görünen en büyük iç kaydırıcının ortası (/app .kaydir)
const HEDEF = () => { const se = document.scrollingElement; if (se && se.scrollHeight > innerHeight + 40 && getComputedStyle(document.body).overflowY !== 'hidden') return { x: innerWidth / 2, y: innerHeight / 2, ne: 'pencere' };
  let en = null, enA = 0; for (const e of document.querySelectorAll('body *')) { if (e.scrollHeight <= e.clientHeight + 20) continue; const cs = getComputedStyle(e); if (!/auto|scroll/.test(cs.overflowY)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 100 || r.height < 100 || r.bottom < 0 || r.top > innerHeight || e.closest('.bb')) continue; if (r.width * r.height > enA) { enA = r.width * r.height; en = { x: r.left + r.width / 2, y: Math.min(innerHeight - 10, r.top + r.height / 2), ne: e.className.toString().slice(0, 30) || e.tagName }; } }
  return en; };
const tut = (p, ac) => p.evaluate(ac => { clearInterval(window.__tut); if (ac) window.__tut = setInterval(() => dispatchEvent(new Event('scroll')), 100); }, ac);
const kare = (p, ad) => process.env.ARKA_KARE ? p.screenshot({ path: `${process.env.ARKA_KARE}/${ad}.png` }) : null;
const ozet = { /* fiş tablosu: yol × w → boşta · kaydırırken · sonra · azaltma */ };
async function raf(p, ms) { const r0 = await p.evaluate(() => window.__raf()); await p.waitForTimeout(ms); return (await p.evaluate(() => window.__raf())) - r0; }
let logoToplam = { arka: 0, yabanci: [], el: {}, bantLogo: 0, bantRound: 0 };
// geliştirme süzgeci: ARKA_YOL=/app,/robots yalnız o sayfalar (ana döngü) · ARKA_YALNIZ=1 yalnız ana döngü + /app etkileşim (tam koşu ikisi de boş)
const SECIM = process.env.ARKA_YOL ? process.env.ARKA_YOL.split(',') : null, YALNIZ = !!process.env.ARKA_YALNIZ;
for (const yol of ['/', '/beyin', '/robots', '/yatirimci', '/app', '/cevaplar'].filter(y => !SECIM || SECIM.includes(y))) for (const w of [375, 1280]) for (const t of ['light', 'dark']) {
  const ad = `${yol === '/' ? 'ana' : yol.slice(1)}-${w}-${t}`;
  const { p, h, ag, acilis } = await ac(yol, w, t, 'eski');
  // (1) boşta
  const g0 = await p.evaluate(GOR), bos = await raf(p, 1500); await kare(p, ad + '-1-bosta');
  const katman = g0.z === -1 || (g0.ust && g0.ekZ != null && g0.z > g0.ekZ), istekOk = ag.istek <= (ISTEK_IZIN[yol] || 1) && ag.dusen === 0;
  // (3) kaydırırken: gerçek tekerlek
  const hd = await p.evaluate(HEDEF); let kay = 0, doluUst = 0, ornek = 0;
  if (hd) { await p.mouse.move(hd.x, hd.y); for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 90); await p.waitForTimeout(70); const g = await p.evaluate(GOR), u = await p.evaluate(UCUS); ornek++; kay = Math.max(kay, g.robot); doluUst = Math.max(doluUst, u.dolu); } }
  // tutma: kaydırma olayı sürer, içerik durur → robotlar oturur; ekran görüntüsüyle görünür + altı boş + düğme
  let px = { gorunmez: [], kirli: [] }, tutG = { robot: 0, kutu: [] }, dug = [];
  if (hd) { await tut(p, true); await p.waitForTimeout(1500); tutG = await p.evaluate(GOR); await kare(p, ad + '-2-kaydirirken');
    if (tutG.robot) { px = await pikselOlc(p, w, tutG.kutu); dug = await p.evaluate(DUGME); } await tut(p, false); }
  const C = await p.evaluate(() => window.__ciz);
  // (4) sonra
  await p.waitForTimeout(1000); const g2 = await p.evaluate(GOR), sonraKare = await raf(p, 1000); await kare(p, ad + '-3-sonra');
  logoToplam.arka += C.arka.logo; logoToplam.yabanci.push(...C.arka.yabanci); for (const [k, v] of Object.entries(C.arka.el)) logoToplam.el[k] = (logoToplam.el[k] || 0) + v; logoToplam.bantLogo += C.bant.logo; logoToplam.bantRound += C.bant.roundRect;
  const yuk = Math.max(0, ...acilis), elSay = Object.values(C.arka.el).reduce((a, b) => a + b, 0);
  const okBos = g0.var && g0.robot === 0 && bos === 0 && g0.sabit && katman && g0.tik === 'none' && istekOk;
  const okKay = !hd || (kay > 0 && tutG.robot > 0 && !px.gorunmez.length && !px.kirli.length && !dug.length && doluUst === 0);
  const okSon = g2.robot === 0 && g2.boyali === 0 && sonraKare === 0;
  const okLogo = !hd || (C.arka.logo > 0 && !C.arka.yabanci.length && elSay === 0);
  const ok = okBos && okKay && okSon && okLogo && !h.length; if (!ok) kotu++;
  (ozet[`${yol} ${w}`] ||= []).push({ t, bosta: g0.robot, yukleme: yuk, kaydirirken: kay, tutma: tutG.robot, sonra: g2.robot, hedef: hd ? hd.ne : 'yok' });
  sonuc.push({ yol, w, t, bosta: { robot: g0.robot, kare: bos, z: g0.z, katman, tik: g0.tik }, yukleme: { enCok: yuk, ornek: acilis }, kaydirma: { hedef: hd && hd.ne, ornek, robotEnCok: kay, doluUstu: doluUst, tutma: tutG.robot, ...px, dugme: dug },
    sonra: { robot: g2.robot, boyali: g2.boyali, kare: sonraKare }, logo: { arka: C.arka.logo, yabanci: C.arka.yabanci, el: C.arka.el, bantLogo: C.bant.logo, bantRound: C.bant.roundRect }, istek: ag, hata: h, ok });
  console.log(ok ? '✓' : '✗', yol, w, t, `boşta ${g0.robot} (kare ${bos}) · yükleme en çok ${yuk} · kaydırırken ${hd ? kay : '— (kaydırılacak yer yok)'} (tutma ${tutG.robot}, dolu üstü ${doluUst} px, görünmeyen ${px.gorunmez.length}, altı dolu ${px.kirli.length}, düğme ${dug.length}) · sonra ${g2.robot} (boyalı ${g2.boyali}, kare ${sonraKare}) · logo ${C.arka.logo} yabancı ${C.arka.yabanci.length} elle ${elSay} · z ${g0.z} · istek ${ag.istek}/düşen ${ag.dusen}`, px.kirli.slice(0, 2).join(' '), dug[0] || '', h[0] || '');
  // (9) ölçerin kırmızısı: ilk sayfada bir kez
  if (yol === '/' && w === 375 && t === 'light') {
    const yazi = await p.evaluate(() => { for (const e of document.querySelectorAll('main h1, main h2, main p')) { const r = e.getBoundingClientRect(); if (r.width > 40 && r.height > 16 && r.top > 0 && r.bottom < innerHeight) return { k: 'yazi', x: r.x, y: r.y, w: Math.min(80, r.width), h: Math.min(40, r.height) }; } return null; });
    const k1 = yazi ? (await pikselOlc(p, w, [yazi])).kirli.length === 1 : false;
    const k2 = (await p.evaluate(async () => { const c = document.getElementById('rc-arka'), im = document.createElement('canvas'); im.width = im.height = 40; const x = im.getContext('2d'); x.fillStyle = '#34C759'; x.fillRect(0, 0, 40, 40);
      c.style.transition = 'none'; c.style.visibility = 'visible'; c.style.opacity = '1'; c.getContext('2d').drawImage(im, 40, 300, 40, 40); return true; })) && (await p.evaluate(GOR)).robot >= 1;
    const ok9 = k1 && k2; if (!ok9) kotu++; sonuc.push({ olcer_kirmizi: { yazi_kirli_cikti: k1, bostaki_el_basimi_gorunur_cikti: k2 }, ok: ok9 });
    console.log(ok9 ? '✓' : '✗', 'ölçerin kırmızısı · yazı kutusu dolu çıktı:', k1, '· boşta açılan tuvale el ile basılan kutu görünür çıktı:', k2);
  }
  await p.close(); }
// (5) logo: bant tuvallerinde roundRect 0 + logo çizimi var · arka toplam · yayındaki dosya bayt eşi
if (!YALNIZ) { let es = null, bilgi = ''; try { const r = await fetch(U + LOGO_YOL); const yb = Buffer.from(await r.arrayBuffer());
    if (existsSync(LOGO_KAYNAK)) { const kb = readFileSync(LOGO_KAYNAK); es = r.ok && yb.equals(kb); bilgi = `${r.status} · ${yb.length}/${kb.length} bayt`; } else { es = r.ok; bilgi = 'kaynak dosya bu makinede yok · ' + r.status; } } catch (e) { es = false; bilgi = e.message; }
  const elT = Object.values(logoToplam.el).reduce((a, b) => a + b, 0), ok5 = es && logoToplam.arka > 0 && !logoToplam.yabanci.length && elT === 0 && logoToplam.bantRound === 0 && logoToplam.bantLogo > 0;
  if (!ok5) kotu++; sonuc.push({ logo: { dosyaBaytEsi: es, bilgi, arkaLogoCizim: logoToplam.arka, yabanci: logoToplam.yabanci.slice(0, 5), elleCizim: logoToplam.el, bantLogoCizim: logoToplam.bantLogo, bantRoundRect: logoToplam.bantRound }, ok: ok5 });
  console.log(ok5 ? '✓' : '✗', `logo · ${LOGO_YOL} bayt eşi ${es} (${bilgi}) · arka drawImage logo ${logoToplam.arka} · yabancı kaynak ${logoToplam.yabanci.length} · arka elle çizim ${elT} ${JSON.stringify(logoToplam.el)} · bant logo ${logoToplam.bantLogo} · bant roundRect ${logoToplam.bantRound}`); }
// (6) hareket azaltma: yükleme + kaydırma boyunca görünür robot 0
for (const yol of YALNIZ ? [] : ['/', '/robots', '/app']) for (const w of [375, 1280]) {
  const { p, h, acilis } = await ac(yol, w, 'light', 'eski', { az: true }); const hd = await p.evaluate(HEDEF); let kay = 0;
  if (hd) { await p.mouse.move(hd.x, hd.y); for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 90); await p.waitForTimeout(70); kay = Math.max(kay, (await p.evaluate(GOR)).robot); } }
  await kare(p, `${yol === '/' ? 'ana' : yol.slice(1)}-${w}-4-azaltma`);
  const yuk = Math.max(0, ...acilis), ok6 = yuk === 0 && kay === 0 && !h.length; if (!ok6) kotu++; (ozet[`${yol} ${w}`] ||= []).push({ azaltma: Math.max(yuk, kay) });
  sonuc.push({ azaltma: yol, w, yukleme: yuk, kaydirma: kay, hedef: hd && hd.ne, ok: ok6 }); console.log(ok6 ? '✓' : '✗', 'hareket azaltma ·', yol, w, `yükleme en çok ${yuk} · kaydırırken en çok ${kay}`, h[0] || ''); await p.close(); }
// (7) geçiş: ana sayfada aynı kökenli bağlantı tıklaması (ölçer gezinmeyi durdurur) → görünür, sonra 0
for (const w of YALNIZ ? [] : [375, 1280]) { const { p, h } = await ac('/', w, 'light', 'eski');
  const once = (await p.evaluate(GOR)).robot;
  const ok7a = await p.evaluate(() => { addEventListener('click', e => e.preventDefault()); const a = [...document.querySelectorAll('a[href^="/"]')].find(x => { const r = x.getBoundingClientRect(); return r.width && r.height && r.top >= 0 && r.bottom <= innerHeight && !x.getAttribute('href').startsWith('/#'); });
    if (!a) return null; a.click(); return a.getAttribute('href'); });
  let en = 0; for (let i = 0; i < 8; i++) { await p.waitForTimeout(100); en = Math.max(en, (await p.evaluate(GOR)).robot); }
  await p.waitForTimeout(1200); const sonra = (await p.evaluate(GOR)).robot, ok7 = !!ok7a && once === 0 && en > 0 && sonra === 0 && !h.length; if (!ok7) kotu++;
  sonuc.push({ gecis: '/', w, baglanti: ok7a, once, enCok: en, sonra, ok: ok7 }); console.log(ok7 ? '✓' : '✗', 'bağlantı geçişi · /', w, `${ok7a} · önce ${once} · tıklamadan sonra en çok ${en} · 1,6 sn sonra ${sonra}`, h[0] || ''); await p.close(); }
// (8) /app: menü (ekran geçişi) görünür, sonra 0 · yazı tetik değil · geçişte dolu üstü boyalı piksel
const ADIM = [['menü', p => p.evaluate(() => { const d = document.querySelector('.ana-ekran .nav-sol .nav-dugme, .ana-ekran .nav-dugme'); if (d) d.click(); return !!d; }), true],
  ['menü kapat', async p => { await p.keyboard.press('Escape'); return p.evaluate(() => { const x = document.querySelector('.cekik-perde'); if (x) x.click(); return true; }); }, true],
  ['yazı', async p => { const t = await p.$('.ana-yazim textarea'); if (!t) return false; await t.click(); await p.keyboard.type('Merhaba Recla, bugün ne yapalım?', { delay: 20 }); return true; }, false]];
for (const w of [375, 1280]) { const { p, h } = await ac('/app', w, 'light', 'eski'); const izler = [];
  for (const [ad, f, bek] of ADIM) { const once = (await p.evaluate(GOR)).robot, var_ = await f(p); let en = 0, dolu = 0;
    for (let i = 0; i < 9; i++) { await p.waitForTimeout(100); en = Math.max(en, (await p.evaluate(GOR)).robot); dolu = Math.max(dolu, (await p.evaluate(UCUS)).dolu); if (i === 2) await kare(p, `app-${w}-5-${ad.replace(/ /g, '-')}`); }
    await p.waitForTimeout(1400); const sonra = (await p.evaluate(GOR)).robot;
    const okA = var_ && once === 0 && sonra === 0 && dolu === 0 && (bek ? en > 0 : en === 0); izler.push({ ad, var: var_, once, enCok: en, doluUstu: dolu, sonra, beklenen: bek ? '>0' : '0', ok: okA }); }
  const ok8 = izler.every(x => x.ok) && !h.length; if (!ok8) kotu++; sonuc.push({ etkilesim: '/app', w, izler, hata: h, ok: ok8 });
  console.log(ok8 ? '✓' : '✗', 'etkileşim /app', w, izler.map(x => `${x.ad}: önce ${x.once} · en çok ${x.enCok} (beklenen ${x.beklenen}) · dolu üstü ${x.doluUstu} · sonra ${x.sonra}`).join(' | '), h[0] || ''); await p.close(); }
if (!YALNIZ) {
// (10) F2 (2 Eki şef fark listesi): veri yokken bant kırık değil: tek satır + ölçülen neden (HTTP kodu / ağ), '▶ tekrar' görünmez, 'akış durdu · veri alınamadı' 0
//      · /app'te üst bant (.bb-app) görünmez (her genişlik). Bant CSS'i sayfalara basılı olduğundan bu satır basımdan sonra yeşerir (kur_tek_onarim.bant_css).
for (const [yol, w] of [['/', 375], ['/', 1280], ['/app', 375], ['/app', 1280]]) { const { p, h } = await ac(yol, w, 'light', 'yok');
  const r = await p.evaluate(() => { const app = document.querySelector('.bb-app'), gor = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const bant = [...document.querySelectorAll('.bb')].filter(e => gor(e) && !e.classList.contains('bb-yan')), sp = bant.map(e => e.querySelector('.bb-durum span')).filter(Boolean);
    return { appBant: gor(app), metin: sp.map(x => x.textContent), satir: sp.map(x => Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight || 18) || 0)),
      tekrar: bant.some(e => [...e.querySelectorAll('button')].some(gor)), kirik: /veri alınamadı|no data/.test(document.body.innerText.replace(/████[^\n]*/g, '')) }; });
  const ok10 = !r.appBant && !r.tekrar && !r.kirik && r.metin.every(t => /\((\d{3}|ağ hatası|network error)\)$/.test(t)) && r.satir.every(n => n <= 1) && !h.length;
  if (!ok10) kotu++; sonuc.push({ veriYok: yol, w, ...r, hata: h, ok: ok10 });
  console.log(ok10 ? '✓' : '✗', 'veri yok ·', yol, w, `/app bandı ${r.appBant ? 'GÖRÜNÜR' : 'yok'} · tekrar ${r.tekrar ? 'görünür' : 'yok'} · kırık metin ${r.kirik ? 'VAR' : '0'} ·`, JSON.stringify(r.metin), 'satır', r.satir.join('/'), h[0] || ''); await p.close(); }
// (11) F3 DÜZELTME (fark listesi sonu · şef fc9292 2 Eki 05:3x): B'nin dört dosyasındaki her renk (saydamlık yok sayılır, taban RGB) iki kaynaktan birinde olmalı.
//      Recla Beyni = `git show eeab1bc3:beyin/index.html` içindeki bütün renkler (25) · Claude iPhone = PPB `prototip/palet-site.css:2-5` (30) + F3 satırındaki ölçü
//      (ikincil #6E6D68). #FF0033 · #E0002E her durumda yasak. Liste 2 Eki 05:4x'te bu kaynaklardan üretildi (kaynak değişirse yeniden üret).
const RENK_RB = '000000 121110 1B1A17 1E1D1A 1F7A3A 1FA84A 232220 2E2C28 34C759 5B564F 6FC48A 8A5A00 A03F24 A9A69C B3261E C85A3A E07A57 E5484D E8B45A EFEDE7 F0A188 F28B82 F6F4EF FCFBF8 FFFFFF'.split(' '), RENK_PPB = '0B0B0B 111111 151515 1F7A3A 1F9D45 1FA84A 20201F 242423 262626 284E90 323232 34C759 363635 434343 6C6B66 6FC48A 7AA5E6 8A5A00 9C9A93 B3261E E6E6E6 E8B45A EDEDEC F0EFEC F28B82 F3F3F0 F9F9F7 F9F9F8 FAFAF9 FFFFFF'.split(' '), RENK_CI = ['6E6D68'], RENK_YASAK = ['FF0033', 'E0002E', 'E5484D'];  // E5484D kaynakta var ama F3 'iyi/kötü = --iyi/--kotu' → kötü sonuç rengi olarak yasak
{ const izin = new Set([...RENK_RB, ...RENK_PPB, ...RENK_CI]), kotuR = [];
  const taban = x => { if (x[0] === '#') { let h = x.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); return h.toUpperCase(); }
    const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(x); return m ? m.slice(1).map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null; };
  for (const f of ['tools/kur/beyin_katman.src.js', 'tools/kur/beyin_katman.src.css', 'prototip/beyin-katman.js', 'beyin/beyin.js']) {
    const metin = readFileSync(join(K, f), 'utf8'); for (const m of metin.matchAll(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/g)) {
      const t = taban(m[0]); if (t && (!izin.has(t) || RENK_YASAK.includes(t))) kotuR.push(`${f}:${metin.slice(0, m.index).split('\n').length} ${m[0]}`); } }
  const ok11 = !kotuR.length; if (!ok11) kotu++; sonuc.push({ renk: 'F3', kaynaksiz: kotuR, ok: ok11 });
  console.log(ok11 ? '✓' : '✗', 'renk F3 · kaynaksız ya da yasak renk', kotuR.length, kotuR.slice(0, 6).join(' · ')); }
// (13) onarım 2 · Y2: iş ortağı sayfalarında bandın görünen metni + title + aria-label'da "müşteri" 0 (veri alanı "tur":"müşteri" ekrana basılmaz)
// (13b) dört dosyada İngilizce "customer" 0 (EN sözlükleri burada; yorum dahil)
{ const ks = ['tools/kur/beyin_katman.src.js', 'tools/kur/beyin_katman.src.css', 'prototip/beyin-katman.js', 'beyin/beyin.js'].flatMap(f => [...readFileSync(join(K, f), 'utf8').matchAll(/customer\w*/gi)].map(m => f + ':' + m[0]));
  const ok13b = !ks.length; if (!ok13b) kotu++; sonuc.push({ kelimeEN: ks, ok: ok13b }); console.log(ok13b ? '✓' : '✗', 'customer 0 · dosyalar', ks.length, ks.slice(0, 4).join(' · ')); }
for (const yol of ['/recla', '/supervise', '/timeturk', '/gaggiamilano', '/bekirzade', '/cryptohighway', '/pcssoft', '/satoshiskeyboard', '/susutown', '/uzayzihin', '/milyarderoluyoruz']) {
  const { p, h } = await ac(yol, 375, 'light', 'eski');
  const r = await p.evaluate(() => [...document.querySelectorAll('.bb')].map(b => [b.innerText, ...[...b.querySelectorAll('[title],[aria-label]')].map(e => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || ''))].join(' ')).join(' | '));
  // EN (şef fc9292 ek): sayfa dili İngilizceye alınır (katman <html lang>'ı izler), bant metni yeniden basılır; "customer" 0
  const en = await p.evaluate(async () => { document.documentElement.lang = 'en'; await new Promise(r => setTimeout(r, 300)); return [...document.querySelectorAll('.bb')].map(b => [b.innerText, ...[...b.querySelectorAll('[title],[aria-label]')].map(e => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || ''))].join(' ')).join(' | '); });
  const bul = [...(r.match(/[Mm]üşteri\S*/g) || []), ...(en.match(/customer\S*/gi) || [])], ok13 = r.length > 0 && !bul.length && !h.length; if (!ok13) kotu++; sonuc.push({ kelime: yol, bulunan: bul, ok: ok13 });
  console.log(ok13 ? '✓' : '✗', 'müşteri 0 ·', yol, bul.length ? bul.slice(0, 3).join(',') : (r.length ? '0' : 'bant yok'), h[0] || ''); await p.close(); }
// (13c) Y2b (denetçi 3. tur): kart etiketi tek düz söz; ham alan değeri (kendi-işi · ödemeyen · ödeyen · ücretsiz-başlangıç) bant metni/title/aria'da 0,
//       beklenen söz var: bekirzade, pcssoft "kendi işi" · timeturk "aday" (375 + 1280)
for (const [yol, bek] of [['/bekirzade', 'kendi işi'], ['/pcssoft', 'kendi işi'], ['/timeturk', 'aday']]) for (const w of [375, 1280]) {
  const { p, h } = await ac(yol, w, 'light', 'eski');
  const r = await p.evaluate(() => [...document.querySelectorAll('.bb')].map(b => [b.innerText, ...[...b.querySelectorAll('[title],[aria-label]')].map(e => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || ''))].join(' ')).join(' | '));
  const ham = r.match(/kendi-işi|ödemeyen|ödeyen|ücretsiz-başlangıç/g) || [], var_ = r.includes('kart: ' + bek), ok13c = !ham.length && var_ && !h.length;
  if (!ok13c) kotu++; sonuc.push({ kartEtiket: yol, w, ham, beklenen: bek, var: var_, ok: ok13c });
  console.log(ok13c ? '✓' : '✗', 'kart etiketi ·', yol, w, `ham ${ham.length}${ham.length ? ' (' + [...new Set(ham)].join(',') + ')' : ''} · "kart: ${bek}" ${var_ ? 'var' : 'YOK'}`, h[0] || ''); await p.close(); }
// (14) B ek (şef fc9292 · C2 denetçisi: 80/82 sayfada "akış durdu · ▶ tekrar"): kayıt eskiyken (3 sa fikstür) bant metni + title + aria + TUVAL yazısında
//      "akış durdu" / "feed stopped" 0, görünür "tekrar" düğmesi 0, durum satırında "son kayıt" var. Veri yokken (10) zaten tek satır neden.
for (const yol of ['/', '/beyin', '/robots', '/yatirimci', '/cevaplar', '/app', '/recla', '/supervise', '/timeturk', '/gaggiamilano', '/bekirzade', '/cryptohighway', '/pcssoft', '/satoshiskeyboard', '/susutown', '/uzayzihin', '/milyarderoluyoruz']) {
  const { p, h } = await ac(yol, 375, 'light', 'eski');
  const r = await p.evaluate(() => { const gor = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
    const bant = [...document.querySelectorAll('.bb')], metin = bant.map(b => [b.innerText, ...[...b.querySelectorAll('[title],[aria-label]')].map(e => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || ''))].join(' ')).join(' | ');
    return { metin, tuval: [...(window.__tuvalYazi || [])].join(' | '), tekrar: bant.some(b => [...b.querySelectorAll('button')].some(x => gor(x) && /tekrar|replay/.test(x.textContent))),
      sonKayit: bant.filter(gor).map(b => (b.querySelector('.bb-durum span') || {}).textContent || ''),
      // birleştirme (C2 F2): ana sayfada bant gizli, yerinde sayfanın Recla Beyni sahnesi; durumu sahnenin kendi satırı (beyin.js data-b="durum-yazi")
      sahne: [...document.querySelectorAll('.beyin-bolum [data-b="durum-yazi"]')].filter(gor).map(e => e.textContent || '') }; });
  if (yol === '/' && !r.sonKayit.length) { r.sonKayit = r.sahne; r.metin += ' | ' + r.sahne.join(' | '); }  // boş durum da sayılır (f4297ce5 boş satırı süzüp kaçırmıştı)
  const durdu = ((r.metin + ' ' + r.tuval).match(/akış durdu|feed stopped/gi) || []).length, sk = (r.sonKayit.length > 0 || yol === '/app') && r.sonKayit.every(t =>  /* /app'te bant yok (F2), öteki sayfalarda görünür bant + dolu durum şart */ /son kayıt|last record|iş ortağı için canlı akış yok|kayıt okunamadı \((\d{3}|ağ hatası)\)/.test(t));
  const ok14 = !durdu && !r.tekrar && sk && !h.length; if (!ok14) kotu++; sonuc.push({ eskiKayit: yol, durdu, tekrar: r.tekrar, durum: r.sonKayit, ok: ok14 });
  console.log(ok14 ? '✓' : '✗', 'eski kayıt ·', yol, `"akış durdu" ${durdu} · tekrar ${r.tekrar ? 'GÖRÜNÜR' : 'yok'} · durum ${JSON.stringify(r.sonKayit).slice(0, 70)}`, h[0] || ''); await p.close(); }
for (const fx of ['yok', 'eski', 'taze']) { const { p } = await ac('/', 1280, 'light', fx); const r = await p.evaluate(OLC);
  const ok2 = fx === 'taze' ? (r.canli.length === 1 && r.canli[0] === 'akis') : r.canli.length === 0; if (!ok2) kotu++; sonuc.push({ fikstur: fx, canli: r.canli, ok: ok2 });
  console.log(ok2 ? '✓' : '✗', 'kural 12 ·', fx, '→ canlı:', r.canli.join(',') || '0'); await p.close(); }
}
// fiş tablosu: görünür robot (açık/koyu en kötüsü) · boşta · kaydırırken · sonra · hareket azaltma
console.log('TABLO yol genişlik | boşta | yükleme | kaydırırken | sonra | azaltma');
for (const [k, v] of Object.entries(ozet)) { const m = f => Math.max(0, ...v.filter(x => x[f] != null).map(x => x[f])), mn = f => Math.min(...v.filter(x => x[f] != null).map(x => x[f]));
  console.log(`TABLO ${k} | ${m('bosta')} | ${m('yukleme')} | ${v.some(x => x.hedef === 'yok') ? 'kaydırılacak yer yok' : mn('kaydirirken') + '–' + m('kaydirirken')} | ${m('sonra')} | ${v.some(x => x.azaltma != null) ? m('azaltma') : '—'}`); }
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(sonuc, null, 1));
console.log(`arka: ${sonuc.length - kotu}/${sonuc.length}`); await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

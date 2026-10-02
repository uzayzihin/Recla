// TEK UYUM (2 Eki · S5 "direkt sitenin arka planina ucarak otursunlar sitede yasasinlar" · S1 · kural 12) · arka plan robotları ölçümü · YALNIZ PROTOTİP
// B grubu (2 Eki · ara denetim S3 + şef ◐): 375 muafiyeti ve /yatirimci 'boş yer yok' muafiyeti KALKTI. Her sayfa × 375/1280 × açık/koyu, İLK EKRANDA:
// (1) #rc-arka var · sabit · tıklama almaz · z-index -1 (ya da /app'te ekranların bir üstü: .ekranlar z + 1, opak ekran zemininin üstünde boş hücreye)
// (2) oturan robot ≥ 1 (3) GÖRÜNÜR: her robotun kutusunda tuval açık ↔ gizli ekran görüntüsü farklı (opak zeminin altında kalan robot sayılmaz)
// (4) ALTI BOŞ: tuval gizliyken robot kutusu tek renk (yazı, düğme, kenar, görsel pikseli yok; eşik kanal farkı > 12) + kutuda denetim öğesi 0
//     (elementFromPoint 4 px; a, button, input, select, textarea, label, [role=button]) (5) oturduktan sonra 1,5 sn'de kare çizimi 0 (sonsuz animasyon yok)
// (6) kural 12, üç fikstür (hareket.json route): yok → hepsi sönük · 3 sa eski → hepsi sönük · "akis" için şimdi → yalnız akis canlı
// (7) bulgu 15: yükleme başına /robots/hareket.json isteği ≤ izin (1; sayfanın kendi satır içi okuyucusu katmandan ÖNCE koşan /robots 2), düşen istek 0
// (8) ölçerin kendi kırmızısı: yazı satırının olduğu kutu 'tek renk' DEĞİL çıkmalı · tuval silinince robot 'görünür' DEĞİL çıkmalı.
// Çıkış 1: herhangi biri tutmazsa. node tools/kur/tek_arka_olc.mjs [çıktı.json] · TEK_URL (önizleme) ya da yerel ağaç (TEK_KOK)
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
const tuvalGizle = (p, g) => p.evaluate(g => { const c = document.getElementById('rc-arka'); if (c) c.style.visibility = g ? 'hidden' : ''; }, g);
async function ac(yol, w, t, fx, ornek, aralik = 150) {
  const p = await b.newPage({ viewport: { width: w, height: 812 }, colorScheme: t }); const h = [], ag = { istek: 0, dusen: 0 }; p.on('pageerror', e => h.push(e.message));
  p.on('requestfailed', r => { if (r.url().includes('/robots/hareket.json')) ag.dusen++; });
  await p.route('**/robots/hareket.json', r => { ag.istek++; return FIKSTUR[fx] ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIKSTUR[fx]) }) : r.fulfill({ status: 404, body: '' }); });
  await p.addInitScript(() => { let n = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { n++; return o(f); }; window.__raf = () => n;
    // tuvale çizilen yazı DOM'da yok: fillText kancası (14 · "akış durdu" tuvalde de 0)
    const ft = CanvasRenderingContext2D.prototype.fillText; window.__tuvalYazi = new Set(); CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { window.__tuvalYazi.add(String(t)); return ft.call(this, t, ...r); }; });
  await p.goto(U + yol);
  // ornek: açılışta (perde kalkarken robotlar ilk kez oturur) 150 ms'de bir tuvalin kutu dışı boyalı pikseli
  const acilis = []; if (ornek) { const t0 = Date.now(); while (Date.now() - t0 < 4200) { await p.waitForTimeout(aralik); acilis.push(await p.evaluate(UCUS).catch(() => ({ boyali: 0, dolu: 0, ucuyor: false }))); } }
  else await p.waitForTimeout(4200); return { p, h, ag, acilis };
}
// onarım 1 · B1: uçuş ölçümü (açılışta 150 ms'de bir): tuvalin boyalı pikseli doluluk haritasında DOLU hücreye düşerse 'dolu' (yazı/düğme/kart üstünden
// geçiş) · robotların SON kutuları dışında boyalı piksel (uçuş yolda) · katman uçuyor mu. Uçuş var = uçarken son kutu dışında ≥ 50 boyalı piksel
// (ağırlık merkezi ölçütü simetrik girişte kör kaldı: iki yandan gelen robotlar merkezi 4 px oynattı).
const UCUS = () => { const cv = document.getElementById('rc-arka'), a = window.__rcArka && window.__rcArka(); if (!cv || !window.__rcArkaHarita) return { boyali: 0, dolu: 0, ucuyor: false };
  const hr = window.__rcArkaHarita(), dpr = cv.width / Math.max(1, cv.clientWidth), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let boyali = 0, dolu = 0, sx = 0, sy = 0;
  const yer = ((a && a.yer) || []).filter(Boolean); let yolda = 0;
  for (let i = 3, j = 0; i < d.length; i += 4, j++) if (d[i] > 8) { const x = (j % cv.width) / dpr, y = Math.floor(j / cv.width) / dpr; boyali++; sx += x; sy += y;
    if (hr.m[Math.floor(y / hr.G) * hr.cw + Math.floor(x / hr.G)] === '1') dolu++;
    if (!yer.some(r => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2)) yolda++; }
  return { boyali, dolu, yolda, ucuyor: !!(a && a.ucuyor) }; };
const OLC = () => {
  const cv = document.getElementById('rc-arka'); if (!cv) return { var: false, oturan: 0, yer: [], dugme: [], canli: [] };
  const cs = getComputedStyle(cv), a = window.__rcArka ? window.__rcArka() : null, ek = document.querySelector('.cihaz .ekranlar');
  const DUGME = 'a,button,input,select,textarea,label,[role=button]', yer = (a && a.yer || []).filter(Boolean), dugme = [];
  for (const r of yer) for (let y = r.y; y <= r.y + r.h; y += 4) for (let x = r.x; x <= r.x + r.w; x += 4) {
    const e = document.elementFromPoint(x, y); if (e && e.closest(DUGME)) { dugme.push(`${r.k}@${x},${y}:${e.tagName}`); if (dugme.length > 5) break; } }
  // tuvalde robot kutularının (2 px pay) dışında boyalı piksel (alfa > 0): dinlenmede 0 olmalı; /app'te belirme sırasında da
  const dpr = cv.width / Math.max(1, cv.clientWidth), px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let disari = 0;
  for (let i = 3, j = 0; i < px.length; i += 4, j++) if (px[i]) { const x = (j % cv.width) / dpr, y = Math.floor(j / cv.width) / dpr;
    if (!yer.some(r => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2)) disari++; }
  return { var: true, disari, sabit: cs.position === 'fixed', z: +cs.zIndex, ekZ: ek ? +getComputedStyle(ek).zIndex : null, ust: !!(a && a.ust), tik: cs.pointerEvents, ucti: a && a.ucti,
    oturan: yer.length, yer, canli: yer.filter(x => x.canli).map(x => x.k), dugme };
};
async function pikselOlc(p, w, yer) {
  const acik = [], gizli = []; for (const r of yer) acik.push(await p.screenshot({ clip: kirp(r, w) }));
  await tuvalGizle(p, true); for (const r of yer) gizli.push(await p.screenshot({ clip: kirp(r, w) })); await tuvalGizle(p, false);
  const gorunmez = [], kirli = [];
  for (let i = 0; i < yer.length; i++) { const A = await piksel(acik[i]), G = await piksel(gizli[i]); if (fark(A, G) < 20) gorunmez.push(yer[i].k); const k = tekRenk(G); if (k) kirli.push(`${yer[i].k}:${k}px`); }
  return { gorunmez, kirli };
}
for (const yol of ['/', '/beyin', '/robots', '/yatirimci', '/app', '/cevaplar']) for (const w of [375, 1280]) for (const t of ['light', 'dark']) {
  const { p, h, ag } = await ac(yol, w, t, 'eski'); const r = await p.evaluate(OLC);
  const r0 = await p.evaluate(() => window.__raf()); await p.waitForTimeout(1500); const bos = (await p.evaluate(() => window.__raf())) - r0;
  const px = r.oturan ? await pikselOlc(p, w, r.yer) : { gorunmez: [], kirli: [] };
  const katman = r.z === -1 || (r.ust && r.ekZ != null && r.z > r.ekZ);
  const istekOk = ag.istek <= (ISTEK_IZIN[yol] || 1) && ag.dusen === 0;
  const ok = r.var && !r.disari && r.sabit && katman && r.tik === 'none' && r.ucti && r.oturan >= 1 && !px.gorunmez.length && !px.kirli.length && !r.dugme.length && bos === 0 && !r.canli.length && !h.length && istekOk;
  if (!ok) kotu++; const { yer, ...oz } = r; sonuc.push({ yol, w, t, ...oz, yer: yer.map(({ k, x, y, w, h }) => ({ k, x, y, w, h })), ...px, bosKare: bos, istek: ag, hata: h, ok });
  console.log(ok ? '✓' : '✗', yol, w, t, `oturan ${r.oturan} · kutu dışı ${r.disari} · görünmeyen ${px.gorunmez.length} · altı dolu ${px.kirli.length} · düğme ${r.dugme.length} · z ${r.z} · boşta kare ${bos} · istek ${ag.istek}/düşen ${ag.dusen}`, px.kirli.slice(0, 3).join(' '), r.dugme[0] || '', h[0] || '');
  // (8) ölçerin kırmızısı: ilk ölçülen sayfada bir kez
  if (yol === '/' && w === 375 && t === 'light') {
    const yazi = await p.evaluate(() => { for (const e of document.querySelectorAll('main h1, main h2, main p')) { const r = e.getBoundingClientRect(); if (r.width > 40 && r.height > 16 && r.top > 0 && r.bottom < innerHeight) return { k: 'yazi', x: r.x, y: r.y, w: Math.min(80, r.width), h: Math.min(40, r.height) }; } return null; });
    const k1 = yazi ? (await pikselOlc(p, w, [yazi])).kirli.length === 1 : false;
    let k2 = false; if (r.oturan) { await p.evaluate(() => { const c = document.getElementById('rc-arka'); c.getContext('2d').clearRect(0, 0, c.width, c.height); }); k2 = (await pikselOlc(p, w, r.yer.slice(0, 1))).gorunmez.length === 1; }
    const ok8 = k1 && k2; if (!ok8) kotu++; sonuc.push({ olcer_kirmizi: { yazi_kirli_cikti: k1, silinen_tuval_gorunmez_cikti: k2 }, ok: ok8 });
    console.log(ok8 ? '✓' : '✗', 'ölçerin kırmızısı · yazı kutusu dolu çıktı:', k1, '· silinen tuval görünmez çıktı:', k2);
  }
  await p.close(); }
// (9) /app üst katman etkileşimde: ekran içi kaydırma · menü (çekmece) · yazı kutusu · sistem seç. Her adımdan sonra (900 ms) görünen her robotun altı boş
//     ve görünür (tuval gizliyse robot yok sayılır); adım bitince yeniden oturan ≥ 0. Robot içeriğin üstünde kalırsa ✗.
const ADIM = [['kaydır', p => p.evaluate(() => { const k = document.querySelector('.ana-ekran .kaydir'); if (k) k.scrollTop += 180; })],
  ['menü', p => p.evaluate(() => { const d = document.querySelector('.ana-ekran .nav-sol .nav-dugme, .ana-ekran .nav-dugme'); if (d) d.click(); })],
  ['menü kapat', p => p.keyboard.press('Escape')],
  ['yazı', async p => { const t = await p.$('.ana-yazim textarea'); if (t) { await t.click(); await p.keyboard.type('Merhaba Recla, bugün ne yapalım?'); } }],
  ['sistem seç', p => p.evaluate(() => { const b = [...document.querySelectorAll('.ana-yazim button')].find(x => /Strategic|Sistem/.test(x.textContent)); if (b) b.click(); })],
  // başa dön: açılanı kapat, kutuyu boşalt, ekranı başa kaydır → ilk ekrandaki gibi yeniden oturan ≥ 1 (geri gelmeyen robot ✗)
  ['başa dön', async p => { await p.keyboard.press('Escape'); await p.evaluate(() => { const t = document.querySelector('.ana-yazim textarea'); if (t) { t.blur(); } const k = document.querySelector('.ana-ekran .kaydir'); if (k) k.scrollTop = 0; }); await p.mouse.click(5, 805); }]];
for (const w of [375, 1280]) { const { p, h, acilis } = await ac('/app', w, 'light', 'eski', true); const uc = acilis.filter(x => x.ucuyor && x.boyali), yolda = Math.max(0, ...uc.map(x => x.yolda || 0));
  const izler = [{ ad: 'açılış', oturan: 0, gizli: false, kirli: [], gorunmez: [], dugme: [], belirmeDisari: acilis.map(x => x.dolu), ucus: { ornek: uc.length, yolda }, ok: !acilis.some(x => x.dolu) && yolda >= 50 }];
  for (const [ad, f] of ADIM) { await f(p); const ara = [], AN = [60, 120, 200, 300, 450];
    // başa dön: robotlar yeniden gelirken (uçuş, onarım 1 · B1) beş anda tuval örneklenir; DOLU hücre üstünde boyalı piksel 0 olmalı
    if (ad === 'başa dön') for (let i = 0; i < AN.length; i++) { await p.waitForTimeout(AN[i] - (i ? AN[i - 1] : 0)); ara.push((await p.evaluate(UCUS)).dolu || 0); }
    await p.waitForTimeout(900); if (process.env.ARKA_KARE) await p.screenshot({ path: `${process.env.ARKA_KARE}/etk-${w}-${ad.replace(/ /g, '-')}.png` });
    const r = await p.evaluate(OLC), gizli = await p.evaluate(() => getComputedStyle(document.getElementById('rc-arka')).visibility === 'hidden');
    const px = !gizli && r.oturan ? await pikselOlc(p, w, r.yer) : { gorunmez: [], kirli: [] };
    const ok9 = !px.kirli.length && !px.gorunmez.length && !r.dugme.length && !r.disari && !ara.some(Boolean) && (ad !== 'başa dön' || (!gizli && r.oturan >= 1));
    izler.push({ ad, oturan: gizli ? 0 : r.oturan, gizli, ...px, dugme: r.dugme, disari: r.disari, belirmeDisari: ara, ok: ok9 }); }
  const ok9 = izler.every(x => x.ok) && !h.length; if (!ok9) kotu++; sonuc.push({ etkilesim: '/app', w, izler, hata: h, ok: ok9 });
  console.log(ok9 ? '✓' : '✗', 'etkileşim /app', w, izler.map(x => `${x.ad}: oturan ${x.oturan}${x.gizli ? ' (gizli)' : ''}${x.ucus ? ` · uçuş ${x.ucus.yolda >= 50 ? 'VAR' : 'YOK'} (uçarken örnek ${x.ucus.ornek}, yolda en çok ${x.ucus.yolda} px) · dolu üstü boyalı ${x.belirmeDisari.join('/')}` : x.belirmeDisari.length ? ' · gelirken dolu üstü ' + x.belirmeDisari.join('/') : ''} altı dolu ${x.kirli.length} düğme ${x.dugme.length}`).join(' · '), h[0] || '');
  await p.close(); }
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
// (12) onarım 2 · Y1 (şef fc9292): sitede (z -1) de uçuş yalnız boş hücrelerden: açılışta 40 ms'de bir tuval örneklenir, DOLU hücre üstünde (yazı, düğme,
//      kart arkası) boyalı piksel 0. Uçuş görüldü mü bilgi olarak yazılır (yolu olmayan robot yerinde belirir).
for (const yol of ['/', '/beyin', '/robots', '/yatirimci', '/cevaplar']) for (const w of [375, 1280]) {
  const { p, h, acilis } = await ac(yol, w, 'light', 'eski', true, 40); const dolu = Math.max(0, ...acilis.map(x => x.dolu || 0)), yolda = Math.max(0, ...acilis.map(x => x.yolda || 0));
  const ok12 = dolu === 0 && acilis.length >= 20 && !h.length; if (!ok12) kotu++; sonuc.push({ siteUcus: yol, w, ornek: acilis.length, dolu, yolda, hata: h, ok: ok12 });
  console.log(ok12 ? '✓' : '✗', 'site uçuşu ·', yol, w, `örnek ${acilis.length} · dolu üstü en çok ${dolu} px · yolda en çok ${yolda} px (uçuş ${yolda >= 50 ? 'var' : 'yok'})`, h[0] || ''); await p.close(); }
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
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(sonuc, null, 1));
console.log(`arka: ${sonuc.length - kotu}/${sonuc.length}`); await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

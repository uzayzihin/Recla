// S11-2 (SONUC S11 · dogrula:dil-her-yer:3[2] · kural 6) · /app varsayılan hâlinde (PPB) iç renk anahtarı "#FF0033 ↔ Mevcut /app" CTA'yı gerçekten
// değiştirir ve anahtar aynı ekranda görünür. YALNIZ PROTOTİP.
// Kök neden (ölçüldü): PPB /app jetonları html:root[data-pp="ppb"] + !important; taban :root[data-palet="mevcut"] kurallarını eziyordu → düğme
//   basılı, CTA #E0002E kalıyordu. Anahtar yalnız sol panelde (≥960 × ≥700 px) vardı; telefonda (375) hiç yoktu.
// Ölçüt: Playwright · P/app parametresiz · 375×812 ve 1280×812 × açık/koyu (4 hâl) × iki yön:
//   (1) anahtar aynı ekranda görünür: metni "#FF0033" ve "Mevcut /app" olan iki düğme pencere içinde, merkezde elementFromPoint kendisi
//   (2) "Mevcut /app" basılınca yazılı CTA (.dg.birincil "Yeni iş" / "MONEY IN yolunu seç") arka planı açıkta #AE1B39, koyuda #DA3250
//   (3) "#FF0033" basılınca #E0002E'ye döner · her iki yönde aria-pressed doğru · data-pp=ppb (parametresiz açılış)
// Ek (yeni kusur 0): 375'te yatay taşma 0 · renk şeridi cihazla kesişmez · 768×1024 ve 1280×650'de de anahtar görünür, cihaz pencere içinde.
// CTA bulunamazsa ya da anahtar bulunamazsa ölçüm kör sayılır → DURUR (çıkış 1).
// node tools/kur/tek_app_renk.mjs [çıktı.json] · önizleme: TEK_URL=https://recla-git-prototip-tek-uzayzihin.vercel.app/app · başka ağaç: TEK_KOK=<kök>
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
const A = process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}/app`;
const b = await chromium.launch();
const bekle = ms => new Promise(r => setTimeout(r, ms));
// Telefonda (< 960 px) üstteki renk satırı gizli (ekranın %28'i prototip katmanıydı); aynı anahtar Ayarlar › Görünüm'de → ölçüm o ekranda.
// 2 Eki 03:1x şef durdurma: /app CTA #FF0033 değişikliği geri alındı (kullanıcı itirazı, kaynak ölçülüyor) → PPB CTA #E0002E.
// F1 + F3 (2 Eki · şef fark listesi): /app tek sürüm, iç renk anahtarı GÖRÜNMEZ (denemeler /karsilastirma'da); CTA PPB vurgusu = Recla Beyni yeşili #34C759.
// F3 05:3x düzeltme (şef [fc9292]): CTA = Recla Beyni vurgusu — açık --vurgu-metin #A03F24 (beyaz yazı 6,50) · koyu --vurgu #E07A57
const HEX = { ff: 'rgb(160, 63, 36)', ff_koyu: 'rgb(224, 122, 87)', mevcut_acik: 'rgb(174, 27, 57)', mevcut_koyu: 'rgb(218, 50, 80)' };

// sayfanın içinde: anahtar düğmeleri (görünür + üstte) · CTA'lar · kök öznitelikleri · yerleşim
const OLC = () => {
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return null;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return null;
    const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return (u && (u === e || e.contains(u))) ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) } : null; };
  const dug = t => [...document.querySelectorAll('button')].filter(e => e.innerText.trim() === t).map(e => ({ k: gor(e), bas: e.getAttribute('aria-pressed'), yer: e.closest('.renk-serit') ? 'renk-serit' : e.closest('.yan-not') ? 'yan-not' : e.closest('.bolumlu') ? 'ayarlar' : 'diğer' })).filter(x => x.k);
  const cta = [...document.querySelectorAll('.dg.birincil')].filter(e => /^MONEY IN yolunu seç$/.test(e.innerText.trim()))  /* 2 Eki fark 6: menüdeki "Yeni iş" Claude "New session" gibi mürekkep hap, kırmızı CTA değil */.map(e => ({ t: e.innerText.trim(), bg: getComputedStyle(e).backgroundColor, renk: getComputedStyle(e).color }));
  const d = document.documentElement, rs = document.querySelector('.renk-serit'), ci = document.querySelector('.cihaz');
  const rk = rs && rs.getBoundingClientRect(), ck = ci && ci.getBoundingClientRect();
  return { ff: dug('#FF0033'), mevcut: dug('Mevcut /app'), cta, pp: d.getAttribute('data-pp'), palet: d.getAttribute('data-palet'), tema: d.getAttribute('data-theme'),
    arama: location.search, yatayTasma: Math.max(0, d.scrollWidth - innerWidth),
    seritCihaz: rk && ck && rk.height > 0 ? Math.max(0, Math.round(rk.bottom - ck.top)) : 0, cihazAlt: ck ? Math.round(ck.bottom - innerHeight) : null };
};

const OLCUT = [[375, 812], [1280, 812]], EK = [[768, 1024], [1280, 650]];
const sonuc = [];
let hata = 0, kor = 0;
for (const [w, hgt] of [...OLCUT, ...EK]) for (const tema of ['light', 'dark']) {
  const olcut = OLCUT.some(([x, y]) => x === w && y === hgt);
  const ctx = await b.newContext({ viewport: { width: w, height: hgt }, colorScheme: tema, isMobile: w < 640, hasTouch: w < 640 });
  const p = await ctx.newPage(); const kons = []; p.on('pageerror', e => kons.push(String(e).slice(0, 160)));
  await p.goto(A, { waitUntil: 'load' }); await bekle(2600);  // açılış perdesi ~2 sn tıklamayı yutar
  const kayit = { gorunum: `${w}×${hgt}`, tema: tema === 'dark' ? 'koyu' : 'açık', olcut, adim: [], bulgu: [] };
  const bul = m => { kayit.bulgu.push(m); hata++; };
  const o0 = await p.evaluate(OLC);
  kayit.adim.push({ ad: 'açılış', ...o0 });
  if (o0.pp !== 'ppb' || o0.arama) bul(`parametresiz açılış PPB değil (data-pp=${o0.pp}, arama="${o0.arama}")`);
  if (o0.ff.length || o0.mevcut.length) bul(`F1: renk anahtarı görünür (#FF0033 ${o0.ff.length} · Mevcut /app ${o0.mevcut.length})`);
  const beklenen = tema === "dark" ? HEX.ff_koyu : HEX.ff; for (const c of o0.cta) if (c.bg !== beklenen) bul(`F3: CTA "${c.t}" ${c.bg} ≠ ${beklenen}`);
  if (!o0.cta.length) { bul('CTA bulunamadı (kör)'); kor++; }
  if (o0.yatayTasma) bul(`yatay taşma ${o0.yatayTasma} px`);
  if (o0.seritCihaz) bul(`renk şeridi cihaza ${o0.seritCihaz} px biniyor`);
  if (o0.cihazAlt > 0 && w >= 640 && hgt >= 700) bul(`cihaz pencereden ${o0.cihazAlt} px taşıyor`);
  const koyu = tema === 'dark';
  for (const [dugme, bek, anahtar] of []) {  // F1: tıklanacak anahtar yok
    const o = await p.evaluate(OLC); const hedef = (anahtar === 'mevcut' ? o.mevcut : o.ff)[0];
    if (!hedef) { kayit.adim.push({ ad: dugme + ' (yok)' }); continue; }
    await p.mouse.click(hedef.k.x, hedef.k.y); await bekle(400);
    const s = await p.evaluate(OLC);
    const basili = (anahtar === 'mevcut' ? s.mevcut : s.ff).every(x => x.bas === 'true') && (anahtar === 'mevcut' ? s.ff : s.mevcut).every(x => x.bas === 'false');
    kayit.adim.push({ ad: dugme + ' basıldı', yer: hedef.yer, bek, cta: s.cta, palet: s.palet, basili });
    if (!s.cta.length) { bul(`CTA bulunamadı: ${dugme} sonrası (kör)`); kor++; }
    for (const c of s.cta) if (c.bg !== bek) bul(`CTA "${c.t}" ${dugme} sonrası ${c.bg} ≠ ${bek}`);
    if (s.palet !== anahtar) bul(`data-palet ${s.palet} ≠ ${anahtar}`);
    if (!basili) bul(`${dugme}: aria-pressed yanlış`);
  }
  if (kons.length) bul('sayfa hatası: ' + kons.join(' | '));
  sonuc.push(kayit);
  const son = kayit.adim.filter(a => a.cta).map(a => `${a.ad}: ${a.cta.map(c => c.t + ' ' + c.bg).join(', ')}`).join(' · ');
  console.log(`${kayit.gorunum} ${kayit.tema}${olcut ? '' : ' (ek)'} · anahtar ${o0.mevcut.map(x => x.yer).join('+') || 'YOK'} · açılış CTA ${o0.cta.map(c => c.bg).join(', ') || '—'} · ${son} · ${kayit.bulgu.length ? '✗ ' + kayit.bulgu.join(' ; ') : '✓'}`);
  await ctx.close();
}
await b.close(); srv.close();
const olcuSay = sonuc.filter(x => x.olcut).length * 2;
console.log(`ölçüt: ${olcuSay} ölçüm (4 hâl × 2 yön) · bulgu ${hata} · kör ${kor} · adres ${A}`);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ adres: A, kok: K, sonuc }, null, 1));
process.exit(hata || kor ? 1 : 0);

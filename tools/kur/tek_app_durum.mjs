// S3-3 (SONUC S3 · dogrula:dil-her-yer:3[1]) · /app Recla Beyni durum satırı sol paneldeki "Recla" başlığına ve logoya binmez. YALNIZ PROTOTİP.
// Kök neden (ölçüldü): .sahne esnek kutu, align-items:center; sol panel (.yan-not) 675 px, sahnenin iç yüksekliği 1280×812'de 543 px →
//   taşan panel YUKARI da taşıyor (üstü 187, sahnenin üstü 253), başlığı bandın durum satırının (189-225) üstüne biniyor.
// Ölçüt: Playwright · 1024×768 · 1280×812 · 1280×900 · 1440×900 · 375×812 × açık/koyu · P/app (+ #b · #c ek).
//   (1) .bb-app .bb-durum kutusu ∩ sol panel başlığı (.yan-not > b, metni "Recla") ve logosu (.yan-not > b > span) = 0 px² (getBoundingClientRect)
//   (2) ek: durum kutusunda 8 px ızgarayla elementFromPoint → bandın dışından öğe 0 nokta
//   (3) ek (yeni kusur 0): sol panelin alt kenarı pencere içinde (gövde overflow:hidden; pencereden taşan kısım erişilemez) · panel kendi içinde kayar
// Geniş görünümde panel başlığı bulunamazsa ölçüm kör sayılır → DURUR. Kesişim > 0 ya da (2)/(3) > 0 → çıkış 1.
// node tools/kur/tek_app_durum.mjs [çıktı.json]  ·  önizleme: TEK_URL=https://recla-git-prototip-tek-uzayzihin.vercel.app/app node tools/kur/tek_app_durum.mjs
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
const bekle = ms => new Promise(r => setTimeout(r, ms));

// sayfanın içinde: durum kutusu, panel başlığı + logo, kesişimler, ızgara, panelin erişilebilirliği
const OLC = () => {
  const kutu = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const kes = (a, c) => (!a || !c) ? 0 : Math.max(0, Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y));
  const bant = document.querySelector('.bb-app'), durumEl = document.querySelector('.bb-app .bb-durum');
  const yan = document.querySelector('.yan-not'), bas = yan && yan.querySelector(':scope > b'), logo = bas && bas.querySelector(':scope > span');
  const durum = kutu(durumEl), baslik = kutu(bas), logoK = kutu(logo), yanK = kutu(yan);
  const yanGorunur = !!yanK && yanK.w > 0 && yanK.h > 0;
  const basMetin = bas ? [...bas.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '';
  let yabanci = 0, nokta = 0; const ornek = [];
  if (durum && durum.w > 0) for (let y = durum.y + 2; y < durum.y + durum.h - 1; y += 8) for (let x = durum.x + 2; x < durum.x + durum.w - 1; x += 8) {
    const e = document.elementFromPoint(x, y); nokta++;
    if (e && !bant.contains(e)) { yabanci++; if (ornek.length < 3) ornek.push(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '') + ' @' + Math.round(x) + ',' + Math.round(y)); }
  }
  // panel erişilebilir mi: alt kenarı pencere içinde; içerik sığmıyorsa panel kendi içinde kayıyor mu
  let yanTasma = 0, yanKayar = false;
  if (yanGorunur) { yanTasma = Math.max(0, Math.round(yanK.y + yanK.h - innerHeight)) + Math.max(0, Math.round(-yanK.y)); yanKayar = yan.scrollHeight > yan.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(yan).overflowY); if (yan.scrollHeight > yan.clientHeight + 1 && !yanKayar) yanTasma += yan.scrollHeight - yan.clientHeight; }
  return {
    durum_metni: durumEl ? durumEl.textContent.trim().slice(0, 140) : null,
    durum, baslik, logo: logoK, yan: yanK, yanGorunur, basMetin,
    kesisim_baslik: Math.round(kes(durum, baslik)), kesisim_logo: Math.round(kes(durum, logoK)),
    kesisim_cihaz: Math.round(kes(durum, kutu(document.querySelector('.cihaz')))),
    izgara: { nokta, yabanci, ornek }, yanTasma, yanKayar,
    sayfa: { ic: innerWidth + '×' + innerHeight, tema: matchMedia('(prefers-color-scheme: dark)').matches ? 'koyu' : 'açık' }
  };
};

const GORUNUM = [[1024, 768], [1280, 812], [1280, 900], [1440, 900], [375, 812]];
const EKRAN = ['', '#b', '#c'];  // '' = P/app (ölçüt) · #b · #c ek

async function gorunum(w, h, tema) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema });
  const p = await c.newPage(); const hata = [];
  p.on('pageerror', e => hata.push(String(e).slice(0, 160)));
  const sonuc = [];
  for (const ek of EKRAN) {
    await p.goto('about:blank'); await p.goto(A + ek, { waitUntil: 'load' });
    // açılış perdesi ~2 sn · durum satırı hareket.json gelince dolar (en çok 8 sn bekle)
    await bekle(2400);
    try { await p.waitForFunction(() => { const s = document.querySelector('.bb-app .bb-durum span'); return s && /·/.test(s.textContent); }, null, { timeout: 8000 }); } catch { hata.push((ek || '/app') + ': durum satırı dolmadı'); }
    await p.evaluate(() => document.fonts && document.fonts.ready);
    await bekle(300);
    sonuc.push({ ekran: ek || '/app', ...(await p.evaluate(OLC)) });
  }
  await c.close();
  return { v: `${w}×${h} ${tema === 'dark' ? 'koyu' : 'açık'}`, genis: w >= 960 && h >= 700, sonuc, hata };
}

const v = [];
for (const [w, h] of GORUNUM) for (const t of ['light', 'dark']) v.push(await gorunum(w, h, t));
await b.close(); srv.close();

const kor = [], bulgu = [], ek = [];
for (const g of v) for (const s of g.sonuc) {
  const ad = g.v + ' ' + s.ekran;
  if (g.genis && (!s.yanGorunur || s.basMetin !== 'Recla' || !s.logo || !s.logo.w)) kor.push(ad + ': sol panel başlığı/logosu bulunamadı (' + JSON.stringify(s.basMetin) + ')');
  if (!s.durum || !s.durum.w) kor.push(ad + ': durum satırı yok');
  const k = s.kesisim_baslik + s.kesisim_logo;
  if (k > 0) (s.ekran === '/app' ? bulgu : ek).push(`${ad}: durum ∩ başlık ${s.kesisim_baslik} px² · ∩ logo ${s.kesisim_logo} px²`);
  if (s.izgara.yabanci) ek.push(`${ad}: durum kutusunda bant dışı öğe ${s.izgara.yabanci}/${s.izgara.nokta} nokta (${s.izgara.ornek.join(' · ')})`);
  if (s.yanTasma) ek.push(`${ad}: sol panel pencereden ${s.yanTasma} px taşıyor (erişilemez)`);
  if (s.kesisim_cihaz) ek.push(`${ad}: durum ∩ telefon çerçevesi ${s.kesisim_cihaz} px²`);
}
const ozet = {
  adres: A,
  gorunum: v.map(g => ({ v: g.v, hata: g.hata, olcum: g.sonuc.map(s => ({ ekran: s.ekran, durum_y: s.durum && [Math.round(s.durum.y), Math.round(s.durum.y + s.durum.h)], baslik_y: s.yanGorunur ? [Math.round(s.baslik.y), Math.round(s.baslik.y + s.baslik.h)] : 'panel gizli', kesisim: s.kesisim_baslik + s.kesisim_logo, yabanci: s.izgara.yabanci, yanTasma: s.yanTasma, yanKayar: s.yanKayar })) })),
  olcut_kesisim_px2: v.flatMap(g => g.sonuc.filter(s => s.ekran === '/app')).reduce((t, s) => t + s.kesisim_baslik + s.kesisim_logo, 0),
  bulgu, ek, kor
};
writeFileSync(process.argv[2] || join(process.env.TMPDIR || '/tmp', 'tek-app-durum.json'), JSON.stringify({ ozet, ham: v }, null, 1));
console.log(JSON.stringify(ozet, null, 1));
if (kor.length || bulgu.length || ek.length) {
  console.error(`DURDU · S3-3: ölçüt kesişim ${ozet.olcut_kesisim_px2} px² (${bulgu.length} görünüm) · ek bulgu ${ek.length} · kör ${kor.length}`);
  process.exitCode = 1;
}

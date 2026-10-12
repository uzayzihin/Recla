// TEK SON ölçümü · prototip/tek "canlıya alınmış gibi" (tools/kur/kur_tek_son.py) · kabuk 0 · yasak metin 0 · parametreyle değişim 0 · eski prototipe bağlantı 0 · kırık 0 · konsol 0
// node tools/kur/tek_son_olc.mjs <ekran klasörü>                 → bu ağacı yerelde sunar (127.0.0.1)
// TEK_URL=https://…vercel.app node tools/kur/tek_son_olc.mjs <klasör> → önizlemede koşar
// KOK=<başka ağaç> → o ağacı sunar (kırmızı örnek: prototip/tek'in git archive'ı; kabuk ve seçiciler orada GÖRÜNMELİ → çıkış 1)
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.argv[2] || '.'; mkdirSync(OUT, { recursive: true });
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
// Vercel cleanUrls: /robots → robots.html (aynı adlı klasör varken de)
function dosya(y) { let f = join(K, y); if (existsSync(f) && statSync(f).isDirectory()) f = existsSync(join(f, 'index.html')) ? join(f, 'index.html') : f.replace(/\/$/, '') + '.html'; else if (!existsSync(f) && existsSync(f + '.html')) f = f + '.html'; return existsSync(f) && statSync(f).isFile() ? f : null; }
const srv = http.createServer((q, s) => { const y = decodeURIComponent(new URL(q.url, 'http://x').pathname); const f = dosya(y);
  if (!f) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const B = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, ''), YEREL = !process.env.TEK_URL;

const YASAK = /prototip|palet|senaryo|\bP[0-4]\b|Mevcut \/app|\bGezin\b|sürüm \w{7,8}\b/i;
const ESKI = /^\/(p|pb|palet|prototip|karsilastirma)(\/|$)/;
// 2 Eki şef [87765c]: /karsilastirma (B34 durağan, parca/karsilastirma.json) ve /p/sigma-center (parca/sigma.json) gerçek sayfa;
// öteki /p/* · /pb · /palet · /prototip · /karsilastirma/<alt> eski prototip sayılmaya devam eder.
const GERCEK = /^\/(karsilastirma|p\/sigma-center)\/?$/;
const eskiMi = y => ESKI.test(y) && !GERCEK.test(y);
const KABUK = '#rc-serit,#rc-harita,#rc-gorunum,.yan-not,.renk-serit,.durum-cubugu,.ada,.ev-cizgisi,#rc-senaryo,#rc-kopya,.akis-sor';
const b = await chromium.launch();
const sonuc = { taban: B, kok: K, ekran: [], yasak: [], kabuk: [], param: [], baglanti: {}, kirik: [], eski: [], konsol: [] };

async function sayfa(w, tema) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema, deviceScaleFactor: 1 });
  const p = await c.newPage();
  p.on('pageerror', e => sonuc.konsol.push(`${w}/${tema} pageerror ${e.message}`.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error') sonuc.konsol.push(`${w}/${tema} ${p.url().replace(B, '')} ${m.text()}`.slice(0, 220)); });
  return [c, p];
}
const tara = (p, yer) => p.evaluate(([KABUK, ys, yer]) => {
  const YASAK = new RegExp(ys, 'i');
  const vis = e => { for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const yasak = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const t = tw.currentNode, el = t.parentElement; const x = t.textContent; if (el && (YASAK.test(x) || YASAK.test(x.toLocaleLowerCase('tr'))) && vis(el)) yasak.push(`${yer} · "${x.trim().slice(0, 60)}"`); }
  document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => { ['aria-label', 'title', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v && YASAK.test(v.toLocaleLowerCase('tr')) && vis(e)) yasak.push(`${yer} · @${a}="${v.slice(0, 60)}"`); }); });
  if (YASAK.test(document.title.toLocaleLowerCase('tr'))) yasak.push(`${yer} · <title>${document.title}`);
  const kabuk = [...document.querySelectorAll(KABUK)].filter(vis).map(e => `${yer} · ${e.tagName}#${e.id}.${e.className}`);
  const cerceve = [...document.querySelectorAll('.cihaz')].filter(e => parseFloat(getComputedStyle(e).borderTopLeftRadius) > 0 && vis(e)).map(e => `${yer} · telefon çerçevesi (radius ${getComputedStyle(e).borderTopLeftRadius})`);
  // kabuğun içindeki bağlantılar (gizli Gezin haritası vb.) tıklanamaz: sayılmaz; gizli menüler (çekmece, menü paneli) sayılır
  const bag = [...document.querySelectorAll('a[href]')].filter(a => !a.closest(KABUK)).map(a => a.getAttribute('href'));
  const kabukBag = [...document.querySelectorAll('a[href]')].filter(a => a.closest(KABUK) && vis(a)).map(a => `${yer} · görünür kabuk bağlantısı ${a.getAttribute('href')}`);
  return { yasak, kabuk: kabuk.concat(cerceve, kabukBag), bag };
}, [KABUK, YASAK.source, yer]);
const imza = p => p.evaluate(() => { const d = document.documentElement; const k = document.getElementById('kok');
  return JSON.stringify({ pp: d.getAttribute('data-pp'), theme: d.getAttribute('data-theme'), palet: d.getAttribute('data-palet'), zemin: d.getAttribute('data-zemin'), wrap: d.getAttribute('data-wrap'), baslik: d.getAttribute('data-baslik'), olcek: d.style.getPropertyValue('--rc-olcek'),
    vurgu: getComputedStyle(d).getPropertyValue('--vurgu').trim(), bg: getComputedStyle(document.body).backgroundColor, kok: k ? k.innerText.replace(/\s+/g, ' ').slice(0, 160) : null }); });

// 1 · ekranlar + yasak metin + kabuk (1c: /app alt sayfaları da): / ve /app × 375 · 1280 × açık · koyu; /app'te 5 sekme + çekmece
for (const tema of ['light', 'dark']) for (const w of [375, 1280]) {
  const [c, p] = await sayfa(w, tema);
  for (const yol of ['/', '/app']) {
    await p.goto('about:blank'); await p.goto(B + yol, { waitUntil: 'load' }); await p.waitForTimeout(2600);
    const ad = `${yol === '/' ? 'site' : 'app'}-${w}-${tema === 'light' ? 'acik' : 'koyu'}`;
    await p.screenshot({ path: join(OUT, ad + '.png') }); sonuc.ekran.push(ad + '.png');
    const r = await tara(p, ad); sonuc.yasak.push(...r.yasak); sonuc.kabuk.push(...r.kabuk); r.bag.forEach(h => (sonuc.baglanti[h] ||= ad));
    if (yol === '/') { const t = await p.evaluate(() => document.body.scrollHeight); for (let y = 812; y < t; y += 700) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(120); const s = await tara(p, `${ad}@${y}`); sonuc.yasak.push(...s.yasak); sonuc.kabuk.push(...s.kabuk); } }
    if (yol === '/app') {
      const sek = await p.$$eval('.sekme-cubugu .sekme', l => l.length);
      for (let i = 0; i < sek; i++) { await p.locator('.sekme-cubugu .sekme').nth(i).click({ force: true }).catch(() => {}); await p.waitForTimeout(500); const s = await tara(p, `${ad}/sekme${i + 1}`); sonuc.yasak.push(...s.yasak); sonuc.kabuk.push(...s.kabuk); s.bag.forEach(h => (sonuc.baglanti[h] ||= ad)); }
      await p.evaluate(() => window.__rcApp && window.__rcApp.cekmeceAc && window.__rcApp.cekmeceAc()); await p.waitForTimeout(700);
      if (w === 375 && tema === 'light') { await p.screenshot({ path: join(OUT, `app-375-acik-menu.png`) }); sonuc.ekran.push('app-375-acik-menu.png'); }
      const s = await tara(p, `${ad}/menü`); sonuc.yasak.push(...s.yasak); sonuc.kabuk.push(...s.kabuk); s.bag.forEach(h => (sonuc.baglanti[h] ||= ad));
    }
  }
  await c.close();
}
// 1b · /app derin ekranları (DERIN, senaryo A): her ekran yeni yüklemeyle (önce about:blank; yalnız hash değişimi ekranı kurmaz)
const DERIN_EKRAN = ['giris', 'karsilama', 'menu', 'konusma', 'sohbetler', 'sistemler', 'robotlar', 'araclar', 'isler', 'ara', 'yonet', 'ayarlar', 'yardim', 'kurulum', 'musteridetay', 'cikti', 'isletmeler', 'moneyin', 'ekle', 'ses', 'yenisistem', 'durdur', 'marketing', 'automation', 'business', 'randevu', 'aramusteri', 'taslak', 'aktifisler', 'sistemsec', 'baglam'];
for (const [w, tema] of [[375, 'light'], [1280, 'dark']]) {
  const [c, p] = await sayfa(w, tema);
  for (const e of DERIN_EKRAN) {
    await p.goto('about:blank'); await p.goto(`${B}/app#a-${e}`); await p.waitForTimeout(1500);
    const s = await tara(p, `app-${w}-${tema === 'light' ? 'acik' : 'koyu'}#${e}`); sonuc.yasak.push(...s.yasak); sonuc.kabuk.push(...s.kabuk); s.bag.forEach(h => (sonuc.baglanti[h] ||= `/app#${e}`));
  }
  await c.close();
}
// 1c · /app alt sayfaları (şef [87765c] 2 Eki: tek_son_olc bunları da tarar; kırmızı örnek c0a352c6 önizlemesi, üst şerit
//      "Prototip · örnek kayıtlar…" + /app/runkeyboard "PROTOTİP" rozeti → KIRMIZI olmalı). Sayfa boyunca kaydırarak, 4 ekran.
const APP_ALT = ['/app/moduller', '/app/hesaplar', '/app/mentor', '/app/runkeyboard'];
sonuc.app_alt = {};
for (const tema of ['light', 'dark']) for (const w of [375, 1280]) {
  const [c, p] = await sayfa(w, tema);
  for (const yol of APP_ALT) {
    await p.goto('about:blank'); await p.goto(B + yol, { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const ad = `${yol.slice(1).replace(/\//g, '_')}-${w}-${tema === 'light' ? 'acik' : 'koyu'}`;
    await p.screenshot({ path: join(OUT, ad + '.png') }); sonuc.ekran.push(ad + '.png');
    const once = sonuc.yasak.length;
    const r = await tara(p, ad); sonuc.yasak.push(...r.yasak); sonuc.kabuk.push(...r.kabuk); r.bag.forEach(h => (sonuc.baglanti[h] ||= ad));
    const t = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 700; y < t; y += 700) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(120); const s = await tara(p, `${ad}@${y}`); sonuc.yasak.push(...s.yasak.map(x => x.replace(`${ad}@${y}`, ad))); sonuc.kabuk.push(...s.kabuk.map(x => x.replace(`${ad}@${y}`, ad))); }
    sonuc.yasak = [...new Set(sonuc.yasak)];  // kaydırmada aynı metin tek sayılır
    sonuc.app_alt[ad] = sonuc.yasak.length - once;
  }
  await c.close();
}
sonuc.yasak = [...new Set(sonuc.yasak)]; sonuc.kabuk = [...new Set(sonuc.kabuk)];
// ad istisnası: robot adı ve ders bölüm adı (kur_tek_son.py dokunmaz) ayrı sayılır, yasak sayısına girmez
const ISTISNA = /Tip prototipi robotu|tip-prototip|§13 Prototip \/ araç/;
sonuc.istisna = sonuc.yasak.filter(x => ISTISNA.test(x)); sonuc.yasak = sonuc.yasak.filter(x => !ISTISNA.test(x));

// 2 · parametre / hash / kayıtlı seçim denemesi: her biri açılış varsayılanıyla aynı imza vermeli
const DENE = [['/app', ''], ['/app', '?palet=p1'], ['/app', '?palet=p0'], ['/app', '?palet=taban'], ['/app', '?tema=koyu'], ['/app', '?baslik=tip'], ['/app', '?zemin=kareli&olcek=2&wrap=kapali'],
  ['/app', '#b'], ['/app', '#c'], ['/app', '#a-mevcut'], ['/app', '#b-mevcut'], ['/app', '#fikir'], ['/app', '#tarama'], ['/app', '?palet=p3#c-mevcut'], ['/app', 'KAYIT'],
  ['/', ''], ['/', '?palet=p2'], ['/', '?tema=koyu'], ['/', '?baslik=tip&zemin=kareli'], ['/', 'KAYIT']];
{
  const [c, p] = await sayfa(1280, 'light'); const taban = {};
  for (const [yol, ek] of DENE) {
    await p.goto('about:blank');
    if (ek === 'KAYIT') { await p.goto(B + yol); await p.evaluate(() => { localStorage.setItem('rc-proto', JSON.stringify({ v: 2, palet: 'p4', tema: 'koyu', baslik: 'tip' })); localStorage.setItem('rc-pb2', JSON.stringify({ zemin: 'kareli', olcek: 2, wrap: 'kapali' })); }); await p.goto('about:blank'); await p.goto(B + yol); }
    else await p.goto(B + yol + ek);
    await p.waitForTimeout(2400);
    const i = await imza(p), adres = p.url().replace(B, '');
    if (ek === '') taban[yol] = i;
    const ayni = i === taban[yol];
    sonuc.param.push({ yol, deneme: ek || '(yok)', adres, ayni, ...(ayni ? {} : { imza: i, taban: taban[yol] }) });
    if (ek === '#b' || ek === '?palet=p1') { await p.screenshot({ path: join(OUT, `param-${ek.replace(/\W/g, '')}.png`) }); sonuc.ekran.push(`param-${ek.replace(/\W/g, '')}.png`); }
  }
  // çalışırken hash değiştirme (adres çubuğuna #b yazmak) senaryoyu değiştirmemeli
  await p.goto('about:blank'); await p.goto(B + '/app'); await p.waitForTimeout(2400); const once = await imza(p);
  await p.evaluate(() => { location.hash = 'b-mevcut'; }); await p.waitForTimeout(800);
  sonuc.param.push({ yol: '/app', deneme: 'çalışırken #b-mevcut', adres: p.url().replace(B, ''), ayni: (await imza(p)) === once });
  await c.close();
}

// 3 · bağlantılar: / ve /app'te DOM'daki her a[href] (sekmeler + çekmece dahil) · eski prototipe 0 · kırık 0
const ic = Object.keys(sonuc.baglanti).filter(h => h.startsWith('/') && !h.startsWith('//'));
for (const h of ic) {
  const yol = h.split(/[?#]/)[0] || '/';
  if (eskiMi(yol)) sonuc.eski.push(`${h} (${sonuc.baglanti[h]})`);
  let ok;
  if (YEREL) ok = !!dosya(yol) || /^\/(app|ret|randevu)(\/|$)/.test(yol);
  else { try { const r = await fetch(B + yol, { redirect: 'follow' }); ok = r.status < 400; } catch { ok = false; } }
  if (!ok) sonuc.kirik.push(h);
}
sonuc.baglanti_sayi = { toplam: Object.keys(sonuc.baglanti).length, ic: ic.length, dis: Object.keys(sonuc.baglanti).length - ic.length };
if (YEREL) sonuc.konsol = sonuc.konsol.filter(x => !/hareket(-tam)?\.json|canli\.json|Failed to load resource: the server responded with a status of 404/.test(x)).concat(['(yerel: Vercel yönlendirmeli canlı veri istekleri süzüldü; kesin konsol ölçümü önizlemede)']);
const param_fark = sonuc.param.filter(x => !x.ayni);
const kirmizi = sonuc.yasak.length + sonuc.kabuk.length + param_fark.length + sonuc.eski.length + sonuc.kirik.length + (YEREL ? 0 : sonuc.konsol.length);
sonuc.ozet = { yasak: sonuc.yasak.length, istisna_ad: sonuc.istisna.length, kabuk: sonuc.kabuk.length, param_deneme: sonuc.param.length, param_fark: param_fark.length, eski_baglanti: sonuc.eski.length, kirik: sonuc.kirik.length, konsol: sonuc.konsol.length, ekran: sonuc.ekran.length, karar: kirmizi ? 'KIRMIZI' : 'YEŞİL' };
writeFileSync(join(OUT, 'olcum.json'), JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc.ozet));
await b.close(); srv.close();
process.exit(kirmizi ? 1 : 0);

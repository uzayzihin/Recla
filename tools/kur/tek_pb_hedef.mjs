// S3-4 (liste35 · SONUC S3 · dogrula:app-kullanici:3[2] · dogrula:dil-her-yer:3[12] · anayasa S3 "claude iphone gibi yazi karakteri ve olceklendirmesi")
// /pb karşılaştırma kopyasında dokunma hedefleri ve karşılama sorusunun ölçüsü, P/app'teki gibi. YALNIZ PROTOTİP · ölçüm (yazma 0).
// Ölçüt (liste35 S3-4): P/pb 375×812 ve 1280×812 × açık/koyu. Görünür etkileşimli öğelerde getBoundingClientRect genişliği ya da yüksekliği
//   44 CSS px'in altında kalan hedef 0 (adı geçen 12 hedef dahil) · karşılama h1 375'te 30 px, 1280'de 40 px.
// Kapsam: ilk açılış (2,6 sn açılış perdesi için 3 sn) + Gezin haritasının /pb ekranlarının hepsi (liste elle değil /prototip/serit.js
//   harita.pb'den; derin bağlantı #<ekran>, her ekran temiz yüklemede). Ekranın dışına kaymış öğeler de sayılır (boy kaydırmadan bağımsız).
//   Görünür = en az 1×1 px, kapalı çekmecede / aria-hidden / hidden / inert altında değil, zincirde display:none · visibility:hidden · opacity 0 yok.
//   Tabaka açıkken arkadaki ekran (.ekranlar.arkada, scale .93) hedef sayılmaz YALNIZ örtülüyse (merkezde elementFromPoint öğenin kendisi değil);
//   örtülmemiş arkada öğesi hedeftir. 37a40b3'teki 40,9×40,9 bulgusunun kökü buydu: ilk açılışta tabaka açık, 12 hedef arkada küçülmüş.
// h1: .karsila h1 hesaplanmış font-size (Aa ölçeği 1'de) + her satırının merkezi örtülü değil (elementFromPoint h1'in içinde): kapı 375×812,
//   1280×900 ve 1440×900'de. 1280×812 yalnız bilgi: cihaz çerçevesinde karşılama bandı 174 px (üst çubuk altı → yazma kutusu), robot 76 px +
//   40 px h1 (3 satır 137 px) sığmaz; ölçüt 1280'de 40 px istiyor, P/app aynı görünümde 5/5 örtülü (HAFIZA prototip: 1280×812 içerik alanı).
// Adı geçen 12 hedef ilk açılışta bulunamazsa, ekran boş basılırsa ya da harita okunamazsa ölçüm kör → DURUR (çıkış 1).
// Bilgi (kapı değil): prototip şeridinin Gezin haritası açıkken <44 bağlantı sayısı (serit.src.js, 83 sayfada ortak; bu maddenin dışı).
// node tools/kur/tek_pb_hedef.mjs [çıktı.json] · önizleme: TEK_ORIGIN=https://recla-git-prototip-tek-uzayzihin.vercel.app · başka ağaç: TEK_KOK=<kök>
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
const ADLAR = ['Menüyü aç', 'Yeni sohbet', 'Ekle', 'Sesle yaz', 'Gönder', 'App Store', 'cryptohighway.app', 'ch1.online', 'Strategic Marketing çalışıyor', 'Değiştir', 'Mesaj', 'Sistem seç'];
const H1 = { 375: 30, 1280: 40 };
const serit = await (await fetch(O + '/prototip/serit.js')).text();
const HV = /^  var V = (.+);$/m.exec(serit);
const EKRAN = HV ? (JSON.parse(HV[1]).harita.pb || { gruplar: [] }).gruplar.flatMap(([, e]) => e) : [];
if (EKRAN.length < 10) { console.error(`DURDU · harita.pb okunamadı (${EKRAN.length} ekran)`); process.exit(1); }

// sayfanın içinde: hedefler, adı geçen 12, h1
const TARA = (ADLAR) => {
  const SEC = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=switch],[role=link],[role=tab],[role=checkbox],[role=radio],[role=menuitem],[tabindex]:not([tabindex="-1"])';
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    if (e.closest('[aria-hidden="true"],[hidden],[inert],.cekmece:not(.acik)')) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false; } return true; };
  const ustte = e => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false; const u = document.elementFromPoint(x, y); return !!u && e.contains(u); };  // ata (ör. .sahne) sayılmaz: çerçeve dışına kırpılmış öğe örtülüdür
  const ad = e => (e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 48);
  const kok = document.getElementById('kok');
  const hedef = [], kucuk = []; let arkadaOrtulu = 0;
  for (const e of document.querySelectorAll(SEC)) {
    if (!gor(e)) continue;
    if (e.closest('.ekranlar.arkada') && !ustte(e)) { arkadaOrtulu++; continue; }
    const r = e.getBoundingClientRect(); const o = { ad: ad(e), etiket: e.tagName.toLowerCase() + (e.getAttribute('role') ? '[role=' + e.getAttribute('role') + ']' : ''), w: +r.width.toFixed(1), h: +r.height.toFixed(1), kok: !!e.closest('#kok') };
    hedef.push(o); if (r.width < 43.995 || r.height < 43.995) kucuk.push(o);
  }
  // adı geçen 12: tabakanın arkasında (.ekranlar.arkada) kalanlar da bulunur ve AYRI yazılır (37a40b3 bulgusu: ilk açılışta tabaka açık, 40,9×40,9)
  const adli = ADLAR.map(a => { const l = [...document.querySelectorAll(SEC)].filter(e => gor(e) && ad(e).startsWith(a)), on = l.filter(e => !e.closest('.ekranlar.arkada'));
    return { ad: a, n: on.length, arkada: l.length - on.length, en_kucuk: l.length ? l.map(e => { const r = e.getBoundingClientRect(); return [+r.width.toFixed(1), +r.height.toFixed(1)]; }).sort((p, q) => Math.min(...p) - Math.min(...q))[0] : null }; });
  const h = document.querySelector('.karsila h1'); let h1 = null;
  if (h && gor(h)) {
    const rg = document.createRange(); rg.selectNodeContents(h);
    const satir = [...rg.getClientRects()].filter(r => r.width > 2 && r.height > 2);
    const ortulu = satir.filter(r => { const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return true; const u = document.elementFromPoint(x, y); return !u || !h.contains(u); }).length;
    h1 = { px: parseFloat(getComputedStyle(h).fontSize), olcek: getComputedStyle(document.documentElement).getPropertyValue('--rc-olcek').trim(), parca: satir.length, ortulu, metin: h.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) };
  }
  return { bos: !kok || kok.children.length === 0, hedef: hedef.length, kucuk, arkadaOrtulu, adli, h1 };
};

const b = await chromium.launch();
async function gorunum(w, h, tema) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, hasTouch: w < 768, isMobile: w < 768 });
  const p = await c.newPage(); const ekran = [];
  for (const [ad, id] of [['İlk açılış', ''], ...EKRAN]) {
    await p.goto('about:blank'); await p.goto(O + '/pb' + (id ? '#' + id : ''), { waitUntil: 'load' });
    await p.waitForTimeout(!id ? 3000 : /kuruluyor|taslak/.test(id) ? 3600 : 2400);
    ekran.push({ ad, id: id || 'ilk', ...await p.evaluate(TARA, ADLAR) });
  }
  // bilgi: prototip şeridinin Gezin haritası (ortak serit.src.js) açıkken <44 bağlantı
  let gezin = null;
  try {
    await p.goto('about:blank'); await p.goto(O + '/pb', { waitUntil: 'load' }); await p.waitForTimeout(3000);
    await p.locator('#rc-serit button', { hasText: 'Gezin' }).first().click({ timeout: 5000 }); await p.waitForTimeout(600);
    gezin = await p.evaluate(() => [...document.querySelectorAll('#rc-harita a, #rc-harita button')].filter(e => { const r = e.getBoundingClientRect(); return r.width >= 1 && r.height >= 1 && getComputedStyle(e).visibility !== 'hidden'; })
      .reduce((a, e) => { const r = e.getBoundingClientRect(); a.toplam++; if (r.width < 43.995 || r.height < 43.995) a.kucuk++; return a; }, { toplam: 0, kucuk: 0 }));
  } catch (e) { gezin = { hata: String(e).slice(0, 120) }; }
  await c.close();
  return { w, h, tema, ekran, gezin };
}
const V = [[375, 812], [1280, 812]], TEMA = ['light', 'dark'];
const sonuc = await Promise.all(V.flatMap(([w, h]) => TEMA.map(t => gorunum(w, h, t))));
// h1 örtülme kapısının geniş ekran görünümleri (çerçeve 852 px'e yakın): yalnız ilk açılış
const H1EK = await Promise.all([[1280, 900], [1440, 900]].flatMap(([w, h]) => TEMA.map(async t => {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: t }); const p = await c.newPage();
  await p.goto(O + '/pb', { waitUntil: 'load' }); await p.waitForTimeout(3000); const r = await p.evaluate(TARA, ADLAR); await c.close();
  return { w, h, tema: t, h1: r.h1 };
})));
await b.close(); srv.close();

const kor = [], hata = [];
for (const g of sonuc) {
  const v = `${g.w} ${g.tema === 'light' ? 'açık' : 'koyu'}`;
  for (const e of g.ekran) {
    if (e.bos || e.hedef === 0) kor.push(`${v} #${e.id} ekran boş (hedef ${e.hedef})`);
    for (const k of e.kucuk) hata.push(`${v} #${e.id} ${k.ad} <${k.etiket}> ${k.w}×${k.h}`);
  }
  const ilk = g.ekran[0];
  for (const a of ilk.adli) {
    if (!a.n && !a.arkada) kor.push(`${v} ilk: "${a.ad}" bulunamadı`);
    else if (!a.n) hata.push(`${v} ilk: "${a.ad}" yalnız açık tabakanın arkasında (.ekranlar.arkada) ${a.en_kucuk.join('×')}`);
    else if (Math.min(...a.en_kucuk) < 43.995) hata.push(`${v} ilk: "${a.ad}" ${a.en_kucuk.join('×')}`); }
  if (!ilk.h1) kor.push(`${v} ilk: .karsila h1 görünür değil`);
  else { if (ilk.h1.olcek !== '1' || Math.abs(ilk.h1.px - H1[g.w]) > 0.05) hata.push(`${v} ilk: h1 ${ilk.h1.px} px (beklenen ${H1[g.w]}, ölçek ${ilk.h1.olcek})`);
    if (ilk.h1.ortulu && g.w < 768) hata.push(`${v} ilk: h1 ${ilk.h1.ortulu}/${ilk.h1.parca} satır örtülü`); }
}
for (const g of H1EK) { const v = `${g.w}×${g.h} ${g.tema === 'light' ? 'açık' : 'koyu'}`;
  if (!g.h1) kor.push(`${v}: .karsila h1 görünür değil`);
  else { if (Math.abs(g.h1.px - 40) > 0.05) hata.push(`${v}: h1 ${g.h1.px} px (beklenen 40)`); if (g.h1.ortulu) hata.push(`${v}: h1 ${g.h1.ortulu}/${g.h1.parca} satır örtülü`); } }
const ozet = {
  olcut: 'liste35 S3-4', kaynak: O, ekran: EKRAN.length + 1, gorunum: sonuc.length, yukleme: sonuc.length * (EKRAN.length + 1),
  hedef_olcum: sonuc.reduce((a, g) => a + g.ekran.reduce((x, e) => x + e.hedef, 0), 0),
  kucuk: hata.length, kor: kor.length,
  adli12: sonuc.map(g => `${g.w} ${g.tema}: ` + g.ekran[0].adli.map(a => `${a.ad} ${a.en_kucuk ? a.en_kucuk.join('×') : '—'}`).join(' · ')),
  h1: [...sonuc, ...H1EK].map(g => `${g.w}×${g.h} ${g.tema}: ${(g.h1 || g.ekran[0].h1) ? (g.h1 || g.ekran[0].h1).px + ' px · örtülü ' + (g.h1 || g.ekran[0].h1).ortulu + '/' + (g.h1 || g.ekran[0].h1).parca : '—'}` + (g.w === 1280 && g.h === 812 ? ' (bilgi, kapı değil)' : '')),
  arkada_ortulu_haric: sonuc.reduce((a, g) => a + g.ekran.reduce((x, e) => x + e.arkadaOrtulu, 0), 0),
  bilgi_gezin_haritasi: sonuc.map(g => `${g.w} ${g.tema}: ` + JSON.stringify(g.gezin)),
  hata: hata.slice(0, 60), kor_liste: kor.slice(0, 30)
};
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ ozet, sonuc }, null, 1));
console.log(JSON.stringify(ozet, null, 1));
if (kor.length) { console.error(`DURDU · ölçüm kör: ${kor.length}`); process.exit(1); }
if (hata.length) { console.error(`DURDU · S3-4: ${hata.length} bulgu`); process.exit(1); }
console.log(`tamam · S3-4 · ${ozet.yukleme} yükleme · ${ozet.hedef_olcum} hedef ölçümü · <44 0 · 12 hedef ≥44 · h1 30/40 · örtülü 0 (375×812 · 1280×900 · 1440×900)`);

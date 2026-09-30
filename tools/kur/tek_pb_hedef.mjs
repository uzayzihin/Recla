// S3-4 (liste35 · SONUC S3 · dogrula:app-kullanici:3[2] · dogrula:dil-her-yer:3[12] · anayasa S3 "claude iphone gibi yazi karakteri ve olceklendirmesi")
// /pb karşılaştırma kopyasında dokunma hedefleri ve karşılama sorusunun ölçüsü, P/app'teki gibi. YALNIZ PROTOTİP · ölçüm (yazma 0).
// Ölçüt (liste35 S3-4): P/pb 375×812 ve 1280×812 × açık/koyu. Görünür etkileşimli öğelerde getBoundingClientRect genişliği ya da yüksekliği
//   44 CSS px'in altında kalan hedef 0 (adı geçen 12 hedef dahil) · karşılama h1 375'te 30 px, 1280'de 40 px.
// Hedef (deneme 2'de genişledi; deneme 1'in kör noktası: rolsüz, yalnız React onPointerDown/Move/Up bağlı div.tutamak 359×13 görülmedi):
//   standart seçici (a[href] · button · input · select · textarea · summary · denetimi olan label · [onclick] · [tabindex≥0] · etkileşimli [role])
//   + React olay bağı (onClick · onPointerDown/Up · onMouseDown/Up · onTouchStart/End · onChange · onInput · onDoubleClick · onKeyDown)
//   + imleci pointer/grab olan en üst öğe. Görünür = en az 1×1 px (1×1 görsel gizli kalıp hariç), hidden / inert / kapalı çekmece altında
//   değil, zincirde display:none · visibility:hidden · opacity 0 · pointer-events:none yok. Ekranın dışına kaymış öğe de sayılır.
//   Tabaka açıkken arkadaki ekran (.ekranlar.arkada, scale .93) hedef sayılmaz YALNIZ örtülüyse (merkezde elementFromPoint öğenin kendisi
//   değil; 1280'de cihaz çerçevesinin dışına kırpılan arka çipler de böyle: merkezde .sahne). Geçici üst bildirim (.bildirim-alan) isabette sayılmaz.
// Durumlar: (1) ilk açılış + Gezin haritasının /pb ekranlarının hepsi (liste /prototip/serit.js harita.pb'den; derin bağlantı #<ekran>, her
//   ekran temiz yüklemede) · (2) /pb'de açılan prototip katmanları: şeridin Gezin haritası (şerit düğmesi ve /pb'nin Daha › "Prototip: akış ve
//   renk" satırı) ve Aa paneli (anahtar kapalı + açık) · (3) TEK_DERIN=1 ile derinlik 1: her ekranda görünür her #kok hedefine basılır, doğan
//   durum ölçülür (TEK_DERIN_V=375,1280 · TEK_DERIN_TEMA=light).
// Kapı ek: açık tabakada merkezi tutamağa düşen başka hedef 0 (ör. "Bitti") · tutamak merkezinde kendisi · sürükleme: tutamağın genişleyen
//   bölgesinden (başlık satırı) aşağı sürükleyince tabaka iner, "Bitti" kapatır, yerinde dokunuş kapatmaz (375 ve 1280).
// h1: .karsila h1 hesaplanmış font-size (Aa ölçeği 1'de) + her satırının merkezi örtülü değil (elementFromPoint h1'in içinde): kapı 375×812,
//   1280×900 ve 1440×900'de. 1280×812 yalnız bilgi (cihaz çerçevesinde karşılama bandı 174 px; ölçüt 1280'de 40 px istiyor).
// Kör (ekran boş, 12'den biri yok, harita okunamadı, katman açılamadı, sürükleme ölçülemedi) → DURUR (çıkış 1).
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

// sayfanın içinde: hedefler (kapsam verilirse yalnız onun içi), adı geçen 12, h1, tutamak
const TARA = ([ADLAR, kapsam]) => {
  const STD = 'a[href],button,input:not([type=hidden]),select,textarea,summary,label,[onclick],[contenteditable=""],[contenteditable=true],[tabindex]:not([tabindex="-1"]),[role]';
  const DOGAL = 'a[href],button,input,select,textarea,summary,[onclick],[tabindex]:not([tabindex="-1"]),[contenteditable=""],[contenteditable=true]';
  const ROL = /^(button|switch|link|tab|checkbox|radio|menuitem|menuitemradio|menuitemcheckbox|option|slider|combobox|textbox|searchbox|treeitem|spinbutton)$/;
  const HAND = ['onClick', 'onPointerDown', 'onPointerUp', 'onMouseDown', 'onMouseUp', 'onTouchStart', 'onTouchEnd', 'onChange', 'onInput', 'onDoubleClick', 'onKeyDown'];
  const rp = e => { const k = Object.keys(e).find(k => k.startsWith('__reactProps$')); return k ? e[k] : null; };
  const kok = kapsam ? document.querySelector(kapsam) : document.body;
  const hepsi = kok ? [kok, ...kok.querySelectorAll('*')] : [];
  const aday = new Map();
  for (const e of hepsi) {
    if (e.matches(STD)) {
      const rol = e.getAttribute('role');
      if (e.tagName === 'LABEL') { if (e.control || typeof rp(e)?.onClick === 'function') aday.set(e, 'std'); }
      else if (e.matches(DOGAL) || (rol && ROL.test(rol))) aday.set(e, 'std');
    }
    const p = rp(e); if (p && HAND.some(h => typeof p[h] === 'function') && !aday.has(e)) aday.set(e, 'react:' + HAND.filter(h => typeof p[h] === 'function').join('+'));
  }
  for (const e of hepsi) {
    if (aday.has(e)) continue; const c = getComputedStyle(e).cursor; if (c !== 'pointer' && c !== 'grab') continue;
    const pc = e.parentElement ? getComputedStyle(e.parentElement).cursor : ''; if (pc === c) continue;
    let ic = false; for (let a = e.parentElement; a; a = a.parentElement) if (aday.has(a)) { ic = true; break; }
    if (!ic) aday.set(e, 'imlec:' + c);
  }
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    if (e.closest('[hidden],[inert],.cekmece:not(.acik)')) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.02) return false;
      if (x === e && cs.pointerEvents === 'none') return false;
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' && r.width <= 1.5 && r.height <= 1.5) return false; }
    return true; };
  // isabet: merkezdeki en üst öğe; geçici üst bildirim (.bildirim-alan, z 50, birkaç sn sonra kalkar) sayılmaz (öğe kendisi bildirimde değilse)
  const merkez = e => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return { ic: false, u: null };
    const bil = !!e.closest('.bildirim-alan'); return { ic: true, u: document.elementsFromPoint(x, y).find(u => bil || !u.closest('.bildirim-alan')) || null }; };
  const yol = e => { const p = []; for (let x = e; x && x.nodeType === 1 && p.length < 3; x = x.parentElement) p.unshift(x.tagName.toLowerCase() + (typeof x.className === 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return p.join('>'); };
  const ad = e => (e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 48);
  const tut = document.querySelector('.tabaka.acik .tutamak');
  const hedef = [], kucuk = [], tutOrtu = []; let arkadaOrtulu = 0;
  for (const [e, tur] of aday) {
    if (!gor(e)) continue;
    const m = merkez(e), self = !!m.u && e.contains(m.u), arkada = !!e.closest('.ekranlar.arkada');
    if (arkada && !self) { arkadaOrtulu++; continue; }
    const r = e.getBoundingClientRect();
    const o = { ad: ad(e), etiket: e.tagName.toLowerCase() + (e.getAttribute('role') ? '[role=' + e.getAttribute('role') + ']' : ''), tur, w: +r.width.toFixed(2), h: +r.height.toFixed(2), isabet: !m.ic ? 'ekran-disi' : self ? 'kendisi' : 'ortulu', yol: yol(e) };
    hedef.push(o); if (r.width < 43.995 || r.height < 43.995) kucuk.push(o);
    if (tut && m.u && tut.contains(m.u) && !e.contains(m.u) && !tut.contains(e) && !arkada) tutOrtu.push(o);
  }
  let tutamak = null;
  if (tut) { const r = tut.getBoundingClientRect(), m = merkez(tut); tutamak = { w: +r.width.toFixed(2), h: +r.height.toFixed(2), kendisi: !!m.u && tut.contains(m.u) }; }
  if (kapsam) return { kok: !!kok, hedef: hedef.length, kucuk, tutOrtu, arkadaOrtulu, tutamak };
  const adli = ADLAR.map(a => { const l = [...document.querySelectorAll(STD)].filter(e => gor(e) && ad(e).startsWith(a)), on = l.filter(e => !e.closest('.ekranlar.arkada'));
    return { ad: a, n: on.length, arkada: l.length - on.length, en_kucuk: l.length ? l.map(e => { const r = e.getBoundingClientRect(); return [+r.width.toFixed(1), +r.height.toFixed(1)]; }).sort((p, q) => Math.min(...p) - Math.min(...q))[0] : null }; });
  const h = document.querySelector('.karsila h1'); let h1 = null;
  if (h && gor(h)) {
    const rg = document.createRange(); rg.selectNodeContents(h);
    const satir = [...rg.getClientRects()].filter(r => r.width > 2 && r.height > 2);
    const ortulu = satir.filter(r => { const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return true; const u = document.elementFromPoint(x, y); return !u || !h.contains(u); }).length;
    h1 = { px: parseFloat(getComputedStyle(h).fontSize), olcek: getComputedStyle(document.documentElement).getPropertyValue('--rc-olcek').trim(), parca: satir.length, ortulu, metin: h.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) };
  }
  const kokE = document.getElementById('kok');
  return { bos: !kokE || kokE.children.length === 0, hedef: hedef.length, kucuk, tutOrtu, arkadaOrtulu, adli, h1, tutamak };
};

const bekle = id => !id ? 3000 : /kuruluyor|taslak/.test(id) ? 3600 : 2400;
const b = await chromium.launch();
const baglam = (w, h, tema) => b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, hasTouch: w < 768, isMobile: w < 768 });
async function yukle(p, id) { await p.goto('about:blank'); await p.goto(O + '/pb' + (id ? '#' + id : ''), { waitUntil: 'load' }); await p.waitForTimeout(bekle(id)); }

async function gorunum(w, h, tema) {
  const c = await baglam(w, h, tema); const p = await c.newPage(); const ekran = [], katman = [];
  for (const [ad, id] of [['İlk açılış', ''], ...EKRAN]) { await yukle(p, id); ekran.push({ ad, id: id || 'ilk', ...await p.evaluate(TARA, [ADLAR, null]) }); }
  // /pb'de açılan prototip katmanları
  const kat = async (ad, id, ac, kapsam, sonra) => {
    try { await yukle(p, id); await ac(); await p.waitForTimeout(700); if (sonra) { await sonra(); await p.waitForTimeout(400); }
      katman.push({ ad, ...await p.evaluate(TARA, [ADLAR, kapsam]) }); } catch (e) { katman.push({ ad, hata: String(e).slice(0, 140) }); } };
  await kat('Gezin haritası (şerit)', '', () => p.locator('#rc-serit button', { hasText: 'Gezin' }).first().click({ timeout: 5000 }), '#rc-harita:not([hidden])');
  await kat('Gezin haritası (Daha › Prototip: akış ve renk)', 'a-prototip', () => p.locator('#kok button', { hasText: 'Prototip: akış ve renk' }).first().click({ timeout: 5000 }), '#rc-harita:not([hidden])');
  await kat('Aa paneli', '', () => p.locator('#rc-serit .rc-aa').first().click({ timeout: 5000 }), '#rc-gorunum:not([hidden])');
  await kat('Aa paneli · anahtar açık', '', () => p.locator('#rc-serit .rc-aa').first().click({ timeout: 5000 }), '#rc-gorunum:not([hidden])',
    async () => { if (!await p.locator('#rc-g-wrap').isChecked()) await p.locator('#rc-g-wrap').click({ timeout: 5000 }); });
  await c.close();
  return { w, h, tema, ekran, katman };
}

// sürükleme: tutamağın genişleyen bölgesi (başlık satırının üstü) tabakayı indirir · Bitti kapatır · yerinde dokunuş kapatmaz
async function surukle(w, h) {
  const c = await baglam(w, h, 'light'); const p = await c.newPage(); const out = {};
  const geo = () => p.evaluate(() => { const t = document.querySelector('.tabaka.acik'); if (!t) return null; const R = e => e.getBoundingClientRect();
    const tu = R(t.querySelector('.tutamak')), bi = R(t.querySelector('.tabaka-bas button')), ta = R(t);
    return { tu: [tu.left, tu.top, tu.width, tu.height], bitti: [bi.left + bi.width / 2, bi.top + bi.height / 2], ust: ta.top }; });
  const acik = () => p.evaluate(() => !!document.querySelector('.tabaka.acik'));
  try {
    await yukle(p, 'a-sistemsec'); let g = await geo(); if (!g) throw new Error('tabaka açık değil');
    const x = g.tu[0] + g.tu[2] / 2, y = g.tu[1] + 30;  // eski 13 px şeridin ALTI: başlık satırının üstü
    await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(x, y + i * 20); await p.waitForTimeout(16); } await p.mouse.up(); await p.waitForTimeout(800);
    out.surukle_iner = !(await acik());
    await yukle(p, 'a-sistemsec'); g = await geo(); await p.mouse.click(g.bitti[0], g.bitti[1]); await p.waitForTimeout(800); out.bitti_kapatir = !(await acik());
    await yukle(p, 'a-sistemsec'); g = await geo(); await p.mouse.click(g.tu[0] + g.tu[2] / 2, g.tu[1] + 30); await p.waitForTimeout(800); out.dokunus_acik_kalir = await acik();
  } catch (e) { out.hata = String(e).slice(0, 140); }
  await c.close(); return { w, h, ...out };
}

// derinlik 1: her ekranda görünür her #kok hedefine bas (temiz yüklemede), doğan durumu ölç
const ADAY = () => {
  const rp = e => { const k = Object.keys(e).find(k => k.startsWith('__reactProps$')); return k ? e[k] : null; };
  return [...document.querySelectorAll('#kok *')].filter(e => { if (!(e.matches('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=switch],[role=tab],[role=link],[role=checkbox],[role=radio]') || typeof rp(e)?.onClick === 'function')) return false;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const u = document.elementFromPoint(x, y); return !!u && e.contains(u); }).map(e => { const r = e.getBoundingClientRect(); return { ad: (e.getAttribute('aria-label') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 40), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
};
async function derin(w, h, tema, isci = 6) {
  const kayit = []; const q = [['İlk açılış', ''], ...EKRAN];
  await Promise.all(Array.from({ length: isci }, async () => {
    const c = await baglam(w, h, tema); const p = await c.newPage();
    while (q.length) {
      const [, id] = q.shift(); await yukle(p, id); const adaylar = await p.evaluate(ADAY);
      for (const a of adaylar) {
        try { await yukle(p, id); await p.mouse.click(a.x, a.y); await p.waitForTimeout(1100);
          if (!p.url().startsWith(O + '/pb')) { kayit.push({ ekran: id || 'ilk', bas: a.ad, gitti: p.url() }); continue; }
          const r = await p.evaluate(TARA, [ADLAR, null]); kayit.push({ ekran: id || 'ilk', bas: a.ad, hedef: r.hedef, kucuk: r.kucuk, tutOrtu: r.tutOrtu, tutamak: r.tutamak });
        } catch (e) { kayit.push({ ekran: id || 'ilk', bas: a.ad, hata: String(e).slice(0, 100) }); }
      }
    }
    await c.close();
  }));
  return { w, h, tema, kayit };
}

const V = [[375, 812], [1280, 812]], TEMA = ['light', 'dark'];
const DV = (process.env.TEK_DERIN_V || '375,1280').split(',').map(Number), DT = (process.env.TEK_DERIN_TEMA || 'light').split(',');
const [sonuc, H1EK, SUR, DERIN] = await Promise.all([
  Promise.all(V.flatMap(([w, h]) => TEMA.map(t => gorunum(w, h, t)))),
  // h1 örtülme kapısının geniş ekran görünümleri (çerçeve 852 px'e yakın): yalnız ilk açılış
  Promise.all([[1280, 900], [1440, 900]].flatMap(([w, h]) => TEMA.map(async t => { const c = await baglam(w, h, t); const p = await c.newPage(); await yukle(p, ''); const r = await p.evaluate(TARA, [ADLAR, null]); await c.close(); return { w, h, tema: t, h1: r.h1 }; }))),
  Promise.all(V.map(([w, h]) => surukle(w, h))),
  process.env.TEK_DERIN === '1' ? Promise.all(DV.flatMap(w => DT.map(t => derin(w, 812, t)))) : Promise.resolve([]),
]);
await b.close(); srv.close();

const kor = [], hata = [];
const vad = (w, t) => `${w} ${t === 'light' ? 'açık' : 'koyu'}`;
const bul = (v, yer, r) => { for (const k of r.kucuk) hata.push(`${v} ${yer} ${k.ad} <${k.etiket}> ${k.w}×${k.h} (${k.tur}, ${k.isabet})`);
  for (const k of r.tutOrtu || []) hata.push(`${v} ${yer} ${k.ad} <${k.etiket}> merkezi tutamağın altında`);
  if (r.tutamak && !r.tutamak.kendisi) hata.push(`${v} ${yer} tutamak merkezinde başka öğe`); };
for (const g of sonuc) {
  const v = vad(g.w, g.tema);
  for (const e of g.ekran) { if (e.bos || e.hedef === 0) kor.push(`${v} #${e.id} ekran boş (hedef ${e.hedef})`); bul(v, '#' + e.id, e); }
  for (const k of g.katman) { if (k.hata || !k.kok || !k.hedef) kor.push(`${v} ${k.ad}: açılamadı ${k.hata || ''}`); else bul(v, k.ad, k); }
  const ilk = g.ekran[0];
  for (const a of ilk.adli) {
    if (!a.n && !a.arkada) kor.push(`${v} ilk: "${a.ad}" bulunamadı`);
    else if (!a.n) hata.push(`${v} ilk: "${a.ad}" yalnız açık tabakanın arkasında (.ekranlar.arkada) ${a.en_kucuk.join('×')}`);
    else if (Math.min(...a.en_kucuk) < 43.995) hata.push(`${v} ilk: "${a.ad}" ${a.en_kucuk.join('×')}`); }
  if (!ilk.h1) kor.push(`${v} ilk: .karsila h1 görünür değil`);
  else { if (ilk.h1.olcek !== '1' || Math.abs(ilk.h1.px - H1[g.w]) > 0.05) hata.push(`${v} ilk: h1 ${ilk.h1.px} px (beklenen ${H1[g.w]}, ölçek ${ilk.h1.olcek})`);
    if (ilk.h1.ortulu && g.w < 768) hata.push(`${v} ilk: h1 ${ilk.h1.ortulu}/${ilk.h1.parca} satır örtülü`); }
  if (!g.ekran.some(e => e.tutamak)) kor.push(`${v}: hiçbir ekranda açık tabaka yok (tutamak ölçülmedi)`);
}
for (const g of H1EK) { const v = `${g.w}×${g.h} ${g.tema === 'light' ? 'açık' : 'koyu'}`;
  if (!g.h1) kor.push(`${v}: .karsila h1 görünür değil`);
  else { if (Math.abs(g.h1.px - 40) > 0.05) hata.push(`${v}: h1 ${g.h1.px} px (beklenen 40)`); if (g.h1.ortulu) hata.push(`${v}: h1 ${g.h1.ortulu}/${g.h1.parca} satır örtülü`); } }
for (const s of SUR) { const v = `${s.w} sürükleme`;
  if (s.hata) kor.push(`${v}: ${s.hata}`);
  else { if (!s.surukle_iner) hata.push(`${v}: tutamağın genişleyen bölgesinden sürükleyince tabaka inmedi`); if (!s.bitti_kapatir) hata.push(`${v}: Bitti kapatmadı`); if (!s.dokunus_acik_kalir) hata.push(`${v}: yerinde dokunuş tabakayı kapattı`); } }
let dbas = 0;
for (const d of DERIN) { const v = vad(d.w, d.tema) + ' derin';
  for (const k of d.kayit) { if (k.hata) { kor.push(`${v} #${k.ekran} "${k.bas}": ${k.hata}`); continue; } if (k.gitti) continue; dbas++; bul(v, `#${k.ekran} › ${k.bas}`, k); } }
const tutamaklar = [...new Set(sonuc.flatMap(g => g.ekran.filter(e => e.tutamak).map(e => `${g.w}: ${e.tutamak.w}×${e.tutamak.h}`)))];
const ozet = {
  olcut: 'liste35 S3-4', kaynak: O, ekran: EKRAN.length + 1, gorunum: sonuc.length, yukleme: sonuc.length * (EKRAN.length + 1),
  hedef_olcum: sonuc.reduce((a, g) => a + g.ekran.reduce((x, e) => x + e.hedef, 0), 0),
  katman: sonuc.map(g => `${vad(g.w, g.tema)}: ` + g.katman.map(k => `${k.ad} ${k.hedef ?? '—'} hedef`).join(' · ')),
  derin: DERIN.map(d => `${vad(d.w, d.tema)}: ${d.kayit.length} basış (${d.kayit.filter(k => k.gitti).length} sayfadan çıktı)`), derin_olculen: dbas,
  tutamak: tutamaklar, surukleme: SUR,
  kucuk: hata.length, kor: kor.length,
  adli12: sonuc.map(g => `${g.w} ${g.tema}: ` + g.ekran[0].adli.map(a => `${a.ad} ${a.en_kucuk ? a.en_kucuk.join('×') : '—'}`).join(' · ')),
  h1: [...sonuc, ...H1EK].map(g => `${g.w}×${g.h} ${g.tema}: ${(g.h1 || g.ekran[0].h1) ? (g.h1 || g.ekran[0].h1).px + ' px · örtülü ' + (g.h1 || g.ekran[0].h1).ortulu + '/' + (g.h1 || g.ekran[0].h1).parca : '—'}` + (g.w === 1280 && g.h === 812 ? ' (bilgi, kapı değil)' : '')),
  arkada_ortulu_haric: sonuc.reduce((a, g) => a + g.ekran.reduce((x, e) => x + e.arkadaOrtulu, 0), 0),
  hata: hata.slice(0, 80), kor_liste: kor.slice(0, 30)
};
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ ozet, sonuc, H1EK, SUR, DERIN }, null, 1));
console.log(JSON.stringify(ozet, null, 1));
if (kor.length) { console.error(`DURDU · ölçüm kör: ${kor.length}`); process.exit(1); }
if (hata.length) { console.error(`DURDU · S3-4: ${hata.length} bulgu`); process.exit(1); }
console.log(`tamam · S3-4 · ${ozet.yukleme} yükleme + katman ${sonuc.length * 4} + derin ${dbas} basış · ${ozet.hedef_olcum} hedef ölçümü · <44 0 · 12 hedef ≥44 · h1 30/40 · örtülü 0 · tutamak ${tutamaklar.join(' / ')} · sürükleme ✓`);

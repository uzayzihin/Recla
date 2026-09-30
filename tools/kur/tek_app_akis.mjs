// S8-2 (SONUC S8 · dogrula:gezinme:3[3] · dogrula:dil-her-yer:3[8] · anayasa yasak 1 · kural 6) · "Prototip · akış ve renk" tabakası kullanıcıdan
// seçim istemez. YALNIZ PROTOTİP.
// Kök neden (ölçüldü): Kok() adreste akış belirteci (#a · #b · #c) yoksa akisSor=true verir; Uygulama 900 ms sonra akisAc() ile tabakayı KENDİLİĞİNDEN
//   açıyordu (A/B/C kartları + renk bölümlüsü + "Bu akışı başlat"). #a-prototip derin bağlantısı da aynı tabakayı açıyordu. /app ve /pb gövdesi aynı.
// Ölçüt (liste35 S8-2): P/pb ve P/app · 375×812 · 430×932 · 1280×812 × açık/koyu × ilk açılış ve #a-prototip (24 hâl), açılıştan 2,6 sn sonra
//   (eski kendiliğinden açılış 900 ms + 450 ms geçiş):
//   (1) kendiliğinden açılan tabaka 0: görünür .tabaka-bas 0 · (2) görünür metinde "Bu akışı başlat" 0 · seçim isteyen düğme kümesi 0
//       (A/B/C .akis-kart · tabakadaki renk bölümlüsü · "Prototip" başlıklı tabaka).
//   (3) deneme 2 (doğrulayıcı wf S8-2 d1 çürüttü: /pb 1280 sol panelde "Akışı ve rengi seç" + A/B/C + #FF0033 | Mevcut /app düğmeleri ekranda;
//       eski ölçüm yalnız tabakaya bakıyordu, sol panel kör noktaydı): şerit (#rc-serit · #rc-harita) DIŞINDA görünür akış düğmesi (A/B/C adları)
//       0 · prototip çerçevesinde (.yan-not · .renk-serit · .tabaka) seçim isteyen söz (seç · seçin · başlat · hangisi · onay ver · bu mu?) 0 ·
//       renk düğmesi (#FF0033 · Mevcut /app) /pb'de 0; /app'te yalnız S11-2 anahtarı (renk şeridi 375 · sol panel 1280; S11-2 ölçütü "anahtar
//       aynı ekranda görünür", seçim istemez, kural 6 "ikisi de gösterilir") ve en çok 2 düğme.
//   Hâller: ilk açılış · #a-prototip ile açılış · açıldıktan sonra adres #a-prototip'e değişir (hashchange) · 375 · 430 · 1280 · 1440×900.
// #a-prototip Daha ekranına iner: "Prototip: akış ve renk" satırı pencerede ve üstte (elementFromPoint).
// Kural 6 (geçiş kalır, yalnız anahtarda ya da derin bağlantıda): #a · #b · #c → ui.akis a/b/c · /pb#a-mevcut ve /app renk şeridi → data-palet=mevcut ·
//   /app şeridinde Senaryo seçici "b" → akış b · Daha › "Prototip: akış ve renk" şeridin Gezin haritasını açar (tabaka 0), haritada #a · #b · #c.
// Kör ölçüm → DURUR (çıkış 1): ui (window.__rcApp) okunamazsa, Daha satırı ya da şerit bulunamazsa.
// node tools/kur/tek_app_akis.mjs [çıktı.json] · önizleme: TEK_ORIGIN=https://recla-git-prototip-tek-uzayzihin.vercel.app · başka ağaç: TEK_KOK=<kök>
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
const VP = [[375, 812], [430, 932], [1280, 812], [1440, 900]], TEMA = ['light', 'dark'], SAYFA = ['/pb', '/app'], ADRES = ['', '#a-prototip', '→#a-prototip'];

// sayfanın içinde: görünür tabaka başlığı · "Bu akışı başlat" · seçim kümesi · ui
const OLC = () => {
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false; } return true; };
  const BAS = 'Bu akışı başlat', metin = document.body.innerText;
  const tb = [...document.querySelectorAll('.tabaka-bas')];
  const secim = [...document.querySelectorAll('.akis-kart, .tabaka .bolumlu, .tabaka[aria-label^="Prototip"]')].filter(gor);
  const ui = window.__rcApp;
  // (3) şerit dışı akış/renk düğmeleri + prototip çerçevesinde seçim isteyen söz (harf duyarsız, tr küçültme; "seçici" · "seçilmedi" ad/ek, istek değil)
  const serit = e => !!e.closest('#rc-serit, #rc-harita, #rc-gorunum');
  const AD = ['İşi olan · çoklu iş', 'Hiçbir şeyi olmayan yeni üye', 'Hazır işini bağlayan üye'];
  const dug = [...document.querySelectorAll('button, [role="button"], a')].filter(e => gor(e) && !serit(e));
  const akis_dugme = dug.filter(e => AD.some(a => e.textContent.includes(a)) || !!e.closest('.akis-dugmeler')).map(e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40));
  // Daha › "Prototip: akış ve renk" satırı o anki hâli yazar (A · #FF0033) ve Gezin'i açar: düğme kümesi değil, aşağıda kural 6'da ayrıca ölçülür
  const renk = dug.filter(e => /#FF0033|Mevcut \/app/.test(e.textContent) && !e.textContent.includes('Prototip: akış ve renk'));
  const renk_dugme = renk.map(e => ({ t: e.textContent.replace(/\s+/g, ' ').trim(), yer: e.closest('.renk-serit') ? 'renk-serit' : e.closest('.yan-not .palet-dugmeler') ? 'sol-panel' : e.closest('.cihaz') ? 'cihaz' : 'baska' }));
  const ISTEK = /(^|[^a-zçğıöşü])(seç|seçin|seçiniz|başlat|hangisi|onay ver|bu mu\?)(?![a-zçğıöşü])/;
  const cerceve = [...document.querySelectorAll('.yan-not, .renk-serit, .tabaka')].filter(gor);
  const istek_soz = cerceve.flatMap(e => e.innerText.split('\n')).map(x => x.trim()).filter(x => ISTEK.test(x.toLocaleLowerCase('tr')));
  return {
    akis_dugme, renk_dugme, istek_soz,
    tabaka_bas_gorunur: tb.filter(gor).map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)),
    tabaka_dom: document.querySelectorAll('.tabaka').length,
    bu_akisi_baslat_gorunur_metin: metin.split(BAS).length - 1,
    bu_akisi_baslat_dom: [...document.querySelectorAll('button')].filter(e => e.textContent.includes(BAS)).length,
    secim_kumesi_gorunur: secim.map(e => (e.className || e.tagName) + ':' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)),
    ui: ui ? { akis: ui.akis, palet: ui.palet } : null, data_palet: document.documentElement.getAttribute('data-palet'),
    gezin_acik: (() => { const g = document.querySelector('[data-rc-gezin]'); return g ? g.getAttribute('aria-expanded') : null; })()
  };
};

const sonuc = { olcut: [], gecis: [], hata: [], kor: [] };
async function ac(yol, vp, tema, bekle = 2600) {
  const c = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, colorScheme: tema, isMobile: vp[0] < 768, hasTouch: vp[0] < 768 });
  const p = await c.newPage(); p.on('pageerror', e => sonuc.hata.push(yol + ' ' + String(e).slice(0, 160)));
  const [y, sonra] = yol.split('→');  // "/pb→#a-prototip": önce adressiz aç, sonra adres değişir (hashchange)
  await p.goto(O + y, { waitUntil: 'load' });
  if (sonra) { await p.waitForTimeout(1200); await p.evaluate(h => { location.hash = h; }, sonra); }
  await p.waitForTimeout(bekle); return [c, p];
}
// renk düğmesi kuralı: /pb 0 · /app yalnız S11-2 anahtarı (renk şeridi ya da sol panel), en çok 2 düğme
const renkTamam = (s, r) => s === '/pb' ? r.length === 0 : r.length <= 2 && r.every(x => x.yer === 'renk-serit' || x.yer === 'sol-panel');

// (1)(2) 24 hâl
for (const s of SAYFA) for (const vp of VP) for (const t of TEMA) for (const a of ADRES) {
  const [c, p] = await ac(s + a, vp, t); const m = await p.evaluate(OLC);
  if (a) m.daha_satiri_ekranda = await p.evaluate(() => { const e = [...document.querySelectorAll('.cihaz button')].find(x => x.textContent.includes('Prototip: akış ve renk'));
    if (!e) return false; const r = e.getBoundingClientRect(); const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && !!u && e.contains(u); });
  await c.close();
  if (!m.ui) sonuc.kor.push(`${s}${a} ${vp.join('×')} ${t}: ui okunamadı`);
  const gecti = !m.tabaka_bas_gorunur.length && !m.bu_akisi_baslat_gorunur_metin && !m.bu_akisi_baslat_dom && !m.secim_kumesi_gorunur.length && (!a || m.daha_satiri_ekranda)
    && !m.akis_dugme.length && !m.istek_soz.length && renkTamam(s, m.renk_dugme);
  sonuc.olcut.push({ sayfa: s, adres: a || '(ilk açılış)', vp: vp.join('×'), tema: t, gecti, ...m });
}

// kural 6: geçiş yalnız anahtarda ya da derin bağlantıda
const gecis = (ad, gecti, ayrinti) => sonuc.gecis.push({ ad, gecti: !!gecti, ayrinti });
for (const s of SAYFA) {
  for (const [a, bek] of [['#a', 'a'], ['#b', 'b'], ['#c', 'c']]) {
    const [c, p] = await ac(s + a, [375, 812], 'light', 1600); const m = await p.evaluate(OLC); await c.close();
    if (!m.ui) sonuc.kor.push(`${s}${a}: ui okunamadı`);
    gecis(`${s}${a} derin bağlantı → akış ${bek}`, m.ui && m.ui.akis === bek && !m.tabaka_bas_gorunur.length, m.ui);
  }
  // renk: /pb'de derin bağlantı (#a-mevcut) · /app'te baş betiği adresteki -mevcut/-ff'yi paletten yeniden yazar (P0 → mevcut), renk anahtarı
  //   uygulamanın renk şeridi (S11-2, 375) → oradaki "Mevcut /app" düğmesi basılır
  if (s === '/pb') { for (const [h, bek] of [['#a-mevcut', 'mevcut'], ['#a-ff', 'ff']]) for (const vp of [[375, 812], [1280, 812]]) {
    const [c, p] = await ac(s + h, vp, 'light', 1600); const m = await p.evaluate(OLC); await c.close();
    gecis(`${s}${h} ${vp.join('×')} derin bağlantı → palet ${bek}`, m.ui && m.ui.palet === bek && m.data_palet === bek, { ui: m.ui, data_palet: m.data_palet }); } }
  else { const [c, p] = await ac(s + '#a', [375, 812], 'light', 1600); const d = p.locator('.renk-serit button', { hasText: 'Mevcut /app' });
    if (!(await d.count())) { sonuc.kor.push(`${s}: renk şeridi yok`); await c.close(); }
    else { await d.click(); await p.waitForTimeout(600); const m = await p.evaluate(OLC); await c.close();
      gecis(`${s} renk şeridi "Mevcut /app" → palet mevcut (tabaka 0)`, m.ui && m.ui.palet === 'mevcut' && m.data_palet === 'mevcut' && !m.tabaka_bas_gorunur.length, { ui: m.ui, data_palet: m.data_palet }); } }
  // Daha › "Prototip: akış ve renk": şeridin Gezin haritası açılır, tabaka 0, haritada #a · #b · #c
  for (const vp of [[375, 812], [1280, 812]]) {
    const [c, p] = await ac(s + '#a-daha', vp, 'light', 1600);
    const satir = p.locator('.cihaz button', { hasText: 'Prototip: akış ve renk' }).first();
    if (!(await satir.count())) { sonuc.kor.push(`${s}#a-daha ${vp.join('×')}: satır yok`); await c.close(); continue; }
    const deger = (await satir.innerText()).replace(/\s+/g, ' ').trim();
    await satir.scrollIntoViewIfNeeded(); await satir.click(); await p.waitForTimeout(900);
    const m = await p.evaluate(OLC);
    const bag = await p.evaluate(yol => { const h = document.getElementById('rc-harita'); if (!h || h.hasAttribute('hidden')) return null;
      return ['a', 'b', 'c'].map(x => !!h.querySelector(`a[href$="${yol}#${x}"]`)); }, s);
    await c.close();
    if (m.gezin_acik == null) sonuc.kor.push(`${s} ${vp.join('×')}: şerit (Gezin) yok`);
    gecis(`${s} ${vp.join('×')} Daha › Prototip: akış ve renk → Gezin haritası (tabaka 0, #a · #b · #c)`, m.gezin_acik === 'true' && bag && bag.every(Boolean) && !m.tabaka_bas_gorunur.length && !m.secim_kumesi_gorunur.length,
      { satir: deger, gezin_acik: m.gezin_acik, harita_abc: bag, tabaka: m.tabaka_bas_gorunur });
  }
}
// /app şeridi: Senaryo seçici (kural 6 anahtarı) b'ye çevrilince akış b, tabaka 0
{ const [c, p] = await ac('/app', [375, 812], 'light', 1600);
  const sen = p.locator('#rc-senaryo');
  if (!(await sen.count())) { sonuc.kor.push('/app: #rc-senaryo yok'); await c.close(); }
  else { await Promise.all([p.waitForEvent('load'), sen.selectOption('b')]); await p.waitForTimeout(1600); const m = await p.evaluate(OLC); await c.close();
    gecis('/app şerit Senaryo seçici → akış b', m.ui && m.ui.akis === 'b' && !m.tabaka_bas_gorunur.length, m.ui); } }

const ok = sonuc.olcut.filter(x => x.gecti).length, gk = sonuc.gecis.filter(x => x.gecti).length;
const ozet = { koken: O, olcut: `${ok}/${sonuc.olcut.length}`, tabaka_bas_gorunur: sonuc.olcut.reduce((t, x) => t + x.tabaka_bas_gorunur.length, 0),
  bu_akisi_baslat: sonuc.olcut.reduce((t, x) => t + x.bu_akisi_baslat_gorunur_metin, 0), secim_kumesi: sonuc.olcut.reduce((t, x) => t + x.secim_kumesi_gorunur.length, 0),
  serit_disi_akis_dugmesi: sonuc.olcut.reduce((t, x) => t + x.akis_dugme.length, 0), secim_isteyen_soz: sonuc.olcut.reduce((t, x) => t + x.istek_soz.length, 0),
  pb_renk_dugmesi: sonuc.olcut.filter(x => x.sayfa === '/pb').reduce((t, x) => t + x.renk_dugme.length, 0),
  app_renk_anahtari: [...new Set(sonuc.olcut.filter(x => x.sayfa === '/app').map(x => x.vp + ':' + x.renk_dugme.map(r => r.yer + '/' + r.t).join('+')))],
  gecis: `${gk}/${sonuc.gecis.length}`, sayfa_hatasi: sonuc.hata.length, kor: sonuc.kor.length };
writeFileSync(process.argv[2] || join(K, '..', 'tek-app-akis.json'), JSON.stringify({ ozet, ...sonuc }, null, 1));
console.log(JSON.stringify(ozet));
for (const x of sonuc.olcut) if (!x.gecti) console.log('✗', x.sayfa, x.adres, x.vp, x.tema, JSON.stringify({ tb: x.tabaka_bas_gorunur, baslat: x.bu_akisi_baslat_gorunur_metin, secim: x.secim_kumesi_gorunur.length, akis: x.akis_dugme, renk: x.renk_dugme, soz: x.istek_soz }));
for (const x of sonuc.gecis) console.log(x.gecti ? '✓' : '✗', x.ad, JSON.stringify(x.ayrinti));
for (const x of sonuc.kor) console.log('KÖR', x);
for (const x of [...new Set(sonuc.hata)]) console.log('HATA', x);
await b.close(); srv.close();
process.exit(ok === sonuc.olcut.length && gk === sonuc.gecis.length && !sonuc.kor.length && !sonuc.hata.length ? 0 : 1);

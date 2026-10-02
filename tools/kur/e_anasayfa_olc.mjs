// E dalgası · anasayfa (plan-anlik/20261002-PARALEL-E-DALGASI.md kalem "anasayfa", E-ADIMI-UYGULAMA maddeleri 1 · 2 · 3 · 4 · 17).
// YALNIZ ÖLÇÜM (yazma 0; yalnız verilen çıktı klasörüne json + ekran görüntüsü). Ölçülen, recla.app ana sayfası (/):
//   A · ilk ekran (375×812 · 1280×800 × açık/koyu): görünür sonsuz animasyon (document.getAnimations, iterations === Infinity, hedef ilk ekranda) 300/1000/2400/6000 ms ·
//       S5 robotlar en üstte (#beyin hero'dan önce ve ilk ekranda) · yatay üçgen logo (başlıkta polygon 2,1 2,4 5,4) · h1 metni ve kelime sayısı (madde 17, K96 'seven words') ·
//       ilk ekranda görünen birincil çağrılar (a.pill.vurgu / button.pill.vurgu): hepsi #teshis-formu'na mı, yarışan ikinci birincil çağrı var mı (madde 3, K749 · K1529).
//   B · bütün sayfa: bölüm sırası (section[id]) · birincil çağrı sayısı ve hedefleri · çağrı metinleri (madde 4: edilgen 'Gönder' yok) · "müşteri" kelimesi 0 · "ücretsiz" yalnız teşhis bağlamında.
//   C · iç bağlantılar: her biri yerel sunucuda 200 · sahte 200 yok (başka bir sayfanın birebir kopyası, ör. /app gövdesi) · çıkmaz 0 (açılan sayfada en az bir iç bağlantı).
//   D · renk kapısı (tools/kur/tek_fark/fr.mjs ile aynı izin kümesi ve ölçüm: Recla Beyni @eeab1bc3 ∪ Claude iPhone pb2_katman.src.css + #F3F3F0 #111111 #6E6D68), ekran ekran kaydırarak.
//   E · CLS 375 (layout-shift, hadRecentInput hariç, oturum pencereleri) · ekran görüntüleri.
// Kullanım: node tools/kur/e_anasayfa_olc.mjs <çıktı-klasörü>  · TEK_EK=<klasör> (gerçek /robots/hareket.json kopyası) · TEK_KOK=<başka ağaç> (kırmızı örnek)
// Çıkış 1: ilk ekranda sonsuz animasyon > 0 · S5 düştü · logo yok · ilk ekranda yarışan birincil çağrı · hedefi formdan başka birincil çağrı · iç bağlantı 200 değil / sahte / çıkmaz · izin dışı renk · siyah dolgu · "müşteri".
import { chromium, sunucu, K } from './tek_fark/srv.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const CIK = process.argv[2] || null; if (CIK) mkdirSync(CIK, { recursive: true });
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
let rb; try { rb = execSync(`git -C "${K}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { rb = execSync('git -C "/Users/thereader/Documents/$/Recla" show eeab1bc3:beyin/index.html', { maxBuffer: 1 << 26 }).toString(); }
const IZIN = [...new Set([...hexler(gorunur(rb)), ...hexler(gorunur(readFileSync(K + '/tools/kur/pb2_katman.src.css', 'utf8'))), 'F3F3F0', '111111', '6E6D68']
  .map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')))];
const hex = k => '#' + k.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();

// fr.mjs OLC ile aynı (tek değişiklik: yalnız ilk ekran değil, çağıranın kaydırdığı ekran ölçülür).
const OLC = IZIN_L => { const IZ = new Set(IZIN_L), dis = {}, ortak = {}, siyah = [];
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const ad = e => e.tagName.toLowerCase() + (e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0].slice(0, 20) : '');
  // Ortak üst çubuk (menü tuşu · hesap yuvarlağı · arama · çekmece): pb2_site.src.css, bütün site sayfalarında aynı; sahibi ana sayfa değil → ayrı sayılır.
  const ORTAK = '.menu-dugme, .pb2-sag, .pb2-ara, .menu-panel, .pb2-kart, header.ust-menu';
  const yaz = (rgb, e, ne) => { if (IZ.has(rgb)) return; const o = e.closest && e.closest(ORTAK) ? ortak : dis; (o[rgb] ||= { say: 0, ornek: [] }).say++; if (o[rgb].ornek.length < 3) o[rgb].ornek.push(ad(e) + ' ' + ne); };
  for (const e of document.querySelectorAll('body *')) {
    if (!gor(e)) continue; const cs = getComputedStyle(e), svgSekil = e instanceof SVGGeometryElement || e.tagName.toLowerCase() === 'text';
    if (!(e instanceof SVGElement)) { for (const x of rgbs(cs.backgroundColor)) yaz(x, e, 'zemin');
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const x of rgbs(cs.color)) yaz(x, e, 'yazı');
      for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none') for (const x of rgbs(cs['border' + k + 'Color'])) yaz(x, e, 'kenar');
      if (cs.boxShadow !== 'none') for (const x of rgbs(cs.boxShadow)) yaz(x, e, 'gölge'); }
    if (svgSekil) { let alan = 0; try { const b = e.getBBox(); alan = b.width * b.height; } catch {}
      if (cs.fill !== 'none' && +cs.fillOpacity > 0 && alan > 0) for (const x of rgbs(cs.fill)) { if (x === '0,0,0') siyah.push(ad(e)); yaz(x, e, 'dolgu'); }
      if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && +cs.strokeOpacity > 0) for (const x of rgbs(cs.stroke)) yaz(x, e, 'çizgi'); } }
  return { dis, ortak, siyah: siyah.length }; };

const ILK = () => {
  const ekranda = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const sonsuz = document.getAnimations().filter(a => { try { const t = a.effect && a.effect.getTiming(); const h = a.effect && a.effect.target; return t && t.iterations === Infinity && a.playState === 'running' && h && ekranda(h); } catch { return false; } })
    .map(a => { const h = a.effect.target; return (h.tagName || '').toLowerCase() + '.' + String(h.getAttribute && h.getAttribute('class') || '').split(' ')[0] + ' ' + (a.animationName || a.constructor.name); });
  const birincil = [...document.querySelectorAll('a.pill.vurgu, button.pill.vurgu, a[data-cagri="birincil"], button[data-cagri="birincil"]')];
  const ilkCagri = birincil.filter(ekranda).map(e => ({ metin: e.textContent.replace(/\s+/g, ' ').trim(), hedef: e.getAttribute('href') || (e.form ? '#' + (e.form.id || e.form.closest('[id]')?.id || '') : ''), ust: Math.round(e.getBoundingClientRect().top) }));
  const beyin = document.getElementById('beyin'), hero = document.getElementById('hero'), h1 = document.querySelector('h1');
  const logo = !!document.querySelector('header .marka-bag polygon[points="2,1 2,4 5,4"]');
  return { sonsuz, ilkCagri, s5: !!(beyin && hero && (beyin.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING) && ekranda(beyin)),
    beyinUst: beyin ? Math.round(beyin.getBoundingClientRect().top) : null, heroUst: hero ? Math.round(hero.getBoundingClientRect().top) : null,
    h1: h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '', h1Ekranda: h1 ? ekranda(h1) : false, h1Tam: h1 ? (r => r.top >= 0 && r.bottom <= innerHeight)(h1.getBoundingClientRect()) : false,
    ilkBlok: !!document.querySelector('#beyin .ilk-ekran'), logo, yukseklik: innerHeight };
};
const SAYFA = () => {
  const bolum = [...document.querySelectorAll('main section[id]')].map(s => s.id);
  const birincil = [...document.querySelectorAll('a.pill.vurgu, button.pill.vurgu, a[data-cagri="birincil"], button[data-cagri="birincil"]')]
    .map(e => ({ metin: e.textContent.replace(/\s+/g, ' ').trim(), hedef: e.getAttribute('href') || (e.type === 'submit' ? 'form#' + (e.closest('form')?.id || e.closest('[id]')?.id || '') : ''), bolum: e.closest('section[id],footer,header,aside,div[id]')?.id || e.closest('footer,header')?.tagName.toLowerCase() || '' }));
  const metin = document.body.innerText;
  const musteri = (metin.match(/müşteri/gi) || []).length;
  const ucretsiz = metin.split(/(?<=[.!?])\s+/).filter(c => /ücretsiz/i.test(c)).map(c => c.trim().slice(0, 160));
  const ic = [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => h.startsWith('/') && !h.startsWith('//')).map(h => h.split('#')[0]).filter(Boolean))];
  return { bolum, birincil, musteri, ucretsiz, ic };
};

const { srv, U } = await sunucu();
const b = await chromium.launch();
const rapor = { kok: K, ilk: {}, sayfa: null, baglanti: [], renk: {}, cls: null };
let hata = [];
for (const [w, h] of [[375, 812], [1280, 800]]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema }); const p = await c.newPage();
  const hatalar = []; p.on('pageerror', e => hatalar.push(String(e.message || e).slice(0, 160)));
  await p.goto(U + '/'); const kayit = { olcum: [] };
  for (const t of [300, 1000, 2400, 6000]) { await p.waitForTimeout(t - (kayit.olcum.at(-1)?.t || 0)); const r = await p.evaluate(ILK); kayit.olcum.push({ t, sonsuz: r.sonsuz }); Object.assign(kayit, r); }
  const ad = `${w}${tema === 'dark' ? 'k' : 'a'}`; rapor.ilk[ad] = kayit;
  const son = kayit.olcum.flatMap(o => o.sonsuz); if (son.length) hata.push(`${ad} ilk ekranda sonsuz animasyon ${son.length}: ${[...new Set(son)].slice(0, 4).join(' | ')}`);
  if (!kayit.s5) hata.push(`${ad} S5: robot sahnesi (#beyin) en üstte ve ilk ekranda değil`);
  if (!kayit.logo) hata.push(`${ad} başlıkta yatay üçgen logo yok`);
  const yaris = kayit.ilkCagri.filter(x => x.hedef !== '#teshis-formu');
  if (yaris.length) hata.push(`${ad} ilk ekranda formdan başka hedefli birincil çağrı: ${JSON.stringify(yaris)}`);
  if (kayit.ilkCagri.length > 1) hata.push(`${ad} ilk ekranda ${kayit.ilkCagri.length} birincil çağrı (tek olmalı)`);
  if (kayit.ilkCagri.length === 0) hata.push(`${ad} ilk ekranda birincil çağrı yok (madde 1 · 3: ilk ekranda tek çağrı)`);
  if (w >= 1100 && !kayit.h1Tam) hata.push(`${ad} masaüstü ilk ekranda h1 tam görünmüyor`);
  if (!kayit.ilkBlok) hata.push(`${ad} ilk ekran bloğu (.ilk-ekran) yok`);
  if (CIK) await p.screenshot({ path: `${CIK}/ilk-${ad}.png` });
  // yapışkan alt çubuk (madde 3: aynı ekranda iki çağrı yok): ilk ekran çağrısı görünürken gizli, görünmezken (ve form/alt bilgi dışında) görünür
  kayit.cubuk = await p.evaluate(async () => { const c = document.querySelector('[data-alt-cubuk]'), ilk = document.querySelector('.ilk-ekran .pill');
    if (!c || !ilk) return { yok: true }; const bekle = () => new Promise(r => setTimeout(r, 450)); const gor = () => !c.hidden && getComputedStyle(c).display !== 'none';
    const ilkGor = () => { const r = ilk.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const sonuc = { bas: { cubuk: gor(), ilk: ilkGor() } };
    ilk.scrollIntoView({ block: 'center' }); await bekle(); sonuc.ilkte = { cubuk: gor(), ilk: ilkGor() };
    scrollTo(0, document.getElementById('problem').offsetTop); await bekle(); sonuc.ortada = { cubuk: gor(), ilk: ilkGor() };
    document.getElementById('son').scrollIntoView(); await bekle(); sonuc.formda = { cubuk: gor() };
    scrollTo(0, 0); await bekle(); return sonuc; });
  const cb = kayit.cubuk; if (!cb.yok) {
    if (cb.bas.cubuk && cb.bas.ilk) hata.push(`${ad} alt çubuk ilk ekran çağrısıyla aynı ekranda`);
    if (cb.ilkte.cubuk) hata.push(`${ad} ilk ekran çağrısı görünürken alt çubuk da görünür`);
    if (cb.formda.cubuk) hata.push(`${ad} form görünürken alt çubuk görünür`);
    if (w < 1100 && !cb.ortada.cubuk) hata.push(`${ad} sayfa ortasında alt çubuk yok (tek çağrı kayboldu)`);
    if (w >= 1100 && (cb.bas.cubuk || cb.ortada.cubuk)) hata.push(`${ad} masaüstünde alt çubuk görünür`); }
  kayit.h1Ust = await p.evaluate(() => Math.round(document.querySelector('h1').getBoundingClientRect().top));
  kayit.hatalar = hatalar; if (hatalar.length) hata.push(`${ad} sayfa hatası ${hatalar.length}: ${hatalar[0]}`);
  // renk: ekran ekran aşağı
  const dis = {}, ortak = {}; let siyah = 0; const boy = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < boy; y += h) { await p.evaluate(yy => scrollTo(0, yy), y); await p.waitForTimeout(150); const r = await p.evaluate(OLC, IZIN); siyah += r.siyah;
    for (const [k, v] of Object.entries(r.dis)) { (dis[k] ||= { say: 0, ornek: v.ornek }).say += v.say; }
    for (const [k, v] of Object.entries(r.ortak)) { (ortak[k] ||= { say: 0, ornek: v.ornek }).say += v.say; } }
  rapor.renk[ad] = { dis: Object.fromEntries(Object.entries(dis).map(([k, v]) => [hex(k), v])), ortak: Object.fromEntries(Object.entries(ortak).map(([k, v]) => [hex(k), v])), siyah };
  if (Object.keys(dis).length) hata.push(`${ad} izin dışı renk ${Object.keys(dis).map(hex).join(' ')}`);
  if (siyah) hata.push(`${ad} boyalı siyah svg dolgu ${siyah}`);
  if (CIK && tema === 'light') { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); await p.screenshot({ path: `${CIK}/tam-${ad}.png`, fullPage: true }); }
  if (w === 1280 && tema === 'light') rapor.sayfa = await p.evaluate(SAYFA);
  await c.close();
}
// CLS 375 (açık)
{ const c = await b.newContext({ viewport: { width: 375, height: 812 } }); const p = await c.newPage();
  await p.addInitScript(() => { window.__ks = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ks.push([e.startTime, e.value]); }).observe({ type: 'layout-shift', buffered: true }); });
  await p.goto(U + '/'); await p.waitForTimeout(6000);
  const ks = await p.evaluate(() => window.__ks); let en = 0, pen = 0, bas = -1, onc = -1;
  for (const [t, v] of ks) { if (onc < 0 || t - onc > 1000 || t - bas > 5000) { pen = 0; bas = t; } pen += v; onc = t; en = Math.max(en, pen); }
  rapor.cls = +en.toFixed(4); if (en > 0.1) hata.push(`CLS 375 ${en.toFixed(4)} > 0,1`); await c.close(); }
// B · bütün sayfa
const S = rapor.sayfa;
for (const x of S.birincil) if (x.hedef !== '#teshis-formu' && !x.hedef.startsWith('form#')) hata.push(`birincil çağrı formdan başka yere: ${JSON.stringify(x)}`);
for (const x of S.birincil) if (/^(gönder|submit|send)$/i.test(x.metin.replace(/[⏎→\s]+$/, ''))) hata.push(`edilgen çağrı metni: ${x.metin}`);
if (S.musteri) hata.push(`"müşteri" ${S.musteri} kez`);
// C · iç bağlantılar
const govde = async y => { const r = await fetch(U + y); const t = r.ok ? await r.text() : ''; return { durum: r.status, t, hash: createHash('sha1').update(t).digest('hex').slice(0, 12) }; };
const app = await govde('/app'); const ana = await govde('/');
for (const y of S.ic) { const r = await govde(y); const ic = [...new Set([...r.t.matchAll(/href="(\/[^"#]*)/g)].map(m => m[1]))].length;
  const sahte = y !== '/' && y !== '/app' && (r.hash === app.hash || r.hash === ana.hash);
  rapor.baglanti.push({ yol: y, durum: r.durum, hash: r.hash, ic_baglanti: ic, sahte });
  if (r.durum !== 200) hata.push(`iç bağlantı ${y} → ${r.durum}`); else if (sahte) hata.push(`sahte 200: ${y} başka sayfanın kopyası`); else if (!ic) hata.push(`çıkmaz: ${y} (iç bağlantı 0)`); }
await b.close(); srv.close();
rapor.hata = hata;
if (CIK) writeFileSync(`${CIK}/olcum.json`, JSON.stringify(rapor, null, 1));
const ozet = Object.entries(rapor.ilk).map(([k, v]) => `${k}: sonsuz ${v.olcum.flatMap(o => o.sonsuz).length} · S5 ${v.s5 ? '✓' : '✗'} (beyin ${v.beyinUst}/hero ${v.heroUst}) · logo ${v.logo ? '✓' : '✗'} · ilk ekran çağrı ${v.ilkCagri.length} (${v.ilkCagri.map(x => x.ust).join(',')}) · h1 üst ${v.h1Ust}/${v.yukseklik} · alt çubuk bas/ilkte/orta/form ${v.cubuk.yok ? 'yok' : [v.cubuk.bas.cubuk, v.cubuk.ilkte.cubuk, v.cubuk.ortada.cubuk, v.cubuk.formda.cubuk].map(x => x ? '1' : '0').join('')} · hata ${v.hatalar.length}`);
console.log(ozet.join('\n'));
console.log('h1:', rapor.ilk['1280a'].h1, `(${rapor.ilk['1280a'].h1.split(/\s+/).length} kelime)`);
console.log('bölüm sırası:', S.bolum.join(' → '));
console.log('birincil çağrılar:', S.birincil.length, S.birincil.map(x => `${x.bolum}:${x.hedef}:"${x.metin}"`).join(' | '));
console.log('ücretsiz geçen cümle:', S.ucretsiz.length); S.ucretsiz.forEach(c => console.log('  ·', c));
console.log('iç bağlantı:', rapor.baglanti.length, '· 200:', rapor.baglanti.filter(x => x.durum === 200).length, '· sahte:', rapor.baglanti.filter(x => x.sahte).length, '· çıkmaz:', rapor.baglanti.filter(x => x.durum === 200 && !x.ic_baglanti).length);
console.log('CLS 375:', rapor.cls, '· izin dışı renk (sayfanın kendi öğeleri):', Object.values(rapor.renk).reduce((a, x) => a + Object.keys(x.dis).length, 0), 'tür · ortak üst çubuk (sahibi ana sayfa değil):', [...new Set(Object.values(rapor.renk).flatMap(x => Object.keys(x.ortak)))].join(' ') || '0');
console.log(hata.length ? 'KALDI ' + hata.length + ':\n  ' + hata.join('\n  ') : 'GEÇTİ');
process.exit(hata.length ? 1 : 0);

// E dalgası · e-cryptohighway ölçümü (şef Recla Move [2480c3], 2 Eki) · /zincir/cryptohighway
//   1) 375 + 1280 × açık/koyu tam sayfa ekran görüntüsü (KANIT klasörüne)
//   2) renk kapısı iki bölgeli: Recla çerçevesi (.rc) → fr.mjs izin kümesi (Recla Beyni @eeab1bc3 ∪ Claude iPhone);
//      CryptoHighway gövdesi → ZINCIR-RENK-KARARI §3-4 CH kümesi + gölge jetonu --golge-rgb (18,17,16). Görünen siyah 0.
//   3) yatay taşma 0 · iç bağlantılar: durum + "gerçek sayfa" (gövdesi /app'in ya da bu sayfanın kopyası değil) · konsol hatası
//   4) EN anahtarı: her data-i18n öğesi değişir, boş kalan 0
//   Kırmızı örnek: --kirmizi → .ch içine #000000 yazı + .rc içine #2DD4A8 zemin enjekte; ikisi de yakalanmalı (çıkış 0 = kapı kör değil).
//   node tools/kur/zincir_cryptohighway_olc.mjs <KANIT_KLASORU> [--kirmizi]
import { chromium, sunucu, K } from './tek_fark/srv.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const OUT = process.argv[2]; const KIRMIZI = process.argv.includes('--kirmizi');
if (!OUT) { console.error('kullanım: node zincir_cryptohighway_olc.mjs <KANIT_KLASORU> [--kirmizi]'); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const rgbHex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
const IZIN = execSync(`node "${K}/tools/kur/tek_fark/fr.mjs" --izin`).toString().trim().split(/\s+/).map(h => rgbHex(h.slice(1)));
const CH = ['031822', '0A2230', 'DBE7EE', '7D95A3', '2DD4A8', '03231A', '121110'].map(rgbHex);
const YOL = '/zincir/cryptohighway';
// iki sürüm: varsayılan PPB (bütün sayfa ⊂ IZIN) · ikinci seçenek marka (çerçeve ⊂ IZIN, gövde ⊂ CH)
const SAYFALAR = [{ yol: YOL, ek: '', mod: 'ppb' }, { yol: YOL + '/marka', ek: '-marka', mod: 'marka' }];
const OLC = ([iz, ch, mod]) => {
  const IZ = new Set(iz), CHS = new Set(ch), dis = {}; let siyah = 0;
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const yaz = (rgb, e, ne) => { if (rgb === '0,0,0') siyah++; const rc = !!e.closest('.rc'); const k = (rc || mod === 'ppb') ? IZ : CHS; if (k.has(rgb)) return; const a = (rc ? 'rc ' : 'ch ') + rgb; (dis[a] ||= { say: 0, ornek: [] }).say++; if (dis[a].ornek.length < 3) dis[a].ornek.push(e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '').split(' ')[0] + ' ' + ne); };
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('details:not([open])') && e.tagName !== 'SUMMARY' && !e.closest('summary') && e.tagName !== 'DETAILS') continue;
    if (!gor(e) || ['SCRIPT', 'STYLE'].includes(e.tagName)) continue; const cs = getComputedStyle(e);
    if (!(e instanceof SVGElement)) { for (const x of rgbs(cs.backgroundColor)) yaz(x, e, 'zemin');
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const x of rgbs(cs.color)) yaz(x, e, 'yazı');
      for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') for (const x of rgbs(cs['border' + s + 'Color'])) yaz(x, e, 'kenar');
      if (cs.boxShadow !== 'none') for (const x of rgbs(cs.boxShadow)) yaz(x, e, 'gölge'); }
    if (e instanceof SVGGeometryElement) { if (cs.fill !== 'none') for (const x of rgbs(cs.fill)) yaz(x, e, 'dolgu'); if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0) for (const x of rgbs(cs.stroke)) yaz(x, e, 'çizgi'); } }
  // body zemini
  for (const x of rgbs(getComputedStyle(document.body).backgroundColor)) { if (!(mod === 'ppb' ? IZ : CHS).has(x)) (dis['body ' + x] ||= { say: 0, ornek: ['body zemin'] }).say++; if (x === '0,0,0') siyah++; }
  return { dis, siyah, tasma: document.documentElement.scrollWidth - innerWidth };
};
const { srv, U } = await sunucu(); const b = await chromium.launch();
const sonuc = { ekran: [], renk: {}, siyah: 0, tasma: [], baglar: [], konsol: [], en: null, ilkEkran: {} };
for (const S of SAYFALAR) for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema }); const p = await c.newPage();
  p.on('console', m => { if (m.type() === 'error') sonuc.konsol.push(`${S.mod}${w}${tema}: ${m.text()}`); }); p.on('pageerror', e => sonuc.konsol.push(`${S.mod}${w}${tema}: ${e.message}`));
  await p.goto(U + S.yol); await p.waitForTimeout(400);
  if (KIRMIZI) await p.evaluate(() => { const a = document.createElement('p'); a.textContent = 'kırmızı'; a.style.color = '#000000'; document.querySelector('main.ch').appendChild(a);
    const z = document.createElement('span'); z.textContent = 'x'; z.style.background = '#2DD4A8'; document.querySelector('.rc .rc-serit').appendChild(z); });
  // ilk ekran: birincil çağrı görünüyor mu (375 ilk ekranda)
  sonuc.ilkEkran[`${S.mod}${w}${tema}`] = await p.evaluate(() => { const a = document.querySelector('[data-cta]'); const r = a.getBoundingClientRect(); return { cagri_ust: Math.round(r.top), cagri_alt: Math.round(r.bottom), ekran: innerHeight, cerceve: Math.round(document.querySelector('header.rc').getBoundingClientRect().height) }; });
  // tüm SSS açık hâlinin de rengi ölçülsün
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  const r = await p.evaluate(OLC, [IZIN, CH, S.mod]); sonuc.siyah += r.siyah; if (r.tasma > 0) sonuc.tasma.push(`${S.mod}${w}${tema} +${r.tasma}px`);
  for (const [k, v] of Object.entries(r.dis)) { (sonuc.renk[k] ||= { say: 0, ornek: v.ornek, yer: [] }); sonuc.renk[k].say += v.say; sonuc.renk[k].yer.push(`${S.mod}${w}${tema}`); }
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = false));
  if (!KIRMIZI) { const f = `${OUT}/cryptohighway${S.ek}-${w}-${tema === 'dark' ? 'koyu' : 'acik'}.png`; await p.screenshot({ path: f, fullPage: true }); sonuc.ekran.push(f); }
  if (w === 375 && tema === 'light' && !KIRMIZI && S.mod === 'ppb') {
    // EN anahtarı
    const once = await p.evaluate(() => [...document.querySelectorAll('[data-i18n]')].map(e => e.textContent));
    await p.click('[data-dil="en"]'); await p.waitForTimeout(100);
    const sonra = await p.evaluate(() => [...document.querySelectorAll('[data-i18n]')].map(e => e.textContent));
    const ayni = once.filter((x, i) => x === sonra[i]); sonuc.en = { oge: once.length, degisen: once.length - ayni.length, ayni, bos: sonra.filter(x => !x.trim()).length, lang: await p.evaluate(() => document.querySelector('main.ch').lang) };
    await p.screenshot({ path: `${OUT}/cryptohighway-375-acik-EN.png`, fullPage: false }); sonuc.ekran.push(`${OUT}/cryptohighway-375-acik-EN.png`);
    await p.click('[data-dil="tr"]');
    // bağlantılar
    const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')))]);
    const ozet = async y => { const q = await fetch(U + y); const t = await q.text(); return { durum: q.status, h: createHash('sha1').update(t).digest('hex').slice(0, 10), baslik: (t.match(/<title>([^<]*)/) || [])[1] || '' }; };
    const app = await ozet('/app'), ben = await ozet(YOL);
    sonuc.marka = await ozet(YOL + '/marka'); sonuc.marka.ayni_ppb = sonuc.marka.h === ben.h;
    for (const h of hrefs) { if (!h.startsWith('/')) { sonuc.baglar.push({ h, tur: 'dış (GET yok)' }); continue; }
      const o = await ozet(h); const sahte = h !== '/app' && (o.h === app.h) || (h !== YOL && o.h === ben.h);
      sonuc.baglar.push({ h, durum: o.durum, baslik: o.baslik.slice(0, 70), sahte200: o.durum === 200 && sahte }); }
  }
  await c.close(); }
await b.close(); srv.close();
const renkTur = Object.keys(sonuc.renk).length;
writeFileSync(`${OUT}/olcum${KIRMIZI ? '-kirmizi' : ''}.json`, JSON.stringify(sonuc, null, 1));
for (const [k, v] of Object.entries(sonuc.renk)) console.log('✗ renk', k, v.say, v.ornek.join(' | '), '·', v.yer.join(' '));
console.log(`renk izin dışı ${renkTur} tür · görünen siyah ${sonuc.siyah} · taşma ${sonuc.tasma.length ? sonuc.tasma.join(' ') : 0} · konsol hatası ${sonuc.konsol.length}`);
if (!KIRMIZI) {
  console.log('ilk ekran', JSON.stringify(sonuc.ilkEkran));
  console.log('EN', JSON.stringify(sonuc.en));
  for (const x of sonuc.baglar) console.log('bağ', JSON.stringify(x));
  const kotu = sonuc.baglar.filter(x => x.durum && (x.durum !== 200 || x.sahte200));
  console.log(`iç bağ ${sonuc.baglar.filter(x => x.durum).length} · 200 ve gerçek ${sonuc.baglar.filter(x => x.durum === 200 && !x.sahte200).length} · kötü ${kotu.length}`);
  process.exit(renkTur || sonuc.siyah || sonuc.tasma.length || sonuc.konsol.length ? 1 : 0);
} else {
  const ppbGovde = (sonuc.renk['ch 0,0,0'] || { yer: [] }).yer.some(y => y.startsWith('ppb'));
  const yak = Object.keys(sonuc.renk).some(k => k === 'rc 45,212,168') && sonuc.siyah > 0 && Object.keys(sonuc.renk).some(k => k === 'ch 0,0,0') && ppbGovde;
  console.log(`kırmızı örnek: rc #2DD4A8 ${Object.keys(sonuc.renk).includes('rc 45,212,168') ? 'yakalandı' : 'KAÇTI'} · ch #000000 ${Object.keys(sonuc.renk).includes('ch 0,0,0') ? 'yakalandı' : 'KAÇTI'} · siyah ${sonuc.siyah}`);
  process.exit(yak ? 0 : 1);
}

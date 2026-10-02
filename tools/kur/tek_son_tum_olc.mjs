// TEK SON · bütün sayfalar ölçümü (2 Eki tek son yayın fişi). Önizlemede koşar, yazmaz.
// TEK_URL=https://…vercel.app node tools/kur/tek_son_tum_olc.mjs <kanıt klasörü>
// Sayfa listesi: sitemap.xml + tools/kur/parca/*.json "sayfalar" + fişin listesi + / ve /app menü bağlantıları (aynı köken, sayfa).
// Ölçüt (sayfa başına): HTTP 200 · gerçek sayfa (gövde özeti başka sayfayla eşit değil, Vercel hata/404 değil) ·
//   #FF0033/#E0002E 0 (HTML + aynı kökenli js/css/json) · theme-color kırmızı 0 · seçici/?palet 0 (DOM + ?palet=P1 ile değişim) ·
//   iç iz 0 · görünür 'müşteri' 0 (innerText; kaynak sayısı ayrı) · EN düğmesi (tıklayınca lang=en ya da metin değişir) ·
//   375/1280 × açık/koyu ekran (ilk ekran).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const B = (process.env.TEK_URL || '').replace(/\/$/, ''); if (!B) { console.error('TEK_URL yok'); process.exit(2); }
const OUT = process.argv[2] || '.'; mkdirSync(join(OUT, 'ekran'), { recursive: true });
const SINIR = +(process.env.SINIR || 0);

const KIRMIZI = /#FF0033|#E0002E/gi;
const IC_IZ = [/Bilinc\//, /Robotlar\//, /\/Users\//, /eylem-defteri/, /\(Mac'te\)/, /LOCAL ·/, /DENETİM ·/, /\bTEK A[0-9]/, /kullanıcı \d\d:\d[0-9x]/i, /plan-anlik\//, /fisler\/uretilen/];
const SECICI = '#rc-serit,#rc-harita,#rc-gorunum,#rc-senaryo,.yan-not,.renk-serit,.akis-sor,[data-palet-sec],select[name=palet]';
const HEX = /(^|[^#0-9a-f])([0-9a-f]{7,8})(?![0-9a-f])/gi;   // görünür metinde commit kısaltması adayı (en az 2 harf + 2 rakam)

function liste() {
  const s = new Set(['/', '/app', '/app/moduller', '/app/hesaplar', '/app/mentor', '/app/runkeyboard', '/beyin', '/robots', '/yatirimci', '/satin-al',
    '/mentor', '/sss', '/developers', '/karsilastirma', '/zincir', '/zincir/pcssoft', '/zincir/cryptohighway', '/zincir/uzayzihin',
    '/zincir/uzayzihin/hikaye', '/p/sigma-center', '/teshis/tesekkur', '/teshis/takip']);
  for (const m of readFileSync(join(K, 'sitemap.xml'), 'utf8').matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)) s.add(m[1] || '/');
  for (const f of readdirSync(join(K, 'tools/kur/parca')).filter(f => f.endsWith('.json'))) {
    try { const d = JSON.parse(readFileSync(join(K, 'tools/kur/parca', f), 'utf8')); for (const x of d.sayfalar || []) if (x.yol) s.add(x.yol); } catch {}
  }
  return s;
}
const norm = y => (y.length > 1 ? y.replace(/\/$/, '') : y);
const sayfaMi = y => y.startsWith('/') && !/\.(json|txt|xml|png|jpe?g|webp|svg|ico|js|css|pdf|webmanifest)$/i.test(y) && !y.startsWith('/api/') && !y.includes('{');

const b = await chromium.launch();
const ctx0 = await b.newContext();
const req = ctx0.request;
const govdeOzet = {}, kaynakOnbellek = {};
async function kaynakMetni(u) {
  if (u in kaynakOnbellek) return kaynakOnbellek[u];
  try { const r = await req.get(u); kaynakOnbellek[u] = r.ok() ? await r.text() : ''; } catch { kaynakOnbellek[u] = ''; }
  return kaynakOnbellek[u];
}
function sayIz(t) { const v = []; for (const r of IC_IZ) { const m = t.match(new RegExp(r.source, r.flags.includes('g') ? r.flags : r.flags + 'g')); if (m) v.push(`${r.source}×${m.length}`); } return v; }
const kirmiziRenk = c => { const m = /#?([0-9a-f]{6})/i.exec(c || ''); if (!m) return false; const n = parseInt(m[1], 16), R = n >> 16, G = (n >> 8) & 255, Bl = n & 255; return R > 190 && G < 70 && Bl < 90; };

// menüden gelen bağlantılar
const S = liste();
for (const y of ['/', '/app']) {
  const p = await ctx0.newPage();
  try {
    await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(800);
    const h = await p.$$eval('a[href]', a => a.map(x => x.getAttribute('href')));
    for (const x of h) if (x && x.startsWith('/') && !x.startsWith('//')) s_add(x.split(/[?#]/)[0]);
  } catch {}
  await p.close();
}
function s_add(y) { if (y) S.add(y); }
let L = [...new Set([...S].map(norm))].filter(sayfaMi).sort();
if (SINIR) L = L.slice(0, SINIR);
console.error('sayfa', L.length);

const sonuc = { taban: B, zaman: new Date().toISOString(), sayfa: [] };
async function olc(y) {
  const r = { yol: y };
  try {
    const g = await req.get(B + y, { maxRedirects: 5 });
    r.http = g.status(); r.son = g.url().replace(B, '');
    const html = r.http === 200 ? await g.text() : '';
    r.ozet = createHash('sha256').update(html.replace(/<script[^>]+vercel\.live[^>]*><\/script>/g, '')).digest('hex').slice(0, 12);
    r.baslik = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    r.vercelHata = /Deployment is building|404: NOT_FOUND|This page could not be found|Vercel Security Checkpoint/i.test(html);
    // aynı kökenli js/css/json kaynakları
    const kay = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|json))(?:\?[^"]*)?"/g)].map(m => m[1]).filter(u => !/^https?:|^\/\//.test(u) || u.startsWith(B));
    let ek = '';
    for (const u of new Set(kay)) ek += '\n' + await kaynakMetni(new URL(u, B + y).href);
    r.kirmiziHtml = (html.match(KIRMIZI) || []).length; r.kirmiziKaynak = (ek.match(KIRMIZI) || []).length;
    r.themeColor = [...html.matchAll(/<meta[^>]+name="theme-color"[^>]*content="([^"]+)"/g)].map(m => m[1]);
    r.themeKirmizi = r.themeColor.filter(kirmiziRenk).length;
    r.paletHtml = (html.match(/\?palet=|[?&]palet=/g) || []).length;
    r.izHtml = sayIz(html); r.izKaynak = sayIz(ek);
    r.musteriKaynak = (html.match(/müşteri/gi) || []).length;
  } catch (e) { r.hata = String(e).slice(0, 160); }
  if (r.http !== 200) return r;
  r.ekran = {};
  for (const tema of ['light', 'dark']) for (const w of [375, 1280]) {
    const c = await b.newContext({ viewport: { width: w, height: w === 375 ? 812 : 800 }, colorScheme: tema, deviceScaleFactor: 1 });
    const p = await c.newPage(); const konsol = [];
    p.on('console', m => { if (m.type() === 'error') konsol.push(m.text().slice(0, 120)); });
    p.on('pageerror', e => konsol.push(String(e).slice(0, 120)));
    const k = `${w}-${tema === 'light' ? 'acik' : 'koyu'}`;
    try {
      await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(1200);
      const ad = y === '/' ? 'ana' : y.slice(1).replace(/\//g, '_');
      await p.screenshot({ path: join(OUT, 'ekran', `${ad}-${k}.png`) });
      const d = await p.evaluate(([SEC, hexs]) => {
        const gor = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0 && b.width > 0 && b.height > 0; };
        const t = document.body ? document.body.innerText : '';
        const hex = [...t.matchAll(new RegExp(hexs, 'gi'))].map(m => m[2]).filter(x => /\d.*\d/.test(x) && /[a-f].*[a-f]/i.test(x));
        let kir = 0; const rk = /rgb\(\s*(2[0-9]{2}|19[1-9])\s*,\s*([0-6]?[0-9])\s*,\s*([0-8]?[0-9])\s*\)/;
        for (const e of document.querySelectorAll('body *')) { if (!gor(e)) continue; const s = getComputedStyle(e);
          if (rk.test(s.color) && e.innerText && e.innerText.trim()) kir++; else if (rk.test(s.backgroundColor)) kir++; }
        return { secici: [...document.querySelectorAll(SEC)].filter(gor).length, musteri: (t.match(/müşteri/gi) || []).length,
          lang: document.documentElement.lang, hex, kirmiziGorunen: kir, metin: t.length };
      }, [SECICI, HEX.source]);
      Object.assign(r.ekran[k] = {}, d, { konsol: konsol.length });
      if (k === '1280-acik') {
        // ?palet=P1&tema=koyu ile değişim: vurgu · gövde zemini · html sınıfı · adres sorgusu (silinmeli) aynı kalmalı (metin boyu canlı veriyle oynar, ölçüt değil)
        const once = await p.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--vurgu').trim(), getComputedStyle(document.body).backgroundColor, document.documentElement.className.replace(/\\s+/g,' ').trim(), location.search].join('|'));
        await p.goto(B + y + '?palet=P1&tema=koyu', { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(900);
        const sonra = await p.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--vurgu').trim(), getComputedStyle(document.body).backgroundColor, document.documentElement.className.replace(/\\s+/g,' ').trim(), location.search].join('|'));
        r.paramDegisim = once === sonra ? 0 : 1; r.paramIz = [once, sonra];
        // EN düğmesi
        await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(600);
        const en = p.locator('a:visible, button:visible').filter({ hasText: /^\s*EN\s*$/ }).first();
        if (await en.count()) {
          const l0 = await p.evaluate(() => [document.documentElement.lang, document.body.innerText.slice(0, 4000)]);
          try { await en.click({ timeout: 5000 }); await p.waitForTimeout(1200); } catch {}
          const l1 = await p.evaluate(() => [document.documentElement.lang, document.body.innerText.slice(0, 4000)]).catch(() => ['?', '']);
          r.en = (l1[0] === 'en' || (l1[1] !== l0[1] && /\b(the|and|your|with)\b/i.test(l1[1]))) ? 'calisti' : 'degismedi';
          r.enIz = `${l0[0]}→${l1[0]}`;
        } else {
          // menü içinde olabilir: menü düğmesini açıp yeniden ara
          const m = p.locator('button[aria-label*="enü"], button[aria-label*="enu"], .menu-dugme, #menu-ac').first();
          if (await m.count()) { try { await m.click({ timeout: 3000 }); await p.waitForTimeout(500); } catch {} }
          const en2 = p.locator('a:visible, button:visible').filter({ hasText: /^\s*EN\s*$/ }).first();
          if (await en2.count()) { const l0 = await p.evaluate(() => document.documentElement.lang);
            try { await en2.click({ timeout: 5000 }); await p.waitForTimeout(1200); } catch {}
            const l1 = await p.evaluate(() => [document.documentElement.lang, document.body.innerText.slice(0, 4000)]).catch(() => ['?', '']);
            r.en = (l1[0] === 'en' || /\b(the|and|your|with)\b/i.test(l1[1])) ? 'calisti(menu)' : 'degismedi(menu)'; r.enIz = `${l0}→${l1[0]}`;
          } else r.en = 'yok';
        }
      }
    } catch (e) { r.ekran[k] = { hata: String(e).slice(0, 120) }; }
    await c.close();
  }
  return r;
}
const kuyruk = [...L]; const isci = async () => { while (kuyruk.length) { const y = kuyruk.shift(); const r = await olc(y); sonuc.sayfa.push(r); console.error(r.http, y); } };
await Promise.all([isci(), isci(), isci()]);
// kopya: aynı gövde özeti birden çok sayfada (yönlendirme sonucu aynı son adres hariç)
const say = {}; for (const r of sonuc.sayfa) if (r.http === 200) (say[r.ozet] ||= []).push(r.yol);
for (const r of sonuc.sayfa) r.kopyaIle = (say[r.ozet] || []).filter(x => x !== r.yol);
sonuc.sayfa.sort((a, c) => a.yol.localeCompare(c.yol));
writeFileSync(join(OUT, 'olcum.json'), JSON.stringify(sonuc, null, 1));
await b.close();
console.error('bitti', sonuc.sayfa.length);

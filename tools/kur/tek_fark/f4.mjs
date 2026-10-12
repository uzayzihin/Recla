// F4 kapısı (Q2 referansı): alt sekme çubuğu görünür 0 · menü adı "Recla" serif ≈22 px · karşılama başlığı serif · Cevaplar (Onay'dan) · Adaylar (İşler'den) ·
// Daha (menü profil dairesinden) ulaşılır · ana yazma kartı ekranın altına yakın (sekme payı yok) · 375 + 1280
import { chromium, sunucu } from './srv.mjs';
const { srv, U } = await sunucu(); const b = await chromium.launch(); let kotu = 0;
const serif = f => /serif/i.test(f) && !/sans-serif\s*$/.test(f.split(',')[0]) && /ui-serif|New York|Georgia|Iowan/.test(f);
for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } }); await p.goto(U + '/app'); await p.waitForTimeout(2600);
  const r = await p.evaluate(() => { const g = e => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none';
    const h = [...document.querySelectorAll('.karsila h1')].find(g), m = document.querySelector('.cm-marka'), k = document.querySelector('.ana-yazim'), c = document.querySelector('.cihaz') || document.body;
    return { sekme: g(document.querySelector('.sekme-cubugu')), h1: h && getComputedStyle(h).fontFamily, mf: m && getComputedStyle(m).fontFamily, ms: m && getComputedStyle(m).fontSize,
      kutuAlt: Math.round(c.getBoundingClientRect().bottom - k.getBoundingClientRect().bottom) }; });
  const yol = {};
  for (const [ad, bas] of [['cevap', async () => { await p.evaluate(() => window.location.hash = 'a-onay'); }], ['musteri', null], ['daha', null]]) {}
  // Cevaplar: Onay sekmesinden
  await p.goto('about:blank'); await p.goto(U + '/app#a-onay'); await p.waitForTimeout(2400);
  await p.locator('.sekme-kok:not([hidden]) button.satir:has-text("Cevaplar")').first().click().catch(() => {}); await p.waitForTimeout(700);
  yol.cevap = await p.evaluate(() => [...document.querySelectorAll('.nav-baslik, h1.buyuk')].some(e => e.getBoundingClientRect().width && /Cevaplar/.test(e.textContent)));
  // Adaylar: İşler'den
  await p.goto('about:blank'); await p.goto(U + '/app#a-isler'); await p.waitForTimeout(2400);
  await p.locator('button.satir:has-text("Adaylar")').first().click().catch(() => {}); await p.waitForTimeout(700);
  yol.aday = await p.evaluate(() => [...document.querySelectorAll('.nav-baslik, h1.buyuk')].some(e => e.getBoundingClientRect().width && /(Müşteriler|Adaylar)/.test(e.textContent)));
  // Daha: menü profil dairesi
  await p.goto('about:blank'); await p.goto(U + '/app#a-menu'); await p.waitForTimeout(2400);
  await p.locator('.cekmece-alt .avatar').click().catch(() => {}); await p.waitForTimeout(900);
  yol.daha = await p.evaluate(() => [...document.querySelectorAll('.nav-baslik, h1.buyuk')].some(e => e.getBoundingClientRect().width && /Daha/.test(e.textContent)));
  const ok = !r.sekme && serif(r.h1 || '') && serif(r.mf || '') && Math.abs(parseFloat(r.ms) - 22) <= 1 && r.kutuAlt < 20 && yol.cevap && yol.aday && yol.daha;
  if (!ok) kotu++; console.log(ok ? '✓' : '✗', w, JSON.stringify({ ...r, yol })); await p.close(); }
console.log('kötü', kotu); await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

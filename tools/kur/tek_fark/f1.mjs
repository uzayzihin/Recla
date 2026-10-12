// F1 kapısı (şef fark listesi 2 Eki · kullanıcı 1 Eki 22:59 / 23:04): tek sürüm, seçim yok. / · /app · /robots · /beyin · /yatirimci · /cevaplar × 375/1280:
// prototip şeridi · rozet (PROTOTİP · RECLA BEYNİ) · sürüm damgası · Gezin · Aa · senaryo · palet · tema · zemin seçicisi · /app renk satırı · sol prototip paneli GÖRÜNÜR 0;
// ?palet=p4&tema=koyu&zemin=kareli doğrudan açılışta yok sayılır (data-pp=ppb, data-theme yok, data-zemin=duz); /app adresine #…-ff yazılmaz; yüklemede kayma (CLS) < 0,02.
// /karsilastirma durağan sayfa (B34 · e-karsilastirma KABUL): şerit 0, betik 0. /yatirimci sabit koyu (B35 · e-yatirimci KABUL: html data-theme=dark), parametre yine yok sayılır.
import { chromium, sunucu, K } from './srv.mjs';
const { srv, U } = await sunucu(); const b = await chromium.launch(); let kotu = 0;
const OLC = () => { const gor = e => { if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight * 3; };
  const sec = [...document.querySelectorAll('select,button')].filter(e => gor(e) && /^(Palet|Tema|Senaryo|Zemin)$/.test(e.getAttribute('aria-label') || '') || gor(e) && /^(Gezin|Aa)$/.test(e.textContent.trim()));
  const yazi = /PROTOTİP|sürüm \w{6,}|RECLA BEYNİ ?$/m.test([...document.querySelectorAll('#rc-serit, .rc-e')].filter(gor).map(e => e.innerText).join('\n'));
  return { serit: gor(document.getElementById('rc-serit')), yer: gor(document.getElementById('rc-serit-yer')), secici: sec.map(e => e.getAttribute('aria-label') || e.textContent.trim()), yazi,
    renk: gor(document.querySelector('.renk-serit')), yan: gor(document.querySelector('.yan-not')), bant: gor(document.querySelector('.bb-app')),
    pp: document.documentElement.getAttribute('data-pp'), tema: document.documentElement.getAttribute('data-theme'), zemin: document.documentElement.getAttribute('data-zemin'), hash: location.hash,
    cls: (window.__cls || 0) }; };
for (const y of ['/', '/app', '/robots', '/beyin', '/yatirimci', '/cevaplar']) for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } });
  await p.addInitScript(() => { window.__cls = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} });
  await p.goto(U + y + '?palet=p4&tema=koyu&zemin=kareli'); await p.waitForTimeout(2800);
  const r = await p.evaluate(OLC);
  const ok = !r.serit && !r.yer && !r.secici.length && !r.yazi && !r.renk && !r.yan && !r.bant && r.pp === 'ppb' && (y === '/yatirimci' ? r.tema === 'dark' : !r.tema) && r.zemin === 'duz' && !/ff$/.test(r.hash) && r.cls < 0.02;
  if (!ok) kotu++; console.log(ok ? '✓' : '✗', y, w, JSON.stringify(r)); await p.close(); }
const k = await b.newPage({ viewport: { width: 1280, height: 812 } }); await k.goto(U + '/karsilastirma'); await k.waitForTimeout(2500);
const kr = await k.evaluate(() => ({ serit: !!document.getElementById('rc-serit'), betik: document.scripts.length })); const kok = !kr.serit && kr.betik === 0; console.log(kok ? '✓' : '✗', '/karsilastirma durağan: şerit 0 · betik 0', JSON.stringify(kr)); if (!kok) kotu++;
// onarım turu 1 (şef [fc9292] · denetçi B2 B4 B5 B11): /pb tema rengi #FF0033 değil · /app'te Tasarım kararları girişi 0 (Daha · Yardım · Ara · #a-kararlar) ·
//   1280 telefon çerçevesinde sahte durum çubuğu (saat · sinyal · pil) görünmez · koyu temada theme-color #151515
const { readFileSync: oku } = await import('node:fs');
const pbTema = (oku(K + '/pb/index.html', 'utf8').match(/<meta name="theme-color" content="([^"]+)"/) || [])[1];
const pbOk = pbTema && !/FF0033|E0002E/i.test(pbTema) && !/m\.content = [^;]*#FF0033/.test(oku(K + '/pb/index.html', 'utf8'));
console.log(pbOk ? '✓' : '✗', '/pb theme-color', pbTema); if (!pbOk) kotu++;
for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema }); const p = await c.newPage();
  const sonuc = {};
  for (const e of ['a-daha', 'a-yardim', 'a-ara', 'a-kararlar']) { await p.goto('about:blank'); await p.goto(U + '/app#' + e); await p.waitForTimeout(1100);
    sonuc[e] = await p.evaluate(() => { const gor = x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(x).visibility !== 'hidden'; };
      return [...document.querySelectorAll('button, .satir, h1, .nav-baslik')].filter(gor).some(x => /Tasarım kararları/.test(x.innerText || '')); }); }
  await p.goto('about:blank'); await p.goto(U + '/app'); await p.waitForTimeout(1500);
  const dc = await p.evaluate(() => { const d = document.querySelector('.durum-cubugu'); if (!d) return false; const r = d.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(d).display !== 'none'; });
  const tc = await p.evaluate(() => { const m = [...document.querySelectorAll('meta[name="theme-color"]')].find(x => !x.media || matchMedia(x.media).matches); return m && m.content; });
  const ok = !Object.values(sonuc).some(Boolean) && !dc && tc === (tema === 'dark' ? '#151515' : '#F9F9F7');
  if (!ok) kotu++; console.log(ok ? '✓' : '✗', `/app ${w} ${tema === 'dark' ? 'koyu' : 'açık'} · Tasarım kararları görünür ${JSON.stringify(sonuc)} · durum çubuğu ${dc} · theme-color ${tc}`);
  await c.close();
}
console.log('kötü', kotu); await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

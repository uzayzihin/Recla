// F1 kapısı (şef fark listesi 2 Eki · kullanıcı 1 Eki 22:59 / 23:04): tek sürüm, seçim yok. / · /app · /robots · /beyin · /yatirimci · /cevaplar × 375/1280:
// prototip şeridi · rozet (PROTOTİP · RECLA BEYNİ) · sürüm damgası · Gezin · Aa · senaryo · palet · tema · zemin seçicisi · /app renk satırı · sol prototip paneli GÖRÜNÜR 0;
// ?palet=p4&tema=koyu&zemin=kareli doğrudan açılışta yok sayılır (data-pp=ppb, data-theme yok, data-zemin=duz); /app adresine #…-ff yazılmaz; yüklemede kayma (CLS) < 0,02.
// Karşılaştırma bağlamı (/karsilastirma) şeridi korur.
import { chromium, sunucu } from './srv.mjs';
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
  const ok = !r.serit && !r.yer && !r.secici.length && !r.yazi && !r.renk && !r.yan && !r.bant && r.pp === 'ppb' && !r.tema && r.zemin === 'duz' && !/ff$/.test(r.hash) && r.cls < 0.02;
  if (!ok) kotu++; console.log(ok ? '✓' : '✗', y, w, JSON.stringify(r)); await p.close(); }
const k = await b.newPage({ viewport: { width: 1280, height: 812 } }); await k.goto(U + '/karsilastirma'); await k.waitForTimeout(2500);
const kr = await k.evaluate(() => !!document.getElementById('rc-serit')); console.log(kr ? '✓' : '✗', '/karsilastirma şerit (karşılaştırma bağlamı)', kr); if (!kr) kotu++;
console.log('kötü', kotu); await b.close(); srv.close(); process.exit(kotu ? 1 : 0);

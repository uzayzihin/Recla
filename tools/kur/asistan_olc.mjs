// Site asistanı tarayıcı ölçümü · E dalgası "asistan" (E-ADIMI madde 18) · node tools/kur/asistan_olc.mjs [--gorusmede] [--cikti <klasör>]
// Yerel sunucu ağacı olduğu gibi sunar; parça json'daki kapsam sayfalarına iki etiketi birleştiricinin koyacağı gibi ekler (dosyaya yazmaz).
// Ölçer: 375 · 1280 × açık · koyu → düğme sayısı (tek) · sonradan çıkma · eski yer tutucu kapalı · cevaplar · bilinmeyen/müsaitlik yolu ·
//   pencere görünüm alanında · yatay taşma 0 · görünen renk yalnız PPB · siyah 0 · kontrast · ağ isteği 0 · konsol hatası 0 · bağlantılar 200 + gerçek sayfa.
import http from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execSync } from 'node:child_process';
import { chromium, K } from './tek_fark/srv.mjs';

const arg = process.argv, GORUSMEDE = arg.includes('--gorusmede');
const CIKTI = arg.includes('--cikti') ? arg[arg.indexOf('--cikti') + 1] : '/Users/thereader/Documents/$/Bilinc/orkestra/plan-anlik/20261002-E-ASISTAN-kanit';
mkdirSync(CIKTI, { recursive: true });
const P = JSON.parse(readFileSync(join(K, 'tools/kur/parca/asistan.json'), 'utf8'));
const KAPSAM = new Set(P.ekle.sayfalar_olculen);
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const coz = y => { if (y === '/randevu') y = '/randevu.html'; let f = join(K, y), r = y.replace(/^\//, '');
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) { f = join(f, 'index.html'); r = (r ? r.replace(/\/$/, '') + '/' : '') + 'index.html'; }
  else if (!existsSync(f) && existsSync(f + '.html')) { f += '.html'; r += '.html'; } return { f, r }; };
// Kırmızı örnek: ASISTAN_CSS=<dosya> / ASISTAN_JS=<dosya> bileşenin yerine o dosyayı sunar (ölçüm bozuğu yakalamalı).
const srv = http.createServer((q, s) => { const y = decodeURIComponent(new URL(q.url, 'http://x').pathname); let { f, r } = coz(y);
  if (y === '/prototip/asistan.css' && process.env.ASISTAN_CSS) f = process.env.ASISTAN_CSS; if (y === '/prototip/asistan.js' && process.env.ASISTAN_JS) f = process.env.ASISTAN_JS;
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  let b = readFileSync(f); if (extname(f) === '.html' && KAPSAM.has(r)) { let t = b.toString('utf8');
    t = t.replace(/<\/head>/i, P.ekle.head + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/i, (GORUSMEDE ? P.ekle.body_sonu.replace('<script ', '<script data-fiyat="gorusmede" ') : P.ekle.body_sonu) + '</body>'); b = Buffer.from(t); }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(b); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}`;

// PPB izin kümesi: fr.mjs ile aynı kaynak (Recla Beyni @eeab1bc3 görünen hex'leri ∪ Claude iPhone pb2_katman.src.css ∪ 3 ölçülmüş ton)
const hex = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g)].map(m => { let h = m[1].toUpperCase(); return h.length === 3 ? h.split('').map(c => c + c).join('') : h; });
const gor = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
const rb = execSync(`git -C "${K}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString();
const IZIN = [...new Set([...hex(gor(rb)), ...hex(gor(readFileSync(join(K, 'tools/kur/pb2_katman.src.css'), 'utf8'))), 'F3F3F0', '111111', '6E6D68'])].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(','));

// Sayfa içinde: yalnız asistanın kendi öğeleri (düğme + pencere) ölçülür.
const OLC = IZ => { const S = new Set(IZ), dis = {}; let siyah = 0, enAz = 99, enAzOrnek = '';
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => [m[1], m[2], m[3]].join(','));
  const lum = k => { const [r, g, b] = k.split(',').map(x => { x = +x / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const zemin = e => { for (let x = e; x; x = x.parentElement) { const c = rgbs(getComputedStyle(x).backgroundColor)[0]; if (c && !/,\s*0\)$/.test(getComputedStyle(x).backgroundColor)) return c; } return '255,255,255'; };
  const yaz = (k, e, ne) => { if (k === '0,0,0') siyah++; if (S.has(k)) return; (dis[k] ||= []).length < 3 && dis[k].push(e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '') + ' ' + ne); };
  const kok = [...document.querySelectorAll('#ra-panel, [data-sohbet]')];
  for (const r of kok) for (const e of [r, ...r.querySelectorAll('*')]) { const b = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (b.width < 1 || b.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || e.closest('mask,defs')) continue;
    if (!(e instanceof SVGElement)) { rgbs(cs.backgroundColor).forEach(k => yaz(k, e, 'zemin'));
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { rgbs(cs.color).forEach(k => yaz(k, e, 'yazı'));
        const a = lum(rgbs(cs.color)[0]), z = lum(zemin(e)), o = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05); if (o < enAz) { enAz = o; enAzOrnek = e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '') + ' «' + e.textContent.trim().slice(0, 24) + '»'; } }
      for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') rgbs(cs['border' + s + 'Color']).forEach(k => yaz(k, e, 'kenar'));
      if (cs.boxShadow !== 'none') rgbs(cs.boxShadow).forEach(k => yaz(k, e, 'gölge')); }
    else { let alan = 0; try { const bb = e.getBBox(); alan = bb.width * bb.height; } catch {}
      if (cs.fill !== 'none' && +cs.fillOpacity > 0 && alan > 0 && e instanceof SVGGeometryElement) rgbs(cs.fill).forEach(k => yaz(k, e, 'dolgu')); } }
  return { dis, siyah, kontrast: Math.round(enAz * 100) / 100, kontrastOrnek: enAzOrnek }; };

// Pencerenin üstünü başka öğe örtüyor mu (yapışkan üst menü) · pencere içindeki bağlar üst üste biniyor mu (sayfa kuralı sızması)
const USTU = () => { const P = document.getElementById('ra-panel'), r = P.getBoundingClientRect(); const ortu = [[30, 20], [r.width - 30, 20], [30, r.height - 20]].filter(([x, y]) => { const e = document.elementFromPoint(r.left + x, r.top + y); return !(e && e.closest('#ra-panel')); }).length;
  let bin = 0; for (const k of P.querySelectorAll('.ra-baglar, .ra-insan-bag')) { const a = [...k.querySelectorAll('a')].map(x => x.getBoundingClientRect()); for (let i = 1; i < a.length; i++) if (Math.abs(a[i].top - a[i - 1].top) < 4 && a[i].left < a[i - 1].right - 0.5) bin++; } return { ortu, bin }; };
const sonuc = { tarih: new Date().toISOString(), fiyat_yolu: GORUSMEDE ? 'gorusmede' : 'aylik', ekran: [], ag: 0, konsol: [], hata: [] };
const b = await chromium.launch();
for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: w === 375 ? 812 : 860 }, colorScheme: tema, deviceScaleFactor: 1 }); const p = await c.newPage();
  const ad = `${w}-${tema === 'dark' ? 'koyu' : 'acik'}${GORUSMEDE ? '-gorusmede' : ''}`;
  p.on('pageerror', e => sonuc.konsol.push(`${ad} ${e.message}`)); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) sonuc.konsol.push(`${ad} ${m.text()}`); });
  // 1 · ana sayfa: devralınan düğme (tek), sonradan çıkar, eski yer tutucu kapalı
  await p.goto(U + '/'); await p.waitForTimeout(900);
  const once = await p.evaluate(() => { const d = document.querySelectorAll('[data-sohbet]'); const cs = getComputedStyle(d[0]); return { sayi: d.length, gorunur: cs.visibility !== 'hidden' && +cs.opacity > 0 }; });
  await p.waitForTimeout(6200);
  const sonra = await p.evaluate(() => { const d = document.querySelector('[data-sohbet]'); const cs = getComputedStyle(d); const r = d.getBoundingClientRect(); return { gorunur: cs.visibility !== 'hidden' && +cs.opacity > 0, w: Math.round(r.width), h: Math.round(r.height), sag: Math.round(innerWidth - r.right), alt: Math.round(innerHeight - r.bottom) }; });
  if (once.sayi !== 1) sonuc.hata.push(`${ad} / düğme sayısı ${once.sayi}`);
  if (once.gorunur || !sonra.gorunur) sonuc.hata.push(`${ad} / sonradan çıkma tutmadı (0,9 sn ${once.gorunur} · 7,1 sn ${sonra.gorunur})`);
  let istek = 0; p.on('request', () => istek++);
  await p.click('[data-sohbet]'); await p.waitForTimeout(250);
  const ac = await p.evaluate(() => ({ panel: !document.getElementById('ra-panel').hidden, eski: document.getElementById('sohbet-penceresi') ? !document.getElementById('sohbet-penceresi').hidden : null, odak: document.activeElement && document.activeElement.id }));
  if (!ac.panel || ac.eski) sonuc.hata.push(`${ad} / pencere açılmadı ya da eski yer tutucu açıldı ${JSON.stringify(ac)}`);
  await p.screenshot({ path: join(CIKTI, `${ad}-1-acilis.png`) });
  const sor = async (s, kip) => { if (kip === 'cip') await p.click(`#ra-panel .ra-cip:has-text("${s}")`); else { await p.fill('#ra-girdi', s); await p.press('#ra-girdi', 'Enter'); } await p.waitForTimeout(150);
    return p.evaluate(() => { const m = [...document.querySelectorAll('#ra-panel .ra-bot')].pop(); return { giris: m.getAttribute('data-giris'), metin: m.innerText.slice(0, 400), baglar: [...m.querySelectorAll('a')].map(a => a.getAttribute('href')) }; }); };
  const r1 = await sor('Recla ne yapar?', 'cip'); await p.screenshot({ path: join(CIKTI, `${ad}-2-recla.png`) });
  const r2 = await sor('Ne kadar tutar?', 'yaz'); await p.screenshot({ path: join(CIKTI, `${ad}-3-fiyat.png`) });
  const r3 = await sor('Hava nasıl?', 'yaz'); await p.screenshot({ path: join(CIKTI, `${ad}-4-bilinmeyen.png`) });
  const r4 = await sor('yarın müsait misiniz', 'yaz'); await p.screenshot({ path: join(CIKTI, `${ad}-5-musaitlik.png`) });
  const r5 = await sor('<img src=x onerror=alert(1)>', 'yaz');
  const xss = await p.evaluate(() => document.querySelectorAll('#ra-panel img').length);
  if (r1.giris !== 'recla' || r2.giris !== 'fiyat' || r3.giris !== 'bilinmeyen' || r4.giris !== 'musaitlik' || r5.giris !== 'bilinmeyen' || xss) sonuc.hata.push(`${ad} / cevap yolu ${[r1, r2, r3, r4, r5].map(x => x.giris)} xss ${xss}`);
  if (GORUSMEDE ? !/görüşmede verilir/.test(r2.metin) || /5\.000/.test(r2.metin) : !/5\.000 \$/.test(r2.metin)) sonuc.hata.push(`${ad} / fiyat yolu metni ${r2.metin}`);
  if (!r3.baglar.includes('/randevu') || !r4.baglar.includes('/randevu')) sonuc.hata.push(`${ad} / insan yolu yok`);
  const yer = await p.evaluate(() => { const r = document.getElementById('ra-panel').getBoundingClientRect(); return { sol: Math.round(r.left), sag: Math.round(innerWidth - r.right), ust: Math.round(r.top), alt: Math.round(innerHeight - r.bottom), tasma: document.documentElement.scrollWidth - innerWidth }; });
  if (yer.sol < 0 || yer.sag < 0 || yer.ust < 0 || yer.alt < 0 || yer.tasma > 0) sonuc.hata.push(`${ad} / pencere görünüm alanı dışında ${JSON.stringify(yer)}`);
  const u1 = await p.evaluate(USTU); if (u1.ortu || u1.bin) sonuc.hata.push(`${ad} / ana sayfa pencere örtülü ${u1.ortu} · bağ binmesi ${u1.bin}`);
  const renk = await p.evaluate(OLC, IZIN);
  if (Object.keys(renk.dis).length || renk.siyah) sonuc.hata.push(`${ad} / izin dışı renk ${JSON.stringify(renk.dis)} siyah ${renk.siyah}`);
  if (renk.kontrast < 4.5) sonuc.hata.push(`${ad} / kontrast ${renk.kontrast} ${renk.kontrastOrnek}`);
  sonuc.ag += istek; if (istek) sonuc.hata.push(`${ad} / etkileşimde ağ isteği ${istek}`);
  await p.keyboard.press('Escape'); const kapandi = await p.evaluate(() => document.getElementById('ra-panel').hidden && document.activeElement && document.activeElement.hasAttribute('data-sohbet'));
  if (!kapandi) sonuc.hata.push(`${ad} / Escape kapatmadı ya da odak düğmeye dönmedi`);
  // 2 · düğmesi olmayan sayfa: kendi küçük robot düğmesi (S13 · S15) · #asistan ile doğrudan açılış
  await p.goto(U + '/hakkimizda'); await p.waitForTimeout(900);
  const h1 = await p.evaluate(() => { const d = document.querySelectorAll('[data-sohbet]'); const cs = getComputedStyle(d[0]); return { sayi: d.length, kendi: d[0].classList.contains('ra-dugme'), gorunur: cs.visibility !== 'hidden' && +cs.opacity > 0, yesil: [...d[0].querySelectorAll('[fill="#34C759"]')].length, kod: (d[0].querySelector('text') || {}).textContent }; });
  await p.waitForTimeout(6200); const h2 = await p.evaluate(() => getComputedStyle(document.querySelector('[data-sohbet]')).visibility !== 'hidden');
  await p.screenshot({ path: join(CIKTI, `${ad}-6-hakkimizda-dugme.png`) });
  if (h1.sayi !== 1 || !h1.kendi || h1.gorunur || !h2 || h1.yesil !== 2 || !h1.kod) sonuc.hata.push(`${ad} / hakkımızda düğmesi ${JSON.stringify(h1)} sonra ${h2}`);
  await p.goto(U + '/vaka/danismanlik-gorunurluk#asistan'); await p.waitForTimeout(400);
  const v = await p.evaluate(() => !document.getElementById('ra-panel').hidden); if (!v) sonuc.hata.push(`${ad} / #asistan doğrudan açmadı`);
  await p.click('#ra-panel .ra-cip:has-text("Kanıtınız var mı?")'); await p.waitForTimeout(150); await p.screenshot({ path: join(CIKTI, `${ad}-7-vaka-kanit.png`) });
  const u2 = await p.evaluate(USTU); if (u2.ortu || u2.bin) sonuc.hata.push(`${ad} / vaka pencere örtülü ${u2.ortu} · bağ binmesi ${u2.bin}`);
  await p.click('#ra-panel .ra-cip:has-text("Ne zaman görüşebiliriz?")').catch(() => {}); await p.fill('#ra-girdi', 'insanla konuşmak istiyorum'); await p.press('#ra-girdi', 'Enter'); await p.waitForTimeout(150);
  const u3 = await p.evaluate(USTU); if (u3.bin) sonuc.hata.push(`${ad} / vaka insan bağları binmesi ${u3.bin}`); await p.screenshot({ path: join(CIKTI, `${ad}-8-vaka-insan.png`) });
  const renk2 = await p.evaluate(OLC, IZIN); if (Object.keys(renk2.dis).length || renk2.siyah) sonuc.hata.push(`${ad} / vaka sayfası izin dışı renk ${JSON.stringify(renk2.dis)}`);
  // 3 · kapsam dışı: /app'te açılmaz
  await p.goto(U + '/app'); await p.waitForTimeout(500); const app = await p.evaluate(() => !!document.getElementById('ra-panel')); if (app) sonuc.hata.push(`${ad} / /app'te açıldı`);
  sonuc.ekran.push({ ad, once, sonra, ac, cevap: [r1, r2, r3, r4].map(x => x.giris), yer, kontrast: renk.kontrast, kontrastOrnek: renk.kontrastOrnek, hakkimizda: h1 });
  await c.close(); }

// 4 · bağlantılar: bilgi tabanındaki her iç bağ HTTP 200, gerçek sayfa (başlığı /app kopyası değil), çapa sayfada
const js = readFileSync(join(K, 'prototip/asistan.js'), 'utf8'); const B = JSON.parse(js.slice(js.indexOf('/*BILGI*/') + 9, js.indexOf('/*BILGI-SON*/')));
const yollar = [...new Set([...B.girisler.flatMap(g => [...(g.baglar || []), ...(g.secenek ? Object.values(g.secenek).flat() : g.parcalar).map(x => x.kaynak).filter(k => k && k.yol)]), ...B.insan.baglar].map(x => x.yol).filter(y => y.startsWith('/')))];
const appBayt = readFileSync(join(K, 'app/index.html'), 'utf8'); sonuc.baglar = [];
for (const y of yollar) { const [yy, h] = y.split('#'); const r = await fetch(U + (yy || '/')); const t = await r.text(); const baslik = (t.match(/<title>([^<]*)/) || [])[1] || '';
  const ok = r.status === 200 && t !== appBayt && !!baslik && (!h || t.includes(`id="${h}"`)); sonuc.baglar.push({ yol: y, durum: r.status, baslik: baslik.slice(0, 60), ok }); if (!ok) sonuc.hata.push(`bağ ${y} ${r.status}`); }
await b.close(); srv.close();
sonuc.hata.push(...sonuc.konsol.map(x => 'konsol ' + x));
writeFileSync(join(CIKTI, `olcum${GORUSMEDE ? '-gorusmede' : ''}.json`), JSON.stringify(sonuc, null, 1));
for (const e of sonuc.ekran) console.log(`${e.ad}: düğme ${e.once.sayi} · 0,9sn ${e.once.gorunur ? 'görünür' : 'gizli'} → 7,1sn ${e.sonra.gorunur ? 'görünür' : 'gizli'} (${e.sonra.w}×${e.sonra.h}, sağ ${e.sonra.sag} alt ${e.sonra.alt}) · cevap ${e.cevap.join(',')} · pencere ${JSON.stringify(e.yer)} · en düşük kontrast ${e.kontrast} ${e.kontrastOrnek}`);
console.log(`bağ ${sonuc.baglar.filter(x => x.ok).length}/${sonuc.baglar.length} · ağ isteği (etkileşim) ${sonuc.ag} · konsol hatası ${sonuc.konsol.length} · hata ${sonuc.hata.length}`);
sonuc.hata.forEach(h => console.log('✗', h)); console.log('kanıt:', CIKTI);
process.exit(sonuc.hata.length ? 1 : 0);

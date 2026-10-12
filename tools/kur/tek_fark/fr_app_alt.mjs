// /app alt sayfaları (/app/moduller · /app/hesaplar · e-app 2 Eki) tam renk kapısı + ekran/taşma/hata/bağ ölçümü.
//   İzin kümesi ve ölçüm mantığı fr.mjs'in AYNISI (fr.mjs değiştirilmez; buraya kopyalandı): Recla Beyni @eeab1bc3 beyin/index.html hex'leri ∪
//   Claude iPhone (tools/kur/pb2_katman.src.css hex'leri + #F3F3F0 · #111111 · #6E6D68); <mask>/<clipPath>/<defs>/<symbol> içi sayılmaz.
//   Ölçülen: zemin · doğrudan metni olan öğenin yazısı · kenar · gölge · svg dolgu (boyalı) ve çizgi; rgba saydamı kaynak rengin saydamı sayılır.
//   Siyah #000000 svg dolgusu ayrıca sayılır.
// Ekranlar (375/1280 × açık/koyu): /app/moduller #/ #/crm #/randevu #/takvim #/eposta #/odeme #/crm/ornek-aday-1 + randevu penceresi + 375 menü;
//   /app/hesaplar giriş + dört hesapla tıklayarak giriş sonrası ana ekran + yönetici alt ekranları + sahip alt ekranları + onay penceresi + 375 menü.
// Ek ölçüm (yalnız normal koşu): yatay taşma (scrollWidth > innerWidth) · pageerror · konsol hatası · ekran görüntüleri · iç bağ taraması (HTTP durum)
//   → /Users/thereader/Documents/$/Robotlar/site/cikti/20261002-e-app/ekran/ (+ olcum.json).
// Kırmızı örnek: node fr_app_alt.mjs --kirmizi-siyah → kaynağın YAMASIZ hâli TEK_EK ile aynı adreslere konur; görünen siyah (0,0,0) > 0 bulunmalı.
//   node tools/kur/tek_fark/fr_app_alt.mjs
import { chromium, sunucu, K } from './srv.mjs';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import http from 'node:http';
import { join } from 'node:path';

const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
let rb; try { rb = execSync(`git -C "${K}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { rb = execSync('git -C "/Users/thereader/Documents/$/Recla-wt/tek-prototip" show eeab1bc3:beyin/index.html', { maxBuffer: 1 << 26 }).toString(); }
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
rb = gorunur(rb);
const ci = gorunur(readFileSync(K + '/tools/kur/pb2_katman.src.css', 'utf8'));
const IZIN = new Set([...hexler(rb), ...hexler(ci), 'F3F3F0', '111111', '6E6D68'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')));

const KIRMIZI = process.argv.includes('--kirmizi-siyah');
const CIKTI = '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-e-app';
const EKRAN = CIKTI + '/ekran';
if (KIRMIZI) { // yamasız kaynakları aynı adreslere koy (kaynak değişmez; kopya kanıt klasöründe)
  const ag = CIKTI + '/kirmizi-agac';
  for (const [kay, hed] of [['/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-app-moduller/site/index.html', 'app/moduller/index.html'],
    ['/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-app-kiraci-roller/prototip/index.html', 'app/hesaplar/index.html'],
    ...[['app/index.html', 'app/mentor/index.html'], ['ortak.css', 'ortak.css'], ['ortak.js', 'ortak.js'], ['veri/mentor.json', 'veri/mentor.json']]
      .map(([a, h]) => ['/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-mentor-prototip/site/' + a, h])]) {
    mkdirSync(join(ag, hed, '..'), { recursive: true }); copyFileSync(kay, join(ag, hed)); }
  process.env.TEK_EK = ag; // srv.mjs TEK_EK klasör dizinini (index.html) örtmez → kırmızı koşuda adres /index.html ile açılır
} else mkdirSync(EKRAN, { recursive: true });

// fr.mjs OLC (birebir)
const OLC = IZIN_L => { const IZ = new Set(IZIN_L), dis = {}, siyah = [];
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const ad = e => e.tagName.toLowerCase() + (e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0].slice(0, 20) : '');
  const yaz = (rgb, e, ne) => { if (IZ.has(rgb)) return; (dis[rgb] ||= { say: 0, ornek: new Set() }).say++; if (dis[rgb].ornek.size < 3) dis[rgb].ornek.add(ad(e) + ' ' + ne); };
  for (const e of document.querySelectorAll('body *')) {
    if (!gor(e)) continue; const cs = getComputedStyle(e), svgSekil = e instanceof SVGGeometryElement || e.tagName.toLowerCase() === 'text';
    if (!(e instanceof SVGElement)) { for (const x of rgbs(cs.backgroundColor)) yaz(x, e, 'zemin');
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const x of rgbs(cs.color)) yaz(x, e, 'yazı');
      for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none') for (const x of rgbs(cs['border' + k + 'Color'])) yaz(x, e, 'kenar');
      if (cs.boxShadow !== 'none') for (const x of rgbs(cs.boxShadow)) yaz(x, e, 'gölge'); }
    if (svgSekil) { let alan = 0; try { const b = e.getBBox(); alan = b.width * b.height; } catch {}
      if (cs.fill !== 'none' && +cs.fillOpacity > 0 && alan > 0) for (const x of rgbs(cs.fill)) { if (x === '0,0,0') siyah.push(ad(e)); yaz(x, e, 'dolgu'); }
      if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && +cs.strokeOpacity > 0) for (const x of rgbs(cs.stroke)) yaz(x, e, 'çizgi'); } }
  return { dis: Object.fromEntries(Object.entries(dis).map(([k, v]) => [k, { say: v.say, ornek: [...v.ornek] }])), siyah: siyah.length, siyahOrnek: [...new Set(siyah)].slice(0, 4) }; };

// Ekran adımları: her biri { ad, yol, w (yalnız bu genişlikte, ops.), adim: async p => {} }
const tikla = sec => async p => { await p.locator(sec).first().click(); await p.waitForTimeout(350); };
const hash = h => async p => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(300); };
const gir = i => tikla(`.giris .liste .satir >> nth=${i}`);
const zincir = (...f) => async p => { for (const x of f) await x(p); };
const EKRANLAR = [
  ...['', '#/', '#/crm', '#/randevu', '#/takvim', '#/eposta', '#/odeme', '#/crm/ornek-aday-1'].map(h => ({ ad: 'moduller-' + (h.replace(/^#\/?/, '').replace(/\//g, '-') || (h ? 'genel' : 'kok')), yol: '/app/moduller' + h })),
  { ad: 'moduller-randevu-pencere', yol: '/app/moduller#/randevu', adim: tikla('#randevuListe .satir') },
  { ad: 'moduller-zil', yol: '/app/moduller#/', adim: tikla('#zil') },
  { ad: 'moduller-menu', yol: '/app/moduller#/', w: 375, adim: tikla('#menuDugme') },
  { ad: 'hesaplar-giris', yol: '/app/hesaplar' },
  { ad: 'hesaplar-yonetici', yol: '/app/hesaplar', adim: gir(0) },
  { ad: 'hesaplar-sahip', yol: '/app/hesaplar', adim: gir(1) },
  { ad: 'hesaplar-yeni', yol: '/app/hesaplar', adim: gir(2) },
  { ad: 'hesaplar-askida', yol: '/app/hesaplar', adim: gir(3) },
  ...['isletmeler', 'isletmeler/ch', 'kullanicilar', 'raporlar', 'ayarlar'].map(x => ({ ad: 'hesaplar-yonetici-' + x.replace('/', '-'), yol: '/app/hesaplar', adim: zincir(gir(0), hash('#/app/yonetici/' + x)) })),
  { ad: 'hesaplar-yonetici-aktif', yol: '/app/hesaplar', adim: zincir(gir(0), hash('#/app/aktif')) },
  ...['aktif', 'onay', 'hesap', 'is/ch-101', 'is/pcs-901'].map(x => ({ ad: 'hesaplar-sahip-' + x.replace('/', '-'), yol: '/app/hesaplar', adim: zincir(gir(1), hash('#/app/' + x)) })),
  { ad: 'hesaplar-sahip-onay-pencere', yol: '/app/hesaplar', adim: zincir(gir(1), hash('#/app/onay'), tikla('main .liste .satir')) },
  { ad: 'hesaplar-sahip-yetkisiz', yol: '/app/hesaplar', adim: zincir(gir(1), hash('#/app/yonetici/isletmeler')) },
  { ad: 'hesaplar-sahip-menu', yol: '/app/hesaplar', w: 375, adim: zincir(gir(1), tikla('.menu-dugme')) },
  { ad: 'hesaplar-yonetici-menu', yol: '/app/hesaplar', w: 375, adim: zincir(gir(0), tikla('.menu-dugme')) },
  // /app/mentor (Ö7): adım listesi · doğrudan adım · Çalıştır penceresi · İşler'e (adım 3, onay istemez) · Onay'a (adım 4, onay ister) · Kaynak İzi çipi · 375 menü
  { ad: 'mentor-liste', yol: '/app/mentor' },
  ...[1, 3, 4].map(n => ({ ad: 'mentor-adim-' + n, yol: '/app/mentor#/adim/' + n })),
  { ad: 'mentor-pencere', yol: '/app/mentor#/adim/4', adim: tikla('#calistir') },
  { ad: 'mentor-isler', yol: '/app/mentor#/adim/3', adim: zincir(tikla('#calistir'), tikla('#pGonder')) },
  { ad: 'mentor-onay', yol: '/app/mentor#/adim/4', adim: zincir(tikla('#calistir'), tikla('#pGonder')) },
  { ad: 'mentor-cip', yol: '/app/mentor#/adim/3', adim: tikla('.izler .cip') },
  { ad: 'mentor-menu', yol: '/app/mentor', w: 375, adim: tikla('#menuDugme') },
];
// ekran görüntüsü alınacak (ad, genişlik, tema) — açık temada hepsi, koyuda seçki
// görünen metin kapısı (şef ek kurallar 1·2·5): title + innerText + title/aria-label/placeholder öznitelikleri
const YASAK = { 'müşteri': /m[üu]şteri/gi, 'bakım': /bak[ıi]m/gi, 'ders': /ders/gi, 'iç unvan': /lider robot|recla move|orkestra şefi|savaş lordu|first systemized/gi };
const KOYU_RESIM = new Set(['moduller-genel', 'moduller-crm', 'hesaplar-giris', 'hesaplar-sahip', 'hesaplar-yonetici', 'mentor-liste', 'mentor-adim-3', 'mentor-pencere']);

const { srv, U } = await sunucu(); const b = await chromium.launch();
const top = {}, ekranlar = [], baglar = new Map(); let siyah = 0, yuk = 0; const siyahOrnek = new Set(), resimler = [];
for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema }); const p = await c.newPage();
  let hatalar = [];
  p.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') hatalar.push('console: ' + m.text()); });
  for (const E of EKRANLAR) { if (E.w && E.w !== w) continue; hatalar = [];
    await p.goto('about:blank'); await p.goto(U + (KIRMIZI ? E.yol.replace(/^(\/app\/(?:moduller|hesaplar|mentor))/, '$1/index.html') : E.yol)); await p.waitForTimeout(900); if (E.adim) await E.adim(p); yuk++;
    const r = await p.evaluate(OLC, [...IZIN]); siyah += r.siyah; r.siyahOrnek.forEach(x => siyahOrnek.add(x));
    for (const [k, v] of Object.entries(r.dis)) { (top[k] ||= { say: 0, ornek: new Set(), yer: new Set() }); top[k].say += v.say; v.ornek.forEach(x => top[k].ornek.size < 4 && top[k].ornek.add(x)); top[k].yer.size < 6 && top[k].yer.add(`${w}${tema === 'dark' ? 'k' : 'a'} ${E.ad}`); }
    if (KIRMIZI) continue;
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, url: location.pathname + location.hash, baslik: document.title,
      metin: document.title + '\n' + document.body.innerText + '\n' + [...document.querySelectorAll('[title],[aria-label],[placeholder]')].map(e => [e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('placeholder')].filter(Boolean).join(' ')).join('\n'),
      bag: [...document.querySelectorAll('a[href]')].map(a => ({ href: a.getAttribute('href'), tam: a.href, metin: a.textContent.trim().slice(0, 40), serit: !!a.closest('#rc-serit,#rc-harita,#rc-gorunum,#rc-kopya') })) }));
    for (const x of m.bag) { const u = new URL(x.tam); if (u.origin !== new URL(U).origin) { baglar.set('DIŞ ' + x.tam, { yol: x.tam, dis: true, sayfa: E.yol, metin: x.metin }); continue; }
      const k = u.pathname; if (!baglar.has(k)) baglar.set(k, { yol: k, ornekHref: x.href, sayfa: E.yol, metin: x.metin, serit: x.serit }); }
    const yasak = Object.fromEntries(Object.entries(YASAK).map(([k, re]) => [k, (m.metin.match(re) || []).length]).filter(x => x[1]));
    ekranlar.push({ ad: E.ad, w, tema, url: m.url, baslik: m.baslik, scrollWidth: m.sw, innerWidth: m.iw, tasma: m.sw > m.iw, hatalar: [...hatalar], yasak });
    if (tema === 'light' || KOYU_RESIM.has(E.ad)) { const f = `${E.ad}-${w}${tema === 'dark' ? '-koyu' : ''}.png`; await p.screenshot({ path: EKRAN + '/' + f, fullPage: !/pencere|menu|zil|cip/.test(E.ad) }); resimler.push(f); }
  }
  await c.close(); }
// /app/mentor akışı: #/adim/N (1..12) doğrudan açılınca N. adım + dört kutu + Çalıştır; hash yokken 12 adımlık liste; sonuç listesi doğru yere
const mentorAkis = { adim: [], liste: null, isler: null, onay: null };
if (!KIRMIZI) { const c = await b.newContext({ viewport: { width: 375, height: 812 } }); const p = await c.newPage();
  for (let n = 1; n <= 12; n++) { await p.goto('about:blank'); await p.goto(U + '/app/mentor#/adim/' + n); await p.waitForTimeout(500);
    const x = await p.evaluate(() => ({ h1: (document.querySelector('main h1') || {}).textContent || '', kutu: [...document.querySelectorAll('.kutu h4')].map(t => t.textContent), calistir: !!document.querySelector('#calistir') }));
    mentorAkis.adim.push({ n, ...x, tamam: x.h1.startsWith(n + '. ') && x.kutu.join('|') === 'Ne|Neden|Nasıl|Kaçınılacak hata' && x.calistir }); }
  await p.goto('about:blank'); await p.goto(U + '/app/mentor'); await p.waitForTimeout(500); mentorAkis.liste = await p.evaluate(() => document.querySelectorAll('a.mkart').length);
  for (const [n, tur] of [[3, 'isler'], [4, 'onay']]) { await p.goto('about:blank'); await p.goto(U + '/app/mentor#/adim/' + n); await p.waitForTimeout(500);
    await p.click('#calistir'); await p.click('#pGonder'); await p.waitForTimeout(400);
    mentorAkis[tur] = await p.evaluate(() => ({ hash: location.hash, kayit: [...document.querySelectorAll('ul.liste li')].map(l => l.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)) })); }
  await c.close(); }
await b.close();
const hex = k => '#' + k.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
for (const [k, v] of Object.entries(top).sort((x, y) => y[1].say - x[1].say)) console.log('✗', hex(k), v.say, [...v.ornek].join(' | '), '·', [...v.yer].join(' '));
console.log(`siyah svg dolgu (boyalı) ${siyah}${siyah ? ': ' + [...siyahOrnek].slice(0, 6).join(' | ') : ''}`);
const kalan = Object.keys(top).length; console.log(`yükleme ${yuk} · izin dışı renk ${kalan} tür · kayıt ${Object.values(top).reduce((a, x) => a + x.say, 0)}`);
if (KIRMIZI) { srv.close(); const n = top['0,0,0'] ? top['0,0,0'].say : 0; console.log(`kırmızı örnek (yamasız kaynak): görünen siyah ${n} kayıt · ${top['0,0,0'] ? [...top['0,0,0'].ornek].join(' | ') + ' · ' + [...top['0,0,0'].yer].join(' ') : ''}`); process.exit(n > 0 ? 0 : 1); }

// bağ taraması: her iç yol yerel sunucuda GET → durum
const durum = y => new Promise(r => http.get(U + y, s => { s.resume(); r(s.statusCode); }).on('error', () => r(0)));
const bagSonuc = [];
for (const v of baglar.values()) bagSonuc.push({ ...v, durum: v.dis ? 'DIŞ' : await durum(v.yol) });
srv.close();
const kendi = bagSonuc.filter(x => !x.serit), bekl404 = new Set(['/app/runkeyboard', '/mentor']);
const kotuBag = kendi.filter(x => x.dis || (x.durum !== 200 && !bekl404.has(x.yol)));
const tasma = ekranlar.filter(x => x.tasma), hata = ekranlar.filter(x => x.hatalar.length), yasakli = ekranlar.filter(x => Object.keys(x.yasak).length);
const ozet = { tarih: new Date().toISOString(), yukleme: yuk, izinDisiRenkTur: kalan, izinDisi: Object.fromEntries(Object.entries(top).map(([k, v]) => [hex(k), { say: v.say, ornek: [...v.ornek], yer: [...v.yer] }])),
  siyahSvgDolgu: siyah, ekranSayisi: ekranlar.length, yasakKelimeEkran: yasakli.length, yasakKelime: yasakli.map(x => ({ ad: x.ad, w: x.w, yasak: x.yasak })), yatayTasma: tasma.length, hataliEkran: hata.length, hatalar: hata.map(x => ({ ad: x.ad, w: x.w, tema: x.tema, hatalar: x.hatalar })),
  bag: { sayfaninKendi: kendi.length, kotu: kotuBag.length, runkeyboard: kendi.filter(x => x.yol === '/app/runkeyboard').map(x => x.durum), mentor: kendi.filter(x => x.yol === '/mentor').map(x => x.durum), liste: kendi, seritBaglari: bagSonuc.filter(x => x.serit).length },
  mentorAkis, resimler, ekranlar };
writeFileSync(EKRAN + '/olcum.json', JSON.stringify(ozet, null, 1));
console.log(`ekran ${ekranlar.length} · yatay taşma ${tasma.length}${tasma.length ? ': ' + tasma.map(x => x.ad + '@' + x.w).join(' ') : ''} · hatalı ekran ${hata.length}${hata.length ? ': ' + JSON.stringify(hata.slice(0, 3).map(x => [x.ad, x.w, x.hatalar[0]])) : ''}`);
console.log(`görünen metin: yasak kelime (müşteri · bakım · ders · iç unvan) geçen ekran ${yasakli.length}${yasakli.length ? ': ' + JSON.stringify(yasakli.slice(0, 4).map(x => [x.ad, x.w, x.yasak])) : ''}`);
console.log(`bağ: sayfanın kendi iç yolu ${kendi.length} · 200 ${kendi.filter(x => x.durum === 200).length} · /app/runkeyboard ${JSON.stringify(ozet.bag.runkeyboard)} · kötü ${kotuBag.length}${kotuBag.length ? ': ' + kotuBag.map(x => x.yol + '=' + x.durum).join(' ') : ''}`);
for (const x of kendi) console.log('  ', x.durum, x.yol, '←', x.metin);
const mentorKotu = mentorAkis.adim.filter(x => !x.tamam).length + (mentorAkis.liste === 12 ? 0 : 1) + (mentorAkis.isler && mentorAkis.isler.hash === '#/isler' && mentorAkis.isler.kayit.length === 1 ? 0 : 1) + (mentorAkis.onay && mentorAkis.onay.hash === '#/onay' && mentorAkis.onay.kayit.length === 1 ? 0 : 1);
console.log(`mentor akışı: doğrudan adım ${mentorAkis.adim.filter(x => x.tamam).length}/12 · liste ${mentorAkis.liste} adım · adım 3 → ${mentorAkis.isler && mentorAkis.isler.hash} ${JSON.stringify(mentorAkis.isler && mentorAkis.isler.kayit)} · adım 4 → ${mentorAkis.onay && mentorAkis.onay.hash} ${JSON.stringify(mentorAkis.onay && mentorAkis.onay.kayit)} · kötü ${mentorKotu}`);
console.log(`resim ${resimler.length} → ${EKRAN}`);
process.exit(kalan || siyah || tasma.length || hata.length || kotuBag.length || yasakli.length || mentorKotu ? 1 : 0);

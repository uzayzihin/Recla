// /app/runkeyboard tarayıcı ölçümü (E dalgası e-runkeyboard · 2 Eki) · Playwright Chromium · yerel `python3 -m http.server` (bu ağaç).
// Canlı kipi: http://localhost:<port> (127.0.0.1 değil → durum kartı istek atmaz, canlıdaki gibi). Mac kipi: http://127.0.0.1:<port>,
//   durum.json Ö5 toplayıcısının (Robotlar/site/cikti/20261002-runkeyboard-kopru/durum.py) gerçek çıktısıyla yanıtlanır.
// Ölçülen: 375/1280 × açık/koyu · konsol hatası · dış istek · durum.json isteği · yatay taşma · yasak söz · 32 px altı dokunma hedefi ·
//   hücre/soru/Kaynak İzi satırı · görünen iç bilgi (yol, defter, cihaz ibaresi, commit kısaltması, kişisel bilgi; onarım 1) · renk kapısı (tools/kur/tek_fark/fr.mjs ile aynı izin kümesi ve aynı ölçüm) · iç bağlantılar 200 ve /app kopyası değil ·
//   etkileşim (onay kartı, mühür = Node sha256, Onayla sonrası ağ isteği 0) · kırmızı örnekler (veri 404 · durum 500 · #FF0033 + saf siyah).
// Kullanım: node tools/kur/runkeyboard/sina.mjs [çıktı klasörü]   (varsayılan Robotlar/site/cikti/20261002-e-runkeyboard)
import { createRequire } from 'node:module';
import { spawn, execSync, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const KOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DOLAR = '/Users/thereader/Documents/$';
const CIKTI = process.argv[2] || join(DOLAR, 'Robotlar/site/cikti/20261002-e-runkeyboard');
const EKRAN = join(CIKTI, 'ekran');
mkdirSync(EKRAN, { recursive: true });

// --- renk izin kümesi: fr.mjs ile birebir aynı kural ---
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
const rb = gorunur(execSync(`git -C "${KOK}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString());
const ci = readFileSync(join(KOK, 'tools/kur/pb2_katman.src.css'), 'utf8');
const IZIN = [...new Set([...hexler(rb), ...hexler(ci), 'F3F3F0', '111111', '6E6D68'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')))];
const OLC = IZIN_L => { const IZ = new Set(IZIN_L), dis = {}; let siyah = 0;
  const rgbs = v => [...String(v || '').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].filter(m => m[4] === undefined || +m[4] > 0).map(m => `${m[1]},${m[2]},${m[3]}`);
  const gor = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
  const ad = e => e.tagName.toLowerCase() + (e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0] : '');
  const yaz = (rgb, e, ne) => { if (rgb === '0,0,0') siyah++; if (IZ.has(rgb)) return; (dis[rgb] ||= { say: 0, ornek: [] }).say++; if (dis[rgb].ornek.length < 3) dis[rgb].ornek.push(ad(e) + ' ' + ne); };
  for (const e of document.querySelectorAll('body *')) { if (!gor(e)) continue; const cs = getComputedStyle(e);
    if (!(e instanceof SVGElement)) { for (const x of rgbs(cs.backgroundColor)) yaz(x, e, 'zemin');
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const x of rgbs(cs.color)) yaz(x, e, 'yazı');
      for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none') for (const x of rgbs(cs['border' + k + 'Color'])) yaz(x, e, 'kenar');
      if (cs.boxShadow !== 'none') for (const x of rgbs(cs.boxShadow)) yaz(x, e, 'gölge'); }
    if (e instanceof SVGGeometryElement) { if (cs.fill !== 'none' && +cs.fillOpacity > 0) for (const x of rgbs(cs.fill)) yaz(x, e, 'dolgu'); if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0) for (const x of rgbs(cs.stroke)) yaz(x, e, 'çizgi'); } }
  return { dis, siyah }; };
// Ekranda görünür başka ölçüler (bütün sayfa)
const SAY = () => { const m = document.body.innerText;
  const kucuk = [...document.querySelectorAll('a,button,summary,textarea')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.height < 32 || r.width < 32); }).map(e => e.tagName + ':' + (e.textContent || '').trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
  return { tasma: document.documentElement.scrollWidth > innerWidth, musteri: /müşteri|musteri/i.test(m), uzunTire: m.includes('—'), icUnvan: /Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|(?<!\p{L})şef/iu.test(m), ders: /(?<!\p{L})ders/iu.test(m) ? (m.match(/.{0,30}(?<!\p{L})ders.{0,30}/iu) || [''])[0] : false,
    ff: /#FF0033|#E0002E/i.test(document.documentElement.outerHTML), icBilgi: (m.match(/(Bilinc|Robotlar)\/|eylem-defteri|\.jsonl:\d|Mac'te|LOCAL ·|[0-9a-f]{8}\)|Özyeğin|Tokyo/g) || []).length, hucre: document.querySelectorAll('.hucre').length, soru: document.querySelectorAll('ol.sorular li').length, iz: document.querySelectorAll('ul.iz li').length,
    serit: !!document.querySelector('.serit') && document.querySelector('.serit').getBoundingClientRect().height > 0, cagri: document.querySelectorAll('a[href="/#teshis-formu"]').length,
    zemin: getComputedStyle(document.body).backgroundColor, kucuk, durumAc: document.getElementById('duAc').textContent, olgu: document.getElementById('olgu').textContent }; };

const PORT = 5760 + Math.floor(Math.random() * 30);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', KOK], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
const CANLI = `http://localhost:${PORT}`, MAC = `http://127.0.0.1:${PORT}`;
const sonuc = { saat: new Date().toISOString(), port: PORT, olcum: {}, baglanti: {}, etkilesim: {}, kirmizi: {}, mac: {} };
const b = await chromium.launch();
async function ac(w, tema, taban, hazir) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema }); const p = await c.newPage();
  const kayit = { konsol: [], dis: [], durumIstek: 0, istek: 0 };
  p.on('console', m => { if (m.type() === 'error') kayit.konsol.push(m.text()); }); p.on('pageerror', e => kayit.konsol.push(String(e)));
  p.on('request', q => { kayit.istek++; const u = new URL(q.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) kayit.dis.push(q.url()); if (u.pathname.endsWith('/durum.json')) kayit.durumIstek++; });
  if (hazir) await hazir(p);
  await p.goto(taban + '/app/runkeyboard'); await p.waitForTimeout(700);
  return { c, p, kayit };
}
try {
  // 1 · canlı kipi 375/1280 × açık/koyu
  for (const w of [375, 1280]) for (const tema of ['light', 'dark']) {
    const { c, p, kayit } = await ac(w, tema, CANLI);
    const ad = `runkeyboard-${w}-${tema === 'dark' ? 'koyu' : 'acik'}`;
    await p.screenshot({ path: join(EKRAN, ad + '-ilk-ekran.png') }); await p.screenshot({ path: join(EKRAN, ad + '.png'), fullPage: true });
    const r = await p.evaluate(OLC, IZIN), s = await p.evaluate(SAY);
    sonuc.olcum[ad] = { konsol: kayit.konsol, dis: kayit.dis, durumIstek: kayit.durumIstek, renkDis: Object.fromEntries(Object.entries(r.dis).map(([k, v]) => ['#' + k.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase(), v])), siyah: r.siyah, ...s };
    await c.close();
  }
  // 2 · iç bağlantılar: 200 ve gerçek sayfa (/app kopyası değil, kendisi değil)
  { const { c, p } = await ac(1280, 'light', CANLI);
    const hrefs = [...new Set(await p.$$eval('a[href]', a => a.map(x => x.getAttribute('href'))))];
    const appHtml = readFileSync(join(KOK, 'app/index.html'), 'utf8'), ben = readFileSync(join(KOK, 'app/runkeyboard/index.html'), 'utf8');
    for (const h of hrefs) { const y = h.split('#')[0] || '/'; const q = await fetch(CANLI + y); const t = await q.text();
      sonuc.baglanti[h] = { kod: q.status, gercek: q.status === 200 && (y === '/app' ? t === appHtml : t !== appHtml) && t !== ben, capa: h.includes('#') ? t.includes(`id="${h.split('#')[1]}"`) : null }; }
    const kendi = await fetch(CANLI + '/app/runkeyboard'); const kt = await kendi.text();
    sonuc.baglanti['(bu sayfa) /app/runkeyboard'] = { kod: kendi.status, appKopyasiDegil: kt !== appHtml, kendisi: kt === ben };
    await c.close(); }
  // 3 · etkileşim (375 açık): tür seç → yaz → kart → mühür = sha256 → Onayla sonrası ağ isteği 0
  { const { c, p, kayit } = await ac(375, 'light', CANLI);
    const once = await p.isDisabled('#hazirla');
    await p.click('#turler .tur:has-text("zincir")'); await p.fill('#komut', 'pcssoft önizlemesini yeniden ölç');
    const sonra = await p.isDisabled('#hazirla'); await p.click('#hazirla'); await p.waitForTimeout(300);
    const muhur = await p.textContent('#okMuhur'), beklenen = createHash('sha256').update('zincir\npcssoft önizlemesini yeniden ölç').digest('hex').slice(0, 16);
    await p.locator('#onayKart').scrollIntoViewIfNeeded(); await p.screenshot({ path: join(EKRAN, 'runkeyboard-375-onay-karti.png') });
    const i0 = kayit.istek; await p.click('#onayla'); await p.waitForTimeout(500);
    await p.screenshot({ path: join(EKRAN, 'runkeyboard-375-onay-sonrasi.png') });
    sonuc.etkilesim = { turSecilmedenKapali: once, yazincaAcik: !sonra, muhur, beklenen, esit: muhur === beklenen, onaylaSonrasiIstek: kayit.istek - i0,
      sonuc: await p.textContent('#okSonuc'), siradakiGorunur: await p.isVisible('#okSiradaki'), zSiradaki: await p.textContent('#zSiradaki') };
    await c.close(); }
  // 4 · Mac kipi: durum.json = Ö5 toplayıcısının gerçek çıktısı (salt okur)
  { const durum = execFileSync('python3', [join(DOLAR, 'Robotlar/site/cikti/20261002-runkeyboard-kopru/durum.py')], { maxBuffer: 1 << 24 }).toString();
    const { c, p, kayit } = await ac(1280, 'light', MAC, async p => p.route('**/app/runkeyboard/durum.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: durum })));
    await p.waitForTimeout(400); await p.screenshot({ path: join(EKRAN, 'runkeyboard-1280-mac-durum.png') });
    sonuc.mac = { durumIstek: kayit.durumIstek, kaynakBasligi: await p.$$eval('.du-kaynak h3', h => h.map(x => x.textContent)), ac: await p.textContent('#duAc'), konsol: kayit.konsol, dis: kayit.dis };
    await c.close(); }
  // 5 · kırmızı örnekler
  { const { c, p } = await ac(375, 'light', CANLI, async p => p.route('**/app/runkeyboard/veri.json', r => r.fulfill({ status: 404, body: '' })));
    sonuc.kirmizi.veri404 = { olgu: await p.textContent('#olgu'), hucre: await p.$$eval('.hucre', x => x.length), ozet: await p.textContent('#ozet') }; await c.close(); }
  { const { c, p } = await ac(375, 'light', MAC, async p => p.route('**/app/runkeyboard/durum.json', r => r.fulfill({ status: 500, body: '' })));
    await p.waitForTimeout(300); sonuc.kirmizi.durum500 = { ac: await p.textContent('#duAc'), pil: await p.textContent('#kopruYazi') };
    await p.screenshot({ path: join(EKRAN, 'runkeyboard-375-kirmizi-durum500.png') }); await c.close(); }
  { const { c, p } = await ac(375, 'light', CANLI);
    await p.evaluate(() => { const d = document.createElement('div'); d.textContent = 'kırmızı örnek müşteri —'; d.style.cssText = 'color:#FF0033;width:2000px;box-shadow:0 2px 4px rgba(0,0,0,.3)'; document.querySelector('main').prepend(d); });
    const r = await p.evaluate(OLC, IZIN), s = await p.evaluate(SAY);
    sonuc.kirmizi.enjeksiyon = { ff0033: !!r.dis['255,0,51'], siyah: r.siyah, tasma: s.tasma, musteri: s.musteri, uzunTire: s.uzunTire }; await c.close(); }
} finally { await b.close(); srv.kill(); }

// özet
const O = Object.values(sonuc.olcum);
sonuc.ozet = {
  konsolHatasi: O.reduce((a, x) => a + x.konsol.length, 0), disIstek: O.reduce((a, x) => a + x.dis.length, 0), canliDurumIstegi: O.reduce((a, x) => a + x.durumIstek, 0),
  izinDisiRenk: O.reduce((a, x) => a + Object.keys(x.renkDis).length, 0), gorunenSiyah: O.reduce((a, x) => a + x.siyah, 0), tasma: O.filter(x => x.tasma).length,
  yasakSoz: O.filter(x => x.musteri || x.uzunTire || x.icUnvan || x.ders || x.ff).length, icBilgi: O.reduce((a, x) => a + x.icBilgi, 0), kucukHedef: O.reduce((a, x) => a + x.kucuk.length, 0),
  sayilar: O.map(x => `${x.hucre}/${x.soru}/${x.iz}`), serit: O.every(x => x.serit), cagri: O.map(x => x.cagri),
  baglanti: Object.entries(sonuc.baglanti).map(([h, v]) => `${h} ${v.kod}${v.gercek === false ? ' SAHTE' : ''}${v.capa === false ? ' ÇAPA YOK' : ''}`),
  cikmaz: Object.values(sonuc.baglanti).filter(v => v.kod !== 200 || v.gercek === false || v.capa === false).length,
  kirmiziYakalandi: sonuc.kirmizi.enjeksiyon.ff0033 && sonuc.kirmizi.enjeksiyon.siyah > 0 && sonuc.kirmizi.enjeksiyon.tasma && sonuc.kirmizi.enjeksiyon.musteri && sonuc.kirmizi.enjeksiyon.uzunTire
    && sonuc.kirmizi.veri404.hucre === 0 && /okunamadı/.test(sonuc.kirmizi.veri404.olgu) && /sunucu 500/.test(sonuc.kirmizi.durum500.ac),
};
writeFileSync(join(CIKTI, 'sina.json'), JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc.ozet, null, 1));
console.log('etkileşim', JSON.stringify(sonuc.etkilesim));
console.log('mac', JSON.stringify(sonuc.mac.kaynakBasligi), sonuc.mac.durumIstek);

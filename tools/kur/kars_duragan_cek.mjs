// /karsilastirma DURAĞAN çekim (E dalgası · e-karsilastirma · 2 Eki) · YALNIZ PROTOTİP
// Ne: recla.app ana sayfa ve /app ilk ekranı · 375 ve 1280 · açık tema · MEVCUT (canlı recla.app, yalnız GET) + GÜNCEL (tek prototip, bu ağaç,
//   yerel sunucu) + fiyat kartının iki yolu + üç zincir sitesinin PPB ↔ marka ilk ekranı. EN ESKİ görseller zaten var (eski çekim, arşiv ağaçları;
//   değişmez) ve yeniden çekilmez. Her çekimde ekranın renkleri ölçülür (zemin · yazı · vurgu · ilk ekrandaki ana düğme).
// Çıktı: karsilastirma/gorsel/d-<ad>.webp · tools/kur/kars-duragan.json (görsel listesi + renk + çekim günü). Sürüm kimliği sayfaya YAZILMAZ (gizlilik).
//   node tools/kur/kars_duragan_cek.mjs [--yalniz guncel|mevcut|ek|fiyat]   (fiyat: yalnız fiyat kartının iki yolu · B56 onarımı 2 Eki)
import { chromium, sunucu, K } from './tek_fark/srv.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const CANLI = 'https://recla.app';
const GORSEL = join(K, 'karsilastirma/gorsel');
const JSON_YOL = join(K, 'tools/kur/kars-duragan.json');
const yalniz = process.argv.includes('--yalniz') ? process.argv[process.argv.indexOf('--yalniz') + 1] : '';
const ESKI = { site: 'site-ana-ilk-eski', app: 'app-giris-eski' };   // eski çekimin dosyaları (375/1280 · açık)
// Prototip şeridi ve seçiciler yayında 0 (birleştirici B38): çekimde de görünmez; "canlıya almışız gibi".
const PROTO_GIZLE = '#rc-serit,#rc-harita,#rc-gorunum,#rc-serit-yer{display:none!important}';
// Canlıda Vercel'in dış adrese yönlendirdiği veri (ör. /robots/hareket.json → herkese açık okuma ucu): yerel sunucu bunu bilmez,
//   'kayıt okunamadı (404)' gösterirdi (birleştirici B7). Çekimde aynı yönlendirme yapılır (yalnız GET), sayfa dağıtıldığı gibi görünür.
const DIS = JSON.parse(readFileSync(join(K, 'vercel.json'), 'utf8')).rewrites
  .filter(r => /^https:\/\//.test(r.destination) && !/[:(*]/.test(r.source)).map(r => [r.source, r.destination]);
// Yayında 0 olacak iç yol (birleştirici B32: /app'teki ders klasörü yolu) görselde de görünmez: metin düğümünde ████ (kaynağa dokunulmaz).
//   Yol iki metin düğümüne bölünmüşse ("Masters/" + "strategic-marketing") sonraki düğümün baştaki yol parçası da kapanır.
const IC_YOL = () => { const R = /(?:Masters|Bilinc|Robotlar)\/[^\s·,)]*/g; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const d = []; let n; while ((n = w.nextNode())) d.push(n); let say = 0;
  d.forEach((n, i) => { const v = n.nodeValue; if (!R.test(v)) return; R.lastIndex = 0; n.nodeValue = v.replace(R, '████'); say++;
    if (/\/[^\s·,)]*$/.test(v.trimEnd()) && /(?:Masters|Bilinc|Robotlar)\/[^\s·,)]*$/.test(v) && d[i + 1]) d[i + 1].nodeValue = d[i + 1].nodeValue.replace(/^[\w.\/-]+/, ''); });
  return say; };
const EKRAN = { 375: { width: 375, height: 812, deviceScaleFactor: 2 }, 1280: { width: 1280, height: 800, deviceScaleFactor: 1 } };

const OLC = () => {
  const cs = getComputedStyle(document.documentElement), b = getComputedStyle(document.body);
  const hex = v => { const m = String(v).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); if (!m || (m[4] !== undefined && +m[4] === 0)) return null;
    return '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const degisken = k => (cs.getPropertyValue(k) || '').trim().toUpperCase() || null;
  // Ana düğme: ilk ekranda (kaydırmasız) zemini sayfa zemininden farklı, yazılı, alanı en büyük a/button.
  let cta = null, enAlan = 0; const sayfaZ = hex(b.backgroundColor) || hex(cs.backgroundColor);
  for (const e of document.querySelectorAll('a, button')) {
    const r = e.getBoundingClientRect(); if (r.width < 60 || r.height < 30 || r.top < 0 || r.bottom > innerHeight) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue;
    const z = hex(s.backgroundColor); if (!z) continue;
    const t = (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
    if (!t) continue;
    if (z === sayfaZ || r.width * r.height <= enAlan) continue;
    enAlan = r.width * r.height; cta = { zemin: z, yazi: hex(s.color), metin: t.slice(0, 60) };
  }
  return { zemin: hex(b.backgroundColor) || hex(cs.backgroundColor), yazi: hex(b.color), vurgu: degisken('--vurgu'), cta };
};

const { srv, U } = await sunucu();
const b = await chromium.launch();
const kayit = existsSync(JSON_YOL) ? JSON.parse(readFileSync(JSON_YOL, 'utf8')) : { gorsel: [], renk: [] };
const yeni = { gorsel: [], renk: [] };
const jpgler = [];

async function cek(ad, url, w, { proto = false, hazirla = null, oge = null, yuzey, surum } = {}) {
  const c = await b.newContext({ viewport: { width: EKRAN[w].width, height: EKRAN[w].height }, deviceScaleFactor: EKRAN[w].deviceScaleFactor, colorScheme: 'light' });
  const p = await c.newPage();
  if (proto) for (const [kaynak, hedef] of DIS) await p.route(u => new URL(u).pathname === kaynak, async rt => {
    if (rt.request().method() !== 'GET') return rt.abort();
    try { rt.fulfill({ response: await rt.fetch({ url: hedef }) }); } catch { rt.abort(); } });
  const kayitAd = `d-${ad}-${w}`;
  try {
    const r = await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    if (proto) await p.addStyleTag({ content: PROTO_GIZLE });
    if (hazirla) await p.evaluate(hazirla);
    await p.waitForTimeout(2500);
    const maske = await p.evaluate(IC_YOL);
    const jpg = join(GORSEL, kayitAd + '.jpg');
    if (oge) await p.locator(oge).first().screenshot({ path: jpg, type: 'jpeg', quality: 90 });
    else await p.screenshot({ path: jpg, type: 'jpeg', quality: 90 });
    jpgler.push(jpg);
    yeni.gorsel.push({ anahtar: kayitAd, yuzey, surum, w, http: r ? r.status() : null, maske, dosya: '/karsilastirma/gorsel/' + kayitAd + '.webp' });
    if (!oge) yeni.renk.push({ anahtar: kayitAd, yuzey, surum, w, ...(await p.evaluate(OLC)) });
    console.log('çekildi', kayitAd, r && r.status());
  } catch (e) {
    yeni.gorsel.push({ anahtar: kayitAd, yuzey, surum, w, dosya: null, sebep: 'çekilemedi: ' + String(e.message).split('\n')[0].slice(0, 120) });
    console.log('████', kayitAd, String(e.message).split('\n')[0]);
  }
  await c.close();
}

for (const w of [375, 1280]) {
  if (!yalniz || yalniz === 'mevcut') {
    await cek('site-mevcut', CANLI + '/', w, { yuzey: 'site', surum: 'mevcut' });
    await cek('app-mevcut', CANLI + '/app', w, { yuzey: 'app', surum: 'mevcut' });
  }
  if (!yalniz || yalniz === 'guncel') {
    await cek('site-guncel', U + '/', w, { proto: true, yuzey: 'site', surum: 'guncel' });
    await cek('app-guncel', U + '/app', w, { proto: true, yuzey: 'app', surum: 'guncel' });
  }
}
if (!yalniz || yalniz === 'ek' || yalniz === 'fiyat') {
  // Fiyat: aynı kart, iki yol (varsayılan · ikinci yol); ikinci yol sayfanın kendi gizli bloğu, burada yalnız görüntü için açılır.
  await cek('fiyat-varsayilan', U + '/satin-al', 375, { proto: true, oge: '.sa-kart', yuzey: 'fiyat', surum: 'varsayilan' });
  await cek('fiyat-ikinci', U + '/satin-al', 375, { proto: true, oge: '.sa-kart', yuzey: 'fiyat', surum: 'ikinci',
    hazirla: () => { document.querySelectorAll('[data-fiyat-yolu]').forEach(e => { e.hidden = e.getAttribute('data-fiyat-yolu') !== 'a'; }); } });
  if (yalniz !== 'fiyat') for (const z of ['pcssoft', 'cryptohighway', 'uzayzihin']) {
    await cek(`zincir-${z}-ppb`, `${U}/zincir/${z}`, 375, { proto: true, yuzey: 'zincir-' + z, surum: 'ppb' });
    await cek(`zincir-${z}-marka`, `${U}/zincir/${z}/marka/`, 375, { proto: true, yuzey: 'zincir-' + z, surum: 'marka' });
  }
}
await b.close(); srv.close();

// webp: telefon 2x çekim → 1,5x (563 px) · masaüstü 1x · kalite 64 (önceki çekimle aynı ayar)
const py = spawnSync('python3', ['-c', `
import sys, pathlib
from PIL import Image
for j in map(pathlib.Path, sys.argv[1:]):
    im = Image.open(j).convert('RGB')
    if '-375' in j.name and im.width > 563: im = im.resize((563, round(im.height * 563 / im.width)), Image.LANCZOS)
    im.save(j.with_suffix('.webp'), 'WEBP', quality=64, method=6); j.unlink()
print(len(sys.argv) - 1)`, ...jpgler], { encoding: 'utf8' });
if (py.status) { console.error(py.stderr); process.exit(1); }

const tut = (eski, y, anahtar) => [...eski.filter(x => !y.some(n => n.anahtar === x.anahtar)), ...y];
const gun = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
// --yalniz fiyat: sayfadaki 'çekim <gün>' yalnız site/app görsellerini adlandırır; onlar yeniden çekilmediği için gün korunur
const cikti = { cekim: yalniz === 'fiyat' ? (kayit.cekim || gun) : gun, eski: ESKI, gorsel: tut(kayit.gorsel || [], yeni.gorsel), renk: tut(kayit.renk || [], yeni.renk) };
writeFileSync(JSON_YOL, JSON.stringify(cikti, null, 1) + '\n');
console.log('görsel', yeni.gorsel.filter(g => g.dosya).length, '· ████', yeni.gorsel.filter(g => !g.dosya).length, '· webp', py.stdout.trim(), '· renk', yeni.renk.length);

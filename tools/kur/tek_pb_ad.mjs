// S4-1 (liste35 · SONUC S4 · dogrula:dil-her-yer:3[13] · dogrula:app-kullanici:3[2] · yasak 4 · kural 7)
// /pb karşılaştırma kopyasında görünür metinde "Sohbetler" · "Son Sohbet" · "Şu an çalışılanlar" · "Çıktılar" 0, yerinde "Aktif İşler".
// YALNIZ PROTOTİP · ölçüm (yazma 0).
// Ölçüt (liste35 S4-1): P/pb 375 ve 1280 × açık/koyu. Görünür metinde (harf duyarsız) dört ad 0; yerinde "Aktif İşler" yazar.
//   Kod tanımlayıcısı (useSohbetler) ve adres (#a-sohbetler) görünür metin değil, sayılmaz.
// Durumlar (her görünümde, her biri temiz yüklemede): ilk açılış + Gezin haritasının /pb ekranlarının hepsi (/prototip/serit.js harita.pb) ·
//   Ara ekranında dört sorgu (sonuç grupları ve ekran kısayolları görünür: "sabah" · "aktif" · "sohbet" · "iş") · şeridin Gezin haritası.
// Metin: document.body.innerText (display:none ve visibility:hidden dışı; ekran dışı ve kapalı çekmece DAHİL → geniş sayım) + ek olarak
//   aria-label · title · placeholder · alt öznitelikleri (ekran okuyucunun okuduğu). İki uzayda sayılır, büyüğü yazılır (tek_app_olc.mjs ile
//   aynı): toLocaleLowerCase('tr') ve katla (İ·I·ı·i → i, aksan silinir). "harf duyarsız" = iki uzay.
// Sayım iki türlü: parça (alt dize, "çıktıları" içindeki "çıktılar" da sayılır) ve kelime (öncesi ve sonrası harf değil). Kapı:
//   Sohbetler · Son Sohbet · Şu an çalışılanlar parça sayımıyla 0; Çıktılar kelime sayımıyla 0, parça isabetleri bağlamıyla yazılır
//   (P/app'in İşler ekranındaki "robot çıktıları" notu /pb'de de var: ad değil, isim tamlaması; P/app ile aynı, bu maddede değişmedi).
// "Aktif İşler" varlığı: ana ekran grup başlığı (#a) · çekmece (#a-menu) · Aktif İşler ekranının başlığı (#a-sohbetler) · Ara "aktif" sorgusu.
// Kör (ekran boş, harita okunamadı, Ara girdisi yok, katman açılamadı) → DURUR (çıkış 1). Bulgu → çıkış 1.
// node tools/kur/tek_pb_ad.mjs [çıktı.json] · önizleme: TEK_ORIGIN=https://recla-git-prototip-tek-uzayzihin.vercel.app · başka ağaç: TEK_KOK=<kök>
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  else if (!existsSync(f) && existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const O = (process.env.TEK_ORIGIN || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
const YASAK = ['Sohbetler', 'Son Sohbet', 'Şu an çalışılanlar', 'Çıktılar'];
const KELIME_KAPI = new Set(['Çıktılar']);  // parça isabeti yazılır, kapı kelime sayımıyla
const AD = 'Aktif İşler';
const serit = await (await fetch(O + '/prototip/serit.js')).text();
const HV = /^  var V = (.+);$/m.exec(serit);
const EKRAN = HV ? (JSON.parse(HV[1]).harita.pb || { gruplar: [] }).gruplar.flatMap(([, e]) => e) : [];
if (EKRAN.length < 10) { console.error(`DURDU · harita.pb okunamadı (${EKRAN.length} ekran)`); process.exit(1); }

// sayfanın içinde: metin + öznitelikler, iki uzayda parça ve kelime sayımı, parça isabetlerinin bağlamı
const SAY = ([YASAK, AD, kapsam]) => {
  const katla = s => String(s).replace(/\s+/g, ' ').replace(/[İIı]/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const tr = s => String(s).replace(/\s+/g, ' ').toLocaleLowerCase('tr');
  const kok = kapsam ? document.querySelector(kapsam) : document.body;
  const metin = kok ? kok.innerText : '';
  const oz = kok ? [...kok.querySelectorAll('[aria-label],[title],[placeholder],[alt]')].flatMap(e => ['aria-label', 'title', 'placeholder', 'alt'].map(a => e.getAttribute(a)).filter(Boolean)).join('\n') : '';
  const parca = (t, y) => t.split(y).length - 1;
  const H = 'a-z0-9çğıöşüâîû';
  const kelime = (t, y) => (t.match(new RegExp('(?<![' + H + '])' + y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![' + H + '])', 'g')) || []).length;
  const olc = t => Object.fromEntries(YASAK.map(y => [y, {
    parca: Math.max(parca(tr(t), tr(y)), parca(katla(t), katla(y))),
    kelime: Math.max(kelime(tr(t), tr(y)), kelime(katla(t), katla(y))),
  }]));
  const baglam = t => { const out = []; const k = katla(t);
    for (const y of YASAK) { const ky = katla(y); let i = k.indexOf(ky); while (i >= 0) { out.push(y + ' ← "' + k.slice(Math.max(0, i - 30), i + ky.length + 12) + '"'); i = k.indexOf(ky, i + 1); } }
    return out; };
  const kokE = document.getElementById('kok');
  return { bos: !kokE || kokE.children.length === 0, metin: olc(metin), oz: olc(oz), baglam: [...baglam(metin), ...baglam(oz).map(x => 'öznitelik ' + x)],
    ad: parca(tr(metin), tr(AD)), baslik: (document.querySelector('#kok h1, #kok .nb-baslik, #kok nav b') || {}).textContent || '' };
};

const bekle = id => !id ? 3000 : /kuruluyor|taslak/.test(id) ? 3600 : 2400;
const b = await chromium.launch();
const baglamAc = (w, h, tema) => b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, hasTouch: w < 768, isMobile: w < 768 });
async function yukle(p, id) { await p.goto('about:blank'); await p.goto(O + '/pb' + (id ? '#' + id : ''), { waitUntil: 'load' }); await p.waitForTimeout(bekle(id)); }
const kor = [];
const sonuc = { olcum: new Date().toISOString(), origin: O, ekran: EKRAN.length, gorunum: [] };

async function gorunum(w, h, tema) {
  const c = await baglamAc(w, h, tema); const p = await c.newPage(); const durum = [];
  const kaydet = (ad, id, o) => { if (o.bos) kor.push(`${w} ${tema} ${ad}: #kok boş`); durum.push({ ad, id: id || 'ilk', ...o }); };
  for (const [ad, id] of [['İlk açılış', ''], ...EKRAN]) { await yukle(p, id); kaydet(ad, id, await p.evaluate(SAY, [YASAK, AD, null])); }
  // Ara: sonuç grupları ve ekran kısayolları yalnız sorguyla görünür
  for (const q of ['sabah', 'aktif', 'sohbet', 'iş']) {
    try { await yukle(p, 'a-ara'); const g = p.locator('#ara-girdi'); await g.fill(q, { timeout: 5000 }); await p.waitForTimeout(700);
      kaydet('Ara · "' + q + '"', 'a-ara?' + q, await p.evaluate(SAY, [YASAK, AD, null])); }
    catch (e) { kor.push(`${w} ${tema} Ara "${q}": ${String(e).slice(0, 100)}`); }
  }
  // şeridin Gezin haritası (/pb grubu dahil)
  try { await yukle(p, ''); await p.locator('#rc-serit button', { hasText: 'Gezin' }).first().click({ timeout: 5000 }); await p.waitForTimeout(700);
    if (!(await p.locator('#rc-harita:not([hidden])').count())) throw new Error('harita açılmadı');
    kaydet('Gezin haritası (şerit)', 'harita', await p.evaluate(SAY, [YASAK, AD, null])); }
  catch (e) { kor.push(`${w} ${tema} Gezin haritası: ${String(e).slice(0, 100)}`); }
  await c.close();
  return durum;
}

for (const [w, h] of [[375, 812], [1280, 812]]) for (const tema of ['light', 'dark']) sonuc.gorunum.push({ w, tema, durum: await gorunum(w, h, tema) });
await b.close(); srv.close();

const bulgu = [], parcaNot = [], adYok = [];
let yuklemeSay = 0;
for (const g of sonuc.gorunum) for (const d of g.durum) {
  yuklemeSay++;
  for (const y of YASAK) for (const [yer, o] of [['metin', d.metin[y]], ['öznitelik', d.oz[y]]]) {
    const n = KELIME_KAPI.has(y) ? o.kelime : o.parca;
    if (n) bulgu.push(`${g.w} ${g.tema} ${d.ad} (#${d.id}) ${yer}: "${y}" ${n}`);
    else if (o.parca) parcaNot.push(`${g.w} ${g.tema} #${d.id} ${yer}: "${y}" parça ${o.parca}, kelime 0`);
  }
  if ((['a', 'a-menu', 'a-sohbetler', 'a-ara?aktif'].includes(d.id)) && !d.ad) adYok.push(`${g.w} ${g.tema} #${d.id}: "${AD}" yok`);
}
const baglamlar = [...new Set(sonuc.gorunum.flatMap(g => g.durum.flatMap(d => d.baglam.map(x => '#' + d.id + ' ' + x))))];
const ozet = {
  yukleme: yuklemeSay, gorunum: '375×812 · 1280×812 × açık/koyu', ekran_harita: EKRAN.length,
  toplam: Object.fromEntries(YASAK.map(y => [y, ['parca', 'kelime'].reduce((a, t) => ({ ...a, [t]: sonuc.gorunum.reduce((s, g) => s + g.durum.reduce((s2, d) => s2 + d.metin[y][t] + d.oz[y][t], 0), 0) }), {})])),
  aktif_isler: Object.fromEntries(['a', 'a-menu', 'a-sohbetler', 'a-ara?aktif'].map(id => [id, sonuc.gorunum.map(g => { const d = g.durum.find(x => x.id === id); return d ? d.ad : -1; })])),
  bulgu: bulgu.length, kor: kor.length,
};
sonuc.ozet = ozet; sonuc.bulgu = bulgu; sonuc.parca_not = parcaNot; sonuc.baglam = baglamlar; sonuc.ad_yok = adYok; sonuc.kor = kor;
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(ozet));
for (const x of bulgu.slice(0, 40)) console.log('BULGU', x);
for (const x of adYok) console.log('AD YOK', x);
for (const x of baglamlar.slice(0, 20)) console.log('BAĞLAM', x);
for (const x of kor) console.log('KÖR', x);
if (kor.length) { console.error(`DURDU · kör ${kor.length}`); process.exit(1); }
if (bulgu.length || adYok.length) { console.error(`KALAN · bulgu ${bulgu.length} · "${AD}" eksik ${adYok.length}`); process.exit(1); }
console.log('tamam · S4-1 /pb yasak ad 0 · "' + AD + '" yerinde');

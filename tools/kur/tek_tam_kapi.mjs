// TEK TAM · eksiltme kapısı (fiş 20261003-2020 · kullanıcı 3 Eki 20:19 "bir sey eksiltme merge bekleyen mevcuttan ve canlidan, prototip tek ile sergile").
// Kaynak (REF: canlı ya da canlı + PR ağacı) ↔ aday (ADAY: tek prototip) sayfa başına:
//   HTTP 200 · başlık (h1-h3) kümesi ⊇ · iç bağlantı kümesi ⊇ · bölüm kimliği kümesi ⊇ · görünür satır sayısı ≥ ·
//   <head>: manifest · apple-touch-icon · icon · canonical · og:* · JSON-LD @type kümesi · service worker kaydı ⊇ (şef notu 3 Eki).
// Kelime kuralları (izinli fark) iki tarafta aynı normalleşir: müşteri/alıcı/iş ortağı/aday → §k · ders/Kaynak İzi → §d · robotun eski adı → Recla ·
//   kurs adı silinir · rakam → # (veri anlık görüntüsü). Ek izinli fark: izinli.json (her satır kural + dosya:satır kaynağı).
// REF_URL=… ADAY_URL=… node tools/kur/tek_tam_kapi.mjs <url-listesi> <çıktı klasörü> [izinli.json]
//   url-listesi satırı: "<ref yolu> [aday yolu] [tam|bas]"  (aday yolu yoksa aynı; bas = yalnız <head> ölçütü)
// Çıkış 0 = GEÇTİ (eksik 0), 1 = KALDI. Yazdığı: <çıktı>/kapi.json · kapi.md
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');

const [liste, cikti, izinliYol] = process.argv.slice(2);
const REF = process.env.REF_URL.replace(/\/$/, ''), ADAY = process.env.ADAY_URL.replace(/\/$/, '');
const IZINLI = izinliYol ? JSON.parse(readFileSync(izinliYol, 'utf8')) : [];
mkdirSync(cikti, { recursive: true });

const KURS = /strategic marketing|ai automation|business mastery|profit systems/g;
// görünür kurs/kampüs adı 0 (şef kararı 3 Eki · hafıza sayfada-ders-yok-copy-wwp); ad listesi tools/kur/kur_kampus.py KAMPUS, DIS_AD hariç
const KAMPUS = ['Strategic Marketing', 'AI Automation', 'Business Mastery', 'Profit Systems', 'Crypto Altcoins', 'Trading Campus', 'Self Improvement', 'Health & Fitness', 'Social Media', 'Crypto Investing', 'AI Creative', 'Ecommerce'];
const kursBul = (t) => KAMPUS.filter((k) => t.replace(/AI Automation Agency/g, '').includes(k));
function norm(t) {
  return String(t || '').normalize('NFC').replace(/\b01[0-9A-Z]{24}\b/g, '').replace(/\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Z])[A-Za-z0-9]{8}\b/g, '').toLocaleLowerCase('tr')
    .replace(/m[üu]şter[iı]\p{L}*/gu, '§k').replace(/(?:alıcı|iş ortağ|iş ortak|aday)\p{L}*/gu, '§k')
    .replace(/kaynak izi\p{L}*/gu, '§d').replace(/(?<!\p{L})ders\p{L}*/gu, '§d')
    .replace(/reader claude\p{L}*|(?<!the )reader(?!\p{L})/gu, 'recla').replace(KURS, '')
    .replace(/\d+/g, '#').replace(/[’'`"“”«»]/g, "'").replace(/\s+/g, ' ').replace(/^[\s·:,.;\-–—→]+|[\s·:,.;\-–—→]+$/g, '').trim();
}
const yolNorm = (h, kok) => {
  try {
    const u = new URL(h, kok + '/');
    if (u.origin !== new URL(kok).origin && u.hostname !== 'recla.app') return null;
    return (u.pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/+$/, '') || '/');
  } catch { return null; }
};

async function olc(sayfa, kok, yol) {
  const r = { yol, durum: 0 };
  let yanit;
  try { yanit = await sayfa.goto(kok + yol, { waitUntil: 'load', timeout: 45000 }); } catch (e) { r.hata = String(e).slice(0, 200); return r; }
  r.durum = yanit ? yanit.status() : 0;
  await sayfa.waitForTimeout(2500);
  const ham = yanit ? await yanit.text().catch(() => '') : '';
  const d = await sayfa.evaluate(() => {
    const gor = (e) => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getClientRects().length > 0; };
    const bas = [...document.querySelectorAll('h1,h2,h3')].filter(gor).map((e) => e.innerText.trim()).filter(Boolean);
    const bag = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
    const kim = [...document.querySelectorAll('section[id],article[id],details[id],h1[id],h2[id],h3[id]')].map((e) => e.id);
    const metin = document.body ? document.body.innerText : '';
    return { bas, bag, kim, satir: metin.split('\n').map((s) => s.trim()).filter(Boolean) };
  });
  r.bas = [...new Set(d.bas.map(norm).filter(Boolean))];
  r.bag = [...new Set(d.bag.map((h) => yolNorm(h, kok)).filter(Boolean))];
  r.kim = [...new Set(d.kim)];
  r.satir = d.satir.length; r.satirlar = d.satir;
  r.kurs = kursBul(d.satir.join('\n'));
  // <head> ham HTML'den
  const h = ham.slice(0, Math.max(0, ham.indexOf('</head>')) || ham.length);
  const tipler = new Set();
  for (const m of ham.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { (function gez(o) { if (Array.isArray(o)) o.forEach(gez); else if (o && typeof o === 'object') { if (o['@type']) [].concat(o['@type']).forEach((t) => tipler.add(t)); Object.values(o).forEach(gez); } })(JSON.parse(m[1])); } catch {}
  }
  r.bas_bag = {
    manifest: /rel="manifest"/.test(h), 'apple-touch-icon': /rel="apple-touch-icon"/.test(h), icon: /rel="(?:shortcut )?icon"/.test(h),
    canonical: (h.match(/rel="canonical" href="([^"]+)"/) || [])[1] || null,
    og: [...new Set([...h.matchAll(/property="(og:[^"]+)"/g)].map((m) => m[1]))],
    jsonld: [...tipler], sw: /serviceWorker\.register/.test(ham),
  };
  return r;
}

function izinli(yol, tur, deger) {
  return IZINLI.find((z) => (z.yol === '*' || z.yol === yol) && z.tur === tur && new RegExp(z.deger).test(deger));
}

const satirlar = readFileSync(liste, 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const sayfa = await ctx.newPage();
const sonuc = []; let kaldi = 0;
for (const s of satirlar) {
  const [ry, ay0, kip0] = s.split(/\s+/);
  const ay = ay0 && ay0 !== 'tam' && ay0 !== 'bas' ? ay0 : ry, kip = [ay0, kip0].includes('bas') ? 'bas' : 'tam';
  const R = await olc(sayfa, REF, ry), A = await olc(sayfa, ADAY, ay);
  const e = { ref: ry, aday: ay, kip, ref_durum: R.durum, aday_durum: A.durum, eksik: [], izinli: [] };
  const ekle = (tur, deger) => { const z = izinli(ry, tur, deger); (z ? e.izinli : e.eksik).push(z ? { tur, deger, kural: z.kural } : { tur, deger }); };
  if (R.durum !== 200) e.not = 'kaynak ' + R.durum;
  if (A.durum !== 200) ekle('http', String(A.durum || A.hata));
  if (A.durum === 200 && R.durum === 200) {
    if (kip === 'tam') {
      for (const x of R.bas) if (!A.bas.includes(x)) ekle('baslik', x);
      for (const x of R.bag) if (!A.bag.includes(x)) ekle('baglanti', x);
      for (const x of R.kim) if (!A.kim.includes(x)) ekle('bolum', x);
      if (A.satir < R.satir) ekle('satir', `${A.satir} < ${R.satir}`);
    }
    for (const x of A.kurs) ekle('kurs', x);
    const rb = R.bas_bag, ab = A.bas_bag;
    for (const k of ['manifest', 'apple-touch-icon', 'icon', 'sw']) if (rb[k] && !ab[k]) ekle('head', k);
    if (rb.canonical && !ab.canonical) ekle('head', 'canonical');
    for (const x of rb.og) if (!ab.og.includes(x)) ekle('head', x);
    for (const x of rb.jsonld) if (!ab.jsonld.includes(x)) ekle('head', 'jsonld:' + x);
  }
  e.satir = [A.satir, R.satir];
  if (e.eksik.length) kaldi++;
  sonuc.push(e);
  console.log(`${e.eksik.length ? 'KALDI' : 'GEÇTİ'} ${ry}${ay !== ry ? ' → ' + ay : ''} · eksik ${e.eksik.length} · izinli ${e.izinli.length} · satır ${A.satir}/${R.satir}`);
}
await b.close();
writeFileSync(join(cikti, 'kapi.json'), JSON.stringify({ REF, ADAY, tarih: new Date().toISOString(), sayfa: sonuc.length, kaldi, sonuc }, null, 1));
const md = [`# Eksiltme kapısı · ${new Date().toISOString()}`, `REF ${REF} · ADAY ${ADAY} · sayfa ${sonuc.length} · KALDI ${kaldi}`, '',
  '| sayfa | durum | eksik | izinli | satır aday/ref |', '|---|---|---|---|---|',
  ...sonuc.map((e) => `| ${e.ref}${e.aday !== e.ref ? ' → ' + e.aday : ''} | ${e.eksik.length ? 'KALDI' : 'GEÇTİ'} | ${e.eksik.map((x) => x.tur + ': ' + String(x.deger).slice(0, 60)).join('<br>') || '0'} | ${e.izinli.length} | ${e.satir.join('/')} |`)];
writeFileSync(join(cikti, 'kapi.md'), md.join('\n') + '\n');
console.log(`KAPI: sayfa ${sonuc.length} · KALDI ${kaldi}`);
process.exit(kaldi ? 1 : 0);

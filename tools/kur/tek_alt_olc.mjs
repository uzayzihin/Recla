// S15-1 (liste35 · SONUC S15 · kural 6-7) · ana sayfanın alt kısmı (footer.alt-bilgi) R1 (prototip/tip-ana-sayfa 9684132) ile görsel eşit mi.
// Söz (28 Eyl 05:49, söz tablosu #15): "en alt kismi protipteki gibi istiyorum". Varsayılan hâl R1 birebir; ikinci hâl ?alt=ek (R4 ek bağlantılı).
// Ölçüt: R1 önizlemesi ↔ P /?palet=p0, aynı genişlikte (375×812 · 1280×812) × açık/koyu: alt kısım öğe görüntüsü piksel piksel (PIL): boyut farkı 0,
//   farklı piksel 0 (%0) → satır kayması 0. Ayrıca ?alt=ek: Site haritasında 4 ek bağlantı görünür (Giriş · GEO robotu · Vakalar · Cevaplar), farkın
//   alanı ve yüzdesi yazılır (bilerek ikinci hâl). İki tarafta da sabit/yapışkan katmanlar (prototip şeridi · sohbet düğmesi · alt çubuk) gizlenir,
//   hareket kapalı. Bir hâl tutmazsa ya da alt kısım bulunamazsa çıkış 1.
// node tools/kur/tek_alt_olc.mjs <çıktı klasörü> · P: TEK_URL (önizleme) ya da yerel ağaç (TEK_KOK) · R1: R1_URL (varsayılan dal önizlemesi)
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.argv[2]; if (!OUT) { console.error('çıktı klasörü gerekli'); process.exit(2); } mkdirSync(OUT, { recursive: true });
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const sunucu = kok => http.createServer((q, s) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = join(kok, y);
  if (existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html'))) f = join(f, 'index.html');
  else if (existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
const srv = sunucu(K); await new Promise(r => srv.listen(0, '127.0.0.1', r));
const P = (process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
// R1: depodaki 9684132 ağacı yerelde (git archive). Dal önizlemesi 1 Eki 06:3x'te "Vercel Security Checkpoint" (403) döndü; R1_URL ile yine verilebilir.
const R1_KOK = join(OUT, 'r1-agac'); if (!process.env.R1_URL && !existsSync(join(R1_KOK, 'index.html'))) { mkdirSync(R1_KOK, { recursive: true }); execFileSync("sh", ["-c", `git -C "${join(dirname(fileURLToPath(import.meta.url)), "..", "..")}" archive 9684132 | tar -x -C "${R1_KOK}"`]); }
// C2 · B7 (denetçi 2 Eki): F5 kelime katmanı (kur_kelime, basımın SON metin adımı) P'de "müşteri bulma"yı "aday bulma" yapar; R1'de söz eski kalınca
//   kapı tek satırlık kelime farkıyla 0/4 düşüyordu (375 %0,27 · 1280 %0,67). R1 ağacına da AYNI katman uygulanır (yerleşim R1, kelime kullanıcının
//   kuralı); katman yoksa (kur_kelime.py yok) R1 olduğu gibi kalır. Kapatmak: R1_KELIME=0.
if (!process.env.R1_URL && process.env.R1_KELIME !== '0' && existsSync(join(dirname(fileURLToPath(import.meta.url)), 'kur_kelime.py'))) {
  const kk = join(dirname(fileURLToPath(import.meta.url))), r1i = join(R1_KOK, 'index.html');
  execFileSync('python3', ['-c', 'import sys,pathlib; sys.path.insert(0, sys.argv[1]); import kur_kelime as k; k.sorgu_topla(); p = pathlib.Path(sys.argv[2]); y, _ = k.donustur(p.read_text(encoding="utf-8"), "R1"); assert not k.kalan(y), "R1 kelime kalan"; p.write_text(y, encoding="utf-8")', kk, r1i]);
}
const srvR = sunucu(R1_KOK); await new Promise(r => srvR.listen(0, '127.0.0.1', r));
const R1 = (process.env.R1_URL || `http://127.0.0.1:${srvR.address().port}`).replace(/\/$/, '');
const b = await chromium.launch();
const GIZLE = () => { for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'sticky') && !e.querySelector('footer.alt-bilgi') && !e.closest('footer.alt-bilgi')) e.style.setProperty('visibility', 'hidden', 'important'); }
  const st = document.createElement('style'); st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'; document.head.appendChild(st); };
async function cek(url, w, tema, ad) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: tema === 'koyu' ? 'dark' : 'light', reducedMotion: 'reduce' }); const p = await c.newPage();
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1800);
  const f = p.locator('footer.alt-bilgi').last(); await f.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await p.evaluate(GIZLE); await p.waitForTimeout(300);
  // alt-piksel hizası: alt kısmın belge içindeki üst kenarı iki sayfada farklı kesirde (ör. ,39 / ,77) → görüntü tam piksele yuvarlanınca bütün satırlar 1 px kayar
  //   (ölçüm hatası, içerik farkı değil). İki tarafta da gövdeye kesir kadar üst boşluk verilip alt kısım tam piksele oturtulur; kesir çıktıya yazılır.
  const kesir = await f.evaluate(e => { const y = e.getBoundingClientRect().top + scrollY, k = y - Math.floor(y); if (k > 0.001) document.body.style.paddingTop = (parseFloat(getComputedStyle(document.body).paddingTop) + (1 - k)) + 'px'; return +k.toFixed(3); });
  await f.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);  // kararlılık beklemesi yok (scrollIntoViewIfNeeded yük altında 30 sn'de kesiliyordu)
  const yol = join(OUT, ad + '.png'); await f.screenshot({ path: yol });
  const bag = await f.evaluate(e => { const g = [...e.querySelectorAll('.grup')].find(x => /Site haritası|Sitemap/.test(x.querySelector('b')?.textContent || '')); return g ? [...g.querySelectorAll('a')].filter(a => a.getBoundingClientRect().width > 0).map(a => a.getAttribute('href')) : null; });
  await c.close(); return { yol, bag, kesir };
}
const PY = `import sys,json
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert('RGB'); b=Image.open(sys.argv[2]).convert('RGB')
o={'r1':a.size,'p':b.size}
if a.size!=b.size:
  w=min(a.size[0],b.size[0]); h=min(a.size[1],b.size[1]); a2=a.crop((0,0,w,h)); b2=b.crop((0,0,w,h))
else: a2,b2=a,b
d=ImageChops.difference(a2,b2).convert('L').point(lambda v:255 if v>0 else 0)
n=sum(1 for v in d.getdata() if v); bb=d.getbbox()
o.update(fark=n, toplam=a2.size[0]*a2.size[1], yuzde=round(100*n/(a2.size[0]*a2.size[1]),3), alan=bb)
if n: d.save(sys.argv[3])
print(json.dumps(o))`;
const fark = (x, y, z) => JSON.parse(execFileSync('python3', ['-c', PY, x, y, z]).toString());
const satir = []; let kotu = 0;
for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) {
  const ad = `${w}-${tema}`;
  try {
    const r = await cek(`${R1}/`, w, tema, ad + '-r1');
    const p = await cek(`${P}/?palet=p0&tema=${tema}&alt=r1`, w, tema, ad + '-p');
    const e = await cek(`${P}/?palet=p0&tema=${tema}&alt=ek`, w, tema, ad + '-p-ek');
    const f1 = fark(r.yol, p.yol, join(OUT, ad + '-fark.png')), f2 = fark(r.yol, e.yol, join(OUT, ad + '-fark-ek.png'));
    const gecti = f1.fark === 0 && JSON.stringify(f1.r1) === JSON.stringify(f1.p) && JSON.stringify(r.bag) === JSON.stringify(p.bag) && JSON.stringify(e.bag) === JSON.stringify([...r.bag, '/app', '/geo', '/vaka', '/cevaplar']);
    satir.push({ w, tema, kesir: { r1: r.kesir, p: p.kesir, ek: e.kesir }, r1_bag: r.bag, p_bag: p.bag, ek_bag: e.bag, r1_p: f1, r1_ek: f2, gecti }); if (!gecti) kotu++;
    console.log(`${w} ${tema.padEnd(4)} ${gecti ? '✓' : '✗'} R1↔P varsayılan: boyut ${f1.r1.join('×')} / ${f1.p.join('×')} · farklı piksel ${f1.fark} (%${f1.yuzde}) · R1↔P ?alt=ek: ${f2.p.join('×')} · %${f2.yuzde} alan ${JSON.stringify(f2.alan)} · bağlantı R1 ${r.bag.length} P ${p.bag.length} ek ${e.bag.length}`);
  } catch (x) { kotu++; satir.push({ w, tema, kor: String(x.message || x).split('\n')[0] }); console.log(`${w} ${tema} KÖR ${String(x.message || x).split('\n')[0]}`); }
}
writeFileSync(join(OUT, 'sonuc.json'), JSON.stringify({ r1: R1, p: P, satir }, null, 1));
console.log(`\nS15-1 · ${satir.length} hâl · tutan ${satir.length - kotu} · tutmayan ${kotu} · R1 ${R1} · P ${P}`);
await b.close(); srv.close(); srvR.close(); process.exit(kotu ? 1 : 0);

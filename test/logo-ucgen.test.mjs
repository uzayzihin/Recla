// =============================================================================
// Site logosu = yatay (dik) üçgen · robot başı site simgelerinde 0
// Kullanıcı 28 Eyl 00:0x: "Recla nın logosu bizim üçgen var ya yatay üçgen o olacak ama
// recla.app/app in musterilerle muhtaap olan R·M robotu belirlediğimiz son pil gözlü robot olacak."
// Üretici: tools/kur/kur_logo.py (--bas · --denetle · --sina). Bu test üreticiden BAĞIMSIZ ölçer:
// PNG/ICO çözümü, sha256 ve HTML okuması burada ayrıca yazıldı (Python denetçisine güvenmez).
//   node --test test/logo-ucgen.test.mjs
// /app hariç: orada R·M robotunun pil gözlü başı olacak (ayrı dal).
// Renk #C85A3A = başlık üçgeninin bugünkü rengi (25 Eyl logo işine özgü; genel renk kuralı değil, anayasa yasak 5);
// #E93957 yalnız /app ve e-postada, site simgelerinde piksel 0 (denetçi #100 @3c0a3c4).
// =============================================================================
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3 · §AO3
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (d) => fs.readFileSync(path.join(KOK, d));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const MARKA = [0xC8, 0x5A, 0x3A];
const YASAK = [0xE9, 0x39, 0x57];
const ZEMIN_ACIK = [0xF6, 0xF4, 0xEF];
const ZEMIN_OG = [0x1A, 0x17, 0x14];
const ROBOT_IZI = /#?34C759|logo-ana|recla-logo|og-recla|kafa-/i;

// ---- en küçük PNG çözücü: 8 bit, RGB(2)/RGBA(6), taramasız ----
function png(buf) {
  assert.equal(buf.subarray(1, 4).toString(), 'PNG');
  let o = 8, w, h, ct; const idat = [];
  while (o < buf.length) {
    const n = buf.readUInt32BE(o), t = buf.subarray(o + 4, o + 8).toString(), d = buf.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; assert.equal(d[8], 8); assert.equal(d[12], 0); }
    if (t === 'IDAT') idat.push(d);
    o += 12 + n;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : assert.fail('renk türü ' + ct);
  const ham = zlib.inflateSync(Buffer.concat(idat)), sat = w * bpp, px = Buffer.alloc(h * sat);
  for (let y = 0; y < h; y++) {
    const f = ham[y * (sat + 1)], s = ham.subarray(y * (sat + 1) + 1, (y + 1) * (sat + 1));
    for (let x = 0; x < sat; x++) {
      const a = x >= bpp ? px[y * sat + x - bpp] : 0, b = y ? px[(y - 1) * sat + x] : 0, c = x >= bpp && y ? px[(y - 1) * sat + x - bpp] : 0;
      let v = s[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * sat + x] = v & 255;
    }
  }
  return { w, h, al: (x, y) => { const i = y * sat + x * bpp; return [px[i], px[i + 1], px[i + 2], bpp === 4 ? px[i + 3] : 255]; } };
}
const yakin = (p, r, t = 6) => r.every((v, i) => Math.abs(p[i] - v) <= t);
const yesilSay = (im) => { let n = 0; for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const [r, g, b, a] = im.al(x, y); if (a > 32 && g > r + 40 && g > b + 40) n++; } return n; };
const yasakSay = (im) => { let n = 0; for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const p = im.al(x, y); if (p[3] > 250 && yakin(p, YASAK)) n++; } return n; };
// Marka renkli piksellerin kutusu → iç (sol alt çeyrek) marka, dış (sağ üst çeyrek) zemin, yeşil 0.
function ucgenMi(im, zemin) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (im.al(x, y)[3] > 250 && yakin(im.al(x, y), MARKA)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return 'marka renginde piksel yok';
  const b = Math.max(x1 - x0, y1 - y0);
  if (Math.abs((x1 - x0) - (y1 - y0)) > 2) return 'kutu kare değil';
  const ic = im.al(Math.round(x0 + b * .25), Math.round(y0 + b * .75)), dis = im.al(Math.round(x0 + b * .75), Math.round(y0 + b * .25));
  if (!yakin(ic, MARKA)) return 'iç marka rengi değil ' + ic;
  if (zemin === 'saydam' ? dis[3] > 8 : !yakin(dis, zemin)) return 'dış zemin değil ' + dis;
  const y = yesilSay(im); if (y) return 'yeşil piksel ' + y;
  const e = yasakSay(im); if (e) return '#E93957 piksel ' + e;
  return null;
}
function ico(buf) {
  const n = buf.readUInt16LE(4), g = [];
  for (let i = 0; i < n; i++) { const e = 6 + 16 * i; g.push({ boy: buf[e] || 256, png: png(buf.subarray(buf.readUInt32LE(e + 12), buf.readUInt32LE(e + 12) + buf.readUInt32LE(e + 8))) }); }
  return g;
}
function siteHtml(d = KOK, kok = true, l = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    // KA22 · DKS §AO3: yayın kapsamı — old/ (site haritası dışı arşiv, hüküm: dokunma) · pb/ (vercel.json /pb → /app, sunulmaz) · tools/ (.vercelignore)
    if (kok && ['outputs', 'docs', 'node_modules', 'test', '.git', 'app', 'old', 'pb', 'tools', '_arsiv'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) siteHtml(p, false, l); else if (e.name.endsWith('.html')) l.push(p);
  }
  return l;
}

test('icon.svg tek üçgen: tek polygon, dik açı sol altta, #C85A3A, robot izi 0', () => {
  const s = oku('icon.svg').toString().replace(/<!--[\s\S]*?-->/g, '');
  assert.deepEqual(s.match(/<(polygon|path|circle|ellipse|rect|line|polyline|text|image|use|g)\b/g), ['<polygon']);
  const [, pts, fill] = s.match(/<polygon points="([^"]+)" fill="(#[0-9A-F]{6})"/i);
  const [a, b, c] = pts.trim().split(/\s+/).map((k) => k.split(',').map(Number));
  assert.ok(a[0] === b[0] && b[1] === c[1] && a[1] < b[1] && c[0] > b[0], 'dik açı sol altta değil: ' + pts);
  assert.equal(fill.toUpperCase(), '#C85A3A');
  assert.doesNotMatch(s, ROBOT_IZI);
});

test('raster simgeler üçgen, yeşil (robot gözü) piksel 0: apple-touch · 192 · 512', () => {
  for (const d of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) assert.equal(ucgenMi(png(oku(d)), ZEMIN_ACIK), null, d);
});

test('favicon.ico: 16 · 32 · 48, her boy saydam zeminde üçgen', () => {
  const g = ico(oku('favicon.ico'));
  assert.deepEqual(g.map((e) => e.boy).sort((x, y) => x - y), [16, 32, 48]);
  for (const e of g.filter((e) => e.boy >= 32)) assert.equal(ucgenMi(e.png, 'saydam'), null, 'ico ' + e.boy);
  assert.equal(yesilSay(g.find((e) => e.boy === 16).png), 0);
});

test('og-cover.png üçgen işaretli; kırmızı: eski (işaretsiz) kart DURUR', () => {
  assert.equal(ucgenMi(png(oku('public/og-cover.png')), ZEMIN_OG), null);
  assert.equal(ucgenMi(png(oku('tools/kur/logo-kaynak/og-cover-metin.png')), ZEMIN_OG), 'marka renginde piksel yok');
});

test('#E93957 site simgelerinde 0; kırmızı: eski renk üçgen DURUR', () => {
  const rasterler = [...['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'public/og-cover.png'].map((d) => png(oku(d))), ...ico(oku('favicon.ico')).map((e) => e.png)];
  assert.deepEqual(rasterler.map(yasakSay), rasterler.map(() => 0));
  assert.doesNotMatch(oku('icon.svg').toString(), /E93957/i);
  const im = png(oku('icon-512.png'));
  const eski = { ...im, al: (x, y) => { const p = im.al(x, y); return yakin(p, MARKA) ? [...YASAK, 255] : p; } };
  assert.equal(ucgenMi(eski, ZEMIN_ACIK), 'marka renginde piksel yok');
  const karisik = { ...im, al: (x, y) => (x > 150 && x < 170 && y > 300 && y < 320 ? [...YASAK, 255] : im.al(x, y)) };
  assert.match(ucgenMi(karisik, ZEMIN_ACIK), /#E93957 piksel/);
});

test('kırmızı: çözücü yeşil gözü ve robot izini yakalar', () => {
  const im = png(oku('apple-touch-icon.png'));
  const boyali = { ...im, al: (x, y) => (x > 120 && x < 150 && y > 30 && y < 60 ? [0x34, 0xC7, 0x59, 255] : im.al(x, y)) };
  assert.match(ucgenMi(boyali, ZEMIN_ACIK), /yeşil piksel/);
  assert.match('<circle fill="#34C759"/>', ROBOT_IZI);
});

test('sha256 kaydı = depodaki dosyalar (üretici çıktısı elle değişmedi)', () => {
  const satirlar = oku('tools/kur/logo-ucgen.sha256').toString().split('\n').filter((s) => s && !s.startsWith('#'));
  assert.equal(satirlar.length, 7);
  for (const s of satirlar) { const [h, d] = s.split(/\s+/); assert.equal(sha(oku(d)), h, d); }
});

test('manifest yalnız üçgen simgeleri gösterir', () => {
  const m = JSON.parse(oku('manifest.webmanifest'));
  const src = [...m.icons, ...m.shortcuts.flatMap((s) => s.icons)].map((i) => i.src);
  for (const s of src) assert.ok(['/icon.svg', '/icon-192.png', '/icon-512.png'].includes(s), s);
});

test('sayfalar: sekme/ana ekran simgesi üçgen, JSON-LD logo icon.svg, head\'de robot izi 0', () => {
  const sayfalar = siteHtml();
  assert.ok(sayfalar.length >= 60, 'sayfa sayısı ' + sayfalar.length);
  const hata = [];
  let isaretli = 0;
  for (const p of sayfalar) {
    const r = path.relative(KOK, p), s = fs.readFileSync(p, 'utf8'), head = s.split('</head>')[0];
    for (const m of head.matchAll(/<link rel="(icon|apple-touch-icon)"[^>]*href=("[^"]*"|'[^']*')/g)) {
      const h = m[2].slice(1, -1);
      if (h.startsWith('data:') ? !h.includes('polygon') || /circle|path|34C759/i.test(h) : !['/icon.svg', '/apple-touch-icon.png'].includes(h)) hata.push(r + ' ' + m[1] + ' ' + h.slice(0, 40));
    }
    // C6 (1 Eki): şirket düğümü (#kurum) şirketin kendi logosunu taşır; muafiyet yalnız orada (kur_logo.sirket_logosu ile aynı kural).
    for (const m of s.matchAll(/"logo"\s*:\s*"([^"]*)"/g)) {
      const lg = m[1], on = s.slice(Math.max(0, m.index - 200), m.index);
      const sirket = lg === 'https://recla.app/public/pcs-yazilim-logo-150.jpg' && /"@id"\s*:\s*"https:\/\/recla\.app\/#kurum"/.test(on) && !on.includes('#marka');
      if (lg.startsWith('http') && lg !== 'https://recla.app/icon.svg' && !sirket) hata.push(r + ' logo ' + lg);
    }
    if (ROBOT_IZI.test(head)) hata.push(r + ' head robot izi');
    // KA22: magician başlığı üçgeni dosyadan basar (<img src="/icon.svg">; icon.svg'nin tek üçgen olduğu yukarıda ölçülür) — ikisi de işaret
    if (s.includes('points="2,1 2,4 5,4"') || /<img[^>]+src="\/icon\.svg"/.test(s)) isaretli++;
  }
  assert.deepEqual(kurucuAyikla('KB15', hata), []);   // KA22 · DKS §AO3: sahne/zincir tasarım jetonu kurucu bekliyor
  assert.ok(isaretli >= 60, 'başlıkta üçgen işaretli sayfa ' + isaretli);
});

test('üretici: --denetle GEÇER, --sina kırmızı 10 · yeşil 1 doğru 11/11, depoya yazmaz', () => {
  const once = sha(oku('public/og-cover.png')) + sha(oku('favicon.ico'));
  const d = spawnSync('python3', ['tools/kur/kur_logo.py', '--denetle'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(d.status, 0, d.stdout + d.stderr);
  const s = spawnSync('python3', ['tools/kur/kur_logo.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.match(s.stdout, /kırmızı 10 · yeşil 1 · doğru 11\/11/);
  assert.equal(sha(oku('public/og-cover.png')) + sha(oku('favicon.ico')), once);
});

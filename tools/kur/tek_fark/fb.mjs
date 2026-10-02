// Recla Beyni görünüm kapısı (/ · /app × 375/1280): B1 /app karşılama başlığı sistem sans 700 (serif 0) · B2 /app 375'te görünür Recla Beyni sahnesi ·
// B3 /app durum noktası yalnız son hareket bugünse yeşil, değilse "akış durdu" ("başlanmadı" yanında yeşil 0) · B4 ana sayfa "Çalışan sistemler" noktaları ışıksız (yeşil 0) ·
// B5 ana sayfa sahnesinde kayıt durumu yazısı ile robot kafası çakışması 0 (veri yok ve eski veri hâlleri). Kırmızı örnek: TEK_KOK=<eski ağaç>.
//   node tools/kur/tek_fark/fb.mjs        (çıkış 1 = kötü > 0)
import { chromium, sunucu, K } from './srv.mjs';
import { mkdtempSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { srv, U } = await sunucu(); const b = await chromium.launch(); let kotu = 0;
const sonuc = (ok, ad, v) => { if (!ok) kotu++; console.log(ok ? '✓' : '✗', ad, JSON.stringify(v)); };
const yesil = c => { const m = (c || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false; const [r, g, bl, a] = [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]]; return a > 0.2 && g > r + 40 && g > bl + 30; };
for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } }); await p.goto(U + '/app'); await p.waitForTimeout(3500);
  const r = await p.evaluate(() => { const gor = e => { const q = e.getBoundingClientRect(), cs = getComputedStyle(e); return q.width > 0 && q.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth; };
    const h = document.querySelector('#kok .karsila h1'), hc = h && getComputedStyle(h);
    const tv = [...document.querySelectorAll('.bb-tuval')].filter(gor).map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
    const nk = [...document.querySelectorAll('.canli-nokta')].filter(gor).map(e => ({ bg: getComputedStyle(e).backgroundColor, metin: (e.parentNode.textContent || '').trim().slice(0, 60) }));
    return { aile: hc && hc.fontFamily, kalin: hc && hc.fontWeight, tv, nk }; });
  sonuc(r.aile && !/serif|New York|Georgia/i.test(r.aile.replace(/sans-serif/g, '')) && +r.kalin >= 700, `B1 /app ${w} h1 sistem sans 700`, { aile: (r.aile || '').slice(0, 40), kalin: r.kalin });
  if (w === 375) sonuc(r.tv.some(([x, y]) => x >= 200 && y >= 120), 'B2 /app 375 görünür Recla Beyni sahnesi', r.tv);
  // yeşil yalnız son hareket bugünse; yeşil değilse "akış durdu" yazar; "başlanmadı"/"akış durdu" yanında yeşil 0
  const yanlis = r.nk.filter(n => yesil(n.bg) ? /başlanmadı|akış durdu/.test(n.metin) : !/akış durdu/.test(n.metin));
  sonuc(r.nk.length > 0 && !yanlis.length, `B3 /app ${w} durum noktası (yeşil yalnız bugünkü harekette, değilse "akış durdu")`, r.nk);
  await p.close();
}
// B5 için eski veri hâli: gerçek kayıt dosyasının kopyası (son yazım 60 dk'dan eski → "son kayıt N önce")
const ek = mkdtempSync(join(tmpdir(), 'fb-')); mkdirSync(join(ek, 'robots'), { recursive: true }); copyFileSync(join(K, 'tools/kur/hareket-son.json'), join(ek, 'robots/hareket.json'));
for (const [ad, u] of [['veri yok', U], ['eski veri', U]]) for (const w of [375, 1280]) {
  if (ad === 'eski veri') process.env.TEK_EK = ek;   // sunucu her istekte okur
  const p = await b.newPage({ viewport: { width: w, height: 812 } });
  await p.addInitScript(() => { const P = CanvasRenderingContext2D.prototype, yol = new WeakMap(); window.__yazi = []; window.__kafa = [];
    const bp = P.beginPath, mt = P.moveTo, lt = P.lineTo, fl = P.fill, ft = P.fillText;
    P.beginPath = function () { yol.set(this, []); return bp.apply(this, arguments); };
    P.moveTo = function (x, y) { (yol.get(this) || []).push([x, y]); return mt.apply(this, arguments); };
    P.lineTo = function (x, y) { (yol.get(this) || []).push([x, y]); return lt.apply(this, arguments); };
    P.fill = function () { const n = yol.get(this) || []; if (this.canvas.closest('.beyin-sahne') && /^#ffffff$/i.test(String(this.fillStyle)) && n.length > 40) { const xs = n.map(a => a[0]), ys = n.map(a => a[1]); window.__kafa.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); } return fl.apply(this, arguments); };
    P.fillText = function (t, x, y) { if (this.canvas.closest('.beyin-sahne') && /son kayıt|kayıt okunamadı|last record|records unavailable/.test(t)) { const m = this.measureText(t), wd = m.width, hz = this.textAlign, x0 = hz === 'right' || hz === 'end' ? x - wd : hz === 'center' ? x - wd / 2 : x, top = this.textBaseline === 'top' ? y : y - m.actualBoundingBoxAscent; window.__yazi.push({ t, r: [x0, top, x0 + wd, top + (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 14)] }); } return ft.apply(this, arguments); }; });
  await p.goto(u + '/'); await p.waitForTimeout(4500);
  const r = await p.evaluate(() => ({ yazi: window.__yazi.slice(-3), kafa: window.__kafa.slice(-1)[0] || null }));
  const k = r.kafa, cak = k ? r.yazi.filter(y => y.r[0] < k[2] && k[0] < y.r[2] && y.r[1] < k[3] && k[1] < y.r[3]) : [];
  sonuc(r.yazi.length > 0 && !!k && !cak.length, `B5 / ${w} ${ad}: kayıt yazısı ↔ robot kafası çakışma ${cak.length}`, { yazi: r.yazi.map(y => [y.t, y.r.map(Math.round)]).slice(-1), kafa: k && k.map(Math.round) });
  if (ad === 'veri yok') {
    const d = await p.evaluate(() => [...document.querySelectorAll('.pb2-adlar a i')].map(e => getComputedStyle(e).backgroundColor));
    sonuc(d.length > 0 && !d.some(yesil), `B4 / ${w} "Çalışan sistemler" noktaları ışıksız`, { n: d.length, yesil: d.filter(yesil).length });
  }
  await p.close();
}
await b.close(); srv.close();
console.log(kotu ? `KÖTÜ ${kotu}` : 'kötü 0'); process.exit(kotu ? 1 : 0);

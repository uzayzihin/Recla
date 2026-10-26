// Recla Fabrikası ön karesi: sayfaya gömülü (kur.sh basar), three.js beklemeden ilk boyamada çizilir.
// Aynı çekirdek (yerleşim + kamera) → 3B sahne hazır olunca aynı kadrajda üstüne geçer.
// Düşük ayrıntı, tek parti: zemin ızgarası · salon tabanları · üretim hattı · her kalemin durum ışığı · bölge yazıları · MONEY IN.
// Gerçek veri: #hat-veri (521 kalem, durum). Hareket yok (tek kare).
import { yerlesimHesap, kameraUydur, bakis, paylar, fovSec } from './cekirdek.js';
import { paletYap, css, parca } from './palet.js';

(() => {
  const tuval = document.getElementById('on-tuval');
  const veri = document.getElementById('hat-veri');
  if (!tuval || !veri) return;
  let hat;
  try { hat = JSON.parse(veri.textContent); } catch (_) { return; }
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  tuval.width = W * dpr; tuval.height = H * dpr;
  const g = tuval.getContext('2d');
  const R = paletYap(), Z = parca(R.zemin);
  g.scale(dpr, dpr);
  const D = yerlesimHesap(hat);
  const fov = fovSec(W, H), en = W / H;
  const { ust, alt } = paylar(document, H);
  const { son, bak } = kameraUydur(D, fov, en, ust, alt, W < H);
  const pr = bakis(son, bak, fov, en);
  const ek = (q) => { const v = pr(q); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, d: v.d }; };
  const uzak = Math.hypot(son.x - bak.x, son.y - bak.y, son.z - bak.z);
  const sis = (d) => Math.max(0, Math.min(1, (d - uzak * 0.85) / (uzak * 1.75))); // 3B sis aralığıyla aynı (near 0,85 · far 2,6)
  const karis = (n, d) => { const c = parca(n), f = 1 - sis(d) * 0.92; return `rgb(${Z[0] + (c[0] - Z[0]) * f | 0},${Z[1] + (c[1] - Z[1]) * f | 0},${Z[2] + (c[2] - Z[2]) * f | 0})`; };

  g.fillStyle = css(R.zemin); g.fillRect(0, 0, W, H);
  // zemin ızgarası
  g.lineWidth = 1;
  const K = D.kutu;
  for (let x = Math.floor(K.min.x / 8) * 8 - 64; x <= K.max.x + 64; x += 8) {
    const a = ek({ x, y: 0, z: K.max.z + 30 }), b = ek({ x, y: 0, z: K.min.z - 30 });
    if (a.d > 0 && b.d > 0) { g.strokeStyle = css(R.metin, 0.05); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
  }
  for (let z = Math.floor(K.min.z / 8) * 8 - 32; z <= K.max.z + 32; z += 8) {
    const a = ek({ x: K.min.x - 64, y: 0, z }), b = ek({ x: K.max.x + 64, y: 0, z });
    if (a.d > 0 && b.d > 0) { g.strokeStyle = css(R.metin, 0.05); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
  }
  // salon tabanları (uzaktan yakına)
  const salon = D.salonlar.map((s) => ({ s, d: pr({ x: s.cx, y: 0, z: s.cz }).d })).sort((a, b) => b.d - a.d);
  for (const { s, d } of salon) {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ek({ x: s.cx + a * s.w / 2, y: 0.24, z: s.cz + b * s.d / 2 }));
    g.beginPath(); c.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
    g.fillStyle = karis(R.salon, d); g.fill();
    g.strokeStyle = karis(R.kiris, d); g.stroke();
  }
  // üretim hattı
  g.strokeStyle = css(R.hat); g.lineWidth = 2; g.beginPath();
  D.yol.forEach((q, i) => { const p = ek(q); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.stroke();
  // bölge yazıları: zemine yatık (üç köşeden afin dönüşüm)
  for (const kampus of ['SM', 'AA']) {
    const B = D.bolge[kampus], w = B.x1 - B.x0, cz = B.zOn + 2 + w / 16, h = w / 8;
    const p0 = ek({ x: B.x0, y: 0.03, z: cz - h / 2 }), p1 = ek({ x: B.x1, y: 0.03, z: cz - h / 2 }), p2 = ek({ x: B.x0, y: 0.03, z: cz + h / 2 });
    g.save(); g.setTransform(dpr * (p1.x - p0.x) / 1024, dpr * (p1.y - p0.y) / 1024, dpr * (p2.x - p0.x) / 128, dpr * (p2.y - p0.y) / 128, dpr * p0.x, dpr * p0.y);
    g.fillStyle = css(R.metin, 0.8); g.font = '700 84px -apple-system, "SF Pro Display", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(kampus === 'SM' ? 'STRATEGIC MARKETING' : 'AI AUTOMATION', 512, 64, 1016); g.restore();
  }
  // MONEY IN: sönük halka (ödeme kaynağı bağlı değil)
  const pz = ek({ x: D.para.x, y: 5, z: D.para.z - 2 }), pr2 = ek({ x: D.para.x + 3.3, y: 5, z: D.para.z - 2 });
  g.strokeStyle = css(R.para, 0.45); g.lineWidth = 2; g.beginPath(); g.ellipse(pz.x, pz.y, Math.abs(pr2.x - pz.x), Math.abs(pr2.x - pz.x) * 0.35, 0, 0, Math.PI * 2); g.stroke();
  // durum ışıkları (uzaktan yakına): kurulu yeşil + hale · yarım amber · yok ve ölçülmedi sönük
  const isik = D.kalem.map((k) => ({ k, p: ek({ x: k.x, y: k.tepe + 0.24, z: k.z }) })).sort((a, b) => b.p.d - a.p.d);
  for (const { k, p } of isik) {
    if (p.d <= 0) continue;
    const r = Math.max(1.2, 70 / p.d);
    if (k.durum === 'VAR' || k.durum === 'YARIM') {
      const hr = r * (k.durum === 'VAR' ? 5 : 3.5), a = k.durum === 'VAR' ? 0.55 : 0.35;
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, hr);
      const c = parca(k.durum === 'VAR' ? R.yesil : R.amber).join(',');
      gr.addColorStop(0, `rgba(${c},${a * (1 - sis(p.d))})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, hr, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = css(k.durum === 'VAR' ? R.yesil : k.durum === 'YARIM' ? R.amber : R.kule);
    g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
  }
  window.__onKare = performance.now();
  document.documentElement.dataset.onKare = '1';
})();

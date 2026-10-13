// Karma 1 çekirdeği (assets/sahne-fabrika/cekirdek.js kopyası + Recla Beyni yeri): yerleşim + kamera uydurma + izdüşüm.
// Fark: beyinYeri() · kameraUydur kadraja beynin tepesini ve iki yanını da alır (ön kare ile 3B aynı kadraj).
// İki yerde aynı kaynaktan kullanılır: (1) sayfaya gömülü 2B ön kare (onizleme.src.js, ilk boyamada) ·
// (2) 3B sahne (fabrika.src.js). Aynı sayı → aynı kamera → ön kareden 3B'ye geçişte kayma yok.

export const HUCRE = 2.6, PAY = 1.6, ARA = 3.4, KOPRU = 18;
// Makine tepe yüksekliği (lamba yeri): 3B parça tablosuyla aynı
export const TEPE = { robot: 2.6, tool: 1.9, skill: 2.0, engine: 4.3, loop: 2.4, system: 2.75, workflow: 1.2, swarm: 1.85, belirsiz: 1.25 };

// Tek üretim hattı: önde Strategic Marketing (nişan), arkada AI Automation (makine), ufukta MONEY IN.
// Salonlar aşama sırasıyla yılan düzeninde; hat salondan salona kesintisiz akar.
export function yerlesimHesap(hat) {
  const tur = hat.turler, dur = hat.durumlar;
  const kalem = hat.kalem.map((k, i) => ({ i, id: k[0], kampus: k[1], evre: k[2], sira: k[3], tur: tur[k[4]], durum: dur[k[5]], ad: k[6] || '',
    yur: (hat.yurutme || [])[k[7]] || 'bekliyor', dalga: k[8] ?? null, huni: (hat.huniler || [])[k[9]] || '', izKalkti: k[10] === 1 }));
  for (const k of kalem) k.tepe = TEPE[k.tur];
  const bolgeler = {};
  for (const k of kalem) {
    const b = (bolgeler[k.kampus] ||= {});
    (b[k.evre] ||= []).push(k);
  }
  const salonlar = [], yol = [], bolge = {};
  const sutun = { SM: 4, AA: 5 };
  const sw = 5 * HUCRE + PAY * 2; // salon sütun genişliği (en çok 5 makine yan yana)
  let z = 0;
  for (const kampus of ['SM', 'AA']) {
    const evreler = Object.keys(bolgeler[kampus]).map(Number).sort((a, b) => a - b);
    const ss = sutun[kampus];
    const gen = ss * sw + (ss - 1) * ARA;
    const x0 = -gen / 2;
    const z0 = z;
    const satirlar = [];
    evreler.forEach((e, j) => { (satirlar[Math.floor(j / ss)] ||= []).push(e); });
    satirlar.forEach((evs, r) => {
      const olcu = evs.map((e) => {
        const n = bolgeler[kampus][e].length;
        const cols = Math.min(5, Math.max(2, Math.ceil(Math.sqrt(n * 1.6))));
        return { e, n, cols, rows: Math.ceil(n / cols) };
      });
      const derin = Math.max(...olcu.map((o) => o.rows)) * HUCRE + PAY * 2;
      olcu.forEach((o, c) => {
        const cc = r % 2 === 0 ? c : ss - 1 - c; // yılan sırası
        const w = o.cols * HUCRE + PAY * 2, d = o.rows * HUCRE + PAY * 2;
        const cx = x0 + cc * (sw + ARA) + sw / 2;
        const cz = -(z + derin / 2);
        const s = { kampus, evre: o.e, cx, cz, w, d, kalem: bolgeler[kampus][o.e].sort((a, b) => a.sira - b.sira) };
        s.kalem.forEach((k, q) => {
          k.x = cx - w / 2 + PAY + (q % o.cols) * HUCRE + HUCRE / 2;
          k.z = cz - d / 2 + PAY + Math.floor(q / o.cols) * HUCRE + HUCRE / 2;
          k.salon = s;
        });
        salonlar.push(s);
        // salonun önünden girip arkasından çıkan hat noktası (salonlar arası koridorda)
        yol.push({ x: cx, y: 0.55, z: -(z - ARA / 2) });
        yol.push({ x: cx, y: 0.55, z: -(z + derin + ARA / 2) });
      });
      z += derin + ARA;
    });
    bolge[kampus] = { x0, x1: x0 + gen, zOn: -z0, zArka: -z };
    z += KOPRU;
  }
  const para = { x: 0, y: 0, z: -(z + 4) };
  yol.push({ x: 0, y: 0.55, z: -(z - KOPRU / 2) });
  yol.push({ x: 0, y: 0.55, z: para.z + 4 });
  const kutu = { min: { x: Infinity, y: 0, z: Infinity }, max: { x: -Infinity, y: 4, z: -Infinity } };
  const genis = (x, z) => { kutu.min.x = Math.min(kutu.min.x, x); kutu.max.x = Math.max(kutu.max.x, x); kutu.min.z = Math.min(kutu.min.z, z); kutu.max.z = Math.max(kutu.max.z, z); };
  for (const s of salonlar) { genis(s.cx - s.w / 2, s.cz - s.d / 2); genis(s.cx + s.w / 2, s.cz + s.d / 2); }
  genis(para.x, para.z);
  return { kalem, salonlar, yol, bolge, para, kutu };
}

// Recla Beyni: MONEY IN ufkunun üstünde süzülür (yerden yüksek, toplayıcının arkasında); ölçek s = birim beyin → dünya
export function beyinYeri(D) { return { x: 0, y: 21, z: D.para.z - 12, s: 17 }; }

// Bakış: konum p'den hedef b'ye, yukarı (0,1,0); three.js lookAt + PerspectiveCamera.project ile aynı sonuç
export function bakis(p, b, fovDerece, en) {
  let fx = b.x - p.x, fy = b.y - p.y, fz = b.z - p.z;
  const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; // sağ = f × yukarı
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;                    // yukarı = sağ × f
  const t = Math.tan(fovDerece * Math.PI / 360);
  return (q) => {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z;
    const zc = dx * fx + dy * fy + dz * fz;
    return { x: (dx * rx + dz * rz) / (zc * t * en), y: (dx * ux + dy * uy + dz * uz) / (zc * t), d: zc };
  };
}

// Kadraj: SM ön kenarı + MONEY IN, başlık (ust) ile alt bilgi (alt) arasına sığana dek uzaklaş (NDC)
export function kameraUydur(D, fovDerece, en, ust, alt, dik) {
  const K = D.kutu, boyZ = K.max.z - K.min.z;
  const on = D.bolge.SM, gen = Math.max(...Object.values(D.bolge).map((b) => b.x1 - b.x0));
  const B = beyinYeri(D);
  const noktalar = [{ x: on.x0, y: 0, z: on.zOn + 2 + gen / 8 }, { x: on.x1, y: 0, z: on.zOn + 2 + gen / 8 }, { x: D.para.x, y: 5, z: D.para.z - 6 },
    { x: B.x, y: B.y + 0.8 * B.s, z: B.z }, { x: B.x - 0.72 * B.s, y: B.y, z: B.z }, { x: B.x + 0.72 * B.s, y: B.y, z: B.z }];
  const el = dik ? 0.78 : 0.62; // yükseklik açısı (radyan)
  const yon = dik ? 0 : 0.95;    // yatay ekranda çapraz bakış: uzun hat genişliğe yayılır
  for (let d = 40; d < 900; d += 4) {
    for (const f of dik ? [0.42, 0.38, 0.46, 0.34, 0.5] : [0.5, 0.46, 0.54, 0.42, 0.58]) {
      const b = { x: 0, y: 0, z: K.max.z - boyZ * f };
      const p = { x: Math.sin(yon) * Math.cos(el) * d, y: Math.sin(el) * d, z: b.z + Math.cos(yon) * Math.cos(el) * d };
      const pr = bakis(p, b, fovDerece, en);
      // fabrika noktaları başlığın %80'ine dek girebilir (orijinal kural); beyin başlığın tamamen altında kalır
      if (noktalar.every((q, i) => { const v = pr(q); return v.x > -1.02 && v.x < 1.02 && v.y < (i >= 3 ? ust - 0.12 : ust) && v.y > alt; })) return { son: p, bak: b };
    }
  }
  return { son: { x: 0, y: boyZ, z: K.max.z + boyZ * 0.5 }, bak: { x: 0, y: 0, z: (K.min.z + K.max.z) / 2 } };
}

// Ekrandaki başlık/alt bilgi payı (NDC); ön kare ve 3B aynı fonksiyonu kullanır
export function paylar(belge, yuk) {
  const u = belge.querySelector('.ust'), a = belge.querySelector('.alt');
  return { ust: 1 - 2 * ((u ? u.getBoundingClientRect().height : 0) * 0.8) / yuk, alt: -1 + 2 * ((a ? a.getBoundingClientRect().height : 0) * 0.75) / yuk };
}
export const fovSec = (en, yuk) => (en < yuk ? 60 : 44);

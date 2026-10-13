// Karma 1 · Recla Fabrikası + Recla Beyni tek sahnede (assets/sahne-fabrika/fabrika.src.js kopyası; paket: assets/landing-karma-ust/_kur/kur.sh).
// Beyin MONEY IN ufkunun üstünde süzülür (beyin3.js). Son 60 dk'da gerçek hareket varsa robot düğümünden hatta ışık iner:
// hedef = o robotun kayıt yazdığı kalem (robot-bag.json: uretim-hatti.json log alanı → Robotlar/<rol>/); bağlı kalem yoksa hattın girişi.
// Hareket yoksa ışık yok. Fabrika kaynağının kalanı aynı.
// Her bina/makine/ışık gerçek kayıttan: hat.json (521 kalem, uretim-hatti.json'dan basılır) ·
// /robots/anlik.json (son 60 dakikanın dakikalık çağrı sayısı) · /robots/sayac.json (toplamlar).
// Veri yoksa akış durur ve sahne "akış durdu" der; sahte canlılık yok. reduced-motion'da hareket 0.
// three.js r0.186.1 (MIT) · WebGPU varsa WebGPU, yoksa WebGL2 (WebGPURenderer kendi seçer; ?gl=1 WebGL2'yi zorlar).
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { yerlesimHesap, kameraUydur, paylar, fovSec } from '../sahne-fabrika/cekirdek.js';
import { beyinVeri, olaylarKur, beyinNesne, RENK } from './beyin3.js';

const T0 = performance.now();
const IZ = { modul: Math.round(T0) };
const Q = new URLSearchParams(location.search);
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('durgun');
const OLC = Q.has('olc');
const $ = (s) => document.querySelector(s);
const sayi = (n) => Number(n).toLocaleString('tr-TR');

// ---- tohum: hat sürümünden (hat.json "tohum") ----
function rngYap(t) {
  let a = t >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const TUR_TR = { robot: 'robot', tool: 'araç', skill: 'beceri', engine: 'motor', loop: 'döngü', system: 'sistem', workflow: 'iş akışı', swarm: 'sürü', belirsiz: 'sınıfsız' };
const DURUM_TR = { VAR: 'kurulu', YARIM: 'yarım', YOK: 'yok' };
const YUR_TR = { bekliyor: 'bekliyor', kosuyor: 'koşuyor', 'elle-1': 'elle bir kez yapıldı', denetlendi: 'denetlendi', kapida: 'kapıda', kapali: 'kapandı' };
const KAMPUS_TR = { SM: 'Strategic Marketing', AA: 'AI Automation' };

// Renkler: zemin koyu sıcak; yeşil #34C759 = Recla "kurulu" (logo pili ile aynı anlam); amber = yarım; yok = sönük.
const R = {
  zemin: 0x0d0d0c, sis: 0x0d0d0c, doseme: 0x161614, salon: 0x1d1c1a, duvar: 0x2b2a27, kiris: 0x34332f,
  govde: 0xcfc9bb, govdeYok: 0x45433f, yesil: 0x34c759, amber: 0xf0a43a, sonuk: 0x1a1918,
  hat: 0x3a3833, kablo: 0x6b5f52, para: 0xc85a3a, nabiz: 0xfff1d6, hata: 0xff5a4e,
};

async function jsonAl(yollar, canli = true) {
  for (const y of yollar) {
    try {
      const sinir = new AbortController(); const zs = setTimeout(() => sinir.abort(), 8000);
      const r = await fetch(y, canli ? { cache: 'no-store', signal: sinir.signal } : { signal: sinir.signal });
      clearTimeout(zs);
      if (r.ok) return await r.json();
    } catch (_) { /* sonraki yol */ }
  }
  return null;
}

// ---------------- veri ----------------
const hatP = (() => { try { const g = document.getElementById('hat-veri'); if (g && g.textContent.trim()) return Promise.resolve(JSON.parse(g.textContent)); } catch (_) { /* dosyaya düş */ } return jsonAl(['/assets/sahne-fabrika/hat.json'], false); })();
const anlikP = jsonAl(['/robots/anlik.json', 'https://recla.app/robots/anlik.json']);
const sayacP = jsonAl(['/robots/sayac.json', 'https://recla.app/robots/sayac.json']);
const hareketP = jsonAl(['/robots/hareket.json', 'https://recla.app/robots/hareket.json']);
const kadroP = jsonAl(['/assets/sahne-beyin/kadro.json'], false);
const odulP = jsonAl(['/assets/sahne-beyin/odul.json']);
const bagP = jsonAl(['/assets/landing-karma-ust/robot-bag.json'], false);

// ---------------- sahne kurulumu ----------------
const tuval = $('#sahne');
const renderer = new THREE.WebGPURenderer({ canvas: tuval, antialias: true, forceWebGL: Q.has('gl') });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.NoToneMapping;
const sahne = new THREE.Scene();
sahne.background = new THREE.Color(R.zemin);
sahne.fog = new THREE.Fog(R.sis, 120, 420);
const kamera = new THREE.PerspectiveCamera(fovSec(innerWidth, innerHeight), innerWidth / innerHeight, 0.5, 900);
sahne.add(new THREE.HemisphereLight(0xfff3e0, 0x1a1712, 1.6));
const gunes = new THREE.DirectionalLight(0xffffff, 1.4);
gunes.position.set(-60, 120, 80);
sahne.add(gunes);

const kontrol = new OrbitControls(kamera, tuval);
kontrol.enableDamping = !AZ_HAREKET;
kontrol.dampingFactor = 0.08;
kontrol.maxPolarAngle = Math.PI * 0.46;
kontrol.minDistance = 12;
kontrol.maxDistance = 420;
kontrol.enabled = false;

function dokuYaz(w, h, ciz) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const haleDoku = dokuYaz(64, 64, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});

function logoDoku() {
  // Recla'nın tek robot görüntüsü: /prototip/recla-logo-ana.svg (marka/logo-ana ile md5 aynı). Elle çizim yok.
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(dokuYaz(256, 256, (g, w) => g.drawImage(im, 0, 0, w, w)));
    im.onerror = () => ok(null);
    im.src = '/prototip/recla-logo-ana.svg';
  });
}

// ---------------- yerleşim (çekirdek.js; ön kareyle aynı) ----------------
const V = (o) => new THREE.Vector3(o.x, o.y, o.z);
function yerlesim(hat) {
  const D = yerlesimHesap(hat);
  const kutu = new THREE.Box3(V(D.kutu.min), V(D.kutu.max));
  return { ...D, hatlar: { HAT: { yol: D.yol.map(V) } }, para: V(D.para), kutu };
}

// ---------------- örnekleme (instancing) yardımcıları ----------------
const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), QQ = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
function ornek(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  m.count = n;
  m.frustumCulled = false;
  sahne.add(m);
  return m;
}
function koy(m, i, x, y, z, sx, sy, sz, ry = 0, rx = 0) {
  P.set(x, y, z); S.set(sx, sy, sz); E.set(rx, ry, 0); QQ.setFromEuler(E);
  M.compose(P, QQ, S); m.setMatrixAt(i, M);
}
// Az gölgelendirici = hızlı ilk kare: üç ortak malzeme, renk her örnekte (instanceColor).
const LAMBERT = new THREE.MeshLambertMaterial({ color: 0xffffff });
const DUZ = new THREE.MeshBasicMaterial({ color: 0xffffff });
const PARLAK = new THREE.MeshBasicMaterial({ color: 0xffffff, map: haleDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
function boya(m, renk) { for (let i = 0; i < m.count; i++) m.setColorAt(i, C.set(renk)); m.instanceColor.needsUpdate = true; return m; }
function tek(geo, mat, renk, x, y, z, rx = 0) { const m = ornek(geo, mat, 1); koy(m, 0, x, y, z, 1, 1, 1, 0, rx); return boya(m, renk); }

const G = {
  kutu: new THREE.BoxGeometry(1, 1, 1),
  silindir: new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1),
  silindirIs: new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1),
  kure: new THREE.SphereGeometry(0.5, 12, 8),
  simit: new THREE.TorusGeometry(0.7, 0.12, 10, 36),
  duzlem: new THREE.PlaneGeometry(1, 1),
};

function durumRenk(d, govde = false) {
  if (govde) return C.set(d === 'YOK' ? R.govdeYok : R.govde);
  return C.set(d === 'VAR' ? R.yesil : d === 'YARIM' ? R.amber : R.sonuk);
}

// ---------------- kurulum ----------------
let DUNYA = null;
const haleler = [];   // {m, i, x, y, z, s}
let logoMesh = null, logoKonum = [];
let nabizMesh = null;
let secimHalka = null;
let kablo = null, secKablo = null, sonBilgi = null;

function kur(hat, logo) {
  const D = yerlesim(hat);
  DUNYA = D;
  const rnd = rngYap(hat.tohum);
  const { kalem, salonlar } = D;

  // zemin: döşeme + ızgara
  const izgara = dokuYaz(256, 256, (g, w) => {
    g.fillStyle = '#121211'; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(255,240,220,.07)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, w); g.stroke(); g.beginPath(); g.moveTo(0, i * w / 8); g.lineTo(w, i * w / 8); g.stroke(); }
  });
  izgara.wrapS = izgara.wrapT = THREE.RepeatWrapping;
  izgara.repeat.set(60, 60);
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ map: izgara }));
  zemin.rotation.x = -Math.PI / 2; zemin.position.set(0, -0.02, D.kutu.getCenter(P).z);
  sahne.add(zemin);

  // bölge yazıları (yerde, her bölgenin önünde)
  for (const kampus of ['SM', 'AA']) {
    const B = D.bolge[kampus];
    const w = B.x1 - B.x0;
    const yazi = dokuYaz(1024, 128, (g, cw, ch) => {
      g.fillStyle = 'rgba(255,244,228,.8)';
      g.font = '700 84px -apple-system, "SF Pro Display", system-ui, sans-serif';
      g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText(KAMPUS_TR[kampus].toUpperCase(), cw / 2, ch / 2, cw - 8);
    });
    const p = new THREE.Mesh(G.duzlem, new THREE.MeshBasicMaterial({ map: yazi, transparent: true, depthWrite: false }));
    p.rotation.x = -Math.PI / 2;
    p.scale.set(w, w / 8, 1);
    p.position.set((B.x0 + B.x1) / 2, 0.03, B.zOn + 2 + w / 16);
    sahne.add(p);
  }

  // salonlar: taban plakası, alçak duvarlar, direkler, çatı kirişleri, tavan ışık şeridi (VAR oranı kadar yanar)
  const taban = ornek(G.kutu, LAMBERT, salonlar.length);
  const duvar = ornek(G.kutu, LAMBERT, salonlar.length * 4);
  const direk = ornek(G.kutu, LAMBERT, salonlar.length * 4);
  let kirisSay = 0; for (const s of salonlar) kirisSay += Math.max(2, Math.floor(s.d / 1.3));
  const kiris = ornek(G.kutu, LAMBERT, kirisSay + salonlar.length * 2);
  const serit = ornek(G.kutu, DUZ, salonlar.length);
  boya(taban, R.salon); boya(duvar, R.duvar); boya(direk, R.kiris); boya(kiris, R.kiris);
  let ki = 0;
  salonlar.forEach((s, i) => {
    const H = 3.6 + rnd() * 1.2;
    s.H = H;
    koy(taban, i, s.cx, 0.12, s.cz, s.w, 0.24, s.d);
    koy(duvar, i * 4, s.cx, 0.45, s.cz - s.d / 2, s.w, 0.9, 0.18);
    koy(duvar, i * 4 + 1, s.cx, 0.45, s.cz + s.d / 2, s.w, 0.9, 0.18);
    koy(duvar, i * 4 + 2, s.cx - s.w / 2, 0.45, s.cz, 0.18, 0.9, s.d);
    koy(duvar, i * 4 + 3, s.cx + s.w / 2, 0.45, s.cz, 0.18, 0.9, s.d);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], j) => koy(direk, i * 4 + j, s.cx + a * s.w / 2, H / 2, s.cz + b * s.d / 2, 0.3, H, 0.3));
    const nk = Math.max(2, Math.floor(s.d / 1.3));
    for (let k = 0; k < nk; k++) koy(kiris, ki++, s.cx, H, s.cz - s.d / 2 + (k + 0.5) * s.d / nk, s.w, 0.12, 0.12);
    koy(kiris, ki++, s.cx - s.w / 2, H, s.cz, 0.16, 0.16, s.d);
    koy(kiris, ki++, s.cx + s.w / 2, H, s.cz, 0.16, 0.16, s.d);
    const oran = s.kalem.filter((k) => k.durum === 'VAR').length / s.kalem.length;
    s.oran = oran;
    koy(serit, i, s.cx, H - 0.1, s.cz, s.w * 0.86, 0.06, 0.22);
    serit.setColorAt(i, C.set(0xfff4e0).multiplyScalar(0.08 + 0.92 * oran));
  });

  // makineler: her tür kendi parçalarından; gövde rengi durumdan, lamba ışığı durumdan
  const turGrup = {};
  for (const k of kalem) (turGrup[k.tur] ||= []).push(k);
  const PARCA = {
    robot: [
      { g: 'silindir', s: [1.1, 0.35, 1.1], y: 0.42, r: 'govde' },
      { g: 'silindirIs', s: [0.12, 0.9, 0.12], y: 1.0, r: 'govde' },
    ],
    tool: [
      { g: 'kutu', s: [1.5, 0.8, 1.0], y: 0.64, r: 'govde' },
      { g: 'kutu', s: [0.6, 0.55, 0.6], y: 1.3, x: 0.3, r: 'govde' },
      { g: 'kutu', s: [0.9, 0.08, 0.04], y: 0.8, z: 0.52, r: 'lamba' },
    ],
    skill: [
      { g: 'silindir', s: [1.2, 1.3, 1.2], y: 0.9, r: 'govde' },
      { g: 'simit', s: [0.86, 0.86, 0.86], y: 1.58, rx: Math.PI / 2, r: 'lamba' },
    ],
    engine: [
      { g: 'kutu', s: [1.3, 2.3, 1.3], y: 1.39, r: 'govde' },
      { g: 'silindirIs', s: [0.36, 1.4, 0.36], y: 3.2, x: 0.35, z: 0.3, r: 'govde' },
      { g: 'kutu', s: [1.32, 0.09, 0.9], y: 1.0, r: 'lamba' },
      { g: 'kutu', s: [1.32, 0.09, 0.9], y: 1.6, r: 'lamba' },
      { g: 'kutu', s: [1.32, 0.09, 0.9], y: 2.2, r: 'lamba' },
    ],
    loop: [
      { g: 'kutu', s: [1.2, 0.3, 0.5], y: 0.39, r: 'govde' },
      { g: 'simit', s: [1, 1, 1], y: 1.3, r: 'lamba' },
    ],
    system: [
      { g: 'kutu', s: [2.0, 1.6, 2.0], y: 1.04, r: 'govde' },
      { g: 'kutu', s: [2.02, 0.1, 1.5], y: 0.8, r: 'lamba' },
      { g: 'kutu', s: [1.5, 0.1, 2.02], y: 1.25, r: 'lamba' },
      { g: 'kutu', s: [1.2, 0.5, 1.2], y: 2.1, r: 'govde' },
    ],
    workflow: [
      { g: 'kutu', s: [2.1, 0.32, 0.7], y: 0.6, r: 'govde' },
      { g: 'kutu', s: [2.1, 0.06, 0.5], y: 0.79, r: 'lamba' },
      { g: 'kutu', s: [0.16, 0.5, 0.16], y: 0.4, x: -0.8, r: 'govde' },
      { g: 'kutu', s: [0.16, 0.5, 0.16], y: 0.4, x: 0.8, r: 'govde' },
    ],
    swarm: Array.from({ length: 9 }, (_, j) => ({ g: 'kutu', s: [0.42, 0.42, 0.42], y: 0.5 + (j % 3) * 0.5, x: ((j % 3) - 1) * 0.55, z: (Math.floor(j / 3) - 1) * 0.55, r: j === 4 ? 'lamba' : 'govde' })),
    belirsiz: [{ g: 'kutu', s: [0.7, 0.7, 0.7], y: 0.59, r: 'govde' }],
  };
  const matGovde = LAMBERT, matLamba = DUZ;
  for (const [tur, ks] of Object.entries(turGrup)) {
    for (const p of PARCA[tur]) {
      const m = ornek(G[p.g], p.r === 'lamba' ? matLamba : matGovde, ks.length);
      ks.forEach((k, i) => {
        const yon = k.yon ??= Math.floor(rnd() * 4) * Math.PI / 2;
        const ox = (p.x || 0) * Math.cos(yon) + (p.z || 0) * Math.sin(yon);
        const oz = -(p.x || 0) * Math.sin(yon) + (p.z || 0) * Math.cos(yon);
        koy(m, i, k.x + ox, p.y + 0.24, k.z + oz, p.s[0], p.s[1], p.s[2], yon, p.rx || 0);
        m.setColorAt(i, p.r === 'lamba' ? durumRenk(k.durum) : durumRenk(k.durum, true));
      });
      m.instanceColor.needsUpdate = true;
      (m.userData.parca = true);
    }
  }

  // durum lambası + hale: her kalemin tepesinde; VAR yeşil, YARIM amber, YOK sönük (hale yok)
  const lamba = ornek(G.kure, matLamba, kalem.length);
  const yanan = kalem.filter((k) => k.durum !== 'YOK');
  const hale = ornek(G.duzlem, PARLAK, yanan.length);
  const TEPE = { robot: 2.6, tool: 1.9, skill: 2.0, engine: 4.3, loop: 2.4, system: 2.75, workflow: 1.2, swarm: 1.85, belirsiz: 1.25 };
  kalem.forEach((k, i) => {
    k.tepe = TEPE[k.tur];
    koy(lamba, i, k.x, k.tepe, k.z, 0.26, 0.26, 0.26);
    lamba.setColorAt(i, durumRenk(k.durum));
  });
  yanan.forEach((k, i) => {
    const s = k.durum === 'VAR' ? 2.1 : 1.4;
    haleler.push({ i, x: k.x, y: k.tepe, z: k.z, s });
    hale.setColorAt(i, durumRenk(k.durum).multiplyScalar(k.durum === 'VAR' ? 0.9 : 0.55));
  });
  hale.userData.hale = true;
  DUNYA.hale = hale;

  const yuruyen = kalem.filter((k) => k.yur !== 'bekliyor');
  if (yuruyen.length) {
    const yh = ornek(new THREE.TorusGeometry(1.15, 0.06, 6, 40), DUZ, yuruyen.length);
    // halka rengi yürütme durumundan: koşuyor amber · elle bir kez beyaz · denetlendi yeşil · kapıda sıcak turuncu · kapandı sönük gri (kilitli)
    const YR = { kosuyor: R.amber, 'elle-1': 0xfff1d6, denetlendi: R.yesil, kapida: R.para, kapali: 0x5a5852 };
    yuruyen.forEach((k, i) => { koy(yh, i, k.x, 0.32, k.z, 1, 1, 1, 0, Math.PI / 2); yh.setColorAt(i, C.set(YR[k.yur] ?? 0xfff1d6)); });
    yh.instanceColor.needsUpdate = true;
  }

  // robotlar: tek logo dosyası, kameraya dönük pano
  const robotlar = kalem.filter((k) => k.tur === 'robot');
  if (logo) {
    logoMesh = ornek(G.duzlem, new THREE.MeshBasicMaterial({ map: logo, transparent: true, alphaTest: 0.05, fog: true }), robotlar.length);
    robotlar.forEach((k, i) => {
      logoKonum.push({ x: k.x, y: 1.75, z: k.z });
      logoMesh.setColorAt(i, C.set(k.durum === 'YOK' ? 0x5a5852 : 0xffffff));
    });
  }

  // üretim hattı: salondan salona taşıyıcı (her bölgede yılan sırası) → MONEY IN toplayıcı
  const parca = D.hatlar.HAT.yol.length - 1;
  const tasiyici = boya(ornek(G.kutu, LAMBERT, parca * 2), R.hat);
  let ti = 0;
  for (const k of ['HAT']) {
    const y = D.hatlar[k].yol;
    const uz = [0];
    for (let j = 1; j < y.length; j++) {
      const a = y[j - 1], b = y[j];
      const L = a.distanceTo(b);
      uz.push(uz[j - 1] + L);
      const ang = Math.atan2(b.x - a.x, b.z - a.z);
      koy(tasiyici, ti++, (a.x + b.x) / 2, 0.45, (a.z + b.z) / 2, 0.7, 0.16, L + 0.7, ang);
      koy(tasiyici, ti++, (a.x + b.x) / 2, 0.2, (a.z + b.z) / 2, 0.2, 0.4, L, ang);
    }
    D.hatlar[k].uz = uz;
  }

  // MONEY IN toplayıcı: gerçek ödeme olayı bağlı değil → ışık sönük (yalnız gerçek olayda yanar)
  const pz = D.para;
  const kule = tek(new THREE.CylinderGeometry(3.2, 4.2, 5, 40, 1, false), LAMBERT, 0x24221f, pz.x, 2.5, pz.z - 2);
  tek(new THREE.TorusGeometry(3.3, 0.14, 12, 64), DUZ, new THREE.Color(R.para).multiplyScalar(0.35), pz.x, 5.05, pz.z - 2, Math.PI / 2);
  DUNYA.paraKule = kule;
  const paraYazi = dokuYaz(512, 96, (g, w, h) => {
    g.fillStyle = 'rgba(232,140,110,.85)'; g.font = '700 64px -apple-system, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillText('MONEY IN', w / 2, h / 2);
  });
  const py = new THREE.Mesh(G.duzlem, new THREE.MeshBasicMaterial({ map: paraYazi, transparent: true, depthWrite: false }));
  py.rotation.x = -Math.PI / 2; py.scale.set(14, 2.6, 1); py.position.set(pz.x, 0.04, pz.z + 5.5); sahne.add(py);

  // SM ↔ AA bağları: hat.json "bag" (379 gerçek eşleme) → tavandan geçen kablo kavisleri
  const kb = [];
  const ra = new THREE.Color(), rb = new THREE.Color();
  const kRenk = [];
  for (const [a, b] of hat.bag) {
    const A = kalem[a], B = kalem[b];
    const h = 4 + Math.abs(A.x - B.x) * 0.07;
    const p0 = new THREE.Vector3(A.x, A.tepe, A.z), p2 = new THREE.Vector3(B.x, B.tepe, B.z);
    const p1 = new THREE.Vector3((A.x + B.x) / 2, h + Math.max(A.salon.H, B.salon.H), (A.z + B.z) / 2);
    const egri = new THREE.QuadraticBezierCurve3(p0, p1, p2).getPoints(18);
    const ikiVar = A.durum === 'VAR' && B.durum === 'VAR';
    ra.set(ikiVar ? R.yesil : R.kablo).multiplyScalar(ikiVar ? 0.14 : 0.05);
    for (let j = 1; j < egri.length; j++) { kb.push(egri[j - 1], egri[j]); kRenk.push(ra.r, ra.g, ra.b, ra.r, ra.g, ra.b); }
    (A.kablo ||= []).push(egri); (B.kablo ||= []).push(egri);
  }
  const kg = new THREE.BufferGeometry().setFromPoints(kb);
  kg.setAttribute('color', new THREE.Float32BufferAttribute(kRenk, 3));
  kablo = new THREE.LineSegments(kg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
  sahne.add(kablo);

  // nabızlar (gerçek çağrı akışı) ve seçim halkası
  nabizMesh = ornek(G.duzlem, PARLAK, 600);
  nabizMesh.count = 0;
  secimHalka = tek(new THREE.TorusGeometry(1.35, 0.07, 8, 48), DUZ, 0xffffff, 0, 0, 0, Math.PI / 2);
  secimHalka.visible = false;

  // dokunma için görünmez kutular
  const vekil = new THREE.InstancedMesh(G.kutu, new THREE.MeshBasicMaterial(), kalem.length);
  kalem.forEach((k, i) => koy(vekil, i, k.x, k.tepe / 2, k.z, 2.2, k.tepe + 0.6, 2.2));
  vekil.updateMatrixWorld(true);
  vekil.computeBoundingSphere();
  DUNYA.vekil = vekil;

  // kuruluş: kalemler üretim sırasıyla yerden yükselir (yalnız ilk açılışta; reduced-motion'da yok)
  DUNYA.parcalar = sahne.children.filter((o) => o.isInstancedMesh && o.userData.parca);
  return D;
}

// ---------------- kamera ----------------
function kameraPozlari() {
  // ön kareyle aynı kadraj (çekirdek.js kameraUydur)
  const { ust, alt } = paylar(document, innerHeight);
  const k = kameraUydur(DUNYA, kamera.fov, kamera.aspect, ust, alt, innerWidth < innerHeight);
  const son = V(k.son), bak = V(k.bak);
  const bas = son.clone(); // ön kareyle aynı kadrajdan başlar: geçişte çift görüntü yok; giriş = makinelerin üretim sırasıyla yükselişi
  return { bas, son, bak, basBak: bak.clone() };
}

// ---------------- akış: anlik.json dakikaları → nabız ----------------
const AKIS = { dakika: [], durdu: true, toplam: 0, hata: 0, simdi: null };
function akisKur(anlik) {
  if (!anlik || !Array.isArray(anlik.dakika)) return;
  const dk = new Map();
  for (const [z, sinif, , n] of anlik.dakika) {
    const d = dk.get(z) || { cagri: 0, hata: 0 };
    if (sinif === 'H3') d.cagri += n;      // H3 = her çağrı
    if (sinif === 'H4') d.hata += n;       // H4 = hata ya da ret
    dk.set(z, d);
  }
  AKIS.dakika = [...dk.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([z, d]) => ({ z, ...d }));
  AKIS.toplam = AKIS.dakika.reduce((a, d) => a + d.cagri, 0);
  AKIS.hata = AKIS.dakika.reduce((a, d) => a + d.hata, 0);
  AKIS.simdi = new Date(anlik.simdi || anlik.olcum_zamani);
  const yas = (Date.now() - AKIS.simdi.getTime()) / 60000;
  AKIS.durdu = !(AKIS.toplam > 0 && yas < 20);
}

const nabizlar = []; // {k, t, hata}
let tekrarT = 0, birikim = 0, dkNo = -1, dkSay = 0;
function akisAdim(dt) {
  if (AKIS.durdu || !DUNYA) return;
  // 1 gerçek dakika = 1 saniye; 60 dk sonra döngü başa sarar (her dakika yeni ölçüm gelir)
  tekrarT += dt;
  const n = AKIS.dakika.length;
  const j = Math.floor(tekrarT) % n;
  const d = AKIS.dakika[j];
  birikim += Math.min(d.cagri, 90) * dt;
  if (j !== dkNo) { dkNo = j; dkSay = 0; }
  const oran = d.cagri ? d.hata / d.cagri : 0;
  while (birikim >= 1 && nabizlar.length < 580) {
    birikim -= 1;
    // o dakikanın hata/ret oranı kadar nabız kırmızı (sıralı, rastgele değil)
    const hata = Math.floor((dkSay + 1) * oran) > Math.floor(dkSay * oran);
    dkSay++;
    nabizlar.push({ k: 'HAT', t: 0, hata });
  }
  const HIZ = DUNYA.hatlar.HAT.uz[DUNYA.hatlar.HAT.uz.length - 1] / 12; // hattın başından MONEY IN'e 12 sn
  const olcek = THREE.MathUtils.clamp(kamera.position.y / 45, 1, 2.2);
  for (let i = nabizlar.length - 1; i >= 0; i--) {
    const p = nabizlar[i];
    p.t += dt * HIZ;
    const uz = DUNYA.hatlar[p.k].uz;
    if (p.t >= uz[uz.length - 1]) nabizlar.splice(i, 1);
  }
  nabizMesh.count = nabizlar.length;
  nabizlar.forEach((p, i) => {
    const h = DUNYA.hatlar[p.k], uz = h.uz, y = h.yol;
    let s = 1; while (s < uz.length - 1 && uz[s] < p.t) s++;
    const a = y[s - 1], b = y[s];
    const f = (p.t - uz[s - 1]) / (uz[s] - uz[s - 1] || 1);
    const boy = 1.1 * olcek; P.set(a.x + (b.x - a.x) * f, 0.7 + boy / 2, a.z + (b.z - a.z) * f); S.setScalar(boy); M.compose(P, kamera.quaternion, S); nabizMesh.setMatrixAt(i, M);
    nabizMesh.setColorAt(i, C.set(p.hata ? R.hata : R.nabiz).multiplyScalar(0.85));
  });
  nabizMesh.instanceMatrix.needsUpdate = true;
  if (nabizMesh.instanceColor) nabizMesh.instanceColor.needsUpdate = true;
}
const saatYaz = (t) => t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

// ---------------- panolar (hale + logo) kameraya döner ----------------
function panolar() {
  const q = kamera.quaternion;
  const o = THREE.MathUtils.clamp(kamera.position.y / 45, 1, 2.2);
  if (DUNYA.hale) {
    haleler.forEach((h, i) => { P.set(h.x, h.y, h.z); S.setScalar(h.s * o); M.compose(P, q, S); DUNYA.hale.setMatrixAt(i, M); });
    DUNYA.hale.instanceMatrix.needsUpdate = true;
  }
  if (BEYIN.dugumMesh) beyinPano(q);
  if (logoMesh) {
    logoKonum.forEach((l, i) => { P.set(l.x, l.y + 0.24, l.z); S.set(1.5, 1.5, 1.5); M.compose(P, q, S); logoMesh.setMatrixAt(i, M); });
    logoMesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------- dokunma ----------------
const isin = new THREE.Raycaster(), fare = new THREE.Vector2();
let basla = null;
tuval.addEventListener('pointerdown', (e) => { basla = { x: e.clientX, y: e.clientY, t: performance.now() }; });
tuval.addEventListener('pointerup', (e) => {
  if (!basla || !DUNYA) return;
  const tik = Math.hypot(e.clientX - basla.x, e.clientY - basla.y) < 8 && performance.now() - basla.t < 500;
  basla = null;
  if (!tik) return;
  fare.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  isin.setFromCamera(fare, kamera);
  // aday: ışının değdiği kalemler + ekranda dokunuşa 28 px yakın her kalem; en yakın ekran merkezi kazanır
  // (uzak görünümde öndeki uzun makine arkadakini örtmesin; ışının kaçtığı küçük kalem de yakalansın)
  const adaylar = new Set(isin.intersectObject(DUNYA.vekil, false).map((v) => v.instanceId));
  const tx = e.clientX, ty = e.clientY, Q3 = new THREE.Vector3();
  let en = null, enD = Infinity;
  DUNYA.kalem.forEach((k, i) => {
    Q3.set(k.x, k.tepe / 2, k.z).project(kamera);
    if (Q3.z > 1) return;
    const d = Math.hypot((Q3.x + 1) / 2 * innerWidth - tx, (1 - Q3.y) / 2 * innerHeight - ty);
    if ((adaylar.has(i) || d < 28) && d < enD) { enD = d; en = k; }
  });
  // beyindeki robot düğümü: 26 px içinde ve kalemden yakınsa robot kartı
  let rb = null, rbD = 26;
  if (BEYIN.B) for (const dg of BEYIN.B.dugumler) {
    const w = dugumDunya(dg, Q3).project(kamera); if (w.z > 1) continue;
    const d = Math.hypot((w.x + 1) / 2 * innerWidth - tx, (1 - w.y) / 2 * innerHeight - ty);
    if (d < rbD && d < enD) { rbD = d; rb = dg; }
  }
  if (rb) robotSec(rb); else sec(en);
});

let secili = null;
function sec(k) {
  secili = k; BEYIN.secili = null;
  const kart = $('#kart');
  if (!k) { kart.hidden = true; secimHalka.visible = false; if (secKablo) { sahne.remove(secKablo); secKablo = null; } ciz(); return; }
  secimHalka.visible = true;
  if (secKablo) { sahne.remove(secKablo); secKablo.geometry.dispose(); secKablo = null; }
  if (k.kablo) {
    const pts = []; for (const e of k.kablo) for (let j = 1; j < e.length; j++) pts.push(e[j - 1], e[j]);
    secKablo = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xfff1d6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sahne.add(secKablo);
  }
  koy(secimHalka, 0, k.x, 0.3, k.z, 1, 1, 1, 0, Math.PI / 2); secimHalka.instanceMatrix.needsUpdate = true;
  secimHalka.setColorAt(0, C.set(k.durum === 'VAR' ? R.yesil : k.durum === 'YARIM' ? R.amber : 0x8a867d)); secimHalka.instanceColor.needsUpdate = true;
  const evreAd = (window.__evreAd || {})[k.kampus + k.evre];
  $('#kart-ad').textContent = k.ad || `${evreAd || KAMPUS_TR[k.kampus] + ' · ' + k.evre + '. aşama'} · ${TUR_TR[k.tur]}`;
  $('#kart-alt').textContent = `${k.id} · ${TUR_TR[k.tur]} · ${KAMPUS_TR[k.kampus]} · ${k.evre}. aşama${evreAd ? ' · ' + evreAd : ''}${k.kablo ? ' · öteki hatta ' + k.kablo.length + ' bağ' : ''}`;
  $('#kart-huni').textContent = k.huni ? `Huni: ${k.huni}` : '';
  const iz = $('#kart-iz'); iz.hidden = !k.izKalkti;
  iz.textContent = k.izKalkti ? 'Kaynak İzi: kaynak kalktı · yeniden kaynaklanacak' : '';
  $('#kart-yur').textContent = `Yürütme: ${YUR_TR[k.yur] || k.yur}${k.dalga ? ' · ' + k.dalga + '. dalga' : ''}`;
  const d = $('#kart-durum');
  d.textContent = DURUM_TR[k.durum];
  d.dataset.d = k.durum;
  kart.hidden = false;
  ciz();
}

// ---------------- Recla Beyni (Karma 1) ----------------
const BEYIN = { B: null, O: null, yer: null, grup: null, gor: null, n: 0, dugumMesh: null, isikMesh: null, isiklar: [], isikSay: 0,
  bag: {}, bagSay: 0, sayac: {}, dk: [], dkNo: -1, tekrarT: 0, secili: null, inis: { kalem: 0, giris: 0 } };
const BEYIN_ISIK_SINIR = 90; // eşzamanlı ışık; her biri 5 iz parçası
const PARLAK_B = new THREE.MeshBasicMaterial({ color: 0xffffff, map: haleDoku, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false });
const KAPI_P = [0, -0.9, -0.38], ALTIN = [1.0, 0.77, 0.24]; // /sahne/beyin ile aynı yer ve renk
function dugumDunya(d, out) { return yerelDunya(d.p, out); }
function yerelDunya(p, out) { return out.set(p[0], p[1], p[2]).applyMatrix4(BEYIN.grup.matrixWorld); }
// Beyin kameraya bağlı katman: fabrika kadrajı orijinalle aynı kalır; beyin başlığın altından hattın üst kısmına dek ekranı doldurur.
// /sahne/beyin bakışı (yan profil: yaw 1,32 · pitch 0,1) → kıvrımlar ve beyincik görünür. Genişlik: telefonda ekranın %86'sı.
function beyinYerlestir() {
  const g = BEYIN.grup; if (!g) return;
  const W = innerWidth, H = innerHeight, d = 150, wpp = 2 * d * Math.tan(kamera.fov * Math.PI / 360) / H;
  const oz = document.querySelector('.ust .ozet.yur') || document.querySelector('.ust');
  const ust = oz ? oz.getBoundingClientRect().bottom : 0;
  const gen = Math.min(W * 0.86, 460, (H * 0.5) / 1.76 * 1.84); // yan profil eni 1,84 birim · boyu 1,76 birim (sap dahil)
  const spx = gen / 1.84, yc = ust + 8 + 0.78 * spx;
  g.position.set(0, (H / 2 - yc) * wpp, -d); g.scale.setScalar(spx * wpp); g.rotation.set(0.1, -1.32, 0);
  g.updateMatrixWorld(true);
  BEYIN.yerlesim = { gen: Math.round(gen), ust: Math.round(yc - 0.76 * spx), alt: Math.round(yc + 1.0 * spx) };
}
const pxBirim = (p) => kamera.position.distanceTo(p) * 2 * Math.tan(kamera.fov * Math.PI / 360) / innerHeight; // 1 css px'in o derinlikteki dünya boyu

function beyinKur(hareket, kadro, bag, anlik, odul) {
  if (!hareket) return; // hareket.json okunamadıysa beyin yok (uydurma yok)
  const B = beyinVeri(hareket, kadro);
  BEYIN.B = B; BEYIN.odul = odul;
  const o = beyinNesne(B);
  BEYIN.grup = o.grup; BEYIN.gor = o.gor; BEYIN.n = o.n;
  o.grup.visible = false; if (!kamera.parent) sahne.add(kamera); kamera.add(o.grup);
  kamera.updateMatrixWorld(true); beyinYerlestir();
  // ışık bağı: robot rolü → kayıtlarını yazdığı hat kalemleri (hat sırasıyla)
  const idx = {}; DUNYA.kalem.forEach((k) => { idx[k.id] = k; });
  for (const [rol, ids] of Object.entries((bag && bag.bag) || {})) {
    BEYIN.bag[rol] = ids.map((i) => idx[i]).filter(Boolean).sort((a, b) => (a.kampus === b.kampus ? (a.evre - b.evre) || (a.sira - b.sira) : a.kampus === 'SM' ? -1 : 1));
    BEYIN.bagSay += BEYIN.bag[rol].length;
  }
  BEYIN.dugumMesh = ornek(G.duzlem, PARLAK_B, 64);
  BEYIN.dugumMesh.count = 0;
  BEYIN.sabitMesh = ornek(G.duzlem, PARLAK_B, 56 + 24 + 1); // onay kapısı halkası 56 · MONEY IN halkası 24 ya da çekirdek 1
  BEYIN.sabitMesh.count = 0;
  BEYIN.isikMesh = ornek(G.duzlem, PARLAK_B, BEYIN_ISIK_SINIR * 5);
  BEYIN.isikMesh.count = 0;
  BEYIN.O = olaylarKur(B, anlik, hareket);
  beyinDakika();
}
function beyinDakika() {
  BEYIN.dk = Array.from({ length: 60 }, () => []);
  for (const o of BEYIN.O.olay) BEYIN.dk[o.dk].push(o);
  for (const o of BEYIN.O.kapi) BEYIN.dk[o.dk].push(o);
}
function isikAt(o) {
  if (o.kapi) { BEYIN.kapiNabiz = 1; return; } // insan onayı: kapı halkası yanar (hatta ışık yok)
  const hedef = BEYIN.bag[o.dg.k];
  const adet = Math.min(4, Math.max(1, Math.ceil(Math.log2(1 + o.n))));
  const a = dugumDunya(o.dg, new THREE.Vector3());
  for (let i = 0; i < adet && BEYIN.isiklar.length < BEYIN_ISIK_SINIR; i++) {
    let b, k = null;
    if (hedef && hedef.length) {
      const s = BEYIN.sayac[o.dg.k] = ((BEYIN.sayac[o.dg.k] ?? -1) + 1) % hedef.length;
      k = hedef[s]; b = new THREE.Vector3(k.x, k.tepe + 0.3, k.z); BEYIN.inis.kalem++;
    } else { const g = DUNYA.yol[0]; b = new THREE.Vector3(g.x, 1.2, g.z); BEYIN.inis.giris++; }
    const c = new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 16, (a.z + b.z) / 2);
    BEYIN.isiklar.push({ a, b, c, k, t0: performance.now() + i * 160, sure: 2600, renk: RENK[o.h] || RENK.H5 });
    BEYIN.isikSay++;
  }
  o.dg.nabiz = Math.min(1, o.dg.nabiz + 0.6);
}
function bez(L, u, out) {
  const s = 1 - u;
  return out.set(s * s * L.a.x + 2 * s * u * L.c.x + u * u * L.b.x, s * s * L.a.y + 2 * s * u * L.c.y + u * u * L.b.y, s * s * L.a.z + 2 * s * u * L.c.z + u * u * L.b.z);
}
// her kare: tekrar (1 gerçek dakika = 1 sn, fabrika nabzıyla aynı ölçek) · nabız sönümü · ışık ömrü. İş varsa true.
function beyinAdim(dt, giriyor) {
  if (!BEYIN.B) return false;
  let is = false;
  const O = BEYIN.O;
  if (!AZ_HAREKET && O && !O.durdu && !giriyor) {
    BEYIN.tekrarT += dt;
    const j = Math.floor(BEYIN.tekrarT) % 60;
    if (j !== BEYIN.dkNo) { BEYIN.dkNo = j; for (const o of BEYIN.dk[j]) isikAt(o); }
    is = true;
  }
  for (const d of BEYIN.B.dugumler) { if (d.nabiz > 0.002) { d.nabiz *= Math.exp(-dt * 1.6); is = true; } else d.nabiz = 0; }
  if (BEYIN.kapiNabiz > 0.002) { BEYIN.kapiNabiz *= Math.exp(-dt * 1.2); is = true; } else BEYIN.kapiNabiz = 0;
  const t = performance.now();
  for (let i = BEYIN.isiklar.length - 1; i >= 0; i--) { const L = BEYIN.isiklar[i]; if (t - L.t0 > L.sure + 700) BEYIN.isiklar.splice(i, 1); }
  if (BEYIN.isiklar.length) is = true;
  return is;
}
const P2 = new THREE.Vector3();
function beyinPano(q) {
  const B = BEYIN.B, m = BEYIN.dugumMesh, g = BEYIN.gor.value;
  kamera.updateMatrixWorld(true);
  m.count = Math.min(64, B.dugumler.length);
  for (let i = 0; i < m.count; i++) {
    const d = B.dugumler[i], sc = d === BEYIN.secili;
    dugumDunya(d, P);
    S.setScalar((d.lider ? 12 : 8) * (1 + 0.8 * d.nabiz + (sc ? 0.7 : 0)) * pxBirim(P)); M.compose(P, q, S); m.setMatrixAt(i, M);
    const a = (0.25 + (d.olay60 > 0 ? 0.25 : 0) + 0.5 * d.nabiz + (sc ? 0.5 : 0)) * g;
    m.setColorAt(i, C.set(d.lider ? 0xe6f2ff : R.yesil).multiplyScalar(a));
  }
  if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  // onay kapısı halkası + MONEY IN (yalnız gelir defterinde satır > 0 iken çekirdek yanar; yoksa sönük halka)
  const sm = BEYIN.sabitMesh, kn = BEYIN.kapiNabiz || 0; let ns = 0;
  for (let a = 0; a < 56; a++) {
    const aa = a / 56 * Math.PI * 2; yerelDunya([KAPI_P[0] + Math.cos(aa) * 0.3, KAPI_P[1], KAPI_P[2] + Math.sin(aa) * 0.3], P2);
    S.setScalar((2.6 + 2.6 * kn) * pxBirim(P2)); M.compose(P2, q, S); sm.setMatrixAt(ns, M); sm.setColorAt(ns++, C.setRGB(1, 0.82, 0.5).multiplyScalar((0.45 + 0.4 * kn) * g));
  }
  if (BEYIN.odul && BEYIN.odul.satir > 0) {
    yerelDunya([0, 0.05, 0], P2); S.setScalar(60 * pxBirim(P2)); M.compose(P2, q, S); sm.setMatrixAt(ns, M); sm.setColorAt(ns++, C.setRGB(ALTIN[0], ALTIN[1], ALTIN[2]).multiplyScalar(0.9 * g));
  } else for (let b = 0; b < 24; b++) {
    const bb = b / 24 * Math.PI * 2; yerelDunya([Math.cos(bb) * 0.09, 0.05 + Math.sin(bb) * 0.09, 0], P2);
    S.setScalar(2.2 * pxBirim(P2)); M.compose(P2, q, S); sm.setMatrixAt(ns, M); sm.setColorAt(ns++, C.setRGB(ALTIN[0], ALTIN[1], ALTIN[2]).multiplyScalar(0.3 * g));
  }
  sm.count = ns; sm.instanceMatrix.needsUpdate = true; sm.instanceColor.needsUpdate = true;
  const im = BEYIN.isikMesh, t = performance.now();
  let n = 0;
  for (const L of BEYIN.isiklar) {
    const u = (t - L.t0) / L.sure, c = L.renk;
    if (u < 0) continue;
    if (u < 1) {
      for (let s = 0; s < 5 && n < im.instanceMatrix.count; s++) {
        const uu = u - s * 0.02; if (uu < 0) break;
        bez(L, uu, P2); S.setScalar((s ? 7 : 12) * (1 - s / 6) * pxBirim(P2)); M.compose(P2, q, S); im.setMatrixAt(n, M);
        im.setColorAt(n, C.setRGB(c[0], c[1], c[2]).multiplyScalar(s ? 0.55 * (1 - s / 5) : 1)); n++;
      }
    } else if (n < im.instanceMatrix.count) {
      const f = 1 - (t - L.t0 - L.sure) / 700; if (f <= 0) continue;
      S.setScalar(18 * (1.4 - 0.4 * f) * pxBirim(L.b)); M.compose(L.b, q, S); im.setMatrixAt(n, M);
      im.setColorAt(n, C.setRGB(c[0], c[1], c[2]).multiplyScalar(0.9 * f)); n++;
    }
  }
  im.count = n;
  if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
}
function robotSec(d) {
  sec(null);
  if (!d) return;
  BEYIN.secili = d;
  const hedef = BEYIN.bag[d.k] || [];
  const a = dugumDunya(d, new THREE.Vector3()), pts = [];
  for (const k of hedef) pts.push(a, new THREE.Vector3(k.x, k.tepe, k.z));
  if (pts.length) {
    secKablo = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x34c759, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sahne.add(secKablo);
  }
  $('#kart-ad').textContent = d.ad;
  $('#kart-alt').textContent = `Robot · Recla Beyni${d.kosu != null ? ' · ' + sayi(d.kosu) + ' koşu kayıtlı' : ''}`;
  const du = $('#kart-durum');
  du.dataset.d = d.olay60 > 0 ? 'VAR' : 'YOK';
  du.textContent = d.olay60 > 0 ? `Son 60 dk: ${sayi(d.olay60)} hareket` : 'Son 60 dk: hareket yok';
  $('#kart-huni').textContent = hedef.length ? `Hatta bağlı ${sayi(hedef.length)} kalem · ışık bu kalemlere iner` : 'Hatta bağlı kalem yok · ışık hattın girişine iner';
  $('#kart-yur').textContent = d.canli ? `Son hareket: ${saatYaz(new Date(d.canli.zaman))} · ${d.canli.metin}`
    : d.son && d.son.tarih ? `Son koşu: ${new Date(d.son.tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}` : '';
  const iz = $('#kart-iz'); iz.hidden = true; iz.textContent = '';
  $('#kart').hidden = false;
  ciz();
}

// ---------------- döngü ----------------
let ilkKare = null, son = performance.now(), calisiyor = true, gorunur = true, giris = null;
const kareler = [];
let ihtiyac = true;
const ciz = () => { ihtiyac = true; if (!calisiyor) dongu(); };
kontrol.addEventListener('change', () => { ihtiyac = true; });

function giriAdim(t) {
  if (!giris) return false;
  const u = Math.min(1, (t - giris.t0) / giris.sure);
  const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  kamera.position.lerpVectors(giris.bas, giris.son, e);
  const b = new THREE.Vector3().lerpVectors(giris.basBak, giris.bak, e);
  kamera.lookAt(b);
  // kalemler üretim sırasıyla yükselir
  const yuk = Math.min(1, u * 1.6);
  DUNYA.parcalar.forEach((m) => { m.scale.y = 0.02 + 0.98 * yuk; });
  if (BEYIN.gor) BEYIN.gor.value = e;
  if (u >= 1) { kontrol.target.copy(giris.bak); kontrol.enabled = true; kontrol.update(); giris = null; }
  return true;
}

async function dongu() {
  if (!gorunur) { calisiyor = false; return; }
  calisiyor = true;
  const t = performance.now();
  const dt = Math.min(0.05, (t - son) / 1000);
  son = t;
  const hareket = giriAdim(t);
  if (!hareket && kontrol.enabled) kontrol.update();
  const akisH = !AZ_HAREKET && !AKIS.durdu;
  if (akisH) akisAdim(dt);
  const beyinIs = beyinAdim(dt, hareket);
  const akis = akisH || beyinIs;
  if (hareket || akis || ihtiyac) {
    // sis kamera uzaklığına bağlı: yakında da uzakta da derinlik okunur
    const ku = kamera.position.distanceTo(giris ? giris.bak : kontrol.target);
    sahne.fog.near = ku * 0.85; sahne.fog.far = ku * 2.6;
    panolar();
    if (ilkKare === null) IZ.r0 = Math.round(performance.now());
    renderer.render(sahne, kamera);
    if (ilkKare === null) IZ.r1 = Math.round(performance.now());
    sonBilgi = { ucgen: renderer.info.render.triangles, cizim: renderer.info.render.drawCalls };
    ihtiyac = false;
    if (ilkKare === null) {
      if (BEYIN.grup) BEYIN.grup.visible = true;
      ilkKare = performance.now(); // gezinme başından (JS indirme + ayrıştırma dahil)
      document.documentElement.dataset.hazir = '1';
      const on = document.getElementById('on-tuval');
      if (on) { on.style.opacity = '0'; setTimeout(() => on.remove(), 600); }
      ayrintiAl();
    }
    kareler.push(t);
    if (kareler.length > 240) kareler.shift();
  }
  if (hareket || akis || ihtiyac || kontrol.enableDamping) requestAnimationFrame(dongu);
  else calisiyor = false;
}

// ekran dışında / sekme gizliyken dur
document.addEventListener('visibilitychange', () => { gorunur = !document.hidden; if (gorunur) { son = performance.now(); ciz(); } });
new IntersectionObserver(([g]) => { gorunur = g.isIntersecting && !document.hidden; if (gorunur) { son = performance.now(); ciz(); } }).observe(tuval);
addEventListener('resize', () => {
  kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); kamera.updateMatrixWorld(true); beyinYerlestir(); ciz();
});

// ölçüm köprüsü (?olc=1): fps · ilk kare · arka uç · üçgen · çizim çağrısı
window.__sahne = {
  fps() { if (kareler.length < 2) return 0; const a = kareler[0], b = kareler[kareler.length - 1]; return (kareler.length - 1) / ((b - a) / 1000); },
  sifirla() { kareler.length = 0; },
  ilkKare: () => ilkKare,
  bilgi: () => ({ arka: renderer.backend && renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2', ...sonBilgi, dpr: renderer.getPixelRatio(), akis: AKIS.durdu ? 'durdu' : 'akıyor', nabiz: nabizlar.length }),
  iz: () => IZ,
  ekran: (id) => { const k = DUNYA.kalem.find((q) => q.id === id); const v = new THREE.Vector3(k.x, k.tepe / 2, k.z).project(kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  sec: (id) => sec(DUNYA.kalem.find((k) => k.id === id) || null),
  beyin: () => ({ nokta: BEYIN.n || 0, oran: BEYIN.B ? BEYIN.B.oran : null, dugum: BEYIN.B ? BEYIN.B.dugumler.length : 0, olay: BEYIN.O ? BEYIN.O.olay.length : 0,
    durdu: BEYIN.O ? BEYIN.O.durdu : true, yerlesim: BEYIN.yerlesim, kapi: BEYIN.O ? BEYIN.O.kapi.length : 0, odul: BEYIN.odul ? BEYIN.odul.satir : null, isik: BEYIN.isiklar.length, isikToplam: BEYIN.isikSay, bagli: BEYIN.bagSay, inis: BEYIN.inis }),
  robotEkran: (rol) => { const d = BEYIN.B && BEYIN.B.dugumBul[rol]; if (!d) return null; const v = dugumDunya(d, new THREE.Vector3()).project(kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  robotSec: (rol) => robotSec(BEYIN.B.dugumBul[rol]),
};

// adlar ayrı dosyada (ilk boyamayı hafifletir): ilk 3B kareden sonra
let ayrintiIstendi = false;
function ayrintiAl() {
  if (ayrintiIstendi || !DUNYA) return; ayrintiIstendi = true;
  if (DUNYA.kalem.every((k) => k.ad)) return;
  jsonAl(['/assets/sahne-fabrika/hat-ayrinti.json'], false).then((a) => {
    if (!a || !Array.isArray(a.ad)) return;
    a.ad.forEach((ad, i) => { if (DUNYA.kalem[i] && !DUNYA.kalem[i].ad) DUNYA.kalem[i].ad = ad; });
    if (secili) sec(secili);
  });
}

// ---------------- başlat ----------------
(async () => {
  try {
    await renderer.init();
    IZ.init = Math.round(performance.now());
  } catch (e) {
    $('#durum').textContent = 'Bu tarayıcı 3B sahneyi açamadı (WebGPU ve WebGL2 yok).';
    return;
  }
  const [hat, logo] = await Promise.all([hatP, logoDoku()]);
  if (!hat) { $('#durum').textContent = 'Hat verisi okunamadı · akış durdu'; return; }
  IZ.veri = Math.round(performance.now());
  window.__evreAd = hat.evre_ad;
  kur(hat, logo);
  IZ.kur = Math.round(performance.now());
  ozetYaz(hat);
  // beyin ilk kareyi bekletmez: veri gelince kurulur, aynı sahneye eklenir
  Promise.all([hareketP, kadroP, bagP, anlikP, odulP]).then(([hareket, kadro, bag, anlik0, odul]) => {
    beyinKur(hareket, kadro, bag, anlik0, odul);
    IZ.beyin = Math.round(performance.now());
    if (BEYIN.grup) { BEYIN.grup.visible = ilkKare !== null; if (!giris) BEYIN.gor.value = 1; }
    ciz();
  });
  const pozlar = kameraPozlari();
  if (AZ_HAREKET) {
    kamera.position.copy(pozlar.son); kamera.lookAt(pozlar.bak);
    kontrol.target.copy(pozlar.bak); kontrol.enabled = true; kontrol.update();
    if (BEYIN.gor) BEYIN.gor.value = 1;
  } else {
    giris = { ...pozlar, t0: performance.now(), sure: 1800 };
    giriAdim(performance.now());
  }
  if (!AZ_HAREKET) {
    for (const m of DUNYA.parcalar) m.scale.y = 0.02;
  }
  son = performance.now();
  dongu();
  anlikP.then((a) => { akisKur(a); akisYaz(); ciz(); });
  sayacP.then(sayacYaz);
  // her dakika yeni ölçüm
  setInterval(async () => {
    if (document.hidden) return;
    const [a, h, od] = await Promise.all([jsonAl(['/robots/anlik.json', 'https://recla.app/robots/anlik.json']), jsonAl(['/robots/hareket.json', 'https://recla.app/robots/hareket.json']), jsonAl(['/assets/sahne-beyin/odul.json'])]);
    if (od) BEYIN.odul = od;
    if (a) { akisKur(a); akisYaz(); }
    if (BEYIN.B && (a || h)) { BEYIN.O = olaylarKur(BEYIN.B, a, h); beyinDakika(); }
    ciz();
  }, 60000);
})();

function ozetYaz(hat) {
  const n = hat.kalem.length;
  const say = [0, 0, 0];
  for (const k of hat.kalem) say[k[5]]++;
  $('#s-toplam').textContent = sayi(n);
  $('#s-var').textContent = sayi(say[0]);
  $('#s-yarim').textContent = sayi(say[1]);
  $('#s-yok').textContent = sayi(say[2]);
  if (hat.yurutme) {
    const ys = {}; for (const k of hat.kalem) if (k[7]) ys[hat.yurutme[k[7]]] = (ys[hat.yurutme[k[7]]] || 0) + 1;
    const p = Object.entries(ys).map(([d, n]) => `${sayi(n)} ${YUR_TR[d] || d}`);
    $('#s-yur').textContent = p.length ? 'Yürütme: ' + p.join(' · ') : 'Yürütme: kayıtlı kalem yok';
  }
  const t = new Date(hat.surum.replace(' ', 'T') + ':00+03:00');
  $('#hat-surum').textContent = t.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function akisYaz() {
  const el = $('#akis');
  if (AKIS.durdu) {
    el.dataset.d = 'durdu';
    $('#akis-metin').textContent = AKIS.simdi ? `Akış durdu · son ölçüm ${saatYaz(AKIS.simdi)}` : 'Akış durdu · ölçüm okunamadı';
    $('#akis-olcum').textContent = '';
    return;
  }
  el.dataset.d = AZ_HAREKET ? 'durgun' : 'akiyor';
  $('#akis-metin').textContent = `Son 60 dk: ${sayi(AKIS.toplam)} çağrı · ${sayi(AKIS.hata)} hata/ret`;
  $('#akis-olcum').textContent = `ölçüm ${saatYaz(AKIS.simdi)}`;
}
function sayacYaz(s) {
  if (!s || !s.birim) return;
  $('#sayac').textContent = `Toplam ${sayi(s.birim.cagri)} çağrı · ${sayi(s.birim.git_commit)} commit · `;
}

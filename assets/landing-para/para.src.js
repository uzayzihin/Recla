// landing-para: landing-kaydir kopyası; kaydırma paraya kadar sürer: 0 Recla Beyni → dalış → 1 Recla Fabrikası → hat boyunca → 2 MONEY IN.
// MONEY IN çekirdeği yalnız gelir defterinde (odul.json satir) satır varken yanar. Tek tuval, tek çizici, tek bağlam.
// Kaynak: assets/landing-karma-dalis/dalis.src.js kopyası (o da sahne-fabrika/fabrika.src.js kopyası) + beyin.src.js. Paket: _kur/kur.sh → kaydir.js.
// Özgün fabrika başlığı:
// Recla Fabrikası sahnesi · kaynak (esbuild ile assets/sahne-fabrika/fabrika.js'e paketlenir; _kur/kur.sh).
// Her bina/makine/ışık gerçek kayıttan: hat.json (521 kalem, uretim-hatti.json'dan basılır) ·
// /robots/anlik.json (son 60 dakikanın dakikalık çağrı sayısı) · /robots/sayac.json (toplamlar).
// Veri yoksa akış durur ve sahne "akış durdu" der; sahte canlılık yok. reduced-motion'da hareket 0.
// three.js r0.186.1 (MIT) · WebGPU varsa WebGPU, yoksa WebGL2 (WebGPURenderer kendi seçer; ?gl=1 WebGL2'yi zorlar).
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { yerlesimHesap, kameraUydur, paylar, fovSec } from '../sahne-fabrika/cekirdek.js';
import { beyinVeri, beyinKur, beyinHud, durumYaz, akisHali, odulYaz, bagYaz, tekrarCubuk, kartAc, kartKapat, tamUygula } from './beyin.src.js';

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
// beyin verisi (sahne.js ile aynı dosyalar)
const hareketP = jsonAl(['/robots/hareket.json', 'https://recla.app/robots/hareket.json']);
const kadroP = jsonAl(['/assets/sahne-beyin/kadro.json'], false);
const odulP = jsonAl(['/assets/sahne-beyin/odul.json']);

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
tuval.style.touchAction = 'pan-y'; // OrbitControls 'none' yazar; dikey kaydırma sayfanındır (dalış çubuğu)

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
const paraNokta = []; // MONEY IN halkası noktaları {x, y, z, s}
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
  // MONEY IN = beynin halkası: sahne.js'teki noktalı altın halkanın dili (ALTIN renk, eşit aralıklı nokta), büyük ölçekte; hat ucu halkanın ön kenarına iner
  const HALKA = { n: 56, r: 7, x: pz.x, y: 0.6, z: pz.z - 3 };
  const halka = ornek(G.duzlem, new THREE.MeshBasicMaterial({ color: 0xffffff, map: haleDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), HALKA.n + 1);
  for (let i = 0; i < HALKA.n; i++) { const a = i / HALKA.n * Math.PI * 2; paraNokta.push({ x: HALKA.x + Math.cos(a) * HALKA.r, y: HALKA.y, z: HALKA.z + Math.sin(a) * HALKA.r, s: 1.1 }); }
  paraNokta.push({ x: HALKA.x, y: HALKA.y + 0.4, z: HALKA.z, s: 0 }); // çekirdek parıltısı: yalnız satır > 0 iken (boy 0 = yok)
  halka.count = HALKA.n + 1; for (let i = 0; i <= HALKA.n; i++) halka.setColorAt(i, C.setRGB(0, 0, 0));
  DUNYA.paraHalka = halka; DUNYA.HALKA = HALKA;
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
  if (DUNYA.paraHalka) {
    paraNokta.forEach((h, i) => { P.set(h.x, h.y, h.z); S.setScalar(h.s * o); M.compose(P, q, S); DUNYA.paraHalka.setMatrixAt(i, M); });
    DUNYA.paraHalka.instanceMatrix.needsUpdate = true;
  }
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
  if (KIP !== 'fabrika') { beyinDokun(e); basla = null; return; }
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
  sec(en);
});

let secili = null;
function sec(k) {
  secili = k;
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

// ---------------- döngü: kaydırma = dalış çubuğu (0 beyin · 1 fabrika) ----------------
let ILv = 0; // görünen ilerleme: kaydırmayı yumuşak izler (snap oturması 0,4 sn'de bütün sahneyi atlatmasın)
let KIP = 'beyin', B = null, BS = null, IL = 0, uygP = -1, isinma = false, PARA_SATIR = null;
const ZEMIN_B = 0x04060c; // landing-beyin-kaymaz zemini (sahne.js temizleme rengi)
const ZEMIN_RENK = new THREE.Color().setRGB(4 / 255, 6 / 255, 12 / 255, THREE.LinearSRGBColorSpace); // doğrudan yol: değer aynen
const ZEMIN_RENK_S = new THREE.Color(ZEMIN_B); // sRGB çıkış yolu
let ilkKare = null, son = performance.now(), calisiyor = true, gorunur = true;
const kareler = [];
let kareSay = 0;
const OLCUM = { aralik: [] };
let ihtiyac = true;
const ciz = () => { ihtiyac = true; if (!calisiyor) dongu(); };
kontrol.addEventListener('change', () => { ihtiyac = true; });
const kenet = (x) => Math.min(1, Math.max(0, x));
const F_BAS = 0.42; // dalışın bu noktasında fabrika düğümün ışığından açılır
const hudB = document.getElementById('kh-b'), hudF = document.getElementById('kh-f'), hudP = document.getElementById('kh-p');

const fKam = { son: new THREE.Vector3(), bak: new THREE.Vector3(), yakin: new THREE.Vector3(), sabit: false };
function fKamTazele() {
  // fabrikadan ayrılırken kullanıcının döndürdüğü kadrajdan geri sarılır
  fKam.yakin.copy(fKam.bak).addScaledVector(new THREE.Vector3().subVectors(fKam.son, fKam.bak), 0.07);
}
function fabrikaPozu(u) {
  if (AZ_HAREKET) { kamera.position.copy(fKam.son); kamera.lookAt(fKam.bak); DUNYA.parcalar.forEach((m) => { m.scale.y = 1; }); return; }
  const fu = kenet((u - F_BAS) / (1 - F_BAS)), e = fu * fu * (3 - 2 * fu);
  kamera.position.lerpVectors(fKam.yakin, fKam.son, e);
  kamera.lookAt(fKam.bak);
  const yuk = kenet((u - F_BAS) / 0.45);
  DUNYA.parcalar.forEach((m) => { m.scale.y = 0.02 + 0.98 * yuk * yuk * (3 - 2 * yuk); });
}
function hudYaz(u) {
  // ilk yarıda beyin yazıları söner, ikinci yarıda fabrika yazıları belirir (üst üste okunmaz)
  // biri sönerken öteki görünür olur (bindirme 0,45–0,55 ve 1,45–1,55); hiçbir ilerlemede ekran yazısız kalmaz
  // her ilerlemede bir HUD ≥ %50 (yazısız kare yok): gelen HUD %50'ye varmadan giden tam kalır; bindirme 0,45–0,55 / 1,45–1,55
  const ob = 1 - kenet((u - 0.5) / 0.05), of = u <= 1 ? kenet((u - 0.45) / 0.1) : 1 - kenet((u - 1.5) / 0.05), op = kenet((u - 1.45) / 0.1);
  hudB.style.opacity = String(ob); hudB.style.visibility = ob > 0 ? 'visible' : 'hidden';
  hudF.style.opacity = String(of); hudF.style.visibility = of > 0 ? 'visible' : 'hidden';
  hudP.style.opacity = String(op); hudP.style.visibility = op > 0 ? 'visible' : 'hidden';
  document.documentElement.dataset.hal = u < 0.5 ? 'beyin' : u < 1.5 ? 'fabrika' : 'para';
}
// fabrika → MONEY IN: bakış hattın önünden (SM) AI AUTOMATION'a, oradan ufuktaki halkaya; kamera halkanın üstüne iner, sonra geri çekilir
// ve beyin (fabrika dünyasında BO kat) halkanın üstünde belirir: sapın ucu halkanın merkezinde. Tek kadraj: beyin → sap → halka ← hat.
const BO = 8; // beyin ölçeği (beyin birimi → fabrika birimi)
const SAP_UCU = new THREE.Vector3(0, -1.0, -0.40); // sahne.js beyin sapının alt ucu (beyin birimi)
const DONUS_Y = -1.32; // beyin, açılış kadrajındaki yandan görünüşüyle fabrika kamerasına döner
const yolK = { egri: null, ofBas: new THREE.Vector3(), ofOrta: new THREE.Vector3(0, 40, 62), ofYakin: new THREE.Vector3(0, 17, 27), ofSon: new THREE.Vector3(0, 13, 46), halka: new THREE.Vector3(), bakSon: new THREE.Vector3(), simdiBak: null };
function beyinYeri() {
  const H = DUNYA.HALKA, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), DONUS_Y);
  const ofs = SAP_UCU.clone().applyQuaternion(q).multiplyScalar(BO);
  return { konum: new THREE.Vector3(H.x, H.y, H.z).sub(ofs), donus: DONUS_Y, olcek: BO };
}
function yolKur() {
  const bo = DUNYA.bolge, H = DUNYA.HALKA;
  const sm = new THREE.Vector3(0, 1, (bo.SM.zOn + bo.SM.zArka) / 2), aa = new THREE.Vector3(0, 1, (bo.AA.zOn + bo.AA.zArka) / 2);
  yolK.halka.set(H.x, H.y, H.z);
  yolK.egri = new THREE.CatmullRomCurve3([fKam.bak.clone(), sm, aa, yolK.halka.clone()]);
  yolK.ofBas.subVectors(fKam.son, fKam.bak);
  yolK.bakSon.set(H.x, H.y + BO * 0.85, H.z); // tek kadraj: halka altta, beyin üstte
}
const Y1 = new THREE.Vector3(), Y2 = new THREE.Vector3();
const yumu = (x) => x * x * (3 - 2 * x);
function yolPozu(v) {
  if (!yolK.egri) yolKur();
  if (AZ_HAREKET) v = v < 0.5 ? 0 : 1; // hareket azaltma: kamera uçması yok, yarıda tek kesme
  if (v <= 0.75) { // hat boyunca halkaya
    const w = v / 0.75, e = yumu(w);
    yolK.egri.getPointAt(e, Y1);
    if (e < 0.55) Y2.lerpVectors(yolK.ofBas, yolK.ofOrta, yumu(e / 0.55)); else Y2.lerpVectors(yolK.ofOrta, yolK.ofYakin, yumu((e - 0.55) / 0.45));
  } else { // halkanın üstünden geri çekil, bakış beyne yükselir
    const e = yumu((v - 0.75) / 0.25);
    Y1.lerpVectors(yolK.halka, yolK.bakSon, e); Y2.lerpVectors(yolK.ofYakin, yolK.ofSon, e);
  }
  kamera.position.copy(Y1).add(Y2); kamera.lookAt(Y1);
  DUNYA.parcalar.forEach((m) => { m.scale.y = 1; });
  yolK.simdiBak = Y1;
}
// beyin bu ilerlemeden sonra halkanın üstünde belirir
const BEYIN_GEL = 1.72;
function beyinBirlesik(U2) {
  if (!B) return 0;
  const a = AZ_HAREKET ? (U2 >= 1.5 ? 1 : 0) : kenet((U2 - BEYIN_GEL) / (2 - BEYIN_GEL));
  if (a <= 0) { if (B.disMi()) B.disKoy(null); return 0; }
  if (!B.disMi()) B.disKoy(beyinYeri());
  B.dalis.u = 0; B.U.soluk.value = a; B.perdeA.value = 0;
  return a;
}
function ilerlemeUygula(U2) {
  hudYaz(U2);
  if (U2 > 1) { if (B) { B.dalis.u = 1; B.U.soluk.value = 0; B.perdeA.value = 0; } yolPozu(U2 - 1); beyinBirlesik(U2); return; }
  if (B && B.disMi()) B.disKoy(null);
  const u = U2;
  if (!B) return;
  if (AZ_HAREKET) { // hareket azaltma: dalış yok, iki son hâl arasında çapraz geçiş
    B.dalis.u = 0; B.U.soluk.value = 1 - u; B.perdeA.value = 1 - u;
  } else {
    B.dalis.u = u;
    B.U.soluk.value = 1 - kenet((u - 0.45) / 0.25);
    B.perdeA.value = 1 - kenet((u - F_BAS) / 0.3);
  }
  if (DUNYA) fabrikaPozu(u); // F_BAS öncesi de yakın kadrajda bekler (fabrika belirdiği karede kamera sıçramaz)
}
function kipBelirle(u) {
  const yeni = u <= 0.001 ? 'beyin' : u < 0.999 ? 'gecis' : u <= 1.001 ? 'fabrika' : u < 1.999 ? 'yol' : 'para';
  if (yeni === KIP) return;
  if (KIP === 'fabrika') { fKam.son.copy(kamera.position); fKam.bak.copy(kontrol.target); fKamTazele(); kontrol.enabled = false; sec(null); yolK.egri = null; }
  if (KIP === 'beyin' && B) { B.kartSec(null); kartKapat(); }
  KIP = yeni;
  if (KIP === 'fabrika') { kamera.position.copy(fKam.son); kamera.lookAt(fKam.bak); kontrol.target.copy(fKam.bak); kontrol.enabled = true; kontrol.update(); }
  document.documentElement.dataset.kip = KIP;
}
// kaydırma → ilerleme
const yol = document.getElementById('kh-yol');
function olcuP() { const D = Math.max(1, document.documentElement.scrollHeight - innerHeight); return 2 * kenet(scrollY / D); }
addEventListener('scroll', () => { if (DONUS.aktif) return; IL = olcuP(); ciz(); }, { passive: true });

// beyin etkileşimi (ilerleme 0): yatay sürükle döndür (dikey kaydırma sayfanındır) · dokun → robot kartı (dalış yok)
let bSur = null;
tuval.addEventListener('pointerdown', (e) => { if (KIP === 'beyin') bSur = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; });
tuval.addEventListener('pointermove', (e) => {
  if (KIP !== 'beyin' || !bSur || !B) return;
  B.surukle(e.clientX - bSur.x, e.pointerType === 'mouse' ? e.clientY - bSur.y : 0); bSur.x = e.clientX; bSur.y = e.clientY; ciz();
});
tuval.addEventListener('pointercancel', () => { bSur = null; });
function beyinDokun(e) {
  const s = bSur; bSur = null;
  if (KIP !== 'beyin' || !B || !s) return;
  if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > 6) return;
  const d = B.enYakin(e.clientX, e.clientY);
  if (d) { B.kartSec(d); kartAc(d); } else { B.kartSec(null); kartKapat(); }
  ciz();
}
document.getElementById('sb-kart-kapat').addEventListener('click', () => { if (B) B.kartSec(null); kartKapat(); ciz(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && B) { B.kartSec(null); kartKapat(); ciz(); } });

const DONUS = { aktif: false, olcum: [] };
function donusBaslat() {
  if (!B || DONUS.aktif) return false;
  if (!B.disMi()) B.disKoy(beyinYeri());
  B.kok.updateMatrixWorld(true);
  const d = B.dinlenik(), m = B.kok.matrixWorld;
  const sonGoz = d.goz.clone().applyMatrix4(m), sonBak = d.bak.clone().applyMatrix4(m);
  const basBak = yolK.simdiBak ? yolK.simdiBak.clone() : yolK.bakSon.clone();
  // ara nokta: sapın ortası (halka → sap → beyin)
  const sap = new THREE.Vector3(0, -0.6, -0.33).applyMatrix4(m);
  DONUS.aktif = true; DONUS.t0 = performance.now(); DONUS.sure = AZ_HAREKET ? 0 : 2200;
  DONUS.basGoz = kamera.position.clone(); DONUS.basBak = basBak; DONUS.sonGoz = sonGoz; DONUS.sonBak = sonBak; DONUS.sap = sap;
  DONUS.fov0 = kamera.fov; DONUS.fov1 = d.fov; DONUS.kare = [];
  if (OLC) console.info('dönüş başladı');
  ciz(); return true;
}
function donusAdim(t) {
  const u = DONUS.sure ? kenet((t - DONUS.t0) / DONUS.sure) : 1, e = yumu(u);
  DONUS.kare.push(t);
  // bakış: halka → sap ortası → beyin merkezi; göz: geri-yukarıdan beynin açılış kadrajına
  const b1 = new THREE.Vector3().lerpVectors(DONUS.basBak, DONUS.sap, kenet(e / 0.45));
  const bak = e < 0.45 ? b1 : new THREE.Vector3().lerpVectors(DONUS.sap, DONUS.sonBak, yumu((e - 0.45) / 0.55));
  const goz = new THREE.Vector3().lerpVectors(DONUS.basGoz, DONUS.sonGoz, e);
  kamera.position.copy(goz); kamera.fov = DONUS.fov0 + (DONUS.fov1 - DONUS.fov0) * e; kamera.updateProjectionMatrix(); kamera.lookAt(bak);
  yolK.simdiBak = bak;
  B.U.soluk.value = 1; B.dalis.u = 0;
  B.perdeA.value = kenet((u - 0.35) / 0.4); // fabrika ve halka sapın üstüne çıkarken söner
  hudB.style.opacity = String(kenet((u - 0.6) / 0.4)); hudB.style.visibility = 'visible';
  hudP.style.opacity = String(1 - kenet(u / 0.3)); hudP.style.visibility = u < 0.3 ? 'visible' : 'hidden';
  hudF.style.opacity = '0'; hudF.style.visibility = 'hidden';
  if (u >= 1) {
    const k = DONUS.kare; let en = 0; for (let i = 1; i < k.length; i++) en = Math.max(en, k[i] - k[i - 1]);
    DONUS.olcum.push({ sure_ms: Math.round(t - DONUS.t0), kare: k.length, fps: k.length > 1 ? Math.round((k.length - 1) / ((k[k.length - 1] - k[0]) / 1000) * 10) / 10 : 0, en_uzun_kare_ms: Math.round(en) });
    DONUS.aktif = false;
    kamera.fov = fovSec(innerWidth, innerHeight); kamera.updateProjectionMatrix();
    B.disKoy(null); B.perdeA.value = 1;
    IL = 0; ILv = 0; uygP = -1;
    scrollTo({ top: 0, behavior: 'instant' });
  }
}
window.khDon = () => donusBaslat();

async function dongu() {
  if (!gorunur) { calisiyor = false; return; }
  calisiyor = true;
  const t = performance.now();
  const dt = Math.min(0.05, (t - son) / 1000);
  son = t;
  let hareket = false;
  if (DONUS.aktif) { donusAdim(t); hareket = true; }
  else {
    // yumuşak izleme + hız tavanı (saniyede 1,3 bölüm): snap 0,4 sn'de otursa da sahne en az ~0,8 sn'de akar
    if (Math.abs(IL - ILv) > 0.0005 && !AZ_HAREKET) { const a = (IL - ILv) * (1 - Math.exp(-dt / 0.16)), tavan = 1.3 * Math.max(dt, 1 / 120); ILv += Math.max(-tavan, Math.min(tavan, a)); } else ILv = IL;
    if (ILv !== uygP) { kipBelirle(ILv); ilerlemeUygula(ILv); uygP = ILv; hareket = true; }
  }
  const fabrikaKip = KIP === 'fabrika';
  if (fabrikaKip && kontrol.enabled) kontrol.update();
  const akis = (fabrikaKip || KIP === 'yol' || KIP === 'para') && !AZ_HAREKET && !AKIS.durdu; // hat boyunca da yalnız gerçek son 60 dk
  if (akis) akisAdim(dt);
  const birlesik = B && B.disMi();
  const beyinGor = B && (birlesik || (AZ_HAREKET ? ILv < 1 : ILv < 0.75));
  const fabrikaGor = DUNYA && (!B || (DONUS.aktif ? B.perdeA.value < 1 : (AZ_HAREKET ? ILv > 0 : ILv > F_BAS)) || isinma);
  let beyinIs = false;
  if (beyinGor) { beyinIs = B.adim(t, dt); if (birlesik) B.disKamera(kamera); }
  if (hareket || akis || ihtiyac || beyinIs) {
    if (isinma && beyinGor) {
      // ısınma: beyin sRGB çerçeve hedefine de bir kez çizilir (geçişin ilk karesinde boru hattı derlemesi takılmasın; WebKit'te 393 ms ölçüldü)
      B.U.lin.value = 1; B.sahne.background = ZEMIN_RENK_S; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = true;
      renderer.render(B.sahne, B.kamera);
    }
    if (fabrikaGor) {
      const ku = kamera.position.distanceTo(fabrikaKip ? kontrol.target : (ILv > 1 || DONUS.aktif) && yolK.simdiBak ? yolK.simdiBak : fKam.bak);
      sahne.fog.near = ku * 0.85; sahne.fog.far = ku * 2.6;
      panolar();
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.autoClear = true;
      renderer.render(sahne, kamera);
    }
    if (beyinGor) {
      // sahne.js gibi: beyin ekran uzayında toplanır (çıkış kodlaması yok) → aynı renk ve yoğunluk
      // dinlenik beyin (ilerleme 0): kodlamasız doğrudan çizim, sahne.js ile aynı ekran uzayı toplamı.
      // geçişte fabrika ile aynı sRGB çerçeve hedefine bindirilir (doğrudan yol çok örnekli tamponu yükler, fabrikayı silerdi)
      // doğrudan yol yalnız fabrika çizilmeyen karelerde (0'dan çıkarken parlaklık sıçraması olmasın: yol değişimi fabrika belirdiği karede)
      const ustune = fabrikaGor && !isinma, dogrudan = !fabrikaGor || isinma;
      B.U.lin.value = dogrudan ? 0 : 1;
      B.sahne.background = ustune ? null : dogrudan ? ZEMIN_RENK : ZEMIN_RENK_S;
      renderer.outputColorSpace = dogrudan ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
      renderer.autoClear = !ustune;
      renderer.render(B.sahne, B.kamera);
      renderer.autoClear = true;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    sonBilgi = { ucgen: renderer.info.render.triangles, cizim: renderer.info.render.drawCalls };
    ihtiyac = false; isinma = false;
    if (ilkKare === null) {
      ilkKare = performance.now();
      document.documentElement.dataset.hazir = '1';
      ayrintiAl();
    }
    if (kareler.length) { const a = t - kareler[kareler.length - 1]; if (a < 1000) { OLCUM.aralik.push(a); if (OLCUM.aralik.length > 2000) OLCUM.aralik.shift(); } }
    kareler.push(t); kareSay++;
    if (kareler.length > 240) kareler.shift();
  }
  if (hareket || akis || ihtiyac || beyinIs || DONUS.aktif || (fabrikaKip && kontrol.enableDamping)) requestAnimationFrame(dongu);
  else calisiyor = false;
}

// ekran dışında / sekme gizliyken dur
document.addEventListener('visibilitychange', () => { gorunur = !document.hidden; if (gorunur) { son = performance.now(); ciz(); } });
new IntersectionObserver(([g]) => { gorunur = g.isIntersecting && !document.hidden; if (gorunur) { son = performance.now(); ciz(); } }).observe(tuval);
addEventListener('resize', () => {
  kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); if (B) B.boyut(); ciz();
});

// ölçüm köprüsü (?olc=1): fps · ilk kare · arka uç · üçgen · çizim çağrısı
window.__sahne = {
  fps() { if (kareler.length < 2) return 0; const a = kareler[0], b = kareler[kareler.length - 1]; return (kareler.length - 1) / ((b - a) / 1000); },
  sifirla() { kareler.length = 0; },
  ilkKare: () => ilkKare,
  kareSay: () => kareSay,
  bilgi: () => ({ arka: renderer.backend && renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2', ...sonBilgi, dpr: renderer.getPixelRatio(), akis: AKIS.durdu ? 'durdu' : 'akıyor', nabiz: nabizlar.length }),
  iz: () => IZ,
  ekran: (id) => { const k = DUNYA.kalem.find((q) => q.id === id); const v = new THREE.Vector3(k.x, k.tepe / 2, k.z).project(kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  sec: (id) => sec(DUNYA.kalem.find((k) => k.id === id) || null),
  kip: () => KIP,
  p: () => ILv,
  hedefP: () => IL,
  kam: () => kamera.position.toArray().map((x) => Math.round(x * 100) / 100),
  bkam: () => (B ? B.kamera.position.toArray().map((x) => Math.round(x * 1000) / 1000) : null),
  donusAktif: () => DONUS.aktif,
  para: () => { const c = new THREE.Color(); if (DUNYA && DUNYA.paraHalka) DUNYA.paraHalka.getColorAt(0, c); return { satir: PARA_SATIR, halka_nokta: c.toArray().map((x) => Math.round(x * 100) / 100), cekirdek: paraNokta.length ? paraNokta[paraNokta.length - 1].s : null, yazi: document.getElementById('kh-para-y').textContent }; },
  donus: () => DONUS.olcum,
  dugumEkran: () => (B ? BS.dugumler.map((d) => { const v = new THREE.Vector3(d.p[0], d.p[1], d.p[2]).project(B.kamera); return [d.ad, Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; }) : null),
  aralik: () => OLCUM.aralik,
  aralikSifirla: () => { OLCUM.aralik.length = 0; },
  beyin: () => (B ? { ...B.olcum(), u: B.dalis.u } : null),
  calisiyor: () => calisiyor,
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
  durumYaz('yukleniyor');
  const [hat, logo, hareket, anlik0, kadro, odul] = await Promise.all([hatP, logoDoku(), hareketP, anlikP, kadroP, odulP]);
  if (!hat) { $('#durum').textContent = 'Hat verisi okunamadı · akış durdu'; return; }
  IZ.veri = Math.round(performance.now());
  window.__evreAd = hat.evre_ad;
  kur(hat, logo);
  IZ.kur = Math.round(performance.now());
  ozetYaz(hat);
  // beyin: yalnız gerçek kayıt varsa (hareket.json okunamazsa beyin çizilmez; sahne.js gibi "kayıt okunamadı")
  if (hareket) {
    try {
      BS = beyinVeri({ hareket, anlik: anlik0, kadro, odul });
      B = beyinKur(BS, { azHareket: AZ_HAREKET, zemin: ZEMIN_B, girisYaz: (e) => bagYaz(Math.round(BS.toplam * e)), tekrarYaz: tekrarCubuk });
      B.boyut(renderer.getPixelRatio());
      if (odul && typeof odul.satir === 'number') B.odul(odul.satir);
      paraYaz(odul);
      beyinHud(BS, { hareket, anlik: anlik0, odul }, AZ_HAREKET);
      IZ.beyin = Math.round(performance.now());
      setTimeout(() => { jsonAl(['/robots/hareket-tam.json', 'https://recla.app/robots/hareket-tam.json']).then((t) => { if (t) tamUygula(BS, t); }); }, 2500);
    } catch (e) { console.warn('beyin kurulamadı', e); B = null; }
  } else durumYaz('okunamadi');
  const pozlar = kameraPozlari();
  fKam.son.copy(pozlar.son); fKam.bak.copy(pozlar.bak); fKamTazele();
  for (const m of DUNYA.parcalar) m.scale.y = AZ_HAREKET ? 1 : 0.02;
  if (!B) { kamera.position.copy(pozlar.son); kamera.lookAt(pozlar.bak); }
  // fabrika boru hatları beyin dönerken derlenir; bir kez görünmeden çizilir (doku yükleme kaydırmaya kalmasın)
  renderer.compileAsync(sahne, kamera).catch(() => {}).then(() => { IZ.derleme = Math.round(performance.now()); isinma = true; ciz(); });
  IL = olcuP(); ILv = IL; uygP = -1;
  son = performance.now();
  dongu();
  akisKur(anlik0); akisYaz(); ciz();
  sayacP.then(sayacYaz);
  // her dakika yeni ölçüm
  setInterval(async () => {
    if (document.hidden) return;
    const a = await jsonAl(['/robots/anlik.json', 'https://recla.app/robots/anlik.json']);
    if (a) { akisKur(a); akisYaz(); if (B) B.yeniAnlik(a); ciz(); }
    const [h, o] = await Promise.all([jsonAl(['/robots/hareket.json', 'https://recla.app/robots/hareket.json']), jsonAl(['/assets/sahne-beyin/odul.json'])]);
    if (h) { const s = akisHali(h); durumYaz(s[0], s[1]); }
    if (o) { odulYaz(o); paraYaz(o); if (B && typeof o.satir === 'number') B.odul(o.satir); ciz(); }
  }, 60000);
})();

// MONEY IN: gelir defteri (odul.json satir; beyin sahnesinin okuduğu alan). 0 satır → çekirdek sönük; > 0 → yanar, gerçek sayı yazar
function paraYaz(od) {
  const n = od && typeof od.satir === 'number' ? od.satir : null;
  PARA_SATIR = n;
  const el = document.getElementById('kh-para'), y = document.getElementById('kh-para-y');
  if (el) el.setAttribute('data-yandi', n > 0 ? '1' : '0');
  if (y) y.textContent = n == null ? '—' : n > 0 ? sayi(n) + ' satır' : '0 satır · ilk ödeme bekleniyor';
  if (DUNYA && DUNYA.paraHalka) {
    // sahne.js kuralı: satır yoksa sönük halka (ALTIN × 0,22); satır varsa yanar (ALTIN tam) ve çekirdek parlar
    const H = DUNYA.HALKA, k = n > 0 ? 1 : 0.22;
    for (let i = 0; i < H.n; i++) DUNYA.paraHalka.setColorAt(i, C.setRGB(1.0 * k, 0.77 * k, 0.24 * k));
    paraNokta[H.n].s = n > 0 ? 9 : 0; DUNYA.paraHalka.setColorAt(H.n, C.setRGB(n > 0 ? 0.9 : 0, n > 0 ? 0.69 : 0, n > 0 ? 0.22 : 0));
    DUNYA.paraHalka.instanceColor.needsUpdate = true;
  }
}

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

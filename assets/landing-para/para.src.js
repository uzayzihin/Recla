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
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // tuval yapılandırması sabit (WebKit: renk uzayı her değişince ~65 ms takılma ölçüldü)
const fRT = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const fKopya = new THREE.QuadMesh(new THREE.MeshBasicNodeMaterial());
fKopya.material.colorNode = THREE.TSL.vec4(THREE.TSL.sRGBTransferOETF(THREE.TSL.texture(fRT.texture).rgb), 1);
function fRTBoyut() { const p = renderer.getPixelRatio(); fRT.setSize(Math.max(1, Math.round(innerWidth * p)), Math.max(1, Math.round(innerHeight * p))); }
fRTBoyut();
// fabrika kendi hedefine çizilir; beyin üstüne bindirilecekse aynı hedefe (doğrusala çevrilmiş renkle) çizilir, sonra tek kopya tuvale.
// (tuvale doğrudan iki geçiş: çok örnekli tampon ikinci geçişte korunmuyor, fabrika siliniyordu — ölçüldü)
function fabrikaCiz(beyinle) {
  renderer.setRenderTarget(fRT); renderer.autoClear = true; renderer.render(sahne, kamera);
  if (beyinle && B) { B.U.lin.value = 1; B.sahne.background = null; renderer.autoClear = false; renderer.render(B.sahne, B.kamera); renderer.autoClear = true; }
  renderer.setRenderTarget(null); fKopya.render(renderer);
}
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
// tek parmak sayfayı kaydırır (sondayken bile fabrikayı devirmesin: video incelemesinde uçta ek kaydırma kamerayı yatırıyordu); iki parmak yakınlaştır/kaydır
kontrol.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_PAN };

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
  const HALKA = { n: 24, r: 7, x: pz.x, y: 0.6, z: pz.z - 3, s: 2.0, bag: 14 }; // 24 nokta: sahne.js MONEY IN çekirdeğiyle aynı sayı
  const halka = ornek(G.duzlem, new THREE.MeshBasicMaterial({ color: 0xffffff, map: haleDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), HALKA.n + 1 + HALKA.bag);
  for (let i = 0; i < HALKA.n; i++) { const a = i / HALKA.n * Math.PI * 2; paraNokta.push({ x: HALKA.x + Math.cos(a) * HALKA.r, y: HALKA.y, z: HALKA.z + Math.sin(a) * HALKA.r, s: HALKA.s }); }
  paraNokta.push({ x: HALKA.x, y: HALKA.y + 0.4, z: HALKA.z, s: 0 }); // çekirdek parıltısı: yalnız satır > 0 iken (boy 0 = yok)
  // bağ: beynin merkezindeki MONEY IN çekirdeğinden (beyin halkanın üstündeyken) halkanın merkezine inen noktalı altın iz; boyu beynin görünürlüğüyle
  const cek = beyinCekirdekDunya(HALKA);
  for (let i = 0; i < HALKA.bag; i++) { const t = (i + 0.5) / HALKA.bag; paraNokta.push({ x: HALKA.x + (cek.x - HALKA.x) * t, y: HALKA.y + (cek.y - HALKA.y) * t, z: HALKA.z + (cek.z - HALKA.z) * t, s: 0, bag: 0.9 }); }
  halka.count = HALKA.n + 1 + HALKA.bag; for (let i = 0; i < halka.count; i++) halka.setColorAt(i, C.setRGB(0, 0, 0));
  DUNYA.paraHalka = halka; DUNYA.HALKA = HALKA;
  // sabit hafif hale (biçim; veri değil): halkanın altında yumuşak altın taban, her durumda aynı
  const haleT = dokuYaz(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * 0.30, w / 2, w / 2, w * 0.5); r.addColorStop(0, 'rgba(255,196,61,0)'); r.addColorStop(0.45, 'rgba(255,196,61,.55)'); r.addColorStop(1, 'rgba(255,196,61,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const tabanHale = new THREE.Mesh(G.duzlem, new THREE.MeshBasicMaterial({ map: haleT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35, fog: false }));
  tabanHale.rotation.x = -Math.PI / 2; tabanHale.scale.set(HALKA.r * 2.9, HALKA.r * 2.9, 1); tabanHale.position.set(HALKA.x, 0.05, HALKA.z); sahne.add(tabanHale);
  const paraYazi = dokuYaz(512, 96, (g, w, h) => {
    g.fillStyle = 'rgba(232,140,110,.85)'; g.font = '700 64px -apple-system, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillText('MONEY IN', w / 2, h / 2);
  });
  const py = new THREE.Mesh(G.duzlem, new THREE.MeshBasicMaterial({ map: paraYazi, transparent: true, depthWrite: false }));
  py.rotation.x = -Math.PI / 2; py.scale.set(12, 2.25, 1); py.position.set(pz.x, 0.06, pz.z - 3); sahne.add(py); // etiket halkanın içinde: boş yuva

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
    paraNokta.forEach((h, i) => { P.set(h.x, h.y, h.z); S.setScalar((h.bag ? h.bag * BAG_A : h.s) * o); M.compose(P, q, S); DUNYA.paraHalka.setMatrixAt(i, M); });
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
// ===== Döngü: 0 Beyin → 1 MONEY IN halkası → 2 Fabrika → 3 hat boyunca MONEY IN (beyin üstte, bağ halkaya) → 4 = 0 (saptan beyne) =====
// İlerleme kaydırmadan gelir (0..8, iki tur); görünen durum u = ilerleme mod 4. Sayfa ucuna yaklaşınca konum fark edilmeden 4 bölüm sarılır.
const BO = 8;                                         // beyin ölçeği (beyin birimi → fabrika birimi)
const SAP_UCU = new THREE.Vector3(0, -1.0, -0.40);    // sahne.js beyin sapının alt ucu
const DONUS_Y = -1.32;                                 // beyin, açılış kadrajındaki yandan görünüşüyle
let BAG_A = 0;                                         // çekirdekten halkaya inen bağın görünürlüğü (beyinle birlikte)
function beyinYeri() {
  const H = DUNYA.HALKA, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), DONUS_Y);
  const ofs = SAP_UCU.clone().applyQuaternion(q).multiplyScalar(BO);
  return { konum: new THREE.Vector3(H.x, H.y, H.z).sub(ofs), donus: DONUS_Y, olcek: BO };
}
function beyinCekirdekDunya(H) {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), DONUS_Y);
  const kon = new THREE.Vector3(H.x, H.y, H.z).sub(SAP_UCU.clone().applyQuaternion(q).multiplyScalar(BO));
  return kon.add(new THREE.Vector3(0, 0.05, 0).applyQuaternion(q).multiplyScalar(BO));
}
const HUD_ADIM = [ // [ilerleme, beyin, para, fabrika] — her ilerlemede bir HUD ≥ %50
  [0, 1, 0, 0], [0.45, 1, 0, 0], [0.5, 1, 0.5, 0], [0.55, 0, 1, 0], [1.45, 0, 1, 0], [1.5, 0, 1, 0.5], [1.55, 0, 0, 1],
  [2.45, 0, 0, 1], [2.5, 0, 0.5, 1], [2.55, 0, 1, 0], [3.45, 0, 1, 0], [3.5, 0.5, 1, 0], [3.55, 1, 0, 0], [4, 1, 0, 0]];
function hudYaz(u) {
  let i = 0; while (i < HUD_ADIM.length - 2 && HUD_ADIM[i + 1][0] <= u) i++;
  const a = HUD_ADIM[i], b = HUD_ADIM[i + 1], t = kenet((u - a[0]) / Math.max(1e-6, b[0] - a[0]));
  const ob = a[1] + (b[1] - a[1]) * t, op = a[2] + (b[2] - a[2]) * t, of = a[3] + (b[3] - a[3]) * t;
  // görünmeyen HUD gizlenmez, yalnız tıklanmaz (WebKit'te bulanık arka planlı katmanın ilk belirdiği karede takılma ölçüldü)
  for (const [h, o] of [[hudB, ob], [hudF, of], [hudP, op]]) { h.style.opacity = String(o); h.style.visibility = 'visible'; h.style.pointerEvents = o > 0 ? '' : 'none'; h.inert = o <= 0; }
  document.documentElement.dataset.hal = ob >= 0.5 ? 'beyin' : of >= 0.5 ? 'fabrika' : 'para';
}
// ---- kadrajlar
const HALKA_OF = new THREE.Vector3(0, 9, 44);          // 1: halka altta, beyin üstte, bağ arada (tek kadraj)
const hK = { goz: new THREE.Vector3(), bak: new THREE.Vector3() };
function halkaPozu() { const H = DUNYA.HALKA; hK.bak.set(H.x, H.y + BO * 0.75, H.z); hK.goz.copy(hK.bak).add(HALKA_OF); }
const DUMMY = new THREE.PerspectiveCamera();
function halkaHedefi() {
  halkaPozu();
  DUMMY.fov = kamera.fov; DUMMY.aspect = kamera.aspect; DUMMY.near = kamera.near; DUMMY.far = kamera.far; DUMMY.updateProjectionMatrix();
  DUMMY.position.copy(hK.goz); DUMMY.lookAt(hK.bak); DUMMY.updateMatrixWorld();
  const o = THREE.MathUtils.clamp(DUMMY.position.y / 45, 1, 2.2), f = innerHeight / 2 / Math.tan(DUMMY.fov * Math.PI / 360), H = DUNYA.HALKA, v = new THREE.Vector3(), out = [];
  for (let b = 0; b < 24; b++) {
    const a = -b / 24 * Math.PI * 2; // beynin halkası xy (üst +y); fabrikanınki xz (üst = uzak −z)
    v.set(H.x + Math.cos(a) * H.r, H.y, H.z + Math.sin(a) * H.r);
    const d = v.distanceTo(DUMMY.position); v.project(DUMMY);
    out.push([v.x, v.y, H.s * o / d * f * 0.55]);
  }
  return out;
}
// 1→2: halkadan fabrika açılışına (hat geriye: AI AUTOMATION → STRATEGIC MARKETING)
// 2→3: fabrikadan hat boyunca halkaya, halkanın üstünden geri çekilip beyin+halka kadrajına (k5qd28y66 son kadrajı)
const yolK = { a: null, b: null, ofOrta: new THREE.Vector3(0, 40, 62), ofYakin: new THREE.Vector3(0, 17, 27), ofSon: new THREE.Vector3(0, 13, 46), simdiBak: null, fOf: new THREE.Vector3() };
function yolKur() {
  const bo = DUNYA.bolge, H = DUNYA.HALKA; halkaPozu();
  const sm = new THREE.Vector3(0, 1, (bo.SM.zOn + bo.SM.zArka) / 2), aa = new THREE.Vector3(0, 1, (bo.AA.zOn + bo.AA.zArka) / 2), hc = new THREE.Vector3(H.x, H.y, H.z);
  yolK.a = new THREE.CatmullRomCurve3([hK.bak.clone(), hc.clone().setY(1), aa, sm, fKam.bak.clone()]);
  yolK.b = new THREE.CatmullRomCurve3([fKam.bak.clone(), sm, aa, hc.clone()]);
  yolK.fOf.subVectors(fKam.son, fKam.bak);
  yolK.hc = hc; yolK.bakSon = new THREE.Vector3(H.x, H.y + BO * 0.85, H.z);
}
const Y1 = new THREE.Vector3(), Y2 = new THREE.Vector3();
const yumu = (x) => x * x * (3 - 2 * x);
function yolA(v) { // 1→2
  if (!yolK.a) yolKur();
  if (AZ_HAREKET) v = v < 0.5 ? 0 : 1;
  const e = yumu(v); yolK.a.getPointAt(e, Y1);
  if (e < 0.5) Y2.lerpVectors(HALKA_OF, yolK.ofOrta, yumu(e / 0.5)); else Y2.lerpVectors(yolK.ofOrta, yolK.fOf, yumu((e - 0.5) / 0.5));
  kamera.position.copy(Y1).add(Y2); kamera.lookAt(Y1); yolK.simdiBak = Y1;
}
function yolB(v) { // 2→3
  if (!yolK.b) yolKur();
  if (AZ_HAREKET) v = v < 0.5 ? 0 : 1;
  if (v <= 0.75) { const e = yumu(v / 0.75); yolK.b.getPointAt(e, Y1); if (e < 0.55) Y2.lerpVectors(yolK.fOf, yolK.ofOrta, yumu(e / 0.55)); else Y2.lerpVectors(yolK.ofOrta, yolK.ofYakin, yumu((e - 0.55) / 0.45)); }
  else { const e = yumu((v - 0.75) / 0.25); Y1.lerpVectors(yolK.hc, yolK.bakSon, e); Y2.lerpVectors(yolK.ofYakin, yolK.ofSon, e); }
  kamera.position.copy(Y1).add(Y2); kamera.lookAt(Y1); yolK.simdiBak = Y1;
}
// 3→4: halkadan sapa, sapın üstünden beynin açılış kadrajına (kaydırmaya bağlı; sonunda beyin dinlenik hâlinin aynısı)
const DON = { hazir: false };
function donusKur() {
  B.disKoy(beyinYeri()); B.kok.updateMatrixWorld(true);
  const d = B.dinlenik(), m = B.kok.matrixWorld;
  yolB(1); DON.basGoz = kamera.position.clone(); DON.basBak = yolK.bakSon.clone(); DON.fov0 = fovSec(innerWidth, innerHeight);
  DON.sonGoz = d.goz.clone().applyMatrix4(m); DON.sonBak = d.bak.clone().applyMatrix4(m); DON.fov1 = d.fov;
  DON.sap = new THREE.Vector3(0, -0.6, -0.33).applyMatrix4(m); DON.hazir = true;
}
function donusPozu(v) {
  if (!DON.hazir) donusKur();
  const e = AZ_HAREKET ? (v < 0.5 ? 0 : 1) : yumu(v);
  const bak = e < 0.45 ? new THREE.Vector3().lerpVectors(DON.basBak, DON.sap, yumu(e / 0.45)) : new THREE.Vector3().lerpVectors(DON.sap, DON.sonBak, yumu((e - 0.45) / 0.55));
  kamera.position.lerpVectors(DON.basGoz, DON.sonGoz, e); kamera.fov = DON.fov0 + (DON.fov1 - DON.fov0) * e; kamera.updateProjectionMatrix(); kamera.lookAt(bak);
  yolK.simdiBak = bak;
  return e;
}
function kameraNormal() { if (Math.abs(kamera.fov - fovSec(innerWidth, innerHeight)) > 1e-6) { kamera.fov = fovSec(innerWidth, innerHeight); kamera.updateProjectionMatrix(); } }
// beyin halkanın üstünde (1 ve 3'te) — a: görünürlük
function birlesik(a) {
  BAG_A = a;
  if (!B) return;
  if (a <= 0) { if (B.disMi()) B.disKoy(null); return; }
  if (!B.disMi()) B.disKoy(beyinYeri());
  B.dalis.u = 0; B.U.nSoluk.value = 1; B.halka.isikA = 1; B.U.soluk.value = a; B.perdeA.value = 0;
}
const F_GEL = 0.55;
let FAB_GOR = true, BEYIN_GOR = true; // bu karede kim çizilir
function ilerlemeUygula(IL2) {
  const u = ((IL2 % 4) + 4) % 4;
  hudYaz(u);
  if (DUNYA) DUNYA.parcalar.forEach((m) => { m.scale.y = 1; });
  FAB_GOR = true; BEYIN_GOR = false;
  if (u < 1) { // 0→1 dalış: beynin ortasındaki MONEY IN halkasına; halka fabrikanınkine dönüşür, sonunda beyin halkanın üstünde belirir
    kameraNormal(); DON.hazir = false;
    if (DUNYA) { halkaPozu(); kamera.position.copy(hK.goz); kamera.lookAt(hK.bak); yolK.simdiBak = hK.bak; }
    if (!B) return;
    if (!B.halka.hedef && DUNYA) B.halka.hedef = halkaHedefi();
    BEYIN_GOR = true; FAB_GOR = AZ_HAREKET ? u > 0 : u > F_GEL;
    if (u >= 0.9 && !AZ_HAREKET) { birlesik(kenet((u - 0.9) / 0.1)); return; }
    BAG_A = 0; if (B.disMi()) B.disKoy(null);
    if (AZ_HAREKET) { B.dalis.u = 0; B.U.soluk.value = 1 - u; B.U.nSoluk.value = 1; B.halka.isikA = 1; B.perdeA.value = 1 - u; return; }
    B.dalis.u = u;
    B.U.nSoluk.value = 1 - kenet((u - 0.25) / 0.27);
    B.halka.isikA = 1 - kenet((u - 0.2) / 0.3);
    B.perdeA.value = 1 - kenet((u - 0.62) / 0.23);
    B.U.soluk.value = 1 - kenet((u - 0.8) / 0.1);
    return;
  }
  if (u < 2) { kameraNormal(); DON.hazir = false; const v = u - 1; BEYIN_GOR = v < 0.35; birlesik(1 - kenet(v / 0.35)); yolA(v); return; }
  if (u < 3) { kameraNormal(); DON.hazir = false; const v = u - 2; BEYIN_GOR = v > 0.72; birlesik(kenet((v - 0.72) / 0.28)); yolB(v); return; }
  // 3→4
  const v = u - 3; BEYIN_GOR = true; if (!B) { yolB(1); return; }
  const e = donusPozu(v);
  BAG_A = 1 - kenet(e / 0.4);
  B.dalis.u = 0; B.U.nSoluk.value = 1; B.halka.isikA = 1; B.U.soluk.value = 1;
  B.perdeA.value = kenet((e - 0.35) / 0.4);
  FAB_GOR = B.perdeA.value < 1;
}
function kipBelirle(IL2) {
  const u = ((IL2 % 4) + 4) % 4, yak = Math.abs(u - Math.round(u)) < 0.001;
  const yeni = yak ? ['beyin', 'para', 'fabrika', 'son', 'beyin'][Math.round(u)] : ['dalis', 'yolA', 'yolB', 'donus'][Math.floor(u)];
  if (yeni === KIP) return;
  if (KIP === 'fabrika') { fKam.son.copy(kamera.position); fKam.bak.copy(kontrol.target); kontrol.enabled = false; sec(null); yolK.a = yolK.b = null; DON.hazir = false; }
  if (KIP === 'beyin' && B) { B.kartSec(null); kartKapat(); }
  KIP = yeni;
  if (KIP === 'fabrika') { kameraNormal(); kamera.position.copy(fKam.son); kamera.lookAt(fKam.bak); kontrol.target.copy(fKam.bak); kontrol.enabled = true; kontrol.update(); }
  if (KIP === 'beyin' && B && B.disMi()) { B.disKoy(null); kameraNormal(); }
  document.documentElement.dataset.kip = KIP;
}
// ---- kaydırma → ilerleme (0..8; açılış 4'te). Ucuna yaklaşan durakta 4 bölüm sarılır: görüntü aynı kalır (u = ilerleme mod 4)
const BOLUM = 8;
function olcuP() { const D = Math.max(1, document.documentElement.scrollHeight - innerHeight); return BOLUM * kenet(scrollY / D); }
function bolumY(il) { const D = Math.max(1, document.documentElement.scrollHeight - innerHeight); return D * il / BOLUM; }
let sarZ = 0;
function sar() {
  const r = Math.round(IL); if (Math.abs(IL - r) > 0.004) return; // durakta değil (snap oturtacak; scroll yeniden çağırır)
  if (Math.abs(ILv - IL) > 0.004) { clearTimeout(sarZ); sarZ = setTimeout(sar, 150); return; } // görüntü hâlâ akıyor: bitince sar
  const d = r <= 2 ? 4 : r >= 6 ? -4 : 0; if (!d) return;
  IL += d; ILv += d; uygP = ILv;
  scrollTo({ top: bolumY(IL), behavior: 'instant' });
}
addEventListener('scroll', () => { IL = olcuP(); ciz(); clearTimeout(sarZ); sarZ = setTimeout(sar, 220); }, { passive: true });
window.khGit = (n) => { // n: 0 beyin · 1 MONEY IN · 2 fabrika · 'ileri' bir sonraki durak
  const r = Math.round(IL);
  let hedef = n === 'ileri' ? r + 1 : (() => { let en = null; for (let k = n; k <= BOLUM; k += 4) if (en === null || Math.abs(k - IL) < Math.abs(en - IL)) en = k; return en; })();
  if (hedef > BOLUM) hedef -= 4;
  scrollTo({ top: bolumY(hedef), behavior: AZ_HAREKET ? 'auto' : 'smooth' });
};

// ---- beyin etkileşimi (durak 0): beynin üstündeki alan beyindir — tek parmak her yönde döndürür, iki parmak yakınlaştırır,
// sayfa kaymaz, büyümez, dalış başlamaz. Yolculuk: beynin dışındaki alanda dikey kaydırma, menü ya da logo.
const alan = document.getElementById('kh-beyin-alan');
function alanYaz() {
  if (!alan) return;
  const ac = KIP === 'beyin' && B && !B.disMi();
  alan.style.pointerEvents = ac ? 'auto' : 'none';
  if (!ac) return;
  const r = B.beyinKutu(); if (!r) return;
  alan.style.left = r.x + 'px'; alan.style.top = r.y + 'px'; alan.style.width = r.w + 'px'; alan.style.height = r.h + 'px';
}
const imler = new Map(); let bas = null, ikiBas = 0;
if (alan) {
  alan.addEventListener('pointerdown', (e) => { alan.setPointerCapture(e.pointerId); imler.set(e.pointerId, [e.clientX, e.clientY]); if (imler.size === 1) bas = { x: e.clientX, y: e.clientY, t: performance.now(), oyna: false }; else { const p = [...imler.values()]; ikiBas = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); bas = null; } });
  alan.addEventListener('pointermove', (e) => {
    const o = imler.get(e.pointerId); if (!o || !B) return;
    if (imler.size >= 2) { const p = [...imler.values()]; const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); imler.set(e.pointerId, [e.clientX, e.clientY]); const p2 = [...imler.values()]; const d2 = Math.hypot(p2[0][0] - p2[1][0], p2[0][1] - p2[1][1]); if (d > 0) B.yakinlas(d / d2); ciz(); return; }
    B.surukle(e.clientX - o[0], e.clientY - o[1]); imler.set(e.pointerId, [e.clientX, e.clientY]);
    if (bas && Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6) bas.oyna = true; ciz();
  });
  const birak = (e) => {
    const tek = imler.size === 1 && bas && !bas.oyna; imler.delete(e.pointerId);
    if (tek && e.type === 'pointerup' && B) { const d = B.enYakin(e.clientX, e.clientY); if (d) { B.kartSec(d); kartAc(d); } else { B.kartSec(null); kartKapat(); } ciz(); }
    if (!imler.size) bas = null;
  };
  alan.addEventListener('pointerup', birak); alan.addEventListener('pointercancel', birak);
  alan.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); // tuş takımı/iz paneli kıstırması sayfayı büyütmesin
}
function beyinDokun() {}
document.getElementById('sb-kart-kapat').addEventListener('click', () => { if (B) B.kartSec(null); kartKapat(); ciz(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && B) { B.kartSec(null); kartKapat(); ciz(); } });
const DONUS = { aktif: false, olcum: [] };
function donusAdim() {}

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
  const beyinGor = B && BEYIN_GOR;
  const fabrikaGor = DUNYA && (!B || FAB_GOR || isinma);
  const akis = fabrikaGor && !AZ_HAREKET && !AKIS.durdu; // halka kadrajında ve hat boyunca da yalnız gerçek son 60 dk
  alanYaz();
  if (akis) akisAdim(dt);
  let beyinIs = false;
  if (beyinGor) { beyinIs = B.adim(t, dt); if (B.disMi()) B.disKamera(kamera); }
  if (hareket || akis || ihtiyac || beyinIs) {
    if (isinma && AKIS.dakika.length && !AZ_HAREKET) akisAdim(0.016); // ısınma: hat nabızları da bir kez çizilsin
    if (isinma && beyinGor) {
      // ısınma: geçişteki çizimin aynısı bir kez (sayısı 0 olan örnekli parçalar dahil), sonra aşağıda beyin temiz çizilir
      const sifir = []; sahne.traverse((o) => { if (o.isInstancedMesh && o.count === 0) { sifir.push(o); o.count = 1; } else if ((o.isMesh || o.isLine || o.isLineSegments) && !o.visible) { sifir.push(o); o.visible = true; o.__gizli = true; } });
      fabrikaCiz(true);
      for (const o of sifir) { if (o.__gizli) { o.visible = false; delete o.__gizli; } else o.count = 0; }
    }
    const ustune = fabrikaGor && beyinGor && !isinma;
    if (fabrikaGor) {
      const ku = kamera.position.distanceTo(fabrikaKip ? kontrol.target : yolK.simdiBak || fKam.bak);
      sahne.fog.near = ku * 0.85; sahne.fog.far = ku * 2.6;
      panolar();
      fabrikaCiz(ustune);
    }
    if (beyinGor && !ustune) {
      // yalnız beyin: tuvale doğrudan, kodlamasız (sahne.js ile aynı ekran uzayı toplamı). Bindirmede beyin noktaları çoktan sönmüş olur (0,52 < 0,55)
      B.U.lin.value = 0;
      B.sahne.background = ZEMIN_RENK;
      renderer.autoClear = true;
      renderer.render(B.sahne, B.kamera);
    }
    if (isinma) { document.documentElement.dataset.derlendi = '1'; IZ.isinma = Math.round(performance.now()); }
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
  renderer.setSize(innerWidth, innerHeight, false); fRTBoyut(); if (B) { B.boyut(); B.halka.hedef = null; } uygP = -1; ciz();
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
      B.hedefSec({ p: [0, 0.05, 0] }); // dalış hedefi: beynin ortasındaki MONEY IN halkası (sahne.js çekirdeği)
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
  // ısınma İLK karede, yükleme göstergesi görünürken: bütün boru hatları burada derlenir (compileAsync Chromium'da beyin dönerken
  // 2,4 sn'lik donma yaptı, WebKit'te hiç dönmedi — ölçüldü). Beyin ilk kez göründüğünde artık hiçbir derleme beklemez.
  isinma = true;
  // açılış: döngünün ortasındaki 0 (ilerleme 4): yukarı kaydırma tersine, aşağı ileri oynar
  scrollTo({ top: bolumY(4), behavior: 'instant' }); IL = 4; ILv = 4; uygP = -1;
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
    // sönükken de güçlü biçim (büyük nokta, sabit hale), ama yanma yalnız satır > 0: k 0,45 → 1
    const H = DUNYA.HALKA, k = n > 0 ? 1 : 0.45;
    for (let i = 0; i < H.n; i++) DUNYA.paraHalka.setColorAt(i, C.setRGB(1.0 * k, 0.77 * k, 0.24 * k));
    for (let i = H.n + 1; i < H.n + 1 + H.bag; i++) DUNYA.paraHalka.setColorAt(i, C.setRGB(1.0 * k, 0.77 * k, 0.24 * k));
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

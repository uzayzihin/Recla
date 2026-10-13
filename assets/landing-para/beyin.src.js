// landing-kaydir kopyası (assets/landing-karma-dalis/beyin.src.js'ten; nokta boyu cihaz pikseliyle sahne.js'e eşit, yakın nokta sönümü, HUD + robot kartı).
// Recla Beyni · three.js (WebGPURenderer) taşıması: fabrika ile AYNI tuval, AYNI çizici (tek WebGL/WebGPU bağlamı).
// Kaynak: assets/sahne-beyin/sahne.js (biçim, dağılım, sınıf renkleri, düğüm yerleşimi, son 60 dk tekrarı aynı hesap).
// Her nokta bir kayıt (hareket.json sinif.g7), her ışık gerçek bir satır (anlik.json dakika + hareket.json son). Satır yoksa ışık yok.
import * as THREE from 'three/webgpu';

const { Fn, pow, uniform, uniformArray, instancedBufferAttribute, instancedDynamicBufferAttribute, vec2, vec3, vec4, float, uv, dot, clamp, mix, smoothstep, exp, modelViewMatrix, select } = THREE.TSL;

const TEKRAR_SN = 12;
const SINIF_TR = { H1: 'okunan', H2: 'ölçülen', H3: 'denenen', H4: 'reddedilen', H5: 'yapılan', H6: 'üretilen', H7: 'karar verilen', H8: 'onaylanan', H9: 'iletilen', H10: 'gelen', H11: 'devredilen', H12: 'tetiklenen', H13: 'bekleyen', H14: 'kapatılan', H15: 'yarım kalan', H16: 'atlanan', H17: 'öğrenilen', H18: 'yayınlanan' };
const RENK = {
  H1: [0.36, 0.62, 1.0], H2: [0.30, 0.82, 1.0], H3: [0.56, 0.46, 1.0], H4: [1.0, 0.42, 0.40], H5: [0.80, 0.88, 1.0],
  H6: [0.25, 0.92, 0.80], H7: [1.0, 0.82, 0.40], H8: [1.0, 0.80, 0.30], H9: [0.48, 0.70, 1.0], H10: [0.26, 0.50, 1.0],
  H11: [0.70, 0.56, 1.0], H12: [1.0, 0.66, 0.30], H13: [0.55, 0.60, 0.72], H14: [0.62, 0.66, 0.80], H15: [1.0, 0.58, 0.30],
  H16: [0.50, 0.54, 0.64], H17: [0.60, 1.0, 0.50], H18: [1.0, 1.0, 1.0],
};
const YESIL = [0.204, 0.780, 0.349], ALTIN = [1.0, 0.77, 0.24];
const CANLI_AD = {
  sef: 'Recla · şef', curutucu: 'Çürütücü', genel: 'Genel oturum', alt_ajan: 'Alt ajan', sinayici: 'Sınayıcı', 'soguk-okur': 'Soğuk okur',
  akis: 'Akış', birlestirme: 'Birleştirme', yayin: 'Yayın', organizasyon: 'Organizasyon', kurulum: 'Kurulum', 'musteri-bulma': 'Aday bulma',
};
const ROL_ESLE = { ust_oturum: 'sef', ders: 'kaynak-izi' };
const TUR_SINIF = { akis_calismasi: 'H5', birlesme: 'H5', denetim: 'H2', kosu: 'H5', ozdenetim: 'H2', kayit: 'H5', sinama: 'H3', yayin: 'H18' };
const NOKTA_SINIR = 400000;

function rnd(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const sinifNo = (h) => parseInt(String(h).slice(1), 10) || 0;

function beyinNoktasi(r, out) {
  const u = r(); const parca = u < 0.80 ? 0 : u < 0.95 ? 1 : 2;
  let x, y, z; const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
  const sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th);
  const kab = r() < 0.9 ? 0.9 + 0.1 * Math.sqrt(r()) : Math.pow(r(), 0.5) * 0.9;
  if (parca === 0) {
    const sag = r() < 0.5 ? -1 : 1;
    const kiv = 1 + 0.075 * Math.sin(9 * sy + 3 * Math.sin(7 * sz)) * Math.sin(8 * sz + 2.5 * Math.sin(6 * sx)) + 0.025 * Math.sin(23 * sz + 11 * sy);
    const ry = sy > 0 ? 0.64 : 0.40 + 0.16 * Math.exp(-Math.pow((sz - 0.15) / 0.38, 2));
    const rz = 0.92 * (sz > 0 ? 0.96 : 1.0);
    const rx = 0.58 * (1 - 0.18 * Math.max(0, sz) * Math.max(0, sz));
    x = sag * (0.05 + Math.abs(sx) * rx * kab * kiv); y = 0.12 + sy * ry * kab * kiv; z = sz * rz * kab * kiv;
  } else if (parca === 1) {
    const kv = 1 + 0.08 * Math.sin(34 * sy + 6 * sx);
    x = sx * 0.50 * kab; y = -0.36 + sy * 0.22 * kab * kv; z = -0.56 + sz * 0.30 * kab;
  } else {
    const t = r(), a = r() * Math.PI * 2, rr = 0.11 * Math.sqrt(r());
    x = Math.cos(a) * rr; y = -0.2 - t * 0.8; z = -0.26 - t * 0.14 + Math.sin(a) * rr;
  }
  out[0] = x; out[1] = y; out[2] = z; return parca;
}

// sahne.js sahneKur ile aynı hesap (DOM'suz)
export function beyinVeri(veri) {
  const g7 = (veri.hareket && veri.hareket.sinif && veri.hareket.sinif.g7) || {};
  const siniflar = Object.keys(g7).filter((h) => g7[h] > 0 && RENK[h]).sort((a, b) => sinifNo(a) - sinifNo(b));
  const toplam = siniflar.reduce((s, h) => s + g7[h], 0);
  const oran = Math.max(1, Math.ceil(toplam / NOKTA_SINIR));
  const N = Math.ceil(toplam / oran);
  const r = rnd(20261011), tmp = [0, 0, 0];
  const P = new Float32Array(N * 3), anahtar = new Float32Array(N), sira = new Uint32Array(N);
  for (let i = 0; i < N; i++) {
    const parca = beyinNoktasi(r, tmp);
    P[i * 3] = tmp[0]; P[i * 3 + 1] = tmp[1]; P[i * 3 + 2] = tmp[2];
    const yari = parca === 0 ? (tmp[0] < 0 ? 0 : 2) : (parca === 1 ? 4 : 5);
    const gur = 0.16 * Math.sin(6 * tmp[0] + 9 * tmp[1] + 3 * Math.sin(5 * tmp[2])) * Math.cos(7 * tmp[2] - 4 * tmp[0]) + 0.08 * Math.sin(19 * tmp[1] + 13 * tmp[2]) + 0.04 * Math.sin(41 * tmp[2] + 29 * tmp[0]);
    anahtar[i] = yari + Math.min(0.999, Math.max(0, (Math.atan2(tmp[1] - 0.12, tmp[2]) / Math.PI + 1) * 0.5 + gur)) * 0.999;
    sira[i] = i;
  }
  sira.sort((a, b) => anahtar[a] - anahtar[b]);
  const Lob = new Float32Array(N), loblar = []; let k = 0;
  siniflar.forEach((h) => {
    const n = Math.round(g7[h] / oran); let cx = 0, cy = 0, cz = 0; const bas = k;
    for (let j = 0; j < n && k < N; j++, k++) { const id = sira[k]; Lob[id] = sinifNo(h); cx += P[id * 3]; cy += P[id * 3 + 1]; cz += P[id * 3 + 2]; }
    const m = Math.max(1, k - bas);
    loblar.push({ h, n: g7[h], merkez: [cx / m * 1.08, cy / m * 1.08, cz / m * 1.08] });
  });
  for (; k < N; k++) Lob[sira[k]] = sinifNo(siniflar[siniflar.length - 1] || 'H1');
  const lobBul = {}; loblar.forEach((l) => { lobBul[l.h] = l; });

  const dugumler = [], dugumBul = {};
  function dugumEkle(a, ad, ek) {
    if (dugumBul[a]) return dugumBul[a];
    const d = { k: a, ad, kosu: null, son: null, log: null, canli: null, nabiz: 0, ...ek };
    dugumler.push(d); dugumBul[a] = d; return d;
  }
  dugumEkle('sef', CANLI_AD.sef, { lider: true });
  ((veri.kadro && veri.kadro.robot) || []).forEach((x) => { dugumEkle(x.rol, x.ad || CANLI_AD[x.rol] || x.rol, { kosu: x.kosu, son: x.son, log: x.log }); });
  let konumla = null;
  function canliDugum(rol) {
    rol = ROL_ESLE[rol] || rol;
    if (rol === 'insan') return null;
    if (dugumBul[rol]) return dugumBul[rol];
    const d = dugumEkle(rol, CANLI_AD[rol] || rol, {});
    if (konumla) konumla(d);
    return d;
  }
  const simdi = Date.parse((veri.anlik && veri.anlik.simdi) || (veri.hareket && veri.hareket.simdi) || new Date().toISOString());
  const pencere = simdi - 3600000, olaylar = [];
  ((veri.anlik && veri.anlik.dakika) || []).forEach((d) => {
    const t = Date.parse(d[0]); if (!(t >= pencere)) return;
    const dg = canliDugum(d[2]); if (!dg || !lobBul[d[1]]) return;
    olaylar.push({ t, dg, h: d[1], n: d[3] | 0, kapi: false });
  });
  ((veri.hareket && veri.hareket.son) || []).forEach((s) => {
    const t = Date.parse(s.zaman); if (!(t >= pencere)) return;
    const h = TUR_SINIF[s.tur] || 'H5'; if (!lobBul[h]) return;
    if (s.robot === 'insan') { olaylar.push({ t, dg: null, h, n: 1, kapi: true, satir: s }); return; }
    const dg = canliDugum(s.robot); if (dg) olaylar.push({ t, dg, h, n: 1, kapi: false, satir: s });
  });
  olaylar.sort((a, b) => a.t - b.t);
  ((veri.hareket && veri.hareket.son) || []).forEach((s) => { canliDugum(s.robot); });
  const altin = Math.PI * (3 - Math.sqrt(5)), digerleri = dugumler.filter((d) => !d.lider);
  const YUVA = digerleri.length + 12; let yuvaNo = 0;
  function yuva() { const i = yuvaNo++, y = 1 - (i + 0.5) / YUVA * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * altin; return [Math.cos(a) * rr * 0.62, 0.16 + y * 0.40, Math.sin(a) * rr * 0.62]; }
  dugumBul.sef.p = [0, 0.50, 0.05];
  digerleri.forEach((d) => { d.p = yuva(); });
  konumla = (d) => { if (!d.p) d.p = yuva(); };
  const canliSay = {}; olaylar.forEach((o) => { if (o.dg) canliSay[o.dg.k] = (canliSay[o.dg.k] || 0) + o.n; });
  const R = [], rr2 = rnd(7);
  dugumler.forEach((d) => {
    d.noron = d.kosu != null ? d.kosu : Math.min(400, canliSay[d.k] || 0);
    const s = 0.03 + 0.007 * Math.sqrt(d.noron);
    for (let j = 0; j < d.noron; j++) {
      const u1 = rr2(), u2 = rr2(), u3 = rr2();
      const g1 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2), g2 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.sin(2 * Math.PI * u2);
      const g3 = Math.sqrt(-2 * Math.log(u3 + 1e-9)) * Math.cos(2 * Math.PI * rr2());
      R.push(d.p[0] + g1 * s * 0.5, d.p[1] + g2 * s * 0.5, d.p[2] + g3 * s * 0.5);
    }
  });
  const ciftler = {};
  olaylar.forEach((o) => { ciftler[(o.dg ? o.dg.k : 'insan') + '>' + o.h] = o; });
  const KAPI_P = [0, -0.9, -0.38], hatlar = [];
  Object.keys(ciftler).forEach((c) => {
    const p = c.split('>'), a = p[0] === 'insan' ? KAPI_P : dugumBul[p[0]] && dugumBul[p[0]].p, b = lobBul[p[1]] && lobBul[p[1]].merkez;
    if (a && b) hatlar.push({ a, b, h: p[1] });
  });
  // dalış hedefi: son 60 dakikada en son gerçek hareketi olan robot düğümü (yoksa en çok koşusu kayıtlı olan)
  let hedef = null;
  for (let i = olaylar.length - 1; i >= 0; i--) if (olaylar[i].dg && !olaylar[i].dg.lider) { hedef = olaylar[i].dg; break; }
  if (!hedef) hedef = digerleri.slice().sort((a, b) => (b.kosu || 0) - (a.kosu || 0))[0] || dugumBul.sef;
  return { N, P, Lob, R: new Float32Array(R), loblar, lobBul, dugumler, olaylar, hatlar, toplam, oran, simdi, KAPI_P, canliDugum, hedef };
}

function egri(a, b, t, out) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], l = Math.hypot(m[0], m[1] - 0.1, m[2]) || 1;
  const c = [m[0] + m[0] / l * 0.22, m[1] + 0.12, m[2] + m[2] / l * 0.22], s = 1 - t;
  out[0] = s * s * a[0] + 2 * s * t * c[0] + t * t * b[0];
  out[1] = s * s * a[1] + 2 * s * t * c[1] + t * t * b[1];
  out[2] = s * s * a[2] + 2 * s * t * c[2] + t * t * b[2];
  return out;
}

// Sahne + kamera + her kare güncellemesi. Çizim dış döngüde: renderer.render(B.sahne, B.kamera)
export function beyinKur(S, { azHareket, zemin, girisYaz, tekrarYaz }) {
  let kartDugum = null, dis = null;
  const kok = new THREE.Group(); // beyin gövdesi (noktalar · bağlar · ışıklar): MONEY IN ucunda fabrika dünyasına taşınır
  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.004, 40);
  sahne.add(kamera);
  const U = {
    olcek: uniform(1), olcekK: uniform(1), nSoluk: uniform(1), dpr: uniform(1), lin: uniform(0), kart: uniform(0), giris: uniform(azHareket ? 1 : 0), uzak: uniform(3.6), soluk: uniform(1), lobG: uniformArray(new Array(19).fill(0), 'float'),
  };
  // (1) beyin + robot nöron noktaları: tek örnekli çizim (Sprite + PointsNodeMaterial, piksel boyu)
  const nR = S.R.length / 3, n = S.N + nR;
  const aP = new Float32Array(n * 4), aS = new Float32Array(n * 4), aC = new Float32Array(n * 4);
  const r = rnd(99);
  for (let i = 0; i < n; i++) {
    const robot = i >= S.N;
    const x = robot ? S.R[(i - S.N) * 3] : S.P[i * 3], y = robot ? S.R[(i - S.N) * 3 + 1] : S.P[i * 3 + 1], z = robot ? S.R[(i - S.N) * 3 + 2] : S.P[i * 3 + 2];
    const lb = robot ? 0 : S.Lob[i];
    aP[i * 4] = x; aP[i * 4 + 1] = y; aP[i * 4 + 2] = z; aP[i * 4 + 3] = robot ? -1 : lb;
    // giriş: yıldız alanından beyne toplanma (sahne.js ile aynı ölçek: 1,6–4 birim yarıçap, 0–0,5 gecikme)
    let sx = r() - 0.5, sy = r() - 0.5, sz = r() - 0.5; const l = Math.hypot(sx, sy, sz) || 1, R0 = 1.6 + 2.4 * r();
    aS[i * 4] = sx / l * R0; aS[i * 4 + 1] = sy / l * R0; aS[i * 4 + 2] = sz / l * R0; aS[i * 4 + 3] = r() * 0.5;
    const c = robot ? YESIL : RENK['H' + lb] || RENK.H1;
    aC[i * 4] = c[0]; aC[i * 4 + 1] = c[1]; aC[i * 4 + 2] = c[2]; aC[i * 4 + 3] = robot ? 1 : 0;
  }
  const atP = instancedBufferAttribute(new THREE.InstancedBufferAttribute(aP, 4));
  const atS = instancedBufferAttribute(new THREE.InstancedBufferAttribute(aS, 4));
  const atC = instancedBufferAttribute(new THREE.InstancedBufferAttribute(aC, 4));
  const kNode = Fn(() => { const k = clamp(U.giris.sub(atS.w).div(0.5), 0, 1); return k.mul(k).mul(float(3).sub(k.mul(2))); })();
  const konum = mix(atS.xyz, atP.xyz, kNode);
  // olcekK: beyin fabrika dünyasına S kat büyütülüp konunca derinlik beyin birimine çevrilir (nokta boyu, sis, sönüm aynı kalır)
  const derin = modelViewMatrix.mul(vec4(konum, 1)).z.negate().div(U.olcekK).max(0.001);
  const robotMu = atC.w;
  const g = U.lobG.element(atP.w.max(0).toInt());
  const mN = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  mN.positionNode = konum;
  mN.sizeNode = clamp(mix(float(1.7).add(g), float(5.0).add(U.kart.mul(3)), robotMu).mul(U.olcek).mul(U.dpr).div(derin), 1, 64).div(U.dpr);
  const q = uv().sub(0.5), rr = dot(q, q).mul(4);
  const dus = clamp(float(1).sub(rr), 0, 1);
  const sis = clamp(float(1).sub(derin.sub(U.uzak).mul(0.45)), 0.25, 1);
  const yakin = smoothstep(0.2, 1.1, derin); // dalış: kameraya yaklaşan noktalar iri leke olmadan söner
  const al = mix(float(0.4).add(g.mul(0.22)), float(1), robotMu);
  const enc = (v) => mix(v, pow(v.max(0), vec3(2.2)), U.lin); // ekran değeri → çıkış (lin=1: sRGB çıkış yolunda doğrusala)
  mN.colorNode = vec4(enc(atC.xyz.mul(al).mul(sis).mul(float(0.6).add(kNode.mul(0.4))).mul(dus.mul(dus).mul(yakin).mul(U.soluk).mul(U.nSoluk))), 1);
  mN.opacityNode = float(1);
  const noktalar = new THREE.Sprite(mN); noktalar.count = n; noktalar.frustumCulled = false;
  kok.add(noktalar);

  // (2) bağ çizgileri: yalnız veride görülmüş düğüm→sınıf çiftleri
  const hv = []; const p = [0, 0, 0], p2 = [0, 0, 0], ADIM = 24;
  S.hatlar.forEach((h) => {
    for (let i = 0; i < ADIM; i++) {
      egri(h.a, h.b, i / ADIM, p); egri(h.a, h.b, (i + 1) / ADIM, p2);
      const f = 0.3 + 0.7 * Math.sin(Math.PI * (i + 0.5) / ADIM);
      hv.push(p[0], p[1], p[2], f, p2[0], p2[1], p2[2], f);
    }
  });
  const hatA = uniform(0.16);
  let cizgi = null;
  if (hv.length) {
    const hp = new Float32Array(hv.length / 4 * 3), ha = new Float32Array(hv.length / 4);
    for (let i = 0; i < ha.length; i++) { hp[i * 3] = hv[i * 4]; hp[i * 3 + 1] = hv[i * 4 + 1]; hp[i * 3 + 2] = hv[i * 4 + 2]; ha[i] = hv[i * 4 + 3]; }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); gg.setAttribute('aA', new THREE.BufferAttribute(ha, 1));
    const mH = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    mH.colorNode = vec4(enc(vec3(0.36, 0.62, 1.0).mul(THREE.TSL.attribute('aA', 'float').mul(hatA).mul(U.soluk))), 1);
    mH.opacityNode = float(1);
    cizgi = new THREE.LineSegments(gg, mH); cizgi.frustumCulled = false;
    kok.add(cizgi);
  }

  // (3) ışıklar: gerçek satır darbeleri + düğüm haleleri + onay kapısı + MONEY IN (her kare CPU'dan)
  const ISIK = 4096;
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(ISIK * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(ISIK * 4), 4);
  iP.setUsage(THREE.DynamicDrawUsage); iC.setUsage(THREE.DynamicDrawUsage);
  const nP = instancedDynamicBufferAttribute(iP), nC = instancedDynamicBufferAttribute(iC);
  const mI = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  mI.positionNode = nP.xyz;
  const dI = modelViewMatrix.mul(vec4(nP.xyz, 1)).z.negate().div(U.olcekK).max(0.001);
  // boy < 0: dalış hedefi; tavan yok (kamera yaklaştıkça ekranı doldurur)
  const boyI = nP.w.abs().mul(U.olcek).mul(U.dpr).div(dI);
  mI.sizeNode = select(nP.w.lessThan(0), boyI.min(12000), clamp(boyI, 1, 128)).div(U.dpr);
  const fI = exp(rr.mul(-4)).add(dus.mul(0.35));
  mI.colorNode = vec4(enc(nC.xyz.mul(nC.w).mul(fI).mul(select(rr.greaterThan(1), float(0), float(1))).mul(U.soluk)), 1);
  mI.opacityNode = float(1);
  const isiklar = new THREE.Sprite(mI); isiklar.count = 0; isiklar.frustumCulled = false;
  kok.add(isiklar);
  sahne.add(kok);

  // (4) perde: fabrikanın üstüne bindirmede zemin rengi (geçişte fabrika açılırken incelir)
  const perdeA = uniform(1);
  const mP = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  // beyin doğrusal çıkışla (kodlamasız) çizilir: değer ekrana aynen gider (sahne.js gibi)
  mP.colorNode = enc(vec3(((zemin >> 16) & 255) / 255, ((zemin >> 8) & 255) / 255, (zemin & 255) / 255));
  mP.opacityNode = perdeA;
  const perde = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mP);
  perde.position.z = -0.01; perde.renderOrder = -1; perde.frustumCulled = false;
  kamera.add(perde);

  // ---- durum ----
  const parilti = new Float32Array(19);
  const olaylar = S.olaylar; let oi = 0, tekrarBas = -1; const darbeler = [], canliKuyruk = [];
  const pencereBas = S.simdi - 3600000;
  let kapiNabiz = 0, odulSatir = 0;
  if (azHareket) {
    const top = {}; olaylar.forEach((o) => { top[o.h] = (top[o.h] || 0) + o.n; });
    const mx = Math.max(1, ...Object.values(top));
    Object.keys(top).forEach((h) => { parilti[sinifNo(h)] = 0.15 + 0.6 * top[h] / mx; });
  }
  olaylar.forEach((o) => {
    if (!o.dg) return;
    if (o.satir) o.dg.canli = { zaman: o.satir.zaman, metin: o.satir.tr || o.satir.etiket, sonuc: o.satir.sonuc };
    else if (!o.dg.canli || Date.parse(o.dg.canli.zaman) <= o.t) o.dg.canli = { zaman: new Date(o.t).toISOString(), metin: o.n + ' × ' + SINIF_TR[o.h], sonuc: null };
  });
  function darbe(o) {
    const lb = S.lobBul[o.h]; if (!lb) return;
    const a = o.kapi ? S.KAPI_P : o.dg.p;
    const adet = Math.min(6, Math.max(1, Math.ceil(Math.log2(1 + o.n))));
    for (let i = 0; i < adet; i++) darbeler.push({ a, b: lb.merkez, t0: performance.now() + i * 90, sure: 1100 + 200 * ((o.t / 1000 + i) % 1), h: o.h, kapi: o.kapi });
    if (o.dg) o.dg.nabiz = Math.min(1, o.dg.nabiz + 0.6);
    if (o.dg && o.satir) o.dg.canli = { zaman: o.satir.zaman, metin: o.satir.tr || o.satir.etiket, sonuc: o.satir.sonuc };
    else if (o.dg && (!o.dg.canli || Date.parse(o.dg.canli.zaman) < o.t)) o.dg.canli = { zaman: new Date(o.t).toISOString(), metin: o.n + ' × ' + SINIF_TR[o.h], sonuc: null };
    if (o.kapi) kapiNabiz = 1;
  }
  const kam = { yaw: 1.32, pitch: 0.1, uzak: 3.6, hYaw: 1.32, hPitch: 0.1, hUzak: 3.6 };
  let giris = azHareket ? 1 : 0, girisBas = -1;
  const portre = () => innerWidth / Math.max(1, innerHeight) < 0.8;
  const uzakTaban = () => (portre() ? 5.0 : 3.2);
  kam.uzak = kam.hUzak = uzakTaban();
  const dalis = { u: 0, goz0: new THREE.Vector3(), bak0: new THREE.Vector3() };
  const T3 = new THREE.Vector3(), T4 = new THREE.Vector3(), T5 = new THREE.Vector3(), T6 = new THREE.Vector3();
  const yumu2 = (x) => x * x * (3 - 2 * x);
  const halka = { hedef: null, a: 1, isikA: 1 }; // hedef: 24 × [ndcX, ndcY, px] (fabrika halkasının izdüşümü)

  function boyut(dpr) {
    U.dpr.value = dpr || Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight, asp = W / Math.max(1, H);
    kamera.aspect = asp; kamera.fov = (asp < 0.8 ? 0.95 : 0.7) * 180 / Math.PI; kamera.updateProjectionMatrix();
    // sahne.js gl_PointSize: taban * min(W,H)*dpr/400*(1,9|1,1) / derinlik → three sizeNode piksel × dpr ile çarpar
    U.olcek.value = Math.min(W, H) / 400 * (asp < 0.8 ? 1.9 : 1.1);
    perdeKoy();
  }
  function perdeKoy() {
    const d = Math.max(0.01, kamera.near * 1.5), yuk = Math.tan(kamera.fov * Math.PI / 360) * d * 1.1;
    perde.position.z = -d; perde.scale.set(yuk * kamera.aspect, yuk, 1);
  }
  boyut();

  // dış kamera (MONEY IN ucu): beyin, fabrika kamerasıyla aynı göz ve izdüşümden çizilir
  function disKoy(d) {
    dis = d;
    if (!d) { kok.position.set(0, 0, 0); kok.rotation.set(0, 0, 0); kok.scale.setScalar(1); U.olcekK.value = 1; kamera.near = 0.004; kamera.far = 40; boyut(); return; }
    kok.position.copy(d.konum); kok.rotation.set(0, d.donus, 0); kok.scale.setScalar(d.olcek); U.olcekK.value = d.olcek;
  }
  function disKamera(c) { // c: fabrika kamerası (PerspectiveCamera)
    kamera.position.copy(c.position); kamera.quaternion.copy(c.quaternion);
    kamera.fov = c.fov; kamera.aspect = c.aspect; kamera.near = c.near; kamera.far = c.far; kamera.updateProjectionMatrix(); perdeKoy();
    U.uzak.value = kam.uzak;
  }
  // dinlenik açılış kadrajı (dalışsız), beyin yerel biriminde
  function dinlenik() {
    const { yaw, pitch, uzak } = kam;
    return { goz: new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch) * uzak, 0.05 + Math.sin(pitch) * uzak, Math.cos(yaw) * Math.cos(pitch) * uzak),
      bak: new THREE.Vector3(0, portre() ? 0.06 : -0.12, 0), fov: (innerWidth / Math.max(1, innerHeight) < 0.8 ? 0.95 : 0.7) * 180 / Math.PI };
  }
  function kameraKoy() {
    if (dis) return;
    const { yaw, pitch, uzak } = kam;
    const goz = T3.set(Math.sin(yaw) * Math.cos(pitch) * uzak, 0.05 + Math.sin(pitch) * uzak, Math.cos(yaw) * Math.cos(pitch) * uzak);
    const bak = T4.set(0, portre() ? 0.06 : -0.12, 0);
    if (dalis.u > 0) {
      // dalış: gözden hedef düğüme (hızlanarak), bakış merkezden düğüme
      const h = S.hedef.p, u = Math.min(1, dalis.u / 0.62), e = u * u * (3 - 2 * u), ee = e * e;
      const bakU = Math.min(1, e * 1.6);
      bak.set(bak.x + (h[0] - bak.x) * bakU, bak.y + (h[1] - bak.y) * bakU, bak.z + (h[2] - bak.z) * bakU);
      const yon = new THREE.Vector3(goz.x - h[0], goz.y - h[1], goz.z - h[2]);
      const L = yon.length(); yon.normalize();
      const d = L + (0.012 - L) * ee;
      goz.set(h[0] + yon.x * d, h[1] + yon.y * d, h[2] + yon.z * d);
    }
    kamera.position.copy(goz); kamera.lookAt(bak);
    U.uzak.value = kam.uzak;
  }

  const ar = { iP: iP.array, iC: iC.array };
  // her kare; dönüş: hâlâ iş var mı (sahne.js 'is' bayrağıyla aynı anlam)
  function adim(simdi, dt) {
    let is = false;
    if (giris < 1) {
      if (girisBas < 0) girisBas = simdi;
      giris = Math.min(1, (simdi - girisBas) / 1600); is = true;
      const e = 1 - Math.pow(1 - giris, 3);
      if (girisYaz) girisYaz(giris >= 1 ? 1 : e);
      kam.yaw = kam.hYaw = 1.32 + (1 - e) * 2.6; kam.uzak = kam.hUzak = uzakTaban() * (1 + (1 - e) * 0.9); kam.pitch = kam.hPitch = 0.1 + (1 - e) * 0.5;
      if (giris >= 1 && !azHareket) tekrarBaslat();
    }
    U.giris.value = giris;
    kam.yaw += (kam.hYaw - kam.yaw) * Math.min(1, dt * 10); kam.pitch += (kam.hPitch - kam.pitch) * Math.min(1, dt * 10); kam.uzak += (kam.hUzak - kam.uzak) * Math.min(1, dt * 8);
    if (Math.abs(kam.hYaw - kam.yaw) + Math.abs(kam.hPitch - kam.pitch) + Math.abs(kam.hUzak - kam.uzak) > 1e-3) is = true;
    if (tekrarBas >= 0) {
      const il = Math.min(1, (simdi - tekrarBas) / 1000 / TEKRAR_SN), anT = pencereBas + il * 3600000;
      while (oi < olaylar.length && olaylar[oi].t <= anT) darbe(olaylar[oi++]);
      if (tekrarYaz) tekrarYaz(il, anT);
      if (il >= 1) { while (oi < olaylar.length) darbe(olaylar[oi++]); tekrarBas = -1; if (tekrarYaz) tekrarYaz(-1); }
      is = true;
    }
    while (canliKuyruk.length && canliKuyruk[0].zaman <= simdi) darbe(canliKuyruk.shift().o);
    if (canliKuyruk.length) is = true;
    kameraKoy(); kamera.updateMatrixWorld(); // halka biçim değişimi kameranın bu karedeki yerine göre yapılır
    noktalar.visible = U.nSoluk.value > 0.005; if (cizgi) cizgi.visible = noktalar.visible; // sönmüş 147 bin nokta çizilmez (WebKit'te dolum maliyeti)
    let nI = 0, ka = halka.isikA; const pp = [0, 0, 0];
    const koy = (x, y, z, sz, cr, cg, cb, a) => { if (nI >= ISIK) return; const o = nI * 4; ar.iP[o] = x; ar.iP[o + 1] = y; ar.iP[o + 2] = z; ar.iP[o + 3] = sz; ar.iC[o] = cr; ar.iC[o + 1] = cg; ar.iC[o + 2] = cb; ar.iC[o + 3] = a * ka; nI++; };
    for (let i = darbeler.length - 1; i >= 0; i--) {
      const d = darbeler[i], t = (simdi - d.t0) / d.sure;
      if (t < 0) { is = true; continue; }
      if (t >= 1) { const k = sinifNo(d.h); parilti[k] = Math.min(0.7, parilti[k] + 0.2); darbeler.splice(i, 1); continue; }
      is = true; const c = d.kapi ? [1, 0.85, 0.5] : RENK[d.h];
      for (let s = 0; s < 7; s++) { const tt = t - s * 0.035; if (tt < 0) break; egri(d.a, d.b, tt, pp); koy(pp[0], pp[1], pp[2], (s ? 7 : 13) * (1 - s / 8), c[0], c[1], c[2], s ? 0.55 * (1 - s / 7) : 1.0); }
    }
    for (let h = 0; h < 19; h++) {
      if (parilti[h] > 0.002) {
        if (!azHareket) { parilti[h] *= Math.exp(-dt * 0.9); is = true; }
        const lb = S.lobBul['H' + h]; if (lb) { const cc = RENK['H' + h]; koy(lb.merkez[0], lb.merkez[1], lb.merkez[2], 80 * parilti[h], cc[0], cc[1], cc[2], 0.12 * parilti[h]); }
      } else parilti[h] = 0;
      U.lobG.array[h] = parilti[h];
    }
    S.dugumler.forEach((d) => {
      if (d.nabiz > 0.002) { if (!azHareket || d !== kartDugum) d.nabiz *= Math.exp(-dt * 1.6); is = true; } else d.nabiz = 0;
      const hedef = d === S.hedef && dalis.u > 0, secili = d === kartDugum;
      const c = d.lider ? [0.9, 0.95, 1] : YESIL;
      const boy = (d.lider ? 30 : 20) + 34 * d.nabiz + (secili ? 18 : 0) + (hedef ? 60 * dalis.u : 0);
      koy(d.p[0], d.p[1], d.p[2], hedef ? -boy : boy, c[0], c[1], c[2], hedef ? 1 - Math.min(1, Math.max(0, (dalis.u - 0.3) / 0.22)) : 0.35 + 0.65 * d.nabiz + (secili ? 0.4 : 0)); // hedef ışığı ekranı yeşile boğmadan söner
    });
    if (kapiNabiz > 0.002) { kapiNabiz *= Math.exp(-dt * 1.2); is = true; } else kapiNabiz = 0;
    for (let a = 0; a < 56; a++) { const aa = a / 56 * Math.PI * 2; koy(S.KAPI_P[0] + Math.cos(aa) * 0.3, S.KAPI_P[1], S.KAPI_P[2] + Math.sin(aa) * 0.3, 8 + 8 * kapiNabiz, 1, 0.82, 0.5, 0.6 + 0.4 * kapiNabiz); }
    // MONEY IN çekirdeği (sahne.js: 24 noktalı halka; satır yoksa sönük 0,22, satır varsa yanar). Dalışta bu halka ekranda
    // fabrikanın ufuktaki halkasının (aynı 24 nokta) izdüşümüne biçim değiştirir: eşleşmeli kesme
    ka = 1;
    const m = halka.hedef && dalis.u > 0 ? yumu2(Math.min(1, Math.max(0, (dalis.u - 0.12) / 0.5))) : 0;
    if (odulSatir > 0 && m === 0) koy(0, 0.05, 0, 90, ALTIN[0], ALTIN[1], ALTIN[2], 0.9);
    for (let b = 0; b < 24; b++) {
      if (odulSatir > 0 && m === 0) break;
      const bb = b / 24 * Math.PI * 2, hx = Math.cos(bb) * 0.09, hy = 0.05 + Math.sin(bb) * 0.09, al = (odulSatir > 0 ? 1 : 0.22) * halka.a;
      if (m <= 0) { koy(hx, hy, 0, 4, ALTIN[0], ALTIN[1], ALTIN[2], al); continue; }
      T5.set(hx, hy, 0); const dn = Math.max(1e-4, -T5.clone().applyMatrix4(kamera.matrixWorldInverse).z); T5.project(kamera);
      const t = halka.hedef[b], ox = T5.z < 1 ? T5.x : t[0], oy = T5.z < 1 ? T5.y : t[1];
      const nx = ox + (t[0] - ox) * m, ny = oy + (t[1] - oy) * m;
      const px0 = 4 * U.olcek.value / dn, px = Math.min(128, px0) + (t[2] - Math.min(128, px0)) * m;
      T6.set(nx, ny, 0.5).unproject(kamera).sub(kamera.position).normalize().multiplyScalar(0.05).add(kamera.position);
      koy(T6.x, T6.y, T6.z, -(px * 0.05 / U.olcek.value), ALTIN[0], ALTIN[1], ALTIN[2], al); // eksi: boy tavanı yok (fabrika noktasıyla aynı piksel)
    }
    isiklar.count = nI; iP.needsUpdate = true; iC.needsUpdate = true;
    iP.clearUpdateRanges(); iP.addUpdateRange(0, nI * 4); iC.clearUpdateRanges(); iC.addUpdateRange(0, nI * 4);
    hatA.value = 0.16 + 0.10 * Math.min(1, darbeler.length / 10);
    return is;
  }
  function tekrarBaslat() { if (!olaylar.length) return; oi = 0; tekrarBas = performance.now(); }

  // dokunuş → ekrandaki en yakın düğüm (30 px)
  function enYakin(x, y) {
    let en = null, enD = 30; const v = new THREE.Vector3();
    S.dugumler.forEach((d) => {
      v.set(d.p[0], d.p[1], d.p[2]).project(kamera); if (v.z > 1) return;
      const dd = Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y);
      if (dd < enD) { enD = dd; en = d; }
    });
    return en;
  }
  function surukle(dx, dy) { kam.hYaw -= dx * 0.006; kam.hPitch = Math.max(-0.9, Math.min(1.1, kam.hPitch + dy * 0.004)); giris = 1; U.giris.value = 1; }
  // yeni dakika: gerçek zamanında (son dakikaya yayılarak) yanar
  let sonDk = olaylar.reduce((m, o) => Math.max(m, o.t), 0);
  function yeniAnlik(a) {
    if (!a || azHareket) return false;
    const yeni = [];
    (a.dakika || []).forEach((d) => {
      const t = Date.parse(d[0]); if (!(t > sonDk)) return;
      const dg = S.canliDugum(d[2]); if (!dg || !S.lobBul[d[1]]) return;
      yeni.push({ t, dg, h: d[1], n: d[3] | 0, kapi: false });
    });
    if (!yeni.length) return false;
    sonDk = yeni.reduce((m, o) => Math.max(m, o.t), sonDk);
    const s = performance.now();
    yeni.forEach((o, i) => { canliKuyruk.push({ zaman: s + i * (48000 / yeni.length), o }); });
    return true;
  }
  return {
    sahne, kamera, U, perdeA, dalis, boyut, adim, enYakin, surukle, yeniAnlik, kok, disKoy, disKamera, dinlenik, disMi: () => !!dis,
    odul: (n) => { odulSatir = n | 0; },
    hedefSec: (d) => { S.hedef = d; },
    yakinlas: (f) => { kam.hUzak = Math.min(6, Math.max(1.6, kam.hUzak * f)); giris = 1; U.giris.value = 1; },
    // beynin ekrandaki kutusu (dinlenik kadrajda): sapın ucu dahil sınır kutusunun izdüşümü, kenarlardan 8 px pay
    beyinKutu: () => {
      kamera.updateMatrixWorld(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const v = new THREE.Vector3();
      for (const x of [-0.66, 0.66]) for (const y of [-1.0, 0.8]) for (const z of [-0.95, 0.95]) { v.set(x, y, z).project(kamera); const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
      x0 = Math.max(8, x0); y0 = Math.max(8, y0); x1 = Math.min(innerWidth - 8, x1); y1 = Math.min(innerHeight - 8, y1);
      return x1 > x0 && y1 > y0 ? { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) } : null;
    },
    halka,
    kartSec: (d) => { kartDugum = d; U.kart.value = d ? 1 : 0; if (d) d.nabiz = 1; },
    girisBitti: () => giris >= 1,
    olcum: () => ({ nokta: n, isik: isiklar.count, darbe: darbeler.length, hedef: S.hedef && S.hedef.ad, toplam: S.toplam, sinif: SINIF_TR }),
  };
}

// ---------------- HUD (sahne.js hudKur · durumYaz · kartAc ile aynı yazılar; landing-beyin-kaymaz kimlikleri) ----------------
const $ = (q) => document.querySelector(q);
const sayi = (n) => (n == null ? '—' : Number(n).toLocaleString('tr-TR'));
function once(iso) {
  if (!iso) return '—';
  const d = (Date.now() - Date.parse(iso)) / 60000;
  if (d < 1) return 'az önce';
  if (d < 60) return Math.round(d) + ' dk önce';
  if (d < 48 * 60) return Math.round(d / 60) + ' sa önce';
  return Math.round(d / 1440) + ' gün önce';
}
const saat = (iso) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const tarih = (iso) => new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const DURUM = { basarili: 'başarılı', gecti: 'geçti', kaydedildi: 'kaydedildi', bekliyor: 'bekliyor', hata: 'hata', kaldi: 'kaldı', sapti: 'saptı', eksik: 'eksik', yarim: 'yarım', bitti: 'bitti', beklemede: 'beklemede' };
export function durumYaz(hal, iso) {
  const d = $('#sb-durum'), y = $('#sb-durum-y'); if (!d) return;
  d.setAttribute('data-hal', hal);
  y.textContent = hal === 'yukleniyor' ? 'kayıtlar okunuyor…' : hal === 'okunamadi' ? 'kayıt okunamadı' : (hal === 'canli' ? 'canlı · son yazım ' : 'akış durdu · son yazım ') + once(iso);
}
export function akisHali(hareket) {
  const sy = hareket && hareket.son_yazim;
  if (!sy) return ['okunamadi', null];
  return [(Date.now() - Date.parse(sy)) / 60000 <= 20 ? 'canli' : 'durdu', sy];
}
export function beyinHud(S, veri, azHareket) {
  const h = akisHali(veri.hareket); durumYaz(h[0], h[1]);
  if (azHareket) bagYaz(S.toplam);
  $('#sb-alt').textContent = S.oran > 1 ? 'Her nokta ' + S.oran + ' kayıt. Satır yoksa hiçbir şey kıpırdamaz.' : 'Her nokta bir kayıt, her ışık yeni bir satır. Satır yoksa hiçbir şey kıpırdamaz.';
  $('#sb-birim').textContent = 'hareket · son 7 gün';
  $('#sb-bag').textContent = sayi(S.dugumler.length) + ' robot · ' + sayi(S.hatlar.length) + ' bağlantı';
  const insan = ((veri.hareket && veri.hareket.son) || []).filter((s) => s.robot === 'insan')[0];
  $('#sb-kapi-son').textContent = insan ? 'son insan onayı ' + once(insan.zaman) : '';
  odulYaz(veri.odul);
  const an = veri.anlik;
  if (an) {
    const kos = an.kosan || {}, k = (kos.ust_oturum || 0) + (kos.alt_ajan || 0) + (kos.denetci || 0) + (kos.robot || 0) + (kos.is_akisi || 0);
    const c = S.olaylar.reduce((t, o) => t + o.n, 0);
    $('#sb-son60').textContent = sayi(c) + ' olay · ' + sayi(k) + ' robot şu an koşuyor';
  }
  if (!S.olaylar.length) $('#sb-tekrar-y').textContent = 'son 60 dakikada satır yok · ışık yanmıyor';
}
export function odulYaz(od) {
  const n = od && typeof od.satir === 'number' ? od.satir : null;
  $('#sb-para').setAttribute('data-yandi', n > 0 ? '1' : '0');
  $('#sb-para-y').textContent = n == null ? 'gelir defteri okunamadı' : n > 0 ? 'gelir defterinde ' + n + ' kanıtlı satır · ödül ışığı yandı' : 'gelir defterinde 0 satır · ödül ışığı yalnız gerçek ödemede yanar';
}
// landing-beyin-kaymaz: #sb-sayi (gizli) → #lp-bag "Recla Beyni · N hareket · son 7 gün"
export function bagYaz(n) {
  const t = sayi(n); $('#sb-sayi').textContent = t;
  $('#lp-bag').textContent = 'Recla Beyni · ' + t + ' hareket · son 7 gün';
}
export function tekrarCubuk(il, anT) {
  const c = $('#sb-tekrar-c'), y = $('#sb-tekrar-y');
  if (il < 0) { y.textContent = 'son 60 dakika oynadı · yeni dakika gelince gerçek zamanında yanar'; return; }
  c.style.transform = 'scaleX(' + il + ')';
  y.textContent = 'son 60 dakika · 12 sn\'de · ' + saat(new Date(anT).toISOString());
}
export function kartAc(d) {
  const k = $('#sb-kart'); k.hidden = false;
  $('#sb-kart-ad').textContent = d.ad;
  $('#sb-kart-kosu').textContent = d.kosu != null ? sayi(d.kosu) + ' koşu kayıtlı' : '';
  const c = d.canli;
  $('#sb-kart-canli').textContent = c ? 'son hareket · ' + once(c.zaman) + ' · ' + c.metin + (c.sonuc ? ' · ' + (DURUM[c.sonuc] || c.sonuc) : '') : 'bu robotun canlı akışta satırı yok';
  $('#sb-kart-kosu-son').textContent = d.son && d.son.tarih ? 'son koşu · ' + tarih(d.son.tarih) + ' · ' + (DURUM[d.son.durum] || d.son.durum || '') + (d.son.baslik ? ' · ' + d.son.baslik : '') : '';
  const a = $('#sb-kart-iz');
  if (d.log) { a.hidden = false; a.href = d.log; a.querySelector('span').textContent = d.log; } else a.hidden = true;
  $('#sb-kart-kapat').focus({ preventScroll: true });
}
export function kartKapat() { const k = $('#sb-kart'); if (k) k.hidden = true; }
// robot başına son hareket (sahne.js: 2,5 sn sonra, tembel)
export function tamUygula(S, t) {
  (t.son || []).slice().reverse().forEach((s) => {
    const d = s.robot !== 'insan' && S.canliDugum(s.robot); if (!d) return;
    if (!d.canli || Date.parse(d.canli.zaman) <= Date.parse(s.zaman)) d.canli = { zaman: s.zaman, metin: s.tr || s.etiket, sonuc: s.sonuc };
  });
  ((t.ajan && t.ajan.son) || []).forEach((a) => {
    const d = S.canliDugum(a.rol); if (!d) return;
    if (!d.canli || Date.parse(d.canli.zaman) < Date.parse(a.zaman)) d.canli = { zaman: a.zaman, metin: a.adim + ' araç adımı', sonuc: a.sonuc };
  });
}

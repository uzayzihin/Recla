// Recla Beyni · three.js sürümü (Karma 1): assets/sahne-beyin/sahne.js'in biçim + düğüm + olay mantığı, ayrı WebGL bağlamı açmadan
// fabrika sahnesinin içinde. Noktalar: /robots/hareket.json sinif.g7 (son 7 gün sınıf sayımı) · düğümler: kadro.json robotları + canlı roller ·
// olaylar: /robots/anlik.json dakika satırları + /robots/hareket.json son satırları (yalnız son 60 dk). Olay yoksa ışık yok.
import * as THREE from 'three/webgpu';

export const NOKTA_SINIR = 50000; // telefon: her nokta k kayıt (k = ceil(toplam / sınır)); fps ≥ 50 ölçümüyle seçildi
export const SINIF_AD = { H1: 'okunan', H2: 'ölçülen', H3: 'denenen', H4: 'reddedilen', H5: 'yapılan', H6: 'üretilen', H7: 'karar verilen', H8: 'onaylanan',
  H9: 'iletilen', H10: 'gelen', H11: 'devredilen', H12: 'tetiklenen', H13: 'bekleyen', H14: 'kapatılan', H15: 'yarım kalan', H16: 'atlanan', H17: 'öğrenilen', H18: 'yayınlanan' };
export const RENK = {
  H1: [0.36, 0.62, 1.0], H2: [0.30, 0.82, 1.0], H3: [0.56, 0.46, 1.0], H4: [1.0, 0.42, 0.40], H5: [0.80, 0.88, 1.0],
  H6: [0.25, 0.92, 0.80], H7: [1.0, 0.82, 0.40], H8: [1.0, 0.80, 0.30], H9: [0.48, 0.70, 1.0], H10: [0.26, 0.50, 1.0],
  H11: [0.70, 0.56, 1.0], H12: [1.0, 0.66, 0.30], H13: [0.55, 0.60, 0.72], H14: [0.62, 0.66, 0.80], H15: [1.0, 0.58, 0.30],
  H16: [0.50, 0.54, 0.64], H17: [0.60, 1.0, 0.50], H18: [1.0, 1.0, 1.0],
};
const CANLI_AD = { sef: 'Recla · şef', curutucu: 'Çürütücü', genel: 'Genel oturum', alt_ajan: 'Alt ajan', sinayici: 'Sınayıcı', 'soguk-okur': 'Soğuk okur',
  akis: 'Akış', birlestirme: 'Birleştirme', yayin: 'Yayın', organizasyon: 'Organizasyon', kurulum: 'Kurulum', 'musteri-bulma': 'Aday bulma' };
const ROL_ESLE = { ust_oturum: 'sef', ders: 'kaynak-izi' };
const TUR_SINIF = { akis_calismasi: 'H5', birlesme: 'H5', denetim: 'H2', kosu: 'H5', ozdenetim: 'H2', kayit: 'H5', sinama: 'H3', yayin: 'H18' }; // sahne.js ile aynı
const sinifNo = (h) => parseInt(String(h).slice(1), 10) || 0;
function rnd(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// iki yarıküre + beyincik + beyin sapı (sahne.js beyinNoktasi ile aynı biçim)
function beyinNoktasi(r, out) {
  const u = r(); const parca = u < 0.80 ? 0 : u < 0.95 ? 1 : 2;
  const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
  const sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th);
  const kab = r() < 0.9 ? 0.9 + 0.1 * Math.sqrt(r()) : Math.pow(r(), 0.5) * 0.9;
  let x, y, z;
  if (parca === 0) {
    const sag = r() < 0.5 ? -1 : 1;
    const kiv = 1 + 0.075 * Math.sin(9 * sy + 3 * Math.sin(7 * sz)) * Math.sin(8 * sz + 2.5 * Math.sin(6 * sx)) + 0.025 * Math.sin(23 * sz + 11 * sy);
    const ry = sy > 0 ? 0.64 : 0.40 + 0.16 * Math.exp(-Math.pow((sz - 0.15) / 0.38, 2));
    const rz = 0.92 * (sz > 0 ? 0.96 : 1.0), rx = 0.58 * (1 - 0.18 * Math.max(0, sz) * Math.max(0, sz));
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

// veri → noktalar + düğümler (yerel birim beyin koordinatı; beyin ön yüzü +z = izleyiciye dönük)
export function beyinVeri(hareket, kadro) {
  const g7 = (hareket && hareket.sinif && hareket.sinif.g7) || {};
  const siniflar = Object.keys(g7).filter((h) => g7[h] > 0 && SINIF_AD[h]).sort((a, b) => sinifNo(a) - sinifNo(b));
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
  const Lob = new Uint8Array(N); let k = 0;
  for (const h of siniflar) { const n = Math.round(g7[h] / oran); for (let j = 0; j < n && k < N; j++, k++) Lob[sira[k]] = sinifNo(h); }
  for (; k < N; k++) Lob[sira[k]] = sinifNo(siniflar[siniflar.length - 1] || 'H1');
  // düğümler
  const dugumler = [], dugumBul = {};
  const ekle = (anah, ad, ek) => { if (dugumBul[anah]) return dugumBul[anah]; const d = { k: anah, ad, kosu: null, son: null, canli: null, nabiz: 0, olay60: 0, ...ek }; dugumler.push(d); dugumBul[anah] = d; return d; };
  ekle('sef', CANLI_AD.sef, { lider: true });
  for (const x of (kadro && kadro.robot) || []) ekle(x.rol, x.ad || CANLI_AD[x.rol] || x.rol, { kosu: x.kosu, son: x.son });
  const altin = Math.PI * (3 - Math.sqrt(5));
  let yuvaNo = 0; const YUVA = dugumler.length - 1 + 12;
  const yuva = () => { const i = yuvaNo++, y = 1 - (i + 0.5) / YUVA * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * altin; return [Math.cos(a) * rr * 0.62, 0.16 + y * 0.40, Math.sin(a) * rr * 0.62]; };
  dugumBul.sef.p = [0, 0.50, 0.05];
  for (const d of dugumler) if (!d.lider) d.p = yuva();
  const canliDugum = (rol) => {
    rol = ROL_ESLE[rol] || rol;
    if (!rol || rol === 'insan') return null;
    if (dugumBul[rol]) return dugumBul[rol];
    const d = ekle(rol, CANLI_AD[rol] || rol, {}); d.p = yuva(); d.yeni = true; return d;
  };
  // robot kümesi: kayıtlı her koşu bir nöron (sahne.js ile aynı; en çok 400)
  const R = [], rr2 = rnd(7);
  for (const d of dugumler) {
    const n = Math.min(400, d.kosu || 0), s = 0.03 + 0.007 * Math.sqrt(n);
    for (let j = 0; j < n; j++) {
      const u1 = rr2(), u2 = rr2(), u3 = rr2();
      const g1 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2), g2 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.sin(2 * Math.PI * u2);
      const g3 = Math.sqrt(-2 * Math.log(u3 + 1e-9)) * Math.cos(2 * Math.PI * rr2());
      R.push(d.p[0] + g1 * s * 0.5, d.p[1] + g2 * s * 0.5, d.p[2] + g3 * s * 0.5);
    }
  }
  return { N, P, Lob, R: new Float32Array(R), toplam, oran, dugumler, dugumBul, canliDugum, siniflar, g7 };
}

// olaylar: son 60 dk (anlik.simdi'ye göre) · dakika no 0..59 · düğüm · sınıf · adet
export function olaylarKur(B, anlik, hareket) {
  const simdiIso = (anlik && anlik.simdi) || (hareket && hareket.simdi);
  if (!simdiIso) return { olay: [], kapi: [], simdi: null, durdu: true };
  const simdi = Date.parse(simdiIso), bas = simdi - 3600000, olay = [], kapi = [];
  for (const d of (anlik && anlik.dakika) || []) {
    const t = Date.parse(d[0]); if (!(t >= bas && t <= simdi)) continue;
    const dg = B.canliDugum(d[2]); if (!dg) continue;
    olay.push({ t, dk: Math.min(59, Math.floor((t - bas) / 60000)), dg, h: d[1], n: d[3] | 0 });
  }
  for (const s of (hareket && hareket.son) || []) {
    const t = Date.parse(s.zaman); if (!(t >= bas && t <= simdi)) continue;
    const dk = Math.min(59, Math.floor((t - bas) / 60000));
    if (s.robot === 'insan') { kapi.push({ t, dk, kapi: true }); continue; }
    const dg = B.canliDugum(s.robot); if (!dg) continue;
    olay.push({ t, dk, dg, h: TUR_SINIF[s.tur] || 'H5', n: 1, satir: s });
    if (!dg.canli || Date.parse(dg.canli.zaman) < t) dg.canli = { zaman: s.zaman, metin: s.tr || s.etiket, sonuc: s.sonuc };
  }
  for (const d of B.dugumler) d.olay60 = 0;
  for (const o of olay) o.dg.olay60 += o.n;
  const yas = (Date.now() - simdi) / 60000;
  return { olay, kapi, simdi: new Date(simdi), durdu: !((olay.length || kapi.length) && yas < 20) };
}

// three.js nesneleri: nokta bulutu (Sprite + PointsNodeMaterial örnekleme; tek çizim çağrısı)
export function beyinNesne(B) {
  const { instancedBufferAttribute, uv, float, vec4, uniform, smoothstep, length } = THREE.TSL;
  const grup = new THREE.Group();
  const n = B.N + B.R.length / 3;
  const poz = new Float32Array(n * 3), renk = new Float32Array(n * 4);
  poz.set(B.P, 0); poz.set(B.R, B.N * 3);
  for (let i = 0; i < B.N; i++) { const c = RENK['H' + B.Lob[i]] || RENK.H1; renk.set([c[0], c[1], c[2], 0.42], i * 4); }
  for (let j = B.N; j < n; j++) renk.set([0.204, 0.78, 0.349, 1], j * 4);
  const gor = uniform(0);
  const mat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: false, fog: false });
  const pa = new THREE.InstancedBufferAttribute(poz, 3), ca = new THREE.InstancedBufferAttribute(renk, 4);
  mat.positionNode = instancedBufferAttribute(pa);
  const c = instancedBufferAttribute(ca);
  const r = length(uv().sub(0.5)).mul(2);
  const yum = float(1).sub(smoothstep(0.0, 1.0, r));
  mat.colorNode = vec4(c.xyz.mul(c.w).mul(yum).mul(gor), 1);
  mat.opacityNode = yum.mul(gor);
  mat.sizeNode = float(1.5);
  const bulut = new THREE.Sprite(mat);
  bulut.count = n; bulut.frustumCulled = false;
  grup.add(bulut);
  return { grup, gor, n };
}

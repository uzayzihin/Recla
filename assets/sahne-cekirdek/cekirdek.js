(function () {
  "use strict";
  // /sahne/cekirdek · Reader Core sahnesi. Beyin programının (sahne-beyin/sahne.js) biçim formülü, veri yükleyicisi ve
  // çizicileri aynen kullanılır (window.ReclaBeyin); bu dosya yalnız dış dünyayı, kamerayı, akışları, HUD'u ve kartı ekler.
  var B = window.ReclaBeyin;
  var $ = function (s) { return document.querySelector(s); };
  var tuval = $("#ck-tuval");
  if (!B || !tuval) { if ($("#ck-yok")) $("#ck-yok").hidden = false; return; }
  var Q = new URLSearchParams(location.search), DIL = B.DIL, HAREKET_AZ = B.HAREKET_AZ;
  var TR = DIL !== "en";

  /* ---------- lob renkleri: 1-18 beyin sınıfları (sahne.js RENK) · 19-24 çekirdek (sahne.js) · 25-31 dış dünya ---------- */
  var LOB_EK = {
    19: [1, 0.77, 0.24, 1.0], 20: [1, 0.60, 0.0, 1.0], 21: [0.36, 0.62, 1.0, 0.32], 22: [1, 0.27, 0.23, 0.42], 23: [0.62, 0.82, 1.0, 1.0], 24: [1, 0.82, 0.5, 0.85],
    25: [0.46, 0.56, 0.80, 0.9],   // Max gövdesi, kapak, klavye
    26: [0.204, 0.78, 0.349, 1.0],  // iş ortağı sunucusu
    27: [0.62, 0.90, 0.69, 0.9],    // telefon
    28: [0.36, 0.62, 1.0, 0.6],    // soru / hüküm hattı
    29: [1, 0.77, 0.24, 0.8],       // Lockrule yolu, Depo
    30: [0.90, 0.95, 1.0, 1.0],    // The Reader halkası
    31: [1, 0.27, 0.23, 0.35]       // Kanca çarpma yolu
  };

  /* ---------- dış dünya geometrisi (beyin ölçeğinde; beyin ≈ 1.2 genişlik, çekirdek yarıçap 0.085) ----------
     Kutular, halkalar ve yollar renkli ÇİZGİ (S.H2, sahne.js'in çizgi hattı); yalnız tuşlar nokta. Çizgi yaklaşınca keskin kalır. */
  var EK = [], EKL = [], H2 = [];
  function ek(x, y, z, l) { EK.push(x, y, z); EKL.push(l); }
  function cz(a, b, c, al) { H2.push(a[0], a[1], a[2], 1, c[0], c[1], c[2], al, b[0], b[1], b[2], 1, c[0], c[1], c[2], al); }
  function kutuC(c, w, h, d, col, al) {
    var x0 = c[0] - w / 2, x1 = c[0] + w / 2, y0 = c[1] - h / 2, y1 = c[1] + h / 2, z0 = c[2] - d / 2, z1 = c[2] + d / 2;
    var K = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { cz(K[e[0]], K[e[1]], col, al); });
  }
  function halkaC(c, r, n, duzlem, col, al) {
    var P = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; P.push(duzlem === "xy" ? [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]] : duzlem === "xz" ? [c[0] + Math.cos(t) * r, c[1], c[2] + Math.sin(t) * r] : [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * Math.sin(0.35), c[2] + Math.sin(t) * r * Math.cos(0.35)]); }
    for (var j = 0; j < n; j++) cz(P[j], P[(j + 1) % n], col, al);
  }
  function kesikC(pts, col, al, dash, gap) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = 0;
      while (t < L) { var t2 = Math.min(L, t + dash); cz([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, a[2] + (b[2] - a[2]) * t / L], [a[0] + (b[0] - a[0]) * t2 / L, a[1] + (b[1] - a[1]) * t2 / L, a[2] + (b[2] - a[2]) * t2 / L], col, al); t += dash + gap; }
    }
  }
  var C_MAX = [0.46, 0.56, 0.80], C_ALTIN = [1, 0.77, 0.24], C_KAPI = [1, 0.82, 0.5], C_YESIL = [0.204, 0.78, 0.349], C_ACIKY = [0.62, 0.9, 0.69], C_ACIKM = [0.62, 0.82, 1], C_KIRMIZI = [1, 0.27, 0.23], C_BEYAZ = [0.9, 0.95, 1];
  // Kopya · MacBook Pro M4 Max: gövde, kapak, klavye (beyin sapı −1.0'a iner; gövde altında)
  var MAX = [0, -1.16, 0];
  kutuC(MAX, 3.2, 0.08, 2.2, C_MAX, 0.85);
  kutuC([0, -0.14, -1.12], 3.2, 2.0, 0.03, C_MAX, 0.85);                                   // kapak (dik)
  cz([-1.5, 0.78, -1.1], [1.5, 0.78, -1.1], C_MAX, 0.35); cz([-1.5, -1.06, -1.1], [1.5, -1.06, -1.1], C_MAX, 0.35); // ekran çerçevesi
  var KLAVYE = [0, -1.1, 0.55]; kutuC(KLAVYE, 1.9, 0.02, 0.72, C_MAX, 0.7);
  for (var r = 0; r < 6; r++) for (var c = 0; c < 15; c++) ek(KLAVYE[0] - 0.84 + c * 0.12, KLAVYE[1] + 0.02, KLAVYE[2] - 0.3 + r * 0.115, 25);
  var PARMAK = [KLAVYE[0] + 0.84, KLAVYE[1] + 0.03, KLAVYE[2] - 0.3];                    // sağ üst tuş: parmak izi okuyucusu
  halkaC(PARMAK, 0.07, 40, "xz", C_ALTIN, 0.95); halkaC(PARMAK, 0.045, 28, "xz", C_ALTIN, 0.7);
  // Depo · GitHub: tepede altıgen kasa
  var DEPO = [0, 3.4, 0];
  (function () { var U = [], A = []; for (var i = 0; i < 6; i++) { var t = i / 6 * Math.PI * 2; U.push([Math.cos(t) * 0.5, 3.54, Math.sin(t) * 0.5]); A.push([Math.cos(t) * 0.5, 3.26, Math.sin(t) * 0.5]); } for (var j = 0; j < 6; j++) { cz(U[j], U[(j + 1) % 6], C_ALTIN, 0.9); cz(A[j], A[(j + 1) % 6], C_ALTIN, 0.9); cz(A[j], U[j], C_ALTIN, 0.6); } })();
  var LOCK_ARA = [-2.4, 1.5, 0.9];                                                         // Lockrule yolu: parmak izi → sol kenar → Depo → çekirdek
  kesikC([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0]], C_ALTIN, 0.7, 0.05, 0.035);
  // İş ortakları: sağda, uzakta; sunucu + telefon
  var ORTAK = [[4.0, -0.62, -1.6], [4.6, -0.5, 0], [4.0, -0.62, 1.6]], TELEFON = [];
  ORTAK.forEach(function (p) {
    kutuC(p, 0.55, 0.9, 0.45, C_YESIL, 0.9);
    var t = [p[0] + 0.55, p[1] - 0.25, p[2] + 0.25]; TELEFON.push(t); kutuC(t, 0.17, 0.34, 0.03, C_ACIKY, 0.9);
    cz(t, p, C_ACIKY, 0.5); kesikC([p, [0.09, 0.05, 0]], C_YESIL, 0.45, 0.06, 0.05);
  });
  // The Reader: Max'in önünde altın halka; Air solda
  var OKUR = [0, -0.72, 2.1]; halkaC(OKUR, 0.22, 72, "xy", C_BEYAZ, 0.9); halkaC(OKUR, 0.19, 60, "xy", C_ALTIN, 0.6);
  kesikC([OKUR, PARMAK], C_ALTIN, 0.5, 0.05, 0.04);
  var AIR = [-2.6, -1.2, 1.6]; kutuC(AIR, 1.7, 0.05, 1.2, C_MAX, 0.8); kutuC([-2.6, -0.6, 1.0], 1.7, 1.15, 0.03, C_MAX, 0.8);
  kesikC([OKUR, [AIR[0], AIR[1] + 0.3, AIR[2]]], C_ALTIN, 0.4, 0.05, 0.05);
  // Çekirdeğin çizgileri (noktaların üstüne; yaklaşınca keskin): Authenticity Protocol, okuyucu halka, işleyiş halkası, Mühür sarmalı, Kanca telleri
  (function () {
    var CK = [0, 0.05, 0];
    halkaC(CK, 0.09, 120, "xy", C_ALTIN, 0.5);
    halkaC(CK, 0.069, 120, "egik", C_ACIKM, 0.75);
    halkaC(CK, 0.041, 90, "xz", C_KAPI, 0.8);
    var onceki = null; for (var i = 0; i <= 300; i++) { var t = i / 300, an = t * Math.PI * 2 * 2.6, q = [CK[0] + Math.cos(an) * 0.074, CK[1] - 0.05 + t * 0.1, CK[2] + Math.sin(an) * 0.074]; if (onceki) cz(onceki, q, C_ALTIN, 0.55); onceki = q; }
    var ph = (1 + Math.sqrt(5)) / 2, V = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]];
    var E = [[0, 1], [0, 5], [0, 7], [0, 10], [0, 11], [1, 5], [1, 7], [1, 8], [1, 9], [2, 3], [2, 4], [2, 6], [2, 10], [2, 11], [3, 4], [3, 6], [3, 8], [3, 9], [4, 5], [4, 9], [4, 11], [5, 9], [5, 11], [6, 7], [6, 8], [6, 10], [7, 8], [7, 10], [8, 9], [10, 11]];
    E.forEach(function (ed) { var A = V[ed[0]], Bq = V[ed[1]], la = Math.hypot(A[0], A[1], A[2]), lb = Math.hypot(Bq[0], Bq[1], Bq[2]); cz([CK[0] + A[0] / la * 0.082, CK[1] + A[1] / la * 0.082, CK[2] + A[2] / la * 0.082], [CK[0] + Bq[0] / lb * 0.082, CK[1] + Bq[1] / lb * 0.082, CK[2] + Bq[2] / lb * 0.082], C_KIRMIZI, 0.5); });
  })();

  /* ---------- evrenin geri kalanı (nihai form; kullanıcı 17 Eki: "tek sayfa tek görüntülenme tüm evren istiyorum") ----------
     16 Eki evren eskizinin (plan-anlik/20261014-PROBOT-BILGISAYAR-MIMARI/READER-CORE-SAHNE.html) varlıkları canlı kodda, aynı çizgi
     hattıyla; ölçek eskiz × 0.016, her şey zemine (y = −1.2) oturur. Mevcut değil, potansiyel: kartta "Bugün" ve "Nihai form" ayrı. */
  var ZEMIN = -1.2, C_IZGARA = [0.10, 0.15, 0.27], C_MAVIK = [0.36, 0.62, 1];
  (function () { var x, z; for (x = -8; x <= 10.001; x += 0.5) cz([x, ZEMIN, -5], [x, ZEMIN, 4], C_IZGARA, 0.55); for (z = -5; z <= 4.001; z += 0.5) cz([-8, ZEMIN, z], [10, ZEMIN, z], C_IZGARA, 0.55); })();
  function altigenC(c, r, h, col, al) { var U = [], A = []; for (var i = 0; i < 6; i++) { var t = i / 6 * Math.PI * 2; U.push([c[0] + Math.cos(t) * r, c[1] + h / 2, c[2] + Math.sin(t) * r]); A.push([c[0] + Math.cos(t) * r, c[1] - h / 2, c[2] + Math.sin(t) * r]); } for (var j = 0; j < 6; j++) { cz(U[j], U[(j + 1) % 6], col, al); cz(A[j], A[(j + 1) % 6], col, al); cz(A[j], U[j], col, al * 0.7); } }
  function silindirC(c, r, h, col, al) { halkaC([c[0], c[1] + h / 2, c[2]], r, 40, "xz", col, al); halkaC([c[0], c[1] - h / 2, c[2]], r, 40, "xz", col, al); for (var i = 0; i < 8; i++) { var t = i / 8 * Math.PI * 2; cz([c[0] + Math.cos(t) * r, c[1] - h / 2, c[2] + Math.sin(t) * r], [c[0] + Math.cos(t) * r, c[1] + h / 2, c[2] + Math.sin(t) * r], col, al * 0.6); } }
  function duzlemP(m, a, x, y) { return [m[0] + x * Math.cos(a), m[1] + y, m[2] - x * Math.sin(a)]; }   // y ekseni çevresinde a radyan dönmüş düzlem: yerel (x, y) → dünya
  function duzlemDortgen(m, a, x0, y0, x1, y1, col, al) { var P = [duzlemP(m, a, x0, y0), duzlemP(m, a, x1, y0), duzlemP(m, a, x1, y1), duzlemP(m, a, x0, y1)]; for (var i = 0; i < 4; i++) cz(P[i], P[(i + 1) % 4], col, al); return P; }
  // Depo üçlüsü: Reader Core deposu (yukarıdaki DEPO) · Recla kod deposu · Bilinç deposu
  var DEPO_KOD = [2.7, 3.4, -1.1], DEPO_BILINC = [-2.7, 3.4, -1.1];
  altigenC(DEPO_KOD, 0.45, 0.24, C_ACIKM, 0.9); altigenC(DEPO_BILINC, 0.45, 0.24, C_ACIKY, 0.9);
  // recla.app paneli (8 karo), ayakları zeminde · Supabase
  var SITE = [3.7, 0.0, -3.7], SITE_A = -0.4, SITE_KARO = [];
  duzlemDortgen(SITE, SITE_A, -1.85, -1.05, 1.85, 1.05, C_ACIKM, 0.85);
  [-1.5, 1.5].forEach(function (x) { cz(duzlemP(SITE, SITE_A, x, -1.05), duzlemP(SITE, SITE_A, x, ZEMIN - SITE[1]), C_ACIKM, 0.5); });
  [C_ACIKM, C_YESIL, C_ACIKM, C_ACIKM, C_KAPI, C_ALTIN, C_ACIKM, C_ACIKM].forEach(function (col, i) {
    var cx = i % 2 ? 0.88 : -0.88, cy = 0.68 - Math.floor(i / 2) * 0.46;
    SITE_KARO.push(duzlemDortgen(SITE, SITE_A, cx - 0.78, cy - 0.17, cx + 0.78, cy + 0.17, col, 0.95));
  });
  var SUPA = [6.4, ZEMIN + 0.36, -3.6]; silindirC(SUPA, 0.35, 0.7, C_YESIL, 0.85);   // panelin sağında, iş ortaklarının arkasında
  // Fabrika zemini; 521 kalem motor açılırken hat.json'dan çizilir (huni sıraları, tür rengi)
  var FAB = [-5.3, ZEMIN, -2.7], FAB_W = 4.3, FAB_D = 3.2;
  kutuC([FAB[0], ZEMIN + 0.02, FAB[2]], FAB_W, 0.04, FAB_D, C_KAPI, 0.7);
  function fabrikaCiz(hat) {
    if (!hat || !hat.kalem) return 0;
    var a = hat.alanlar || [], ti = a.indexOf("tur"), hi = a.indexOf("huni"), say = {};
    var TURRENK = { robot: [0.204, 0.78, 0.349], tool: [0.36, 0.62, 1], skill: [1, 0.82, 0.5], engine: [1, 0.77, 0.24], loop: [0.61, 0.77, 1], system: [1, 0.62, 0.04], workflow: [0.75, 0.52, 0.99], swarm: [1, 0.42, 0.38], belirsiz: [0.42, 0.45, 0.5] };
    hat.kalem.forEach(function (k) { var h = k[hi] || 0, c = (say[h] = (say[h] || 0) + 1), x = FAB[0] - FAB_W / 2 + 0.1 + (c - 1) * 0.038, z = FAB[2] - FAB_D / 2 + 0.2 + h * 0.4; cz([x, ZEMIN + 0.04, z], [x, ZEMIN + 0.2, z], TURRENK[(hat.turler || [])[k[ti]]] || TURRENK.belirsiz, 1); });
    return hat.kalem.length;
  }
  // Masters duvarı: 491 kaynak, ayakları zeminde (AI Automation 308 mavi · Strategic Marketing 183 altın)
  var MAS = [-6.4, ZEMIN + 0.95, 1.44], MAS_A = -0.35;   // yüzü iki kameraya da dönük (eskizde 0.55: telefondan kenarı görünüyordu)
  duzlemDortgen(MAS, MAS_A, -1.32, -0.8, 1.32, 0.8, C_ALTIN, 0.8);
  [-1.1, 1.1].forEach(function (x) { cz(duzlemP(MAS, MAS_A, x, -0.8), duzlemP(MAS, MAS_A, x, ZEMIN - MAS[1]), C_ALTIN, 0.45); });
  for (var ki = 0; ki < 491; ki++) { var raf = Math.floor(ki / 62), sut = ki % 62, kx = -1.18 + sut * 0.0385, ky = 0.66 - raf * 0.184; cz(duzlemP(MAS, MAS_A, kx, ky - 0.06), duzlemP(MAS, MAS_A, kx, ky + 0.06), ki < 308 ? C_MAVIK : C_ALTIN, 0.95); }
  // Bilinç yığını (Max'in üstünde, klavyenin sağ arkasında) · hareket defteri (Max'in yanında, zeminde)
  var BIL = [1.25, -1.08, -0.3];
  for (var bi = 0; bi < 3; bi++) kutuC([BIL[0] + (bi % 2) * 0.03, BIL[1] + bi * 0.09, BIL[2] - (bi % 2) * 0.03], 0.48, 0.07, 0.35, C_ACIKY, 0.85);
  var DEF = [2.25, ZEMIN + 0.15, -0.45]; silindirC(DEF, 0.2, 0.3, C_ACIKM, 0.85);
  // The Reader'ın telefonu (The Reader halkasının yanında)
  var TELR = [-0.62, -0.86, 2.3]; kutuC(TELR, 0.17, 0.34, 0.03, C_ALTIN, 0.9);
  // iş ortakları çoğul: dokuz ek sunucu + telefon; ilki (ORTAK[0]) PCS · CryptoHighway, ayağında altın halka
  var EK_ORTAK = [], EK_TEL = [];
  for (var oi = 0; oi < 9; oi++) {
    var op = [5.6 + Math.floor(oi / 3) * 0.74, ZEMIN + 0.45, -1.76 + (oi % 3) * 1.76], ot = [op[0] + 0.48, op[1] - 0.22, op[2] + 0.22];
    EK_ORTAK.push(op); EK_TEL.push(ot); kutuC(op, 0.48, 0.8, 0.4, C_YESIL, 0.75); kutuC(ot, 0.16, 0.32, 0.03, C_ACIKY, 0.8); cz(ot, op, C_ACIKY, 0.4);
    kesikC([op, [0.09, 0.05, 0]], C_YESIL, 0.16, 0.06, 0.08);
  }
  var PCS = [ORTAK[0][0], ZEMIN + 0.02, ORTAK[0][2]]; halkaC(PCS, 0.42, 60, "xz", C_ALTIN, 0.9);
  // MONEY IN küpü; telefonlardan MONEY IN'e, MONEY IN'den The Reader'a (aylık abonelik → PCS Yazılım)
  var MONEYIN = [8.5, ZEMIN + 0.37, 0], ABONE = [MONEYIN, [8.5, ZEMIN + 0.05, 2.6], [0, ZEMIN + 0.05, 2.6], OKUR];
  kutuC(MONEYIN, 0.72, 0.72, 0.72, C_ALTIN, 1); kutuC(MONEYIN, 0.5, 0.5, 0.5, C_ALTIN, 0.5);
  TELEFON.concat(EK_TEL).forEach(function (t) { cz(t, MONEYIN, C_ALTIN, 0.16); });
  kesikC(ABONE, C_ALTIN, 0.55, 0.08, 0.06);
  // bağlar: kod deposu → site ve sunucular · site → Supabase · defter → site · Bilinç deposu → Bilinç · Masters → çekirdek · Fabrika → beyin
  var MAS_CIKIS = duzlemP(MAS, MAS_A, 1.32, 0), FAB_CIKIS = [FAB[0] + FAB_W / 2, ZEMIN + 0.05, FAB[2] + 0.6];
  kesikC([DEPO_KOD, duzlemP(SITE, SITE_A, 0, 1.05)], C_ACIKM, 0.5, 0.06, 0.05);
  ORTAK.concat(EK_ORTAK).forEach(function (p) { kesikC([DEPO_KOD, [p[0], p[1] + 0.45, p[2]]], C_ACIKM, 0.12, 0.06, 0.09); });
  kesikC([duzlemP(SITE, SITE_A, 1.85, -0.5), SUPA], C_YESIL, 0.5, 0.06, 0.05);
  kesikC([DEF, duzlemP(SITE, SITE_A, -1.85, -0.6)], C_ACIKM, 0.4, 0.06, 0.05);
  kesikC([DEPO_BILINC, [-2.7, -0.4, -1.1], BIL], C_ACIKY, 0.4, 0.06, 0.05);
  kesikC([MAS_CIKIS, [0, 0.05, 0]], C_ALTIN, 0.45, 0.06, 0.05);
  kesikC([FAB_CIKIS, [-0.4, -0.2, -0.3]], C_KAPI, 0.4, 0.06, 0.05);

  /* ---------- metinler ---------- */
  var T = TR ? {
    yukleniyor: "yükleniyor", okunamadi: "veri okunamadı", canli: "akış canlı", durdu: "akış durdu",
    hareket: "hareket · son 7 gün", probot: "probot", cizici: "çizici "
  } : {
    yukleniyor: "loading", okunamadi: "data unavailable", canli: "stream live", durdu: "stream stopped",
    hareket: "moves · last 7 days", probot: "probots", cizici: "renderer "
  };
  var KK = window.ReclaCekirdekKart, KART = KK.KART, SANAT = KK.SANAT;

  // evrenin geri kalanının kartları: metinler 16 Eki evren eskizinin NIHAI sözlüğünden birebir (READER-CORE-SAHNE.html :431-455);
  // durum çipi oradaki "Bugün" satırına göre; Kaynak İzi yalnız birebir alıntıysa, değilse boş. /sahne/cekirdek karosunun "Bugün"ü ölçüldü (17 Eki).
  function sv(ic) { return '<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + ic + '</svg>'; }
  SANAT.site = sv('<rect x="30" y="16" width="140" height="88" rx="8" fill="none" stroke="#9cc4ff" stroke-width="2.5"/><circle cx="42" cy="26" r="3" fill="#9cc4ff"/><circle cx="52" cy="26" r="3" fill="#9cc4ff"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="' + (40 + (i % 2) * 62) + '" y="' + (36 + Math.floor(i / 2) * 16) + '" width="56" height="11" rx="3" fill="' + ["#9cc4ff", "#34c759", "#9cc4ff", "#9cc4ff", "#ffd180", "#ffc53d", "#9cc4ff", "#9cc4ff"][i] + '" opacity=".75"/>'; }).join(""));
  SANAT.supabase = sv('<ellipse cx="100" cy="30" rx="44" ry="12" fill="none" stroke="#34c759" stroke-width="2.5"/><path d="M56 30 V88 A44 12 0 0 0 144 88 V30" fill="none" stroke="#34c759" stroke-width="2.5"/><ellipse cx="100" cy="58" rx="44" ry="12" fill="none" stroke="#34c759" stroke-width="1.2" opacity=".6"/>');
  SANAT.fabrika = sv([0, 1, 2, 3, 4, 5, 6, 7].map(function (r) { var t = ""; for (var c = 0; c < 26; c++) t += '<rect x="' + (24 + c * 6) + '" y="' + (18 + r * 11) + '" width="3" height="8" fill="' + ["#34c759", "#5c9eff", "#ffd180", "#ffc53d", "#9cc4ff", "#ff9f0a", "#c084fc", "#ff6b61"][(r * 3 + c * 7) % 8] + '" opacity=".9"/>'; return t; }).join(""));
  SANAT.masters = sv('<rect x="26" y="14" width="148" height="92" rx="4" fill="none" stroke="#ffc53d" stroke-width="2"/>' + (function () { var t = ""; for (var i = 0; i < 160; i++) { var r = Math.floor(i / 32), c = i % 32; t += '<rect x="' + (32 + c * 4.4) + '" y="' + (20 + r * 17) + '" width="2.6" height="13" fill="' + (i < 100 ? "#5c9eff" : "#ffc53d") + '"/>'; } return t; })());
  SANAT.bilinc = sv([0, 1, 2].map(function (i) { return '<rect x="' + (50 + i * 4) + '" y="' + (74 - i * 22) + '" width="100" height="16" rx="3" fill="none" stroke="#9fe7b0" stroke-width="2.5"/>'; }).join(""));
  SANAT.defter = sv('<ellipse cx="100" cy="28" rx="34" ry="10" fill="none" stroke="#9cc4ff" stroke-width="2.5"/><path d="M66 28 V92 A34 10 0 0 0 134 92 V28" fill="none" stroke="#9cc4ff" stroke-width="2.5"/>' + [44, 58, 72].map(function (y) { return '<line x1="76" y1="' + y + '" x2="124" y2="' + y + '" stroke="#9cc4ff" stroke-width="1.5" opacity=".7"/>'; }).join(""));
  SANAT.moneyin = sv('<circle cx="100" cy="60" r="44" fill="#ffc53d" opacity=".12"/><rect x="70" y="30" width="60" height="60" fill="#ffc53d" opacity=".9"/><path d="M70 30 L86 18 H146 L130 30 Z" fill="#ffd36b"/><path d="M130 30 L146 18 V78 L130 90 Z" fill="#e0a52a"/>');
  SANAT.telefonA = sv('<rect x="80" y="14" width="40" height="92" rx="8" fill="none" stroke="#ffc53d" stroke-width="3"/><circle cx="100" cy="94" r="4" fill="#ffc53d"/><rect x="88" y="26" width="24" height="54" rx="3" fill="#ffc53d" opacity=".2"/>');
  function evK(sanat, renk, tur, ad, ne, iz, bugun, nihai, ek) { var o = { sanat: sanat, renk: renk, tur: tur, ad: ad, ne: ne, iz: iz, bugun: bugun, nihai: nihai, bag: [] }; for (var k in (ek || {})) o[k] = ek[k]; return o; }
  var EV = {
    okurTel: evK("telefonA", "#ffc53d", "The Reader · telefon", "The Reader'ın telefonu", "Birleştirme ve durdurma düğmesi cebinde: GitHub'da ana dala birleştirme telefondan da olur; durdurma düğmesi iki doğrulamalı.", ["AI Graph Engineering", "00-ALTYAZI-yerel.vtt:2752", "That kill switch must be easily accessible for you, for the admin, not for anyone."], ["YOK", "Yok."], "Lockrule ve durdurma telefondan; başka hiçbir şey telefondan yapılmaz."),
    depoKod: evK("depo", "#5c9eff", "Depo · GitHub", "Recla kod deposu · GitHub", "Recla'nın bütün kodu, tek depo, tek kod. recla.app buradan yayınlanır; iş ortağının sunucusuna buradan kopyalanır. Reader Core bu depoda DEĞİL, ayrı özel depoda.", ["AI Agent Skills", "00-ALTYAZI-yerel.vtt:4024", "one project, one folder for each project and one GitHub repo for each project."], ["VAR", "uzayzihin/Recla, main; PR'ı yalnız The Reader birleştirir."], "Aynı kalır; iş ortağına kopya + kimlik kartı; satın alınmayan parçalar kurulu ama kapalı."),
    depoBilinc: evK("depo", "#34c759", "Depo · GitHub", "Bilinç deposu · recla-bilinc", "Reader'ın hafızası ve planlarının yedeği: Bilinc/orkestra, hafıza, devir kayıtları. Lockrule olmayan her şey burada; Reader Core'a girmez, bilgi olarak durur.", ["AI Agent Skills", "00-ALTYAZI-yerel.vtt:88", "always true, always valid"], ["VAR", "Yedek var (uzayzihin/recla-bilinc); Bilinc klasörü yerelde git değil."], "Reader'ın hafızası düzenli yedeklenir; Reader Core ile karıştırılmaz."),
    site: evK("site", "#5c9eff", "Ekran · tek site", "recla.app · tek site", "Recla'nın yüzü ve iş ortağının ekranı. Landing, /app, /robots, /sahne sayfaları, cevap sayfaları (GEO), vaka ve zincir sayfaları. Vercel'de yayınlanır, Supabase'e bağlanır.", ["The Reader", "14 Eki", "tamam pwa olsun"], ["VAR", "Ölçüldü: landing · app (6 alt sayfa) · robots (7) · sahne/beyin · sahne/fabrika · cevap 34 · vaka 6 · zincir 3 · yatirimci · satin-al · supervise · teshis · p/* 5 ve diğerleri."], "/sahne/cekirdek eklenir; /app iş ortağının PWA ekranı; her sayfa Kaynak İzi gösterir.", { stat: "8", statAd: "bölüm" }),
    supabase: evK("supabase", "#34c759", "Arka oda · veritabanı", "Supabase · veritabanı ve claude-proxy", "recla.app'in arka odası: veritabanı, satır yetkisi (kim hangi satırı görür), Claude'a giden isteklerin vekili. Sırlar burada, adıyla çağrılır.", ["Profiles Part 1", "02-ALTYAZI-ASR-SES.txt:34", "row level security or the policies that you attach to the tables"], ["YARIM", "functions/claude-proxy var; RLS Reader Core için yok."], "Her iş ortağı yalnız kendi satırını görür; anahtarlar adıyla, değeri hiçbir yerde."),
    fabrika: evK("fabrika", "#ffd180", "Fabrika · makineler", "Recla Fabrikası · 521 kalem", "Reader'ın kurduğu ve yürüttüğü makineler: Strategic Marketing ve AI Automation hatları. Her kalem bir robot, araç, beceri, motor, döngü, sistem, iş akışı ya da sürü; her biri bir huniye çalışır: Aday, Randevu, Gerçek para, Dikkat, Site trafiği, Teslim, Altyapı, Parayı ölçer.", ["The Reader", "5 Eki", "AA'nın işi: Motorlar/Makineler Kurmak ve Yürütmek."], ["YARIM", "11 Eki ölçümü: 521 = SM 162 · AA 359; tür: robot 147 · tool 106 · skill 89 · engine 72 · loop 40 · system 26 · workflow 24 · swarm 6 · belirsiz 11; yürütme: bekliyor 316 · elle 114 · denetlendi 86 · kapıda 3 · kapalı 2."], "Hepsi koşuyor; iş ortağının kopyasında satın aldığı parçalar açık, gerisi kurulu ama kapalı.", { stat: "521", statAd: "kalem", nerede: "zeminde 8 sıra = 8 huni; renk = tür (yeşil robot · mavi araç · krem beceri · altın motor · açık mavi döngü · turuncu sistem · mor iş akışı · kırmızı sürü); canlı sahnesi /sahne/fabrika" }),
    masters: evK("masters", "#ffc53d", "Hammadde · kaynak", "Masters · 491 kaynak", "Reader Core'un hammaddesi: numaralı güncel klasörler, AI Automation 308, Strategic Marketing 183, Live Call hariç. Her kaynak bir Kaynak İzi Modülü olur: kural, kaynak izi, metin, kareler, doğrulama, yoklama.", ["The Reader", "15 Eki", "Derslerin sahipleri söyledi bana dersleri kaynak izi olarak kullanabilirsin diye."], ["YARIM", "491 kaynak; tamamlanan modül 0; okunan 1."], "491 modül mühürlü; kapsama giren yeni kampüsler eklenir.", { stat: "491", statAd: "kaynak", nerede: "duvarda mavi sırtlar AI Automation (308), altın sırtlar Strategic Marketing (183)" }),
    bilinc: evK("bilinc", "#34c759", "Hafıza", "Bilinç · Reader'ın hafızası", "Reader'ın (şef oturumlarının) hafızası ve planı: orkestra dosyaları, hafıza satırları, plan notları, devir kayıtları. Reader Core değildir; Lockrule olmayan her şey burada durur, bilgi olarak.", ["AI Graph Engineering", "00-ALTYAZI-yerel.vtt:4081", "you'll have a stable ground where you started from."], ["VAR", "34 orkestra dosyası · 124 hafıza satırı · 9.383 plan notu (11 GB) · 2.545 devir dosyası."], "Reader Core yanında, ondan ayrı; yeni oturum önce Reader Core'u sonra Bilinç'i okur."),
    defter: evK("defter", "#5c9eff", "Kayıt", "Hareket defteri", "Reader'ın her hareketinin kaydı: okunan, denenen, yapılan, üretilen. /sahne/beyin bunu çizer; /robots bunu sayar.", ["AI Graph Engineering", "kareler-ocr.jsonl:7567", "Log everything - every action auditable"], ["VAR", "141 MB; robot 241.420 çağrı · şef 20.802 · insan 1.448."], "Her hüküm de kayda girer: kim sordu, hangi satır, ne hüküm."),
    ortaklar: evK("ortak", "#34c759", "İş ortağı · çoğul", "İş ortakları · çoğul", "Her iş ortağında Recla'nın aynı kodunun kopyası, kendi bulut hesabında, kendi anahtarlarıyla; telefonda Run Keyboard. Probotlar Max'e sorar, yalnız hüküm alır. Satın alınan parçalar açık, gerisi kapalı.", ["AI Agent Skills", "00-ALTYAZI-yerel.vtt:154", "you can allow or not allow your agent to use these skills."], ["YOK", "Reader Core'a bağlı iş ortağı yok."], "Onlarca iş ortağı; her biri aylık abonelikle; kimse Recla'nın API'sini kullanmaz.", { stat: "12", statAd: "çizimde" }),
    pcs: evK("ortak", "#ffc53d", "İlk iş ortağı", "PCS Yazılım · CryptoHighway · ilk iş ortağı", "Recla'nın şirketi PCS'nin kendi oyunu CryptoHighway ilk iş ortağıdır: Fetih4. Tek sonuç: kurucu ödemesi; Recla'nın ilk kanıtı.", null, ["YOK", "Anlaşma yok; prototipler var."], "İlk ödeyen; vaka sayfası canlı kanıtla.", { nerede: "altın halka, ilk sunucunun ayağında; dayanak hafıza fetih4 (3 Eki; özet, alıntı değil)" }),
    moneyin: evK("moneyin", "#ffc53d", "Amaç", "MONEY IN", "Recla'nın amacı. Para: yakalanan dikkat ve işletmelerin önemsediği sonuç: dikkat, indirme, tıklama, aday, randevu, izlenme, site trafiği ve gerçek para. İş ortağı bunu alır, Recla'ya aylık abonelik öder.", ["The Reader", "5 Eki", "Para: Yakalanan Dikkat ve İşletmelerin Önemsediği Sonuç Olarak bilinir."], ["YOK", "Ödeyen iş ortağı 0."], "Her probotun yanında hangi parayı getirdiği yazar; sayaç canlı; abonelik PCS Yazılım'a döner.", { stat: "0", statAd: "ödeyen", nerede: "altın küp; telefonlardan gelen altın çizgiler MONEY IN; küpten The Reader'a dönen kesik çizgi aylık abonelik → PCS Yazılım" })
  };
  EV.karo = [
    evK("site", "#5c9eff", "recla.app · bölüm", "Landing · recla.app", "İlk ekran: Recla nedir, ne yapar, kanıtı nerede. Beyin sahnesi burada da gömülü görünür.", ["AI Graph Engineering", "00-ALTYAZI-yerel.vtt:4357", "ask the right question"], ["VAR", "Var; prototip dalında yeni sürüm."], "Tek kaymaz beyin landing; her söz Kaynak İzi'yle."),
    evK("site", "#34c759", "recla.app · bölüm", "/app · iş ortağının ekranı · PWA", "İş ortağının telefonundaki Recla: Run Keyboard burada. Kendi işi için probotlara iş verir, sonucu görür; Reader Core'u göremez.", ["The Reader", "5 Eki", "Recla.app/app, Recla'yı işletmelerin patronlarına ve onların çalışanlarına kendi işletmeleri için kullandırabilmeye yarar."], ["VAR", "Var: app + ekip · hesaplar · mentor · moduller · runkeyboard · uygulama."], "PWA, mağaza yok; her iş ortağı kendi hesabıyla aynı uygulamaya girer."),
    evK("site", "#5c9eff", "recla.app · bölüm", "/robots · hareket defteri", "Reader'ın kadrosu ve hareket sayacı: kim ne yaptı, kaç çağrı, kanıt nerede.", ["AI Graph Engineering", "kareler-ocr.jsonl:7567", "Log everything - every action auditable"], ["VAR", "Var: araclar · kadro · kayitlar · sistemler · sss · hareket."], "Her hüküm ve her koşu burada sayılır."),
    evK("site", "#5c9eff", "recla.app · bölüm", "/sahne/beyin", "Reader'ın beyni: son 7 günün hareketleri, nokta nokta. Nihai formda çekirdek beynin ortasında görünür.", null, ["VAR", "Var, canlı."], "Çekirdek içinde; deney A."),
    evK("fabrika", "#ffd180", "recla.app · bölüm", "/sahne/fabrika", "Recla Fabrikası'nın 521 kalemi, üç boyutlu üretim hattı.", null, ["VAR", "Var, canlı (11 Eki verisi)."], "Her kalem canlı yürütme durumuyla."),
    evK("site", "#ffc53d", "recla.app · bölüm", "/sahne/cekirdek · bu sayfa", "Reader Core'un sahnesi: bu çizim, sitede, canlı veriyle; beyin parçalarını yeniden kullanır.", null, ["YARIM", "Prototip dalında (prototip/cekirdek); önizleme linkinde açılıyor, recla.app'te yok."], "Üçüncü sahne; üçü Reader'ın üç yüzü: hareket, makine, kural."),
    evK("site", "#5c9eff", "recla.app · bölüm", "cevap/* · GEO sayfaları", "Yapay zekâ arama motorlarının alıntıladığı cevap sayfaları: Recla'nın bulunma yolu.", null, ["VAR", "34 sayfa var."], "Kaynak İzi'yle yazılmış, ölçülen cevaplar."),
    evK("site", "#5c9eff", "recla.app · bölüm", "vaka · zincir · yatirimci", "Kanıt sayfaları: vakalar, zincirler (cryptohighway · pcssoft · uzayzihin), yatırımcı sayfası.", null, ["VAR", "Var."], "Her iş ortağının canlı vakası.")
  ];

  /* ---------- yükle ---------- */
  function durum(hal, metin) { var d = $("#ck-durum"); d.setAttribute("data-hal", hal); $("#ck-durum-y").textContent = metin; }
  durum("yukleniyor", T.yukleniyor);
  Promise.all([
    B.al("/robots/hareket.json").catch(function () { return null; }),
    B.al("/robots/anlik.json").catch(function () { return null; }),
    B.al(B.KOK + "kadro.json").catch(function () { return null; }),
    B.al(B.KOK + "odul.json").catch(function () { return null; }),
    B.al("/assets/sahne-fabrika/hat.json").catch(function () { return null; })   // Fabrika'nın 521 kalemi
  ]).then(function (v) {
    var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
    if (!veri.hareket) { durum("okunamadi", T.okunamadi); $("#ck-yok").hidden = false; return; }
    var S = B.sahneKur(veri);
    // dış dünya noktalarını çekirdek noktalarının arkasına ekle (aynı tampon, aynı shader)
    var C2 = new Float32Array(S.C.length + EK.length), L2 = new Float32Array(S.CL.length + EKL.length);
    C2.set(S.C); C2.set(EK, S.C.length); L2.set(S.CL); L2.set(EKL, S.CL.length); S.C = C2; S.CL = L2;
    fabrikaCiz(v[4]);   // 521 kalem çizgisi H2'ye
    S.H2 = new Float32Array(H2);
    window.__sahneCekirdek = { S: S, veri: veri, olcum: { kare: 0 } };
    var sy = veri.hareket.son_yazim, canli = sy && (Date.now() - Date.parse(sy)) / 60000 <= 20;
    durum(canli ? "canli" : "durdu", (canli ? T.canli : T.durdu) + (sy ? " · " + B.once(sy) : ""));
    var g7 = (veri.hareket.sinif && veri.hareket.sinif.g7) || {}, toplam = 0; for (var h in g7) toplam += g7[h];
    $("#ck-hareket").textContent = B.sayi(toplam) + " " + T.hareket + " · " + S.dugumler.length + " " + T.probot;
    KART.reader.stat = B.sayi(toplam); KART.reader.bugun = ["VAR", "Beyin canlı; son 7 günde " + B.sayi(toplam) + " hareket, " + S.dugumler.length + " probot düğümü."];
    EV.defter.stat = B.sayi(toplam); EV.defter.statAd = "hareket · 7 gün"; EV.defter.bugun = ["VAR", "Son 7 günde " + B.sayi(toplam) + " hareket (canlı); 16 Eki ölçümü: 141 MB; robot 241.420 çağrı · şef 20.802 · insan 1.448."];
    var zorla = Q.get("gl");
    var gpu = zorla === "webgl2" ? Promise.resolve(null) : Promise.race([B.gpuCizici(tuval, S), new Promise(function (r) { setTimeout(function () { r("sure"); }, 1500); })]);
    return gpu.then(function (c) {
      if (c === "sure") { c = null; var yeni = tuval.cloneNode(false); tuval.parentNode.replaceChild(yeni, tuval); tuval = yeni; }
      if (!c && zorla !== "webgpu") { try { c = B.gl2Cizici(tuval, S); } catch (e) { console.error("sahne-cekirdek webgl2", e); c = null; } }
      if (!c) { $("#ck-yok").hidden = false; return; }
      $("#ck-cizici").textContent = T.cizici + c.ad + " · " + B.sayi(c.nokta);
      motor(c, S, veri);
    });
  });

  /* ---------- motor ---------- */
  function motor(C, S, veri) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    function boyut() {
      var r = tuval.getBoundingClientRect(); W = r.width; H = r.height;
      var w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr));
      if (tuval.width !== w) tuval.width = w; if (tuval.height !== h) tuval.height = h;   // telefonda adres çubuğu oynayınca tuval boşuna silinmesin
      if (tumde) tumEvren(true); uyan();   // ekran dönünce bütün evren yeniden sığar (kullanıcı yaklaşmadıysa)
    }
    // lob renkleri
    var lob = new Float32Array(B.LOB_SAYISI * 4);
    S.loblar.forEach(function (l) { var i = B.sinifNo(l.h), c = B.RENK[l.h]; lob[i * 4] = c[0]; lob[i * 4 + 1] = c[1]; lob[i * 4 + 2] = c[2]; lob[i * 4 + 3] = 0.18; });
    Object.keys(LOB_EK).forEach(function (k) { var c = LOB_EK[k], o = k * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var isik = new Float32Array(4096 * 8), M = null;
    // kamera: TEK görünüm, TÜM evren (kullanıcı 17 Eki: "Yok böyle olmuyor, tek sayfa tek görüntülenme tüm evren istiyorum").
    // Açılışta bütün evren ekrana sığar; iki parmak (ya da tekerlek) parmağın altındaki parçaya yaklaştırır, tek parmak döndürür,
    // dokunmak kartı açar; "Tüm evren" düğmesi geri getirir. Kaydırma ve duraklar kalktı.
    var CEK = S.CEKIRDEK.p;
    var EVREN_MERKEZ = [0.55, 0.7, -0.9];   // parçalar kurulunca (aşağıda, EVREN_NOKTA) gerçek ortasına çekilir
    var yaw = 0.42, pitch = 0.46, uzak = 18, hedef = EVREN_MERKEZ.slice(), hYaw = yaw, hPitch = pitch, hUzak = uzak, hHedef = hedef.slice(), tumde = true;
    var giris = HAREKET_AZ ? 1 : 0, girisBas = performance.now();
    function tumEvrenUzak() {   // bütün evrenin köşeleri ekrana (üstte ve altta yazı payıyla) sığana kadar geri çekil
      var asp = W / Math.max(1, H), PR = B.perspektif(asp < 0.8 ? 0.95 : 0.7, asp, 0.02, 300), K = EVREN_NOKTA, D = 3;
      for (; D < 150; D *= 1.05) {
        var g = [EVREN_MERKEZ[0] + Math.sin(hYaw) * Math.cos(hPitch) * D, EVREN_MERKEZ[1] + Math.sin(hPitch) * D, EVREN_MERKEZ[2] + Math.cos(hYaw) * Math.cos(hPitch) * D];
        var M2 = B.carp(PR, B.bak(g, EVREN_MERKEZ, [0, 1, 0])), sigdi = true;
        for (var i = 0; i < K.length && sigdi; i++) { var c = B.yansit(M2, K[i]); if (c[3] <= 0 || Math.abs(c[0] / c[3]) > 0.94 || Math.abs(c[1] / c[3]) > (asp < 0.8 ? 0.7 : 0.8)) sigdi = false; }
        if (sigdi) return D;
      }
      return D;
    }
    function tumEvren(hemen) {
      // dik ekranda (telefon) evren dikine durur: altta Masters ve Fabrika, ortada Max ve çekirdek, üstte iş ortakları ve MONEY IN
      var dik = W / Math.max(1, H) < 0.8; hYaw = dik ? -1.2 : 0.42; hPitch = dik ? 0.8 : 0.46; hUzak = tumEvrenUzak(); hHedef = EVREN_MERKEZ.slice(); tumde = true;
      if (hemen) { yaw = hYaw; pitch = hPitch; uzak = hUzak; hedef = hHedef.slice(); }
      uyan();
    }
    $("#ck-tum").addEventListener("click", function () { tumEvren(false); });

    // kart
    var kartSecili = null;
    function liste(ul, arr) { ul.textContent = ""; (arr || []).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); ul.hidden = !(arr && arr.length); }
    function kartAc(b) {
      kartSecili = b; var k = $("#ck-kart"); k.hidden = false; k.style.setProperty("--renk", b.renk || "#ffc53d");
      $("#ck-pk-sanat").innerHTML = SANAT[b.sanat] || "";
      $("#ck-pk-ad").textContent = b.ad; $("#ck-pk-tur").textContent = b.tur || "";
      $("#ck-pk-stat").textContent = b.stat || ""; $("#ck-pk-stat-ad").textContent = b.statAd || "";
      $("#ck-pk-ne").textContent = b.ne || ""; $("#ck-pk-nerede").textContent = b.nerede ? "Nerede: " + b.nerede : "";
      liste($("#ck-pk-yapar"), b.yapar); liste($("#ck-pk-yapamaz"), b.yapamaz);
      var iz = $("#ck-pk-iz");
      if (b.iz) { iz.hidden = false; iz.textContent = ""; var b1 = document.createElement("b"); b1.textContent = "Kaynak İzi · " + [b.iz[0], b.iz[1]].filter(Boolean).join(" · "); iz.appendChild(b1); iz.appendChild(document.createElement("br")); var sp = document.createElement("span"); sp.textContent = "\u201c" + b.iz[2] + "\u201d"; iz.appendChild(sp); }
      else iz.hidden = true;
      var du = $("#ck-pk-durum"); du.setAttribute("data-d", b.bugun ? b.bugun[0] : ""); du.textContent = b.bugun ? b.bugun[0] : ""; $("#ck-pk-bugun").textContent = b.bugun ? b.bugun[1] : "";
      $("#ck-pk-nihai").textContent = b.nihai ? "Nihai form: " + b.nihai : "";
      var bg = $("#ck-pk-bag"); bg.textContent = "";
      (b.bag || []).forEach(function (t) { var hedefK = KK.ADLA && KK.ADLA[t]; var sp2 = document.createElement(hedefK ? "button" : "span"); sp2.textContent = t; if (hedefK) { sp2.type = "button"; sp2.addEventListener("click", function () { kartAc(hedefK); }); } bg.appendChild(sp2); });
      k.scrollTop = 0; uyan();
    }
    function kartKapat() { $("#ck-kart").hidden = true; kartSecili = null; uyan(); }
    $("#ck-kart-kapat").addEventListener("click", kartKapat);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });

    // seçilebilir hedefler (ekranda en yakın)
    var hedefler = [];   // dış dünya artık şekillerle (SEKILLER) seçilir
    // çekirdek parçaları: halkalar eğri olarak, kabuklar bant olarak dokunulur (her noktası)
    function halkaOrnek(r, n, duzlem) { var a = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; a.push(duzlem === "xy" ? [CEK[0] + Math.cos(t) * r, CEK[1] + Math.sin(t) * r, CEK[2]] : duzlem === "xz" ? [CEK[0] + Math.cos(t) * r, CEK[1], CEK[2] + Math.sin(t) * r] : [CEK[0] + Math.cos(t) * r, CEK[1] + Math.sin(t) * r * Math.sin(0.35), CEK[2] + Math.sin(t) * r * Math.cos(0.35)]); } return a; }
    var HALKALAR = [
      { b: KART.authenticity, pts: halkaOrnek(0.09, 260, "xy") },
      { b: KART.kiks, pts: halkaOrnek(0.069, 220, "egik") },
      { b: KART.isleyis, pts: halkaOrnek(0.041, 150, "xz") },
      { b: KART.muhur, pts: (function () { var a = []; for (var i = 0; i <= 520; i++) { var t = i / 520, an = t * Math.PI * 2 * 2.6; a.push([CEK[0] + Math.cos(an) * 0.074, CEK[1] - 0.05 + t * 0.1, CEK[2] + Math.sin(an) * 0.074]); } return a; })() }
    ];
    var ESSENCE_P = [0, 1, 2, 3, 4].map(function (e0) { var a0 = e0 / 5 * Math.PI * 2; return [CEK[0] + Math.cos(a0) * 0.027, CEK[1] + Math.sin(a0 * 2) * 0.004, CEK[2] + Math.sin(a0) * 0.027]; });
    var MODUL_AI = [CEK[0], CEK[1] + 0.063, CEK[2]];
    var okuyucuKafa = [CEK[0] + 0.069, CEK[1], CEK[2]];
    // dış dünya şekilleri: kutular kenarına kadar, halkalar ve yollar çizgi boyunca; sıra = öncelik (küçük önce)
    function kutuKose(c, w, h, d) { var K = []; [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { [-1, 1].forEach(function (sz) { K.push([c[0] + sx * w / 2, c[1] + sy * h / 2, c[2] + sz * d / 2]); }); }); }); return K; }
    function halkaP(c, r, n, duzlem) { var a = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; a.push(duzlem === "xy" ? [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]] : [c[0] + Math.cos(t) * r, c[1], c[2] + Math.sin(t) * r]); } return a; }
    function yolP(pts, n) { var a = []; for (var i = 1; i < pts.length; i++) for (var j = 0; j < n; j++) { var t = j / n; a.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t, pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t]); } a.push(pts[pts.length - 1]); return a; }
    function altigenKose(c) { var K = []; for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; K.push([c[0] + Math.cos(a) * 0.5, c[1] + 0.14, c[2] + Math.sin(a) * 0.5]); K.push([c[0] + Math.cos(a) * 0.5, c[1] - 0.14, c[2] + Math.sin(a) * 0.5]); } return K; }
    function duzlemKose(m, a, w, h) { return [duzlemP(m, a, -w, -h), duzlemP(m, a, w, -h), duzlemP(m, a, w, h), duzlemP(m, a, -w, h)]; }
    var SEKILLER = [];   // sıra = öncelik: küçük halkalar → küçük nesneler → nesneler (içlerinden geçen yol onları örtmesin) → yollar → büyük yüzeyler
    function kutuS(c, w, h, d, b) { SEKILLER.push({ tip: "kutu", k: kutuKose(c, w, h, d), b: b }); }
    SEKILLER.push({ tip: "egri", band: 14, pts: halkaP(PARMAK, 0.07, 48, "xz"), b: KART.klavye });
    SEKILLER.push({ tip: "egri", band: 14, pts: halkaP(OKUR, 0.22, 90, "xy"), b: KART.okur });
    kutuS(TELR, 0.17, 0.34, 0.03, EV.okurTel);
    TELEFON.concat(EK_TEL).forEach(function (t) { kutuS(t, 0.17, 0.34, 0.03, KART.telefon); });
    SEKILLER.push({ tip: "egri", band: 12, pts: halkaP(PCS, 0.42, 60, "xz"), b: EV.pcs });
    ORTAK.forEach(function (p) { kutuS(p, 0.55, 0.9, 0.45, KART.ortak); });
    EK_ORTAK.forEach(function (p) { kutuS(p, 0.48, 0.8, 0.4, EV.ortaklar); });
    SITE_KARO.forEach(function (P, i) { SEKILLER.push({ tip: "kutu", k: P, b: EV.karo[i] }); });
    kutuS(MONEYIN, 0.72, 0.72, 0.72, EV.moneyin);
    kutuS(SUPA, 0.7, 0.7, 0.7, EV.supabase);
    kutuS(DEF, 0.4, 0.3, 0.4, EV.defter);
    kutuS([BIL[0], BIL[1] + 0.09, BIL[2]], 0.5, 0.27, 0.37, EV.bilinc);
    SEKILLER.push({ tip: "kutu", k: altigenKose(DEPO), b: KART.depo });
    SEKILLER.push({ tip: "kutu", k: altigenKose(DEPO_KOD), b: EV.depoKod });
    SEKILLER.push({ tip: "kutu", k: altigenKose(DEPO_BILINC), b: EV.depoBilinc });
    SEKILLER.push({ tip: "egri", band: 10, pts: yolP([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0]], 60), b: KART.lockYolu });
    ORTAK.forEach(function (p) { SEKILLER.push({ tip: "egri", band: 10, pts: yolP([p, [0.09, 0.05, 0]], 90), b: KART.hukumYolu }); });
    SEKILLER.push({ tip: "kutu", k: duzlemKose(SITE, SITE_A, 1.85, 1.05), b: EV.site });
    SEKILLER.push({ tip: "kutu", k: duzlemKose(MAS, MAS_A, 1.32, 0.8), b: EV.masters });
    kutuS([FAB[0], ZEMIN + 0.1, FAB[2]], FAB_W, 0.2, FAB_D, EV.fabrika);
    kutuS(KLAVYE, 1.9, 0.06, 0.72, KART.klavye);
    kutuS(AIR, 1.7, 0.05, 1.2, KART.air);
    kutuS([-2.6, -0.6, 1.0], 1.7, 1.15, 0.03, KART.air);
    SEKILLER.push({ tip: "beyin" });   // beynin kendisi (Reader kartı); kapak ve gövde beynin arkasında/altında
    kutuS([0, -0.14, -1.12], 3.2, 2.0, 0.03, KART.ekran);
    kutuS(MAX, 3.2, 0.08, 2.2, KART.kopya);
    var BEYIN_M = [0, 0.02, 0];   // beynin kendisi: dokununca Reader kartı (en son çare)
    function hullIcinde(P, x, y, pay) { // dışbükey zarf (monoton zincir) + içinde mi (pay: kenardan tolerans, px)
      P = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
      var alt = [], ust = [];
      P.forEach(function (q) { while (alt.length >= 2 && cr(alt[alt.length - 2], alt[alt.length - 1], q) <= 0) alt.pop(); alt.push(q); });
      for (var i = P.length - 1; i >= 0; i--) { var q = P[i]; while (ust.length >= 2 && cr(ust[ust.length - 2], ust[ust.length - 1], q) <= 0) ust.pop(); ust.push(q); }
      var H = alt.slice(0, -1).concat(ust.slice(0, -1)); if (H.length < 3) return false;
      for (var j = 0; j < H.length; j++) { var a = H[j], b = H[(j + 1) % H.length], d = cr(a, b, [x, y]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (d / L < -pay) return false; }
      return true;
    }
    function ekranda(p) { var c = B.yansit(M, p); if (c[3] <= 0) return null; var r = tuval.getBoundingClientRect(); return [r.left + (c[0] / c[3] * 0.5 + 0.5) * W, r.top + (1 - (c[1] / c[3] * 0.5 + 0.5)) * H, c[3]]; }
    function sec(x, y) {
      if (!M) return; window.__sahneCekirdek.sonSecim = null;
      var en = null, enD = 1e9;
      function yakin(p, esik) { var e = ekranda(p); if (!e) return 1e9; var d = Math.hypot(e[0] - x, e[1] - y); return d < esik ? d : 1e9; }
      // çekirdek ekranda ne kadar büyük: birim başına piksel
      var c0 = ekranda(CEK), c1 = ekranda([CEK[0] + Math.cos(yaw) * 0.05, CEK[1], CEK[2] - Math.sin(yaw) * 0.05]);
      var pxu = (c0 && c1) ? Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / 0.05 : 0;
      var dMerkez = c0 ? Math.hypot(c0[0] - x, c0[1] - y) : 1e9;
      if (pxu * 0.09 < 26) { if (dMerkez < 26) { kartAc(KART.cekirdek); return; } }
      else {
        var u = dMerkez / pxu;
        // 0 · Reader Core Essence kristalleri: parmak tam üstündeyse önce onlar; yaklaşınca öndeki halka ya da çekirdek merkezi onları örtmesin
        var ei0 = -1, ed0 = Math.max(16, 0.009 * pxu); ESSENCE_P.forEach(function (p, i) { var e = ekranda(p); if (!e) return; var d = Math.hypot(e[0] - x, e[1] - y); if (d < ed0) { ed0 = d; ei0 = i; } });
        if (ei0 >= 0) { kartAc(KART.essence[ei0]); return; }
        // 1 · iç: altın çekirdek (üstünden geçen halkadan önce gelir; göz önce onu görür)
        if (u < 0.018) { kartAc(KART.cekirdek); return; }
        // 2 · halkalar: dokunulan yere en yakın eğri (ince bant); çizgi neredeyse dokunma orada
        HALKALAR.forEach(function (h) { var m = 1e9; h.pts.forEach(function (p) { var d = yakin(p, 12); if (d < m) m = d; }); if (m < enD) { enD = m; en = h.b; } });
        var dk = yakin(okuyucuKafa, 16); if (dk < enD) { enD = dk; en = KART.kiks; }
        var da = yakin(MODUL_AI, 14); if (da < enD) { enD = da; en = KART.modulAI; }
        if (en) { kartAc(en); return; }
        // 3 · iç ve kabuklar: merkeze uzaklık bandı (birim)
        if (u < 0.036) { var ei = 0, ed = 1e9; ESSENCE_P.forEach(function (p, i) { var e = ekranda(p); if (!e) return; var d = Math.hypot(e[0] - x, e[1] - y); if (d < ed) { ed = d; ei = i; } }); kartAc(ed < 0.011 * pxu ? KART.essence[ei] : KART.essenceButun); return; }
        if (u < 0.048) { kartAc(KART.isleyis); return; }
        if (u < 0.070) { kartAc(KART.modul); return; }
        if (u < 0.090) { kartAc(KART.kanca); return; }
      }
      // 4 · probotlar (düğüm noktaları), sonra dış dünya şekilleri (kutu içi / çizgi bandı; küçük şekil önce), en son beynin kendisi
      S.dugumler.forEach(function (d) { var e = ekranda(d.p); if (!e) return; var dd = Math.hypot(e[0] - x, e[1] - y); if (dd < 20 && dd < enD) { enD = dd; en = KK.probotKarti(d); } });
      if (en) { kartAc(en); return; }
      hedefler.forEach(function (h) { var e = ekranda(h.p); if (!e) return; var d = Math.hypot(e[0] - x, e[1] - y); if (d < h.r && d < enD) { enD = d; en = h.b; } });
      if (en) { kartAc(en); return; }
      for (var si = 0; si < SEKILLER.length; si++) {
        var sk = SEKILLER[si];
        if (sk.tip === "beyin") { var eb0 = ekranda(BEYIN_M); if (eb0 && pxu > 0 && Math.hypot(eb0[0] - x, eb0[1] - y) / pxu < 0.72) { kartAc(KART.reader); return; } continue; }
        if (sk.tip === "kutu") {
          var P2 = [], gor = true;
          for (var ki = 0; ki < sk.k.length; ki++) { var e2 = ekranda(sk.k[ki]); if (!e2) { gor = false; break; } P2.push([e2[0], e2[1]]); }
          if (gor && hullIcinde(P2, x, y, 6)) { kartAc(sk.b); return; }
        } else {
          for (var pi = 0; pi < sk.pts.length; pi++) { if (yakin(sk.pts[pi], sk.band) < 1e9) { kartAc(sk.b); return; } }
        }
      }
      kartKapat();
    }
    window.__sahneCekirdek.sec = sec; window.__sahneCekirdek.ekranda = function (p) { return ekranda(p); }; window.__sahneCekirdek.hedefler = hedefler;

    // etkileşim (kullanıcı 17 Eki: "zoom yapip tiklayamiyorum"): bütün parmak hareketleri sahnenin (touch-action:none)
    //   tek parmak = döndür · iki parmak = parmakların altındaki parçaya yaklaş / uzaklaş + sahneyi taşı · dokun = kart
    //   fare: sürükle = döndür · tekerlek, ctrl+tekerlek (dokunmatik yüzey sıkıştırma) ve çift tık = imlecin altına yaklaş
    function eksen() {   // şu anki kameranın sağ (s) ve üst (u) yönü, hedef düzleminde yarım genişlik (tw) ve yükseklik (th)
      var asp = W / Math.max(1, H), th = Math.tan((asp < 0.8 ? 0.95 : 0.7) / 2) * uzak;
      var f = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
      var s = [-f[2], 0, f[0]], sl = Math.hypot(s[0], s[2]) || 1; s = [s[0] / sl, 0, s[2] / sl];
      return { s: s, u: [-s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1]], tw: th * asp, th: th };
    }
    function ekranNoktasi(x, y, E) { var r = tuval.getBoundingClientRect(), nx = (x - r.left) / Math.max(1, W) * 2 - 1, ny = 1 - (y - r.top) / Math.max(1, H) * 2; return [0, 1, 2].map(function (k) { return hedef[k] + E.s[k] * nx * E.tw + E.u[k] * ny * E.th; }); }
    // yaklaşma çapası: parmağın (imlecin) altındaki en yakın gerçek parça. Kamera çapaya doğru gider, onu hiç geçmez;
    // çapa ekranda yerinde kalır. Parça yoksa hedef düzlemindeki nokta.
    var CAPA_NOKTA = [CEK, MODUL_AI].concat(ESSENCE_P);
    HALKALAR.forEach(function (h) { for (var i = 0; i < h.pts.length; i += 4) CAPA_NOKTA.push(h.pts[i]); });
    SEKILLER.forEach(function (sk) { if (sk.tip === "egri") sk.pts.forEach(function (p) { CAPA_NOKTA.push(p); }); });
    S.dugumler.forEach(function (d) { CAPA_NOKTA.push(d.p); });
    var KUTULAR = SEKILLER.filter(function (sk) { return sk.tip === "kutu"; }).map(function (sk) { var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; sk.k.forEach(function (p) { for (var j = 0; j < 3; j++) { a[j] = Math.min(a[j], p[j]); b[j] = Math.max(b[j], p[j]); } }); return [a, b]; });
    // "Tüm evren" görünümü gerçek parçalara sığar (boş köşelere değil): bütün kutuların köşeleri + beyin; merkez onların ortası
    var EVREN_NOKTA = [[0, 0.65, 0], [0, -0.6, 0], [0.7, 0, 0], [-0.7, 0, 0], [0, 0, 0.6], [0, 0, -0.6]];
    KUTULAR.forEach(function (K) { for (var i = 0; i < 8; i++) EVREN_NOKTA.push([K[i & 1][0], K[(i >> 1) & 1][1], K[(i >> 2) & 1][2]]); });
    (function () { var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; EVREN_NOKTA.forEach(function (p) { for (var j = 0; j < 3; j++) { a[j] = Math.min(a[j], p[j]); b[j] = Math.max(b[j], p[j]); } }); for (var j = 0; j < 3; j++) EVREN_MERKEZ[j] = (a[j] + b[j]) / 2; })();
    function capa(x, y) {
      var E = eksen(), P = ekranNoktasi(x, y, E);
      var g = [hedef[0] + Math.sin(yaw) * Math.cos(pitch) * uzak, hedef[1] + Math.sin(pitch) * uzak, hedef[2] + Math.cos(yaw) * Math.cos(pitch) * uzak];
      var d = [P[0] - g[0], P[1] - g[1], P[2] - g[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / l, d[1] / l, d[2] / l];
      var enT = 1e9, en = null;
      KUTULAR.forEach(function (K) {   // ışın–kutu kesişimi; göz kutunun içindeyse geç
        var t0 = -1e9, t1 = 1e9;
        for (var j = 0; j < 3; j++) {
          if (Math.abs(d[j]) < 1e-9) { if (g[j] < K[0][j] || g[j] > K[1][j]) return; continue; }
          var a = (K[0][j] - g[j]) / d[j], b = (K[1][j] - g[j]) / d[j]; if (a > b) { var tt = a; a = b; b = tt; }
          t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return;
        }
        if (t0 > 1e-3 && t0 < enT) { enT = t0; en = [g[0] + d[0] * t0, g[1] + d[1] * t0, g[2] + d[2] * t0]; }
      });
      if (M) CAPA_NOKTA.forEach(function (p) {   // çekirdek parçaları, halkalar, yollar, probotlar: ekranda parmağa 40 px içinde olanların göze en yakını
        var e = ekranda(p); if (!e || Math.hypot(e[0] - x, e[1] - y) > 40) return;
        var t = (p[0] - g[0]) * d[0] + (p[1] - g[1]) * d[1] + (p[2] - g[2]) * d[2]; if (t > 1e-3 && t < enT) { enT = t; en = p.slice(); }
      });
      var bc = [0, 0.02, 0], br = 0.55, q = [g[0] - bc[0], g[1] - bc[1], g[2] - bc[2]], qq = q[0] * q[0] + q[1] * q[1] + q[2] * q[2];
      if (qq > br * br) {   // beyin: göz dışarıdaysa ışının beyin küresine girdiği yer
        var bb = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], dis = bb * bb - (qq - br * br);
        if (dis > 0) { var tb = -bb - Math.sqrt(dis); if (tb > 1e-3 && tb < enT) { enT = tb; en = [g[0] + d[0] * tb, g[1] + d[1] * tb, g[2] + d[2] * tb]; } }
      }
      return en || P;
    }
    function yaklas(x, y, kat, P) {   // kat > 1 yaklaş; çapa P (verilmezse parmağın altındaki parça) ekranda yerinde kalır
      P = P || capa(x, y);
      var yeni = Math.min(150, Math.max(0.04, uzak / kat)), o = yeni / uzak;
      for (var k = 0; k < 3; k++) hedef[k] = hHedef[k] = P[k] + (hedef[k] - P[k]) * o;
      uzak = hUzak = yeni; tumde = false; uyan();
    }
    function tasi(dx, dy) {   // iki parmakla sahneyi parmakların peşinden taşı
      var E = eksen(), mx = -dx / Math.max(1, W) * 2 * E.tw, my = dy / Math.max(1, H) * 2 * E.th;
      for (var k = 0; k < 3; k++) hedef[k] = hHedef[k] = hedef[k] + E.s[k] * mx + E.u[k] * my;
      tumde = false; uyan();
    }
    var imler = {}, basX = 0, basY = 0, suruklendi = false, kip = null, ikiCapa = null;
    tuval.addEventListener("pointerdown", function (e) {
      try { tuval.setPointerCapture(e.pointerId); } catch (_) { /* sahte ya da kaybolmuş işaretçi: yakalamasız sürer */ } imler[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(imler);
      if (ids.length === 1) { basX = e.clientX; basY = e.clientY; suruklendi = false; kip = null; }
      else { suruklendi = true; kip = "iki"; var a = imler[ids[0]], b = imler[ids[1]]; ikiCapa = capa((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }   // çapa hareket başında bir kez seçilir
    });
    tuval.addEventListener("pointermove", function (e) {
      var p = imler[e.pointerId]; if (!p) return; var ids = Object.keys(imler), x = e.clientX, y = e.clientY;
      if (ids.length >= 2) {
        var o = imler[ids[0] == e.pointerId ? ids[1] : ids[0]];
        var d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(x - o[0], y - o[1]);
        tasi((x - p[0]) / 2, (y - p[1]) / 2);                              // orta nokta yarım adım kayar; çapa parmakların peşinden gider
        if (d0 > 4 && d1 > 4) yaklas((x + o[0]) / 2, (y + o[1]) / 2, d1 / d0, ikiCapa);
      } else if (kip !== "iki") {
        var dx = x - p[0], dy = y - p[1];
        if (!suruklendi && Math.hypot(x - basX, y - basY) > 6) { suruklendi = true; kip = "dondur"; }
        if (kip === "dondur") { hYaw -= dx * 0.006; hPitch = Math.max(-0.9, Math.min(1.25, hPitch + dy * 0.004)); tumde = false; }
      }
      p[0] = x; p[1] = y; giris = 1; uyan();
    });
    function birak(e) {
      if (!imler[e.pointerId]) return; var tek = Object.keys(imler).length === 1;
      if (tek && !suruklendi) sec(e.clientX, e.clientY);
      delete imler[e.pointerId]; if (!Object.keys(imler).length) kip = null;
    }
    tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", function (e) { delete imler[e.pointerId]; if (!Object.keys(imler).length) kip = null; });
    tuval.addEventListener("dblclick", function (e) { yaklas(e.clientX, e.clientY, 2.2); });   // fare: çift tık = oraya yaklaş
    // tekerlek ve ctrl+tekerlek (dokunmatik yüzeyde sıkıştırma) imlecin altındaki parçaya yaklaştırır; sayfa kaymaz, büyümez
    tuval.addEventListener("wheel", function (e) { e.preventDefault(); yaklas(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });

    // akış parçacıkları: yollar
    var modulBas = 520 + 300 + 90; // sahne.js çekirdek nokta sırası: çekirdek 520 · Essence 300 · halka 90 · modül 491
    function modulNokta() { var i = modulBas + Math.floor(Math.random() * 491); return [S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2]]; }
    function robotNokta() { var d = S.dugumler[Math.floor(Math.random() * S.dugumler.length)]; return d ? d.p : CEK; }
    var GIRIS = [CEK[0] + 0.09, CEK[1], CEK[2]];
    var parcaciklar = [];
    function yolUz(pts) { var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return L; }
    function yolda(pts, L, t, out) { var h = t * L[L.length - 1]; for (var i = 1; i < pts.length; i++) if (L[i] >= h) { var k = (h - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); out[0] = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k; out[1] = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k; out[2] = pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * k; return out; } var s = pts[pts.length - 1]; out[0] = s[0]; out[1] = s[1]; out[2] = s[2]; return out; }
    function parcacik(pts, renk, boy, sure) { parcaciklar.push({ pts: pts, L: yolUz(pts), t: 0, sure: sure, renk: renk, boy: boy }); }
    var sayac = { lock: 0, hukum: 0, soru: 0, kanca: 0, para: 0, abone: 0, kaynak: 0 }, TUM_TEL = TELEFON.concat(EK_TEL);
    function akisUret(dt) {
      sayac.lock += dt; sayac.hukum += dt; sayac.soru += dt; sayac.kanca += dt; sayac.para += dt; sayac.abone += dt; sayac.kaynak += dt;
      if (sayac.para > 1.4) { sayac.para = 0; parcacik([TUM_TEL[Math.floor(Math.random() * TUM_TEL.length)], MONEYIN], [1, 0.77, 0.24], 10, 3.4); }   // telefonlardan MONEY IN'e
      if (sayac.abone > 7) { sayac.abone = 0; parcacik(ABONE, [1, 0.77, 0.24], 13, 6); }   // aylık abonelik → The Reader (PCS Yazılım)
      if (sayac.kaynak > 4.5) { sayac.kaynak = 0; parcacik([MAS_CIKIS, CEK], [1, 0.8, 0.4], 9, 5); }   // Masters → Reader Core modülleri
      if (sayac.lock > 5) { sayac.lock = 0; parcacik([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0], CEK], [1, 0.77, 0.24], 14, 7); }
      if (sayac.hukum > 2.2) { sayac.hukum = 0; var o = Math.floor(Math.random() * 3), m = modulNokta(); parcacik([TELEFON[o], ORTAK[o], GIRIS, m, GIRIS, ORTAK[o], TELEFON[o]], [0.3, 0.9, 0.45], 11, 7); }
      if (sayac.soru > 3) { sayac.soru = 0; var rb = robotNokta(), m2 = modulNokta(); parcacik([rb, GIRIS, m2, GIRIS, rb], [0.5, 0.72, 1], 10, 4.5); }
      if (sayac.kanca > 4) { sayac.kanca = 0; var rb2 = robotNokta(), dx = rb2[0] - CEK[0], dy = rb2[1] - CEK[1], dz = rb2[2] - CEK[2], l = Math.hypot(dx, dy, dz) || 1, vur = [CEK[0] + dx / l * 0.082, CEK[1] + dy / l * 0.082, CEK[2] + dz / l * 0.082]; parcacik([rb2, vur, rb2], [1, 0.35, 0.3], 12, 3); }
    }

    // döngü
    var calisiyor = false, gorunur = true, sonT = performance.now(), olcum = window.__sahneCekirdek.olcum, p3 = [0, 0, 0];
    function matrisKur() {   // şu anki kameradan izdüşüm (kare döngüsü ve ölçüm aynı hesabı kullanır)
      var asp = W / Math.max(1, H), fov = asp < 0.8 ? 0.95 : 0.7;
      var goz = [hedef[0] + Math.sin(yaw) * Math.cos(pitch) * uzak, hedef[1] + Math.sin(pitch) * uzak, hedef[2] + Math.cos(yaw) * Math.cos(pitch) * uzak];
      M = B.carp(B.perspektif(fov, asp, 0.02, 300), B.bak(goz, hedef, [0, 1, 0]));
    }
    function uyan() { if (!calisiyor && gorunur) { calisiyor = true; sonT = performance.now(); requestAnimationFrame(kare); } }
    function kare(simdi) {
      var dt = Math.min(0.05, (simdi - sonT) / 1000); sonT = simdi; olcum.kare++;
      var is = false;
      if (giris < 1) { giris = Math.min(1, (simdi - girisBas) / 1000 / 1.6); is = true; }
      yaw += (hYaw - yaw) * Math.min(1, dt * 8); pitch += (hPitch - pitch) * Math.min(1, dt * 8); uzak += (hUzak - uzak) * Math.min(1, dt * 6);
      for (var i = 0; i < 3; i++) hedef[i] += (hHedef[i] - hedef[i]) * Math.min(1, dt * 6);
      if (Math.abs(hYaw - yaw) + Math.abs(hPitch - pitch) + Math.abs(hUzak - uzak) + Math.abs(hHedef[0] - hedef[0]) + Math.abs(hHedef[1] - hedef[1]) + Math.abs(hHedef[2] - hedef[2]) > 1e-3) is = true;
      // ışıklar
      var nI = 0;
      function koy(x, y, z, sz, r, g, b, a) { if (nI >= 4096) return; var o = nI * 8; isik[o] = x; isik[o + 1] = y; isik[o + 2] = z; isik[o + 3] = sz; isik[o + 4] = r; isik[o + 5] = g; isik[o + 6] = b; isik[o + 7] = a; nI++; }
      // çekirdek ışıltısı + okuyucu kafası (yalnız döngü koşarken döner)
      var secC = kartSecili === KART.cekirdek;
      koy(CEK[0], CEK[1], CEK[2], 26 + (secC ? 14 : 0), 1, 0.9, 0.62, 0.5 + (secC ? 0.3 : 0));
      var ka = simdi * 0.0009; okuyucuKafa[0] = CEK[0] + Math.cos(ka) * 0.069; okuyucuKafa[1] = CEK[1] + Math.sin(ka) * 0.069 * Math.sin(0.35); okuyucuKafa[2] = CEK[2] + Math.sin(ka) * 0.069 * Math.cos(0.35);
      koy(okuyucuKafa[0], okuyucuKafa[1], okuyucuKafa[2], 9, 0.62, 0.82, 1, 0.9);
      // MONEY IN çekirdeği (beyin sahnesindekiyle aynı): gelir defterinde satır varsa yanar, yoksa sönük altın halka çekirdeği sarar
      var yandi = veri.odul && veri.odul.satir > 0;
      if (yandi) koy(0, 0.05, 0, 90, 1, 0.77, 0.24, 0.9);
      else for (var mb = 0; mb < 24; mb++) { var mbb = mb / 24 * Math.PI * 2; koy(Math.cos(mbb) * 0.09, 0.05 + Math.sin(mbb) * 0.09, 0, 4, 1, 0.77, 0.24, 0.22); }
      // düğüm haleleri
      S.dugumler.forEach(function (d) { var c = d.lider ? [0.9, 0.95, 1] : B.YESIL; koy(d.p[0], d.p[1], d.p[2], d.lider ? 26 : 16, c[0], c[1], c[2], 0.35); });
      // Depo, parmak izi, The Reader ışıltıları
      koy(DEPO[0], DEPO[1], DEPO[2], 60, 1, 0.77, 0.24, 0.35); koy(PARMAK[0], PARMAK[1], PARMAK[2], 22, 1, 0.77, 0.24, 0.6); koy(OKUR[0], OKUR[1], OKUR[2], 40, 0.95, 0.97, 1, 0.3);
      koy(MONEYIN[0], MONEYIN[1], MONEYIN[2], 80, 1, 0.77, 0.24, 0.45); koy(DEPO_KOD[0], DEPO_KOD[1], DEPO_KOD[2], 50, 0.36, 0.62, 1, 0.3); koy(DEPO_BILINC[0], DEPO_BILINC[1], DEPO_BILINC[2], 50, 0.204, 0.78, 0.349, 0.3);
      koy(PCS[0], PCS[1] + 0.05, PCS[2], 30, 1, 0.77, 0.24, 0.35); koy(SUPA[0], SUPA[1], SUPA[2], 34, 0.204, 0.78, 0.349, 0.25);
      // akış: her zaman (hareket azaltma açıksa yok)
      if (!HAREKET_AZ) { akisUret(dt); is = true; }
      for (var q = parcaciklar.length - 1; q >= 0; q--) {
        var pc = parcaciklar[q]; pc.t += dt / pc.sure; if (pc.t >= 1) { parcaciklar.splice(q, 1); continue; }
        is = true; for (var s = 0; s < 6; s++) { var tt = pc.t - s * 0.012; if (tt < 0) break; yolda(pc.pts, pc.L, tt, p3); koy(p3[0], p3[1], p3[2], pc.boy * (1 - s / 7), pc.renk[0], pc.renk[1], pc.renk[2], s ? 0.5 * (1 - s / 6) : 1); }
      }
      // kamera
      var asp = W / Math.max(1, H); matrisKur();
      // kamera beynin içindeyken (uzak < 1.4): çekirdeğin önündeki beyin noktaları söner, beyin noktaları küçük kalır; yakında bulanık leke olmaz
      var icte = 1 - Math.min(1, Math.max(0, (uzak - 0.7) / 0.7));
      lob[0] = uzak * 0.9 * icte; lob[1] = icte;
      var hatA = 0.12;
      C.ciz(new Float32Array(M), new Float32Array([Math.min(W, H) * dpr / 400 * (asp < 0.8 ? 1.9 : 1.1), giris, uzak, kartSecili ? 1 : 0]), lob, isik, nI, hatA);
      olcum.fps = Math.round(1 / Math.max(1e-3, dt)); olcum.uzak = uzak;
      if (is && gorunur) requestAnimationFrame(kare); else calisiyor = false;
    }
    document.addEventListener("visibilitychange", function () { gorunur = !document.hidden; if (gorunur) uyan(); });
    window.addEventListener("resize", boyut); boyut(); tumEvren(true);   // açılış: bütün evren tek görünümde
    window.__sahneCekirdek.matris = matrisKur; window.__sahneCekirdek.yaklas = yaklas; window.__sahneCekirdek.tasi = tasi; window.__sahneCekirdek.tumEvren = tumEvren;
    window.__sahneCekirdek.yer = { MONEYIN: MONEYIN, SUPA: SUPA, DEF: DEF, BIL: BIL, DEPO: DEPO, DEPO_KOD: DEPO_KOD, DEPO_BILINC: DEPO_BILINC, TELR: TELR, OKUR: OKUR, PCS: PCS, EK_ORTAK: EK_ORTAK, EK_TEL: EK_TEL, ORTAK: ORTAK, TELEFON: TELEFON, SITE_KARO: SITE_KARO, SITE: SITE, MAS: MAS, FAB: FAB, AIR: AIR, KLAVYE: KLAVYE, MAX: MAX };   // ölçüm
    window.__sahneCekirdek.kamera = function () { return { uzak: uzak, hedef: hedef.slice(), yaw: yaw, pitch: pitch, tumde: tumde }; };
  }
})();

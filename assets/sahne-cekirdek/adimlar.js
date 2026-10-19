(function () {
  "use strict";
  // /sahne/cekirdek/adimlar · Reader Core mimarisi içten dışa 24 adım, BİRİKİMLİ, her adımda TEK yeni parça (kullanıcı 19 Eki: "her bir şey eklediğinde yeni birim olması gerekiyor") (kullanıcı 19 Eki: "her adımı kendi başına değil,
  // bir önceki ile birlikte" · "mevcut çizimimiz gibi aynı teknolojide çiz, sadece görüntülenmesi, kamera falan yok, birim birim sırayla").
  // Aynı sahne: sahne-beyin/sahne.js biçim formülü ve çizicisi (WebGL2), /sahne/cekirdek geometrisi birebir; her adım TEK KARE çizilir ve
  // resme alınır. Çizime dokunulmaz; kartlar (kartlar.js, Pokémon kartı) sağdaki birimlere dokununca açılır. Lockrule 0.
  var B = window.ReclaBeyin, KK = window.ReclaCekirdekKart;
  var $ = function (s) { return document.querySelector(s); };
  if (!B || !KK) { durum("hata", "sahne.js ya da kartlar.js yüklenmedi"); return; }
  var KART = KK.KART, SANAT = KK.SANAT;
  function durum(hal, metin) { var d = $("#ad-durum"); if (!d) return; d.setAttribute("data-hal", hal); $("#ad-durum-y").textContent = metin; }

  /* ---------- renkler ve lob renkleri (cekirdek.js ile aynı) ---------- */
  var C_MAX = [0.46, 0.56, 0.80], C_ALTIN = [1, 0.77, 0.24], C_KAPI = [1, 0.82, 0.5], C_YESIL = [0.204, 0.78, 0.349], C_ACIKY = [0.62, 0.9, 0.69], C_ACIKM = [0.62, 0.82, 1], C_KIRMIZI = [1, 0.27, 0.23], C_BEYAZ = [0.9, 0.95, 1];
  var LOB_EK = { 19: [1, 0.77, 0.24, 1.0], 20: [1, 0.60, 0.0, 1.0], 21: [0.36, 0.62, 1.0, 0.32], 22: [1, 0.27, 0.23, 0.42], 23: [0.62, 0.82, 1.0, 1.0], 24: [1, 0.82, 0.5, 0.85],
    25: [0.46, 0.56, 0.80, 0.9], 26: [0.204, 0.78, 0.349, 1.0], 27: [0.62, 0.90, 0.69, 0.9], 28: [0.36, 0.62, 1.0, 0.6], 29: [1, 0.77, 0.24, 0.8], 30: [0.90, 0.95, 1.0, 1.0], 31: [1, 0.27, 0.23, 0.35] };

  /* ---------- birim geometrisi: her birimin noktaları (EK/EKL), çizgileri (H2) ve ışıkları ayrı tutulur ---------- */
  var U = {};
  function birim(u) { return U[u] || (U[u] = { EK: [], EKL: [], H2: [], isik: [] }); }
  function ek(u, x, y, z, l) { var b = birim(u); b.EK.push(x, y, z); b.EKL.push(l); }
  function cz(u, a, b, c, al) { birim(u).H2.push(a[0], a[1], a[2], 1, c[0], c[1], c[2], al, b[0], b[1], b[2], 1, c[0], c[1], c[2], al); }
  function isik(u, p, sz, r, g, b, a) { birim(u).isik.push([p[0], p[1], p[2], sz, r, g, b, a]); }
  function kutuC(u, c, w, h, d, col, al) {
    var x0 = c[0] - w / 2, x1 = c[0] + w / 2, y0 = c[1] - h / 2, y1 = c[1] + h / 2, z0 = c[2] - d / 2, z1 = c[2] + d / 2;
    var K = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { cz(u, K[e[0]], K[e[1]], col, al); });
  }
  function halkaC(u, c, r, n, duzlem, col, al) {
    var P = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; P.push(duzlem === "xy" ? [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]] : duzlem === "xz" ? [c[0] + Math.cos(t) * r, c[1], c[2] + Math.sin(t) * r] : [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * Math.sin(0.35), c[2] + Math.sin(t) * r * Math.cos(0.35)]); }
    for (var j = 0; j < n; j++) cz(u, P[j], P[(j + 1) % n], col, al);
  }
  function kesikC(u, pts, col, al, dash, gap) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = 0;
      while (t < L) { var t2 = Math.min(L, t + dash); cz(u, [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, a[2] + (b[2] - a[2]) * t / L], [a[0] + (b[0] - a[0]) * t2 / L, a[1] + (b[1] - a[1]) * t2 / L, a[2] + (b[2] - a[2]) * t2 / L], col, al); t += dash + gap; }
    }
  }
  function altigenC(u, c, r, h, col, al) { var Us = [], A = []; for (var i = 0; i < 6; i++) { var t = i / 6 * Math.PI * 2; Us.push([c[0] + Math.cos(t) * r, c[1] + h / 2, c[2] + Math.sin(t) * r]); A.push([c[0] + Math.cos(t) * r, c[1] - h / 2, c[2] + Math.sin(t) * r]); } for (var j = 0; j < 6; j++) { cz(u, Us[j], Us[(j + 1) % 6], col, al); cz(u, A[j], A[(j + 1) % 6], col, al); cz(u, A[j], Us[j], col, al * 0.67); } }

  // yerler (cekirdek.js ile birebir)
  var CK = [0, 0.05, 0], MAX = [0, -1.16, 0], KLAVYE = [0, -1.1, 0.55], PARMAK = [KLAVYE[0] + 0.84, KLAVYE[1] + 0.03, KLAVYE[2] - 0.3], DEPO = [0, 3.4, 0], LOCK_ARA = [-2.4, 1.5, 0.9];
  var ORTAK = [[4.0, -0.62, -1.6], [4.6, -0.5, 0], [4.0, -0.62, 1.6]], TELEFON = [], OKUR = [0, -0.72, 2.1], AIR = [-2.6, -1.2, 1.6];
  // yeni yerler (16 Eki evren eskizindeki varlıklar; adlar kullanıcının)
  var TALIMAT = [0, 0.085, 0], YEREL = [0.75, -1.07, -0.35], KASA = [-0.75, -1.07, -0.35], DEFTER = [1.15, -1.1, 0.25], KAPI_EKRAN = [-1.05, -0.97, 0.55], DURDUR = [-0.84, -1.07, 0.25], DENETCI = [1.6, 1.6, 0.8], ZARF = [2.1, -0.25, 0.45];
  var MASTERS = [-3.9, 0.2, 0], FABRIKA = [2.4, -0.3, -3.2], PANEL = [2.3, 0.9, 1.9], SUPABASE = [2.3, -0.05, 1.9], KOD_DEPO = [1.3, 3.4, 0], BILINC_DEPO = [-1.3, 3.4, 0], BILINC = [-2.0, -0.9, -0.75], MONEYIN = [5.9, 0.9, 0];

  function geometriKur() {
    // 2 · Çekirdek (altın küre): ışıltı
    isik(2, CK, 26, 1, 0.9, 0.62, 0.5);
    // 3 · 00-OKU · talimat sayfası: kürenin üstünde küçük levha
    kutuC(3, TALIMAT, 0.022, 0.014, 0.002, C_KAPI, 0.95); cz(3, [TALIMAT[0], TALIMAT[1] - 0.007, TALIMAT[2]], [CK[0], CK[1] + 0.016, CK[2]], C_KAPI, 0.5);
    // 4 · İşleyiş halkası (9 kural): xz halka çizgisi (noktaları lob 24 + 9 düğüm)
    halkaC(4, CK, 0.041, 90, "xz", C_KAPI, 0.8);
    // 6 · Kaynak İzi Karar Sistemi: okuyucu halkası + okuyucu kafası (noktaları lob 23)
    halkaC(6, CK, 0.069, 120, "egik", C_ACIKM, 0.75);
    isik(6, [CK[0] + 0.069, CK[1], CK[2]], 9, 0.62, 0.82, 1, 0.9);
    // 7 · Mühür Kaydı: altın sarmal (noktaları lob 19 dış)
    (function () { var onceki = null; for (var i = 0; i <= 300; i++) { var t = i / 300, an = t * Math.PI * 2 * 2.6, q = [CK[0] + Math.cos(an) * 0.074, CK[1] - 0.05 + t * 0.1, CK[2] + Math.sin(an) * 0.074]; if (onceki) cz(7, onceki, q, C_ALTIN, 0.55); onceki = q; } })();
    // 8 · Kanca: kırmızı tel kabuk (noktaları lob 22)
    (function () {
      var ph = (1 + Math.sqrt(5)) / 2, V = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]];
      var E = [[0, 1], [0, 5], [0, 7], [0, 10], [0, 11], [1, 5], [1, 7], [1, 8], [1, 9], [2, 3], [2, 4], [2, 6], [2, 10], [2, 11], [3, 4], [3, 6], [3, 8], [3, 9], [4, 5], [4, 9], [4, 11], [5, 9], [5, 11], [6, 7], [6, 8], [6, 10], [7, 8], [7, 10], [8, 9], [10, 11]];
      E.forEach(function (ed) { var A = V[ed[0]], Bq = V[ed[1]], la = Math.hypot(A[0], A[1], A[2]), lb = Math.hypot(Bq[0], Bq[1], Bq[2]); cz(8, [CK[0] + A[0] / la * 0.082, CK[1] + A[1] / la * 0.082, CK[2] + A[2] / la * 0.082], [CK[0] + Bq[0] / lb * 0.082, CK[1] + Bq[1] / lb * 0.082, CK[2] + Bq[2] / lb * 0.082], C_KIRMIZI, 0.5); });
    })();
    // 9 · Kopya · Max: gövde, kapak, ekran çerçevesi, klavye, tuşlar
    kutuC(10, MAX, 3.2, 0.08, 2.2, C_MAX, 0.85);
    kutuC(10, [0, -0.14, -1.12], 3.2, 2.0, 0.03, C_MAX, 0.85);
    cz(10, [-1.5, 0.78, -1.1], [1.5, 0.78, -1.1], C_MAX, 0.35); cz(10, [-1.5, -1.06, -1.1], [1.5, -1.06, -1.1], C_MAX, 0.35);
    kutuC(10, KLAVYE, 1.9, 0.02, 0.72, C_MAX, 0.7);
    for (var r = 0; r < 6; r++) for (var c = 0; c < 15; c++) ek(10, KLAVYE[0] - 0.84 + c * 0.12, KLAVYE[1] + 0.02, KLAVYE[2] - 0.3 + r * 0.115, 25);
    // 10 · Yerel model: Max'te küçük kutu; Kopya'yı okur
    kutuC(11, YEREL, 0.24, 0.12, 0.2, C_ACIKM, 0.85); kesikC(11, [[YEREL[0], YEREL[1] + 0.06, YEREL[2]], [0.05, 0.0, -0.03]], C_ACIKM, 0.3, 0.05, 0.05);
    // 11 · Sır kasası: Max'te küçük kasa; anahtarlar adıyla
    kutuC(12, KASA, 0.2, 0.14, 0.14, C_ALTIN, 0.6); cz(12, [KASA[0] - 0.06, KASA[1], KASA[2] + 0.071], [KASA[0] + 0.06, KASA[1], KASA[2] + 0.071], C_ALTIN, 0.6); cz(12, [KASA[0], KASA[1] - 0.05, KASA[2] + 0.071], [KASA[0], KASA[1] + 0.05, KASA[2] + 0.071], C_ALTIN, 0.6);
    // 12 · Hareket defteri: Max'te ince defter; her hareket kayıt
    kutuC(13, DEFTER, 0.26, 0.06, 0.18, C_ACIKY, 0.75);
    // 13 · Depo · GitHub: altıgen + Kopya'yı çeker
    altigenC(14, DEPO, 0.5, 0.28, C_ALTIN, 0.9); isik(14, DEPO, 60, 1, 0.77, 0.24, 0.35);
    kesikC(14, [DEPO, [0, 0.78, 0]], C_ALTIN, 0.45, 0.05, 0.05);
    // 14 · The Run Keyboard: parmak izi okuyucusu (klavyenin sağ üst tuşu)
    halkaC(15, PARMAK, 0.07, 40, "xz", C_ALTIN, 0.95); halkaC(15, PARMAK, 0.045, 28, "xz", C_ALTIN, 0.7); isik(15, PARMAK, 22, 1, 0.77, 0.24, 0.6);
    // 15 · Kapı · Lockrule yazma ekranı: Max'te klavyenin solunda dik küçük ekran; parmak izinden beslenir
    kutuC(16, KAPI_EKRAN, 0.42, 0.3, 0.02, C_KAPI, 0.9); kesikC(16, [PARMAK, [KAPI_EKRAN[0] + 0.21, KAPI_EKRAN[1], KAPI_EKRAN[2]]], C_KAPI, 0.5, 0.05, 0.04);
    // 16 · Durdurma düğmesi: klavyenin sol üst tuşu, kırmızı
    halkaC(17, DURDUR, 0.055, 36, "xz", C_KIRMIZI, 0.95); halkaC(17, DURDUR, 0.03, 24, "xz", C_KIRMIZI, 0.7); isik(17, DURDUR, 16, 1, 0.27, 0.23, 0.6);
    // 17 · The Reader: beyaz-altın halka, klavyeye bağlı
    halkaC(18, OKUR, 0.22, 72, "xy", C_BEYAZ, 0.9); halkaC(18, OKUR, 0.19, 60, "xy", C_ALTIN, 0.6); isik(18, OKUR, 40, 0.95, 0.97, 1, 0.3);
    kesikC(18, [OKUR, PARMAK], C_ALTIN, 0.5, 0.05, 0.04);
    // 18 · Air: uzaktan erişim
    kutuC(19, AIR, 1.7, 0.05, 1.2, C_MAX, 0.8); kutuC(19, [-2.6, -0.6, 1.0], 1.7, 1.15, 0.03, C_MAX, 0.8);
    kesikC(19, [OKUR, [AIR[0], AIR[1] + 0.3, AIR[2]]], C_ALTIN, 0.4, 0.05, 0.05);
    // 19 · Lockrule yolu: Kapı ekranından sol kenar boyunca Depo'ya (ayrı dal → ana dal)
    kesikC(20, [[KAPI_EKRAN[0], KAPI_EKRAN[1] + 0.15, KAPI_EKRAN[2]], LOCK_ARA, DEPO], C_ALTIN, 0.7, 0.05, 0.035);
    // 20 · Dış denetçi: ayrı bağlam, beyaz halka; aday satıra bakar, yazmaz
    halkaC(21, DENETCI, 0.16, 60, "xy", C_BEYAZ, 0.8); halkaC(21, DENETCI, 0.11, 48, "xy", C_ACIKM, 0.6); isik(21, DENETCI, 26, 0.9, 0.95, 1, 0.3);
    kesikC(21, [DENETCI, [-1.2, 2.45, 0.45]], C_BEYAZ, 0.4, 0.05, 0.06);
    // 21 · Reader (Recla): beyin + probotlar (sahne.js; bu adımdan itibaren)
    // 22 · Bilinç: kutu + Bilinç deposu
    kutuC(23, BILINC, 0.6, 0.5, 0.6, C_ACIKM, 0.55); altigenC(23, BILINC_DEPO, 0.42, 0.24, C_ACIKM, 0.7);
    kesikC(23, [BILINC, [BILINC_DEPO[0], BILINC_DEPO[1] - 0.12, BILINC_DEPO[2]]], C_ACIKM, 0.3, 0.06, 0.06);
    // 23 · Masters: 491 kaynak duvarı + modül üretim yolu
    (function () { var n = 0; for (var yy = 0; yy < 23 && n < 491; yy++) for (var zz = 0; zz < 22 && n < 491; zz++, n++) ek(24, MASTERS[0], MASTERS[1] - 1.0 + yy * 0.092, MASTERS[2] - 1.1 + zz * 0.105, n < 308 ? 28 : 29); })();
    kutuC(24, MASTERS, 0.06, 2.3, 2.5, C_MAX, 0.6);
    kesikC(24, [[MASTERS[0] + 0.03, MASTERS[1], MASTERS[2]], [-1.3, 0.35, 0.2], [0.09, 0.05, 0]], C_ACIKM, 0.4, 0.06, 0.05);
    // 24 · Fabrika: 521 kalem bloğu + programlar → probotlar
    (function () { var n = 0; for (var yy = 0; yy < 23 && n < 521; yy++) for (var xx = 0; xx < 23 && n < 521; xx++, n++) ek(25, FABRIKA[0] - 1.0 + xx * 0.09, FABRIKA[1] - 1.0 + yy * 0.09, FABRIKA[2], n < 147 ? 26 : n < 253 ? 28 : n < 342 ? 27 : n < 414 ? 29 : n < 454 ? 24 : n < 480 ? 25 : n < 504 ? 23 : n < 510 ? 30 : 31); })();
    kutuC(25, FABRIKA, 2.2, 2.2, 0.08, C_YESIL, 0.6);
    kesikC(25, [[FABRIKA[0], FABRIKA[1], FABRIKA[2] + 0.05], [0.6, 0.2, -0.65]], C_YESIL, 0.35, 0.06, 0.05);
    // 25 · Recla kod deposu: altıgen
    altigenC(27, KOD_DEPO, 0.42, 0.24, C_MAX, 0.8);
    // 26 · recla.app · /app paneli: sekiz karo + PR yolu + kod deposundan iner
    kutuC(28, PANEL, 1.0, 0.66, 0.04, C_YESIL, 0.85);
    for (var pr = 0; pr < 2; pr++) for (var pc = 0; pc < 4; pc++) ek(28, PANEL[0] - 0.36 + pc * 0.24, PANEL[1] + 0.16 - pr * 0.32, PANEL[2] + 0.03, 27);
    kesikC(28, [[0.55, 0.3, 0.55], PANEL], C_YESIL, 0.4, 0.06, 0.05);
    kesikC(28, [[KOD_DEPO[0], KOD_DEPO[1] - 0.12, KOD_DEPO[2]], [PANEL[0], PANEL[1] + 0.33, PANEL[2]]], C_MAX, 0.35, 0.06, 0.06);
    // 27 · Supabase (+ Vercel kartta): silindir + panele bağ; hareket defteri kopyası
    halkaC(29, SUPABASE, 0.18, 40, "xz", C_ACIKY, 0.7); halkaC(29, [SUPABASE[0], SUPABASE[1] - 0.22, SUPABASE[2]], 0.18, 40, "xz", C_ACIKY, 0.7);
    cz(29, [SUPABASE[0] - 0.18, SUPABASE[1], SUPABASE[2]], [SUPABASE[0] - 0.18, SUPABASE[1] - 0.22, SUPABASE[2]], C_ACIKY, 0.6); cz(29, [SUPABASE[0] + 0.18, SUPABASE[1], SUPABASE[2]], [SUPABASE[0] + 0.18, SUPABASE[1] - 0.22, SUPABASE[2]], C_ACIKY, 0.6);
    cz(29, [PANEL[0], PANEL[1] - 0.33, PANEL[2]], SUPABASE, C_ACIKY, 0.4); kesikC(29, [DEFTER, SUPABASE], C_ACIKY, 0.3, 0.06, 0.06);
    // 28 · İş ortağı sunucuları: üç kutu (kendi bulutunda Recla kopyası, kimlik kartı, kendi anahtarları)
    ORTAK.forEach(function (p) { kutuC(30, p, 0.55, 0.9, 0.45, C_YESIL, 0.9); });
    // 29 · Lider probot (Recla): her sunucunun tepesinde yeşil ışık + halka
    ORTAK.forEach(function (p) { var t = [p[0], p[1] + 0.56, p[2]]; halkaC(31, t, 0.09, 36, "xz", C_YESIL, 0.9); isik(31, t, 24, 0.204, 0.78, 0.349, 0.6); });
    // 30 · Hüküm paketi: sunucudan Max'e "nasıl davranayım" sorusu, yalnız hüküm döner (zarf)
    kutuC(32, ZARF, 0.2, 0.13, 0.02, C_YESIL, 0.95); cz(32, [ZARF[0] - 0.1, ZARF[1] + 0.065, ZARF[2]], [ZARF[0], ZARF[1], ZARF[2]], C_YESIL, 0.9); cz(32, [ZARF[0] + 0.1, ZARF[1] + 0.065, ZARF[2]], [ZARF[0], ZARF[1], ZARF[2]], C_YESIL, 0.9);
    ORTAK.forEach(function (p) { kesikC(32, [p, ZARF, [0.09, 0.05, 0]], C_YESIL, 0.45, 0.06, 0.05); });
    // 31 · İş ortağı telefonları (Run Keyboard): sunucuya ve /app paneline bağlı
    ORTAK.forEach(function (p) { var t = [p[0] + 0.55, p[1] - 0.25, p[2] + 0.25]; TELEFON.push(t); kutuC(33, t, 0.17, 0.34, 0.03, C_ACIKY, 0.9); cz(33, t, p, C_ACIKY, 0.5); kesikC(33, [t, PANEL], C_ACIKY, 0.3, 0.06, 0.06); });
    // 32 · Authenticity Protocol: çekirdeği saran altın halka + sönük ışıklar
    halkaC(9, CK, 0.09, 120, "xy", C_ALTIN, 0.5);
    for (var mb = 0; mb < 24; mb++) { var mbb = mb / 24 * Math.PI * 2; isik(9, [CK[0] + Math.cos(mbb) * 0.09, CK[1] + Math.sin(mbb) * 0.09, CK[2]], 4, 1, 0.77, 0.24, 0.22); }
    // 33 · MONEY IN · aylık abonelik
    halkaC(35, MONEYIN, 0.35, 90, "xy", C_ALTIN, 0.9); halkaC(35, MONEYIN, 0.27, 72, "xy", C_ALTIN, 0.5); isik(35, MONEYIN, 70, 1, 0.77, 0.24, 0.35);
    kesikC(35, [ORTAK[1], MONEYIN], C_ALTIN, 0.6, 0.07, 0.05);
      // 22 · C · soru → hüküm: bir probot düğümünden Karar Sistemi'ne (kesik açık mavi)
    kesikC(22, [[0.52, 0.38, 0.32], [0.12, 0.1, 0.05]], C_ACIKM, 0.45, 0.04, 0.035);
    // 26 · FOCUS yolu: fabrikanın 88 kalemi (altın) + recla-geo köprüsü → Supabase → /app
    (function () { var n = 0; for (var yy = 0; yy < 23 && n < 88; yy++) for (var xx = 0; xx < 23 && n < 88; xx++, n++) ek(26, FABRIKA[0] - 1.0 + xx * 0.09, FABRIKA[1] - 1.0 + yy * 0.09, FABRIKA[2] + 0.03, 29); })();
    kutuC(26, [FABRIKA[0] - 1.0 + 11 * 0.045, FABRIKA[1] - 1.0 + 1.5 * 0.09, FABRIKA[2] + 0.03], 1.05, 0.36, 0.02, C_ALTIN, 0.8);
    kesikC(26, [[FABRIKA[0] - 0.5, FABRIKA[1] - 0.85, FABRIKA[2] + 0.06], [SUPABASE[0], SUPABASE[1] - 0.3, SUPABASE[2] - 0.4], SUPABASE, PANEL], C_ALTIN, 0.45, 0.06, 0.05);
    // 34 · MONEY IN yolu: m1 → m8 zinciri, panelden MONEY IN'e sekiz halka
    (function () { var A = [PANEL[0] + 0.6, PANEL[1] + 0.1, PANEL[2]], Bq = [MONEYIN[0] - 0.45, MONEYIN[1] - 0.05, MONEYIN[2] + 0.2], onceki = null;
      for (var i = 0; i < 8; i++) { var t = i / 7, q = [A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t + Math.sin(t * Math.PI) * 0.6, A[2] + (Bq[2] - A[2]) * t]; halkaC(34, q, 0.07, 28, "xy", C_ALTIN, 0.9); isik(34, q, 10, 1, 0.77, 0.24, 0.35); if (onceki) kesikC(34, [onceki, q], C_ALTIN, 0.5, 0.05, 0.04); onceki = q; } })();
    // 36 · PCS Yazılım: paranın döndüğü kurum; aylık abonelik buraya gelir
    var PCS = [2.7, -1.3, 1.3];
    kutuC(36, PCS, 0.6, 0.34, 0.34, C_ALTIN, 0.8); altigenC(36, [PCS[0], PCS[1] + 0.3, PCS[2]], 0.16, 0.08, C_ALTIN, 0.7);
    kesikC(36, [MONEYIN, [MONEYIN[0], -1.4, 0.6], PCS], C_ALTIN, 0.45, 0.07, 0.06);
  }

  /* ---------- birimler (sıra: merkezden evrene; adlar mevcut, yeni kavram yok) ---------- */
  var BIRIM = [
    { n: 1, ad: "Reader Core Essence", tur: "çekirdeğin ilk sayfası · 5 kristal", renk: "#ff9a00", durum: "YOK", ozet: "En iç birim tek başına: beş kristal = SENİN beş madden (15 Eki): yazma yalnız sende · kimse konuşamaz · kural yalnız Lockrule · adlar · Reader'ın kimliği. Uzmanın beş başlığı (niyet · mimari · sınırlar · risk toleransı · kabul ve durma) BAŞKA bir beştir: dosya iskeleti. Senin beşin onun içine dağılır: 1-2-3 → sınırlar ve kabul · 4 → mimari · 5 → niyet.",
      kartlar: function () { return [KART.essenceButun].concat(KART.essence); },
      K: ["15 Eki: \"kök güven ve kimlik kutsal olsun\"", "15 Eki 05:08: \"hiç değişmeyen öz ne olacak Reader Core mu? yoksa Reader Core Essence mi?\" (adı sen koydun)", "16 Eki 13:14: \"Reader Core Essence adam gibi planla\"", "18 Eki 13:37: \"niyet, mimari, sınırlar, risk toleransı, kabul ve durma ölçütü diyip geçiştirme\""],
      U: ["Uzmanın karesi 6971: vision · stack · plan", "AI Agent Skills :4072: talimat md dosyaları"], E: ["Dosya adları ve numaraları (1-NIYET … 5-KABUL-DURMA)"],
      bugun: "Lockrule 0/5. Taslak READER-CORE.md v4.", acik: "Uzmana göre merkez NİYET (amaç + ölçülebilir hedef + girdi/çıktı; :2434-2440 · :4228-4236); bizde ilk sırada yazma sınırı (madde 1) duruyor. Hangisi önce: Lockrule'suz. Uzmanın iki başlığı bizde boş: risk toleransı, kabul/durma ölçütü." },
    { n: 2, ad: "Çekirdek · altın küre", tur: "Reader Core'un kendisi", renk: "#ffc53d", durum: "YOK", ozet: "Kristallerin çevresine çekirdeğin kendisi gelir: altın küre. Reader Core klasörü burada doğar.",
      kartlar: function () { return [KART.cekirdek]; },
      K: ["16 Eki 13:37: \"Reader Core En önemli şey.\"", "15 Eki: \"çakışıyorsa benim dediğim olmasın Çekirdek'te yazanlar olsun\"", "15 Eki: \"Cekirdek bu yüzden var kimseye ihtiyaç yok Reader Core var\""],
      U: ["JARVIS :292 · AI Agent Skills :4024: tek kaynak depo"], E: ["Kürenin kendisi çizimdir; klasör = ESSENCE + MODULLER + KAPI + KAYIT + 00-OKU.md"],
      bugun: "Klasör yok; taslak dosyalar var.", acik: "Lockrule'un teknik karşılığının adı (ana dala birleştirme)." },
    { n: 3, ad: "00-OKU · talimat sayfası", tur: "her oturumda yüklenen talimat", renk: "#ffd180", durum: "YOK", ozet: "Kürenin üstüne talimat sayfası eklenir: okuma sırası, beş dosyanın yeri, \"mühürsüz satır taslaktır\" uyarısı; her oturum bununla açılır.",
      kartlar: function () { return [OZEL.talimat]; },
      K: ["18 Eki 18:39: \"bu klasörde Reader Core Essence dosyaları olacak doğru mu? … kaynak izi karar sistemi olacak öyle mi?\""], U: ["AI Agent Skills :85 :88 :100: talimat dosyası (CLAUDE.md/agents.md karşılığı) her oturumda yüklenir"], E: ["Dosya adı 00-OKU.md"],
      bugun: "YOK.", acik: "İşleyiş kuralları (9) bu sayfada mı, ayrı mı." },
    { n: 4, ad: "İşleyiş halkası · 9 kural", tur: "çekirdeğin işleyiş kuralları", renk: "#ffd180", durum: "YOK", ozet: "Kürenin çevresine işleyiş halkası eklenir: dokuz düğüm, dokuz kural.",
      kartlar: function () { return [KART.isleyis]; },
      K: ["15 Eki: \"Lockrule dediğim kural sayılsın\"", "15 Eki: \"kimse düşünmeyecek artık\"", "15 Eki: \"Kaynak = başında sıra numarası olan güncel klasör\""],
      U: ["AI Agent Skills :85 :88 :100: talimat dosyası"], E: ["Halkanın dokuz düğümü çizimdir"],
      bugun: "9 kural taslakta, Lockrule 0.", acik: "Ayrı sayfa mı, 00-OKU.md'nin içi mi." },
    { n: 5, ad: "Kaynak İzi Modülleri · 491", tur: "kaynak başına klasör · mavi kabuk", renk: "#5c9eff", durum: "YOK", ozet: "Halkanın dışına 491 modülün kabuğu eklenir; her biri bir kaynağın kuralları, metni, kareleri, doğrulaması.",
      kartlar: function () { return [KART.modul, KART.modulAI]; },
      K: ["15 Eki: \"Ders deme, Kaynak İzi Modülleri … Ders Modülü değil\"", "15 Eki: \"metinin kendisi ve ekran kareleri çok önemli\"", "15 Eki: \"10'unu da ayrı çekirdekler yapsak … takip ederiz\"", "15 Eki: \"Derslerin sahipleri söyledi … kaynak izi olarak kullanabilirsin\""],
      U: ["AI Agent Skills :91 :133 :157: modül = beceri klasörü", "AI Graph Eng :2506 :2530: bağımsız doğrulayıcı"], E: ["Alt dosya adları; biçim (≈4,6 GB) Lockrule'suz"],
      bugun: "0/491; 1 okundu (AI Graph Engineering).", acik: "Kaynak metni modülün içinde mi; biçim." },
    { n: 6, ad: "Kaynak İzi Karar Sistemi", tur: "okuma kapısı · okuyucu halka", renk: "#9cc4ff", durum: "YOK", ozet: "Okuyucu eklenir: açık mavi eğik halka ve parlak kafa; mühürlü satırı bulur, hüküm verir, düşünmez.",
      kartlar: function () { return [KART.kiks, KART.hukumYolu]; },
      K: ["15 Eki: \"DKS … ismi değiştirilmeli, Kaynak İzi Karar Sistemi olmalı\"", "15 Eki: \"onların da düşünmesine gerek yok … çekirdeğin dışında hareket etmesinler\""],
      U: ["AI Agent Skills :100 :1144 :1183", "Loops :3928 :3937: yerel model"], E: ["\"Düşünmeyen kapı\"; KAPI/ içindeki yeri"],
      bugun: "Program yok; öncüller yarım.", acik: "\"Reader Core'un içinde\" senin birebir sözün değil (15 Eki sordun, işçi \"kapsar\" dedi)." },
    { n: 7, ad: "Mühür Kaydı · altın sarmal", tur: "her Lockrule'un tarihçesi", renk: "#ffc53d", durum: "YOK", ozet: "Altın sarmal eklenir: mühürlenen her satırın tarihçesi.",
      kartlar: function () { return [KART.muhur]; },
      K: ["15 Eki: \"Lockrule dediğim kural sayılsın\""], U: ["JARVIS :292: git tarihçesi"], E: ["İmzalı özet zinciri"],
      bugun: "Kayıt yok; Lockrule 0.", acik: "—" },
    { n: 8, ad: "Kanca · kırmızı tel kabuk", tur: "ana dala yazma reddi", renk: "#ff453a", durum: "YARIM", ozet: "Kırmızı tel kabuk eklenir: bir ajan ana dala yazmaya kalkarsa çalışmadan reddedilir.",
      kartlar: function () { return [KART.kanca]; },
      K: ["15 Eki: \"claude kendi ayar dosyasını değiştirebilir diyorsun da … o zaman bu çekirdek olmuyor ki\" (Kanca dış koruma)"], U: ["AI Agent Skills :202-:256: \"don't push to main\""], E: ["—"],
      bugun: "Yalnız Recla kod deposunda (silme/merge kancaları); Reader Core deposu yok.", acik: "Depo kuralı mı, Claude ayarı mı." },
    { n: 9, ad: "Authenticity Protocol", tur: "çekirdeği saran altın halka", renk: "#ffc53d", durum: "YOK", ozet: "Kanca'nın dışına çekirdeği saran altın halka eklenir: Authenticity Protocol, eski adıyla MONEY IN halkası. Çekirdeğin sınırıdır; gelir defterinde satır olunca yanar.",
      kartlar: function () { return [KART.authenticity]; },
      K: ["17 Eki 05:14: \"bunun ismi Money in halkası değil, Authenticity Protocol\"", "29 Eyl: \"Authenticity is True Power\""], U: ["—"], E: ["Halkanın çizimi"],
      bugun: "Sönük: gelir defterinde satır 0.", acik: "—" },
    { n: 10, ad: "Kopya · Max", tur: "MacBook Pro M4 Max · çalışan yer", renk: "#7a8fcc", durum: "VAR", ozet: "Çekirdeğin altına Max gelir: gövde, kapak, klavye. Reader Core'un çalışan kopyası ve yerel model burada.",
      kartlar: function () { return [KART.kopya]; },
      K: ["15 Eki: \"Recla Core sadece Macbook m4max 128GB içinde çalışacak dış dünyaya bağlı\""], U: ["Loops :3928 :3937: yerel model Max'te, metin dışarı çıkmaz"], E: ["FileVault · ayrı Mac hesabı: senin kararın"],
      bugun: "Max VAR; kopya yok, yerel model yok, FileVault kapalı.", acik: "Hangi yerel model." },
    { n: 11, ad: "Yerel model", tur: "Max'te · Reader Core'u okuyan yapay zekâ", renk: "#9cc4ff", durum: "YOK", ozet: "Max'in üstüne yerel model kutusu eklenir: Kopya'yı okur, metin Max'ten çıkmaz; Karar Sistemi onunla okur.",
      kartlar: function () { return [OZEL.yerelModel]; },
      K: ["15 Eki: \"Recla Core sadece Macbook m4max 128GB içinde çalışacak\"", "16 Eki: \"yerel model githubta nasıl çalışacak\" (Depo aslı, Max çalışma)"], U: ["Loops :3928 :3937: yerel model, metin dışarı çıkmaz"], E: ["Hangi model olduğu"],
      bugun: "YOK (ollama yok).", acik: "Hangi yerel model; kurulum The Reader onayıyla." },
    { n: 12, ad: "Sır kasası", tur: "anahtarlar adıyla · değeri görünmez", renk: "#ffc53d", durum: "YARIM", ozet: "Max'in üstüne sır kasası eklenir: anahtarlar adıyla çağrılır, değeri hiçbir yerde yazılmaz.",
      kartlar: function () { return [OZEL.sirKasasi]; },
      K: ["14 Eki: \"kimse benim apimi kullanmayacak\" (iş ortağının anahtarı kendi kasasında)"], U: ["AI Agent Skills :4123 :4129: sır adıyla, değeri hiçbir yerde yazılmaz"], E: ["Disk şifresi (FileVault): uzman söylemiyor"],
      bugun: "24 sır Mac'te kasa.sh ile; FileVault kapalı.", acik: "FileVault senin kararın." },
    { n: 13, ad: "Hareket defteri", tur: "her hareket kayıtlı", renk: "#9ee0b0", durum: "VAR", ozet: "Max'in üstüne hareket defteri eklenir: her hareket tek satır; recla.app/robots'a gider.",
      kartlar: function () { return [OZEL.hareketDefteri]; },
      K: ["27 Eyl: \"log everything - every action auditable\"", "13 Eki: \"her şey hareket\""], U: ["Kare 7567: log everything"], E: ["sqlite dosyası ve yazıcı sürümü"],
      bugun: "241 bin kayıtlı çağrı; recla.app/robots/sayac.json.", acik: "—" },
    { n: 14, ad: "Depo · GitHub", tur: "aslı · özel depo", renk: "#ffc53d", durum: "YOK", ozet: "Tepeye altıgen Depo gelir: çekirdeğin aslı ve bütün değişiklik kaydı; Kopya'yı çeker.",
      kartlar: function () { return [KART.depo]; },
      K: ["16 Eki 14:00: \"tamam zaten githubta olmalı, yerel model githubta nasıl çalışacak\""], U: ["JARVIS :292 · AI Agent Skills :4024 · :1366"], E: ["—"],
      bugun: "Depo yok.", acik: "Depo adı (öneri reader-core)." },
    { n: 15, ad: "The Run Keyboard · parmak izi", tur: "Reader Core'a tek giriş", renk: "#ffc53d", durum: "YOK", ozet: "Klavyenin sağ üst tuşuna parmak izi okuyucusu eklenir: The Run Keyboard, yalnız The Reader'a açık.",
      kartlar: function () { return [KART.klavye]; },
      K: ["15 Eki 04:12: \"The Run Keyboard ile Run keyboard farklı şeyler\"", "15 Eki: \"bu klavye sadece The Reader tarafından ulaşılabilir\"", "16 Eki 19:08 (soru): \"havada uçuyor, bilinçli mi?\""], U: ["Loops :2752 :3364: iki doğrulamalı yönetici girişi"], E: ["Parmak izi halkası · çip mührü"],
      bugun: "YOK: bugün Claude ile aynı Mac hesabı.", acik: "Fiziksel yer: Max'in klavyesi mi, Air mi, GitHub hesabı mı." },
    { n: 16, ad: "Kapı · Lockrule yazma ekranı", tur: "yerel program · The Reader yazar", renk: "#ffd180", durum: "YOK", ozet: "Klavyenin soluna Kapı'nın yazma ekranı eklenir: The Reader satırını buraya yazar, satır ayrı dala düşer. Claude bu yolda adım değildir.",
      kartlar: function () { return [KART.lockYolu]; },
      K: ["16 Eki: \"Lockrule yolu için claude'a gerek yok yerel program yaparım demiştin unuttun mu?\""], U: ["AI Graph Eng :1936 :3649: insan birleştirir"], E: ["Ekranın Max'teki yeri"],
      bugun: "YOK.", acik: "Kapı kodunu kim yazar: Claude yazar, The Reader okur ve mühürler (uzman :2503 'then code')." },
    { n: 17, ad: "Durdurma düğmesi", tur: "her probot anında durur · yalnız The Reader", renk: "#ff453a", durum: "YARIM", ozet: "Klavyenin sol üst tuşuna kırmızı durdurma düğmesi eklenir: bütün probotlar ve koşular anında durur; yalnız The Reader yeniden açar.",
      kartlar: function () { return [OZEL.durdurma]; },
      K: ["15 Eki: \"kök güven ve kimlik kutsal olsun\""], U: ["Loops :2746-:2752 :3364: durdurma düğmesi, iki doğrulamalı giriş"], E: ["Tuş yeri"],
      bugun: "YARIM: BASSIZ-DUR yalnız ücretli başsız koşuları durdurur.", acik: "Bütün probotlara bağlanması." },
    { n: 18, ad: "The Reader", tur: "Yusuf İslam Aydın · tek yazar", renk: "#f2f4f8", durum: "VAR", ozet: "Max'in önüne beyaz-altın halka gelir: The Reader; klavyeye bağlı.",
      kartlar: function () { return [KART.okur]; },
      K: ["15 Eki: The Reader = Yusuf İslam Aydın", "14 Eki: \"her zaman güncelleyeceğim ama kimse değiştiremez\"", "27 Eyl: \"I am The Reader of True Mind Education…\""], U: ["AI Graph Eng :2029 :3430: hedefi insan koyar, insan birleştirir"], E: ["—"],
      bugun: "VAR.", acik: "—" },
    { n: 19, ad: "Air · uzaktan erişim", tur: "MacBook Air M4 · Remote Control", renk: "#7a8fcc", durum: "VAR", ozet: "Sola Air eklenir: The Reader'ın Max'e uzaktan eriştiği cihaz.",
      kartlar: function () { return [KART.air]; },
      K: ["15 Eki: \"remote control ile Macbook Air M4 16GB ile uzaktan erişiyorum\""], U: ["—"], E: ["Air'in The Run Keyboard olup olmadığı senin sözünle kapanır"],
      bugun: "VAR.", acik: "The Run Keyboard Air'de olabilir mi (15 Eki sorun)." },
    { n: 20, ad: "Lockrule yolu", tur: "Kapı → ayrı dal → Depo ana dal → Kopya", renk: "#ffc53d", durum: "YOK", ozet: "Yazma yolu çizilir: Kapı ekranından sol kenar boyunca Depo'ya çıkan altın kesik çizgi; The Reader \"Lockrule\" deyince ana dala girer, Max Kopya'yı çeker.",
      kartlar: function () { return [KART.lockYolu]; },
      K: ["15 Eki: \"Lockrule dediğim kural sayılsın\"", "15 Eki: \"The Run Keyboard (parmak izinden) tüm protokolden geçecek\""], U: ["AI Graph Eng :1936 :3649 :2653 · AI Agent Skills :256"], E: ["Parmak izi mührü"],
      bugun: "Lockrule 0.", acik: "Lockrule'un teknik karşılığının adı." },
    { n: 21, ad: "Dış denetçi", tur: "ayrı bağlam · bakar, yazmaz", renk: "#f2f4f8", durum: "VAR", ozet: "Yolun üstüne dış denetçi eklenir: ayrı bağlamdan aday satıra bakar, geçerli mi güvenli mi çelişiyor mu der; yalnız rapor eder.",
      kartlar: function () { return [OZEL.disDenetci]; },
      K: ["29 Eyl: denetçi kapısı (CLAUDE.md kural: denetçi hükmü aligned olmadan birleşme yok)"], U: ["AI Graph Eng :2506 :2530-:2536: ayrı bağlamdan bakan denetçi; yapan denetlemez"], E: ["—"],
      bugun: "VAR: Bağımsız Denetçi probotu, 109 koşu; soğuk okur.", acik: "Reader Core deposunda denetçinin yeri (ayar mı, probot mu)." },
    { n: 22, ad: "Reader · Recla", tur: "beyin · Claude oturumları + probotlar", renk: "#5c9eff", durum: "VAR", ozet: "Beyin gelir: Reader (Recla), Claude oturumları ve probotlar; çekirdek beynin tam ortasında kalır. Bir probottan Karar Sistemi'ne soru-hüküm hattı (C) çizilir.",
      kartlar: function () { return [KART.reader, KART.akis]; },
      K: ["14 Eki: \"robot değil probot … Pre Organized Bots\"", "14 Eki: \"herkese bir lider Probot (Recla) lazım\"", "15 Eki: \"Tamam A diyorum Recla o rolü üstlenecek\""], U: ["Loops :1039-:1183: parça listesi", "Kare 7567: log everything"], E: ["—"],
      bugun: "18 adlı probot, 241 bin kayıtlı çağrı.", acik: "Reader \"kalemdir\": Lockrule yolunda taslak sunar mı." },
    { n: 23, ad: "Bilinç · devir · hareket defteri", tur: "işletim sisteminin defteri", renk: "#9cc4ff", durum: "VAR", ozet: "Max'in soluna Bilinç kutusu ve tepeye Bilinç deposu eklenir: plan, devir, hareket defteri. Çekirdek değil.",
      kartlar: function () { return [OZEL.bilinc]; },
      K: ["Log everything (27 Eyl)"], U: ["Kare 7567"], E: ["Bilinç ve devir dosyalarının biçimi"],
      bugun: "Bilinç 11 GB; hareket defteri 241 bin çağrı.", acik: "—" },
    { n: 24, ad: "Masters · 491 kaynak", tur: "hammadde · duvar", renk: "#9aa3b2", durum: "VAR", ozet: "Sol arkaya Masters duvarı eklenir: 491 numaralı kaynak (AA 308 mavi · SM 183 altın); modüller buradan üretilir.",
      kartlar: function () { return [OZEL.masters]; },
      K: ["15 Eki: \"başında rakam olan (sıralama) klasörler\"", "15 Eki: dört kapsamdan birine yarayan her kaynak girer"], U: ["AI Agent Skills :91"], E: ["Live Call dışarıda"],
      bugun: "491 klasör; modüle dönüşen 0.", acik: "—" },
    { n: 25, ad: "Fabrika · 521 kalem", tur: "SM + AA uygulamaları", renk: "#34c759", durum: "YARIM", ozet: "Arkaya Fabrika bloğu eklenir: 521 kalem, türe göre renkli (robot yeşil · tool mavi · skill açık yeşil · engine altın · loop · system · workflow · swarm); probotlar çalıştırır, kuralı çekirdekten alır.",
      kartlar: function () { return [OZEL.fabrika]; },
      K: ["4 Eki: \"Recla bir MONEY IN fabrikasıdır … Strategic Marketing ve AI Automation\"", "14 Eki: \"/app üzerinden onlara (B2B) kurulu sistem ve sonuç hizmeti\""], U: ["Loops slayt 5/18 · :1567-:1660"], E: ["\"Fabrika\" adı 4 Eki şef artifact'inde"],
      bugun: "VAR 170 · YARIM 163 · YOK 188; m1 elle ilk koşu 19 Eki.", acik: "Tur tavanı 3 mü 8 mi." },
    { n: 26, ad: "FOCUS yolu · 88 kalem", tur: "fabrikadan çıkan ilk kurulu sistem", renk: "#ffc53d", durum: "YARIM", ozet: "Fabrika bloğunda 88 kalem altınla ayrılır ve köprü çizilir: recla-geo → Supabase → /app. Yapay zekâda önerilmek (WEO · SEO · AEO · GEO) için kurulu sistem.",
      kartlar: function () { return [OZEL.focusYolu]; },
      K: ["12 Eki 07:46: \"focus hattını kur kurulu sistem istiyorum … WEO için SEO için AEO için GEO için\"", "12 Eki 07:14: \"2 yol olacak bir Recla yolu bir de bu focus yolu\"", "13 Eki: Recla yolu ≠ Recla Fabrikası; Focus fabrikadan çıkan ilk kurulu sistem adayı"], U: ["AA/SM: 21 zorunlu + 67 destek kalem (FOCUS-21-SPEC)"], E: ["Blok içindeki yer ve renk"],
      bugun: "recla-geo köprüsü yerelde yeşil (12 Eki); canlıda koşucu iş almıyor; /app'te 'siteni bağla' ekranı yok.", acik: "Hangi 88 kalem (liste planda); canlıya geçiş." },
    { n: 27, ad: "Recla kod deposu", tur: "tek kod · uzayzihin/Recla", renk: "#7a8fcc", durum: "VAR", ozet: "Depo'nun yanına Recla kod deposu eklenir: recla.app, /app ve probot kodu; tek kod.",
      kartlar: function () { return [OZEL.kodDeposu]; },
      K: ["14 Eki 16:33: \"bütün kodlar aynı olması gerekiyor … kopyalayıp adama özel sunucu\""], U: ["01M0YYWE:272 · 01M080C5:613"], E: ["—"],
      bugun: "Son birleşme #178 14 Eki; açık PR 4.", acik: "—" },
    { n: 28, ad: "recla.app · /app paneli", tur: "ekran · PWA · sekiz karo", renk: "#34c759", durum: "VAR", ozet: "Öne recla.app/app paneli eklenir: iş ortağının ekranı; kod deposundan iner, PR ile değişir.",
      kartlar: function () { return [KART.ekran]; },
      K: ["14 Eki 16:42: \"tamam pwa olsun\"", "12 Eki 07:57: \"focus yolu işlerini recla.app/app üzerinden yapmayı becermek zorundayım\"", "5 Eki: \"/app, PCS … için B2B MONEY IN yapmaya yarar\""], U: ["XWobK9US:141: kurulu sistem + sonuç"], E: ["—"],
      bugun: "recla.app 200 · /app 200 (satış robotu kabuğu).", acik: "Ödeme yolu (K94·2)." },
    { n: 29, ad: "Supabase", tur: "veri · hareket defteri kopyası", renk: "#9ee0b0", durum: "VAR", ozet: "Panelin altına Supabase eklenir: veri, hareket defteri kopyası, claude-proxy.",
      kartlar: function () { return [OZEL.supabase]; },
      K: ["—"], U: ["AI Automation: satır yetkisi (RLS), sır sunucuda"], E: ["Yerleşim"],
      bugun: "VAR (recla-geo köprüsü yerelde yeşil, canlıda koşucu iş almıyor).", acik: "—" },
    { n: 30, ad: "İş ortağı sunucuları", tur: "kendi bulutunda Recla kopyası", renk: "#34c759", durum: "YOK", ozet: "Sağa üç sunucu eklenir: iş ortağının kendi bulutunda Recla kodunun kopyası, kimlik kartı, kendi anahtarları; Max'e yalnız \"nasıl davranayım\" sorusu gider, yalnız hüküm döner.",
      kartlar: function () { return [KART.ortak]; },
      K: ["14 Eki: \"kimse benim apimi kullanmayacak\"", "15 Eki: \"herkes … çekirdeğimizden faydalanacaklar\" (içini göremez)", "19 Eki: \"recla.app ve cryptohighway.app'ı … /app'ın B2B müşterisi gibi … koşturmak istiyorum\""], U: ["AI Agent Skills :154 · :4123 · Loops :3937"], E: ["Hüküm paketi; A/C Lockrule'suz"],
      bugun: "Kopya yok; ilk adaylar Recla + CryptoHighway.", acik: "A (canlı sor) mı C (önceden paket) mi." },
    { n: 31, ad: "Lider probot · Recla", tur: "her iş ortağına bir lider", renk: "#34c759", durum: "YOK", ozet: "Her sunucunun tepesine lider probot eklenir: iş ortağının Recla'sı; işi başlatır, Max'e sorar, hükmü uygular.",
      kartlar: function () { return [OZEL.liderProbot]; },
      K: ["14 Eki: \"Öncelikle herkese bir lider Probot (Recla) lazım\"", "14 Eki 11:10: \"lider probot nerede yaşayacak? … ücretsiz apilerle olursa onu araştır\""], U: ["Loops :1039-:1183"], E: ["Yeşil halka çizimi"],
      bugun: "YOK (iş ortağı kopyası yok).", acik: "Nerede yaşar: iş ortağının sunucusu (K); ücretsiz API ile mi." },
    { n: 32, ad: "Hüküm paketi", tur: "yalnız hüküm gider · modül, metin, kare gitmez", renk: "#34c759", durum: "YOK", ozet: "Sunucularla Max arasına hüküm paketi eklenir: probot \"nasıl davranayım\" diye sorar; A canlı sorar ya da C önceden imzalı paketi kullanır; yalnız hüküm döner.",
      kartlar: function () { return [OZEL.hukumPaketi]; },
      K: ["15 Eki: \"herkes … çekirdeğimizden faydalanacaklar\" (içini göremez)", "15 Eki (soru): \"son paket dediğin son hükümle mi çalışır?\""], U: ["AI Agent Skills :154: yalıtım"], E: ["A / C tasarımı bizim; Lockrule'suz"],
      bugun: "YOK.", acik: "A (canlı sor) mı C (önceden paket) mi." },
    { n: 33, ad: "İş ortağı telefonları · Run Keyboard", tur: "yalnız ekran", renk: "#9ee0b0", durum: "VAR", ozet: "Sunucuların yanına telefonlar eklenir: iş ortağı /app'i buradan kullanır; Reader Core'a ulaşamaz.",
      kartlar: function () { return [KART.telefon]; },
      K: ["15 Eki: Run Keyboard = \"recla.app/app'i kullanırkenki mobil klavyeleri\"", "14 Eki: iş ortağına \"bilgisayarı\" denmez, telefon kullanır"], U: ["—"], E: ["—"],
      bugun: "/app telefonda açılıyor.", acik: "—" },
    { n: 34, ad: "MONEY IN yolu · m1 → m8", tur: "Recla'nın iç üretim zinciri", renk: "#ffc53d", durum: "YARIM", ozet: "Panelden MONEY IN'e sekiz halka: m1 aday · m2 prototip + teklif + /app · m3 outreach · m4 ödev · m5 görüşme · m6 ödeme · m7 sunucu ve teslim · m8 upsell ve döngü. Evre atlanmaz.",
      kartlar: function () { return [OZEL.moneyinYolu]; },
      K: ["9 Eki: \"planlanan m0 dan m8 e kadar aşamaların olduğu plana göre plan yap\"", "14 Eki: \"prospect, outreach, lead, money in.\"", "15 Eki 04:09: \"MONEY IN yolu istiyorum (prospect lead falan filan vardı)\""], U: ["AA jwarKBxg: \"Leads first, prototype second, sales third\" · DKS §BR: zincir = m1-m8, evre atlamadan"], E: ["Halkaların yeri"],
      bugun: "m1 elle ilk koşu 19 Eki: Recla'da karar verici bulundu, CryptoHighway 0; m2-m8 başlamadı.", acik: "m1 b6 ölçütü §CC4 okumasıyla; plana yazımı 'plana yaz' ister." },
    { n: 35, ad: "MONEY IN · aylık abonelik", tur: "evren · sonuç ve para", renk: "#ffc53d", durum: "YOK", ozet: "En sağa MONEY IN eklenir: sonuç paraya döner; para aylık abonelikle PCS'e (son adım).",
      kartlar: function () { return [OZEL.moneyin]; },
      K: ["8 Eki 04:52: \"kurulmuş sistem ve sonuç hizmeti veriyoruz onlar da bize para verecek\"", "5 Eki: \"Recla gerçekte Stratejik Nişan alıyor.\""], U: ["SM TIdZTx9l · AA KSM5bWrT · jwarKBxg \"Leads first\""], E: ["—"],
      bugun: "Ödeyen dış iş ortağı 0; plan S1 13 Kas 1.000 $.", acik: "Ölçülebilir hedef Essence 1-NIYET'e Lockrule ile girer." },
    { n: 36, ad: "PCS Yazılım · aylık abonelik", tur: "paranın döndüğü kurum", renk: "#ffc53d", durum: "VAR", ozet: "En dışta PCS Yazılım: Recla'nın sahibi; iş ortağının aylık aboneliği MONEY IN'den buraya döner. Evren tamam.",
      kartlar: function () { return [OZEL.pcs]; },
      K: ["5 Eki: \"Recla.app/app, Pcs Yazılım Organizasyon Limited Şirketi için B2B MONEY IN yapmaya yarar.\"", "8 Eki: \"hizmet olarak kurulmuş sistem ve sonuç hizmeti veriyoruz onlar da bize para verecek\"", "28 Eyl: PCS Yazılım = şirket (Zaim Teknopark); Recla = PCS ürünü"], U: ["SM: aylık abonelik, 7/24 30 gün"], E: ["Kutunun yeri"],
      bugun: "Kurum VAR (Zaim Teknopark); ödeyen dış iş ortağı 0.", acik: "Ödeme yolu (K94·2) açık." }
  ];
  // mevcut kart setinde olmayan birimler için kartlar (aynı biçim; sanat mevcut çizimlerden)
  var OZEL = {
    bilinc: { sanat: "depo", renk: "#9cc4ff", tur: "İşletim sisteminin defteri", ad: "Bilinç · devir · hareket defteri", stat: "11 GB", statAd: "plan · devir · orkestra", ne: "Orkestra defterleri, plan ve devir dosyaları; oturum değişince hafıza buradan. Çekirdek değil, işletim sisteminin defteri.", nerede: "Bilinc/orkestra · plan-anlik · devir; hareket defteri ~/.recla/hareket-defter.sqlite → recla.app/robots", yapar: ["Her hareketi kaydeder (log everything)", "Şef devrini taşır"], yapamaz: ["Reader Core'a yazamaz", "Kural koyamaz"], iz: ["Loops", "kare 7567", "Log everything · every action auditable"], bugun: ["VAR", "241 bin çağrı kayıtlı; Bilinç 11 GB, 1.494 plan kalemi."], nihai: "Çekirdeğin dışında, işletim sisteminin defteri olarak kalır." },
    masters: { sanat: "modul", renk: "#9aa3b2", tur: "Hammadde · 491 kaynak", ad: "Masters", stat: "491", statAd: "numaralı kaynak", ne: "Başında sıra numarası olan güncel kaynak klasörleri: konuşma metni ve ekran kareleri. Kaynak İzi Modüllerinin hammaddesi.", nerede: "Max · Masters/ (okunur, yazılmaz)", yapar: ["Modül üretiminde Reader tarafından okunur"], yapamaz: ["Reader Core'un içine girmez", "Yazılmaz"], iz: ["AI Agent Skills", "00-ALTYAZI :91", "beceri = kaynak kapsamı"], bugun: ["VAR", "491 klasör (AA 308 · SM 183); modüle dönüşen 0."], nihai: "Her kaynak bir Kaynak İzi Modülüne dönüşür; ham metin ve kare modülün içinde, yalnız merkezde." },
    fabrika: { sanat: "akis", renk: "#34c759", tur: "Uygulamalar · SM + AA", ad: "Fabrika programları · 521 kalem", stat: "521", statAd: "robot · tool · skill · engine · loop", ne: "Strategic Marketing (nişan) ve AI Automation (makine) derslerinden çıkan 521 kalem; probotlar çalıştırır, kuralı Reader Core'dan alır. Her döngü: tetik → işlem → sınır → sına → incele → geçti / onar / insana ver.", nerede: "Bilinc/motor-ders/fabrika · /sahne/fabrika", yapar: ["İş ortağına kurulu sistem ve sonuç üretir"], yapamaz: ["Kendi yorumuyla karar vermez", "Reader Core'a yazamaz"], iz: ["Loops", "slayt 5/18 · :1567-:1660", "tetik · işlem · sınır · başarı · tur"], bugun: ["YARIM", "VAR 170 · YARIM 163 · YOK 188; m1 taslak, elle ilk koşu 19 Eki."], nihai: "Her kalem döngü kartıyla, probotlarda, Reader Core'un hükmüyle çalışır." },
    kodDeposu: { sanat: "depo", renk: "#5c9eff", tur: "Recla kodu · tek kod", ad: "Recla kod deposu", stat: "#178", statAd: "son birleşme 14 Eki", ne: "uzayzihin/Recla: recla.app, /app ve probot kodu. Tek kod herkeste aynı; iş ortağına kopyala-yapıştır gider.", nerede: "GitHub · Vercel (canlı)", yapar: ["PR ile değişir; main'e yalnız \"birleştir #N\""], yapamaz: ["Reader Core'u içermez", "İş ortağının anahtarını taşımaz"], iz: ["AI Automation", "01M0YYWE:272", "tek kod, kurulu sistem"], bugun: ["VAR", "Açık PR 4 (#180 #181 #182 #183)."], nihai: "Tek kod; satın alınmayan parça kurulu ama kapalı." },
    talimat: { sanat: "isleyis", renk: "#ffd180", tur: "Talimat · ilk sayfa", ad: "00-OKU.md", stat: "1", statAd: "her oturumda", ne: "Her oturumun ilk okuduğu talimat: okuma sırası, beş dosyanın yeri, \"mühürsüz satır taslaktır\" uyarısı. Uzmanın CLAUDE.md/agents.md dediği şey.", nerede: "READER-CORE/00-OKU.md", yapar: ["Oturumu çekirdeğe bağlar"], yapamaz: ["Kural koyamaz (kural Essence ve modüllerde)"], iz: ["AI Agent Skills", "00-ALTYAZI :85 :88 :100", "instructions you give to that agent"], bugun: ["YOK", "Dosya yok."], nihai: "Her oturum bununla açılır; mühürsüz hiçbir şeyi kural saymaz." },
    yerelModel: { sanat: "okur", renk: "#9cc4ff", tur: "Yapay zekâ · yerel", ad: "Yerel model", stat: "0", statAd: "kurulu", ne: "Max'te çalışan açık model; Reader Core'u okur, metin dışarı çıkmaz. İlk üretim pahalı modelle, sonraki okuma yerelde.", nerede: "Max", yapar: ["Karar Sistemi'ne okuma yapar"], yapamaz: ["Reader Core'a yazamaz"], iz: ["Loops For Agentic Systems", "00-ALTYAZI :3928 :3937", "yerel model, metin dışarı çıkmaz"], bugun: ["YOK", "ollama / llama-server yok."], nihai: "Max'te 7/24; metin Max'ten çıkmaz." },
    sirKasasi: { sanat: "depo", renk: "#ffc53d", tur: "Sır · adıyla", ad: "Sır kasası", stat: "24", statAd: "sır", ne: "Anahtarlar adıyla çağrılır, değeri hiçbir yerde yazılmaz; iş ortağının anahtarı kendi kasasında kalır.", nerede: "Max (kasa.sh); iş ortağında kendi kasası", yapar: ["Anahtarı programa adıyla verir"], yapamaz: ["Değeri göstermez, dosyaya yazmaz"], iz: ["AI Agent Skills", "00-ALTYAZI :4123 :4129", "secrets by name, never in files"], bugun: ["YARIM", "24 sır Mac'te; FileVault kapalı."], nihai: "Disk şifreli; anahtar The Run Keyboard'da." },
    hareketDefteri: { sanat: "akis", renk: "#9ee0b0", tur: "Kayıt · her hareket", ad: "Hareket defteri", stat: "241 bin", statAd: "çağrı", ne: "Her hareket tek satır: kim, ne zaman, hangi satır. recla.app/robots'a ve Supabase'e gider.", nerede: "~/.recla/hareket-defter.sqlite → recla.app/robots", yapar: ["Her okumayı ve hükmü kaydeder"], yapamaz: ["Kural koyamaz"], iz: ["Loops", "kare 7567", "Log everything - every action auditable"], bugun: ["VAR", "241 bin çağrı; sayaç canlı."], nihai: "Her probot döngüsü ve her Karar Sistemi okuması defterde." },
    durdurma: { sanat: "kanca", renk: "#ff453a", tur: "Düğme · yalnız The Reader", ad: "Durdurma düğmesi", stat: "1", statAd: "basış = her şey durur", ne: "The Reader basar: bütün probotlar ve koşular anında durur; kayıt düşer; yalnız The Reader yeniden açar. İki doğrulamalı.", nerede: "The Run Keyboard'un yanında", yapar: ["Her şeyi anında durdurur"], yapamaz: ["Reader Core'u değiştiremez"], iz: ["Loops For Agentic Systems", "00-ALTYAZI :2746-:2752 :3364", "kill switch, two-factor admin"], bugun: ["YARIM", "BASSIZ-DUR yalnız ücretli başsız koşuları durdurur."], nihai: "Bütün probotlara bağlı tek düğme." },
    disDenetci: { sanat: "okur", renk: "#f2f4f8", tur: "Denetçi · ayrı bağlam", ad: "Dış denetçi", stat: "109", statAd: "koşu", ne: "Ayrı bağlamdan bakar: aday satır ya da hüküm geçerli mi, güvenli mi, istenmeyeni yapıyor mu. Yalnız rapor eder; yazmaz, birleştirmez.", nerede: "Ayrı oturum / probot (Bağımsız Denetçi)", yapar: ["Geçti / kaldı der", "Kaynak izini doğrular"], yapamaz: ["Yazamaz, birleştiremez"], iz: ["AI Graph Engineering", "00-ALTYAZI :2506 :2530", "a checker never shares the maker's instructions"], bugun: ["VAR", "Bağımsız Denetçi probotu 109 koşu; soğuk okur."], nihai: "Her Lockrule adayına ve her hükme ayrı bağlamdan bakar." },
    liderProbot: { sanat: "probot", renk: "#34c759", tur: "Probot · lider", ad: "Lider probot · Recla", stat: "1", statAd: "iş ortağı başına", ne: "İş ortağının Recla'sı: işi başlatır, Max'teki Karar Sistemi'ne \"nasıl davranayım\" diye sorar, hükmü uygular; kendi yorumuyla karar vermez.", nerede: "İş ortağının bulut sunucusunda", yapar: ["Fabrika programlarını çalıştırır", "Sonucu telefona götürür"], yapamaz: ["Reader Core'u göremez", "Düşünmez"], iz: ["Loops For Agentic Systems", "00-ALTYAZI :1039-:1183", "pre organized agents"], bugun: ["YOK", "İş ortağı kopyası yok."], nihai: "Her iş ortağına bir lider probot." },
    hukumPaketi: { sanat: "kiks", renk: "#34c759", tur: "Hüküm · imzalı", ad: "Hüküm paketi", stat: "A / C", statAd: "Lockrule'suz", ne: "Sunucudan Max'e giden soru ve dönen hüküm. A: canlı sorar, tek kapı, kimlikli. C: önceden imzalı salt okunur paket, merkez kapalıyken de çalışır. Modül, metin, kare gitmez.", nerede: "Sunucu ↔ Max arası", yapar: ["Yalnız hüküm taşır"], yapamaz: ["Reader Core'u taşımaz"], iz: ["AI Agent Skills", "00-ALTYAZI :154", "isolate the tenant"], bugun: ["YOK", "Tasarım var, karar yok."], nihai: "A ya da C, The Reader'ın Lockrule'uyla." },
    focusYolu: { sanat: "akis", renk: "#ffc53d", tur: "Kurulu sistem · FOCUS", ad: "FOCUS yolu · 88 kalem", stat: "88", statAd: "21 zorunlu + 67 destek", ne: "Yapay zekâda önerilmek için kurulu sistem: WEO · SEO · AEO · GEO. Fabrikadan çıkan ilk kurulu sistem adayı; iş ortağı /app'ten kendi sitesi için çalıştırır.", nerede: "Fabrika bloğu (altın 88) → recla-geo → Supabase → /app", yapar: ["Siteyi ölçer, cevap sayfaları üretir", "Sonucu /app'te gösterir"], yapamaz: ["Reader Core'a yazamaz"], iz: ["AI Automation", "FOCUS-21-SPEC", "21 zorunlu kalem"], bugun: ["YARIM", "recla-geo köprüsü yerelde yeşil; canlıda koşucu iş almıyor."], nihai: "İş ortağı /app'ten siteyi bağlar, sonuç telefona gelir." },
    moneyinYolu: { sanat: "akis", renk: "#ffc53d", tur: "Zincir · m1 → m8", ad: "MONEY IN yolu", stat: "m1", statAd: "bugünkü evre", ne: "Recla'nın iç üretim sırası: aday bulma (m1) · prototip + teklif + /app (m2) · outreach (m3) · ödev (m4) · görüşme (m5) · ödeme ve ilk ödeyen (m6) · sunucu + teslim (m7) · upsell + döngü (m8). Evre atlanmaz.", nerede: "Panelden MONEY IN'e giden sekiz halka", yapar: ["Her evre ölçülebilir bitti ile kapanır"], yapamaz: ["Evre atlanmaz"], iz: ["AI Automation", "jwarKBxg", "Leads first, prototype second, sales third"], bugun: ["YARIM", "m1 elle ilk koşu 19 Eki; m2-m8 başlamadı; ödeyen 0."], nihai: "Her iş ortağı için aynı sekiz evre, /app'ten." },
    pcs: { sanat: "depo", renk: "#ffc53d", tur: "Kurum · Zaim Teknopark", ad: "PCS Yazılım", stat: "0", statAd: "ödeyen dış iş ortağı", ne: "Recla'nın sahibi şirket. İş ortağının aylık aboneliği MONEY IN'den buraya döner; Recla, PCS için B2B MONEY IN yapar.", nerede: "Zaim Teknopark İstanbul", yapar: ["Faturayı keser, aboneliği alır"], yapamaz: ["Reader Core'a dokunmaz"], iz: ["Strategic Marketing", "gelir modeli: kurulum satışı + abonelik", "Recla.app/app, PCS için B2B MONEY IN"], bugun: ["VAR", "Kurum var; ödeyen dış iş ortağı 0; plan S1 13 Kas 1.000 $."], nihai: "Aylık abonelik + kurulum peşin + performans." },
    supabase: { sanat: "kopya", renk: "#9ee0b0", tur: "Veri · bulut", ad: "Supabase", stat: "RLS", statAd: "satır yetkisi", ne: "recla.app verisi, hareket defterinin bulut kopyası, claude-proxy. İş ortağının verisi satır yetkisiyle ayrılır.", nerede: "Bulut; panelin altında.", yapar: ["Hareketi ve iş ortağı verisini tutar"], yapamaz: ["Reader Core'u taşımaz"], iz: ["AI Automation", "koruma beş kapı", "satır yetkisi (RLS) · sır yalnız sunucuda"], bugun: ["VAR", "recla-geo köprüsü yerelde yeşil; canlıda koşucu iş almıyor."], nihai: "İş ortağı başına yalıtılmış veri; Reader Core dışında." },
    moneyin: { sanat: "authenticity", renk: "#ffc53d", tur: "Sonuç ve para", ad: "MONEY IN · aylık abonelik", stat: "0", statAd: "ödeyen dış iş ortağı", ne: "Sattığımız şey kurulu sistem + sonuç; aylık abonelik; iş ortağı para verir. Para = dikkat · aday · randevu · gerçek para.", nerede: "İş ortağının işinde ve hesabında; ölçüm /app ve hareket defterinde.", yapar: ["Sonucu paraya çevirir", "Aylık döner"], yapamaz: ["Reader Core'a dokunmaz"], iz: ["Strategic Marketing", "TIdZTx9l", "paranın akışını anla, konumlan, kontrol et"], bugun: ["YOK", "Ödeyen 0; plan S1 13 Kas 2026 1.000 $."], nihai: "Authenticity is True Power · MONEY IN." }
  };

  /* ---------- kart (cekirdek.js kartAc ile aynı; sonuna K/U/E/açık ekleri) ---------- */
  function liste(ul, arr) { ul.textContent = ""; (arr || []).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); ul.hidden = !(arr && arr.length); }
  function kartAc(b, ekB) {
    var k = $("#ck-kart"); k.hidden = false; k.style.setProperty("--renk", b.renk || "#ffc53d");
    $("#ck-pk-sanat").innerHTML = SANAT[b.sanat] || "";
    $("#ck-pk-ad").textContent = b.ad; $("#ck-pk-tur").textContent = b.tur || "";
    $("#ck-pk-stat").textContent = b.stat || ""; $("#ck-pk-stat-ad").textContent = b.statAd || "";
    $("#ck-pk-ne").textContent = b.ne || ""; $("#ck-pk-nerede").textContent = b.nerede ? "Nerede: " + b.nerede : "";
    liste($("#ck-pk-yapar"), b.yapar); liste($("#ck-pk-yapamaz"), b.yapamaz);
    var iz = $("#ck-pk-iz");
    if (b.iz) { iz.hidden = false; iz.textContent = ""; var b1 = document.createElement("b"); b1.textContent = "Kaynak İzi · " + [b.iz[0], b.iz[1]].filter(Boolean).join(" · "); iz.appendChild(b1); iz.appendChild(document.createElement("br")); var sp = document.createElement("span"); sp.textContent = "“" + b.iz[2] + "”"; iz.appendChild(sp); }
    else iz.hidden = true;
    var du = $("#ck-pk-durum"); du.setAttribute("data-d", b.bugun ? b.bugun[0] : ""); du.textContent = b.bugun ? b.bugun[0] : ""; $("#ck-pk-bugun").textContent = b.bugun ? b.bugun[1] : "";
    $("#ck-pk-nihai").textContent = b.nihai ? "Nihai form: " + b.nihai : "";
    var ekEl = $("#ck-pk-ek"); ekEl.textContent = "";
    if (ekB) {
      function bolum(baslik, sinif, arr) { if (!arr || !arr.length) return; var h = document.createElement("h4"); h.textContent = baslik; if (sinif) h.className = sinif; ekEl.appendChild(h); var ul = document.createElement("ul"); arr.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); ekEl.appendChild(ul); }
      bolum("K · senin sözün", "K", ekB.K); bolum("U · uzman", "U", ekB.U); bolum("E · bizim ekimiz", "", ekB.E);
      var h2 = document.createElement("h4"); h2.textContent = "Bugün · " + ekB.durum; ekEl.appendChild(h2); var p1 = document.createElement("p"); p1.textContent = ekB.bugun; ekEl.appendChild(p1);
      var h3 = document.createElement("h4"); h3.textContent = "Lockrule'suz açık nokta"; ekEl.appendChild(h3); var p2 = document.createElement("p"); p2.className = "acik"; p2.textContent = ekB.acik; ekEl.appendChild(p2);
    }
    var bg = $("#ck-pk-bag"); bg.textContent = "";
    (b.bag || []).forEach(function (t) { var hedefK = KK.ADLA && KK.ADLA[t]; var sp2 = document.createElement(hedefK ? "button" : "span"); sp2.textContent = t; if (hedefK) { sp2.type = "button"; sp2.addEventListener("click", function () { kartAc(hedefK, null); }); } bg.appendChild(sp2); });
    k.scrollTop = 0;
  }
  function kartKapat() { $("#ck-kart").hidden = true; }
  $("#ck-kart-kapat").addEventListener("click", kartKapat);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });

  /* ---------- sayfa iskeleti: 12 bölüm ---------- */
  var liste12 = $("#ad-liste"), IMG = {};
  BIRIM.forEach(function (bi) {
    var sec = document.createElement("section"); sec.className = "ad"; sec.id = "adim-" + bi.n;
    var h2 = document.createElement("h2"); var sp = document.createElement("span"); sp.textContent = "Adım " + bi.n + " / " + BIRIM.length; h2.appendChild(sp); h2.appendChild(document.createTextNode(bi.ad)); sec.appendChild(h2);
    var oz = document.createElement("p"); oz.className = "ozet"; oz.textContent = bi.ozet; sec.appendChild(oz);
    var satir = document.createElement("div"); satir.className = "ad-satir";
    var fig = document.createElement("figure"); fig.className = "ad-resim"; var img = document.createElement("img"); img.alt = "Adım " + bi.n + ": " + bi.ad; img.decoding = "async"; fig.appendChild(img);
    var bek = document.createElement("div"); bek.className = "bekle"; bek.textContent = "çiziliyor…"; fig.appendChild(bek);
    var cap = document.createElement("figcaption"); cap.textContent = "görünüm sabit · dokunulmaz · birim " + bi.n + " / " + BIRIM.length + " · Lockrule 0"; fig.appendChild(cap);
    satir.appendChild(fig); IMG[bi.n] = { img: img, bek: bek };
    var kl = document.createElement("div"); kl.className = "ad-kartlar";
    for (var m = bi.n; m >= 1; m--) {
      (function (u, yeni) {
        var k = u.kartlar();
        var bt = document.createElement("button"); bt.type = "button"; bt.className = "ad-birim" + (yeni ? " yeni" : ""); bt.style.setProperty("--renk", u.renk);
        bt.innerHTML = '<span class="no">' + u.n + '</span><span class="ad"><b></b><small></small></span>' + (yeni ? '<span class="yn">yeni</span>' : '') + '<span class="d ' + u.durum + '">' + u.durum + '</span>';
        bt.querySelector("b").textContent = u.ad; bt.querySelector("small").textContent = u.tur;
        bt.addEventListener("click", function () { kartAc(k[0], u); });
        kl.appendChild(bt);
        if (k.length > 1) { var alt = document.createElement("div"); alt.className = "ad-alt-kartlar"; k.slice(1).forEach(function (kk) { var b2 = document.createElement("button"); b2.type = "button"; b2.textContent = kk.ad; b2.addEventListener("click", function () { kartAc(kk, null); }); alt.appendChild(b2); }); kl.appendChild(alt); }
      })(BIRIM[m - 1], m === bi.n);
    }
    satir.appendChild(kl); sec.appendChild(satir); liste12.appendChild(sec);
  });

  /* ---------- veri → sahne → 12 kare ---------- */
  Promise.all([
    B.al("/robots/hareket.json").catch(function () { return null; }),
    B.al("/robots/anlik.json").catch(function () { return null; }),
    B.al(B.KOK + "kadro.json").catch(function () { return null; }),
    B.al(B.KOK + "odul.json").catch(function () { return null; })
  ]).then(function (v) {
    var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
    if (!veri.hareket) { durum("hata", "hareket verisi okunamadı; sahne çizilemedi"); return; }
    var S = B.sahneKur(veri);
    var g7 = (veri.hareket.sinif && veri.hareket.sinif.g7) || {}, toplam = 0; for (var h in g7) toplam += g7[h];
    KART.reader.stat = B.sayi(toplam); KART.reader.bugun = ["VAR", "Beyin canlı; son 7 günde " + B.sayi(toplam) + " hareket, " + S.dugumler.length + " probot düğümü."];
    geometriKur();
    // çekirdek noktaları (sahne.js lob 19-24) birimlere GEOMETRİYLE dağılır: sahne.js aynı lob numarasında birden çok parça tutar
    // (19: küre + mühür sarmalı · 23: işleyiş halkasının 9 düğümü + yanık modül + okuyucu halkası). Her adımda tek parça için ayrılır.
    var CEK0 = S.CEKIRDEK.p;
    for (var i = 0; i < S.CL.length; i++) {
      var L = S.CL[i], px = S.C[i * 3] - CEK0[0], py = S.C[i * 3 + 1] - CEK0[1], pz = S.C[i * 3 + 2] - CEK0[2], rr = Math.hypot(px, py, pz), u = 0;
      if (L === 20) u = 1;                                                            // Essence kristalleri
      else if (L === 19) u = rr < 0.03 ? 2 : 7;                                       // altın küre · Mühür sarmalı
      else if (L === 24) u = 4;                                                       // işleyiş halkası
      else if (L === 23) u = (Math.abs(rr - 0.041) < 0.004 && Math.abs(py) < 0.002) ? 4 : (Math.abs(rr - 0.063) < 0.004 ? 5 : 6);   // 9 düğüm · yanık modül · okuyucu halkası
      else if (L === 21) u = 5;                                                       // modül kabuğu
      else if (L === 22) u = 8;                                                       // Kanca telleri
      if (u) ek(u, S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2], L);
    }
    // lob renkleri (cekirdek.js ile aynı)
    var lob = new Float32Array(B.LOB_SAYISI * 4);
    S.loblar.forEach(function (l) { var ix = B.sinifNo(l.h), c = B.RENK[l.h]; lob[ix * 4] = c[0]; lob[ix * 4 + 1] = c[1]; lob[ix * 4 + 2] = c[2]; lob[ix * 4 + 3] = 0.18; });
    Object.keys(LOB_EK).forEach(function (k) { var c = LOB_EK[k], o = k * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var CEK = S.CEKIRDEK.p, BEYIN_UC = [[0, 0.65, 0], [0, -0.6, 0], [0.7, 0, 0], [-0.7, 0, 0], [0, 0, 0.6], [0, 0, -0.6]];
    var W = 1400, H = 1050, tuval = document.createElement("canvas"); tuval.width = W; tuval.height = H;
    var isikDizi = new Float32Array(4096 * 8);
    function sahneN(n) {
      var C = [], CL = [], H2 = [], IS = [], ornek = [], beyin = n >= 22;
      for (var u = 1; u <= n; u++) { var b = U[u]; if (!b) continue; for (var a = 0; a < b.EK.length; a++) C.push(b.EK[a]); for (var l2 = 0; l2 < b.EKL.length; l2++) CL.push(b.EKL[l2]); for (var q = 0; q < b.H2.length; q++) H2.push(b.H2[q]); b.isik.forEach(function (x) { IS.push(x); }); }
      for (var p = 0; p < C.length; p += 3 * 9) ornek.push([C[p], C[p + 1], C[p + 2]]);
      for (var s = 0; s < H2.length; s += 16) { ornek.push([H2[s], H2[s + 1], H2[s + 2]]); ornek.push([H2[s + 8], H2[s + 9], H2[s + 10]]); }
      IS.forEach(function (x) { ornek.push([x[0], x[1], x[2]]); });
      if (beyin) { BEYIN_UC.forEach(function (p2) { ornek.push(p2); }); S.dugumler.forEach(function (d) { IS.push([d.p[0], d.p[1], d.p[2], d.lider ? 26 : 16, d.lider ? 0.9 : B.YESIL[0], d.lider ? 0.95 : B.YESIL[1], d.lider ? 1 : B.YESIL[2], 0.35]); }); }
      return { S: { N: beyin ? S.N : 0, P: beyin ? S.P : new Float32Array(0), Lob: beyin ? S.Lob : new Float32Array(0), R: beyin ? S.R : new Float32Array(0), hatlar: beyin ? S.hatlar : [], C: new Float32Array(C), CL: new Float32Array(CL), H2: new Float32Array(H2), CEKIRDEK: S.CEKIRDEK, dugumler: S.dugumler, loblar: S.loblar }, IS: IS, ornek: ornek };
    }
    function sigdir(ornek) {   // merkez her zaman çekirdek (goruntu-merkezi-cekirdek); Fable'ın açısı; bütün örnek noktalar sığana kadar geri çekil
      var asp = W / H, fov = 0.7, PR = B.perspektif(fov, asp, 0.003, 300), yaw = 0.9, pitch = 0.3;
      var f = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], D = 0.2, M = null;   // en yakın 0.2: Essence tek başına da çekirdek ölçeğinde görünür
      for (; D < 200; D *= 1.025) {
        var g = [CEK[0] - f[0] * D, CEK[1] - f[1] * D, CEK[2] - f[2] * D]; M = B.carp(PR, B.bak(g, CEK, [0, 1, 0])); var sigdi = true;
        for (var i = 0; i < ornek.length && sigdi; i++) { var c = B.yansit(M, ornek[i]); if (c[3] <= 0 || Math.abs(c[0] / c[3]) > 0.9 || Math.abs(c[1] / c[3]) > 0.86) sigdi = false; }
        if (sigdi) break;
      }
      return { M: new Float32Array(M), D: D };
    }
    var n = 1;
    function kareCiz() {
      if (n > BIRIM.length) { durum("hazir", BIRIM.length + " adım çizildi · WebGL2 · Lockrule 0"); return; }
      durum("yukleniyor", "adım " + n + " / " + BIRIM.length + " çiziliyor");
      try {
        var sn = sahneN(n), C = B.gl2Cizici(tuval, sn.S);
        if (!C) { durum("hata", "WebGL2 yok"); return; }
        var kam = sigdir(sn.ornek), nI = 0;
        sn.IS.forEach(function (x) { if (nI >= 4096) return; var o = nI * 8; for (var j = 0; j < 8; j++) isikDizi[o + j] = x[j]; nI++; });
        var uzakEtkin = Math.max(kam.D, 0.9);   // nokta büyüklüğü uzaklıkla ölçeklenir; yakın adımlarda noktalar şişmesin
        C.ciz(kam.M, new Float32Array([Math.min(W, H) / 400 * 1.1, 1, uzakEtkin, 0]), lob, isikDizi, nI, 0.12);
        IMG[n].img.src = tuval.toDataURL("image/jpeg", 0.92); IMG[n].bek.remove();
        if (window.__adimlar) window.__adimlar.push({ n: n, D: kam.D, nokta: C.nokta, isik: nI, cizgi: sn.S.H2.length / 16 });
      } catch (e) { console.error("adimlar", n, e); durum("hata", "adım " + n + " çizilemedi: " + e.message); IMG[n].bek.textContent = "çizilemedi"; }
      n++; requestAnimationFrame(kareCiz);
    }
    window.__adimlar = [];
    requestAnimationFrame(kareCiz);
  });
})();

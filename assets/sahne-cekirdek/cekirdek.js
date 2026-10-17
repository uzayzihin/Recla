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

  /* ---------- metinler ---------- */
  var T = TR ? {
    yukleniyor: "yükleniyor", okunamadi: "veri okunamadı", canli: "akış canlı", durdu: "akış durdu",
    hareket: "hareket · son 7 gün", probot: "probot", cizici: "çizici "
  } : {
    yukleniyor: "loading", okunamadi: "data unavailable", canli: "stream live", durdu: "stream stopped",
    hareket: "moves · last 7 days", probot: "probots", cizici: "renderer "
  };
  var KK = window.ReclaCekirdekKart, KART = KK.KART, SANAT = KK.SANAT;

  /* ---------- yükle ---------- */
  function durum(hal, metin) { var d = $("#ck-durum"); d.setAttribute("data-hal", hal); $("#ck-durum-y").textContent = metin; }
  durum("yukleniyor", T.yukleniyor);
  Promise.all([
    B.al("/robots/hareket.json").catch(function () { return null; }),
    B.al("/robots/anlik.json").catch(function () { return null; }),
    B.al(B.KOK + "kadro.json").catch(function () { return null; }),
    B.al(B.KOK + "odul.json").catch(function () { return null; })
  ]).then(function (v) {
    var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
    if (!veri.hareket) { durum("okunamadi", T.okunamadi); $("#ck-yok").hidden = false; return; }
    var S = B.sahneKur(veri);
    // dış dünya noktalarını çekirdek noktalarının arkasına ekle (aynı tampon, aynı shader)
    var C2 = new Float32Array(S.C.length + EK.length), L2 = new Float32Array(S.CL.length + EKL.length);
    C2.set(S.C); C2.set(EK, S.C.length); L2.set(S.CL); L2.set(EKL, S.CL.length); S.C = C2; S.CL = L2;
    S.H2 = new Float32Array(H2);
    window.__sahneCekirdek = { S: S, veri: veri, olcum: { kare: 0 } };
    var sy = veri.hareket.son_yazim, canli = sy && (Date.now() - Date.parse(sy)) / 60000 <= 20;
    durum(canli ? "canli" : "durdu", (canli ? T.canli : T.durdu) + (sy ? " · " + B.once(sy) : ""));
    var g7 = (veri.hareket.sinif && veri.hareket.sinif.g7) || {}, toplam = 0; for (var h in g7) toplam += g7[h];
    $("#ck-hareket").textContent = B.sayi(toplam) + " " + T.hareket + " · " + S.dugumler.length + " " + T.probot;
    KART.reader.stat = B.sayi(toplam); KART.reader.bugun = ["VAR", "Beyin canlı; son 7 günde " + B.sayi(toplam) + " hareket, " + S.dugumler.length + " probot düğümü."];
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
      oranK = W / Math.max(1, H) < 0.8 ? 1.56 : 1;   // dik ekranda kamera daha geride (beyin sahnesi uzakTaban 5.0 / 3.2 ile aynı oran)
      derinlikKur(derinlik); uyan();
    }
    // lob renkleri
    var lob = new Float32Array(B.LOB_SAYISI * 4);
    S.loblar.forEach(function (l) { var i = B.sinifNo(l.h), c = B.RENK[l.h]; lob[i * 4] = c[0]; lob[i * 4 + 1] = c[1]; lob[i * 4 + 2] = c[2]; lob[i * 4 + 3] = 0.18; });
    Object.keys(LOB_EK).forEach(function (k) { var c = LOB_EK[k], o = k * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var isik = new Float32Array(4096 * 8), M = null;
    // kamera: TEK görünüm. Derinlik = sayfanın kaydırma oranı: 0 çekirdeğin içi → 1 evrenin tamamı.
    // Kullanıcı 17 Eki: "tek format gorunum istiyorum" · "asagi kaydirdikca cekirdekten disari zoom genislicek" · "ozellikle boyle".
    // Duraklar arası uzaklık logaritmik geçer (her kaydırma aynı oranda açar); durak adları sabit resmin sözlüğünden.
    var CEK = S.CEKIRDEK.p;
    var DURAK = [
      { d: 0, hedef: CEK, uzak: 0.30, ad: "Reader Core · Çekirdek", ne: "Recla'nın kural kitabı, beynin tam ortasında. Yalnız The Reader yazar; herkes uyar." },
      { d: 1 / 3, hedef: [0, 0.02, 0], uzak: 2.8, ad: "Reader (Recla) · beyin", ne: "Claude oturumları ve probotlar. Sorar, uygular, yazamaz." },
      { d: 2 / 3, hedef: [0, -0.35, 0], uzak: 6.2, ad: "Kopya · MacBook Pro M4 Max", ne: "Max'in diskindeki aynı klasör. Çalışan yer." },
      { d: 1, hedef: [0.9, 0.7, 0], uzak: 12.5, ad: "Recla evreni", ne: "Altın: Lockrule yolu · yeşil: hüküm yolu · mavi: soru yolu · kırmızı: Kanca." }
    ];
    var LN = DURAK.map(function (du) { return Math.log(du.uzak); });
    var yaw = 0.9, pitch = 0.22, uzak = DURAK[0].uzak, hedef = CEK.slice(), hYaw = yaw, hPitch = pitch, hUzak = uzak, hHedef = CEK.slice();
    var giris = HAREKET_AZ ? 1 : 0, girisBas = performance.now();
    var derinlik = 0, oranK = 1, durakNo = -1;
    // yol: kaydırmanın verdiği hedef ve uzaklık · pay: kullanıcının iki parmakla yaklaşması (zk) ve taşıması (ofs)
    var yH = CEK.slice(), yU = DURAK[0].uzak, ofs = [0, 0, 0], zk = 1;
    var cubuk = $("#ck-derinlik"), iz = $("#ck-d-iz"), asagi = $("#ck-asagi"), durakAd = $("#ck-durak-ad"), durakNe = $("#ck-durak-ne"), tikler = [];
    function kaydirmaBoyu() { return Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }
    function derinligeGit(d, yumusak) { window.scrollTo({ top: Math.min(1, Math.max(0, d)) * kaydirmaBoyu(), behavior: yumusak && !HAREKET_AZ ? "smooth" : "auto" }); }
    function kameraKur(hemen) {
      hUzak = Math.min(40, Math.max(0.04, yU * zk)); for (var k = 0; k < 3; k++) hHedef[k] = yH[k] + ofs[k];
      if (hemen) { uzak = hUzak; hedef = hHedef.slice(); }
    }
    function derinlikKur(d, hemen) {
      d = Math.min(1, Math.max(0, d || 0));
      // kaydırdıkça kullanıcının yaklaşma/taşıma payı söner: kaydırma her zaman çekirdek–evren yoluna geri getirir
      var dd = Math.abs(d - derinlik); if (dd > 0) { var f = Math.exp(-dd * 6); ofs[0] *= f; ofs[1] *= f; ofs[2] *= f; zk = Math.pow(zk, f); }
      derinlik = d;
      var i = 0; while (i < DURAK.length - 2 && d > DURAK[i + 1].d) i++;
      var a = DURAK[i], b = DURAK[i + 1], t = (d - a.d) / (b.d - a.d);
      yU = Math.exp(LN[i] + (LN[i + 1] - LN[i]) * t) * oranK;
      for (var k = 0; k < 3; k++) yH[k] = a.hedef[k] + (b.hedef[k] - a.hedef[k]) * t;
      kameraKur(hemen);
      iz.style.top = (d * 100) + "%";
      var n = 0; DURAK.forEach(function (du, j) { if (Math.abs(du.d - d) < Math.abs(DURAK[n].d - d)) n = j; });
      if (n !== durakNo) { durakNo = n; durakAd.textContent = DURAK[n].ad; durakNe.textContent = DURAK[n].ne; tikler.forEach(function (bt, j) { bt.setAttribute("aria-current", j === n ? "true" : "false"); }); }
      asagi.style.opacity = d < 0.02 ? "1" : "0";
    }
    DURAK.forEach(function (du) {
      var bt = document.createElement("button"); bt.type = "button"; bt.style.top = (du.d * 100) + "%"; bt.title = du.ad; bt.setAttribute("aria-label", du.ad);
      bt.addEventListener("click", function () { ofs = [0, 0, 0]; zk = 1; derinligeGit(du.d, true); kameraKur(); uyan(); }); cubuk.appendChild(bt); tikler.push(bt);   // durak = yolun kendisi, pay sıfırlanır
    });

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
      if (b.iz) { iz.hidden = false; iz.textContent = ""; var b1 = document.createElement("b"); b1.textContent = "Kaynak İzi · " + b.iz[0] + " · " + b.iz[1]; iz.appendChild(b1); iz.appendChild(document.createElement("br")); var sp = document.createElement("span"); sp.textContent = "\u201c" + b.iz[2] + "\u201d"; iz.appendChild(sp); }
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
    var SEKILLER = [];   // sıra = öncelik: küçük halkalar → nesneler (telefon, sunucu, Depo; içlerinden geçen yol onları örtmesin) → yollar → büyük yüzeyler
    SEKILLER.push({ tip: "egri", band: 14, pts: halkaP(PARMAK, 0.07, 48, "xz"), b: KART.klavye });
    SEKILLER.push({ tip: "egri", band: 14, pts: halkaP(OKUR, 0.22, 90, "xy"), b: KART.okur });
    TELEFON.forEach(function (t) { SEKILLER.push({ tip: "kutu", k: kutuKose(t, 0.17, 0.34, 0.03), b: KART.telefon }); });
    ORTAK.forEach(function (p) { SEKILLER.push({ tip: "kutu", k: kutuKose(p, 0.55, 0.9, 0.45), b: KART.ortak }); });
    SEKILLER.push({ tip: "kutu", k: (function () { var K = []; for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; K.push([DEPO[0] + Math.cos(a) * 0.5, DEPO[1] + 0.14, DEPO[2] + Math.sin(a) * 0.5]); K.push([DEPO[0] + Math.cos(a) * 0.5, DEPO[1] - 0.14, DEPO[2] + Math.sin(a) * 0.5]); } return K; })(), b: KART.depo });
    SEKILLER.push({ tip: "egri", band: 10, pts: yolP([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0]], 60), b: KART.lockYolu });
    ORTAK.forEach(function (p) { SEKILLER.push({ tip: "egri", band: 10, pts: yolP([p, [0.09, 0.05, 0]], 90), b: KART.hukumYolu }); });
    SEKILLER.push({ tip: "kutu", k: kutuKose(KLAVYE, 1.9, 0.06, 0.72), b: KART.klavye });
    SEKILLER.push({ tip: "kutu", k: kutuKose(AIR, 1.7, 0.05, 1.2), b: KART.air });
    SEKILLER.push({ tip: "kutu", k: kutuKose([-2.6, -0.6, 1.0], 1.7, 1.15, 0.03), b: KART.air });
    SEKILLER.push({ tip: "beyin" });   // beynin kendisi (Reader kartı); kapak ve gövde beynin arkasında/altında
    SEKILLER.push({ tip: "kutu", k: kutuKose([0, -0.14, -1.12], 3.2, 2.0, 0.03), b: KART.ekran });
    SEKILLER.push({ tip: "kutu", k: kutuKose(MAX, 3.2, 0.08, 2.2), b: KART.kopya });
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
    //   tek parmak yukarı-aşağı = kaydır (çekirdekten dışarı / içeri, bırakınca süzülür) · tek parmak yana = döndür
    //   iki parmak = parmakların altındaki yere yaklaş / uzaklaş + sahneyi taşı · dokun = kart
    //   fare: sürükle = döndür · tekerlek = kaydır · ctrl+tekerlek (dokunmatik yüzey sıkıştırma) = imlecin altına yaklaş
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
      var yeni = Math.min(40, Math.max(0.04, uzak / kat)), o = yeni / uzak;
      for (var k = 0; k < 3; k++) ofs[k] = P[k] + (hedef[k] - P[k]) * o - yH[k];
      zk = yeni / yU; kameraKur(true); uyan();
    }
    function tasi(dx, dy) {   // iki parmakla sahneyi parmakların peşinden taşı
      var E = eksen(), mx = -dx / Math.max(1, W) * 2 * E.tw, my = dy / Math.max(1, H) * 2 * E.th;
      for (var k = 0; k < 3; k++) ofs[k] = hedef[k] + E.s[k] * mx + E.u[k] * my - yH[k];
      kameraKur(true); uyan();
    }
    var imler = {}, basX = 0, basY = 0, suruklendi = false, kip = null, hiz = 0, sonZ = 0, suzul = 0, ikiCapa = null;
    function suzulDur() { if (suzul) cancelAnimationFrame(suzul); suzul = 0; }
    function suzulBasla(v) {   // parmak bırakılınca kaydırma süzülür (px/ms; telefonun kendi kaydırmasına benzer yavaşlama)
      suzulDur(); var son = performance.now();
      (function adim(t) { var dt = Math.min(32, t - son); son = t; window.scrollBy(0, v * dt); v *= Math.exp(-dt / 325); if (Math.abs(v) > 0.02) suzul = requestAnimationFrame(adim); else suzul = 0; })(son);
    }
    tuval.addEventListener("pointerdown", function (e) {
      try { tuval.setPointerCapture(e.pointerId); } catch (_) { /* sahte ya da kaybolmuş işaretçi: yakalamasız sürer */ } imler[e.pointerId] = [e.clientX, e.clientY]; suzulDur();
      var ids = Object.keys(imler);
      if (ids.length === 1) { basX = e.clientX; basY = e.clientY; suruklendi = false; kip = null; hiz = 0; sonZ = e.timeStamp; }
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
        if (!suruklendi && Math.hypot(x - basX, y - basY) > 6) { suruklendi = true; kip = e.pointerType !== "mouse" && Math.abs(y - basY) > Math.abs(x - basX) ? "kaydir" : "dondur"; }
        if (kip === "kaydir") { window.scrollBy(0, -dy); var dt = Math.max(8, e.timeStamp - sonZ); hiz = Math.max(-3, Math.min(3, hiz * 0.6 + (-dy / dt) * 0.4)); sonZ = e.timeStamp; }   // süzülme hızı tavanı 3 px/ms (yol 4 ekran)
        else if (kip === "dondur") { hYaw -= dx * 0.006; hPitch = Math.max(-0.9, Math.min(1.1, hPitch + dy * 0.004)); }
      }
      p[0] = x; p[1] = y; giris = 1; uyan();
    });
    function birak(e) {
      if (!imler[e.pointerId]) return; var tek = Object.keys(imler).length === 1;
      if (tek && !suruklendi) sec(e.clientX, e.clientY);
      if (tek && kip === "kaydir" && e.timeStamp - sonZ < 80 && Math.abs(hiz) > 0.05) suzulBasla(hiz);
      delete imler[e.pointerId]; if (!Object.keys(imler).length) kip = null;
    }
    tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", function (e) { delete imler[e.pointerId]; if (!Object.keys(imler).length) kip = null; });
    tuval.addEventListener("dblclick", function (e) { yaklas(e.clientX, e.clientY, 2.2); });   // fare: çift tık = oraya yaklaş
    // tekerlek sayfayı kaydırır (derinlik); ctrl+tekerlek (dokunmatik yüzeyde sıkıştırma) imlecin altındaki yere yaklaştırır, sayfa büyümez
    tuval.addEventListener("wheel", function (e) { if (!e.ctrlKey) return; e.preventDefault(); yaklas(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01)); }, { passive: false });

    // akış parçacıkları: yollar
    var modulBas = 520 + 300 + 90; // sahne.js çekirdek nokta sırası: çekirdek 520 · Essence 300 · halka 90 · modül 491
    function modulNokta() { var i = modulBas + Math.floor(Math.random() * 491); return [S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2]]; }
    function robotNokta() { var d = S.dugumler[Math.floor(Math.random() * S.dugumler.length)]; return d ? d.p : CEK; }
    var GIRIS = [CEK[0] + 0.09, CEK[1], CEK[2]];
    var parcaciklar = [];
    function yolUz(pts) { var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return L; }
    function yolda(pts, L, t, out) { var h = t * L[L.length - 1]; for (var i = 1; i < pts.length; i++) if (L[i] >= h) { var k = (h - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); out[0] = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k; out[1] = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k; out[2] = pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * k; return out; } var s = pts[pts.length - 1]; out[0] = s[0]; out[1] = s[1]; out[2] = s[2]; return out; }
    function parcacik(pts, renk, boy, sure) { parcaciklar.push({ pts: pts, L: yolUz(pts), t: 0, sure: sure, renk: renk, boy: boy }); }
    var sayac = { lock: 0, hukum: 0, soru: 0, kanca: 0 };
    function akisUret(dt) {
      sayac.lock += dt; sayac.hukum += dt; sayac.soru += dt; sayac.kanca += dt;
      if (sayac.lock > 5) { sayac.lock = 0; parcacik([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0], CEK], [1, 0.77, 0.24], 14, 7); }
      if (sayac.hukum > 2.2) { sayac.hukum = 0; var o = Math.floor(Math.random() * 3), m = modulNokta(); parcacik([TELEFON[o], ORTAK[o], GIRIS, m, GIRIS, ORTAK[o], TELEFON[o]], [0.3, 0.9, 0.45], 11, 7); }
      if (sayac.soru > 3) { sayac.soru = 0; var rb = robotNokta(), m2 = modulNokta(); parcacik([rb, GIRIS, m2, GIRIS, rb], [0.5, 0.72, 1], 10, 4.5); }
      if (sayac.kanca > 4) { sayac.kanca = 0; var rb2 = robotNokta(), dx = rb2[0] - CEK[0], dy = rb2[1] - CEK[1], dz = rb2[2] - CEK[2], l = Math.hypot(dx, dy, dz) || 1, vur = [CEK[0] + dx / l * 0.082, CEK[1] + dy / l * 0.082, CEK[2] + dz / l * 0.082]; parcacik([rb2, vur, rb2], [1, 0.35, 0.3], 12, 3); }
    }

    // döngü
    var calisiyor = false, gorunur = true, sonT = performance.now(), olcum = window.__sahneCekirdek.olcum, p3 = [0, 0, 0];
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
      // akış: dış dünya görünmeye başlayınca (derinlik > 0.2)
      if (derinlik > 0.2 && !HAREKET_AZ) { akisUret(dt); is = true; }
      for (var q = parcaciklar.length - 1; q >= 0; q--) {
        var pc = parcaciklar[q]; pc.t += dt / pc.sure; if (pc.t >= 1) { parcaciklar.splice(q, 1); continue; }
        is = true; for (var s = 0; s < 6; s++) { var tt = pc.t - s * 0.012; if (tt < 0) break; yolda(pc.pts, pc.L, tt, p3); koy(p3[0], p3[1], p3[2], pc.boy * (1 - s / 7), pc.renk[0], pc.renk[1], pc.renk[2], s ? 0.5 * (1 - s / 6) : 1); }
      }
      // kamera
      var asp = W / Math.max(1, H), fov = asp < 0.8 ? 0.95 : 0.7;
      var goz = [hedef[0] + Math.sin(yaw) * Math.cos(pitch) * uzak, hedef[1] + Math.sin(pitch) * uzak, hedef[2] + Math.cos(yaw) * Math.cos(pitch) * uzak];
      M = B.carp(B.perspektif(fov, asp, 0.02, 80), B.bak(goz, hedef, [0, 1, 0]));
      // kamera beynin içindeyken (uzak < 1.4): çekirdeğin önündeki beyin noktaları söner, beyin noktaları küçük kalır; yakında bulanık leke olmaz
      var icte = 1 - Math.min(1, Math.max(0, (uzak - 0.7) / 0.7));
      lob[0] = uzak * 0.9 * icte; lob[1] = icte;
      var hatA = 0.12;
      C.ciz(new Float32Array(M), new Float32Array([Math.min(W, H) * dpr / 400 * (asp < 0.8 ? 1.9 : 1.1), giris, uzak, kartSecili ? 1 : 0]), lob, isik, nI, hatA);
      olcum.fps = Math.round(1 / Math.max(1e-3, dt)); olcum.derinlik = derinlik; olcum.uzak = uzak;
      if (is && gorunur) requestAnimationFrame(kare); else calisiyor = false;
    }
    document.addEventListener("visibilitychange", function () { gorunur = !document.hidden; if (gorunur) uyan(); });
    // açılış derinliği: ?d=0.35 · eski ?g= adresleri yakın durağa · yoksa çekirdeğin içi (yenileyince de baştan)
    var acilis = parseFloat(Q.get("d"));
    if (isNaN(acilis)) acilis = { ic: 0.05, dis: 0.54, akis: 0.76, evren: 1 }[Q.get("g")] || 0;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("scroll", function () { derinlikKur(window.scrollY / kaydirmaBoyu()); uyan(); }, { passive: true });
    window.addEventListener("resize", boyut); boyut();
    derinligeGit(acilis); derinlikKur(acilis, true);
    window.__sahneCekirdek.derinlik = function (d, hemen) { derinligeGit(d); derinlikKur(d, hemen); uyan(); };   // ölçüm: hemen = kamera beklemeden yerine
    window.__sahneCekirdek.yaklas = yaklas; window.__sahneCekirdek.tasi = tasi; window.__sahneCekirdek.kamera = function () { return { uzak: uzak, hedef: hedef.slice(), zk: zk, ofs: ofs.slice(), derinlik: derinlik }; };
  }
})();

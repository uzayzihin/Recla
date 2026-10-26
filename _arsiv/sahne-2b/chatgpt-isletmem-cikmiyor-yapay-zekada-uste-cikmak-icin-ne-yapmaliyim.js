/* ChatGPT'de işletmem çıkmıyor · feyz: Harry Beck, Londra metro şeması (1931 tasarım, 1933 baskı)
   https://tfl.gov.uk/corporate/about-tfl/culture-and-heritage/art-and-design/harry-becks-tube-map · https://en.wikipedia.org/wiki/Harry_Beck
   Veri (sayfanın kendi DOM'u): .adim adımları (5) ve her adımdaki Kaynak İzi kimlikleri; "0/11" ölçüm satırları (6 motor);
   "henüz ölçülmedi" cümlesi.
   Biçim (Beck dili: yalnız yatay, dikey, 45°): beş adım çevre hattında beş durak; son adım ("aynı yöntemle yeniden ölç") hattı ilk durağa
   kapatır. Her Kaynak İzi bir hat rengi: ardışık iki adımda geçen iz, o iki durak arasında paralel hat olarak akar; tek adımda geçen iz
   durakta kısa çıkıntı. Birden çok izli durak = aktarma halkası. İlk duraktan altı motor kolu çıkar; her kolda soru başına bir çentik,
   motor o soruda işletmeyi andıysa çentik yerine dolu durak (ölçümde 0: hiç dolu durak yok). "Yeniden ölç" sonucu henüz ölçülmediği için
   beşinci duraktan çıkan kol Beck'in "yapım aşamasında" kesikli çizgisiyle, ucu açık. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["chatgpt-isletmem-cikmiyor-yapay-zekada-uste-cikmak-icin-ne-yapmaliyim"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "beck");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.06, x1: o.W * 0.94, y0: o.H * 0.16, y1: o.H * 0.86 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 14, x1: o.W - 14, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, 1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }
  function metin(el) { var k = el.cloneNode(true); k.querySelectorAll("code.k, small.olcum-iz").forEach(function (x) { x.remove(); }); return k.textContent.replace(/\s+/g, " ").trim(); }

  /* --- veri --- */
  var adim = [].slice.call(main.querySelectorAll(".adim")).map(function (a) { var s = {}; [].slice.call(a.querySelectorAll("code.k[data-k]")).forEach(function (k) { s[k.getAttribute("data-k")] = 1; }); return Object.keys(s); });
  var motor = [], gor = {};
  [].slice.call(main.querySelectorAll("section.bolum:not(.sss)")).forEach(function (sec) { var r = /(Claude|ChatGPT|Perplexity|Gemini|yapay zekâ modu|özeti)\s+(\d+)\/(\d+)/g, x, m = metin(sec); while ((x = r.exec(m))) if (!gor[x[1]]) { gor[x[1]] = 1; motor.push({ an: +x[2], soru: +x[3] }); } });
  var olculmedi = /henüz ölçülmedi/.test(metin(main));
  if (adim.length < 2) { kap.setAttribute("data-veri", "yok"); return true; }
  /* iz → geçtiği adımlar; renk sırası: en çok adımda geçen önce */
  var iz = {}; adim.forEach(function (ks, i) { ks.forEach(function (k) { (iz[k] = iz[k] || []).push(i); }); });
  var izler = Object.keys(iz).sort(function (a, b) { return iz[b].length - iz[a].length || iz[a][0] - iz[b][0]; });
  var RENK = ["92,158,255", "52,199,89", "255,197,61", "224,122,87", "226,232,244"];
  kap.setAttribute("data-veri", adim.length + " durak · " + izler.length + " iz hattı · " + motor.length + " motor kolu (" + motor.map(function (m) { return m.an + "/" + m.soru; }).join(" ") + ")" + (olculmedi ? " · yeniden ölçüm kesikli" : ""));

  /* yuvarlak köşeli çevre hattı örneklemesi (u: 0..1, sol üst köşeden saat yönü) */
  function cevre(x0, y0, x1, y1, r) { var p = [], N = 1, k; /* N=1: Beck 45° pah */
    function yay(cx, cy, a0) { for (k = 0; k <= N; k++) { var a = a0 + k / N * Math.PI / 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } }
    yay(x0 + r, y0 + r, Math.PI); yay(x1 - r, y0 + r, -Math.PI / 2); yay(x1 - r, y1 - r, 0); yay(x0 + r, y1 - r, Math.PI / 2); p.push(p[0]);
    var L = [0]; for (k = 1; k < p.length; k++) L.push(L[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    return { p: p, L: L, T: L[L.length - 1] }; }
  function nokta(C, u) { var s = ((u % 1) + 1) % 1 * C.T, k = 1; while (k < C.L.length - 1 && C.L[k] < s) k++; var f = (s - C.L[k - 1]) / ((C.L[k] - C.L[k - 1]) || 1); return [C.p[k - 1][0] + (C.p[k][0] - C.p[k - 1][0]) * f, C.p[k - 1][1] + (C.p[k][1] - C.p[k - 1][1]) * f]; }
  function parca(C, u0, u1) { if (u1 < u0) u1 += 1; g.beginPath(); var a = nokta(C, u0); g.moveTo(a[0], a[1]); for (var u = u0; u <= u1; u += 0.004) { var q = nokta(C, u); g.lineTo(q[0], q[1]); } var b = nokta(C, u1); g.lineTo(b[0], b[1]); g.stroke(); }

  calistir(function (o, t) {
    var B = bant(o); if (!o.mobil) B.x0 = o.W * 0.14; var W = B.x1 - B.x0, H = B.y1 - B.y0, ARA = 12, kolY = Math.min(96, 18 + motor.length * ARA);
    var rx0 = B.x0 + W * 0.40, rx1 = B.x1 - 10, bos = H - kolY - 30, rh = Math.min(bos, (rx1 - rx0) * 1.15), ry0 = B.y0 + kolY + 10 + (bos - rh) / 2, ry1 = ry0 + rh, rr = Math.min(rx1 - rx0, rh) * 0.24;
    var n = adim.length, us = adim.map(function (_, i) { return 0.06 + i / n; });
    g.clearRect(0, 0, o.W, o.H); g.lineCap = "round"; g.lineJoin = "round";
    var C0 = cevre(rx0, ry0, rx1, ry1, rr), dur = us.map(function (u) { return nokta(C0, u); });
    /* iz hatları: ardışık iki durakta geçen iz paralel hat olur */
    var hatSira = 0;
    izler.forEach(function (k, ki) {
      var st = iz[k], renk = RENK[Math.min(ki, RENK.length - 1)], parcalar = [];
      for (var i = 0; i < n; i++) { var j = (i + 1) % n; if (st.indexOf(i) >= 0 && st.indexOf(j) >= 0 && (j > i || n > 2)) parcalar.push([i, j]); }
      if (!parcalar.length) return;
      var ic = hatSira++ * 6, C = cevre(rx0 + ic, ry0 + ic, rx1 - ic, ry1 - ic, Math.max(4, rr - ic));
      g.strokeStyle = "rgba(" + renk + ",.95)"; g.lineWidth = 4.5;
      parcalar.forEach(function (p) { var u0 = us[p[0]], u1 = us[p[1]]; if (u1 < u0) u1 += 1; var son = Math.min(u1, u0 + (u1 - u0) * Math.min(1, t * 1.25)); parca(C, u0, son); });
    });
    /* tek durakta geçen izler: durakta dışa kısa çıkıntı */
    izler.forEach(function (k, ki) {
      var st = iz[k], renk = RENK[Math.min(ki, RENK.length - 1)];
      st.forEach(function (i) { var yalniz = st.indexOf((i + 1) % n) < 0 && st.indexOf((i - 1 + n) % n) < 0; if (!yalniz) return;
        var p = dur[i], a = nokta(C0, us[i] + 0.002), b = nokta(C0, us[i] - 0.002), dx = a[0] - b[0], dy = a[1] - b[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L;
        var sira = 0; for (var q = 0; q < ki; q++) { var s2 = iz[izler[q]]; if (s2.indexOf(i) >= 0 && s2.indexOf((i + 1) % n) < 0 && s2.indexOf((i - 1 + n) % n) < 0) sira++; }
        var off = sira * 7, ox = -ny * off * 0, uz = 16 * Math.min(1, t * 1.6);
        g.strokeStyle = "rgba(" + renk + ",.95)"; g.lineWidth = 4.5; g.beginPath(); g.moveTo(p[0] + dx / L * off, p[1] + dy / L * off); g.lineTo(p[0] + dx / L * off + nx * uz + ox, p[1] + dy / L * off + ny * uz); g.stroke(); });
    });
    /* duraklar: çok izli = aktarma halkası, tek izli = çentik */
    dur.forEach(function (p, i) { var cok = adim[i].length > 1;
      if (cok) { g.fillStyle = "#04060c"; g.strokeStyle = "rgba(242,244,248,.95)"; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 6.5, 0, 7); g.fill(); g.stroke(); }
      else { g.fillStyle = "rgba(242,244,248,.95)"; g.beginPath(); g.arc(p[0], p[1], 2.4, 0, 7); g.fill(); } });
    /* motor kolları: ilk duraktan sola; 45° kırılma, soru başına çentik, anılan soru dolu durak */
    var s1 = dur[0], tk = Math.max(0, Math.min(1, (t - 0.35) / 0.65));
    motor.forEach(function (m, k) {
      var yy = s1[1] - 16 - k * ARA, kx = s1[0] - (s1[1] - yy), sx = B.x0 + 4, ex = kx - (kx - sx) * tk;
      g.strokeStyle = "rgba(226,232,244,.5)"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(s1[0], s1[1]); g.lineTo(kx, yy); g.lineTo(ex, yy); g.stroke();
      var ad = (kx - 10 - sx) / Math.max(1, m.soru - 1);
      for (var q = 0; q < m.soru; q++) { var x = kx - 10 - q * ad; if (x < ex) break;
        if (q < m.an) { g.fillStyle = "rgba(255,197,61,1)"; g.beginPath(); g.arc(x, yy, 3, 0, 7); g.fill(); }
        else { g.strokeStyle = "rgba(226,232,244,.6)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy - 5); g.stroke(); } }
    });
    /* yeniden ölçüm: henüz ölçülmedi → beşinci duraktan kesikli, ucu açık kol */
    if (olculmedi && t > 0.6) { var s5 = dur[n - 1], L5 = Math.min(W * 0.3, s5[0] - B.x0 - 8) * Math.min(1, (t - 0.6) / 0.4);
      g.setLineDash([5, 5]); g.strokeStyle = "rgba(" + RENK[0] + ",.8)"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(s5[0], s5[1]); g.lineTo(s5[0] - 24, s5[1] + 24); g.lineTo(s5[0] - 24 - L5, s5[1] + 24); g.stroke(); g.setLineDash([]); }
  });
  return true;
};

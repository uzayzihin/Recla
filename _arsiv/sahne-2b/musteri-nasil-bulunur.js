(window.kzSahneSayfa = window.kzSahneSayfa || {})["musteri-nasil-bulunur"] = function (kap, main) {
  /* FEYZ: Kevin Lynch, "The Image of the City" (1960): insanların zihnindeki şehir haritası beş öğeden kurulur:
     yol (path), kenar (edge), semt (district), düğüm (node), işaret yapısı (landmark). Mağaza, lokanta, dükkân "arandığı yerde" bulunur.
     https://en.wikipedia.org/wiki/The_Image_of_the_City
     VERİ → BİÇİM (bu sayfanın kendi DOM'u):
       semt = bölüm; semtler okuma sırasıyla ızgaraya; semt içinde birimler altın açı sarmalında (sıra = merkezden dışa; konum tohumsuz, anlamı yalnız sıra)
       kenar = semt sınırı (birimlerin dışbükey zarfı), Lynch'in kenar imi: çizgi + içe dönük kısa taraklar
       yol = okurun yolu: sayfadaki bütün birimleri okuma sırasıyla bağlayan kalın çizgi (semtten semte geçer)
       düğüm = iki ya da daha çok Kaynak İzi taşıyan birim (dolu halka) · tek izli birim = mavi nokta · izsiz birim = içi boş halka
       işaret yapısı = üç ya da daha çok birimin dayandığı kaynak: o birimlerin ağırlık merkezinde vurgu üçgeni, birimlerine kesikli görüş çizgisi
       ölçüm kaydı = altın nokta · dış bağ = mavi kısa çizgi */
  var RK = { yazi: "242,244,248", soluk: "226,232,244", cizgi: "150,170,210", mavi: "92,158,255", yesil: "52,199,89", altin: "255,197,61", vurgu: "224,122,87", zemin: "4,6,12" };
  function rgba(k, a) { return "rgba(" + RK[k] + "," + a + ")"; }
  /* birim = iddia taşıyan blok: p · li · .adim (tek blok) · details (tek blok). p.yazan / p.aciklama her sayfada aynı künye → alınmaz.
     data-kova="degil" (gezinme/tanım) işaretlenir, sahne kendi kuralıyla kullanır ya da atar. */
  function birimler(main) {
    var kok = [].slice.call(main.querySelectorAll(".m-yazi-giris, section.bolum")), out = [];
    kok.forEach(function (sec, si) {
      [].slice.call(sec.querySelectorAll("p, li, .adim, details")).forEach(function (b) {
        if (b.closest(".hero") || b.matches("p.yazan, p.aciklama")) return;
        if (b.parentElement && b.parentElement.closest("li, .adim, details")) return;
        var u = { bolum: si, tur: b.matches(".adim") ? "adim" : b.matches("details") ? "sss" : b.tagName.toLowerCase(),
          degil: !!b.closest("[data-kova='degil']"), uzun: 0, iz: [], dis: [], ic: [], olcum: 0, sayi: [] };
        var w = document.createTreeWalker(b, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        for (var n = w.currentNode; n; n = w.nextNode()) {
          if (n.nodeType === 1) {
            if (n.matches("code.k[data-k]")) u.iz.push({ at: u.uzun, k: n.getAttribute("data-k") });
            else if (n.matches("small.olcum-iz")) u.olcum++;
            else if (n.matches("a[href^='http']")) u.dis.push(u.uzun);
            else if (n.matches("a[href^='/']")) u.ic.push(n.getAttribute("href"));
            continue;
          }
          if (n.parentElement && n.parentElement.closest("code.k, small.olcum-iz")) continue;
          var s = n.nodeValue, re = /\d+(?:[.,]\d+)?/g, m;
          while ((m = re.exec(s))) u.sayi.push(m[0]);
          u.uzun += s.replace(/\s+/g, " ").length;
        }
        if (u.uzun > 1) out.push(u);
      });
    });
    return out;
  }
  function kaynaklar(B) { /* kaynak kimliği → ilk görünüş sırası, kaç birimde geçtiği */
    var K = {}, L = [];
    B.forEach(function (u, i) { u.iz.forEach(function (z) { var k = K[z.k]; if (!k) { k = K[z.k] = { k: z.k, no: L.length, birim: [], adet: 0 }; L.push(k); } k.adet++; if (k.birim[k.birim.length - 1] !== i) k.birim.push(i); }); });
    return { K: K, L: L };
  }
  function tuval(kap) {
    var c = document.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c);
    var g = c.getContext("2d"), son = "";
    function boy() { var r = kap.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), iz = r.width + "x" + r.height + "x" + d;
      if (iz !== son) { son = iz; c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); c.style.width = r.width + "px"; c.style.height = r.height + "px"; }
      g.setTransform(d, 0, 0, d, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
    return { c: c, g: g, boy: boy };
  }
  /* metne çarpmayan bant: mobilde üst blok (.kz-ust) ile alt blok (.kz-alt) arası, ölçülerek; masada sahnenin kendi alanı */
  function bant(o) {
    if (!o.mobil) return { x0: o.W * 0.08, x1: o.W * 0.92, y0: o.H * 0.14, y1: o.H * 0.86 };
    var u = document.querySelector(".kz-ust"), a = document.querySelector(".kz-alt");
    var y0 = u ? u.getBoundingClientRect().bottom + 22 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 16 : o.H - 200;
    return { x0: 16, x1: o.W - 16, y0: y0, y1: Math.max(y0 + 60, y1) };
  }
  function calistir(T, ciz) {
    var sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var t0 = null, SURE = 1400, bitti = false, z;
    function kare(an) { var o = T.boy(); if (!o.W || !o.H) { requestAnimationFrame(kare); return; }
      if (t0 === null) t0 = an; var t = sakin ? 1 : Math.min(1, (an - t0) / SURE);
      T.g.clearRect(0, 0, o.W, o.H); ciz(o, 1 - Math.pow(1 - t, 3), T.g); if (t < 1) requestAnimationFrame(kare); else { bitti = true; kap.setAttribute("data-kare", "son"); } }
    requestAnimationFrame(kare);
    function yeniden() { clearTimeout(z); z = setTimeout(function () { if (!bitti) return; var o = T.boy(); T.g.clearRect(0, 0, o.W, o.H); ciz(o, 1, T.g); }, 120); }
    addEventListener("resize", yeniden); /* yazı tipi yüklenince ya da üst/alt blok boyu değişince bant kayar: son kare yeniden çizilir */
    try { document.fonts.ready.then(yeniden); } catch (e) {}
    if (window.ResizeObserver) requestAnimationFrame(function () { var ro = new ResizeObserver(yeniden); [kap, document.querySelector(".kz-ust"), document.querySelector(".kz-alt")].forEach(function (e) { if (e) ro.observe(e); }); });
  }
  function kur(ad, veri) { kap.classList.add("kz-feyz", "kz-feyz-" + ad); kap.setAttribute("data-sahne", ad); kap.setAttribute("data-veri", veri); return tuval(kap); }
  var B = birimler(main).filter(function (u) { return !u.degil; }), Q = kaynaklar(B), semt = [];
  B.forEach(function (u, i) { var s = semt[semt.length - 1]; if (!s || s.bolum !== u.bolum) semt.push(s = { bolum: u.bolum, u: [] }); u.i = i; u.sira = s.u.length; s.u.push(u); });
  var isaret = Q.L.filter(function (k) { return k.birim.length >= 3; }), dugum = B.filter(function (u) { return u.iz.length >= 2; }).length;
  var T = kur("lynch", semt.length + " semt · " + B.length + " birim · " + dugum + " düğüm · " + isaret.length + " işaret yapısı");
  if (!B.length) return true;

  function zarf(P) { /* dışbükey zarf (monotone chain) */
    var p = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); if (p.length < 3) return p;
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], hi = [];
    p.forEach(function (q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    p.slice().reverse().forEach(function (q) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); });
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  calistir(T, function (o, t, g) {
    var b = bant(o), W = b.x1 - b.x0, H = b.y1 - b.y0, n = semt.length;
    var sut = 1, en = 1e9; for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), q = Math.abs(Math.log((W / c) / (H / r))); if (q < en) { en = q; sut = c; } }
    var sat = Math.ceil(n / sut), cw = W / sut, ch = H / sat, enU = Math.max.apply(null, semt.map(function (s) { return s.u.length; }));
    var ad = Math.min(cw, ch) * 0.36 / Math.sqrt(Math.max(1, enU)), AA = Math.PI * (3 - Math.sqrt(5));
    var yer = {};
    semt.forEach(function (s, i) { var r = Math.floor(i / sut), cc = r % 2 ? sut - 1 - (i % sut) : i % sut; /* yılan sırası: semtler okuma yolunda yan yana */
      s.cx = b.x0 + cw * (cc + 0.5); s.cy = b.y0 + ch * (r + 0.5);
      s.u.forEach(function (u, j) { var rr = ad * Math.sqrt(j + 0.5), a = j * AA - Math.PI / 2; yer[u.i] = [s.cx + Math.cos(a) * rr * 1.25, s.cy + Math.sin(a) * rr]; }); });
    /* kenarlar */
    semt.forEach(function (s, i) {
      var p = Math.min(1, Math.max(0, t * 2.2 - i * 0.12)); if (p <= 0) return;
      var P = s.u.map(function (u) { return yer[u.i]; }), Z = zarf(P), pad = 12;
      g.globalAlpha = p; g.strokeStyle = rgba("soluk", 0.5); g.lineWidth = 1.2; g.fillStyle = rgba("cizgi", 0.12);
      if (Z.length < 3) { var mx = 0, my = 0; P.forEach(function (q) { mx += q[0]; my += q[1]; }); mx /= P.length; my /= P.length;
        var rr = pad + (P.length > 1 ? Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) / 2 : 0); g.beginPath(); g.arc(mx, my, rr, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; return; }
      var mx2 = 0, my2 = 0; Z.forEach(function (q) { mx2 += q[0]; my2 += q[1]; }); mx2 /= Z.length; my2 /= Z.length;
      var D = Z.map(function (q) { var dx = q[0] - mx2, dy = q[1] - my2, l = Math.hypot(dx, dy) || 1; return [q[0] + dx / l * pad, q[1] + dy / l * pad]; });
      g.beginPath(); D.forEach(function (q, k) { var nx = D[(k + 1) % D.length], m = [(q[0] + nx[0]) / 2, (q[1] + nx[1]) / 2]; if (!k) { var pv = D[D.length - 1]; g.moveTo((pv[0] + q[0]) / 2, (pv[1] + q[1]) / 2); } g.quadraticCurveTo(q[0], q[1], m[0], m[1]); }); g.closePath(); g.fill(); g.stroke();
      /* kenar tarakları: içe dönük */
      g.strokeStyle = rgba("soluk", 0.35); g.lineWidth = 1; g.beginPath();
      D.forEach(function (q, k) { var nx = D[(k + 1) % D.length], L = Math.hypot(nx[0] - q[0], nx[1] - q[1]), m = Math.floor(L / 7);
        for (var j = 1; j < m; j++) { var x = q[0] + (nx[0] - q[0]) * j / m, y = q[1] + (nx[1] - q[1]) * j / m, dx = mx2 - x, dy = my2 - y, l = Math.hypot(dx, dy) || 1; g.moveTo(x, y); g.lineTo(x + dx / l * 3.5, y + dy / l * 3.5); } });
      g.stroke(); g.globalAlpha = 1;
    });
    /* yol: okuma sırası */
    var kac = Math.max(0, (t - 0.25) / 0.75) * (B.length - 1);
    g.strokeStyle = rgba("yazi", 0.62); g.lineWidth = o.mobil ? 2.4 : 3; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
    for (var i = 0; i < B.length - 1 && i < kac; i++) { var a = yer[i], c2 = yer[i + 1], e = Math.min(1, kac - i); if (!i) g.moveTo(a[0], a[1]); g.lineTo(a[0] + (c2[0] - a[0]) * e, a[1] + (c2[1] - a[1]) * e); }
    g.stroke();
    if (t < 0.6) return;
    var al = Math.min(1, (t - 0.6) / 0.4); g.globalAlpha = al;
    /* işaret yapıları */
    isaret.forEach(function (k) { var sx = 0, sy = 0; k.birim.forEach(function (i) { sx += yer[i][0]; sy += yer[i][1]; }); var x = sx / k.birim.length, y = sy / k.birim.length;
      g.setLineDash([2, 4]); g.strokeStyle = "rgba(224,122,87,.45)"; g.lineWidth = 1; g.beginPath(); k.birim.forEach(function (i) { g.moveTo(x, y); g.lineTo(yer[i][0], yer[i][1]); }); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#E07A57"; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y + 4.5); g.lineTo(x - 6, y + 4.5); g.closePath(); g.fill(); });
    /* birimler */
    B.forEach(function (u) { var q = yer[u.i];
      if (u.iz.length >= 2) { g.fillStyle = "#f2f4f8"; g.strokeStyle = "#04060c"; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], 5, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#04060c"; g.beginPath(); g.arc(q[0], q[1], 1.8, 0, 7); g.fill(); }
      else if (u.iz.length) { g.fillStyle = "#5c9eff"; g.beginPath(); g.arc(q[0], q[1], 2.8, 0, 7); g.fill(); }
      else { g.strokeStyle = rgba("soluk", 0.7); g.lineWidth = 1.2; g.fillStyle = "#04060c"; g.beginPath(); g.arc(q[0], q[1], 3, 0, 7); g.fill(); g.stroke(); }
      if (u.olcum) { g.fillStyle = "#ffc53d"; g.beginPath(); g.arc(q[0] + 6, q[1] - 6, 2.2, 0, 7); g.fill(); }
      if (u.dis.length) { g.strokeStyle = "#5c9eff"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q[0] + 5, q[1] + 5); g.lineTo(q[0] + 10, q[1] + 10); g.stroke(); } });
    g.globalAlpha = 1;
  });
  return true;
};

(window.kzSahneSayfa = window.kzSahneSayfa || {})["ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum"] = function (kap, main) {
  /* FEYZ: Torsten Hägerstrand, zaman coğrafyası (1960'lar-1970): "akvaryum" küpü; taban = mekân, dikey = zaman;
     kişinin yaşam yolu yerde kalınca dik, yer değiştirince eğik çizgi; istasyonlar dikey borular.
     https://en.wikipedia.org/wiki/Time_geography
     VERİ → BİÇİM (bu sayfanın kendi DOM'u):
       yer = Kaynak İzi kimliği; tabanda ilk görünüş sırasıyla bir halka üstünde; yer noktası boyu ∝ o kaynağa dayanan birim sayısı
       zaman = okuma: birimin metin uzunluğu kadar yükselir (alttan üste)
       yol = okurun yolu: birimin kaynağına gider (eğik), birim boyunca orada kalır (dik); birden çok iz = birim içinde yer değiştirme
       izsiz birim = yol olduğu yerde kesikli yükselir (dayanağı yazılmamış) · .adim ("İlk iş ortağı için sıra") = yeşil kalın yol
       dış bağ = mavi kısa çıkıntı · ölçüm kaydı = altın nokta · tabanda yolun gölgesi (Hägerstrand'ın izdüşümü) */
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
  var B = birimler(main).filter(function (u) { return !u.degil; }), Q = kaynaklar(B);
  var top = B.reduce(function (s, u) { return s + u.uzun; }, 0);
  var T = kur("hagerstrand", Q.L.length + " yer · " + B.length + " birim · " + B.filter(function (u) { return u.tur === "adim"; }).length + " adım");
  if (!B.length || !Q.L.length) return true;
  /* yol olayları: [zaman 0-1, yer no, tür] */
  var parca = [], zaman = 0, yer = Q.K[B.filter(function (u) { return u.iz.length; })[0].iz[0].k].no;
  B.forEach(function (u) {
    var d = u.uzun / top, z0 = zaman;
    if (!u.iz.length) parca.push({ a: z0, b: z0 + d, y0: yer, y1: yer, kes: true, u: u });
    else { var k = u.iz.length, dd = d / k;
      u.iz.forEach(function (z, j) { var hedef = Q.K[z.k].no, s = z0 + j * dd, gec = hedef === yer ? 0 : Math.min(dd * 0.35, 0.012);
        if (gec) parca.push({ a: s, b: s + gec, y0: yer, y1: hedef, u: u }); parca.push({ a: s + gec, b: s + dd, y0: hedef, y1: hedef, u: u }); yer = hedef; }); }
    u.z0 = z0; u.z1 = z0 + d; zaman += d;
  });

  calistir(T, function (o, t, g) {
    var b = bant(o), W = b.x1 - b.x0, H = b.y1 - b.y0;
    /* eğik izdüşüm: taban elipsi (halka), yükseklik = zaman */
    var rx = Math.min(W * 0.42, H * 0.9), ry = rx * 0.32, taban = b.y1 - ry - 6, boy = Math.max(40, H - 2 * ry - 14), cx = (b.x0 + b.x1) / 2;
    var n = Q.L.length;
    function P(no, z) { var a = -Math.PI / 2 + (no + 0.5) / n * Math.PI * 2; return [cx + Math.cos(a) * rx, taban + Math.sin(a) * ry - z * boy]; }
    /* akvaryum: taban ve tavan elipsi, dört dikme */
    g.strokeStyle = rgba("cizgi", 1); g.lineWidth = 1;
    [0, 1].forEach(function (z) { g.beginPath(); g.ellipse(cx, taban - z * boy, rx, ry, 0, 0, 7); g.stroke(); });
    [0, Math.PI].forEach(function (a) { g.beginPath(); g.moveTo(cx + Math.cos(a) * rx, taban); g.lineTo(cx + Math.cos(a) * rx, taban - boy); g.stroke(); });
    /* istasyonlar: her yer için dikey boru + tabanda nokta */
    Q.L.forEach(function (k) { var p0 = P(k.no, 0), p1 = P(k.no, 1);
      g.strokeStyle = rgba("cizgi", 0.75); g.setLineDash([2, 4]); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); g.setLineDash([]);
      g.fillStyle = rgba("soluk", 0.75); g.beginPath(); g.arc(p0[0], p0[1], 1.6 + Math.sqrt(k.birim.length) * 1.4, 0, 7); g.fill(); });
    var tz = t; /* yol zamana göre yükselir */
    /* tabandaki gölge */
    g.strokeStyle = rgba("mavi", 0.28); g.lineWidth = 1; g.beginPath();
    parca.forEach(function (p) { if (p.a > tz || p.y0 === p.y1) return; var a = P(p.y0, 0), c = P(p.y1, 0); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }); g.stroke();
    /* yaşam yolu */
    g.lineCap = "round"; g.lineJoin = "round";
    parca.forEach(function (p) {
      if (p.a > tz) return; var e = Math.min(1, (tz - p.a) / Math.max(1e-6, p.b - p.a)), a = P(p.y0, p.a), c = P(p.y1, p.a + (p.b - p.a) * e);
      if (p.y0 !== p.y1) { var m = P(p.y0, 0), q = P(p.y1, 0); c = [m[0] + (q[0] - m[0]) * e, m[1] + (q[1] - m[1]) * e - (p.a + (p.b - p.a) * e) * boy]; }
      var adim = p.u.tur === "adim";
      g.strokeStyle = adim ? "#34c759" : p.kes ? rgba("soluk", 0.55) : "#5c9eff"; g.lineWidth = adim ? 3.2 : p.kes ? 1.2 : 2;
      if (p.kes) g.setLineDash([3, 3]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); g.setLineDash([]);
    });
    /* birim olayları: dış bağ, ölçüm */
    var konum = function (u) { var son = null; parca.forEach(function (p) { if (p.u === u) son = p; }); return son ? P(son.y1, (u.z0 + u.z1) / 2) : null; };
    B.forEach(function (u) { if (u.z0 > tz) return; var q = konum(u); if (!q) return;
      if (u.dis.length) { g.strokeStyle = "#5c9eff"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + 9, q[1] - 4); g.stroke(); g.beginPath(); g.arc(q[0] + 10.5, q[1] - 4.6, 1.8, 0, 7); g.stroke(); }
      if (u.olcum) { g.fillStyle = "#ffc53d"; g.beginPath(); g.arc(q[0] - 6, q[1], 2.3, 0, 7); g.fill(); } });
    /* başlangıç ve şimdiki uç */
    var ilk = P(parca[0].y0, 0); g.fillStyle = "#f2f4f8"; g.beginPath(); g.arc(ilk[0], ilk[1], 2.6, 0, 7); g.fill();
  });
  return true;
};

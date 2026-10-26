(window.kzSahneSayfa = window.kzSahneSayfa || {})["yapay-zeka-ile-satis-otomasyonu-nasil-kurulur"] = function (kap, main) {
  /* FEYZ: Frank ve Lillian Gilbreth, "Process Charts — First Steps in Finding the One Best Way" (ASME, 1921): tekrar eden işi
     adım adım beş imle yazmak; işlem (daire) · taşıma (ok) · denetim (kare) · bekleme (D) · depolama (ters üçgen); daire kare içindeyse işlem + denetim birlikte.
     https://en.wikipedia.org/wiki/Flowchart#History
     VERİ → BİÇİM (bu sayfanın kendi DOM'u; sayfa satışta tekrar eden işi yazılı akışa bağlamayı anlatır):
       sütun = bölüm (okuma sırası soldan sağa); sütunda yukarıdan aşağı birimler
       işlem (daire) = Kaynak İzi taşıyan birim; iz sayısı kadar iç içe halka · .adim ("Beş adımda kurulum") = yeşil dolu daire
       denetim (kare) = dış bağı olan birim (dışarıdan doğrulanabilir) → daire kare içinde; ölçüm kaydı = altın kare
       bekleme (D) = Kaynak İzi olmayan birim (dayanağı yazılmamış, beklemede)
       taşıma (ok) = bölümden bölüme geçiş · depolama (ters üçgen) = data-kova="degil" iç bağ (İlgili cevaplar), son sütunun dibinde
       imin sağındaki ince çubuk = birimin metin uzunluğu (Gilbreth çizelgesindeki süre sütunu) */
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
  var H = birimler(main), B = H.filter(function (u) { return !u.degil; }), dep = H.filter(function (u) { return u.degil && u.ic.length; }).length, sut = [];
  B.forEach(function (u) { var s = sut[sut.length - 1]; if (!s || s.bolum !== u.bolum) sut.push(s = { bolum: u.bolum, u: [] }); s.u.push(u); });
  var islem = B.filter(function (u) { return u.iz.length; }).length, bekle = B.length - islem, denet = B.filter(function (u) { return u.dis.length || u.olcum; }).length;
  var T = kur("gilbreth", B.length + " adım · " + islem + " işlem · " + denet + " denetim · " + bekle + " bekleme · " + (sut.length - 1) + " taşıma · " + dep + " depolama");
  if (!B.length) return true;
  var enU = Math.max.apply(null, sut.map(function (s) { return s.u.length; })), enUzun = Math.max.apply(null, B.map(function (u) { return u.uzun; }));

  function im(g, u, x, y, r) {
    var kare = u.dis.length || u.olcum;
    if (kare) { g.strokeStyle = u.olcum ? "#ffc53d" : "#5c9eff"; g.lineWidth = 1.4; g.strokeRect(x - r - 2.5, y - r - 2.5, 2 * r + 5, 2 * r + 5); }
    if (u.iz.length) {
      if (u.tur === "adim") { g.fillStyle = "#34c759"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.strokeStyle = u.tur === "adim" ? "#34c759" : rgba("yazi", 0.9); g.lineWidth = 1.3;
      for (var k = 0; k < u.iz.length; k++) { g.beginPath(); g.arc(x, y, Math.max(1.5, r - k * 2.4), 0, 7); g.stroke(); }
    } else if (!kare || !u.olcum) { /* bekleme: D */
      g.strokeStyle = rgba("soluk", 0.75); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - r * 0.8, y - r); g.lineTo(x, y - r); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2); g.lineTo(x - r * 0.8, y + r); g.closePath(); g.stroke();
    }
  }
  calistir(T, function (o, t, g) {
    var b = bant(o), W = b.x1 - b.x0, Hh = b.y1 - b.y0, n = sut.length, cw = W / n, dy = Math.min(40, (Hh - 40) / Math.max(1, enU)), r = Math.max(3.5, Math.min(8, dy * 0.3, cw * 0.15));
    var y0 = b.y0 + 14 + ((Hh - 30) - dy * (enU - 1)) / 2 * 0.6, sx = function (i) { return b.x0 + cw * i + r + 6; };
    var adim = 0, toplam = B.length, gor = t * (toplam + 2);
    sut.forEach(function (s, i) {
      var x = sx(i), yb = y0, ys = y0 + dy * (s.u.length - 1);
      /* sütun çizgisi */
      var p = Math.min(1, Math.max(0, gor - adim)); if (p <= 0) return;
      g.strokeStyle = rgba("cizgi", 1); g.lineWidth = 1; g.beginPath(); g.moveTo(x, yb); g.lineTo(x, yb + (ys - yb) * Math.min(1, (gor - adim) / Math.max(1, s.u.length))); g.stroke();
      s.u.forEach(function (u, j) {
        if (gor < adim + j) return; var y = yb + dy * j;
        g.fillStyle = "#04060c"; g.fillRect(x - r - 3, y - r - 3, 2 * r + 6, 2 * r + 6);
        im(g, u, x, y, r);
        var L = (cw - 2 * r - 16) * u.uzun / enUzun; g.fillStyle = rgba("soluk", 0.4); g.fillRect(x + r + 5, y - 0.75, Math.max(1, L), 1.5);
      });
      adim += s.u.length;
      /* taşıma oku: sütun dibinden sonraki sütun tepesine */
      if (i < n - 1 && gor >= adim) { var x2 = sx(i + 1), ya = ys + r + 6, yt = y0 - r - 6;
        g.strokeStyle = rgba("soluk", 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(x, ya); g.bezierCurveTo(x, ya + 14, (x + x2) / 2, ya + 14, (x + x2) / 2, (ya + yt) / 2); g.bezierCurveTo((x + x2) / 2, yt - 14, x2, yt - 14, x2, yt); g.stroke();
        g.fillStyle = rgba("soluk", 0.7); g.beginPath(); g.moveTo(x2, yt + 1); g.lineTo(x2 - 3, yt - 4); g.lineTo(x2 + 3, yt - 4); g.closePath(); g.fill(); }
      /* depolama: son sütunun dibinde */
      if (i === n - 1 && t >= 1) for (var d = 0; d < dep; d++) { var tx = x, ty = ys + r + 12 + d * (r * 2.2);
        g.strokeStyle = rgba("soluk", 0.75); g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx - r, ty - r * 0.8); g.lineTo(tx + r, ty - r * 0.8); g.lineTo(tx, ty + r); g.closePath(); g.stroke(); }
    });
  });
  return true;
};

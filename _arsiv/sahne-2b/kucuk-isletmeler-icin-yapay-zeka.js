(window.kzSahneSayfa = window.kzSahneSayfa || {})["kucuk-isletmeler-icin-yapay-zeka"] = function (kap, main) {
  /* FEYZ: Giambattista Nolli, Nuova Pianta di Roma (1748) · figure-ground: özel yapı taralı, halka açık yer (sokak, avlu, kilise içi) beyaz.
     https://ohiostate.pressbooks.pub/exploringarchitectureandlandscape/chapter/nolli-map/
     VERİ → BİÇİM (bu sayfanın kendi DOM'u):
       bölüm = ada (insula); ada alanı ∝ bölümün metin uzunluğu → küçük bölümün çevresinde meydan kalır
       birim (p · li · adım · SSS) = parsel; parsel alanı ∝ birimin metin uzunluğu (dilimle-böl ağaç haritası)
       parsel taralı = kapalı yapı; her Kaynak İzi = parselin içinde açılan bir avlu (halka açık, sokak tonu) → izli birim içine girilebilir
       dış bağ = parselin sokağa açılan mavi kapısı · ölçüm kaydı = altın çeşme
       data-kova="degil" bağ (İlgili cevaplar) = adadan haritanın kenarına çıkan sokak (başka cevaba gider) */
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
  var B = birimler(main), A = B.filter(function (u) { return !u.degil; }), Y = B.filter(function (u) { return u.degil && u.ic.length; });
  var ada = [], izli = 0;
  A.forEach(function (u) { var a = ada[ada.length - 1]; if (!a || a.bolum !== u.bolum) ada.push(a = { bolum: u.bolum, u: [], uzun: 0, cik: 0 }); a.u.push(u); a.uzun += u.uzun; if (u.iz.length) izli++; });
  Y.forEach(function (u) { var a = ada.filter(function (x) { return x.bolum === u.bolum; })[0] || ada[ada.length - 1]; if (a) a.cik++; });
  var T = kur("nolli", ada.length + " ada · " + A.length + " parsel · " + izli + " izli · " + Y.length + " çıkış sokağı");
  if (!ada.length) return true;
  var enUzun = Math.max.apply(null, ada.map(function (a) { return a.uzun; }));

  function dilim(u, x, y, w, h, out) { /* dilimle-böl: uzun kenar boyunca, metin uzunluğuna göre */
    var top = u.reduce(function (s, v) { return s + v.uzun; }, 0), yatay = w >= h, a = 0;
    u.forEach(function (v) { var f = v.uzun / top;
      if (yatay) out.push({ u: v, x: x + a * w, y: y, w: f * w, h: h }); else out.push({ u: v, x: x, y: y + a * h, w: w, h: f * h }); a += f; });
    return out;
  }
  function tara(g, x, y, w, h, ad) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.beginPath();
    for (var s = -h; s < w; s += ad) { g.moveTo(x + s, y + h); g.lineTo(x + s + h, y); } g.stroke(); g.restore(); }

  calistir(T, function (o, t, g) {
    var b = bant(o), n = ada.length, W = b.x1 - b.x0, H = b.y1 - b.y0;
    var sut = 1, en = 1e9; for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), q = Math.abs(Math.log((W / c) / (H / r))); if (q < en) { en = q; sut = c; } }
    var sat = Math.ceil(n / sut), cw = W / sut, ch = H / sat, sk = Math.max(5, Math.min(cw, ch) * 0.05);
    /* zemin: halka açık yer (Nolli'de beyaz) */
    g.fillStyle = rgba("soluk", 0.075); g.fillRect(b.x0, b.y0, W, H);
    ada.forEach(function (a, i) {
      var p = Math.min(1, Math.max(0, t * (n + 1.5) - i)); if (p <= 0) return;
      var ol = Math.sqrt(a.uzun / enUzun), aw = (cw - sk) * (0.68 + 0.32 * ol), ah = (ch - sk) * (0.68 + 0.32 * ol);
      var ax = b.x0 + (i % sut) * cw + (cw - aw) / 2, ay = b.y0 + Math.floor(i / sut) * ch + (ch - ah) / 2;
      /* çıkış sokakları: adadan bant kenarına */
      for (var s = 0; s < a.cik; s++) { var yy = ay + ah * (s + 1) / (a.cik + 1); g.fillStyle = rgba("soluk", 0.075 * p);
        if ((i % sut) >= sut / 2) g.fillRect(ax + aw, yy - 2.5, b.x1 - ax - aw + 16, 5); else g.fillRect(b.x0 - 16, yy - 2.5, ax - b.x0 + 16, 5); }
      g.globalAlpha = p;
      dilim(a.u, ax, ay, aw, ah, []).forEach(function (q) {
        var x = q.x + 0.75, y = q.y + 0.75, w = Math.max(1, q.w - 1.5), h = Math.max(1, q.h - 1.5);
        g.fillStyle = "#04060c"; g.fillRect(x, y, w, h);
        g.strokeStyle = rgba("cizgi", 0.55); g.lineWidth = 0.8; tara(g, x, y, w, h, 3.2);
        g.strokeStyle = rgba("soluk", 0.5); g.lineWidth = 1; g.strokeRect(x, y, w, h);
        /* avlular: Kaynak İzi başına bir oda, parselin uzun ekseni boyunca */
        var k = q.u.iz.length;
        if (k) { var yat = w >= h, L = yat ? w : h, K = yat ? h : w, oda = L / k, pad = Math.min(oda, K) * 0.22;
          for (var j = 0; j < k; j++) { var ox = yat ? x + j * oda + pad : x + pad, oy = yat ? y + pad : y + j * oda + pad, ow = yat ? oda - 2 * pad : w - 2 * pad, oh = yat ? h - 2 * pad : oda - 2 * pad;
            if (ow > 1 && oh > 1) { g.fillStyle = rgba("soluk", 0.2); g.fillRect(ox, oy, ow, oh); g.strokeStyle = rgba("yazi", 0.55); g.strokeRect(ox, oy, ow, oh); } } }
        if (q.u.dis.length) { g.fillStyle = "#5c9eff"; var kw = Math.min(10, w * 0.4); g.fillRect(x + w / 2 - kw / 2, y + h - 1.5, kw, 3); }
        if (q.u.olcum) { g.fillStyle = "#ffc53d"; g.beginPath(); g.arc(x + w - 4, y + 4, 2.4, 0, 7); g.fill(); }
      });
      g.globalAlpha = 1;
    });
  });
  return true;
};

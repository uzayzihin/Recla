(window.kzSahneSayfa = window.kzSahneSayfa || {})["musteri-kacagi-teshisi"] = function (kap, main) {
  /* FEYZ: Étienne-Jules Marey, Paris-Lyon grafik tren tarifesi (La Méthode Graphique, 1878/1885; Marey yöntemi mühendis Charles Ibry'ye dayandırır):
     dikey = istasyonlar (gerçek uzaklıkla aralıklı), yatay = günün saati; her tren eğik bir çizgi, çizginin bittiği yerde tren durur.
     https://chance.amstat.org/?p=6922 · https://www.tableau.com/de-de/blog/marey-inspired-path-train-schedule
     VERİ → BİÇİM (bu sayfanın kendi DOM'u; sayfa "kaçak hangi adımda?" diye sorar):
       istasyon = bölüm (yukarıdan aşağı okuma sırası; "İlgili cevaplar" gezinme bölümü hariç); bir istasyondan sonrakine uzaklık ∝ o bölümün metin uzunluğu (en az eşit pay %30)
       saat = bölüm içindeki okuma konumu (bölümün başı solda, sonu sağda); istasyon üstündeki kısa çentik = birim sınırı
       tren = bir Kaynak İzi kimliği; sayfada geçtiği her yerde bir durak, duraklar çizgiyle bağlı (Marey'nin treni)
       trenin son durağı son istasyondan önceyse = KAÇAK: çizgi vurgu renginde, sonunda küçük çarpı
       sağ kenar çubuğu = o istasyonda hâlâ yolda olan tren sayısı (kaçak olan istasyonda çubuk kısalır)
       izsiz birim = istasyon çizgisinde soluk çentik · dış bağ = mavi çentik · ölçüm kaydı = altın nokta */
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
  /* "İlgili cevaplar" bölümü (data-kova="degil" /cevap/ bağları) gezinmedir, istasyon değil: o bölüm hatta alınmaz */
  var H0 = birimler(main), gez = {}; H0.forEach(function (u) { if (u.degil && u.ic.some(function (h) { return /^\/cevap\//.test(h); })) gez[u.bolum] = 1; });
  var B = H0.filter(function (u) { return !gez[u.bolum]; }), Q = kaynaklar(B), ist = [], top = 0;
  B.forEach(function (u) { var s = ist[ist.length - 1]; if (!s || s.bolum !== u.bolum) ist.push(s = { bolum: u.bolum, uzun: 0 }); u.ist = ist.length - 1; u.yer = s.uzun; s.uzun += u.uzun; top += u.uzun; });
  var tren = Q.L.map(function (k) { var d = []; B.forEach(function (u) { u.iz.forEach(function (z) { if (z.k === k.k) d.push({ u: u, at: u.yer + z.at }); }); }); return { k: k.k, d: d, son: d[d.length - 1].u.ist }; });
  var sonIst = ist.length - 1, kacak = tren.filter(function (x) { return x.son < sonIst; }).length;
  var T = kur("marey", ist.length + " istasyon · " + tren.length + " tren · " + kacak + " kaçak");
  if (!B.length) return true;
  var yolda = ist.map(function (s, i) { return tren.filter(function (x) { return x.d[0].u.ist <= i && x.son >= i; }).length; });
  var enYolda = Math.max.apply(null, yolda.concat([1])), araToplam = ist.slice(0, -1).reduce(function (s, x) { return s + x.uzun; }, 0) || 1;

  calistir(T, function (o, t, g) {
    var b = bant(o), W = b.x1 - b.x0 - 34, Hh = b.y1 - b.y0 - 12, x0 = b.x0, ys = [b.y0 + 6], n = ist.length;
    for (var i = 1; i < n; i++) ys.push(ys[i - 1] + Hh * (0.3 / (n - 1) + 0.7 * ist[i - 1].uzun / araToplam));
    var X = function (yer, i) { return x0 + W * yer / ist[i].uzun; };
    g.lineWidth = 1;
    ys.forEach(function (y) { g.strokeStyle = rgba("cizgi", 1); g.beginPath(); g.moveTo(x0, Math.round(y) + 0.5); g.lineTo(x0 + W, Math.round(y) + 0.5); g.stroke(); });
    g.strokeStyle = rgba("cizgi", 1.4); g.beginPath(); B.forEach(function (u) { var x = Math.round(X(u.yer, u.ist)) + 0.5, y = ys[u.ist]; g.moveTo(x, y - 5); g.lineTo(x, y + 5); }); g.stroke();
    B.forEach(function (u) { var x = X(u.yer + u.uzun / 2, u.ist), y = ys[u.ist];
      if (!u.iz.length) { g.fillStyle = rgba("soluk", 0.45); g.fillRect(x - 0.7, y - 3.5, 1.4, 7); }
      if (u.dis.length) { g.fillStyle = "#5c9eff"; g.fillRect(x - 1, y + 2, 2, 7); }
      if (u.olcum) { g.fillStyle = "#ffc53d"; g.beginPath(); g.arc(x, y - 6, 2.3, 0, 7); g.fill(); } });
    var simdi = t * (ist.length - 1 + 1e-6); /* tren istasyon istasyon ilerler */
    tren.forEach(function (tr) {
      var kac = tr.son < sonIst, ilk = true, sonN = null;
      g.strokeStyle = kac ? "#E07A57" : rgba("yazi", 0.85); g.lineWidth = kac ? 1.7 : 1.3; g.lineJoin = "round"; g.beginPath();
      tr.d.forEach(function (d) { if (d.u.ist > simdi) return; var p = [X(d.at, d.u.ist), ys[d.u.ist]]; if (ilk) { g.moveTo(p[0], p[1]); ilk = false; } else g.lineTo(p[0], p[1]); sonN = p; });
      g.stroke();
      tr.d.forEach(function (d) { if (d.u.ist > simdi) return; g.fillStyle = kac ? "#E07A57" : "#f2f4f8"; g.beginPath(); g.arc(X(d.at, d.u.ist), ys[d.u.ist], 1.8, 0, 7); g.fill(); });
      if (kac && t >= 1 && sonN) { g.strokeStyle = "#E07A57"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sonN[0] + 3, sonN[1] + 3); g.lineTo(sonN[0] + 9, sonN[1] + 9); g.moveTo(sonN[0] + 9, sonN[1] + 3); g.lineTo(sonN[0] + 3, sonN[1] + 9); g.stroke(); }
    });
    ys.forEach(function (y, i) { var L = 24 * yolda[i] / enYolda * Math.min(1, t * 1.4); g.fillStyle = rgba("soluk", 0.75); g.fillRect(x0 + W + 8, y - 1.5, L, 3); });
  });
  return true;
};

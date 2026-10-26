(window.kzSahneSayfa = window.kzSahneSayfa || {})["is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients"] = function (kap, main) {
  /* FEYZ: Florence Nightingale, "Diagram of the Causes of Mortality in the Army in the East" (1858): iki gül, her dilim bir ay,
     dilim ALANI sayıyla orantılı; aynı dilimde üst üste nedenler (mavi, kırmızı, siyah); sağdaki ilk dönem kesikli çizgiyle soldakine bağlı.
     https://mapdesign.icaci.org/2014/01/mapcarte-18365-diagram-of-the-causes-of-mortality-by-florence-nightingale-1858/
     VERİ → BİÇİM (bu sayfanın kendi DOM'u; sayfa bir karar sorusu: "uygun mu?"):
       iki gül = kararın iki yüzü: SAĞ gül = giriş + ilk bölüm ("What Recla does today"), SOL gül = sonraki bölümler
       ("does not have today" · "How to check" · SSS); Nightingale'deki gibi sağdan sola kesikli bağ
       dilim = birim (li · p · SSS), okuma sırasıyla saat 9 yönünden saat yönünde; tüm dilimler eşit açı
       katmanlar (alan ∝ sayı, ortak ölçek): soluk = metin uzunluğu (en uzun birim = gülün dış yarıçapı) ·
       mavi = Kaynak İzi sayısı · vurgu = sitede kendin bakabileceğin iç bağ sayısı · altın nokta = ölçüm kaydı · dış bağ = mavi kenar çizgisi
       data-kova="degil" (Related answers) gül dışı */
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
  var B = birimler(main).filter(function (u) { return !u.degil; });
  var bol = []; B.forEach(function (u) { if (bol.indexOf(u.bolum) < 0) bol.push(u.bolum); });
  var sagG = B.filter(function (u) { return bol.indexOf(u.bolum) <= 1; }), solG = B.filter(function (u) { return bol.indexOf(u.bolum) > 1; });
  var T = kur("nightingale", "sağ gül " + sagG.length + " dilim · sol gül " + solG.length + " dilim · " + B.reduce(function (s, u) { return s + u.iz.length; }, 0) + " iz");
  if (!B.length) return true;
  var enUzun = Math.max.apply(null, B.map(function (u) { return u.uzun; })), enSay = Math.max.apply(null, B.map(function (u) { return Math.max(u.iz.length, u.ic.length); }).concat([1]));

  function gul(g, G, cx, cy, R, t) {
    var n = G.length, ac = Math.PI * 2 / Math.max(n, 1), bas = Math.PI; /* saat 9 */
    g.strokeStyle = rgba("cizgi", 1); g.lineWidth = 0.8; g.beginPath(); g.arc(cx, cy, 2, 0, 7); g.stroke();
    G.forEach(function (u, i) {
      var p = Math.min(1, Math.max(0, t * (n + 3) / 3 - i / 3)); if (p <= 0) return;
      var a0 = bas + i * ac, a1 = a0 + ac;
      function dilim(r, dolgu, cizgi, lw) { if (r <= 0.3) return; r *= p; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a1); g.closePath(); if (dolgu) { g.fillStyle = dolgu; g.fill(); } if (cizgi) { g.strokeStyle = cizgi; g.lineWidth = lw || 0.8; g.stroke(); } }
      var rM = R * Math.sqrt(u.uzun / enUzun), rK = R * 0.62 * Math.sqrt(u.iz.length / enSay), rI = R * 0.62 * Math.sqrt(u.ic.length / enSay);
      dilim(rM, rgba("soluk", 0.1), rgba("soluk", 0.45));
      /* büyük alan önce, küçük üste (Nightingale'in örtüşmesi) */
      [[rK, "rgba(92,158,255,.62)", "#5c9eff"], [rI, "rgba(224,122,87,.62)", "#E07A57"]].sort(function (a, b) { return b[0] - a[0]; })
        .forEach(function (k) { dilim(k[0], k[1], k[2], 1); });
      if (u.dis.length) { g.strokeStyle = "#5c9eff"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, rM * p, a0 + ac * 0.15, a1 - ac * 0.15); g.stroke(); }
      if (u.olcum) { var am = (a0 + a1) / 2; g.fillStyle = "#ffc53d"; g.beginPath(); g.arc(cx + Math.cos(am) * (rM * p + 6), cy + Math.sin(am) * (rM * p + 6), 2.2, 0, 7); g.fill(); }
    });
  }
  calistir(T, function (o, t, g) {
    var b = bant(o), W = b.x1 - b.x0, Hh = b.y1 - b.y0, R = Math.min(W * 0.28, Hh * 0.46);
    var sx = b.x0 + W * 0.76, lx = b.x0 + W * 0.24, cy = (b.y0 + b.y1) / 2;
    gul(g, sagG, sx, cy, R, Math.min(1, t * 1.6));
    if (t > 0.35) { var e = Math.min(1, (t - 0.35) / 0.3); g.setLineDash([3, 4]); g.strokeStyle = rgba("soluk", 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(sx - R * 0.15, cy + R * 0.95); g.quadraticCurveTo((sx + lx) / 2, cy + R * 1.25, sx - R * 0.15 - (sx - lx) * e, cy + R * 0.95); g.stroke(); g.setLineDash([]); }
    gul(g, solG, lx, cy, R, Math.max(0, (t - 0.4) / 0.6));
  });
  return true;
};

(window.kzSahneSayfa = window.kzSahneSayfa || {})["recla-nedir-kim-kurdu-nasil-calisir"] = function (kap, main) {
  /* FEYZ: Mark Lombardi, "narrative structures" (1994-2000): kurşun kalemle, yatay zaman çizgisi boyunca dizilen adlar (halka)
     ve aralarındaki yay biçimli, oklu ilişki çizgileri; her düğüm ve bağ yazılı bir kaynaktan.
     https://en.wikipedia.org/wiki/Mark_Lombardi
     VERİ → BİÇİM (bu sayfanın kendi DOM'u):
       düğüm = Kaynak İzi kimliği; yatay yer = sayfada ilk geçiş SIRASI (eşit aralık; Lombardi'nin zaman çizgisi), üst/alt sırayla; halka boyu ∝ dayanan birim sayısı
       en çok dayanılan kaynak = çift halka (Lombardi'nin merkez figürü)
       ok = anlatı sırası: bir izli birimden sonrakine, kaynaktan kaynağa yay; aynı geçiş tekrar ederse çizgi kalınlaşır;
            soldan sağa yay üstten, sağdan sola alttan; aynı kaynakta kalış = düğüm üstünde küçük ilmek
       aynı birimde birlikte geçen iki kaynak = vurgu renginde düz bağ
       kaynaksız künye bilgisi (data-kova="degil" "Kim, nerede" maddeleri) = alt kenarda içi boş küçük halka, kesikli çizgiyle sırayla bağlı;
       ilk halkanın yanında sayfanın kendi metninden ilk dört haneli yıl (Lombardi tarih yazar)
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
  var H = birimler(main), B = H.filter(function (u) { return !u.degil; }), Q = kaynaklar(B);
  var kunye = H.filter(function (u) { return u.degil && u.tur === "li" && !u.iz.length && !u.ic.some(function (h) { return /^\/cevap/.test(h); }); });
  var top = 0, ilkYer = {}; H.forEach(function (u) { u.yer = top; top += u.uzun; });
  B.forEach(function (u) { u.iz.forEach(function (z) { if (!(z.k in ilkYer)) ilkYer[z.k] = u.yer + z.at; }); });
  var gecis = {}, sira = [], ortak = {};
  var izli = B.filter(function (u) { return u.iz.length; });
  izli.forEach(function (u, i) {
    for (var j = 1; j < u.iz.length; j++) if (u.iz[j].k !== u.iz[j - 1].k) { var a = [u.iz[j - 1].k, u.iz[j].k].sort().join("|"); ortak[a] = (ortak[a] || 0) + 1; }
    if (!i) return; var a1 = izli[i - 1].iz[izli[i - 1].iz.length - 1].k, b1 = u.iz[0].k, key = a1 + ">" + b1;
    if (!gecis[key]) { gecis[key] = { a: a1, b: b1, n: 0, ilk: i }; sira.push(gecis[key]); } gecis[key].n++;
  });
  var yil = null; H.some(function (u) { var y = u.sayi.filter(function (s) { return /^(19|20)\d\d$/.test(s); })[0]; if (y) { yil = y; return true; } });
  var merkez = Q.L.slice().sort(function (a, b) { return b.birim.length - a.birim.length; })[0];
  var T = kur("lombardi", Q.L.length + " düğüm · " + sira.length + " geçiş · " + Object.keys(ortak).length + " ortak · " + kunye.length + " künye");
  if (!B.length) return true;

  calistir(T, function (o, t, g) {
    var b = bant(o), W = b.x1 - b.x0, Hh = b.y1 - b.y0, eks = b.y0 + Hh * 0.48;
    var D = {}; Q.L.forEach(function (k, i) { var r = 2.6 + Math.sqrt(k.birim.length) * (o.mobil ? 2.1 : 2.8); D[k.k] = { x: b.x0 + 18 + (W - 36) * (Q.L.length > 1 ? i / (Q.L.length - 1) : 0.5), y: eks + (i % 2 ? 1 : -1) * Hh * (0.05 + 0.07 * ((i >> 1) % 3)), r: r, k: k }; });
    /* zaman çizgisi */
    g.strokeStyle = rgba("cizgi", 0.9); g.lineWidth = 1; g.beginPath(); g.moveTo(b.x0, eks); g.lineTo(b.x0 + W * Math.min(1, t * 2), eks); g.stroke();
    /* künye: kesikli zincir */
    var kp = kunye.map(function (u, i) { return [b.x0 + 18 + (W * 0.42) * (kunye.length > 1 ? i / (kunye.length - 1) : 0), b.y1 - 14]; });
    if (kp.length) { g.setLineDash([2, 3]); g.strokeStyle = rgba("soluk", 0.45); g.beginPath(); kp.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]);
      kp.forEach(function (p) { g.strokeStyle = rgba("soluk", 0.7); g.lineWidth = 1; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.stroke(); });
      g.strokeStyle = rgba("soluk", 0.3); g.beginPath(); g.moveTo(kp[0][0], kp[0][1] - 3); g.lineTo(kp[0][0], b.y1 - 26); g.stroke();
      if (yil) { g.fillStyle = rgba("soluk", 0.66); g.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace"; g.textAlign = "left"; g.fillText(yil, kp[0][0] - 2, kp[0][1] - 8); } }
    /* ortak bağlar */
    Object.keys(ortak).forEach(function (a) { var p = a.split("|"), m = D[p[0]], n = D[p[1]]; g.strokeStyle = "#E07A57"; g.lineWidth = 1 + ortak[a]; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(n.x, n.y); g.stroke(); });
    /* anlatı okları: sırayla */
    var gor = sira.length * Math.min(1, t * 1.15);
    sira.forEach(function (s, i) {
      if (i >= gor) return; var e = Math.min(1, gor - i), m = D[s.a], n = D[s.b];
      g.strokeStyle = rgba("yazi", 0.5); g.lineWidth = 0.8 + s.n * 0.7;
      if (s.a === s.b) { g.beginPath(); g.arc(m.x, m.y - m.r - 5, 5, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * e + 0.01); g.stroke(); return; }
      var ileri = n.x >= m.x, dx = n.x - m.x, dy = n.y - m.y, L = Math.hypot(dx, dy) || 1, bk = Math.min(Hh * 0.3, L * 0.4) * (ileri ? -1 : 1);
      var cx = (m.x + n.x) / 2 + (-dy / L) * bk * (ileri ? 1 : -1) * 0 , cy = (m.y + n.y) / 2 + bk;
      var N = 24, kes = Math.max(1, Math.round(N * e)), son, onc;
      g.beginPath(); for (var j = 0; j <= kes; j++) { var q = j / N, x = (1 - q) * (1 - q) * m.x + 2 * (1 - q) * q * cx + q * q * n.x, y = (1 - q) * (1 - q) * m.y + 2 * (1 - q) * q * cy + q * q * n.y; if (j) g.lineTo(x, y); else g.moveTo(x, y); onc = son; son = [x, y]; } g.stroke();
      if (e >= 1 && onc) { var ax = son[0] - onc[0], ay = son[1] - onc[1], al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al; var ux = n.x - ax * n.r, uy = n.y - ay * n.r;
        g.fillStyle = rgba("yazi", 0.75); g.beginPath(); g.moveTo(ux, uy); g.lineTo(ux - ax * 6 - ay * 3, uy - ay * 6 + ax * 3); g.lineTo(ux - ax * 6 + ay * 3, uy - ay * 6 - ax * 3); g.fill(); }
    });
    /* düğümler */
    Q.L.forEach(function (k) { var d = D[k.k];
      g.fillStyle = "#04060c"; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill();
      g.strokeStyle = rgba("yazi", 0.9); g.lineWidth = 1.2; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.stroke();
      if (k === merkez) { g.beginPath(); g.arc(d.x, d.y, d.r + 3.2, 0, 7); g.stroke(); }
      g.strokeStyle = rgba("cizgi", 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(d.x, eks); g.lineTo(d.x, eks + (d.y < eks ? -2 : 2)); g.stroke();
    });
    B.forEach(function (u) { if (!u.iz.length) return; var d = D[u.iz[0].k];
      if (u.olcum) { g.fillStyle = "#ffc53d"; g.beginPath(); g.arc(d.x + d.r + 3, d.y + d.r, 2, 0, 7); g.fill(); }
      if (u.dis.length) { g.strokeStyle = "#5c9eff"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(d.x - d.r - 2, d.y); g.lineTo(d.x - d.r - 8, d.y); g.stroke(); } });
  });
  return true;
};

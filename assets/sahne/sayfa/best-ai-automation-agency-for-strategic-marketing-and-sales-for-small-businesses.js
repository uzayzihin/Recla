/* feyz: Ludwig van Beethoven, 9. Senfoni el yazması partituru (1822-1824; Staatsbibliothek zu Berlin) · https://en.wikipedia.org/wiki/Symphony_No._9_(Beethoven) */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses"] = function (kap, main) {
  /* --- ortak (otomasyon-ortak.js'den gömülü; her sayfa dosyası kendi kopyasını taşır) ---
     Veri yalnız bu sayfanın DOM'u: giriş + section.bolum içindeki p/li (data-kova="degil", .yazan, .aciklama hariç),
     her birimde code.k[data-k] (Kaynak İzi), a[href^=http] (dış bağ), a[href^="/"] (iç bağ), small.olcum-iz, sayılar, cümle sayısı.
     Hareket: tek açılış çizimi (~1,4 sn) sonra durgun; prefers-reduced-motion: doğrudan son kare; boyut değişince son kare yeniden. */
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var R = { zemin: "#04060c", yazi: "#f2f4f8", soluk: "rgba(226,232,244,.66)", cizgi: "rgba(150,170,210,.18)", mavi: "#5c9eff", yesil: "#34c759", altin: "#ffc53d", vurgu: "#E07A57" };
  var SIRA = [R.mavi, R.yesil, R.altin, R.vurgu, R.yazi];
  function rgba(hex, a) { if (hex.charAt(0) !== "#") return hex; var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function renk(i, a) { return rgba(SIRA[i % SIRA.length], a == null ? 1 : a * (i >= SIRA.length ? 0.6 : 1)); }
  /* oy(i): sabit sözde-rastgele (anlam taşımaz; yalnız el çizgisi titremesi için) */
  function oy(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function veri(main) {
    var V = { bolum: [], birim: [], kimlik: [], kimNo: {}, ilgili: 0, iz: 0, dis: 0, olcum: 0 };
    if (!main) return V;
    V.ilgili = main.querySelectorAll("section.bolum a[href^='/cevap/']").length;
    [].slice.call(main.querySelectorAll(".m-yazi-giris, section.bolum")).forEach(function (sec, si) {
      var B = { no: si, giris: sec.classList.contains("m-yazi-giris"), sss: !!sec.querySelector("details"), birim: [], det: sec.querySelectorAll("details").length, adim: sec.querySelectorAll(".adim").length, uzun: 0, iz: 0 };
      [].slice.call(sec.querySelectorAll("p, li")).forEach(function (e) {
        if (e.closest("[data-kova='degil']") || e.closest(".hero") || e.matches(".yazan, .aciklama")) return;
        if (e.tagName === "P" && e.closest("li")) return;
        var u = { bolum: si, sira: 0, tur: e.closest(".adim") ? "adim" : e.closest("details") ? "sss" : e.tagName === "LI" ? "li" : "p", uzun: 0, cumle: 0, son: [], iz: [], dis: [], ic: [], sayi: [], olcum: [] };
        var w = d.createTreeWalker(e, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), metin = "";
        for (var n = w.currentNode; n; n = w.nextNode()) {
          if (n.nodeType === 1) {
            if (n.matches("code.k")) { var k = n.getAttribute("data-k") || ""; if (!(k in V.kimNo)) { V.kimNo[k] = V.kimlik.length; V.kimlik.push(k); } u.iz.push({ at: metin.length, n: V.kimNo[k] }); }
            else if (n.matches("small.olcum-iz")) u.olcum.push(metin.length);
            else if (n.matches("a[href^='http']")) u.dis.push(metin.length);
            else if (n.matches("a[href^='/']")) u.ic.push(metin.length);
            continue;
          }
          if (n.parentElement && n.parentElement.closest("code.k, small.olcum-iz")) continue;
          var s = n.nodeValue, re = /\d+([.,]\d+)?/g, m;
          while ((m = re.exec(s))) u.sayi.push(metin.length + m.index);
          metin += s;
        }
        var sre = /[.?!](?=\s|$)/g, sm; while ((sm = sre.exec(metin))) u.son.push(sm.index);
        u.uzun = metin.replace(/\s+/g, " ").trim().length;
        if (u.uzun < 2) return;
        u.cumle = Math.max(1, (metin.match(/[.?!:;](\s|$)/g) || []).length);
        u.sira = V.birim.length; B.birim.push(u); V.birim.push(u); B.uzun += u.uzun; B.iz += u.iz.length;
        V.iz += u.iz.length; V.dis += u.dis.length; V.olcum += u.olcum.length;
      });
      if (B.birim.length) V.bolum.push(B);
    });
    V.bolum.forEach(function (B, i) { B.no = i; B.birim.forEach(function (u) { u.bolum = i; }); });
    return V;
  }
  function isaretle(ad, V) { kap.classList.add("kz-feyz", "kz-feyz-" + ad); kap.setAttribute("data-sahne", ad);
    kap.setAttribute("data-veri", V.birim.length + " birim · " + V.bolum.length + " bölüm · " + V.iz + " iz · " + V.kimlik.length + " kimlik · " + V.dis + " dış · " + V.olcum + " ölçüm"); }
  function calistir(ciz) {
    var c = d.createElement("canvas"); c.className = "kz-tuval"; c.style.cssText = "display:block;position:absolute;inset:0;width:100%;height:100%";
    kap.style.background = R.zemin; kap.appendChild(c);
    var g = c.getContext("2d"), o = null, t0 = null, SURE = 1400, son = 0;
    function olc() {
      var r = kap.getBoundingClientRect(), dp = Math.min(2, window.devicePixelRatio || 1), W = r.width, H = r.height;
      c.width = Math.max(1, Math.round(W * dp)); c.height = Math.max(1, Math.round(H * dp)); g.setTransform(dp, 0, 0, dp, 0, 0);
      var mobil = window.innerWidth < 992, u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"), x0, x1, y0, y1;
      if (mobil) { x0 = 16; x1 = W - 16; y0 = u ? u.getBoundingClientRect().bottom - r.top + 26 : H * 0.42; y1 = a ? a.getBoundingClientRect().top - r.top - 22 : H - 200; }
      else { var sag = Math.max(u ? u.getBoundingClientRect().right : 0, a ? a.getBoundingClientRect().right : 0); x0 = Math.max(28, sag - r.left + 36); x1 = W - 44; y0 = 76; y1 = H - 60; }
      if (y1 - y0 < 80) y1 = y0 + 80;
      o = { g: g, W: W, H: H, x0: x0, x1: x1, y0: y0, y1: y1, w: x1 - x0, h: y1 - y0, mobil: mobil };
    }
    function boya(t) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.restore(); g.fillStyle = R.zemin; g.fillRect(0, 0, o.W, o.H); g.save(); ciz(o, t); g.restore(); son = t; }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / SURE); boya(1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else kap.setAttribute("data-cizildi", "1"); }
    requestAnimationFrame(function () { olc(); if (sakin) { boya(1); kap.setAttribute("data-cizildi", "1"); } else requestAnimationFrame(kare); });
    var zaman; window.addEventListener("resize", function () { clearTimeout(zaman); zaman = setTimeout(function () { olc(); boya(son >= 1 ? 1 : son); }, 120); });
    return function () { if (o && son >= 1) boya(1); };
  }
  /* --- ortak sonu --- */
  var V = veri(main); isaretle("partitur", V);
  if (!V.birim.length) return true;
  calistir(function (o, t) {
    var g = o.g, P = V.bolum.length, n = V.birim.length, sol = 14, pw = o.w - sol;
    var ph = o.h / P, ar = Math.min(ph * 0.13, 9), stx = o.x0 + sol, dx = (pw - 10) / (n + V.bolum.length);
    function porte(i) { return o.y0 + ph * i + (ph - 4 * ar) / 2; }
    function cizgi(x1, y1, x2, y2, s) { g.beginPath(); g.moveTo(x1, y1 + (oy(s) - 0.5) * 0.8); g.lineTo(x2, y2 + (oy(s + 1) - 0.5) * 0.8); g.stroke(); }
    /* akolad + porteler */
    g.strokeStyle = "rgba(226,232,244,.5)"; g.lineWidth = 1.4; g.beginPath(); var by0 = porte(0), by1 = porte(P - 1) + 4 * ar;
    g.moveTo(o.x0 + 8, by0); g.quadraticCurveTo(o.x0 + 1, (by0 + by1) / 4 + by0 / 2, o.x0 + 6, (by0 + by1) / 2); g.quadraticCurveTo(o.x0 + 1, (by0 + by1) * 3 / 4 - by0 / 2 + by0 / 2 * 0, o.x0 + 8, by1); g.stroke();
    g.strokeStyle = "rgba(226,232,244,.4)"; g.lineWidth = 0.9;
    for (var p = 0; p < P; p++) for (var l = 0; l < 5; l++) cizgi(stx, porte(p) + l * ar, stx + pw * Math.min(1, t * 1.2), porte(p) + l * ar, p * 7 + l);
    g.strokeStyle = "rgba(226,232,244,.5)"; cizgi(stx, by0, stx, by1, 99);
    var x = stx + dx * 0.8, onc = 0, sinir = stx + pw * t;
    V.birim.forEach(function (u, i) {
      if (u.bolum !== onc) { if (x < sinir) { g.strokeStyle = "rgba(226,232,244,.5)"; g.lineWidth = 1; cizgi(x, by0, x, by1, 200 + i); } x += dx; onc = u.bolum; }
      if (x > sinir) { x += dx; return; }
      var py = porte(u.bolum), a = u.tur === "sss" ? 0.75 : 0.95, ks = [];
      u.iz.forEach(function (z) { var yer = (z.n * 3) % 9; if (ks.indexOf(yer) < 0) ks.push(yer); });
      if (!ks.length) { g.strokeStyle = "rgba(242,244,248,.6)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 1, py + ar * 0.8); g.lineTo(x + 2, py + ar * 1.5); g.lineTo(x - 1.5, py + ar * 2.2); g.lineTo(x + 2, py + ar * 2.9); g.stroke(); x += dx; return; }
      /* yer 0 = üst çizgi, 8 = alt çizgi (yarım aralık adımı) */
      var ys = ks.map(function (k) { return py + k * ar / 2; }), ust = Math.min.apply(null, ys), alt = Math.max.apply(null, ys), sapYukari = (ust + alt) / 2 > py + 2 * ar;
      ys.forEach(function (y, j) { var hx = x + ((j % 2) && ks.length > 1 && Math.abs(ys[j] - ys[j - 1]) < ar ? ar * 1.1 : 0);
        g.save(); g.translate(hx, y); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, ar * 0.62, ar * 0.42, 0, 0, 7);
        if (u.tur === "sss") { g.strokeStyle = "rgba(242,244,248," + a + ")"; g.lineWidth = 1.2; g.stroke(); } else { g.fillStyle = renk(u.iz.length ? u.iz[0].n : 4, a); g.fill(); } g.restore(); });
      var sx = x + (sapYukari ? ar * 0.58 : -ar * 0.58), s0 = sapYukari ? alt : ust, s1 = sapYukari ? ust - ar * 3.2 : alt + ar * 3.2;
      g.strokeStyle = "rgba(242,244,248," + a + ")"; g.lineWidth = 1; cizgi(sx, s0, sx, s1, 300 + i);
      for (var b = 0; b < u.dis.length; b++) { var fy = s1 + (sapYukari ? b * ar * 0.7 : -b * ar * 0.7); g.strokeStyle = rgba(R.vurgu, 0.95); g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx, fy); g.quadraticCurveTo(sx + ar * 1.2, fy + (sapYukari ? ar : -ar), sx + ar * 0.8, fy + (sapYukari ? ar * 2 : -ar * 2)); g.stroke(); }
      if (u.tur === "adim") { g.strokeStyle = rgba(R.altin, 0.9); g.lineWidth = 1.2; var ay = sapYukari ? alt + ar * 1.3 : ust - ar * 1.3; g.beginPath(); g.moveTo(x - ar * 0.6, ay - ar * 0.35); g.lineTo(x + ar * 0.6, ay); g.lineTo(x - ar * 0.6, ay + ar * 0.35); g.stroke(); }
      if (u.olcum.length) { var fy2 = py - ar * 1.4; g.strokeStyle = R.altin; g.lineWidth = 1.3; g.beginPath(); g.arc(x, fy2, ar * 0.9, Math.PI, 0); g.stroke(); g.fillStyle = R.altin; g.beginPath(); g.arc(x, fy2 - ar * 0.15, 1.3, 0, 7); g.fill(); }
      x += dx;
    });
    if (t >= 1) { g.strokeStyle = "rgba(226,232,244,.6)"; g.lineWidth = 1; cizgi(x - dx * 0.3, by0, x - dx * 0.3, by1, 500); g.lineWidth = 3; cizgi(x - dx * 0.3 + 4, by0, x - dx * 0.3 + 4, by1, 501); }
  });
  return true;
};

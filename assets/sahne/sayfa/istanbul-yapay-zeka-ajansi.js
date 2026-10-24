/* feyz: Piri Reis haritası (1513; Topkapı Sarayı Müzesi Kütüphanesi), rüzgâr gülleri ve pusula çizgileri · https://en.wikipedia.org/wiki/Piri_Reis_map */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["istanbul-yapay-zeka-ajansi"] = function (kap, main) {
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
  var V = veri(main); isaretle("portolan", V);
  if (!V.birim.length) return true;
  var enCok = 1; V.bolum.forEach(function (B) { enCok = Math.max(enCok, B.birim.length); });
  var kimBol = V.bolum.map(function (B) { var s = {}; B.birim.forEach(function (u) { u.iz.forEach(function (z) { s[z.n] = (s[z.n] || 0) + 1; }); }); return s; });
  calistir(function (o, t) {
    var g = o.g, n = V.bolum.length, cap = Math.min(o.w, o.h) * 0.13;
    var gul = V.bolum.map(function (B, i) { return { x: o.x0 + o.w * (0.18 + 0.64 * ((i * 0.618 + 0.27) % 1)), y: o.y0 + o.h * (n === 1 ? 0.5 : 0.1 + 0.8 * i / (n - 1)), r: cap * (0.45 + 0.55 * B.birim.length / enCok), B: B }; });
    g.save(); g.beginPath(); g.rect(o.x0, o.y0, o.w, o.h); g.clip();
    /* kısa soluk rüzgârlar */
    gul.forEach(function (q) { g.strokeStyle = "rgba(150,170,210,.14)"; g.lineWidth = 0.7; g.beginPath();
      for (var k = 0; k < 16; k++) { var a = k * Math.PI / 8; g.moveTo(q.x, q.y); g.lineTo(q.x + Math.cos(a) * q.r * 3.2 * t, q.y + Math.sin(a) * q.r * 3.2 * t); } g.stroke(); });
    /* renkli rüzgârlar: Kaynak İzi, kenara kadar */
    var uzak = Math.hypot(o.w, o.h);
    gul.forEach(function (q, i) { var izler = []; q.B.birim.forEach(function (u) { u.iz.forEach(function (z) { izler.push(z.n); }); });
      izler.slice(0, 16).forEach(function (k, j) { var a = ((j * 5) % 16) * Math.PI / 8 + (j >= 16 ? 0 : 0); g.strokeStyle = renk(k, 0.55); g.lineWidth = 0.9; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + Math.cos(a) * uzak * t, q.y + Math.sin(a) * uzak * t); g.stroke(); }); });
    /* ortak kimlik rotaları */
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) for (var k in kimBol[i]) if (kimBol[j][k]) {
      var a = gul[i], b = gul[j], f = Math.min(1, t * 1.4); g.strokeStyle = renk(+k, 0.85); g.lineWidth = 1.6; g.setLineDash([5, 3]);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); g.stroke(); g.setLineDash([]); }
    g.restore();
    /* güller */
    gul.forEach(function (q, i) {
      g.fillStyle = "#04060c"; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill();
      g.strokeStyle = "rgba(242,244,248,.55)"; g.lineWidth = 1; g.stroke();
      var nb = q.B.birim.length; for (var k = 0; k < nb; k++) { var a = -Math.PI / 2 + k * 2 * Math.PI / nb; g.beginPath(); g.moveTo(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r); g.lineTo(q.x + Math.cos(a) * q.r * 0.86, q.y + Math.sin(a) * q.r * 0.86); g.stroke(); }
      /* sekiz köşeli yıldız */
      for (var p = 0; p < 8; p++) { var a2 = p * Math.PI / 4 - Math.PI / 2, uz = p % 2 ? 0.5 : 0.82, ya = 0.16;
        g.fillStyle = p % 2 ? "rgba(226,232,244,.35)" : (p === 0 ? rgba(R.vurgu, 0.9) : "rgba(242,244,248,.8)"); g.beginPath(); g.moveTo(q.x, q.y);
        g.lineTo(q.x + Math.cos(a2 - ya) * q.r * 0.25, q.y + Math.sin(a2 - ya) * q.r * 0.25); g.lineTo(q.x + Math.cos(a2) * q.r * uz, q.y + Math.sin(a2) * q.r * uz); g.lineTo(q.x + Math.cos(a2 + ya) * q.r * 0.25, q.y + Math.sin(a2 + ya) * q.r * 0.25); g.closePath(); g.fill(); }
      /* bayrak ve liman */
      var ds = 0, os = 0; q.B.birim.forEach(function (u) { ds += u.dis.length; os += u.olcum.length; });
      for (var d2 = 0; d2 < ds; d2++) { var a3 = -Math.PI * 0.15 + d2 * 0.42, bx = q.x + Math.cos(a3) * (q.r + 7), by = q.y + Math.sin(a3) * (q.r + 7);
        g.strokeStyle = rgba(R.vurgu, 0.9 * t); g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by + 4); g.lineTo(bx, by - 4); g.stroke(); g.fillStyle = rgba(R.vurgu, 0.9 * t); g.beginPath(); g.moveTo(bx, by - 4); g.lineTo(bx + 5, by - 2.5); g.lineTo(bx, by - 1); g.closePath(); g.fill(); }
      for (var o2 = 0; o2 < os; o2++) { var a4 = Math.PI * 0.85 + o2 * 0.38; g.fillStyle = rgba(R.altin, t); g.beginPath(); g.arc(q.x + Math.cos(a4) * (q.r + 6), q.y + Math.sin(a4) * (q.r + 6), 2.2, 0, 7); g.fill(); }
    });
  });
  return true;
};

/* feyz: Luca Pacioli, Summa de arithmetica (Venedik 1494), çift kayıtlı defterin ilk basılı anlatımı · https://en.wikipedia.org/wiki/Summa_de_arithmetica */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi"] = function (kap, main) {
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
  var V = veri(main); isaretle("defter", V);
  if (!V.birim.length) return true;
  var PANO = null, TUR = ["cagri", "yanit", "eylem", "git_commit", "git_satir", "akis_calismasi", "jeton"], yenile;
  try { fetch("/robots/pano.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    var s = j && j.son24; if (!s) return; PANO = TUR.filter(function (k) { return typeof s[k] === "number"; }).map(function (k) { return s[k]; });
    kap.setAttribute("data-pano", "son24 · " + PANO.length + " tür · ölçüm " + new Date(s.olcum).toISOString()); if (yenile) yenile(); }).catch(function () { kap.setAttribute("data-pano", "yok"); }); } catch (e) {}
  var enUzun = 1; V.birim.forEach(function (u) { enUzun = Math.max(enUzun, u.uzun); });
  function yazi(g, x, y, L, tohum, a) { g.strokeStyle = "rgba(242,244,248," + a + ")"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y);
    for (var p = 0; p < L; p += 3) { var q = Math.min(L, p + 3); g.quadraticCurveTo(x + p + 1.5, y - 1.6 - oy(tohum + p) * 1.8, x + q, y + (oy(tohum + q * 3) - 0.5) * 1.2); } g.stroke(); }
  function cetele(g, x, y, n, h, r) { g.strokeStyle = r; g.lineWidth = 1.2; g.beginPath();
    for (var i = 0; i < n; i++) { var grp = Math.floor(i / 5), j = i % 5, bx = x - grp * 15;
      if (j < 4) { g.moveTo(bx - j * 3, y - h / 2); g.lineTo(bx - j * 3, y + h / 2); } else { g.moveTo(bx + 1.5, y - h / 2); g.lineTo(bx - 10.5, y + h / 2); } } g.stroke(); }
  yenile = calistir(function (o, t) {
    var g = o.g, ara = 10, pw = (o.w - ara) / 2, sat = V.birim.length + V.bolum.length + 1, rh = o.h / sat;
    var sayfalar = [o.x0, o.x0 + pw + ara];
    sayfalar.forEach(function (px) {
      g.fillStyle = "rgba(226,232,244,.05)"; g.fillRect(px, o.y0, pw, o.h);
      g.strokeStyle = "rgba(150,170,210,.13)"; g.lineWidth = 1; for (var i = 1; i <= sat; i++) { var y = o.y0 + rh * i; g.beginPath(); g.moveTo(px + 2, y); g.lineTo(px + pw - 2, y); g.stroke(); }
      g.strokeStyle = rgba(R.vurgu, 0.45); g.beginPath(); g.moveTo(px + pw * 0.1, o.y0); g.lineTo(px + pw * 0.1, o.y1); g.moveTo(px + pw * 0.72, o.y0); g.lineTo(px + pw * 0.72, o.y1); g.stroke();
    });
    g.strokeStyle = "rgba(226,232,244,.25)"; g.beginPath(); g.moveTo(o.x0 + pw + ara / 2, o.y0 - 4); g.lineTo(o.x0 + pw + ara / 2, o.y1 + 4); g.stroke();
    /* sol sayfa: sayfanın kendi kayıtları */
    var row = 0, hepsi = V.birim.length, say = 0, sx = o.x0, yaz0 = sx + pw * 0.13, yazW = pw * 0.56, tut = sx + pw * 0.95;
    V.bolum.forEach(function (B) {
      B.birim.forEach(function (u) { say++; var y = o.y0 + rh * (row + 0.62); row++; if (say / hepsi > t * 1.05) return;
        var a = u.tur === "sss" ? 0.45 : 0.8; yazi(g, yaz0, y, yazW * (0.25 + 0.75 * u.uzun / enUzun), u.sira * 17, a);
        if (u.iz.length) cetele(g, tut, y - 1, u.iz.length, Math.min(rh * 0.6, 9), rgba(R.mavi, a + 0.15));
        if (u.olcum.length) { g.fillStyle = R.altin; g.beginPath(); g.arc(sx + pw * 0.05, y - 1, 2, 0, 7); g.fill(); } });
      var yb = o.y0 + rh * (row + 0.5); row++;
      g.strokeStyle = "rgba(226,232,244,.4)"; g.lineWidth = 1; g.beginPath(); g.moveTo(sx + pw * 0.72, yb - 1.5); g.lineTo(sx + pw - 3, yb - 1.5); g.moveTo(sx + pw * 0.72, yb + 1.5); g.lineTo(sx + pw - 3, yb + 1.5); g.stroke();
    });
    if (t >= 1) cetele(g, tut, o.y0 + rh * (row + 0.55), V.iz, Math.min(rh * 0.6, 9), rgba(R.altin, 0.95));
    /* sağ sayfa: robot hareket defteri (pano.json son24) */
    if (PANO && PANO.length) { var rx = o.x0 + pw + ara, enLog = 1; PANO.forEach(function (v) { enLog = Math.max(enLog, Math.log10(v + 1)); });
      PANO.forEach(function (v, i) { var y = o.y0 + rh * (i * 2 + 1.62); if (i / PANO.length > t * 1.05) return;
        yazi(g, rx + pw * 0.13, y, pw * 0.56 * Math.log10(v + 1) / enLog, 900 + i * 31, 0.8);
        var bas = String(Math.round(v)).length; for (var k = 0; k < bas; k++) { g.fillStyle = rgba(R.yesil, 0.9); g.beginPath(); g.arc(rx + pw * 0.95 - k * 4.2, y - 1, 1.5, 0, 7); g.fill(); } }); }
  });
  return true;
};

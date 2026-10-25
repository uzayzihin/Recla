(window.kzSahneSayfa = window.kzSahneSayfa || {})["yapay-zeka-otomasyon-ajansi-nedir-nasil-kurulur"] = function (kap, main) {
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
  /* KALE SAATİ · feyz: el-Cezerî, Kitâb fî ma'rifat el-hiyel el-hendesiyye ("Book of Knowledge of Ingenious Mechanical Devices", 1206) — kale saati:
     üstte burç yayı, altında sıra sıra kendiliğinden açılan kapılar, şahinlerin vazoya bıraktığı toplar; otomatın ilk büyük tarifi
     · https://en.wikipedia.org/wiki/Al-Jazari · https://www.medievalists.net/2025/07/a-medieval-clock-like-no-other-inside-al-jazaris-mechanical-marvel/
     Veri → biçim: üstteki yay = Kaynak İzi kimlikleri (el-Cezerî'nin 12 burcu yerine bu sayfanın kimlikleri), her dilimin parlaklığı = o kimliğin kaç kez anıldığı.
     Her kapı sırası = bir bölüm, her kapı = bir birim. Kaynak İzi taşıyan birimin kapısı açık (içi ilk izin renginde), taşımayanın kapalı.
     Adım birimi = kapının üstünde altın kemer. Alttaki vazolar: dış bağ = vazoda vurgu top, ölçüm kaydı = altın top. Kapılar açılışta bir kez sırayla açılır. */
  var V = veri(main); isaretle("kale-saati", V);
  if (!V.birim.length) return true;
  var K = Math.max(1, V.kimlik.length), sayi = []; for (var i = 0; i < K; i++) sayi.push(0);
  V.birim.forEach(function (u) { u.iz.forEach(function (z) { sayi[z.n]++; }); });
  var enS = Math.max.apply(null, sayi.concat([1])), enCok = 1; V.bolum.forEach(function (B) { enCok = Math.max(enCok, B.birim.length); });
  var top = []; V.birim.forEach(function (u) { u.dis.forEach(function () { top.push(R.vurgu); }); u.olcum.forEach(function () { top.push(R.altin); }); });
  calistir(function (o, t) {
    var g = o.g, yayH = Math.min(o.h * 0.26, o.w * 0.3), vazoH = Math.min(26, o.h * 0.12), ky0 = o.y0 + yayH + 8, ky1 = o.y1 - vazoH - 8;
    var P = V.bolum.length, sh = (ky1 - ky0) / P, dw = o.w / enCok;
    /* burç yayı */
    var cx = o.x0 + o.w / 2, cy = o.y0 + yayH, R1 = Math.min(o.w / 2 - 4, yayH - 2), R0 = R1 * 0.62;
    for (var k = 0; k < K; k++) { var a0 = Math.PI + k * Math.PI / K, a1 = a0 + Math.PI / K, f = sayi[k] / enS;
      g.beginPath(); g.arc(cx, cy, R1, a0 + 0.012, a1 - 0.012); g.arc(cx, cy, R0, a1 - 0.012, a0 + 0.012, true); g.closePath();
      g.fillStyle = renk(k, (0.12 + 0.7 * f) * Math.min(1, t * 1.5)); g.fill(); g.strokeStyle = "rgba(226,232,244,.25)"; g.lineWidth = 0.8; g.stroke(); }
    g.strokeStyle = "rgba(255,197,61,.5)"; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R1 + 3, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(o.x0, cy); g.lineTo(o.x1, cy); g.stroke();
    /* kapı sıraları */
    var say = 0, n = V.birim.length;
    V.bolum.forEach(function (B, bi) {
      var ry = ky0 + sh * bi, w = dw * 0.66, h = sh * 0.72, x0 = o.x0 + (o.w - dw * B.birim.length) / 2;
      g.strokeStyle = "rgba(255,197,61,.22)"; g.lineWidth = 1; g.beginPath(); g.moveTo(o.x0, ry + sh * 0.9); g.lineTo(o.x1, ry + sh * 0.9); g.stroke();
      B.birim.forEach(function (u, j) { say++;
        var x = x0 + dw * j + (dw - w) / 2, y = ry + sh * 0.9 - h, ac = u.iz.length ? Math.max(0, Math.min(1, t * 1.6 - say / n * 0.6)) : 0, a = u.tur === "sss" ? 0.55 : 1, kr = w / 2;
        function kemer() { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + kr); g.arc(x + kr, y + kr, kr, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }
        kemer(); g.fillStyle = u.iz.length ? renk(u.iz[0].n, 0.55 * a * ac + 0.04) : "rgba(226,232,244,.06)"; g.fill();
        g.strokeStyle = "rgba(226,232,244," + 0.5 * a + ")"; g.lineWidth = 1; g.stroke();
        /* kapı kanadı: açılınca dışa döner (genişliği daralır) */
        var kw = w * (1 - 0.82 * ac); g.fillStyle = "rgba(20,26,40," + (0.95 * (1 - ac * 0.15)) + ")";
        g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + kr); if (ac < 0.5) g.arc(x + kr, y + kr, kr, Math.PI, Math.PI + Math.PI * (kw / w)); g.lineTo(x + kw, y + kr * (ac < 0.5 ? 0.4 : 1)); g.lineTo(x + kw, y + h); g.closePath(); g.fill();
        g.strokeStyle = "rgba(255,197,61," + 0.4 * a + ")"; g.stroke();
        if (u.tur === "adim") { g.strokeStyle = R.altin; g.lineWidth = 1.6; g.beginPath(); g.arc(x + kr, y + kr, kr + 2.5, Math.PI, 0); g.stroke(); }
      });
    });
    /* vazolar ve toplar */
    var nv = Math.max(1, top.length), vw = Math.min(16, o.w / (nv + 1));
    top.forEach(function (r, i) { var vx = o.x0 + o.w * (i + 1) / (nv + 1), vy = o.y1 - vazoH;
      g.strokeStyle = "rgba(226,232,244,.45)"; g.lineWidth = 1; g.beginPath(); g.moveTo(vx - vw * 0.3, vy); g.quadraticCurveTo(vx - vw * 0.6, vy + vazoH * 0.6, vx - vw * 0.25, o.y1); g.lineTo(vx + vw * 0.25, o.y1); g.quadraticCurveTo(vx + vw * 0.6, vy + vazoH * 0.6, vx + vw * 0.3, vy); g.stroke();
      var dus = Math.min(1, Math.max(0, t * 1.4 - 0.4)); g.fillStyle = r; g.beginPath(); g.arc(vx, ky1 + (vy + vazoH * 0.35 - ky1) * dus, Math.min(3.2, vw * 0.22), 0, 7); g.fill(); });
  });
  return true;
};

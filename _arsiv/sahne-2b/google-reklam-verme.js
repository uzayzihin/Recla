(window.kzSahneSayfa = window.kzSahneSayfa || {})["google-reklam-verme"] = function (kap, main) {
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
  /* SU MAKİNESİ · feyz: Bill Phillips, MONIAC / Phillips Machine (1949, LSE; parayı akan suyla modelleyen hidrolik bilgisayar; Reserve Bank of New Zealand Müzesi'nde çalışan örnek)
     · https://en.wikipedia.org/wiki/Phillips_Machine · https://www.engineeringnz.org/programmes/heritage/heritage-records/moniac-and-bill-phillips/
     Veri → biçim: her tank = bir bölüm, okuma sırasıyla yukarıdan aşağı, sağa sola basamaklı. Tank genişliği = bölümdeki birim sayısı;
     duvardaki çentik = birim (kapasite). Su seviyesi = Kaynak İzi taşıyan birimlerin oranı. Tanktan bir sonrakine boru: kalınlığı = bölümdeki Kaynak İzi sayısı.
     Yan çıkış (soluk) = Kaynak İzi taşımayan birimler; alt hazneye damlar. Dış bağ = tankta vurgu vana, ölçüm kaydı = altın şamandıra. */
  var V = veri(main); isaretle("su-makinesi", V);
  if (!V.birim.length) return true;
  var enCok = 1; V.bolum.forEach(function (B) { enCok = Math.max(enCok, B.birim.length); });
  calistir(function (o, t) {
    var g = o.g, n = V.bolum.length, hazne = Math.max(10, o.h * 0.07), sat = (o.h - hazne - 8) / n, th = sat * 0.6, ac = sat - th;
    var ortaX = o.x0 + o.w / 2, kay = o.w * 0.18, enW = Math.min(o.w * 0.5, th * 3.4);
    var tank = V.bolum.map(function (B, i) { var w = enW * (0.45 + 0.55 * B.birim.length / enCok), cx = ortaX + (i % 2 ? kay : -kay);
      var dolu = B.birim.filter(function (u) { return u.iz.length; }).length; return { x: cx - w / 2, y: o.y0 + i * sat, w: w, h: th, cx: cx, B: B, oran: dolu / B.birim.length, bos: B.birim.length - dolu }; });
    /* alt hazne */
    var hy = o.y1 - hazne, kacak = 0; tank.forEach(function (k) { kacak += k.bos; });
    g.strokeStyle = "rgba(226,232,244,.3)"; g.lineWidth = 1; g.beginPath(); g.moveTo(o.x0, hy); g.lineTo(o.x0, o.y1); g.lineTo(o.x1, o.y1); g.lineTo(o.x1, hy); g.stroke();
    g.fillStyle = "rgba(226,232,244,.10)"; var hd = hazne * Math.min(1, kacak / Math.max(1, V.birim.length)) * Math.min(1, t * 1.2); g.fillRect(o.x0 + 1, o.y1 - hd, o.w - 2, hd);
    tank.forEach(function (k, i) {
      var f = Math.max(0, Math.min(1, t * (n + 1) - i)), su = k.h * k.oran * f;
      /* boru: bir sonraki tanka */
      if (i < n - 1) { var s = tank[i + 1], bx = k.cx + (s.cx > k.cx ? k.w * 0.3 : -k.w * 0.3), kal = 1.5 + k.B.iz * 0.9, ty = k.y + k.h + ac / 2;
        g.strokeStyle = "rgba(150,170,210,.25)"; g.lineWidth = kal + 3; g.lineJoin = "round"; g.beginPath(); g.moveTo(bx, k.y + k.h); g.lineTo(bx, ty); g.lineTo(s.cx, ty); g.lineTo(s.cx, s.y); g.stroke();
        if (f >= 1 && k.B.iz) { var akis = Math.max(0, Math.min(1, t * (n + 1) - i - 1));
          var L1 = ty - (k.y + k.h), L2 = Math.abs(s.cx - bx), L3 = s.y - ty, Lt = (L1 + L2 + L3) * akis;
          g.strokeStyle = rgba(R.mavi, 0.85); g.lineWidth = kal; g.beginPath(); g.moveTo(bx, k.y + k.h);
          g.lineTo(bx, k.y + k.h + Math.min(L1, Lt)); if (Lt > L1) g.lineTo(bx + Math.sign(s.cx - bx) * Math.min(L2, Lt - L1), ty); if (Lt > L1 + L2) g.lineTo(s.cx, ty + Math.min(L3, Lt - L1 - L2)); g.stroke(); } }
      /* yan çıkış: izsiz birimler hazneye */
      if (k.bos) { var dis = k.cx < ortaX ? -1 : 1, ex = dis < 0 ? k.x : k.x + k.w, ey = k.y + k.h * 0.82, sx = dis < 0 ? o.x0 + 6 + i * 3 : o.x1 - 6 - i * 3;
        g.strokeStyle = "rgba(226,232,244," + (0.28 * f) + ")"; g.lineWidth = 0.8 + k.bos * 0.7; g.beginPath(); g.moveTo(ex, ey); g.lineTo(sx, ey); g.lineTo(sx, hy); g.stroke(); }
      /* tank */
      g.fillStyle = rgba(R.mavi, 0.5); g.fillRect(k.x, k.y + k.h - su, k.w, su);
      if (su > 0) { g.strokeStyle = rgba(R.mavi, 0.95); g.lineWidth = 1.5; g.beginPath(); g.moveTo(k.x, k.y + k.h - su); g.lineTo(k.x + k.w, k.y + k.h - su); g.stroke(); }
      g.strokeStyle = "rgba(226,232,244,.55)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(k.x, k.y); g.lineTo(k.x, k.y + k.h); g.lineTo(k.x + k.w, k.y + k.h); g.lineTo(k.x + k.w, k.y); g.stroke();
      /* çentik: birim başına */
      var nb = k.B.birim.length; g.strokeStyle = "rgba(226,232,244,.45)"; g.lineWidth = 1;
      for (var j = 1; j < nb; j++) { var cy = k.y + k.h - k.h * j / nb; g.beginPath(); g.moveTo(k.x, cy); g.lineTo(k.x + Math.min(6, k.w * 0.1), cy); g.stroke(); }
      /* vana: dış bağ · şamandıra: ölçüm kaydı */
      var dsay = 0, osay = 0; k.B.birim.forEach(function (u) { dsay += u.dis.length; osay += u.olcum.length; });
      if (dsay) { g.strokeStyle = rgba(R.vurgu, 0.9); g.lineWidth = 1.2; g.beginPath(); g.arc(k.x + k.w + 6, k.y + 6, 4, 0, 7); g.moveTo(k.x + k.w + 3, k.y + 3); g.lineTo(k.x + k.w + 9, k.y + 9); g.stroke(); }
      if (osay && su > 0) { g.fillStyle = R.altin; g.beginPath(); g.arc(k.x + k.w * 0.7, k.y + k.h - su, 2.6, 0, 7); g.fill(); }
    });
  });
  return true;
};

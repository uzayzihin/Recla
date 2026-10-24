(window.kzSahneSayfa = window.kzSahneSayfa || {})["icerik-ureticisi-icin-yapay-zeka-otomasyonu-ne-kadar-tutar-hangisi-en-uygun"] = function (kap, main) {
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
  /* SOROBAN · feyz: Japon abaküsü soroban (Çin suanpan'ından; çubuk başına bir "gök" boncuğu = 5, dört "yer" boncuğu = 1; yalnız kirişe değen boncuk sayılır,
     kirişteki nokta birler basamağını gösterir) · https://en.wikipedia.org/wiki/Soroban · https://en.wikipedia.org/wiki/Suanpan
     Veri → biçim: "ne kadar tutar" sorusuna bu sayfa fiyat vermez; abaküs yalnız sayfanın kendi sayılarını gerçek soroban yazımıyla tutar.
     Her bölüm için üç sayı, her sayı iki çubuk (onlar · birler, kirişte birler noktası): birim sayısı (yeşil boncuk), cümle sayısı (beyaz), Kaynak İzi sayısı (mavi).
     Her bölüm ayrı bir soroban, üç sayı arası boşluk. Açılışta boncuklar bir kez kirişe kayar ve durur. İki çubuk en çok 99 tutar; 99'u geçen sayı 99'da kesilir (gerçek toplamlar kap'ın data-veri özniteliğinde). */
  var V = veri(main); isaretle("soroban", V);
  if (!V.birim.length) return true;
  /* her bölüm kendi soroban'ı: 6 çubuk (üç sayı × iki basamak); sorobanlar banda ızgara dizilir */
  var SOR = V.bolum.map(function (B) { var cumle = 0, c = []; B.birim.forEach(function (u) { cumle += u.cumle; });
    [[B.birim.length, R.yesil], [cumle, R.yazi], [B.iz, R.mavi]].forEach(function (s) { var v = Math.min(99, s[0]); c.push({ d: Math.floor(v / 10), r: s[1] }); c.push({ d: v % 10, r: s[1], bir: 1 }); }); return c; });
  calistir(function (o, t) {
    var g = o.g, S = SOR.length, en = null;
    for (var cols = 1; cols <= S; cols++) { var rows = Math.ceil(S / cols), cw = o.w / cols, ch = o.h / rows, ar = (cw - 16) / 6.4, bw = ar * 0.84, bh = Math.min(bw * 0.5, (ch - 30) / 8.2);
      if (!en || bh > en.bh) en = { cols: cols, rows: rows, cw: cw, ch: ch, ar: ar, bw: bw, bh: bh }; }
    var L = en, bh = L.bh, bw = Math.min(L.bw, bh * 2.4), H = bh * 8.2 + 14;
    SOR.forEach(function (cub, si) {
      var fx = o.x0 + (si % L.cols) * L.cw + 4, fw = L.cw - 8, fy = o.y0 + Math.floor(si / L.cols) * L.ch + (L.ch - H) / 2, ar = fw / 6.4;
      var kir = fy + 5 + bh * 2.3, alt = fy + H - 5;
      g.strokeStyle = "rgba(255,197,61,.5)"; g.lineWidth = 2; g.strokeRect(fx, fy, fw, H);
      g.fillStyle = "rgba(255,197,61,.4)"; g.fillRect(fx, kir - 1.5, fw, 3);
      cub.forEach(function (c, i) {
        var x = fx + ar * (i + 0.7 + (i >= 2 ? 0.25 : 0) + (i >= 4 ? 0.25 : 0));
        g.strokeStyle = "rgba(226,232,244,.3)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, fy + 3); g.lineTo(x, alt); g.stroke();
        if (c.bir) { g.fillStyle = "rgba(242,244,248,.9)"; g.beginPath(); g.arc(x, kir, 1.8, 0, 7); g.fill(); }
        function boncuk(cy, on) { g.beginPath(); g.moveTo(x - bw / 2, cy); g.lineTo(x - bw * 0.2, cy - bh / 2); g.lineTo(x + bw * 0.2, cy - bh / 2); g.lineTo(x + bw / 2, cy); g.lineTo(x + bw * 0.2, cy + bh / 2); g.lineTo(x - bw * 0.2, cy + bh / 2); g.closePath();
          g.fillStyle = on ? rgba(c.r, 0.9) : "rgba(20,26,40,.95)"; g.fill(); g.strokeStyle = on ? rgba(c.r, 1) : "rgba(226,232,244,.3)"; g.lineWidth = 1; g.stroke(); }
        var bes = c.d >= 5, gy0 = fy + 4 + bh / 2, gy1 = kir - bh / 2 - 1.5; boncuk(bes ? gy0 + (gy1 - gy0) * t : gy0, bes);
        var bir = c.d % 5;
        for (var k = 0; k < 4; k++) { var on = k < bir, yUst = kir + 1.5 + bh / 2 + k * bh, yAlt = alt - bh / 2 - (3 - k) * bh; boncuk(on ? yAlt + (yUst - yAlt) * t : yAlt, on); }
      });
    });
  });
  return true;
};

(window.kzSahneSayfa = window.kzSahneSayfa || {})["stratejik-satis-nedir-yapay-zeka-ile-nasil-yapilir"] = function (kap, main) {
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
  /* DİŞLİ DİZİSİ · feyz: Antikythera düzeneği, Freeth ve ark. "Decoding the ancient Greek astronomical calculator known as the Antikythera Mechanism",
     Nature 444, 587-591 (2006), X-ışını tomografisiyle çözülen dişli dizisi · https://orca.cardiff.ac.uk/id/eprint/1622/ · https://en.wikipedia.org/wiki/Antikythera_mechanism
     Veri → biçim: "sıra" = birbirini döndüren dişliler. Her dişli = bir birim, okuma sırasıyla bir öncekine geçer (dişli dizisi).
     Dişli yarıçapı ve diş sayısı = birimin metin uzunluğu. Adım birimi (Teşhis · Kısa teklif · Karar görüşmesi · Ulaşma) = dolu bronz dişli.
     Göbekteki pim = Kaynak İzi, rengi kimliği. Dış bağ = vurgu kol; ölçüm kaydı = altın halka. SSS dişlileri soluk çerçeve.
     Bölüm değişince dizinin yönü döner. Açılışta dizi bir kez döner ve durur (hareket yalnız açılış). */
  var V = veri(main); isaretle("disli", V);
  if (!V.birim.length) return true;
  var D = [], ax = 0, ay = 0, yon = 0, onc = null, enUzun = 1;
  V.birim.forEach(function (u) { enUzun = Math.max(enUzun, u.uzun); });
  V.birim.forEach(function (u, i) {
    var r = 0.5 + 0.9 * Math.sqrt(u.uzun / enUzun), dis = Math.max(8, Math.round(u.uzun / 9));
    if (!onc) { D.push({ u: u, x: 0, y: 0, r: r, dis: dis }); onc = D[0]; return; }
    if (u.bolum !== onc.u.bolum) yon += 1.9;
    var dene = 0, x, y, ok;
    do { var a = yon + (i % 2 ? 0.45 : -0.45) + dene * 0.5 * (dene % 2 ? 1 : -1); x = onc.x + (onc.r + r + 0.06) * Math.cos(a); y = onc.y + (onc.r + r + 0.06) * Math.sin(a);
      ok = D.every(function (e) { return e === onc || Math.hypot(e.x - x, e.y - y) > e.r + r + 0.05; }); dene++; } while (!ok && dene < 14);
    var e = { u: u, x: x, y: y, r: r, dis: dis, ust: onc }; D.push(e); onc = e;
  });
  /* dönüş yönü: geçen dişli ters döner, açı oranı yarıçapla */
  D.forEach(function (e, i) { e.hiz = i ? -D[i - 1].hiz * D[i - 1].r / e.r : 1; });
  var minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
  D.forEach(function (e) { minx = Math.min(minx, e.x - e.r); maxx = Math.max(maxx, e.x + e.r); miny = Math.min(miny, e.y - e.r); maxy = Math.max(maxy, e.y + e.r); });
  function disli(g, x, y, r, n, aci, dolu, a) {
    var h = Math.min(r * 0.14, Math.PI * r / n * 0.9); g.beginPath();
    for (var i = 0; i < n; i++) { var b = aci + i * 2 * Math.PI / n, w = Math.PI / n * 0.5;
      g.lineTo(x + (r - h) * Math.cos(b - w * 1.3), y + (r - h) * Math.sin(b - w * 1.3)); g.lineTo(x + r * Math.cos(b - w * 0.7), y + r * Math.sin(b - w * 0.7));
      g.lineTo(x + r * Math.cos(b + w * 0.7), y + r * Math.sin(b + w * 0.7)); g.lineTo(x + (r - h) * Math.cos(b + w * 1.3), y + (r - h) * Math.sin(b + w * 1.3)); }
    g.closePath(); g.fillStyle = dolu ? "rgba(224,122,87," + 0.42 * a + ")" : "rgba(13,17,28,.92)"; g.fill();
    g.strokeStyle = dolu ? "rgba(255,197,61," + 0.95 * a + ")" : "rgba(255,197,61," + 0.5 * a + ")"; g.lineWidth = dolu ? 1.4 : 1; g.stroke();
    /* kollar */
    g.strokeStyle = "rgba(255,197,61," + 0.35 * a + ")"; g.beginPath(); for (var k = 0; k < 4; k++) { var c = aci + k * Math.PI / 2; g.moveTo(x + r * 0.22 * Math.cos(c), y + r * 0.22 * Math.sin(c)); g.lineTo(x + (r - h) * 0.92 * Math.cos(c), y + (r - h) * 0.92 * Math.sin(c)); } g.stroke();
    g.beginPath(); g.arc(x, y, (r - h) * 0.92, 0, 7); g.stroke(); }
  calistir(function (o, t) {
    var g = o.g, s = Math.min(o.w / (maxx - minx), o.h / (maxy - miny)) * 0.96;
    var ox = o.x0 + (o.w - (maxx - minx) * s) / 2 - minx * s, oy = o.y0 + (o.h - (maxy - miny) * s) / 2 - miny * s;
    var don = (1 - t) * Math.PI * 0.9;
    D.forEach(function (e, i) { var x = ox + e.x * s, y = oy + e.y * s, r = e.r * s, a = e.u.tur === "sss" ? 0.5 : 1, aci = don * e.hiz + i * 0.37;
      disli(g, x, y, r, e.dis, aci, e.u.tur === "adim", a);
      /* göbek pimleri: Kaynak İzi */
      var m = e.u.iz.length; e.u.iz.forEach(function (z, k) { var c = aci + k * 2 * Math.PI / Math.max(1, m) + 0.6; g.fillStyle = renk(z.n, a); g.beginPath(); g.arc(x + r * 0.42 * Math.cos(c), y + r * 0.42 * Math.sin(c), Math.max(1.6, r * 0.09), 0, 7); g.fill(); });
      g.fillStyle = "rgba(242,244,248," + 0.8 * a + ")"; g.beginPath(); g.arc(x, y, Math.max(1.2, r * 0.07), 0, 7); g.fill();
      if (e.u.olcum.length) { g.strokeStyle = R.altin; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.18, 0, 7); g.stroke(); }
      if (e.u.dis.length) { g.strokeStyle = rgba(R.vurgu, 0.9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * 1.15 * Math.cos(aci - 1), y + r * 1.15 * Math.sin(aci - 1)); g.stroke(); }
    });
  });
  return true;
};

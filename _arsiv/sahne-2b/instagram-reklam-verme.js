(window.kzSahneSayfa = window.kzSahneSayfa || {})["instagram-reklam-verme"] = function (kap, main) {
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
  /* KARE · feyz: Josef Albers, Homage to the Square dizisi (1950-1976; iç içe kareler, alt boşluk dar, üst boşluk geniş)
     · https://en.wikipedia.org/wiki/Homage_to_the_Square · Centre Pompidou örneği: https://www.centrepompidou.fr/en/ressources/oeuvre/czyrGA
     Veri → biçim: üç sütunlu akış (Instagram ızgarası); her karo = bir birim, okuma sırasıyla.
     Dış kare = birimin bölümü (koyu ton, bölüm sırası rengi). İçe doğru her kare = birimin bir Kaynak İzi, rengi Kaynak İzi kimliği (en fazla dört).
     Kaynak İzi yoksa karo tek düz karedir. Albers oranı: yan boşluk 1, alt 0,5, üst 1,5. SSS karoları soluk. Ölçüm kaydı = karonun altında altın çizgi. */
  var V = veri(main); isaretle("kare", V);
  if (!V.birim.length) return true;
  calistir(function (o, t) {
    var g = o.g, n = V.birim.length, sut = 3, sat = Math.ceil(n / sut), bos = 3;
    var K = Math.min((o.w - bos * (sut - 1)) / sut, (o.h - bos * (sat - 1)) / sat);
    var gx = o.x0 + (o.w - (K * sut + bos * (sut - 1))) / 2, gy = o.y0 + (o.h - (K * sat + bos * (sat - 1))) / 2;
    V.birim.forEach(function (u, i) {
      var f = Math.max(0, Math.min(1, t * (n * 0.5 + 2) - i * 0.5)); if (f <= 0) return;
      var x = gx + (i % sut) * (K + bos), y = gy + Math.floor(i / sut) * (K + bos), sss = u.tur === "sss", a = (sss ? 0.55 : 1) * f;
      g.fillStyle = renk(u.bolum, 0.16 * a); g.fillRect(x, y, K, K);
      var kat = Math.min(4, u.iz.length), birim = K / (2 * (kat + 1) + 2);
      if (!kat) { g.strokeStyle = "rgba(150,170,210," + (0.2 * a) + ")"; g.strokeRect(x + 0.5, y + 0.5, K - 1, K - 1); }
      for (var k = 0; k < kat; k++) {
        var yan = birim * (k + 1), s = K - 2 * yan, alt = birim * 0.5 * (k + 1), ust = birim * 1.5 * (k + 1);
        var sx = x + yan, sy = y + ust, sh = K - ust - alt; s = Math.min(s, sh);
        g.fillStyle = renk(u.iz[k].n, (0.32 + 0.16 * k) * a); g.fillRect(sx, sy, s, s);
      }
      if (u.olcum.length) { g.fillStyle = rgba(R.altin, a); g.fillRect(x + K * 0.3, y + K - 2, K * 0.4, 2); }
    });
  });
  return true;
};

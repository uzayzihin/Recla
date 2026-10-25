(window.kzSahneSayfa = window.kzSahneSayfa || {})["fenomenler-icin-yapay-zeka-ajani-dm-leri-ve-is-birligi-tekliflerini-kim-otomatiklestirir"] = function (kap, main) {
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
  /* TELGRAF ŞERİDİ · feyz: Samuel Morse'un ilk telgraf mesajının kâğıt şeridi, 24 Mayıs 1844 ("What hath God wrought?"),
     Library of Congress, Samuel F. B. Morse Papers · https://www.loc.gov/item/mmorse000107/
     Veri → biçim: sayfa okuma sırasıyla tek bir şerit olarak "yazılır" ve şerit kıvrılarak bandı doldurur.
     Morse zamanlaması birebir: nokta 1 · çizgi 3 · işaret arası 1 · birim (paragraf/madde) arası 3 · bölüm arası 7.
     Cümle sonu = nokta (yazı) · Kaynak İzi = çizgi (mavi) · dış bağ = çizgi (vurgu) · sayı = nokta (yeşil) · ölçüm kaydı = nokta (altın).
     SSS birimleri soluk. Hiç olay yoksa birim tek nokta (paragrafın kendisi). */
  var V = veri(main); isaretle("telgraf", V);
  if (!V.birim.length) return true;
  var IS = [], L = 0;
  V.bolum.forEach(function (B, bi) {
    if (bi) L += 4;
    B.birim.forEach(function (u, ui) {
      if (ui || bi) L += 3;
      var ev = [];
      u.son.forEach(function (a) { ev.push({ at: a, tip: "c" }); });
      u.iz.forEach(function (z) { ev.push({ at: z.at + 0.1, tip: "k" }); });
      u.dis.forEach(function (a) { ev.push({ at: a, tip: "d" }); });
      u.sayi.forEach(function (a) { ev.push({ at: a, tip: "s" }); });
      u.olcum.forEach(function (a) { ev.push({ at: a + 0.2, tip: "o" }); });
      if (!ev.length) ev.push({ at: u.uzun, tip: "c" });
      ev.sort(function (a, b) { return a.at - b.at; });
      ev.forEach(function (e, j) { if (j) L += 1; var n = (e.tip === "k" || e.tip === "d") ? 3 : 1; IS.push({ x: L, n: n, tip: e.tip, sss: u.tur === "sss" }); L += n; });
    });
  });
  var RENKT = { c: R.yazi, k: R.mavi, d: R.vurgu, s: R.yesil, o: R.altin };
  calistir(function (o, t) {
    var g = o.g, s = 13, sat, ad, ser;
    for (; s > 0.8; s -= 0.05) { ser = s * 2.6; ad = ser * 1.75; sat = Math.floor(o.h / ad); var don = ad / 2; if (sat >= 1 && sat * (o.w - 2 * don) >= L * s) break; }
    var don = ad / 2, boy = o.w - 2 * don, X0 = o.x0 + don;
    var dolu = Math.min(sat, Math.ceil(L * s / boy)); var ilk = o.y0 + (o.h - dolu * ad) / 2 + ad / 2;
    function yer(xu) { var p = xu * s, r = Math.min(sat - 1, Math.floor(p / boy)), q = p - r * boy; return { x: r % 2 ? X0 + boy - q : X0 + q, y: ilk + r * ad, r: r }; }
    var kac = L * t, sonr = yer(Math.min(kac, L - 0.001)).r;
    /* şerit (kâğıt) */
    g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(X0, ilk);
    for (var r = 0; r <= sonr; r++) {
      var y = ilk + r * ad, son = r === sonr, uz = son ? (kac * s - r * boy) : boy;
      uz = Math.max(0, Math.min(boy, uz));
      g.lineTo(r % 2 ? X0 + boy - uz : X0 + uz, y);
      if (!son) { var cx = r % 2 ? X0 : X0 + boy; g.arc(cx, y + don, don, -Math.PI / 2, Math.PI / 2, !!(r % 2)); }
    }
    g.strokeStyle = "rgba(242,244,248,.085)"; g.lineWidth = ser; g.stroke();
    g.strokeStyle = R.cizgi; g.lineWidth = 1; g.stroke();
    /* işaretler */
    IS.forEach(function (m) {
      if (m.x > kac) return;
      var a = yer(m.x + m.n / 2), al = m.sss ? 0.5 : 0.95;
      g.fillStyle = rgba(RENKT[m.tip], al);
      if (m.n === 1) { g.beginPath(); g.arc(a.x, a.y, s * 0.46, 0, 7); g.fill(); }
      else { var w = m.n * s - s * 0.2, hh = s * 0.82; g.beginPath(); if (g.roundRect) g.roundRect(a.x - w / 2, a.y - hh / 2, w, hh, hh / 2); else g.rect(a.x - w / 2, a.y - hh / 2, w, hh); g.fill(); }
    });
    /* yazıcı ucu: yalnız çizim sürerken */
    if (t < 1) { var u = yer(Math.min(kac, L - 0.001)); g.fillStyle = R.altin; g.beginPath(); g.arc(u.x, u.y, s * 0.7, 0, 7); g.fill(); }
  });
  return true;
};

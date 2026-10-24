(window.kzSahneSayfa = window.kzSahneSayfa || {})["musteri-takip-programi"] = function (kap, main) {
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
  /* KART DÖNER DOSYASI · feyz: Rolodex döner kart dosyası (1956, Hildaur Neilsen / Arnold Neustadter, Zephyr American; Cooper Hewitt, Smithsonian Design Museum 1996-14-2)
     · https://si.edu/newsdesk/snapshot/still-rolling-around · https://en.wikipedia.org/wiki/Rolodex
     Veri → biçim: dosyadaki her kart = bir birim (okuma sırası, soldan sağa açılır); her bölümün başında bölüm rengi ayraç kartı.
     Kart boyu = birimin metin uzunluğu. Kartın dış kenarındaki indeks sekmeleri = birimin Kaynak İzi'leri; sekmenin yeri ve rengi = Kaynak İzi kimliği
     (aynı kimlik her kartta aynı yerde: "takip" edilen kayıt). Sekmesiz kart = kaynağı yazılmamış birim. Ölçüm kaydı = kartta altın köşe. SSS kartları soluk. */
  var V = veri(main); isaretle("kart-dosyasi", V);
  if (!V.birim.length) return true;
  var kart = [], enUzun = 1; V.birim.forEach(function (u) { enUzun = Math.max(enUzun, u.uzun); });
  V.bolum.forEach(function (B, bi) { kart.push({ ayrac: bi }); B.birim.forEach(function (u) { kart.push({ u: u }); }); });
  calistir(function (o, t) {
    var g = o.g, n = kart.length, K = Math.max(1, V.kimlik.length), ayak = Math.max(10, o.h * 0.08);
    var cx = o.x0 + o.w / 2, cy = o.y1 - ayak, Rm = Math.min(o.h - ayak - 6, o.w / 2 - 4), r0 = Rm * 0.16;
    var cw = Math.min(Rm * 0.34, Math.PI * Rm / n * 2.2), a0 = -Math.PI + 0.16, a1 = -0.16;
    /* ayak */
    g.fillStyle = "rgba(150,170,210,.10)"; g.strokeStyle = "rgba(150,170,210,.35)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx - r0 * 1.6, o.y1); g.lineTo(cx - r0 * 0.5, cy); g.lineTo(cx + r0 * 0.5, cy); g.lineTo(cx + r0 * 1.6, o.y1); g.closePath(); g.fill(); g.stroke();
    var kapali = -Math.PI / 2;
    kart.forEach(function (c, i) {
      var hedef = a0 + (a1 - a0) * (n === 1 ? 0.5 : i / (n - 1)), aci = kapali + (hedef - kapali) * t;
      var L = c.ayrac != null ? Rm - r0 : (Rm - r0) * (0.5 + 0.42 * Math.sqrt(c.u.uzun / enUzun)), sss = c.u && c.u.tur === "sss";
      g.save(); g.translate(cx, cy); g.rotate(aci + Math.PI / 2);
      /* kart: yerel eksende yukarı (−y) uzanır */
      var y0 = -r0, y1 = -r0 - L;
      g.fillStyle = c.ayrac != null ? renk(c.ayrac, 0.22) : "rgba(13,17,28,.96)"; g.fillRect(-cw / 2, y1, cw, L);
      g.strokeStyle = c.ayrac != null ? renk(c.ayrac, 0.9) : "rgba(226,232,244," + (sss ? 0.25 : 0.5) + ")"; g.lineWidth = 1; g.strokeRect(-cw / 2 + 0.5, y1 + 0.5, cw - 1, L - 1);
      if (c.u) {
        /* satır çizgileri: cümle sayısı */
        g.strokeStyle = "rgba(150,170,210,.16)"; for (var j = 0; j < Math.min(c.u.cumle, 8); j++) { var ly = y1 + L * 0.18 + j * Math.min(6, L * 0.6 / 8); g.beginPath(); g.moveTo(-cw * 0.3, ly); g.lineTo(cw * 0.3, ly); g.stroke(); }
        var sek = cw / K, gor = {};
        c.u.iz.forEach(function (z) { if (gor[z.n]) return; gor[z.n] = 1; g.fillStyle = renk(z.n, sss ? 0.5 : 0.95); g.fillRect(-cw / 2 + sek * z.n + 0.5, y1 - 5, Math.max(1.5, sek - 1), 5); });
        if (c.u.olcum.length) { g.fillStyle = R.altin; g.beginPath(); g.moveTo(cw / 2, y1); g.lineTo(cw / 2 - 6, y1); g.lineTo(cw / 2, y1 + 6); g.closePath(); g.fill(); }
      } else { g.fillStyle = renk(c.ayrac, 0.95); g.fillRect(-cw * 0.25, y1 - 6, cw * 0.5, 6); }
      g.restore();
    });
    /* mil */
    g.fillStyle = "#04060c"; g.strokeStyle = "rgba(226,232,244,.6)"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, r0 * 0.55, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx, cy, r0 * 0.18, 0, 7); g.stroke();
  });
  return true;
};

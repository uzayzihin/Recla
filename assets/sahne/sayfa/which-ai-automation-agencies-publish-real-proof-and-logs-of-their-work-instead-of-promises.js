(window.kzSahneSayfa = window.kzSahneSayfa || {})["which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises"] = function (kap, main) {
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
  /* İŞ KAYDI ÇİZELGESİ · feyz: Henry L. Gantt'ın çizelgeleri ("Work, Wages, and Profits", 1910 / 2. baskı 1916): aynı satırda planlanan iş ince çizgi,
     yapılan iş kalın çubuk; söz ile iş yan yana · https://en.wikipedia.org/wiki/Henry_Gantt · https://www.projectmanager.com/blog/henry-gantt-chart-history
     Veri → biçim: her satır = bir birim (okuma sırası), bölümler arası boşluk. Yatay eksen = birimin metni (karakter konumu).
     İnce çizgi = söylenen (metnin tamamı). Kalın çubuk = kanıta bağlanmış kısım: bir önceki Kaynak İzi'nden bu Kaynak İzi'ne kadar olan metin, rengi o izin kimliği.
     Son izden sonra kalan metin ince kalır (kanıtsız söz). Gantt'ın V tarih işareti = ölçüm kaydının konumu (altın); dış bağ = konumunda vurgu çentik.
     Sağdaki bölüm sütunu = bölümde kanıta bağlı metnin oranı (Gantt'ın birikimli çubuğu). SSS satırları soluk. */
  var V = veri(main); isaretle("is-kaydi", V);
  if (!V.birim.length) return true;
  var enUzun = 1; V.birim.forEach(function (u) { enUzun = Math.max(enUzun, u.uzun); });
  calistir(function (o, t) {
    var g = o.g, n = V.birim.length, ara = 0.7, top = n + (V.bolum.length - 1) * ara, rh = o.h / top, sag = Math.max(18, o.w * 0.08), gx0 = o.x0, gw = o.w - sag - 10;
    var sx = function (p) { return gx0 + gw * Math.min(1, p / enUzun); };
    /* gün sütunları: her 50 karakter */
    g.strokeStyle = "rgba(150,170,210,.08)"; g.lineWidth = 1; for (var c = 0; c <= enUzun; c += 50) { g.beginPath(); g.moveTo(sx(c), o.y0); g.lineTo(sx(c), o.y1); g.stroke(); }
    var y = o.y0, say = 0;
    V.bolum.forEach(function (B, bi) {
      if (bi) y += rh * ara;
      var by0 = y, bagli = 0;
      B.birim.forEach(function (u) { say++; var cy = y + rh / 2, f = Math.max(0, Math.min(1, t * 1.6 - say / n * 0.6)), a = u.tur === "sss" ? 0.5 : 1, kal = Math.max(2, Math.min(rh * 0.5, 9));
        var son = Math.min(u.uzun, enUzun) * f;
        g.strokeStyle = "rgba(226,232,244," + 0.45 * a + ")"; g.lineWidth = 1; g.beginPath(); g.moveTo(sx(0), cy); g.lineTo(sx(son), cy); g.stroke();
        var p0 = 0; u.iz.forEach(function (z) { var p1 = Math.max(p0 + 3, z.at); if (p0 < son) { g.fillStyle = renk(z.n, 0.85 * a); g.fillRect(sx(p0), cy - kal / 2, Math.max(1.5, sx(Math.min(p1, son)) - sx(p0) - 1), kal); } bagli += Math.min(p1, u.uzun) - p0; p0 = p1; });
        u.olcum.forEach(function (p) { if (p > son) return; var x = sx(p); g.strokeStyle = R.altin; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 4, cy - kal / 2 - 6); g.lineTo(x, cy - kal / 2 - 1); g.lineTo(x + 4, cy - kal / 2 - 6); g.stroke(); });
        u.dis.forEach(function (p) { if (p > son) return; g.strokeStyle = R.vurgu; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx(p), cy + kal / 2 + 1); g.lineTo(sx(p), cy + kal / 2 + 5); g.stroke(); });
        y += rh; });
      /* birikimli sütun */
      var oran = B.uzun ? Math.min(1, bagli / B.uzun) : 0, h = y - by0 - rh * 0.2, bx = o.x1 - sag;
      g.strokeStyle = "rgba(226,232,244,.35)"; g.lineWidth = 1; g.strokeRect(bx + 0.5, by0 + rh * 0.1 + 0.5, sag - 1, h - 1);
      g.fillStyle = rgba(R.yesil, 0.75); var hh = h * oran * Math.min(1, t * 1.2); g.fillRect(bx + 2, by0 + rh * 0.1 + h - hh, sag - 4, hh);
    });
  });
  return true;
};

(window.kzSahneSayfa = window.kzSahneSayfa || {})["ai-agents-that-run-marketing-and-sales-for-creators-and-influencers"] = function (kap, main) {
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
  /* YONGA · feyz: Intel 4004 yonga yerleşimi (Federico Faggin, 1971; dört bir yanında bağlantı pedleri, ortada işlev blokları)
     · https://www.computerhistory.org/revolution/digital-logic/12/285 · https://en.wikipedia.org/wiki/Intel_4004
     Veri → biçim: kalıp (die) = bu sayfa. Çevredeki ped = birim (paragraf/madde), okuma sırasıyla saat yönünde.
     Ortadaki blok = bölüm, alanı bölümün metin uzunluğuyla orantılı. Bloktaki hücre = o bölümdeki her Kaynak İzi, rengi Kaynak İzi kimliği.
     İz (metal yol) = pedden kendi bölüm bloğuna dik açılı yol, rengi birimin ilk Kaynak İzi kimliği; izsiz birim = soluk yol, içi boş ped.
     Dış bağ = pedden kalıp dışına bağ teli (vurgu). Ölçüm kaydı = pedde altın nokta. SSS birimleri soluk. */
  var V = veri(main); isaretle("yonga", V);
  if (!V.birim.length) return true;
  calistir(function (o, t) {
    var g = o.g, n = V.birim.length;
    var oran = Math.min(1.45, Math.max(0.75, o.w / o.h)), DW = Math.min(o.w, o.h * oran), DH = Math.min(o.h, DW / oran);
    var X = o.x0 + (o.w - DW) / 2, Y = o.y0 + (o.h - DH) / 2;
    /* pedler: çevreye eşit aralık */
    var cevre = 2 * (DW + DH), adim = cevre / n, ped = Math.max(5, Math.min(14, adim * 0.55)), hal = ped * 1.2;
    function cevreYer(p) { p = (p % cevre + cevre) % cevre;
      if (p < DW) return { x: X + p, y: Y, nx: 0, ny: 1 }; p -= DW;
      if (p < DH) return { x: X + DW, y: Y + p, nx: -1, ny: 0 }; p -= DH;
      if (p < DW) return { x: X + DW - p, y: Y + DH, nx: 0, ny: -1 }; p -= DW;
      return { x: X, y: Y + DH - p, nx: 1, ny: 0 }; }
    /* çekirdek: bölüm blokları, uzun kenar boyunca dilim */
    var ic = hal + ped + 10, CX = X + ic, CY = Y + ic, CW = DW - 2 * ic, CH = DH - 2 * ic, top = 0;
    V.bolum.forEach(function (B) { top += B.uzun; });
    var bl = [], acc = 0, yatay = CW >= CH;
    V.bolum.forEach(function (B, i) { var f = B.uzun / top, bosluk = 4;
      bl.push(yatay ? { x: CX + acc * CW + bosluk / 2, y: CY, w: f * CW - bosluk, h: CH } : { x: CX, y: CY + acc * CH + bosluk / 2, w: CW, h: f * CH - bosluk }); acc += f; });
    /* kalıp kenarı */
    g.strokeStyle = R.cizgi; g.lineWidth = 1; g.strokeRect(X + 0.5, Y + 0.5, DW - 1, DH - 1);
    g.strokeStyle = "rgba(150,170,210,.09)"; g.strokeRect(X + hal + ped + 2.5, Y + hal + ped + 2.5, DW - 2 * (hal + ped + 2) - 5, DH - 2 * (hal + ped + 2) - 5);
    /* bloklar */
    bl.forEach(function (b, i) { var B = V.bolum[i], a = Math.min(1, t * 1.6);
      g.fillStyle = "rgba(150,170,210," + (0.05 * a) + ")"; g.fillRect(b.x, b.y, b.w, b.h);
      g.strokeStyle = "rgba(150,170,210," + (0.28 * a) + ")"; g.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
      /* birim başına ince tarama: bloğun içinde birim sayısı kadar yatay çizgi */
      g.strokeStyle = "rgba(150,170,210," + (0.1 * a) + ")";
      for (var j = 1; j <= B.birim.length; j++) { var yy = b.y + b.h * j / (B.birim.length + 1); g.beginPath(); g.moveTo(b.x + 3, yy); g.lineTo(b.x + b.w - 3, yy); g.stroke(); }
      /* Kaynak İzi hücreleri */
      var izler = []; B.birim.forEach(function (u) { u.iz.forEach(function (z) { izler.push(z.n); }); });
      if (!izler.length) return;
      var sut = Math.max(1, Math.round(Math.sqrt(izler.length * b.w / Math.max(1, b.h)))), satir = Math.ceil(izler.length / sut);
      var hw = (b.w - 8) / sut, hh = (b.h - 8) / satir, hs = Math.min(hw, hh) * 0.62;
      izler.forEach(function (k, j) { if (j / izler.length > t * 1.3) return; var cx = b.x + 4 + hw * (j % sut + 0.5), cy = b.y + 4 + hh * (Math.floor(j / sut) + 0.5);
        g.fillStyle = renk(k, 0.85); g.fillRect(cx - hs / 2, cy - hs / 2, hs, hs); });
    });
    /* izler (metal yollar) ve pedler */
    V.birim.forEach(function (u, i) {
      var p = cevreYer(adim * (i + 0.5)), b = bl[u.bolum], sss = u.tur === "sss";
      var px = p.x + p.nx * (hal + ped / 2), py = p.y + p.ny * (hal + ped / 2);
      var serit = 6 + (i % 5) * 3, ax = px + p.nx * (ped / 2 + serit), ay = py + p.ny * (ped / 2 + serit);
      var hx = Math.max(b.x + 3, Math.min(b.x + b.w - 3, ax)), hy = Math.max(b.y + 3, Math.min(b.y + b.h - 3, ay));
      var yol = p.nx === 0 ? [[px, py], [ax, ay], [hx, ay], [hx, hy]] : [[px, py], [ax, ay], [ax, hy], [hx, hy]];
      var uz = 0, parca = []; for (var j = 1; j < yol.length; j++) { var l = Math.abs(yol[j][0] - yol[j - 1][0]) + Math.abs(yol[j][1] - yol[j - 1][1]); parca.push(l); uz += l; }
      var kal = uz * Math.max(0, Math.min(1, t * 1.25 - i / n * 0.25));
      g.beginPath(); g.moveTo(yol[0][0], yol[0][1]);
      for (j = 1; j < yol.length && kal > 0; j++) { var f = Math.min(1, kal / (parca[j - 1] || 1)); g.lineTo(yol[j - 1][0] + (yol[j][0] - yol[j - 1][0]) * f, yol[j - 1][1] + (yol[j][1] - yol[j - 1][1]) * f); kal -= parca[j - 1]; }
      g.strokeStyle = u.iz.length ? renk(u.iz[0].n, sss ? 0.45 : 0.85) : "rgba(226,232,244,.22)"; g.lineWidth = Math.max(1, ped * 0.22); g.stroke();
      if (kal > 0 || t >= 1) { g.fillStyle = u.iz.length ? renk(u.iz[0].n, 0.9) : R.cizgi; g.fillRect(hx - 2, hy - 2, 4, 4); }
      /* ped */
      g.fillStyle = u.iz.length ? "rgba(255,197,61," + (sss ? 0.35 : 0.7) + ")" : "rgba(4,6,12,1)";
      g.fillRect(px - ped / 2, py - ped / 2, ped, ped);
      g.strokeStyle = u.iz.length ? "rgba(255,197,61,.9)" : "rgba(226,232,244,.4)"; g.lineWidth = 1; g.strokeRect(px - ped / 2 + 0.5, py - ped / 2 + 0.5, ped - 1, ped - 1);
      if (u.olcum.length) { g.fillStyle = R.altin; g.beginPath(); g.arc(px, py, ped * 0.18, 0, 7); g.fill(); }
      /* bağ teli: dış bağ */
      if (u.dis.length && t > 0.6) { g.strokeStyle = rgba(R.vurgu, 0.9); g.lineWidth = 1; g.beginPath(); g.moveTo(px - p.nx * ped / 2, py - p.ny * ped / 2); g.lineTo(px - p.nx * (hal + ped), py - p.ny * (hal + ped)); g.stroke(); }
    });
  });
  return true;
};

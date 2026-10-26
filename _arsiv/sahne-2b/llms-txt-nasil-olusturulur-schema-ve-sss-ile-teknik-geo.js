/* llms.txt nasıl oluşturulur · teknik GEO · feyz: Herman Hollerith'in delikli kartı (1890 ABD nüfus sayımı tabülatörü), makinenin okuduğu kayıt
   https://www.computerhistory.org/revolution/story/2 · https://en.wikipedia.org/wiki/Herman_Hollerith
   Veri (sayfanın kendi DOM'u): giriş + bölümlerdeki her birim (p · li · details · pre) okuma sırasıyla kartın bir sütunu.
   Satırlar (kart dili: 12 · 11 · 0 · 1-9): 12 = birimde ölçüm kaydı (small.olcum-iz) · 11 = dış bağ (a[href^=http]) · 0 = site içi bağ ·
   1-9 = Kaynak İzi kimlikleri, sayfada ilk görünme sırasıyla (bu sayfada 8 kimlik). Delik = o birimde o işaret var.
   pre (robots.txt kuralları, JSON-LD örneği: makinenin okuduğu metnin kendisi) sütunu kartta taralı şerit. Bölüm sınırı = ince dikey çizgi.
   Açılışta delikler sütun sütun soldan sağa delinir (kart delme makinesi). Dar ekranda kart dik döner. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "hollerith");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.1, x1: o.W * 0.93, y0: o.H * 0.14, y1: o.H * 0.86 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 16, x1: o.W - 16, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, t); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }

  /* --- veri: sütun = birim --- */
  var sutun = [], sira = [], bolumSinir = [];
  [].slice.call(main.querySelectorAll(".m-yazi-giris, section.bolum")).forEach(function (sec, si) {
    if (si && sutun.length) bolumSinir.push(sutun.length);
    [].slice.call(sec.querySelectorAll("p, li, details, pre")).forEach(function (b) {
      if (b.closest("[data-kova='degil']") || b.matches(".yazan, .aciklama") || b.closest(".hero")) return;
      if (b.tagName !== "DETAILS" && b.parentElement.closest("li, details, pre")) return;
      if (b.tagName === "LI" && b.querySelector("li")) return;
      if (b.textContent.replace(/\s+/g, "").length < 3) return;
      var k = {}; [].slice.call(b.querySelectorAll("code.k[data-k]")).forEach(function (x) { var id = x.getAttribute("data-k"); if (sira.indexOf(id) < 0) sira.push(id); k[id] = 1; });
      sutun.push({ pre: b.tagName === "PRE", olcum: !!b.querySelector("small.olcum-iz"), dis: !!b.querySelector("a[href^='http']"), ic: !!b.querySelector("a[href^='/']"), k: k });
    });
  });
  if (!sutun.length) { kap.setAttribute("data-veri", "yok"); return true; }
  var SATIR = 12; /* 12, 11, 0, 1..9 */
  function delik(s, r) { if (r === 0) return s.olcum ? 3 : 0; if (r === 1) return s.dis ? 2 : 0; if (r === 2) return s.ic ? 4 : 0; var id = sira[r - 3]; return id && s.k[id] ? 1 : 0; }
  var dsay = 0; sutun.forEach(function (s) { for (var r = 0; r < SATIR; r++) if (delik(s, r)) dsay++; });
  kap.setAttribute("data-veri", sutun.length + " sütun · " + sira.length + " iz satırı" + (sira.length > 9 ? " (9 üstü kart dışı)" : "") + " · " + dsay + " delik · " + sutun.filter(function (s) { return s.pre; }).length + " pre");
  var RENK = { 1: "242,244,248", 2: "92,158,255", 3: "255,197,61", 4: "52,199,89" };

  calistir(function (o, t) {
    var B = bant(o), bw = B.x1 - B.x0, bh = B.y1 - B.y0, dik = o.mobil && bh > bw * 0.9;
    /* kart oranı 7 3/8 × 3 1/4 inç ≈ 2.27 */
    var uzun = dik ? bh : bw, kisa = dik ? bw : bh, Lc = Math.min(uzun, kisa * 2.27), Kc = Lc / 2.27;
    if (Kc > kisa) { Kc = kisa; Lc = Kc * 2.27; }
    g.clearRect(0, 0, o.W, o.H); g.save();
    var cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; g.translate(cx, cy); if (dik) g.rotate(Math.PI / 2); g.translate(-Lc / 2, -Kc / 2);
    /* kart gövdesi: sol üst köşe kesik */
    var kes = Kc * 0.12; g.beginPath(); g.moveTo(kes, 0); g.lineTo(Lc - 6, 0); g.quadraticCurveTo(Lc, 0, Lc, 6); g.lineTo(Lc, Kc - 6); g.quadraticCurveTo(Lc, Kc, Lc - 6, Kc); g.lineTo(6, Kc); g.quadraticCurveTo(0, Kc, 0, Kc - 6); g.lineTo(0, kes); g.closePath();
    g.fillStyle = "rgba(226,232,244,.11)"; g.fill(); g.strokeStyle = "rgba(150,170,210,.38)"; g.lineWidth = 1; g.stroke();
    var px = Lc * 0.04, py = Kc * 0.08, cw = (Lc - 2 * px) / sutun.length, rh = (Kc - 2 * py) / SATIR;
    /* pre sütunları: taralı şerit */
    sutun.forEach(function (s, i) { if (!s.pre) return; var x = px + i * cw; g.fillStyle = "rgba(150,170,210,.12)"; g.fillRect(x, py - rh * 0.3, cw, Kc - 2 * py + rh * 0.6);
      g.strokeStyle = "rgba(150,170,210,.22)"; g.lineWidth = 0.8; for (var yy = py - rh * 0.3; yy < Kc - py + rh * 0.3; yy += 5) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + cw, yy + 3); g.stroke(); } });
    /* bölüm sınırları */
    g.strokeStyle = "rgba(150,170,210,.3)"; g.lineWidth = 1; bolumSinir.forEach(function (b) { var x = px + b * cw; g.beginPath(); g.moveTo(x, py * 0.5); g.lineTo(x, Kc - py * 0.5); g.stroke(); });
    /* 12 · 11 bölge çizgisi (0 satırının üstü) */
    g.strokeStyle = "rgba(150,170,210,.2)"; g.beginPath(); g.moveTo(px, py + 2 * rh); g.lineTo(Lc - px, py + 2 * rh); g.stroke();
    var delinen = sutun.length * t;
    sutun.forEach(function (s, i) {
      for (var r = 0; r < SATIR; r++) {
        var x = px + (i + 0.5) * cw, y = py + (r + 0.5) * rh, v = delik(s, r);
        if (!v || i >= delinen) { g.fillStyle = "rgba(226,232,244,.16)"; g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2); continue; }
        var hw = Math.max(1.6, cw * 0.56), hh = Math.max(2.4, rh * 0.62);
        g.fillStyle = "#04060c"; g.fillRect(x - hw / 2, y - hh / 2, hw, hh);
        g.strokeStyle = "rgba(" + RENK[v] + ",.9)"; g.lineWidth = 1; g.strokeRect(x - hw / 2 + 0.5, y - hh / 2 + 0.5, hw - 1, hh - 1);
      }
    });
    g.restore();
  });
  return true;
};

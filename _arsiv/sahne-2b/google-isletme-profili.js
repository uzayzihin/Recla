/* Google işletme profili · feyz: John Snow, Broad Street kolera haritası (1854 salgını, 1855 baskı): adrese yığılmış çubuklar + pompalar
   https://exhibits.lib.lehigh.edu/exhibits/show/data_visualization/science/snow · https://en.wikipedia.org/wiki/1854_Broad_Street_cholera_outbreak
   Veri (sayfanın kendi DOM'u): giriş + her section.bolum = bir sokak; sokaktaki iddia birimlerinin (p · li · details; data-kova="degil",
   yazan/açıklama satırı hariç) her cümlesi = bir ev (parsel), okuma sırasıyla; Kaynak İzi kendinden önceki cümlenin evine yazılır. Evin önüne o birimdeki her Kaynak İzi için bir çubuk yığılır (Snow'un ölüm
   çubukları gibi); çubuk rengi izin kaynağı. Her kaynak bir pompa: onu anan evlerin ağırlık merkezine konur, en çok anılan kaynak altın.
   İzsiz ev = yalnız kapı noktası. Sokakların açısı ve yeri sabit yerleşim (anlam taşımaz); sokak sırası, ev sırası ve çubuk sayısı gerçek. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["google-isletme-profili"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "snow");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.1, x1: o.W * 0.92, y0: o.H * 0.14, y1: o.H * 0.86 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 16, x1: o.W - 16, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, 1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }

  /* --- veri: sokak = bölüm, ev = birim, çubuk = Kaynak İzi --- */
  var sokak = [], say = {};
  [].slice.call(main.querySelectorAll(".m-yazi-giris, section.bolum")).forEach(function (sec) {
    var ev = [];
    [].slice.call(sec.querySelectorAll("p, li, details")).forEach(function (b) {
      if (b.closest("[data-kova='degil']") || b.matches(".yazan, .aciklama") || b.closest(".hero")) return;
      if (b.tagName !== "DETAILS" && b.parentElement.closest("li, details")) return;
      if (b.tagName === "LI" && b.querySelector("li")) return;
      if (b.textContent.replace(/\s+/g, "").length < 3) return;
      /* birim cümlelere bölünür (ev = cümle); Kaynak İzi kendinden önceki son cümlenin evine yazılır */
      var cum = [], kapali = true, w = d.createTreeWalker(b, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      for (var nd = w.currentNode; nd; nd = w.nextNode()) {
        if (nd.nodeType === 1) { if (nd.matches("code.k[data-k]") && cum.length) { var x = nd.getAttribute("data-k"); cum[cum.length - 1].push(x); say[x] = (say[x] || 0) + 1; } continue; }
        if (nd.parentElement.closest("code.k, small.olcum-iz")) continue;
        for (var ci = 0, v = nd.nodeValue; ci < v.length; ci++) { var ch = v[ci];
          if (kapali && /[A-Za-zÇĞİÖŞÜÂçğıöşüâ0-9]/.test(ch)) { cum.push([]); kapali = false; }
          else if (/[.!?]/.test(ch) && /\s|$/.test(v[ci + 1] || "")) kapali = true; }
      }
      cum.forEach(function (c2) { ev.push(c2); });
    });
    if (ev.length) sokak.push(ev);
  });
  var kaynak = Object.keys(say).sort(function (a, b) { return say[b] - say[a]; });
  if (!sokak.length) { kap.setAttribute("data-veri", "yok"); return true; }
  var RENK = ["255,197,61", "92,158,255", "52,199,89", "224,122,87", "226,232,244"];
  function renk(k) { return RENK[Math.min(kaynak.indexOf(k), RENK.length - 1)]; }
  var topEv = sokak.reduce(function (a, s) { return a + s.length; }, 0);
  kap.setAttribute("data-veri", sokak.length + " sokak · " + topEv + " ev · " + kaynak.length + " pompa · çubuk " + kaynak.map(function (k) { return say[k]; }).join("+"));

  /* sabit sokak yerleşimi (anlamsız): çift sıra yatay, tek sıra dikey, hafif eğik */
  var EGIM = [-0.07, 0.05, 0.04, -0.05, 0.08, -0.03, 0.06, -0.06];
  calistir(function (o, t) {
    var B = bant(o), W = B.x1 - B.x0, H = B.y1 - B.y0, n = sokak.length, yat = [], dik = [];
    sokak.forEach(function (_, i) { (i % 2 ? dik : yat).push(i); });
    g.clearRect(0, 0, o.W, o.H);
    var evler = [], sira = 0;
    sokak.forEach(function (ev, i) {
      var yatay = i % 2 === 0, idx = (yatay ? yat : dik).indexOf(i), adet = (yatay ? yat : dik).length, a = EGIM[i % EGIM.length];
      var cx, cy, L, ang;
      if (yatay) { cy = B.y0 + H * (idx + 0.5) / adet; cx = B.x0 + W / 2; L = W * 0.96; ang = a; }
      else { cx = B.x0 + W * (idx + 1) / (adet + 1); cy = B.y0 + H / 2; L = H * 0.96; ang = Math.PI / 2 + a; }
      var ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux; if (yatay) { nx = uy; ny = -ux; }
      /* sokak: iki ince kaldırım çizgisi */
      g.strokeStyle = "rgba(150,170,210,.2)"; g.lineWidth = 1;
      [-4, 4].forEach(function (s) { g.beginPath(); g.moveTo(cx - ux * L / 2 + nx * s, cy - uy * L / 2 + ny * s); g.lineTo(cx + ux * L / 2 + nx * s, cy + uy * L / 2 + ny * s); g.stroke(); });
      var cep = Math.min(L * 0.9 / ev.length, 30), bas = -cep * (ev.length - 1) / 2;
      ev.forEach(function (k, j) { var px = cx + ux * (bas + j * cep) + nx * 7, py = cy + uy * (bas + j * cep) + ny * 7; evler.push({ x: px, y: py, k: k, ux: ux, uy: uy, nx: nx, ny: ny, w: Math.max(3, cep * 0.72), sira: sira++ }); });
    });
    /* çubuklar: evin önüne, sokağa dik yığılır */
    evler.forEach(function (e) {
      if (e.sira / topEv > t * 1.1) return;
      /* parsel: evin cephesi (ince dikdörtgen) */
      g.strokeStyle = "rgba(150,170,210,.16)"; g.lineWidth = 1; g.beginPath();
      [[-1, 0], [1, 0], [1, -1], [-1, -1], [-1, 0]].forEach(function (p, pi) { var x = e.x - e.nx * 2 + e.ux * p[0] * e.w * 0.62 - e.nx * p[1] * 12, y = e.y - e.ny * 2 + e.uy * p[0] * e.w * 0.62 - e.ny * p[1] * 12; if (pi) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      if (!e.k.length) return;
      e.k.forEach(function (k, q) { var bx = e.x + e.nx * (2 + q * 4.2), by = e.y + e.ny * (2 + q * 4.2);
        g.strokeStyle = "rgba(" + renk(k) + ",.95)"; g.lineWidth = 2.8; g.beginPath(); g.moveTo(bx - e.ux * e.w / 2, by - e.uy * e.w / 2); g.lineTo(bx + e.ux * e.w / 2, by + e.uy * e.w / 2); g.stroke(); });
    });
    /* pompalar: kaynağı anan evlerin ağırlık merkezi */
    if (t > 0.5) kaynak.forEach(function (k, ki) {
      var sx = 0, sy = 0, m = 0; evler.forEach(function (e) { var c2 = e.k.filter(function (x) { return x === k; }).length; sx += e.x * c2; sy += e.y * c2; m += c2; }); if (!m) return;
      var px = sx / m, py = sy / m, r = 3 + Math.sqrt(m) * (ki ? 0.9 : 1.3), a = Math.min(1, (t - 0.5) / 0.5);
      g.fillStyle = "#04060c"; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
      g.strokeStyle = "rgba(" + renk(k) + "," + a + ")"; g.lineWidth = ki ? 1.3 : 2; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke();
      g.fillStyle = "rgba(" + renk(k) + "," + a + ")"; g.beginPath(); g.arc(px, py, 1.6, 0, 7); g.fill();
    });
  });
  return true;
};

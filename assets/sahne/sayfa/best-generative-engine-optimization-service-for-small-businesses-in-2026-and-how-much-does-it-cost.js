/* Best GEO service for small businesses in 2026, cost · feyz: Otto ve Marie Neurath, Gerd Arntz, Isotype (Viyana resimli istatistik yöntemi, 1925-1934)
   https://en.wikipedia.org/wiki/Isotype_(picture_language) · https://isotype.univie.ac.at/en/abstract
   Veri (sayfanın kendi DOM'u): "What Recla did on its own site" paragrafı: "Baseline: ... Claude 0/11, ChatGPT 0/11 ..." (6 motor × 11 soru),
   "Work: llms.txt, machine-readable tags and these answer pages." (3 iş), "Result: not measured yet."
   Biçim (Isotype kuralı: büyüklük değil, aynı boy işaretin tekrarı): Taban = motor başına bir sıra, soru başına bir cevap balonu;
   motor o soruda işletmeyi andıysa balon altın, anmadıysa soluk (ölçümde 66'nın 66'sı soluk). Yapılan iş = iş başına bir sayfa işareti (yeşil).
   Sonuç = ölçülmediği için boş sıra: yalnız kesikli yer, işaret yok. Fiyat rakamı sayfada yok; sahnede de yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "isotype");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.1, x1: o.W * 0.92, y0: o.H * 0.16, y1: o.H * 0.84 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 16, x1: o.W - 16, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, t); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }
  function metin(el) { var k = el.cloneNode(true); k.querySelectorAll("code.k, small.olcum-iz").forEach(function (x) { x.remove(); }); return k.textContent.replace(/\s+/g, " ").trim(); }

  /* --- veri --- */
  var taban = [], is = [], sonuc = null;
  [].slice.call(main.querySelectorAll("section.bolum p")).forEach(function (p) {
    var m = metin(p); if (!/Baseline:/.test(m)) return;
    var r = /(Claude|ChatGPT|Perplexity|Gemini|Google's AI Mode|AI Overviews)\s+(\d+)\/(\d+)/g, x; while ((x = r.exec(m))) taban.push({ an: +x[2], soru: +x[3] });
    var w = m.match(/Work:\s*(.+?)\.(?:\s+[A-Z]|\s*$)/); if (w) is = w[1].split(/,\s*(?:and\s+)?|\s+and\s+/).filter(function (s) { return s.trim(); });
    var rs = m.match(/Result:\s*([^.]+)\./); if (rs) sonuc = /not measured/.test(rs[1]) ? "olculmedi" : rs[1];
  });
  if (!taban.length && !is.length) { kap.setAttribute("data-veri", "yok"); return true; }
  var enSoru = Math.max.apply(null, taban.map(function (b) { return b.soru; }).concat([is.length, 1]));
  kap.setAttribute("data-veri", "taban " + taban.length + "×" + enSoru + " anılma " + taban.reduce(function (a, b) { return a + b.an; }, 0) + " · iş " + is.length + " · sonuç " + (sonuc || "—"));

  function balon(x, y, s) { var w = s * 0.78, h = s * 0.56, r = h * 0.3, x0 = x - w / 2, y0 = y - h / 2 - s * 0.06;
    g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x0 + w - r, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); g.lineTo(x0 + w, y0 + h - r); g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    g.lineTo(x0 + w * 0.42, y0 + h); g.lineTo(x0 + w * 0.2, y0 + h + s * 0.2); g.lineTo(x0 + w * 0.24, y0 + h); g.lineTo(x0 + r, y0 + h); g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath(); g.fill(); }
  function sayfa(x, y, s) { var w = s * 0.58, h = s * 0.76, k = w * 0.32, x0 = x - w / 2, y0 = y - h / 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w - k, y0); g.lineTo(x0 + w, y0 + k); g.lineTo(x0 + w, y0 + h); g.lineTo(x0, y0 + h); g.closePath(); g.fill();
    g.fillStyle = "#04060c"; g.beginPath(); g.moveTo(x0 + w - k, y0); g.lineTo(x0 + w - k, y0 + k); g.lineTo(x0 + w, y0 + k); g.closePath(); g.fill();
    g.fillRect(x0 + w * 0.18, y0 + h * 0.45, w * 0.64, Math.max(1, s * 0.05)); g.fillRect(x0 + w * 0.18, y0 + h * 0.62, w * 0.5, Math.max(1, s * 0.05)); }

  calistir(function (o, t) {
    var B = bant(o), satir = taban.length + 2, araSay = 2, s = Math.min((B.x1 - B.x0) / (enSoru + 0.4), (B.y1 - B.y0) / (satir + araSay * 0.8), o.mobil ? 30 : 44);
    var genis = s * enSoru, x0 = (B.x0 + B.x1) / 2 - genis / 2, yuk = s * (satir + araSay * 0.8), y = (B.y0 + B.y1) / 2 - yuk / 2;
    g.clearRect(0, 0, o.W, o.H);
    var toplam = taban.reduce(function (a, b) { return a + b.soru; }, 0) + is.length, n = 0, goster = toplam * Math.min(1, t * 1.15);
    taban.forEach(function (b) { for (var q = 0; q < b.soru; q++) { if (n++ >= goster) return; g.fillStyle = q < b.an ? "rgba(255,197,61,1)" : "rgba(226,232,244,.3)"; balon(x0 + (q + 0.5) * s, y + s / 2, s); } y += s; });
    y += s * 0.8;
    is.forEach(function (_, i) { if (n++ >= goster) return; g.fillStyle = "rgba(52,199,89,.95)"; sayfa(x0 + (i + 0.5) * s, y + s / 2, s); });
    y += s * 1.8;
    if (sonuc && t > 0.7) { var a = Math.min(1, (t - 0.7) / 0.3); g.setLineDash([4, 5]); g.strokeStyle = "rgba(226,232,244," + (0.45 * a) + ")"; g.lineWidth = 1.2;
      if (sonuc === "olculmedi") g.strokeRect(x0 + 2.5, y + 2.5, genis - 5, s - 5); g.setLineDash([]); }
  });
  return true;
};

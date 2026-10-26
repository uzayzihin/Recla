/* ChatGPT, Claude, Gemini, Perplexity'de nasıl görünürüm · feyz: Barrett Lyon, The Opte Project (2003), internetin yol haritası
   https://www.opte.org · https://www.moma.org/collection/works/110263
   Veri (sayfanın kendi DOM'u): "Motor motor" maddelerindeki tarayıcı adları (arama robotu / eğitim robotu ayrımı aynı cümleden),
   "farklı adres gördü" cümlesindeki adres sayıları (Claude 514 · ChatGPT 339 · Perplexity 210), "0/11" anılma sayıları.
   Biçim: ortada site. Her motor bir düğüm; arama robotları siteye uzanan mavi kol, eğitim robotları soluk kısa kol.
   Motorun gördüğü HER adres düğümden dışarı tek kıl çizgi (Opte demeti); adres sayısı yazmayan motorda demet yok.
   Anılma > 0 olan motordan siteye dönüş çizgisi çizilir; hepsi 0 olduğu için hiç dönüş çizgisi yok, site halkası boş.
   Kıl çizgilerin açı ve boyu sabit tohumlu sözde rastgele: anlam taşımaz, yalnız sayı (çizgi adedi) gerçek. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["chatgpt-claude-gemini-perplexity-de-nasil-gorunurum"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "opte");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.06, x1: o.W * 0.94, y0: o.H * 0.12, y1: o.H * 0.88 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 12, x1: o.W - 12, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, 1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }
  function metin(el) { var k = el.cloneNode(true); k.querySelectorAll("code.k, small.olcum-iz").forEach(function (x) { x.remove(); }); return k.textContent.replace(/\s+/g, " ").trim(); }

  /* --- veri --- */
  var MOTOR = [["ChatGPT", "52,199,89"], ["Claude", "224,122,87"], ["Perplexity", "92,158,255"], ["Gemini", "255,197,61"]];
  var BOT = /\b(?:[A-Z][A-Za-z]*-)?[A-Z][A-Za-z]*Bot\b|\b[A-Z][A-Za-z]*-(?:User|Extended)\b/g;
  var dugum = [];
  [].slice.call(main.querySelectorAll("section.bolum li")).forEach(function (li) {
    var m = metin(li), bas = m.split(":")[0]; if (bas.length > 30) return;
    var mo = null; MOTOR.forEach(function (x) { if (!mo && bas.indexOf(x[0]) >= 0) mo = x; }); if (!mo) return;
    var botlar = [], gor = {};
    m.split(/[,;.]/).forEach(function (p) { (p.match(BOT) || []).forEach(function (b) { if (gor[b]) return; gor[b] = 1; botlar.push({ ad: b, egitim: /eğitim/.test(p) && !/kullanılmaz/.test(p) }); }); });
    if (botlar.length) dugum.push({ ad: mo[0], renk: mo[1], bot: botlar, adres: 0, anilma: null });
  });
  var tum = metin(main);
  (tum.match(/[^.]*farklı adres[^.]*/g) || []).forEach(function (cm) { var r = /(ChatGPT|Claude|Perplexity|Gemini)\s+(\d{2,})(?![\d\/])/g, x; while ((x = r.exec(cm))) dugum.forEach(function (n) { if (n.ad === x[1] && !n.adres) n.adres = +x[2]; }); });
  var r2 = /(ChatGPT|Claude|Perplexity|Gemini)\s+(\d+)\/(\d+)/g, y; while ((y = r2.exec(tum))) dugum.forEach(function (n) { if (n.ad === y[1]) n.anilma = Math.max(n.anilma || 0, +y[2]); });
  if (!dugum.length) { kap.setAttribute("data-veri", "yok"); return true; }
  kap.setAttribute("data-veri", dugum.map(function (n) { return n.ad + " " + n.bot.length + " robot · " + n.adres + " adres · anılma " + n.anilma; }).join(" | "));

  /* sabit tohumlu demet (anlamsız biçim, sayı gerçek) */
  function tohum(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  dugum.forEach(function (n, i) { var R = tohum(1009 + i * 7919), dal = n.adres ? Math.max(1, Math.round(Math.sqrt(n.adres))) : 0, k = [];
    for (var j = 0; j < dal; j++) k.push({ a: (R() - 0.5) * 1.5, l: 0.35 + R() * 0.3, yap: [] });
    for (j = 0; j < n.adres; j++) { var b = k[j % dal]; b.yap.push({ a: (R() - 0.5) * 0.9, l: 0.25 + R() * 0.75 }); }
    n.demet = k; });

  calistir(function (o, t) {
    var B = bant(o), cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2, R = Math.min(B.x1 - B.x0, B.y1 - B.y0) / 2;
    g.clearRect(0, 0, o.W, o.H);
    var n = dugum.length;
    dugum.forEach(function (nd, i) {
      var aci = -Math.PI * 0.75 + i * (2 * Math.PI / n), hr = R * 0.36, hx = cx + hr * Math.cos(aci), hy = cy + hr * Math.sin(aci) * 0.92;
      nd.x = hx; nd.y = hy;
      /* demet: her adres bir kıl */
      var dis = aci, uz = R * 0.62;
      g.lineWidth = 0.55;
      nd.demet.forEach(function (b) {
        var ba = dis + b.a, bx = hx + Math.cos(ba) * uz * b.l * 0.6 * t, by = hy + Math.sin(ba) * uz * b.l * 0.6 * t;
        g.strokeStyle = "rgba(" + nd.renk + ",.5)"; g.beginPath(); g.moveTo(hx, hy); g.lineTo(bx, by); g.stroke();
        g.strokeStyle = "rgba(" + nd.renk + ",.26)";
        b.yap.forEach(function (y) { var ya = ba + y.a, L = uz * y.l * 0.7 * t; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(ya) * L, by + Math.sin(ya) * L); g.stroke(); });
      });
      /* robot kolları: arama robotu siteye uzanır (mavi), eğitim robotu kısa soluk kol */
      nd.bot.forEach(function (b, j) {
        var sap = (j - (nd.bot.length - 1) / 2) * 5, nx = -Math.sin(aci) * sap, ny = Math.cos(aci) * sap;
        var hedef = b.egitim ? 0.42 : 1, ex = hx + (cx - hx) * hedef * t, ey = hy + (cy - hy) * hedef * t;
        g.strokeStyle = b.egitim ? "rgba(226,232,244,.3)" : "rgba(92,158,255,.85)"; g.lineWidth = b.egitim ? 1 : 1.4;
        g.beginPath(); g.moveTo(hx + nx, hy + ny); g.lineTo(ex + nx * (1 - hedef * 0.8), ey + ny * (1 - hedef * 0.8)); g.stroke();
      });
      /* anılma > 0 ise siteden geri dönüş: altın yay (ölçümde hepsi 0, çizilmez) */
      if (nd.anilma > 0) { g.strokeStyle = "rgba(255,197,61,.9)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo((cx + hx) / 2 + 20, (cy + hy) / 2 - 20, hx, hy); g.stroke(); }
      g.fillStyle = "#04060c"; g.beginPath(); g.arc(hx, hy, 4.2, 0, 7); g.fill();
      g.strokeStyle = "rgba(" + nd.renk + ",1)"; g.lineWidth = 1.6; g.beginPath(); g.arc(hx, hy, 4.2, 0, 7); g.stroke();
    });
    /* site: içi boş halka (hiçbir motor anmadı) */
    g.fillStyle = "#04060c"; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill();
    g.strokeStyle = "rgba(242,244,248,.9)"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.stroke();
    g.fillStyle = "rgba(242,244,248,.9)"; g.beginPath(); g.arc(cx, cy, 1.6, 0, 7); g.fill();
  });
  return true;
};

/* What is an LLM, how do ChatGPT and Claude decide which companies to recommend · feyz: Matthew H. P. R. Sankey, buhar makinesinin ısıl verimi
   akış çizimi (Kennedy & Sankey, Minutes of Proc. ICE 134, 1898): enerji soldan girer, kayıplar yol boyunca aşağı ayrılır.
   https://en.wikipedia.org/wiki/Sankey_diagram · https://en.wikipedia.org/wiki/Matthew_Henry_Phineas_Riall_Sankey
   Veri (sayfanın kendi DOM'u): "What Recla measured" bölümü: "Distinct addresses ... Claude 514, ChatGPT 339, Perplexity 210",
   "Answers that named firms: Claude 12/12, ChatGPT 9/12, Perplexity 9/12", "Claude 0/11, ChatGPT 0/11, Perplexity 0/11".
   Biçim: soldan her motor bir akış; giriş kalınlığı = motorun okuduğu farklı adres sayısı. Akış daralır ve soru başına bir ince tele
   (12) bölünür; firma saymayan cevaplar Sankey'in kayıp kolu gibi aşağı ayrılıp söner. Firma sayan teller sağa sürer; marka adı geçmeyen
   sorularda Recla'yı anan tel sayısı kadar tel sağdaki Recla düğümüne ulaşır (ölçümde 0: hepsi düğümden önce kayıp koluna döner, düğüm boş).
   Hangi telin hangi soru olduğu sayfada yok: teller sayı taşır, soru kimliği taşımaz. İki aşamanın ölçeği ayrıdır (adres / cevap). */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["what-is-an-llm-and-how-do-chatgpt-and-claude-decide-which-companies-to-recommend"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "sankey");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.08, x1: o.W * 0.92, y0: o.H * 0.16, y1: o.H * 0.84 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 14, x1: o.W - 14, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, 1 - Math.pow(1 - t, 2)); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }
  function metin(el) { var k = el.cloneNode(true); k.querySelectorAll("code.k, small.olcum-iz").forEach(function (x) { x.remove(); }); return k.textContent.replace(/\s+/g, " ").trim(); }

  /* --- veri --- */
  var RENK = { Claude: "224,122,87", ChatGPT: "52,199,89", Perplexity: "92,158,255", Gemini: "255,197,61" };
  var mo = {}, sira = [];
  function al(ad) { if (!mo[ad]) { mo[ad] = { ad: ad, adres: null, firma: null, soru: null, anma: null, nb: null }; sira.push(ad); } return mo[ad]; }
  [].slice.call(main.querySelectorAll("section.bolum:not(.sss) p")).forEach(function (p) {
    metin(p).split(/(?<=\.)\s+/).forEach(function (cm) { var r, x;
      if (/addresses/.test(cm)) { r = /(Claude|ChatGPT|Perplexity|Gemini)\s+(\d+)(?![\d\/])/g; while ((x = r.exec(cm))) al(x[1]).adres = +x[2]; }
      else if (/named firms/.test(cm)) { r = /(Claude|ChatGPT|Perplexity|Gemini)\s+(\d+)\/(\d+)/g; while ((x = r.exec(cm))) { al(x[1]).firma = +x[2]; mo[x[1]].soru = +x[3]; } }
      else if (/not named|don't contain/.test(cm)) { r = /(Claude|ChatGPT|Perplexity|Gemini)\s+(\d+)\/(\d+)/g; while ((x = r.exec(cm))) { al(x[1]).anma = +x[2]; mo[x[1]].nb = +x[3]; } }
    });
  });
  var akis = sira.map(function (a) { return mo[a]; }).filter(function (m) { return m.adres != null && m.soru != null; });
  if (!akis.length) { kap.setAttribute("data-veri", "yok"); return true; }
  kap.setAttribute("data-veri", akis.map(function (m) { return m.ad + " " + m.adres + " adres · " + m.firma + "/" + m.soru + " firma · Recla " + m.anma + "/" + m.nb; }).join(" | "));

  calistir(function (o, t) {
    var B = bant(o), W = B.x1 - B.x0, H = B.y1 - B.y0, top = akis.reduce(function (a, m) { return a + m.adres; }, 0);
    var xa = B.x0, xb = B.x0 + W * 0.36, xc = B.x0 + W * 0.74, xd = B.x1 - 10, n = akis.length;
    var dilim = H / n, kal = Math.min(dilim * 0.82, H * 0.62 * 1), olcek = (H * 0.66) / top, tel = Math.max(1.4, Math.min(3, dilim * 0.5 / 14)), ara = tel * 0.9;
    var ry = (B.y0 + B.y1) / 2;
    g.clearRect(0, 0, o.W, o.H);
    g.save(); g.beginPath(); g.rect(0, 0, xa + (xd - xa + 40) * t, o.H); g.clip();
    /* Recla düğümü (önce: teller üstüne biner) */
    var ulasan = 0;
    akis.forEach(function (m, i) {
      var cy = B.y0 + dilim * (i + 0.5), h = m.adres * olcek, rk = RENK[m.ad] || "226,232,244";
      var dem = m.soru * tel + (m.soru - 1) * ara, by0 = cy - dem / 2;
      /* giriş akışı → huni: adres kalınlığından tel demetine */
      g.fillStyle = "rgba(" + rk + ",.30)"; g.beginPath();
      g.moveTo(xa, cy - h / 2); g.bezierCurveTo((xa + xb) / 2, cy - h / 2, (xa + xb) / 2, by0, xb, by0);
      g.lineTo(xb, by0 + dem); g.bezierCurveTo((xa + xb) / 2, by0 + dem, (xa + xb) / 2, cy + h / 2, xa, cy + h / 2); g.closePath(); g.fill();
      g.fillStyle = "rgba(" + rk + ",.9)"; g.fillRect(xa, cy - h / 2, 2, h);
      /* teller: kayıp kolları eş merkezli çeyrek yaylarla aşağı ayrılır (Sankey kayıp kolu), ucunda ok */
      function kayip(x, ys, al) { if (!ys.length) return; var yc = ys[ys.length - 1] + 10;
        ys.forEach(function (y) { var r = yc - y; g.strokeStyle = "rgba(" + rk + "," + al + ")"; g.lineWidth = tel; g.beginPath(); g.moveTo(x, y); g.arc(x, yc, r, -Math.PI / 2, 0); g.lineTo(x + r, yc + 10); g.stroke();
          g.fillStyle = "rgba(" + rk + "," + al + ")"; g.beginPath(); g.moveTo(x + r - tel * 1.3, yc + 10); g.lineTo(x + r + tel * 1.3, yc + 10); g.lineTo(x + r, yc + 10 + tel * 2.4); g.fill(); }); }
      g.lineCap = "butt";
      var yk = [], yr = [], ya = [];
      for (var q = 0; q < m.soru; q++) { var y = by0 + q * (tel + ara) + tel / 2, firma = q < m.firma; (firma ? (q < (m.anma || 0) ? ya : yr) : yk).push(y);
        g.strokeStyle = "rgba(" + rk + "," + (firma ? 0.9 : 0.45) + ")"; g.lineWidth = tel; g.beginPath(); g.moveTo(xb, y); g.lineTo(firma ? xc : xb + W * 0.06, y); g.stroke(); }
      kayip(xb + W * 0.06, yk, 0.45); kayip(xc, yr, 0.9);
      ya.forEach(function (y) { g.strokeStyle = "rgba(" + rk + ",.9)"; g.lineWidth = tel; g.beginPath(); g.moveTo(xc, y); g.bezierCurveTo((xc + xd) / 2, y, (xc + xd) / 2, ry, xd - 8, ry); g.stroke(); ulasan++; });
    });
    g.fillStyle = "#04060c"; g.beginPath(); g.arc(xd, ry, 7, 0, 7); g.fill();
    g.strokeStyle = ulasan ? "rgba(255,197,61,1)" : "rgba(242,244,248,.85)"; g.lineWidth = 1.6; g.beginPath(); g.arc(xd, ry, 7, 0, 7); g.stroke();
    g.restore();
  });
  return true;
};

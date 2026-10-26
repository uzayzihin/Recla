/* GEO nedir, AEO farkı · feyz: Charles ve Ray Eames, Powers of Ten (1977; Kees Boeke, Cosmic View 1957)
   https://www.eamesoffice.com/the-work/powers-of-ten/ · https://en.wikipedia.org/wiki/Powers_of_Ten_(film_series)
   Veri (sayfanın kendi DOM'u): "GEO, AEO ve SEO: üç ayrı iş" maddeleri (SEO · AEO · GEO sırası ve Recla maddesindeki "inşa ediliyor"),
   "X robotun adıyla Y sayfaya gönderilen Z deneme isteğinin W'sinde ... HTTP 200" (8 · 4 · 32 · 32), "N hedef sorunun hiçbirinin sitede
   kendi sayfası yoktu" (12 · 0), "Motor 0/11" satırları (6 motor).
   Biçim: Eames'in iç içe çerçeveleri; her çerçeve bir öncekinin içine yakınlaşır, köşeler ince çizgiyle bağlanır.
   Dış çerçeve SEO (bulunabilirlik): robot × sayfa ızgarası, açılan istek = dolu yeşil hücre.
   Orta çerçeve AEO (soruya hazır cevap): hedef soru başına kare, kendi sayfası olan = dolu (ölçümde 0).
   İç çerçeve GEO (adıyla anılma): motor × soru noktaları, anılan = altın (ölçümde 0); Recla maddesi "inşa ediliyor" dediği için kesikli. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["geo-nedir-generative-engine-optimization-ve-aeo-farki"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "eames");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.1, x1: o.W * 0.92, y0: o.H * 0.13, y1: o.H * 0.87 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 18 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 16, x1: o.W - 16, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, 1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }
  function metin(el) { var k = el.cloneNode(true); k.querySelectorAll("code.k, small.olcum-iz").forEach(function (x) { x.remove(); }); return k.textContent.replace(/\s+/g, " ").trim(); }

  /* --- veri --- */
  var tum = metin(main);
  var terim = []; [].slice.call(main.querySelectorAll("section.bolum li")).forEach(function (li) { var m = metin(li), x = m.match(/^(SEO|AEO|GEO):/); if (x && terim.indexOf(x[1]) < 0) terim.push(x[1]); });
  var insa = /inşa ediliyor/.test(tum);
  var rb = tum.match(/(\d+)'\S* adıyla (\d+) sayfaya gönderilen (\d+) deneme isteğinin (\d+)/), robot = rb ? { r: +rb[1], s: +rb[2], n: +rb[3], ok: +rb[4] } : null;
  var hs = tum.match(/(\d+) hedef sorunun hiçbirinin/), hedef = hs ? { n: +hs[1], sayfa: 0 } : null;
  var motor = [], gor = {}; [].slice.call(main.querySelectorAll("section.bolum:not(.sss) p")).forEach(function (p) { var r = /(Claude|ChatGPT|Perplexity|Gemini|yapay zekâ modu|yapay zekâ özeti)\s+(\d+)\/(\d+)/g, x, m = metin(p); while ((x = r.exec(m))) if (!gor[x[1]]) { gor[x[1]] = 1; motor.push({ an: +x[2], soru: +x[3] }); } });
  if (!terim.length && !robot && !hedef && !motor.length) { kap.setAttribute("data-veri", "yok"); return true; }
  kap.setAttribute("data-veri", terim.join(">") + " · robot " + (robot ? robot.r + "×" + robot.s + " " + robot.ok + "/" + robot.n : "—") + " · hedef soru " + (hedef ? hedef.sayfa + "/" + hedef.n : "—") + " · motor " + motor.length + "×" + (motor[0] ? motor[0].soru : 0) + " anılma " + motor.reduce(function (a, m) { return a + m.an; }, 0) + (insa ? " · GEO inşa" : ""));

  calistir(function (o, t) {
    var B = bant(o), S = Math.min(B.x1 - B.x0, B.y1 - B.y0) - 4, x0 = (B.x0 + B.x1) / 2 - S / 2, y0 = (B.y0 + B.y1) / 2 - S / 2;
    g.clearRect(0, 0, o.W, o.H);
    /* üç çerçeve: her biri öncekinin alt yarısına yakınlaşır (Eames çerçevesi) */
    var F = [{ x: x0, y: y0, s: S }], oran = 0.56;
    for (var i = 1; i < 3; i++) { var p = F[i - 1], s = p.s * oran; F.push({ x: p.x + (p.s - s) / 2, y: p.y + p.s - s - p.s * 0.06, s: s }); }
    function asama(i) { return Math.max(0, Math.min(1, (t - i * 0.28) / 0.44)); }
    F.forEach(function (f, i) {
      var a = asama(i); if (a <= 0) return;
      if (i) { var p = F[i - 1]; g.strokeStyle = "rgba(150,170,210," + (0.22 * a) + ")"; g.lineWidth = 1; g.beginPath();
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (k) { g.moveTo(p.x + p.s * k[0], p.y + p.s * k[1]); g.lineTo(f.x + f.s * k[0], f.y + f.s * k[1]); }); g.stroke(); }
      g.strokeStyle = "rgba(226,232,244," + (0.55 * a) + ")"; g.lineWidth = 1.2; if (i === 2 && insa) g.setLineDash([4, 4]);
      g.strokeRect(f.x + 0.5, f.y + 0.5, f.s - 1, f.s - 1); g.setLineDash([]);
    });
    var pad;
    /* SEO: robot × sayfa ızgarası (dış çerçevenin üst bandı) */
    if (robot && asama(0) > 0) { var f0 = F[0], a0 = asama(0); pad = f0.s * 0.06;
      var hw = (f0.s - 2 * pad) / robot.r, hh = Math.min(hw, (F[1].y - f0.y - 2 * pad) / robot.s), say = 0;
      for (var s = 0; s < robot.s; s++) for (var r = 0; r < robot.r; r++) { var x = f0.x + pad + r * hw, y = f0.y + pad + s * hh, dolu = say++ < robot.ok * a0;
        g.fillStyle = dolu ? "rgba(52,199,89,.62)" : "rgba(150,170,210,.12)"; var gp = Math.max(2, hw * 0.16); g.fillRect(x + gp, y + gp, hw - 2 * gp, hh - 2 * gp); } }
    /* AEO: hedef soru kareleri (orta çerçevenin üst bandı) */
    if (hedef && asama(1) > 0) { var f1 = F[1], a1 = asama(1); pad = f1.s * 0.07; var sut = Math.ceil(hedef.n / 2), kw = (f1.s - 2 * pad) / sut, kh = Math.min(kw, (F[2].y - f1.y - 2 * pad) / 2);
      for (var q = 0; q < hedef.n; q++) { if (q >= hedef.n * a1) break; var x1 = f1.x + pad + (q % sut) * kw, y1 = f1.y + pad + Math.floor(q / sut) * kh, z = Math.min(kw, kh) - 5;
        if (q < hedef.sayfa) { g.fillStyle = "rgba(92,158,255,.9)"; g.fillRect(x1 + 2.5, y1 + 2.5, z, z); }
        else { g.strokeStyle = "rgba(92,158,255,.8)"; g.lineWidth = 1.2; g.strokeRect(x1 + 2.5, y1 + 2.5, z, z); } } }
    /* GEO: motor × soru noktaları (iç çerçeve) */
    if (motor.length && asama(2) > 0) { var f2 = F[2], a2 = asama(2); pad = f2.s * 0.1; var ns = motor[0].soru, dw = (f2.s - 2 * pad) / ns, dh = (f2.s - 2 * pad) / motor.length, rr = Math.max(1, Math.min(dw, dh) * 0.28);
      motor.forEach(function (m, mi) { for (var q = 0; q < m.soru; q++) { if ((mi * ns + q) / (motor.length * ns) > a2) return; var x = f2.x + pad + (q + 0.5) * dw, y = f2.y + pad + (mi + 0.5) * dh;
        if (q < m.an) { g.fillStyle = "rgba(255,197,61,1)"; g.beginPath(); g.arc(x, y, rr + 0.6, 0, 7); g.fill(); }
        else { g.strokeStyle = "rgba(226,232,244,.55)"; g.lineWidth = 1; g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); } } }); }
  });
  return true;
};

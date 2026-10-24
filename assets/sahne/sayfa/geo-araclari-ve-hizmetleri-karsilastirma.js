/* feyz: Jacques Bertin, yeniden sıralanabilir matris (Sémiologie graphique, 1967) · https://aviz.fr/diyMatrix/ */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["geo-araclari-ve-hizmetleri-karsilastirma"] = function (kap, main) {
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  kap.classList.add("kz-feyz"); kap.setAttribute("data-sahne", "bertin");
  var c = d.createElement("canvas"); c.className = "kz-tuval"; kap.appendChild(c); var g = c.getContext("2d");
  function boy() { var r = kap.getBoundingClientRect(), p = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(r.width * p); c.height = Math.round(r.height * p); c.style.width = r.width + "px"; c.style.height = r.height + "px"; g.setTransform(p, 0, 0, p, 0, 0); return { W: r.width, H: r.height, mobil: window.innerWidth < 992 }; }
  function bant(o) { if (!o.mobil) return { x0: o.W * 0.1, x1: o.W * 0.92, y0: o.H * 0.16, y1: o.H * 0.86 }; var u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"); var y0 = u ? u.getBoundingClientRect().bottom + 20 : o.H * 0.42, y1 = a ? a.getBoundingClientRect().top - 14 : o.H - 200; return { x0: 16, x1: o.W - 16, y0: y0, y1: Math.max(y0 + 80, y1) }; }
  function calistir(ciz) { var o, t0 = null, bitti = false; function son() { bitti = true; kap.setAttribute("data-bitti", "1"); }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / 1500); ciz(o, 1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else son(); }
    requestAnimationFrame(function () { o = boy(); if (sakin) { ciz(o, 1); son(); } else requestAnimationFrame(kare); });
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { o = boy(); if (bitti) ciz(o, 1); }, 120); }); }
  function metin(el) { var k = el.cloneNode(true); k.querySelectorAll("code.k, small.olcum-iz").forEach(function (x) { x.remove(); }); return k.textContent.replace(/\s+/g, " ").trim(); }

  /* --- veri --- */
  var MOTOR = [["ChatGPT", /ChatGPT/], ["Perplexity", /Perplexity/], ["Gemini", /Gemini/], ["AIO", /AI Overviews|yapay zekâ cevapları|yapay zekâ özeti|özeti/], ["AIM", /AI Mode|yapay zekâ modu/], ["Copilot", /Copilot/], ["Claude", /Claude/], ["DeepSeek", /DeepSeek/]];
  function dur(cm) { return /ek ücret/.test(cm) ? 0.4 : /Enterprise/.test(cm) ? 0.4 : /Seçilebilen/.test(cm) ? 0.66 : 1; }
  var satir = [], anma = {};
  [].slice.call(main.querySelectorAll("section.bolum li")).forEach(function (li) {
    var m = metin(li), ad = null, a = li.querySelector("a[href^='http']");
    if (a && /^Ölçüm aracı [A-Z]$/.test(a.textContent.trim()) && m.indexOf(a.textContent.trim()) === 0) ad = a.textContent.trim();
    else if (/^Recla \(recla\.app\)/.test(m)) ad = "Recla";
    if (!ad) return;
    var h = {}; m.split(/(?<=[.;])\s+/).forEach(function (cm) { MOTOR.forEach(function (mo, j) { if (mo[1].test(cm)) h[j] = Math.max(h[j] || 0, dur(cm)); }); });
    if (ad === "Recla") h = {};
    var fiyat = (m.match(/ayda (\d+) dolar/) || [])[1], soru = (m.match(/(\d+) (?:izlenen )?soru/) || [])[1];
    satir.push({ ad: ad, h: h, fiyat: fiyat == null ? null : +fiyat, soru: ad === "Recla" ? null : soru == null ? null : +soru, anma: null });
  });
  [].slice.call(main.querySelectorAll("section.bolum p, section.bolum li")).forEach(function (p) { var m = metin(p); if (!/nasıl seçildi/.test(m)) return;
    var r = /((?:Ölçüm aracı [A-Z](?:, | ve )?)+) (\d+)(?:'er)? cevapta/g, x; while ((x = r.exec(m))) x[1].match(/Ölçüm aracı [A-Z]/g).forEach(function (n) { anma[n] = +x[2]; }); });
  var tumMetin = metin(main), recla = satir.filter(function (s) { return s.ad === "Recla"; })[0];
  satir.forEach(function (s) { if (s.ad in anma) s.anma = anma[s.ad]; });
  if (recla) { if (/sorusunda hiçbir cevapta anılmadı/.test(tumMetin)) recla.anma = 0;
    [].slice.call(main.querySelectorAll("section.bolum:not(.sss)")).forEach(function (sec) { var m = metin(sec); if (!/^Recla kendi sitesinde nerede/.test(m)) return;
      var r = /(Claude|ChatGPT|Perplexity|Gemini|yapay zekâ modu|özeti)\s+(\d+)\/(\d+)/g, x; while ((x = r.exec(m))) MOTOR.forEach(function (mo, j) { if (mo[1].test(x[1])) recla.h[j] = -1; }); }); }
  if (!satir.length) { kap.setAttribute("data-veri", "yok"); return true; }
  /* Bertin sıralaması: satır = kapsadığı asistan ağırlığı, sütun = kaç satırda geçtiği */
  var agir = satir.map(function (s) { var t = 0; for (var j in s.h) t += Math.max(0, s.h[j]); return t; });
  var sSira = satir.map(function (_, i) { return i; }).sort(function (a, b) { return agir[b] - agir[a] || a - b; });
  var sut = MOTOR.map(function (_, j) { var n = 0; satir.forEach(function (s) { if (s.h[j]) n++; }); return n; });
  var kSira = MOTOR.map(function (_, j) { return j; }).filter(function (j) { return sut[j] > 0; }).sort(function (a, b) { return sut[b] - sut[a] || a - b; });
  var SAY = ["fiyat", "soru", "anma"], enb = SAY.map(function (k) { return Math.max.apply(null, satir.map(function (s) { return s[k] || 0; })) || 1; });
  kap.setAttribute("data-veri", satir.map(function (s) { return s.ad.replace("Ölçüm aracı ", "") + ":" + Object.keys(s.h).length + "m/$" + s.fiyat + "/" + s.soru + "s/" + s.anma + "a"; }).join(" "));

  calistir(function (o, t) {
    var B = bant(o), nk = kSira.length + 1 + SAY.length, nr = satir.length;
    var hc = Math.min((B.x1 - B.x0) / (nk + 0.2), (B.y1 - B.y0) / (nr + 0.6), o.mobil ? 34 : 54), gx = (B.x0 + B.x1) / 2 - hc * nk / 2, gy = (B.y0 + B.y1) / 2 - hc * nr / 2;
    g.clearRect(0, 0, o.W, o.H);
    /* ızgara: Bertin domino hücreleri */
    g.strokeStyle = "rgba(150,170,210,.18)"; g.lineWidth = 1;
    for (var i = 0; i < nr; i++) for (var j = 0; j < nk; j++) { if (j === kSira.length) continue; g.strokeRect(gx + j * hc + 0.5, gy + i * hc + 0.5, hc - 1, hc - 1); }
    var k = Math.max(0, Math.min(1, (t - 0.25) / 0.75)), e = k * k * (3 - 2 * k);
    satir.forEach(function (s, i) {
      var yi = gy + hc * (i + (sSira.indexOf(i) - i) * e), recl = s.ad === "Recla";
      kSira.forEach(function (j, jj) {
        var v = s.h[j]; if (!v) return; var x = gx + jj * hc + hc / 2, y = yi + hc / 2;
        if (v < 0) { var q = hc * 0.5; g.strokeStyle = "rgba(92,158,255,.95)"; g.lineWidth = 1.6; g.strokeRect(x - q / 2, y - q / 2, q, q); return; }
        var z = (hc - 6) * Math.sqrt(v) * Math.min(1, t * 2); g.fillStyle = v >= 1 ? "rgba(242,244,248,.92)" : "rgba(226,232,244,.62)"; g.fillRect(x - z / 2, y - z / 2, z, z);
      });
      SAY.forEach(function (key, kk) {
        var x = gx + (kSira.length + 1 + kk) * hc, v = s[key], tab = yi + hc - 3;
        if (v == null) return;
        g.fillStyle = recl ? "rgba(92,158,255,.9)" : "rgba(255,197,61,.9)";
        g.fillRect(x + 3, tab, hc - 6, 1.5);
        if (v > 0) { var yuk = (hc - 8) * v / enb[kk] * Math.min(1, t * 1.6); g.fillRect(x + 3, tab - yuk, hc - 6, yuk); }
      });
    });
  });
  return true;
};

(function () {
  var S = (window.kzSahneVitrin = window.kzSahneVitrin || {}).huni = {};
  function k(V, r, a) { return r[V.ix[a]]; }
  function cal(kap, ciz) { var O = window.kzO, t = O.tuval(kap); O.oynat(kap, t, function (p, A) { return ciz(t.g, p, A, O); }, 1500); return true; }
  function derece(V, r) { var no = V.H.kalem.indexOf(r); return V.bag.filter(function (b) { return b[0] === no || b[1] === no; }).length; }

  /* Dikkat · Ryoji Ikeda, "test pattern" (2008-) · https://www.ryojiikeda.com/project/testpattern/
     Ikeda: veri siyah-beyaz çubuk koduna çevrilir. Burada iş = dikey çubuk (evre sırasıyla); genişlik = işin bağ sayısı + 1;
     parlaklık = yürütme durumu (denetlendi tam beyaz, bekliyor soluk); alt ince şerit = kampüs biti (dolu/boş). */
  S["Dikkat"] = function (kap, V) {
    var is = V.is.slice().sort(function (a, b) { return k(V, a, "evre") - k(V, b, "evre") || k(V, a, "sira") - k(V, b, "sira"); });
    var w = is.map(function (r) { return derece(V, r) + 1; }), top = w.reduce(function (a, b) { return a + b; }, 0) + is.length;
    return cal(kap, function (g, p, A, O) { var x = A.x0, u = (A.x1 - A.x0) / top, n = 0, h = (A.y1 - A.y0);
      is.forEach(function (r, i) { if (i / is.length > p) return; var y = V.H.yurutme[k(V, r, "yurutme")], al = y === "denetlendi" ? 1 : y === "bekliyor" ? .35 : .7;
        g.fillStyle = O.r("yazi", al); g.fillRect(x, A.y0, w[i] * u, h * .78); g.fillStyle = k(V, r, "kampus") === "SM" ? O.r("yazi", .9) : O.r("yazi", .12); g.fillRect(x, A.y0 + h * .86, w[i] * u, h * .14); x += (w[i] + 1) * u; n++; });
      return n; }); };

  /* Site trafiği ve tıklama · Aaron Koblin, "Flight Patterns" (2005, FAA uçuş verisi) · http://www.aaronkoblin.com/project/flight-patterns/
     Koblin: her uçuş kalkış-varış arası yarı saydam eğri; üst üste binen yollar parlar. Burada iş = uçuş: kalkış = kampüs kıyısı (SM sol, AA sağ),
     varış = evre sırası (yatay); yay yüksekliği = dalga. VAR-VAR bağ = iki işin varışları arasında ince yay. */
  S["Site trafiği ve tıklama"] = function (kap, V) {
    var ev = V.is.map(function (r) { return k(V, r, "evre"); }), mn = Math.min.apply(null, ev), mx = Math.max.apply(null, ev);
    return cal(kap, function (g, p, A, O) { var n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, var_ = {};
      g.globalCompositeOperation = "lighter";
      V.is.forEach(function (r, i) { var sm = k(V, r, "kampus") === "SM", x0 = sm ? A.x0 : A.x1, y0 = A.y1, x1 = A.x0 + W * (.1 + .8 * (mx > mn ? (k(V, r, "evre") - mn) / (mx - mn) : .5)) + (i % 3 - 1) * 3, y1 = A.y1 - 2;
        var cy = A.y1 - H * (.25 + .12 * k(V, r, "dalga")); var_[V.H.kalem.indexOf(r)] = [x1, y1];
        g.strokeStyle = O.r(sm ? "mavi" : "yesil", .35); g.lineWidth = 1.2; g.beginPath(); for (var s = 0; s <= 40 * p; s++) { var u = s / 40, x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * (x0 + x1) / 2 + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1; s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); n++; });
      V.bag.forEach(function (b) { var a = var_[b[0]], c = var_[b[1]]; if (!a || !c || p < 1) return; g.strokeStyle = O.r("sari", .35); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + c[0]) / 2, A.y1 - H * .15, c[0], c[1]); g.stroke(); n++; });
      g.globalCompositeOperation = "source-over"; return n; }); };

  /* Aday · Hans Rosling, Gapminder balon grafiği (2006-) · https://www.gapminder.org/tools/
     Rosling: x ve y iki ölçü, balon alanı üçüncü ölçü, renk bölge. Burada x = evre, y = dalga, balon alanı = bağ sayısı + 1, renk = kampüs. */
  S["Aday"] = function (kap, V) {
    var ev = V.is.map(function (r) { return k(V, r, "evre"); }), da = V.is.map(function (r) { return k(V, r, "dalga"); });
    var e0 = Math.min.apply(null, ev), e1 = Math.max.apply(null, ev), d0 = Math.min.apply(null, da), d1 = Math.max.apply(null, da);
    return cal(kap, function (g, p, A, O) { var n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0;
      g.strokeStyle = O.r("cizgi", .7); g.lineWidth = 1; for (var q = 0; q <= 4; q++) { g.beginPath(); g.moveTo(A.x0, A.y0 + H * q / 4); g.lineTo(A.x1, A.y0 + H * q / 4); g.stroke(); }
      V.is.forEach(function (r, i) { var x = A.x0 + 10 + (W - 20) * (e1 > e0 ? (k(V, r, "evre") - e0) / (e1 - e0) : .5), y = A.y1 - 10 - (H - 20) * (d1 > d0 ? (k(V, r, "dalga") - d0) / (d1 - d0) : .5);
        var rr = (3 + Math.sqrt(derece(V, r) + 1) * 4) * p; g.fillStyle = O.r(k(V, r, "kampus") === "SM" ? "mavi" : "yesil", .35); O.daire(g, x + (i % 4 - 1.5) * 2, y, rr); g.fill(); g.strokeStyle = O.r(k(V, r, "kampus") === "SM" ? "mavi" : "yesil", .9); g.stroke(); n++; });
      return n; }); };

  /* Randevu · Rudolf von Laban, Labanotation (Kinetographie, 1928; dikey dans notası) · https://en.wikipedia.org/wiki/Labanotation
     Laban: porte dikey; zaman aşağıdan yukarı akar; her sütun bir beden bölümü; blok = bir hareket, blok boyu = süre, taraması = seviye
     (tam koyu = alçak · noktalı = orta · çizgili = yüksek). Burada sütun = dalga, zaman (aşağıdan yukarı) = hattaki sıra, blok = iş;
     tarama = yürütme durumu (denetlendi koyu · bekliyor noktalı · öbürleri çizgili). Blok boyu eşit (iş süresi ölçülmedi). */
  S["Randevu"] = function (kap, V) {
    var dal = []; V.is.forEach(function (r) { var d = k(V, r, "dalga"); if (dal.indexOf(d) < 0) dal.push(d); }); dal.sort(function (a, b) { return a - b; });
    var si = V.is.map(function (r) { return k(V, r, "sira"); }), s0 = Math.min.apply(null, si), s1 = Math.max.apply(null, si);
    return cal(kap, function (g, p, A, O) { var n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, cw = W / dal.length, bh = Math.max(5, H / 14), bw = Math.min(cw * .5, 22);
      g.strokeStyle = O.r("soluk", .6); g.lineWidth = 1; g.beginPath(); g.moveTo(A.x0 + W / 2, A.y0); g.lineTo(A.x0 + W / 2, A.y1); g.stroke();
      dal.forEach(function (d, i) { var x = A.x0 + cw * i + (cw - bw) / 2; g.strokeStyle = O.r("cizgi", 1); g.beginPath(); g.moveTo(A.x0 + cw * i, A.y0); g.lineTo(A.x0 + cw * i, A.y1); g.stroke();
        V.is.filter(function (r) { return k(V, r, "dalga") === d; }).forEach(function (r, j) { var u = s1 > s0 ? (k(V, r, "sira") - s0) / (s1 - s0) : .5; if (u > p) return; var y = A.y1 - bh - u * (H - bh) + (j % 2) * 1.5, yu = V.H.yurutme[k(V, r, "yurutme")];
          g.strokeStyle = O.r("yazi", .85); g.lineWidth = 1; g.strokeRect(x + .5, y + .5, bw - 1, bh - 1);
          if (yu === "denetlendi") { g.fillStyle = O.r("yazi", .85); g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
          else if (yu === "bekliyor") { g.fillStyle = O.r("yazi", .9); O.daire(g, x + bw / 2, y + bh / 2, Math.min(2, bh / 4)); g.fill(); }
          else { g.beginPath(); for (var q = 2; q < bw; q += 3) { g.moveTo(x + q, y + 1); g.lineTo(x + q - bh * .6, y + bh - 1); } g.stroke(); }
          n++; }); });
      return n; }); };

  /* Gerçek para · William Playfair, "Commercial and Political Atlas" (1786; ihracat-ithalat çizgileri, aradaki alan "denge") · https://en.wikipedia.org/wiki/William_Playfair
     Playfair: iki zaman dizisi, aralarındaki alan kimin lehine olduğunu renkle gösterir. Burada zaman = işin "sira" alanı (iki kampüs aynı sıra ekseninde), iki dizi =
     SM ve AA'nın biriken iş sayısı; aradaki alan önde olan kampüsün renginde. */
  S["Gerçek para"] = function (kap, V) {
    var L = V.is.slice().sort(function (a, b) { return k(V, a, "sira") - k(V, b, "sira") || (k(V, a, "kampus") < k(V, b, "kampus") ? -1 : 1); }), sm = 0, aa = 0, dizi = [[0, 0]];
    L.forEach(function (r) { if (k(V, r, "kampus") === "SM") sm++; else aa++; dizi.push([sm, aa]); });
    var mx = Math.max(sm, aa) || 1;
    return cal(kap, function (g, p, A, O) { var n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, N = dizi.length - 1, gor = Math.ceil(N * p), X = function (i) { return A.x0 + W * i / N; }, Y = function (v) { return A.y1 - H * v / mx; };
      for (var i = 0; i < gor; i++) { var a = dizi[i], b = dizi[i + 1]; g.fillStyle = (a[1] + b[1] >= a[0] + b[0]) ? O.r("yesil", .25) : O.r("mavi", .25);
        g.beginPath(); g.moveTo(X(i), Y(a[0])); g.lineTo(X(i + 1), Y(b[0])); g.lineTo(X(i + 1), Y(b[1])); g.lineTo(X(i), Y(a[1])); g.closePath(); g.fill(); }
      [[0, "mavi"], [1, "yesil"]].forEach(function (s) { g.strokeStyle = O.r(s[1], .95); g.lineWidth = 1.6; g.beginPath(); for (var i = 0; i <= gor; i++) { i ? g.lineTo(X(i), Y(dizi[i][s[0]])) : g.moveTo(X(i), Y(dizi[i][s[0]])); } g.stroke(); n++; });
      g.strokeStyle = O.r("cizgi", .9); g.lineWidth = 1; for (var q = 0; q <= 4; q++) { g.beginPath(); g.moveTo(A.x0, A.y1 - H * q / 4); g.lineTo(A.x1, A.y1 - H * q / 4); g.stroke(); }
      return n + gor; }); };

  /* Teslim · Charles Joseph Minard, Napolyon'un Rusya seferi (1869) · https://www.openculture.com/2019/07/napoleons-disastrous-invasion-of-russia-explained-in-an-1869-data-visualization.html
     Minard: ordunun yolu bir bant; bandın genişliği her noktada kalan asker. Burada yol = işlerin evreleri (sırayla), genişlik = o evrede ve
     sonrasında kalan iş sayısı (yol ilerledikçe incelir); bandın içinde ince koyu çizgi = aynı yoldaki SM işleri. */
  S["Teslim"] = function (kap, V) {
    var ev = []; V.is.forEach(function (r) { var e = k(V, r, "kampus") + k(V, r, "evre"); if (ev.indexOf(e) < 0) ev.push(e); });
    ev.sort(function (a, b) { return (+a.slice(2) - +b.slice(2)) || (a < b ? -1 : 1); });
    var kalan = ev.map(function (e, i) { return V.is.filter(function (r) { return ev.indexOf(k(V, r, "kampus") + k(V, r, "evre")) >= i; }).length; }), smk = ev.map(function (e, i) { return V.is.filter(function (r) { return k(V, r, "kampus") === "SM" && ev.indexOf(k(V, r, "kampus") + k(V, r, "evre")) >= i; }).length; });
    return cal(kap, function (g, p, A, O) { var n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, N = ev.length, olc = H * .7 / Math.max.apply(null, kalan), gor = (N - 1) * p;
      for (var i = 0; i < Math.ceil(gor) && i < N - 1; i++) { var u = Math.min(1, gor - i), x0 = A.x0 + W * i / Math.max(1, N - 1), x1 = x0 + W / Math.max(1, N - 1) * u, yc = A.y0 + H * (.5 + .18 * Math.sin(i * 1.3));
        var yc2 = A.y0 + H * (.5 + .18 * Math.sin((i + 1) * 1.3)), w0 = kalan[i] * olc, w1 = (kalan[i] + (kalan[i + 1] - kalan[i]) * u) * olc, yc1 = yc + (yc2 - yc) * u;
        g.fillStyle = O.r("tuz", .7); g.beginPath(); g.moveTo(x0, yc - w0 / 2); g.lineTo(x1, yc1 - w1 / 2); g.lineTo(x1, yc1 + w1 / 2); g.lineTo(x0, yc + w0 / 2); g.closePath(); g.fill();
        if (smk[i]) { g.strokeStyle = "#04060c"; g.lineWidth = Math.max(1, smk[i] * olc * .5); g.beginPath(); g.moveTo(x0, yc); g.lineTo(x1, yc1); g.stroke(); } n++; }
      if (N === 1) { g.fillStyle = O.r("tuz", .7); g.fillRect(A.x0, A.y0 + H * .5 - kalan[0] * olc / 2, W * p, kalan[0] * olc); n++; }
      return n; }); };

  /* Parayı ölçer · Galileo Galilei, Sidereus Nuncius (1610; Jüpiter ve uyduları gece gece) · https://en.wikipedia.org/wiki/Sidereus_Nuncius
     Galileo: gezegen ortada daire, uydular bir doğru üstünde yıldız. Burada adımın işi = gezegen; işin VAR-VAR bağlı olduğu işler = uydu
     (uzaklık = karşı işin evresi, sol/sağ = kampüs). Bağ yoksa gezegen yalnız. */
  S["Parayı ölçer"] = function (kap, V) {
    var uy = []; V.is.forEach(function (r) { var no = V.H.kalem.indexOf(r); V.bag.forEach(function (b) { if (b[0] === no || b[1] === no) uy.push(V.H.kalem[b[0] === no ? b[1] : b[0]]); }); });
    return cal(kap, function (g, p, A, O) { var n = 0, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, W = A.x1 - A.x0;
      g.strokeStyle = O.r("cizgi", .9); g.beginPath(); g.moveTo(A.x0, cy); g.lineTo(A.x1, cy); g.stroke();
      V.is.forEach(function (r, i) { g.strokeStyle = O.r("yazi", .95); g.lineWidth = 1.6; O.daire(g, cx, cy + i * 16, 9 * p); g.stroke(); n++; });
      uy.forEach(function (r, i) { var sag = k(V, r, "kampus") === "AA", d = 24 + (W / 2 - 34) * Math.min(1, k(V, r, "evre") / 60), x = cx + (sag ? d : -d) * p;
        g.fillStyle = O.r("yazi", .95); g.beginPath(); for (var q = 0; q < 8; q++) { var a = q * Math.PI / 4, rr = q % 2 ? 1.4 : 4; g.lineTo(x + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); n++; });
      return n; }); };

  /* Altyapı · Paul Baran, "On Distributed Communications" (RAND, 1964; merkezi · merkeziyetsiz · dağıtık ağ) · https://en.wikipedia.org/wiki/Paul_Baran
     Baran: dağıtık ağda düğümler kafes gibi dizilir, yol çokluğu dayanıklılık verir. Burada iş = düğüm (evre sırasıyla kafeste);
     çizgi YALNIZ gerçek VAR-VAR bağ (kafes komşuluğu çizilmez: uydurma bağ yok). Bağın karşı ucu bu adımda değilse kenara giden kısa çizgi. */
  S["Altyapı"] = function (kap, V) {
    var L = V.is.slice().sort(function (a, b) { return k(V, a, "evre") - k(V, b, "evre") || k(V, a, "sira") - k(V, b, "sira"); });
    return cal(kap, function (g, p, A, O) { var n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, sut = Math.ceil(Math.sqrt(L.length * W / H)), sat = Math.ceil(L.length / sut), yer = {};
      L.forEach(function (r, i) { yer[V.H.kalem.indexOf(r)] = [A.x0 + W * (i % sut + .5) / sut, A.y0 + H * (Math.floor(i / sut) + .5) / sat]; });
      V.bag.forEach(function (b) { var a = yer[b[0]], c = yer[b[1]]; if (!a && !c) return; g.strokeStyle = O.r("mavi", .8 * p); g.lineWidth = 1.4; g.beginPath();
        if (a && c) { g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); } else { var q = a || c; g.moveTo(q[0], q[1]); g.lineTo(q[0], A.y0); } g.stroke(); n++; });
      L.forEach(function (r, i) { if (i / L.length > p) return; var q = yer[V.H.kalem.indexOf(r)]; g.fillStyle = "#04060c"; O.daire(g, q[0], q[1], 4); g.fill(); g.strokeStyle = O.r("yazi", .85); g.lineWidth = 1.2; g.stroke(); n++; });
      return n; }); };
})();

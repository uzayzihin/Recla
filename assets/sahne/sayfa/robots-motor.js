/* /robots vitrini · iki motor sahnesi (iki ayrı feyz). Veri: /assets/sahne-fabrika/hat.json, YALNIZ VAR işler ve iki ucu VAR bağlar.
   Motor adları ziyaretçiye yazılmaz (iç kaynak adı); sahne yazısız. */
(function () {
  var S = (window.kzSahneVitrin = window.kzSahneVitrin || {}).motor = {};
  function k(V, r, a) { return r[V.ix[a]]; }

  /* SM · Alfred Inselberg, paralel koordinatlar (1985; "The plane with parallel coordinates", The Visual Computer) · https://en.wikipedia.org/wiki/Parallel_coordinates
     Inselberg: her boyut bir dikey eksen; her kayıt eksenleri sırayla kesen bir kırık çizgi. (Eski feyz Hive plot idi; Krzywinski yasak
     Circos'un da yazarı olduğu için kişi tekrarını önlemek üzere değiştirildi.)
     Eksenler: 1 = bu motorun VAR işinin evresi · 2 = işin huni adımı (vitrin sırası) · 3 = işin dalgası · 4 = işin VAR-VAR bağ sayısı.
     Çizgi = bu motorun bir VAR işi; rengi yürütme durumu (denetlendi beyaz, bekliyor mavi, öbürü soluk). */
  S.SM = function (kap, V) {
    var O = window.kzO, sm = V.is.filter(function (r) { return k(V, r, "kampus") === "SM"; }); if (!sm.length) return O.bos(kap);
    var der = function (r) { var no = V.H.kalem.indexOf(r); return V.bag.filter(function (b) { return b[0] === no || b[1] === no; }).length; };
    var kol = [function (r) { return k(V, r, "evre"); }, function (r) { return V.SIRA.indexOf(V.H.huniler[k(V, r, "huni")]); }, function (r) { return k(V, r, "dalga"); }, der];
    var ar = kol.map(function (f) { var v = sm.map(f); return [Math.min.apply(null, v), Math.max.apply(null, v)]; }), t = O.tuval(kap);
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, X = function (i) { return A.x0 + 10 + (W - 20) * i / (kol.length - 1); }, Y = function (i, v) { var a = ar[i]; return A.y1 - 6 - (H - 12) * (a[1] > a[0] ? (v - a[0]) / (a[1] - a[0]) : .5); };
      g.strokeStyle = O.r("soluk", .55); g.lineWidth = 1; kol.forEach(function (_, i) { g.beginPath(); g.moveTo(X(i), A.y0); g.lineTo(X(i), A.y1); g.stroke(); });
      sm.forEach(function (r, j) { if (j / sm.length > p) return; var yu = V.H.yurutme[k(V, r, "yurutme")]; g.strokeStyle = yu === "denetlendi" ? O.r("yazi", .7) : yu === "bekliyor" ? O.r("mavi", .7) : O.r("soluk", .45); g.lineWidth = 1.1;
        g.beginPath(); kol.forEach(function (f, i) { var x = X(i), y = Y(i, f(r)) + ((j % 5) - 2) * .8; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); n++; });
      return n;
    });
    return true;
  };

  /* AA · Emma Willard, "Temple of Time" (1846; tarihi tek noktalı perspektifte sütunlara dizen tapınak) · https://en.wikipedia.org/wiki/Emma_Willard
     Willard: yüzyıllar tapınağın iki yanında sütun; eski olan uzakta küçük, yakın olan önde büyük; sütun yüksekliği o dönemin ağırlığı.
     Burada sütun = bu motorun evresi (erken evre uzakta, geç evre önde), iki sıra dönüşümlü; sütun yüksekliği = o evredeki VAR iş,
     sütun üst üste huni adımı renkleri (vitrin sırası). Evresinde VAR işi olmayan sütun yok. */
  S.AA = function (kap, V) {
    var O = window.kzO, aa = V.is.filter(function (r) { return k(V, r, "kampus") === "AA"; }); if (!aa.length) return O.bos(kap);
    var ev = []; aa.forEach(function (r) { var e = k(V, r, "evre"); if (ev.indexOf(e) < 0) ev.push(e); }); ev.sort(function (a, b) { return a - b; });
    var SIRA = V.SIRA, RENK = ["sari", "tuz", "mavi", "yesil", "yazi", "mavi", "sari", "soluk"], kat = ev.map(function (e) { return SIRA.map(function (h) { return aa.filter(function (r) { return k(V, r, "evre") === e && V.H.huniler[k(V, r, "huni")] === h; }).length; }); });
    var mx = Math.max.apply(null, kat.map(function (c) { return c.reduce(function (a, b) { return a + b; }, 0); })), t = O.tuval(kap);
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, vx = A.x0 + W / 2, vy = A.y0 + H * .18, N = ev.length, yarim = Math.ceil(N / 2);
      /* zemin: kaybolan noktaya giden iki kenar */
      g.strokeStyle = O.r("cizgi", 1); g.lineWidth = 1; [A.x0, A.x1].forEach(function (x) { g.beginPath(); g.moveTo(x, A.y1); g.lineTo(vx, vy); g.stroke(); });
      for (var i = N - 1; i >= 0; i--) { var sol = i % 2 === 0, d = Math.floor(i / 2) / Math.max(1, yarim - 1), z = .18 + .82 * d;   /* z: 1 = önde (geç evre) */
        var xe = sol ? A.x0 + W * .08 : A.x1 - W * .08, x = vx + (xe - vx) * z, yb = vy + (A.y1 - vy) * z, w = Math.max(2, W * .032 * z), hmax = (yb - A.y0) * .95;
        var c = kat[i], top = 0, gor = O.ara(p, (1 - z) * .5, (1 - z) * .5 + .5);
        c.forEach(function (v, h) { if (!v) return; var y0 = yb - hmax * (top / mx) * gor, y1 = yb - hmax * ((top + v) / mx) * gor; top += v; g.fillStyle = O.r(RENK[h], h === 7 ? .35 : .6); g.fillRect(x - w / 2, y1, w, y0 - y1); n++; });
        g.strokeStyle = O.r("yazi", .35); g.strokeRect(x - w / 2, yb - hmax * (top / mx) * gor, w, hmax * (top / mx) * gor); }
      return n;
    });
    return true;
  };
})();

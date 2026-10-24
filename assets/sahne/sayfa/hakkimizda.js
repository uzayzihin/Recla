(window.kzSahneSayfa = window.kzSahneSayfa || {})["/hakkimizda"] = function (kap) {
  var O = window.kzO;
  O.json("/assets/sahne/veri/hakkimizda-agac.json").then(function (v) {
    if (!v || !v.dizin || !v.dizin.length) return O.bos(kap);
    var ust = {}, RENK = { html: "mavi", js: "sari", css: "tuz", json: "yesil", md: "soluk", py: "yazi" };
    v.dizin.forEach(function (d) { var p = d.d ? d.d.split("/") : [""], a = p[0]; var say = 0; for (var e in d.u) say += d.u[e];
      (ust[a] = ust[a] || { ad: a, n: 0, alt: [] }).n += say; if (p.length > 1) ust[a].alt.push({ ad: d.d, n: say, u: d.u }); else ust[a].kendi = { ad: d.d, n: say, u: d.u }; });
    var kol = Object.keys(ust).map(function (k) { return ust[k]; }).sort(function (a, b) { return a.ad < b.ad ? -1 : 1; }), top = kol.reduce(function (s, c) { return s + c.n; }, 0);
    var mB = Math.max.apply(null, Object.keys(v.birlikte).map(function (k) { return v.birlikte[k]; })) || 1;
    var t = O.tuval(kap);
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, R = Math.min(A.x1 - A.x0, A.y1 - A.y0) / 2 * .92, a0 = -Math.PI / 2, buyu = O.ara(p, 0, .7);
      function yaprak(x, y, u, s) { var i = 0, ks = Object.keys(u); ks.forEach(function (e) { for (var q = 0; q < u[e]; q++, i++) { var r = 3 + Math.sqrt(i) * 2.1 * s, a = i * 2.39996;
        g.fillStyle = O.r(RENK[e] || "soluk", RENK[e] ? .75 : .3); O.daire(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.05); g.fill(); n++; } }); }
      kol.forEach(function (c) { var pay = c.n / top * Math.PI * 2, am = a0 + pay / 2, r1 = R * .42 * buyu, x1 = cx + Math.cos(am) * r1, y1 = cy + Math.sin(am) * r1;
        var bk = (v.birlikte[c.ad] || 0) / mB; g.strokeStyle = bk ? O.r("mavi", .25 + .6 * bk) : O.r("cizgi", .9); g.lineWidth = bk ? 1.4 : 1;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(x1, y1); g.stroke();
        if (p > .5 && c.kendi) yaprak(x1, y1, c.kendi.u, .35);
        var aa = a0; c.alt.forEach(function (s) { var sp = s.n / top * Math.PI * 2, as = aa + sp / 2, r2 = R * (.62 + .3 * ((s.n % 7) / 7)) * buyu, x2 = cx + Math.cos(as) * r2, y2 = cy + Math.sin(as) * r2;
          var b2 = (v.birlikte[s.ad] || 0) / mB; g.strokeStyle = b2 ? O.r("mavi", .25 + .6 * b2) : O.r("cizgi", .9); g.lineWidth = b2 ? 1.2 : .8;
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
          if (p > .5) yaprak(x2, y2, s.u, .3 * O.ara(p, .5, 1) + .05);
          if (s.ad === v.sayfa || s.ad.split("/").pop() === v.sayfa) { g.strokeStyle = O.r("mavi", 1); g.lineWidth = 2; O.daire(g, x2, y2, 9); g.stroke(); }
          aa += sp; });
        if (c.ad === v.sayfa) { g.strokeStyle = O.r("mavi", 1); g.lineWidth = 2; O.daire(g, x1, y1, 9); g.stroke(); }
        a0 += pay; n++; });
      g.fillStyle = O.r("yazi", .9); O.daire(g, cx, cy, 3); g.fill();
      return n;
    });
  }).catch(function () { O.bos(kap); });
  return true;
};

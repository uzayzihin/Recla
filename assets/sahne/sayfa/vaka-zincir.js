/* feyz: Joseph Priestley, "A Chart of Biography" (1765) · https://en.wikipedia.org/wiki/A_Chart_of_Biography */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/vaka/zincir"] = function (kap, main) {
  var O = window.kzO, siteler = [], gun = function (s) { var m = (s || "").match(/(\d{1,2})\s*Eyl/); return m ? +m[1] : null; };
  [].slice.call(main.querySelectorAll("section[id]")).forEach(function (s) { var tb = O.tablolar(s)[0]; if (!tb) return; var jo = -1, js = -1, jn = -1;
    tb.bas.forEach(function (b, i) { if (/^önce/.test(b)) jo = i; else if (/^sonra$/.test(b)) js = i; else if (/nerede/.test(b)) jn = i; });
    if (jo < 0) return;
    siteler.push(tb.satir.map(function (r) { var d = (r[jn] || "").toLocaleLowerCase("tr"); return { a: gun(r[jo]), b: O.olculmedi(r[js]) ? null : gun(r[js]), d: /yayında/.test(d) ? 2 : /taslak/.test(d) ? 1 : 0 }; }).filter(function (x) { return x.a != null; })); });
  siteler = siteler.filter(function (s) { return s.length; });
  if (!siteler.length) return O.bos(kap);
  var tum = [].concat.apply([], siteler.map(function (s) { return s.map(function (x) { return [x.a, x.b]; }); })), g0 = Math.min.apply(null, [].concat.apply([], tum).filter(function (v) { return v != null; })) - 1, g1 = Math.max.apply(null, [].concat.apply([], tum).filter(function (v) { return v != null; })) + 2;
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, X = function (d) { return A.x0 + W * (d - g0) / (g1 - g0); }, top = siteler.reduce(function (a, s) { return a + s.length; }, 0), sh = H / (top + siteler.length * 1.5), y = A.y0;
    g.strokeStyle = O.r("cizgi", .6); g.lineWidth = 1; for (var d = Math.ceil(g0); d <= g1; d++) { g.beginPath(); g.moveTo(X(d), A.y0); g.lineTo(X(d), A.y1); g.stroke(); }
    siteler.forEach(function (s, i) { y += sh * .75; g.strokeStyle = O.r("soluk", .5); g.beginPath(); g.moveTo(A.x0, y - sh * .4); g.lineTo(A.x1, y - sh * .4); g.stroke();
      s.forEach(function (r) { var renk = r.d === 2 ? "yesil" : r.d === 1 ? "sari" : "soluk", x1 = X(r.a), x2 = r.b != null ? X(Math.max(r.b, r.a) + .6) : A.x1, son = x1 + (x2 - x1) * p;
        g.strokeStyle = O.r(renk, .9); g.lineWidth = Math.max(2, sh * .45); g.lineCap = "butt"; g.setLineDash(r.b != null ? [] : [2, 4]);
        g.beginPath(); g.moveTo(x1, y); g.lineTo(Math.max(x1 + 2, son), y); g.stroke(); g.setLineDash([]); y += sh; n++; }); y += sh * .75; });
    return n;
  });
  return true;
};

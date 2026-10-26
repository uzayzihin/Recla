/* feyz: Vera Molnár, "(Des)Ordres" (1974) · https://en.wikipedia.org/wiki/Vera_Molnár */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/unsubscribe"] = function (kap, main) {
  var O = window.kzO, par = [].slice.call(main.querySelectorAll("p")).map(function (p) { return O.metin(p).split(/(?<=[.!?])\s+/).filter(function (s) { return s.length > 2; }).length; }).filter(Boolean);
  if (!par.length) return O.bos(kap);
  var rnd = O.tohum("unsubscribe"), sap = par.map(function (c) { var a = []; for (var q = 0; q < c * 8; q++) a.push(rnd() - .5); return a; }), t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = par.length, sut = W > H * 1.5 ? k : Math.ceil(Math.sqrt(k)), sat = Math.ceil(k / sut), c = Math.min(W / sut, H / sat) * .9;
    par.forEach(function (m, i) { var cx = A.x0 + (W - c * sut) / 2 + (i % sut + .5) * c * (W / sut / c > 1 ? 1 : 1), cy = A.y0 + (H - c * sat) / 2 + (Math.floor(i / sut) + .5) * c, boz = (i / Math.max(1, k - 1)) * c * .16 * p;
      g.strokeStyle = O.r(i === k - 1 ? "tuz" : "yazi", .8); g.lineWidth = 1;
      for (var j = 0; j < m; j++) { var r = c * .44 * (1 - j / (m + .5)), s = sap[i].slice(j * 8, j * 8 + 8); g.beginPath();
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k2, q) { var x = cx + k2[0] * r + s[q * 2] * boz * 2, y = cy + k2[1] * r + s[q * 2 + 1] * boz * 2; q ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.closePath(); g.stroke(); n++; } });
    return n;
  });
  return true;
};

/* feyz: Danny Holten, "Hierarchical Edge Bundles" (IEEE InfoVis 2006) · https://doi.org/10.1109/TVCG.2006.147 */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/cevaplar"] = function (kap, main) {
  var O = window.kzO, grup = [], yap = [], ix = {};
  [].slice.call(main.querySelectorAll(".kzg-depo > *")).forEach(function (b) { var l = []; b.querySelectorAll('a[href^="/cevap/"]').forEach(function (a) { var s = a.getAttribute("href").split(/[#?]/)[0].replace(/^\/cevap\//, "").replace(/\/$/, ""); if (!(s in ix) && l.indexOf(s) < 0) l.push(s); });
    if (l.length) { grup.push(l.length); l.forEach(function (s) { ix[s] = yap.length; yap.push({ s: s, g: grup.length - 1 }); }); } });
  if (!yap.length) return O.bos(kap);
  O.json("/assets/sahne/veri/cevap-ag.json").then(function (ag) {
    var kod = {}; ag.n.forEach(function (x) { kod[x.s] = x.k; });
    var bag = ag.b.map(function (b) { return [ix[ag.n[b[0]].s], ix[ag.n[b[1]].s]]; }).filter(function (b) { return b[0] != null && b[1] != null && b[0] !== b[1]; });
    var mK = Math.max.apply(null, yap.map(function (y) { return kod[y.s] || 0; })) || 1, t = O.tuval(kap);
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, N = yap.length, cw = W / N, ust = A.y0, sh = Math.min(10, H * .05), yh = Math.min(26, H * .1), ay = ust + sh + yh;
      var gx = [], o = 0; grup.forEach(function (c, i) { gx.push(A.x0 + (o + c / 2) * cw); g.fillStyle = O.r("cizgi", 1); g.fillRect(A.x0 + o * cw + 1, ust, c * cw - 2, sh); o += c; n++; });
      yap.forEach(function (y, i) { g.fillStyle = O.r("yazi", .15 + .75 * (kod[y.s] || 0) / mK); g.fillRect(A.x0 + i * cw + .5, ust + sh + 2, cw - 1, yh); n++; });
      var root = [A.x0 + W / 2, A.y1], beta = .82, q = O.ara(p, .2, 1);
      bag.forEach(function (b, i) { if (i / bag.length > q) return; var a = yap[b[0]], c = yap[b[1]], x1 = A.x0 + (b[0] + .5) * cw, x2 = A.x0 + (b[1] + .5) * cw, derin = (H - sh - yh) * .9;
        var P = a.g === c.g ? [[x1, ay], [gx[a.g], ay + derin * .45], [x2, ay]] : [[x1, ay], [gx[a.g], ay + derin * .5], [root[0], ay + derin], [gx[c.g], ay + derin * .5], [x2, ay]];
        /* demet: kontrol noktaları düz çizgiye doğru (1-beta) gevşetilir */
        P = P.map(function (pt, j) { var u = j / (P.length - 1); return [beta * pt[0] + (1 - beta) * (x1 + (x2 - x1) * u), beta * pt[1] + (1 - beta) * ay]; });
        g.strokeStyle = a.g === c.g ? O.r("mavi", .45) : O.r("soluk", .18); g.lineWidth = 1; g.beginPath(); g.moveTo(P[0][0], P[0][1]);
        for (var j = 1; j < P.length - 1; j++) { var mx = (P[j][0] + P[j + 1][0]) / 2, my = (P[j][1] + P[j + 1][1]) / 2; g.quadraticCurveTo(P[j][0], P[j][1], j === P.length - 2 ? P[j + 1][0] : mx, j === P.length - 2 ? P[j + 1][1] : my); }
        g.stroke(); n++; });
      return n;
    });
  }).catch(function () { O.bos(kap); });
  return true;
};

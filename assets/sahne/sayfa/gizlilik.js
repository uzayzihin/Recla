/* feyz: Ben Fry, "The Preservation of Favoured Traces" (2009) · https://benfry.com/traces/ */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/gizlilik"] = function (kap, main) {
  var O = window.kzO, kok = main.querySelector("article") || main, canli = kok.querySelectorAll("h2, h3, p, li").length;
  O.json("/assets/sahne/veri/gizlilik-iz.json").then(function (v) {
    if (!v || !v.iz || !v.iz.length || Math.abs(canli - v.iz.length) > 3) return O.bos(kap);
    var RENK = [["soluk", .35], ["mavi", .9], ["yesil", .9], ["sari", .9], ["tuz", .9], ["yazi", .95]], t = O.tuval(kap);
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, top = v.iz.reduce(function (a, b) { return a + b.n + 40; }, 0);
      /* sütun sayısı ve harf ölçeği: blokların alana sığdığı en büyük ölçek */
      var sut = W > H ? 4 : 2, gw = (W - (sut - 1) * 12) / sut, satH = 3, ara = 2, olc = gw * (H / (satH + ara)) * sut / top * .9;
      var x = A.x0, y = A.y0, s = 0, gor = v.iz.length * p;
      for (var i = 0; i < gor; i++) { var e = v.iz[i], L = e.n * olc, R = RENK[Math.min(e.s, RENK.length - 1)], h = /h/.test(e.e) ? satH + 2 : satH;
        if (/h/.test(e.e)) { y += ara * 2; }
        g.fillStyle = O.r(R[0], R[1]);
        while (L > 0) { if (y + h > A.y1) { s++; y = A.y0; x = A.x0 + s * (gw + 12); if (s >= sut) return n; } var w = Math.min(L, A.x0 + s * (gw + 12) + gw - x); g.fillRect(x, y, Math.max(1, w), h); L -= w; x += w;
          if (L > 0 || x >= A.x0 + s * (gw + 12) + gw - 2) { x = A.x0 + s * (gw + 12); y += h + ara; } }
        x = A.x0 + s * (gw + 12); y += h + ara; n++; }
      return n;
    });
  }).catch(function () { O.bos(kap); });
  return true;
};

/* /kaynak-izi (KAYAR · dizin) · feyz: Eugene Garfield, HistCite tarih grafiği (historiograph; atıf ağı, 1964-) · http://garfield.library.upenn.edu/histcomp/ · https://en.wikipedia.org/wiki/Eugene_Garfield
   Garfield: kaynaklar düğüm, atıf düz ok; çok atıf alan düğüm büyür; ağ okunarak bir alanın neye dayandığı görülür.
   Veri: sayfanın kendi kayıtları (section.r-iz-kayit, sayfadaki sırasıyla) ve her kaydın "kullanan sayfa" listesi (ul.r-iz-yer; "×N" = o sayfada N kez).
   Biçim: üst sıra = Kaynak İzi kayıtları; alt sıra = kullanan sayfalar (en çok dayanan solda); her kullanım bir çizgi (kalınlık = ×N);
   alt düğüm boyu = dayandığı kayıt sayısı. Yazı yok. Sahne üst bantta. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/kaynak-izi"] = function (kap, main) {
  var O = window.kzO, kay = [], say = {};
  [].slice.call(main.querySelectorAll("section.r-iz-kayit")).forEach(function (s) { var b = [];
    s.querySelectorAll("ul.r-iz-yer li").forEach(function (li) { var a = li.querySelector("a[href]"); if (!a) return; var y = a.getAttribute("href").split("#")[0], m = (li.textContent.match(/×(\d+)/) || [0, 1])[1];
      b.push([y, +m]); say[y] = (say[y] || 0) + 1; }); kay.push(b); });
  if (!kay.length) return O.bos(kap);
  var sayfa = Object.keys(say).sort(function (a, b) { return say[b] - say[a] || (a < b ? -1 : 1); }), ix = {}; sayfa.forEach(function (s, i) { ix[s] = i; });
  var mS = say[sayfa[0]] || 1, t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, K = kay.length, S = sayfa.length, y1 = A.y0 + 8, y2 = A.y1 - 10;
    var xk = function (i) { return A.x0 + (i + .5) * W / K; }, xs = function (j) { return A.x0 + (j + .5) * W / S; };
    kay.forEach(function (b, i) { if (i / K > p) return; b.forEach(function (u) { g.strokeStyle = O.r("mavi", .06 + Math.min(.25, u[1] * .03)); g.lineWidth = Math.min(2.5, .5 + u[1] * .2);
      g.beginPath(); g.moveTo(xk(i), y1); g.lineTo(xs(ix[u[0]]), y2); g.stroke(); n++; }); });
    kay.forEach(function (b, i) { g.fillStyle = b.length ? O.r("sari", .9) : O.r("soluk", .4); g.fillRect(xk(i) - .6, y1 - 4, 1.2, 4 + Math.min(10, b.length * .4)); });
    sayfa.forEach(function (s, j) { var r = 1 + Math.sqrt(say[s] / mS) * 6 * O.ara(p, .5, 1); g.fillStyle = O.r("yazi", .85); O.daire(g, xs(j), y2, r); g.fill(); n++; });
    return n;
  });
  return true;
};

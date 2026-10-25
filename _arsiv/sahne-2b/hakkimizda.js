/* /hakkimizda · feyz: Andrew Caudwell, Gource, son kare · https://github.com/acaudwell/Gource
   Gource bir projenin dosya ağacını kökten dallanan bir çalı gibi çizer; burada ağaç sayfanın KENDİ metnidir:
   kök = sayfa · kol = bölüm (sırasıyla, çevre payı yazı miktarıyla orantılı) · yaprak = paragraf ya da madde (soluk) ·
   bağlantı (mavi) · Kaynak İzi kodu (sarı). Veri yalnız sayfanın DOM'u; dış dosya yok. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/hakkimizda"] = function (kap, main) {
  var O = window.kzO; main = main || document.querySelector("main");
  if (!main) return O.bos(kap);
  var depo = main.querySelector(".kzg-depo"), kok = depo ? [].slice.call(depo.children) : [].slice.call(main.children);
  var dallar = kok.map(function (b) {
    var yaprak = [];
    [].slice.call(b.querySelectorAll("p, li, a[href], code.k")).forEach(function (e) {
      if (e.matches("code.k")) yaprak.push("sari");
      else if (e.matches("a[href]")) { if (!e.closest("code.k")) yaprak.push("mavi"); }
      else if (!(e.tagName === "P" && e.closest("li")) && O.metin(e).length >= 2) yaprak.push("soluk");
    });
    return { yaprak: yaprak, uzun: O.metin(b).length };
  }).filter(function (x) { return x.yaprak.length; });
  if (!dallar.length) return O.bos(kap);
  var top = dallar.reduce(function (s, x) { return s + x.uzun + 40; }, 0);
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, R = Math.min(A.x1 - A.x0, A.y1 - A.y0) / 2 * .9, a0 = -Math.PI / 2, buyu = O.ara(p, 0, .7);
    dallar.forEach(function (d) {
      var pay = (d.uzun + 40) / top * Math.PI * 2, am = a0 + pay / 2, r1 = R * .5 * buyu, x1 = cx + Math.cos(am) * r1, y1 = cy + Math.sin(am) * r1;
      g.strokeStyle = O.r("cizgi", .9); g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x1, y1); g.stroke();
      var gor = Math.round(d.yaprak.length * O.ara(p, .4, 1));
      for (var i = 0; i < gor; i++) {
        var r = 6 + Math.sqrt(i) * 3.2, a = am + i * 2.39996, x = x1 + Math.cos(a) * r, y = y1 + Math.sin(a) * r, renk = d.yaprak[i];
        g.strokeStyle = O.r("cizgi", .35); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y); g.stroke();
        g.fillStyle = O.r(renk, renk === "soluk" ? .55 : .9); O.daire(g, x, y, renk === "soluk" ? 1.4 : 1.8); g.fill(); n++;
      }
      g.fillStyle = O.r("yazi", .8); O.daire(g, x1, y1, 2.2); g.fill();
      a0 += pay; n++;
    });
    g.fillStyle = O.r("mavi", 1); O.daire(g, cx, cy, 3.5); g.fill();
    return n;
  });
  return true;
};

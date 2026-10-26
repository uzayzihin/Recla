/* /developers · feyz: Ben Shneiderman, treemap (1991, Maryland HCIL) · https://www.cs.umd.edu/hcil/treemap-history/
   Treemap: hiyerarşi iç içe dikdörtgen; alan = içerdiği öğe sayısı. (Kare-yakın bölme: Bruls, Huizing, van Wijk 2000 "squarified".)
   Veri: sayfanın kendi bölümleri (h2 grupları) ve her bölümdeki öğeler: madde (li) · tablo satırı (tr) · kod parçası (code, Kaynak İzi hariç) · bağlantı.
   Biçim: bölüm = dış dikdörtgen (alan = öğe sayısı); içinde öğe başına hücre: madde soluk, tablo satırı mavi, kod sarı, bağlantı yeşil çerçeve.
   Öğesi olmayan bölüm çizilmez. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/developers"] = function (kap, main) {
  var O = window.kzO, bol = [];
  [].slice.call(main.querySelectorAll(".kzg-depo > *")).forEach(function (b) { var o = [];
    b.querySelectorAll("li").forEach(function () { o.push("li"); }); b.querySelectorAll("tr").forEach(function (r) { if (r.querySelector("td")) o.push("tr"); });
    b.querySelectorAll("code:not(.k)").forEach(function () { o.push("code"); }); b.querySelectorAll("a[href]").forEach(function () { o.push("a"); });
    if (o.length) bol.push(o); });
  if (!bol.length) return O.bos(kap);
  function sq(deger, x, y, w, h) { /* squarified: değerleri dikdörtgene yerleştir */
    var top = deger.reduce(function (a, b) { return a + b; }, 0), out = [], kalan = deger.map(function (v, i) { return { v: v * w * h / top, i: i }; });
    while (kalan.length) { var kisa = Math.min(w, h), sat = [], en = Infinity;
      while (kalan.length) { var dene = sat.concat([kalan[0]]), s = dene.reduce(function (a, b) { return a + b.v; }, 0), mx = Math.max.apply(null, dene.map(function (d) { return d.v; })), mn = Math.min.apply(null, dene.map(function (d) { return d.v; }));
        var oran = Math.max(kisa * kisa * mx / (s * s), s * s / (kisa * kisa * mn)); if (oran > en) break; en = oran; sat = dene; kalan.shift(); }
      var s2 = sat.reduce(function (a, b) { return a + b.v; }, 0), kal = s2 / kisa, o = 0;
      sat.forEach(function (d) { var u = d.v / kal; if (w >= h) out[d.i] = [x, y + o, kal, u]; else out[d.i] = [x + o, y, u, kal]; o += u; });
      if (w >= h) { x += kal; w -= kal; } else { y += kal; h -= kal; } }
    return out; }
  var t = O.tuval(kap), RENK = { li: ["soluk", .35], tr: ["mavi", .7], code: ["sari", .75], a: ["yesil", .9] };
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, dis = sq(bol.map(function (b) { return b.length; }), A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
    bol.forEach(function (b, i) { var r = dis[i], a = O.ara(p, i / bol.length * .5, .5 + i / bol.length * .5); if (a <= 0) return;
      var ic = sq(b.map(function () { return 1; }), r[0] + 3, r[1] + 3, r[2] - 6, r[3] - 6);
      b.forEach(function (tip, j) { if (j / b.length > a) return; var c = ic[j], R = RENK[tip];
        if (tip === "a") { g.strokeStyle = O.r(R[0], R[1]); g.lineWidth = 1; g.strokeRect(c[0] + 1.5, c[1] + 1.5, c[2] - 3, c[3] - 3); }
        else { g.fillStyle = O.r(R[0], R[1]); g.fillRect(c[0] + 1, c[1] + 1, c[2] - 2, c[3] - 2); } n++; });
      g.strokeStyle = O.r("yazi", .7); g.lineWidth = 1.5; g.strokeRect(r[0] + .5, r[1] + .5, r[2] - 1, r[3] - 1); });
    return n;
  });
  return true;
};

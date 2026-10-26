/* /robots/araclar · feyz: Willard Cope Brinton, "Graphic Methods for Presenting Facts" (1914), orantılı kareler (alan karşılaştırması)
   https://en.wikipedia.org/wiki/Willard_Cope_Brinton · https://archive.org/details/graphicmethodsfo00brinrich
   Brinton: miktarlar yan yana kare; kenar değil ALAN orantılı; tabanlar aynı çizgide, okur alanı karşılaştırır.
   Veri: sayfanın kendi ilk paragrafındaki sınıf sayıları ("… adı 116 · … programı 208 · betik 3871 · adı gizli 108") ve
   dış servis paragrafındaki sayılar ("31 araç, 23 sahip. 20 … kullanıldığı … 2 … denendi … 9 … yalnız kodda").
   Biçim: üst sıra sınıf başına kare (alan = sayı), "adı gizli" yalnız çerçeve; alt sıra dış servis kareleri aynı ölçekte değil, kendi ölçeğinde
   (kullanıldı yeşil · denendi-çalışmadı tuz · yalnız kodda çerçeve). Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/araclar"] = function (kap, main) {
  var O = window.kzO, ps = [].slice.call(main.querySelectorAll("p")).map(function (p) { return O.metin(p); });
  var sinif = [], dis = null;
  ps.some(function (s) { var m = s.match(/^\s*[\d.]+\s*araç:\s*([^.]+(?:\.\d)?[^.]*)\./); if (!m) return false;
    m[1].split("·").forEach(function (x) { var v = (x.match(/(\d[\d.]*)\s*$/) || [])[1]; if (v) sinif.push({ v: O.sayi(v), gizli: /gizli/.test(x) }); }); return sinif.length > 0; });
  ps.some(function (s) { var a = s.match(/(\d+)\s*araç,\s*\d+\s*sahip/); if (!a) return false; var k = (s.match(/(\d+)\s*aracın kullanıldığı/) || [])[1], d = (s.match(/(\d+)\s*araç denendi/) || [])[1], y = (s.match(/(\d+)\s*araç yalnız/) || [])[1];
    dis = [["yesil", +(k || 0), 1], ["tuz", +(d || 0), 1], ["soluk", +(y || 0), 0]]; return true; });
  if (!sinif.length && !dis) return O.bos(kap);
  var t = O.tuval(kap);
  function sira(g, kalem, x0, x1, taban, enBuyukKenar, a) { var top = kalem.reduce(function (s, k) { return s + Math.sqrt(k.v); }, 0), bos = 10 * (kalem.length - 1);
    var olc = Math.min(enBuyukKenar / Math.sqrt(Math.max.apply(null, kalem.map(function (k) { return k.v; })) || 1), (x1 - x0 - bos) / (top || 1)), x = x0, n = 0;
    kalem.forEach(function (k) { var s = Math.sqrt(k.v) * olc * a; if (k.dolu) { g.fillStyle = O.r(k.renk, .85); g.fillRect(x, taban - s, s, s); } else { g.strokeStyle = O.r(k.renk, .6); g.lineWidth = 1; g.strokeRect(x + .5, taban - s + .5, s - 1, s - 1); } x += Math.sqrt(k.v) * olc + 10; n++; });
    g.strokeStyle = O.r("cizgi", 1); g.beginPath(); g.moveTo(x0, taban + .5); g.lineTo(x1, taban + .5); g.stroke(); return n; }
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, H = A.y1 - A.y0, a = O.yumus(p);
    if (sinif.length) n += sira(g, sinif.map(function (c) { return { v: c.v, renk: c.gizli ? "soluk" : "yazi", dolu: !c.gizli }; }), A.x0, A.x1, A.y0 + H * (dis ? .62 : .9), H * (dis ? .55 : .85), a);
    if (dis) n += sira(g, dis.filter(function (d) { return d[1]; }).map(function (d) { return { v: d[1], renk: d[0], dolu: !!d[2] }; }), A.x0, A.x0 + (A.x1 - A.x0) * .6, A.y1 - 4, H * .26, O.ara(p, .4, 1));
    return n;
  });
  return true;
};

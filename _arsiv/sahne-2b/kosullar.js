/* /kosullar (KAYAR) · feyz: Stefanie Posavec, "Writing Without Words" · Sentence Drawings (2006, Kerouac On the Road) · https://stefanieposavec.com/writing-without-words
   Posavec: her cümle bir çizgi; çizgi boyu = cümledeki kelime sayısı; her cümle sonunda sağa 90° dönülür; renk = bölüm (tema).
   Veri: sayfanın kendi metni (article içindeki p · li), cümlelere bölünmüş; bölüm = sıradaki h2. Yazı yok. Sahne üst bantta. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/kosullar"] = function (kap, main) {
  var O = window.kzO, kok = main.querySelector("article") || main, bol = -1, cum = [];
  [].slice.call(kok.querySelectorAll("h2, p, li")).forEach(function (e) { if (e.tagName === "H2") { bol++; return; } if (e.tagName === "P" && e.closest("li")) return;
    O.metin(e).split(/(?<=[.!?:;])\s+/).forEach(function (s) { var w = s.split(/\s+/).filter(function (x) { return /[\wçğıöşü]/i.test(x); }).length; if (w) cum.push({ w: w, b: Math.max(0, bol) }); }); });
  if (cum.length < 3) return O.bos(kap);
  var RENK = ["mavi", "tuz", "yesil", "sari", "yazi", "soluk"], t = O.tuval(kap);
  /* önce birim boyda yürü, sonra alana sığdır */
  var x = 0, y = 0, yon = 0, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], yol = [[0, 0]], mnx = 0, mxx = 0, mny = 0, mxy = 0;
  cum.forEach(function (c) { x += D[yon][0] * c.w; y += D[yon][1] * c.w; yol.push([x, y]); yon = (yon + 1) % 4; mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); });
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, s = Math.min((A.x1 - A.x0) / (mxx - mnx || 1), (A.y1 - A.y0) / (mxy - mny || 1)) * .94, ox = A.x0 + ((A.x1 - A.x0) - (mxx - mnx) * s) / 2 - mnx * s, oy = A.y0 + ((A.y1 - A.y0) - (mxy - mny) * s) / 2 - mny * s;
    var gor = cum.length * p; g.lineWidth = 1.1; g.lineCap = "round";
    for (var i = 0; i < Math.ceil(gor); i++) { var a = yol[i], b = yol[i + 1], u = Math.min(1, gor - i);
      g.strokeStyle = O.r(RENK[cum[i].b % RENK.length], .8); g.beginPath(); g.moveTo(ox + a[0] * s, oy + a[1] * s); g.lineTo(ox + (a[0] + (b[0] - a[0]) * u) * s, oy + (a[1] + (b[1] - a[1]) * u) * s); g.stroke(); n++; }
    return n;
  });
  return true;
};

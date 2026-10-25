/* /robots/kayitlar · feyz: İnka khipu düğümlü ip kayıtları (Harvard Khipu Database / Khipu Field Guide) · https://www.khipufieldguide.com/ · https://en.wikipedia.org/wiki/Khipu
   Khipu kuralı: ana ipten sarkan her ip bir sayı; ondalık basamaklar ipte ayrı kümeler (yüzler üstte, onlar ortada, birler altta),
   birlerde uzun düğüm; sıfır basamak düğümsüz boşluk. Bir üst ip, sarkan iplerin toplamını taşır (khipularda görülen toplam ipi).
   Veri: sayfanın kendi satırları "… kaydı (… kesiti): N hüküm/koşu" (beş günlük). Sayısı olmayan satır ip almaz. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/kayitlar"] = function (kap, main) {
  var O = window.kzO, sayi = [];
  [].slice.call(main.querySelectorAll("p, li, a")).forEach(function (e) { if (e.closest(".kzg-ozet, .kzg-ozet-d")) return; var s = O.metin(e), m = s.match(/kaydı\s*\([^)]*\):\s*(\d[\d.]*)\s*(hüküm|koşu)/);
    if (m && !sayi.some(function (x) { return x.s === s; })) sayi.push({ s: s, v: O.sayi(m[1]), tur: m[2] }); });
  if (!sayi.length) return O.bos(kap);
  var top = sayi.reduce(function (a, b) { return a + b.v; }, 0), t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = sayi.length, ana = A.y0 + H * .12, boy = H * .8, ara = W / (k + 2);
    g.strokeStyle = O.r("soluk", .8); g.lineWidth = 2.4; g.beginPath(); g.moveTo(A.x0 + 6, ana); g.quadraticCurveTo(A.x0 + W / 2, ana - 8, A.x1 - 6, ana); g.stroke();
    function ip(x, y0, v, renk, a) { var L = boy * a; g.strokeStyle = renk; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + 3, y0 + L * .3, x - 3, y0 + L * .7, x, y0 + L); g.stroke();
      var bas = String(Math.round(v)).split("").reverse(), yer = [.82, .55, .3, .1]; /* birler, onlar, yüzler, binler */
      bas.forEach(function (c, b) { var d = +c, yy = y0 + boy * yer[b]; if (yy > y0 + L) return;
        if (b === 0 && d > 0) { g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 2, yy - d * 2.4); g.lineTo(x + 2, yy + d * 2.4); g.stroke(); g.lineWidth = 2; n++; return; }
        for (var q = 0; q < d; q++) { g.fillStyle = renk; O.daire(g, x, yy - (d - 1) * 4.2 + q * 8.4, 3.6); g.fill(); n++; } }); }
    sayi.forEach(function (s, i) { var a = O.ara(p, i / k * .5, .5 + i / k * .5); if (a > 0) ip(A.x0 + ara * (i + 1.5), ana + 2, s.v, s.tur === "hüküm" ? O.r("sari", .9) : O.r("yazi", .85), a); });
    /* toplam ipi: ana ipin üstünden yukarı değil, başta ayrı (renk mavi) */
    var at = O.ara(p, .6, 1); if (at > 0) ip(A.x0 + ara * .6, ana + 2, top, O.r("mavi", .9), at);
    return n;
  });
  return true;
};

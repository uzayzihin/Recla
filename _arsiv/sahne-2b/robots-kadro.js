/* /robots/kadro · feyz: Herman Chernoff, "Chernoff faces" (Journal of the American Statistical Association, 1973) · https://en.wikipedia.org/wiki/Chernoff_face
   Veri: /robots/kalici.json (18 kalıcı robot, ölçüm anı dosyada). Her robot bir yüz; yüz özelliği = robotun kendi sayısı:
   yüz boyu = toplam koşu · gülüş = biten / toplam · kaş çatıklığı = yarım kalan / toplam · göz büyüklüğü = hafıza satırı ·
   burun boyu = geçmişteki koşu · ağız genişliği = deftere düşen kayıt / iş fişi · göz bebeği mavi = şu an beklemede iş var ·
   yeşil halka = şu an koşuyor (ölçüm anında 0 ise hiçbiri yeşil değil). Dizi sırası = dosyadaki sıra. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/kadro"] = function (kap) {
  var O = window.kzO;
  O.json("/robots/kalici.json").then(function (d) {
    var R = (d && d.robotlar || []).filter(function (r) { return r.kosu && r.kosu.toplam != null; });
    if (!R.length) return O.bos(kap);
    var mx = function (f) { return Math.max.apply(null, R.map(f)) || 1; };
    var mT = mx(function (r) { return r.kosu.toplam; }), mH = mx(function (r) { return (r.hafiza || {}).satir || 0; }), mG = mx(function (r) { return (r.gecmis || {}).kosu || 0; });
    var t = O.tuval(kap);
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = R.length, sut = W > H * 1.4 ? 6 : W > H * .8 ? 5 : 3, sat = Math.ceil(k / sut), hu = Math.min(W / sut, H / sat);
      R.forEach(function (r, i) {
        var a = O.ara(p, i / k * .6, i / k * .6 + .4); if (a <= 0) return;
        var cx = A.x0 + (W - hu * sut) / 2 + (i % sut + .5) * hu, cy = A.y0 + (H - hu * sat) / 2 + (Math.floor(i / sut) + .5) * hu;
        var K = r.kosu, oran = K.toplam ? K.bitti / K.toplam : 0, yar = K.toplam ? K.yarim / K.toplam : 0;
        var s = hu * .42 * (.55 + .45 * Math.sqrt(K.toplam / mT)) * a, fis = (r.kaynak_izi || {}).fis || 0, def = (r.kaynak_izi || {}).defter || 0;
        g.lineWidth = 1.2; g.strokeStyle = O.r("yazi", .82);
        g.beginPath(); g.ellipse(cx, cy, s * .82, s, 0, 0, Math.PI * 2); g.stroke();
        if (K.kosuyor > 0) { g.strokeStyle = O.r("yesil", .9); g.beginPath(); g.ellipse(cx, cy, s * .82 + 4, s + 4, 0, 0, Math.PI * 2); g.stroke(); g.strokeStyle = O.r("yazi", .82); }
        var ey = cy - s * .28, ex = s * .33, er = s * (.07 + .13 * Math.sqrt(((r.hafiza || {}).satir || 0) / mH));
        [-1, 1].forEach(function (yon) { O.daire(g, cx + yon * ex, ey, er); g.stroke(); if (K.beklemede > 0) { g.fillStyle = O.r("mavi", 1); O.daire(g, cx + yon * ex, ey, er * .45); g.fill(); }
          var ka = yar * 2.2 * yon; g.beginPath(); g.moveTo(cx + yon * ex - Math.cos(ka) * er * 1.4, ey - er * 1.9 + Math.sin(ka) * er * 1.4 * -1); g.lineTo(cx + yon * ex + Math.cos(ka) * er * 1.4, ey - er * 1.9 + Math.sin(ka) * er * 1.4); g.stroke(); });
        var bu = s * (.12 + .3 * (((r.gecmis || {}).kosu || 0) / mG)); g.beginPath(); g.moveTo(cx, cy - s * .12); g.lineTo(cx, cy - s * .12 + bu); g.stroke();
        var ag = s * (.2 + .3 * Math.min(1, fis ? def / fis / 1.6 : 0)), gul = (oran - .5) * 2 * s * .32, my = cy + s * .48;
        g.beginPath(); g.moveTo(cx - ag, my); g.quadraticCurveTo(cx, my + gul, cx + ag, my); g.stroke();
        n++;
      });
      return n;
    });
  }).catch(function () { O.bos(kap); });
  return true;
};

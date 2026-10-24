/* /calisan · feyz: Eadweard Muybridge, "The Horse in Motion" (1878; art arda kameralarla kare kare hareket) · https://en.wikipedia.org/wiki/The_Horse_in_Motion
   Muybridge: bir hareket, şerit hâlinde dizilmiş eşit karelerle kaydedilir; kare sayısı = yakalanan an sayısı.
   Veri: sayfanın "Paralel robotlar" satırları ("… N 7 günde"). Robot = bir film şeridi (delikli kenarlı); şeritteki dolu kare = o robotun
   7 günlük bir kayıt satırı. 0 olan robotun şeridi boş (yalnız delikler). Kare içi parlaklık eşit; anlam yalnız sayıda. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/calisan"] = function (kap, main) {
  var O = window.kzO, rob = [];
  [].slice.call(main.querySelectorAll("*")).forEach(function (e) { if (e.closest(".kzg-ekran")) return; var s = O.metin(e), m = s.match(/^(\d[\d.]*)\s*7 günde$/); if (!m) return;
    if ([].slice.call(e.children).some(function (c) { return /^(\d[\d.]*)\s*7 günde$/.test(O.metin(c)); })) return; rob.push(O.sayi(m[1])); });
  if (!rob.length) return O.bos(kap);
  var mx = Math.max.apply(null, rob.concat([1])), t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = rob.length, sh = H / k, kh = sh * .62, del = sh * .1;
    /* kare boyu: en kalabalık şerit tek ya da iki sıraya sığsın */
    var sira = mx > W / (kh * .9) ? 2 : 1, kw = Math.max(2, Math.min(kh * .9, W * sira / mx)) , kh2 = (kh - (sira - 1) * 2) / sira;
    rob.forEach(function (v, i) { var y = A.y0 + i * sh + (sh - kh - del * 2) / 2;
      g.fillStyle = O.r("cizgi", .35); g.fillRect(A.x0, y, W, kh + del * 2);
      g.fillStyle = "#04060c"; for (var x = A.x0 + 3; x < A.x1 - 3; x += 7) { g.fillRect(x, y + 1, 3, del - 2); g.fillRect(x, y + kh + del + 1, 3, del - 2); }
      var gor = Math.floor(v * O.ara(p, i / k * .4, .6 + i / k * .4)), satir = Math.ceil(v / sira) || 1;
      for (var j = 0; j < gor; j++) { var sr = Math.floor(j / satir), kol = j % satir, kx = A.x0 + kol * (W / satir), ky = y + del + sr * (kh2 + 2);
        g.fillStyle = O.r("yazi", .85); g.fillRect(kx + .5, ky, Math.max(1, W / satir - 1.5), kh2); n++; }
      if (!v) n++; });
    return n;
  });
  return true;
};

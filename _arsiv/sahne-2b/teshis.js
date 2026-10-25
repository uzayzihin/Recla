/* /teshis (KAYAR · form) · feyz: Herman Snellen, göz muayene tablosu (1862) · https://en.wikipedia.org/wiki/Snellen_chart
   Snellen: satır satır küçülen harfler; muayene yukarıdan aşağı okunarak yapılır.
   Veri: sayfanın kendi teşhis formu: alan sırası, alan etiketinin harf sayısı, zorunlu mu, alan türü.
   Biçim: alan başına bir satır (sırasıyla, Snellen gibi aşağı doğru küçülür); satırdaki blok sayısı = etiketin harf sayısı (en çok 14, fazlası ince çizgi);
   zorunlu alan dolu blok, isteğe bağlı çerçeve; onay kutusu tek kare. Satır boyunun küçülmesi yalnız sıradır, veri değil. Yazı yok. Sahne üst bantta. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/teshis"] = function (kap, main) {
  var O = window.kzO, al = [].slice.call(main.querySelectorAll("input:not([type=hidden]), textarea, select")).filter(function (i) { return !i.closest("[hidden]") && i.name !== "web"; }).map(function (i) {
    var et = i.labels && i.labels[0] ? O.metin(i.labels[0]) : (i.placeholder || i.name || ""); return { n: et.replace(/\s+/g, "").length, z: i.required, kutu: i.type === "checkbox" }; });
  if (!al.length) return O.bos(kap);
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = al.length, olc = [], top = 0;
    for (var i = 0; i < k; i++) { olc.push(1 - i * .7 / k); top += olc[i]; }
    var y = A.y0, birim = H / (top * 1.35);
    al.forEach(function (a, i) { var h = birim * olc[i], m = a.kutu ? 1 : Math.min(14, a.n), gw = Math.min(h * .8, (W - 50) / (m * 1.45)), top2 = m * gw + (m - 1) * gw * .45, x = A.x0 + (W - top2) / 2, gor = O.ara(p, i / k * .7, .3 + i / k * .7);
      for (var j = 0; j < m * gor; j++) { var bx = x + j * gw * 1.45; if (a.z) { g.fillStyle = O.r("yazi", .9); g.fillRect(bx, y, gw, h); } else { g.strokeStyle = O.r("soluk", .6); g.lineWidth = 1; g.strokeRect(bx + .5, y + .5, gw - 1, h - 1); } n++; }
      if (a.n > 14 && gor >= 1) { g.strokeStyle = O.r("soluk", .5); g.beginPath(); g.moveTo(x + top2 + gw * .5, y + h / 2); g.lineTo(x + top2 + gw * .5 + Math.min(40, (a.n - 14) * 2), y + h / 2); g.stroke(); }
      y += h * 1.35; });
    return n;
  });
  return true;
};

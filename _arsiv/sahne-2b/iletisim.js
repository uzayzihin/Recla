/* /iletisim · feyz: Ebenezer Howard, "Garden City" şeması (To-morrow: A Peaceful Path to Real Reform, 1898; merkez bahçe, altı bulvar, mahalle dilimleri) · https://en.wikipedia.org/wiki/Garden_city_movement
   Howard: daire şehir; ortada ortak alan, bulvarlarla eşit dilimlere (ward) bölünür; yapılar merkezden dışa halkalara dizilir.
   Veri: sayfanın kendi bölümleri (h2 grupları) ve her bölümdeki bağlantılar. Bölüm = dilim (bulvarlarla ayrılır); bağlantı = yapı:
   iç sayfa iç halkada, e-posta orta halkada, dış hesap dış halkada. Birden çok bölümde geçen aynı adres = merkezdeki ortak alanda tek yapı,
   kendi dilimlerine ince yolla bağlı. Bağlantısı olmayan bölüm boş dilim. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/iletisim"] = function (kap, main) {
  var O = window.kzO, dil = [];
  [].slice.call(main.querySelectorAll(".kzg-depo > *")).forEach(function (b) { var d = []; b.querySelectorAll("a[href]").forEach(function (a) { var h = a.getAttribute("href").replace(/\?.*$/, ""); if (d.indexOf(h) < 0) d.push(h); }); if (b.querySelector("h2") || d.length) dil.push(d); });
  if (!dil.length) return O.bos(kap);
  var say = {}; dil.forEach(function (d) { d.forEach(function (h) { say[h] = (say[h] || 0) + 1; }); });
  var ortak = Object.keys(say).filter(function (h) { return say[h] > 1; });
  function halka(h) { return /^mailto:|^tel:/.test(h) ? 1 : /^https?:/.test(h) ? 2 : 0; }
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, R = Math.min(A.x1 - A.x0, A.y1 - A.y0) / 2 * .95, k = dil.length, rM = R * .2, RH = [R * .42, R * .64, R * .86];
    g.strokeStyle = O.r("cizgi", 1); g.lineWidth = 1; RH.concat([R]).forEach(function (r) { O.daire(g, cx, cy, r * O.ara(p, 0, .3)); g.stroke(); });
    g.fillStyle = O.r("yesil", .12); O.daire(g, cx, cy, rM); g.fill();
    for (var i = 0; i < k; i++) { var a = -Math.PI / 2 + i / k * Math.PI * 2; g.strokeStyle = O.r("soluk", .45); g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * rM, cy + Math.sin(a) * rM); g.lineTo(cx + Math.cos(a) * R * O.ara(p, .1, .4), cy + Math.sin(a) * R * O.ara(p, .1, .4)); g.stroke(); }
    var oy = {}; ortak.forEach(function (h, j) { var a = j / Math.max(1, ortak.length) * Math.PI * 2; oy[h] = [cx + Math.cos(a) * rM * .5, cy + Math.sin(a) * rM * .5]; });
    dil.forEach(function (d, i) { var a0 = -Math.PI / 2 + i / k * Math.PI * 2, a1 = a0 + Math.PI * 2 / k, kat = [[], [], []];
      d.forEach(function (h) { if (oy[h]) return; kat[halka(h)].push(h); });
      kat.forEach(function (l, hk) { l.forEach(function (h, j) { if (O.ara(p, .35, 1) < (j + 1) / (l.length + 1)) return; var a = a0 + (a1 - a0) * (j + 1) / (l.length + 1), x = cx + Math.cos(a) * RH[hk], y = cy + Math.sin(a) * RH[hk], s = 7;
        g.fillStyle = hk === 2 ? O.r("mavi", .9) : hk === 1 ? O.r("yazi", .85) : O.r("sari", .9); g.fillRect(x - s / 2, y - s / 2, s, s); n++; }); });
      d.forEach(function (h) { if (!oy[h] || p < .7) return; var am = (a0 + a1) / 2; g.strokeStyle = O.r("yesil", .6); g.lineWidth = 1; g.beginPath(); g.moveTo(oy[h][0], oy[h][1]); g.lineTo(cx + Math.cos(am) * RH[0] * .8, cy + Math.sin(am) * RH[0] * .8); g.stroke(); }); });
    ortak.forEach(function (h) { g.fillStyle = O.r("yesil", 1); g.fillRect(oy[h][0] - 4, oy[h][1] - 4, 8, 8); n++; });
    return n;
  });
  return true;
};

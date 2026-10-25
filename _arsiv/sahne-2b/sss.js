/* /sss · feyz: Dmitri Mendeleev, periyodik tablo (1869; ilk biçimi dikey sütunlu) · https://en.wikipedia.org/wiki/Periodic_table
   Mendeleev: öğeler özelliğe göre gruplanır, gruplar sütun; boş kalan yer "henüz bulunmadı" diye boş hücre bırakılır.
   Veri: sayfanın kendi soruları (details); grup = giriş + her h2 bölümü. Hücre dolgusu = cevap uzunluğu (harf; en uzun cevap tam);
   hücredeki nokta = cevaptaki Kaynak İzi sayısı (4'ten çoksa çizgi). "itiraz" bölümü tuz çerçeve. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/sss"] = function (kap, main) {
  var O = window.kzO, grup = [];
  [].slice.call(main.querySelectorAll(".kzg-depo > *")).forEach(function (b) { var s = [].slice.call(b.querySelectorAll("details")).map(function (d) { var c = d.cloneNode(true), su = c.querySelector("summary"); if (su) su.remove();
      return { u: O.metin(c).length, k: d.querySelectorAll("code.k").length }; });
    if (s.length) grup.push({ s: s, itiraz: b.classList.contains("itiraz") || !!b.querySelector(".itiraz") }); });
  if (!grup.length) return O.bos(kap);
  var mU = Math.max.apply(null, [].concat.apply([], grup.map(function (g) { return g.s.map(function (x) { return x.u; }); }))) || 1;
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = grup.length, satir = Math.max.apply(null, grup.map(function (x) { return x.s.length; }));
    var c = Math.min(W / k, H / satir) * .9, ox = A.x0 + (W - c * k) / 2, oy = A.y0 + (H - c * satir) / 2;
    grup.forEach(function (gr, i) { gr.s.forEach(function (s, j) { if (O.ara(p, 0, 1) < (i * satir + j) / (k * satir)) return;
      var x = ox + i * c, y = oy + j * c, s0 = c * .86, f = s.u / mU;
      g.strokeStyle = gr.itiraz ? O.r("tuz", .9) : O.r("cizgi", 1); g.lineWidth = 1; g.strokeRect(x + 1, y + 1, s0, s0);
      g.fillStyle = O.r("mavi", .12 + .6 * f); g.fillRect(x + 1, y + 1 + s0 * (1 - f), s0, s0 * f);
      for (var q = 0; q < Math.min(4, s.k); q++) { g.fillStyle = O.r("sari", 1); O.daire(g, x + 6 + q * 6, y + 7, 1.8); g.fill(); }
      if (s.k > 4) { g.strokeStyle = O.r("sari", 1); g.beginPath(); g.moveTo(x + 4, y + 12); g.lineTo(x + 4 + Math.min(s0 - 8, s.k * 2), y + 12); g.stroke(); }
      n++; }); });
    return n;
  });
  return true;
};

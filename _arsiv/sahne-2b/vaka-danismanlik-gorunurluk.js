/* /vaka/danismanlik-gorunurluk · feyz: Edward Tufte, slopegraph ("table-graphic", The Visual Display of Quantitative Information, 1983;
   "Slopegraphs for comparing gradients: Slopegraph theory and practice", 2011) · https://www.edwardtufte.com/?p=118
   Veri: sayfanın kendi tabloları. Evet/hayır sütunlu her tablo (sorgu satırları) bir slopegraph dilimi:
   sütun = dikey eksen (cevap geldi → cevapta anılıyor → kaynakta anılıyor → önce → sonra), satır = sorgu.
   Değer: evet üstte, hayır altta; aynı değerdeki sorgular üst üste sıralanır (sıra = tablodaki sıra).
   Ölçülmemiş hücre (ÖLÇÜLMEDİ) çizilmez: çizgi orada kesilir, eksen kesikli kalır. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/vaka/danismanlik-gorunurluk"] = function (kap, main) {
  var O = window.kzO, eksen = [], satirAd = [];
  function deger(s) { if (O.olculmedi(s)) return null; if (/^\s*(evet|var)\b/i.test(s)) return 1; if (/^\s*(hayır|yok)\b/i.test(s)) return 0; return undefined; }
  O.tablolar(main).forEach(function (t) {
    t.bas.forEach(function (b, j) { if (/kaynak izi|fark|sorgu|ölçüt/.test(b)) return;
      var col = t.satir.map(function (r) { return deger(r[j] || ""); }); if (col.some(function (v) { return v === undefined; })) return;
      if (!t.satir.length) return; eksen.push({ deger: col, olcum: col.filter(function (v) { return v !== null; }).length });
      if (!satirAd.length) satirAd = t.satir.map(function (r) { return r[0]; }); });
  });
  if (!eksen.length) return O.bos(kap);
  var N = satirAd.length, t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, k = eksen.length, W = A.x1 - A.x0, H = A.y1 - A.y0, pad = 18;
    var x = function (i) { return A.x0 + pad + (W - pad * 2) * (k === 1 ? .5 : i / (k - 1)); };
    var y = function (e, s) { var v = eksen[e].deger[s]; if (v == null) return null; var ayni = 0; for (var q = 0; q < s; q++) if (eksen[e].deger[q] === v) ayni++;
      var bant = (H - pad * 2) * .32, taban = v === 1 ? A.y0 + pad : A.y1 - pad - bant; return taban + bant * (ayni + .5) / N; };
    /* eksenler */
    for (var i = 0; i < k; i++) { var tam = eksen[i].olcum === N; g.strokeStyle = tam ? O.r("cizgi", .9) : O.r("soluk", .4); g.lineWidth = 1; g.setLineDash(tam ? [] : [3, 5]);
      g.beginPath(); g.moveTo(x(i), A.y0 + pad * .4); g.lineTo(x(i), A.y0 + pad * .4 + (H - pad * .8) * O.ara(p, 0, .3)); g.stroke(); g.setLineDash([]); }
    /* eğimler */
    var q = O.ara(p, .2, 1);
    for (var s = 0; s < N; s++) for (var e = 0; e < k - 1; e++) { var y1 = y(e, s), y2 = y(e + 1, s); if (y1 == null || y2 == null) continue;
      var a = O.ara(q, e / (k - 1), (e + 1) / (k - 1)); if (a <= 0) continue;
      var up = eksen[e + 1].deger[s] - eksen[e].deger[s]; g.strokeStyle = up > 0 ? O.r("yesil", .9) : up < 0 ? O.r("tuz", .85) : O.r("soluk", .55);
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(x(e), y1); g.lineTo(x(e) + (x(e + 1) - x(e)) * a, y1 + (y2 - y1) * a); g.stroke(); n++; }
    /* uçlar */
    for (e = 0; e < k; e++) for (s = 0; s < N; s++) { var yy = y(e, s); if (yy == null || q < e / Math.max(1, k - 1)) continue;
      g.fillStyle = eksen[e].deger[s] ? O.r("yesil", 1) : O.r("yazi", .85); O.daire(g, x(e), yy, 3); g.fill(); n++; }
    return n;
  });
  return true;
};

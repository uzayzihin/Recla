/* /robots/araclar-listesi (KAYAR · liste) · feyz: George Kingsley Zipf, sıra-sıklık yasası (The Psycho-Biology of Language 1935; Human Behavior and the Principle of Least Effort 1949) · https://en.wikipedia.org/wiki/Zipf%27s_law
   Zipf: öğeler sıklığa göre dizilir; log(sıra) – log(sıklık) düzleminde eğri neredeyse düz iner.
   Veri: sayfanın kendi 10 tablosu (robot · koşu; araç · çağrı). Her tablo bir eğri: sayılar büyükten küçüğe dizilir, x = log sıra, y = log sayı.
   En çok girişli tablo beyaz, öbürleri soluk; eğri üstündeki her giriş değil, eğrinin kendisi çizilir (0 koşu satırları log dışında, çizilmez). Yazı yok. Sahne üst bantta. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/araclar-listesi"] = function (kap, main) {
  var O = window.kzO, egri = [];
  O.tablolar(main).forEach(function (t) { var j = -1; t.bas.forEach(function (b, i) { if (/koşu|çağrı/.test(b)) j = i; }); if (j < 0) return;
    var v = t.satir.map(function (r) { return O.sayi(r[j]); }).filter(function (x) { return x != null && x > 0; }).sort(function (a, b) { return b - a; }); if (v.length) egri.push(v); });
  if (!egri.length) return O.bos(kap);
  var enUzun = egri.reduce(function (m, e) { return e.length > m.length ? e : m; }, egri[0]), N = Math.max.apply(null, egri.map(function (e) { return e.length; })), V = Math.max.apply(null, egri.map(function (e) { return e[0]; }));
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, lx = Math.log10(N) || 1, ly = Math.log10(V) || 1;
    var X = function (r) { return A.x0 + W * Math.log10(r) / lx; }, Y = function (v) { return A.y1 - H * Math.log10(v) / ly; };
    g.strokeStyle = O.r("cizgi", .6); g.lineWidth = 1; for (var d = 1; d <= N * 1.01; d *= 10) { g.beginPath(); g.moveTo(X(d), A.y0); g.lineTo(X(d), A.y1); g.stroke(); } for (d = 1; d <= V * 1.01; d *= 10) { g.beginPath(); g.moveTo(A.x0, Y(d)); g.lineTo(A.x1, Y(d)); g.stroke(); }
    egri.forEach(function (e, i) { var ust = e === enUzun, gor = Math.ceil(e.length * p); g.strokeStyle = ust ? O.r("yazi", .95) : O.r(["mavi", "sari", "yesil", "tuz"][i % 4], .6); g.lineWidth = ust ? 1.8 : 1.1;
      g.beginPath(); for (var r = 1; r <= gor; r++) { var x = X(r), y = Y(e[r - 1]); r === 1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
      if (e.length === 1) { g.fillStyle = g.strokeStyle; O.daire(g, X(1), Y(e[0]), 2.5); g.fill(); } n++; });
    return n;
  });
  return true;
};

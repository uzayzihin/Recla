/* feyz: Hatnote (Stephen LaPorte, Mahmoud Hashemi), "Listen to Wikipedia" (2013) · https://github.com/hatnote/listen-to-wikipedia */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/hareket"] = function (kap, main) {
  var O = window.kzO, gun = [], ay = { oca: 1, şub: 2, mar: 3, nis: 4, may: 5, haz: 6, tem: 7, ağu: 8, eyl: 9, eki: 10, kas: 11, ara: 12 };
  [].slice.call(main.querySelectorAll("h2")).forEach(function (h) { var s = O.metin(h), m = s.match(/^(\d{1,2})\s+(\S+)\s+\d{4}\s*·\s*(\d[\d.]*)\s*hareket(?:\s*·\s*(\d+)\s*geçmedi)?/i); if (!m) return;
    gun.push({ d: +m[1], a: ay[m[2].slice(0, 3).toLocaleLowerCase("tr")] || 0, n: O.sayi(m[3]), x: +(m[4] || 0) }); });
  if (!gun.length) return O.bos(kap);
  O.tablolar(main).forEach(function (t) { var j = t.bas.indexOf("dökümde"); if (j < 0 || t.bas[0] !== "gün") return;
    t.satir.forEach(function (r) { var m = (r[0] || "").match(/(\d{1,2})\s+(\S{3})/); if (!m) return; gun.forEach(function (g) { if (g.d === +m[1] && g.a === ay[m[2].toLocaleLowerCase("tr")]) g.dok = O.sayi(r[j]); }); }); });
  gun.reverse(); /* eskiden yeniye */
  var mD = Math.max.apply(null, gun.map(function (g) { return g.dok || 0; })) || 1, rnd = O.tohum("hareket"), yer = gun.map(function (g) { var a = []; for (var i = 0; i < g.n; i++) a.push([rnd(), rnd()]); return a; });
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = gun.length, cw = W / k;
    gun.forEach(function (d, i) { var cx = A.x0 + cw * (i + .5), a = O.ara(p, i / k * .6, .4 + i / k * .6); if (a <= 0) return;
      if (d.dok) { var R = Math.sqrt(d.dok / mD) * Math.min(cw * 1.6, H * .45); g.fillStyle = O.r("mavi", .07); O.daire(g, cx, A.y0 + H / 2, R * a); g.fill(); g.strokeStyle = O.r("mavi", .18); g.lineWidth = 1; g.stroke(); }
      yer[i].forEach(function (q, j) { if (j / d.n > a) return; var x = cx + (q[0] - .5) * cw * .8, y = A.y0 + 8 + q[1] * (H - 16), gec = j < d.x;
        g.strokeStyle = gec ? O.r("tuz", .95) : O.r("yazi", .7); g.lineWidth = 1; O.daire(g, x, y, 2.6 + (1 - a) * 6); g.stroke(); n++; }); });
    return n;
  });
  return true;
};

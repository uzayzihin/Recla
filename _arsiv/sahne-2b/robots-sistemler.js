/* /robots/sistemler · feyz: Moritz Stefaner, OECD Better Life Index (2011; her ülke bir çiçek, her yaprak bir ölçü) · https://truth-and-beauty.net/projects/oecd-better-life-index
   Stefaner: bir bütün tek çiçek; yaprak sayısı = ölçü sayısı, yaprak boyu = değer; yapraklar eşit açıyla dizilir.
   Veri: sayfanın ilk paragrafındaki 12 sınıf sayısı ("625 sistem, 12 sınıf: … 93 · … 50 · …") ve sınıf tablolarındaki durum işaretleri
   (● açık ya da yüklü · ○ kapalı · ◐ onay bekliyor; tablo sayısı sınıf sayısına eşitse).
   Biçim: tek çiçek, sınıf başına yaprak (alan karekök ile: yaprak boyu = √sayı); yaprak içinde kökten uca açık mavi · bekleyen sarı · kapalı soluk payı. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/sistemler"] = function (kap, main) {
  var O = window.kzO, sinif = [];
  [].slice.call(main.querySelectorAll("p")).some(function (p) { var s = O.metin(p), m = s.match(/sistem,\s*\d+\s*sınıf:\s*([^.]*)\./); if (!m) return false;
    m[1].split("·").forEach(function (x) { var v = (x.match(/(\d[\d.]*)\s*$/) || [])[1]; if (v) sinif.push({ v: O.sayi(v) }); }); return true; });
  if (!sinif.length) return O.bos(kap);
  var tb = [].slice.call(main.querySelectorAll("table"));
  if (tb.length === sinif.length) tb.forEach(function (t, i) { var s = t.textContent; sinif[i].d = { a: (s.match(/●/g) || []).length, k: (s.match(/○/g) || []).length, b: (s.match(/◐/g) || []).length }; });
  var mx = Math.max.apply(null, sinif.map(function (c) { return c.v; })), t = O.tuval(kap);
  function yaprak(g, cx, cy, aci, r0, r1, gen) { var c = Math.cos(aci), s = Math.sin(aci), nx = -s, ny = c, m = (r0 + r1) / 2;
    g.beginPath(); g.moveTo(cx + c * r0, cy + s * r0); g.quadraticCurveTo(cx + c * m + nx * gen, cy + s * m + ny * gen, cx + c * r1, cy + s * r1); g.quadraticCurveTo(cx + c * m - nx * gen, cy + s * m - ny * gen, cx + c * r0, cy + s * r0); g.closePath(); }
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, R = Math.min(A.x1 - A.x0, A.y1 - A.y0) / 2 * .96, r0 = R * .08, k = sinif.length;
    sinif.forEach(function (c, i) { var aci = -Math.PI / 2 + i / k * Math.PI * 2, L = (R - r0) * Math.sqrt(c.v / mx) * O.ara(p, i / k * .5, .5 + i / k * .5), gen = Math.min(R * .22, (r0 + L) * Math.PI / k * .9);
      if (L <= 0) return; var parca = c.d && (c.d.a + c.d.k + c.d.b) ? [["mavi", .8, c.d.a], ["sari", .85, c.d.b], ["soluk", .3, c.d.k]] : [["mavi", .6, 1]], pt = parca.reduce(function (s, q) { return s + q[2]; }, 0), o = 0;
      g.save(); yaprak(g, cx, cy, aci, r0, r0 + L, gen); g.clip();
      parca.forEach(function (q) { if (!q[2]) return; var a0 = r0 + L * o / pt, a1 = r0 + L * (o + q[2]) / pt; g.fillStyle = O.r(q[0], q[1]); g.beginPath(); g.arc(cx, cy, a1, aci - 1, aci + 1); g.arc(cx, cy, a0, aci + 1, aci - 1, true); g.closePath(); g.fill(); o += q[2]; });
      g.restore(); yaprak(g, cx, cy, aci, r0, r0 + L, gen); g.strokeStyle = O.r("yazi", .35); g.lineWidth = .8; g.stroke(); n++; });
    g.fillStyle = O.r("yazi", .9); O.daire(g, cx, cy, r0 * .6); g.fill();
    return n;
  });
  return true;
};

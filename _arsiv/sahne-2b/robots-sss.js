/* /robots/sss · feyz: Ramon Llull, Ars Magna döner diskleri ve A Figürü (1305) · https://en.wikipedia.org/wiki/Ars_Magna_(Ramon_Llull)
   Llull: iç içe döner halkalar; her halka bir terim dizisi; A Figürü terimleri birbirine çizgilerle bağlar.
   Veri: sayfanın kendi soru-cevapları (details) ve sayfanın kanıt paragrafları. Her soru bir halka; halka dilimleri = cevabın cümleleri;
   Kaynak İzi taşıyan dilim altın. Kaynak İzi taşıyan bütün dilimler A Figürü gibi birbirine kirişle bağlanır. Halkalar açılışta bir kez döner, durur. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots/sss"] = function (kap, main) {
  var O = window.kzO;
  var bloklar = [].slice.call(main.querySelectorAll("details"));
  if (!bloklar.length) bloklar = [].slice.call(main.querySelectorAll("p")).filter(function (p) { return !p.closest(".kzg-ozet-d"); });
  var halka = bloklar.map(function (b) { var tum = [], cumle = [];
    var cev = b.tagName === "DETAILS" ? [].slice.call(b.children).filter(function (c) { return c.tagName !== "SUMMARY"; }) : [b];
    cev.forEach(function (c) { var html = c.cloneNode(true); [].slice.call(html.querySelectorAll("code.k")).forEach(function (k) { k.replaceWith("⁣"); });
      html.textContent.split(/(?<=[.!?])\s+/).forEach(function (s) { if (s.replace(/⁣/g, "").trim().length > 2) cumle.push((s.match(/⁣/g) || []).length); else if (cumle.length && /⁣/.test(s)) cumle[cumle.length - 1] += (s.match(/⁣/g) || []).length; }); });
    return cumle; }).filter(function (c) { return c.length; });
  if (!halka.length) return O.bos(kap);
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, R = Math.min(A.x1 - A.x0, A.y1 - A.y0) / 2 * .94, k = halka.length, en = R / (k + 1.2), uc = [];
    halka.forEach(function (c, i) { var r1 = R - i * en, r0 = r1 - en * .78, don = (1 - p) * (i % 2 ? 1 : -1) * Math.PI * .6, m = c.length;
      c.forEach(function (iz, j) { var a0 = -Math.PI / 2 + don + j / m * Math.PI * 2, a1 = a0 + Math.PI * 2 / m - .03;
        g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath();
        if (iz) { g.fillStyle = O.r("sari", .2 + Math.min(.6, iz * .2)); g.fill(); uc.push([cx + Math.cos((a0 + a1) / 2) * r0, cy + Math.sin((a0 + a1) / 2) * r0]); }
        g.strokeStyle = O.r("cizgi", 1); g.lineWidth = 1; g.stroke(); n++; }); });
    var q = O.ara(p, .6, 1); g.strokeStyle = O.r("sari", .22 * q); g.lineWidth = .8;
    for (var i = 0; i < uc.length; i++) for (var j = i + 1; j < uc.length; j++) { g.beginPath(); g.moveTo(uc[i][0], uc[i][1]); g.lineTo(uc[j][0], uc[j][1]); g.stroke(); }
    g.fillStyle = O.r("yazi", .9); O.daire(g, cx, cy, 2.5); g.fill();
    return n;
  });
  return true;
};

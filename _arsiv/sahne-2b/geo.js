/* /geo · feyz: Alexander von Humboldt, "Tableau physique des Andes et pays voisins" / Naturgemälde (1807; Chimborazo kesiti, yüksekliğe göre bitki kuşakları)
   https://en.wikipedia.org/wiki/Alexander_von_Humboldt · https://www.sciencenews.org/?p=225731
   Humboldt: dağın yan kesiti; eteğten zirveye kuşaklar; her kuşağın yüksekliğine o kuşakta bulunan türler yazılır.
   Veri: sayfanın kendi bölümleri (giriş + her h2 grubu) ve içlerindeki paragraf/maddeler; her paragraftaki Kaynak İzi sayısı.
   Biçim: bölüm = dağ (soldan sağa okuma sırası), dağın kuşak sayısı = paragraf sayısı (ilk paragraf etekte), her kuşağın sağ yamacında
   Kaynak İzi sayısı kadar kısa yatay çizgi (Humboldt'un tür adlarının yerinde). Kaynak İzi olmayan kuşak yalnız kuşak çizgisi. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/geo"] = function (kap, main) {
  var O = window.kzO, dag = [];
  [].slice.call(main.querySelectorAll(".kzg-depo > *")).forEach(function (b) {
    var k = [].slice.call(b.querySelectorAll("p, li")).filter(function (e) { return !(e.tagName === "P" && e.closest("li")) && O.metin(e).length > 3; }).map(function (e) { return e.querySelectorAll("code.k").length; });
    if (k.length) dag.push(k); });
  if (!dag.length) return O.bos(kap);
  var mx = Math.max.apply(null, dag.map(function (d) { return d.length; })), t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, k = dag.length, dw = W / k, taban = A.y1 - 4;
    g.strokeStyle = O.r("cizgi", 1); g.beginPath(); g.moveTo(A.x0, taban); g.lineTo(A.x1, taban); g.stroke();
    dag.forEach(function (d, i) { var cx = A.x0 + dw * (i + .5), yuk = (H - 10) * (d.length / mx) * O.yumus(O.ara(p, i / k * .4, .6 + i / k * .4)), yari = dw * .46, tepe = taban - yuk;
      g.fillStyle = O.r("mavi", .08); g.strokeStyle = O.r("yazi", .75); g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - yari, taban); g.lineTo(cx - yari * .12, tepe); g.lineTo(cx + yari * .1, tepe + 3); g.lineTo(cx + yari, taban); g.closePath(); g.fill(); g.stroke();
      d.forEach(function (iz, j) { var y = taban - yuk * (j + 1) / d.length, w = yari * (1 - (j + 1) / d.length * .9); if (y > taban - 1) return;
        g.strokeStyle = O.r("soluk", .35); g.lineWidth = 1; g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y); g.stroke(); n++;
        for (var q = 0; q < iz; q++) { g.strokeStyle = O.r("sari", .9); g.beginPath(); g.moveTo(cx + w + 4, y + 3 + q * 3 - iz * 1.5); g.lineTo(cx + w + 14, y + 3 + q * 3 - iz * 1.5); g.stroke(); n++; } }); });
    return n;
  });
  return true;
};

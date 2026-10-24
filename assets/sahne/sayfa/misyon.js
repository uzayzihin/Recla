/* /misyon · feyz: W. Bradford Paley, TextArc (2002) · https://digitalartarchive.siggraph.org/?p=16520
   Veri: sayfanın kendi metni (h1 + paragraflar, Kaynak İzi kodu hariç), okuma sırasıyla.
   Biçim: metnin bütünü elips üstünde kelime kelime ince çentik (çentik boyu = kelime uzunluğu, okuma sırası saat yönünde, tepeden).
   İki kez ve daha çok geçen her kelime, geçtiği yerlerin ağırlık merkezine çekilir (TextArc kuralı): nokta büyüklüğü = tekrar sayısı.
   Başlıktaki kelimeler mavi; en çok tekrar eden üç kelimenin geçtiği yerlere ince ışın. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/misyon"] = function (kap, main) {
  var O = window.kzO, parca = [].slice.call(main.querySelectorAll("h1, p, li")).filter(function (e) { return !e.closest(".kzg-ekran .kzg-ozet-d, .kzg-ozet") && !(e.tagName === "P" && e.closest("li")); });
  var kel = [], baslik = {};
  parca.forEach(function (e) { O.metin(e).toLocaleLowerCase("tr").split(/[^a-zçğıöşüâîû0-9]+/i).forEach(function (w) { if (w.length >= 3) { kel.push(w); if (e.tagName === "H1") baslik[w] = 1; } }); });
  if (kel.length < 10) return O.bos(kap);
  var N = kel.length, yer = {}; kel.forEach(function (w, i) { (yer[w] = yer[w] || []).push(i); });
  var tekrar = Object.keys(yer).filter(function (w) { return yer[w].length >= 2; }).sort(function (a, b) { return yer[b].length - yer[a].length; });
  var ilk3 = tekrar.slice(0, 3);
  var t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, rx = (A.x1 - A.x0) / 2 - 6, ry = (A.y1 - A.y0) / 2 - 6, n = 0;
    function nokta(i, r) { var a = -Math.PI / 2 + (i / N) * Math.PI * 2; return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, a]; }
    /* 1 · metin halkası */
    var gor = Math.floor(N * O.ara(p, 0, .55));
    for (var i = 0; i < gor; i++) { var a = nokta(i, 1), u = Math.min(9, kel[i].length * .7);
      g.strokeStyle = baslik[kel[i]] ? O.r("mavi", .9) : O.r("soluk", .38); g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] - Math.cos(a[2]) * u, a[1] - Math.sin(a[2]) * u); g.stroke(); n++; }
    /* 2 · ışınlar */
    var q = O.ara(p, .55, .8);
    ilk3.forEach(function (w) { var m = merkez(w); yer[w].forEach(function (i) { var a = nokta(i, .96); g.strokeStyle = O.r("mavi", .16 * q); g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(a[0], a[1]); g.stroke(); }); });
    /* 3 · tekrar eden kelimeler ağırlık merkezinde */
    var s = O.ara(p, .45, 1);
    tekrar.forEach(function (w) { var m = merkez(w), r = 1.4 + Math.sqrt(yer[w].length) * 1.6;
      var x = m[0], y = m[1]; var a0 = nokta(yer[w][0], 1); x = a0[0] + (x - a0[0]) * s; y = a0[1] + (y - a0[1]) * s;
      g.fillStyle = baslik[w] ? O.r("mavi", .95) : O.r("yazi", .25 + Math.min(.6, yer[w].length * .08)); O.daire(g, x, y, r); g.fill(); n++; });
    return n;
    function merkez(w) { var sx = 0, sy = 0; yer[w].forEach(function (i) { var a = nokta(i, .82); sx += a[0]; sy += a[1]; }); return [sx / yer[w].length, sy / yer[w].length]; }
  });
  return true;
};

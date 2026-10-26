/* /vaka · feyz: W. E. B. Du Bois ve Atlanta Üniversitesi öğrencileri, 1900 Paris Sergisi "data portraits" (Library of Congress)
   https://blogs.loc.gov/picturethis/2020/04/african-americans-at-the-turn-of-the-20th-century-a-graphic-visualization/
   Du Bois'nın sarmal çubuk levhası: bir çubuk sığmayınca kıvrılarak sürer.
   Veri: bu dizindeki her vaka bağlantısı (a[href^="/vaka/"]) aynı kökenden okunur; vakanın tablolarında
   "önce/taban/ölçüm" sütununda ölçülmüş hücre sayısı ve "sonra" sütununda ölçülmüş hücre sayısı.
   Biçim: vaka başına bir sarmal; uzunluk = ölçülmüş hücre sayısı. Önce = tuz kırmızısı, sonra = yeşil.
   Ölçülmemiş "sonra" hücreleri çizilmez; yerinde kesikli boş iz (aynı uzunluk) durur. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/vaka"] = function (kap, main) {
  var O = window.kzO, yollar = [];
  [].slice.call(main.querySelectorAll('a[href^="/vaka/"]')).forEach(function (a) { var h = a.getAttribute("href").split("#")[0]; if (yollar.indexOf(h) < 0) yollar.push(h); });
  if (!yollar.length) return O.bos(kap);
  Promise.all(yollar.map(function (y) { return fetch(y, { credentials: "same-origin" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }); })).then(function (htm) {
    var veri = htm.map(function (h) { if (!h) return null; var dok = new DOMParser().parseFromString(h, "text/html"), m = dok.querySelector("main") || dok.body, once = 0, sonra = 0, sonraBos = 0;
      O.tablolar(m).forEach(function (t) { t.bas.forEach(function (b, j) { var kol = /sonra/.test(b) ? "s" : (/önce|taban|ölçüm|eylül/.test(b) ? "o" : null); if (!kol) return;
        t.satir.forEach(function (r) { var c = r[j]; if (c == null) return; if (kol === "o") { if (!O.olculmedi(c)) once++; } else { if (O.olculmedi(c)) sonraBos++; else sonra++; } }); }); });
      return { once: once, sonra: sonra, bos: sonraBos }; }).filter(function (v) { return v && v.once + v.sonra + v.bos > 0; });
    if (!veri.length) return O.bos(kap);
    var t = O.tuval(kap), top = Math.max.apply(null, veri.map(function (v) { return v.once + v.sonra + v.bos; }));
    O.oynat(kap, t, function (p, A) {
      var g = t.g, n = 0, k = veri.length, W = A.x1 - A.x0, H = A.y1 - A.y0, dikey = H > W * 1.1;
      var r = Math.min(dikey ? W / 2 : W / (k * 2), dikey ? H / (k * 2) : H / 2) * .86;
      veri.forEach(function (v, i) {
        var cx = dikey ? A.x0 + W / 2 : A.x0 + W * (i + .5) / k, cy = dikey ? A.y0 + H * (i + .5) / k : A.y0 + H / 2;
        /* sarmal: dıştan içe; hücre başına sabit yay boyu, böylece uzunluk = sayı */
        var adim = 14, kalinlik = Math.max(5, r * .07), toplamUz = v.once + v.sonra + v.bos, gor = toplamUz * p;
        var aci = -Math.PI / 2, rr = r, birim = (r * Math.PI * 2 * 0.9) / Math.max(8, top / 1.6) ;
        for (var j = 0; j < Math.ceil(gor); j++) {
          var renk = j < v.once ? O.r("tuz", .92) : j < v.once + v.sonra ? O.r("yesil", .92) : null;
          var da = birim / rr, a1 = aci + da * Math.min(1, gor - j);
          g.beginPath(); g.arc(cx, cy, rr, aci, a1 - da * .12); g.lineWidth = kalinlik;
          if (renk) { g.strokeStyle = renk; g.setLineDash([]); } else { g.strokeStyle = O.r("soluk", .35); g.lineWidth = 1; g.setLineDash([3, 3]); }
          g.stroke(); g.setLineDash([]); n++;
          aci += da; rr = Math.max(kalinlik * 2, r - (aci + Math.PI / 2) / (Math.PI * 2) * adim);
        }
        g.fillStyle = O.r("yazi", .9); O.daire(g, cx, cy, 2.2); g.fill();
      });
      return n;
    });
  });
  return true;
};
